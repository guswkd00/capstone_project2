"use strict";

const express = require("express");
const { randomUUID } = require("node:crypto");
const { pool } = require("./db");
const { MODEL } = require("./dss");

const router = express.Router();

async function getSignedInDriver(db, user) {
  if (!user || user.role !== "driver") return null;
  const [rows] = await db.execute(
    `SELECT id, driver_code, full_name, zone_id, status
     FROM drivers
     WHERE user_id = ?`,
    [user.id]
  );
  return rows[0] || null;
}

// 1. Lấy danh sách đơn gợi ý (Suggested Orders) dành cho tài xế hiện tại
router.get("/suggested-orders", async (req, res) => {
  try {
    const driver = await getSignedInDriver(pool, req.user);
    if (!driver) {
      return res.status(403).json({ message: "A driver account is required." });
    }

    // Tự động hết hạn các offer quá giờ
    await pool.execute(
      `UPDATE dispatch_offers
       SET status = 'expired'
       WHERE driver_id = ?
         AND status = 'pending'
         AND expires_at <= UTC_TIMESTAMP()`,
      [driver.id]
    );

    const [[workload]] = await pool.execute(
      `SELECT COUNT(*) AS active_orders
       FROM orders
       WHERE driver_id = ?
         AND status IN ('assigned', 'delivering')`,
      [driver.id]
    );

    const activeOrders = Number(workload?.active_orders || 0);

    const [offers] = await pool.execute(
      `
        SELECT
          off.id AS offer_id,
          off.batch_id,
          off.order_id,
          off.rank_position,
          off.dss_score,
          off.is_bundle_candidate,
          DATE_FORMAT(off.expires_at, '%Y-%m-%dT%H:%i:%sZ') AS expires_at,
          GREATEST(
            0,
            TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), off.expires_at)
          ) AS seconds_remaining,
          o.order_code,
          o.customer_name,
          o.delivery_address,
          o.delivery_fee,
          o.weight_kg,
          o.payment_method,
          o.cod_amount,
          DATE_FORMAT(o.due_at, '%Y-%m-%dT%H:%i:%sZ') AS due_at,
          r.name AS restaurant_name,
          r.address AS pickup_address,
          z.name AS service_zone
        FROM dispatch_offers off
        JOIN orders o ON o.id = off.order_id
        LEFT JOIN restaurants r ON r.id = o.restaurant_id
        LEFT JOIN zones z ON z.id = o.zone_id
        WHERE off.driver_id = ?
          AND off.status = 'pending'
          AND off.expires_at > UTC_TIMESTAMP()
          AND o.status IN ('pending', 'confirmed')
        ORDER BY off.rank_position ASC, off.expires_at ASC
      `,
      [driver.id]
    );

    return res.json({
      driver_id: driver.id,
      active_orders: activeOrders,
      max_active_orders: MODEL.maxActiveOrders,
      can_accept_more: activeOrders < MODEL.maxActiveOrders,
      offers: offers.map(item => ({
        ...item,
        is_bundle_candidate:
          activeOrders > 0 || Number(item.is_bundle_candidate) === 1,
      })),
    });
  } catch (error) {
    console.error("Load suggested orders failed:", error.code || error.name);
    return res.status(500).json({ message: "Unable to load suggested orders." });
  }
});

// 2. Tài xế xác nhận Nhận (accept) hoặc Từ chối (decline) đơn gợi ý
router.post("/suggested-orders/:offerId/respond", async (req, res) => {
  const offerId = Number(req.params.offerId);
  const action = req.body?.action;

  if (!Number.isSafeInteger(offerId) || offerId <= 0) {
    return res.status(400).json({ message: "Invalid offer ID." });
  }

  if (!["accept", "decline"].includes(action)) {
    return res.status(400).json({ message: "action must be 'accept' or 'decline'." });
  }

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const driver = await getSignedInDriver(connection, req.user);
    if (!driver) {
      await connection.rollback();
      return res.status(403).json({ message: "A driver account is required." });
    }

    const [offers] = await connection.execute(
      `SELECT id, order_id, driver_id, status,
              (expires_at <= UTC_TIMESTAMP()) AS is_expired
       FROM dispatch_offers
       WHERE id = ? AND driver_id = ?
       FOR UPDATE`,
      [offerId, driver.id]
    );

    if (!offers.length) {
      await connection.rollback();
      return res.status(404).json({ message: "Suggested order not found." });
    }

    const offer = offers[0];

    if (offer.status !== "pending") {
      await connection.rollback();
      return res.status(409).json({
        message: `Offer is already ${offer.status}.`,
      });
    }

    if (Number(offer.is_expired) === 1) {
      await connection.execute(
        `UPDATE dispatch_offers SET status = 'expired' WHERE id = ?`,
        [offer.id]
      );
      await connection.commit();
      return res.status(409).json({ message: "This offer has expired." });
    }

    if (action === "decline") {
      await connection.execute(
        `UPDATE dispatch_offers
         SET status = 'declined', responded_at = UTC_TIMESTAMP()
         WHERE id = ?`,
        [offer.id]
      );
      await connection.commit();
      return res.json({
        offer_id: offer.id,
        status: "declined",
        message: "Order offer declined.",
      });
    }

    // Khóa đơn hàng để chống 2 tài xế trong Top 5 nhận trùng 1 đơn
    const [orders] = await connection.execute(
      `SELECT id, order_code, status, driver_id
       FROM orders
       WHERE id = ?
       FOR UPDATE`,
      [offer.order_id]
    );

    const order = orders[0];
    if (!order || !["pending", "confirmed"].includes(order.status)) {
      await connection.execute(
        `UPDATE dispatch_offers SET status = 'expired' WHERE id = ?`,
        [offer.id]
      );
      await connection.commit();
      return res.status(409).json({
        message: "This order was already accepted by another driver.",
      });
    }

    // Kiểm tra giới hạn số đơn đang giao & tự động gán nhóm đơn ghép (bundle_group_id)
    const [activeRows] = await connection.execute(
      `SELECT id, bundle_group_id
       FROM orders
       WHERE driver_id = ?
         AND status IN ('assigned', 'delivering')
       FOR UPDATE`,
      [driver.id]
    );

    if (activeRows.length >= MODEL.maxActiveOrders) {
      await connection.rollback();
      return res.status(409).json({
        message: `You already have ${MODEL.maxActiveOrders} active deliveries.`,
      });
    }

    let bundleGroupId = null;
    if (activeRows.length > 0) {
      bundleGroupId =
        activeRows.find(r => r.bundle_group_id)?.bundle_group_id ||
        randomUUID();

      await connection.execute(
        `UPDATE orders
         SET bundle_group_id = ?
         WHERE driver_id = ?
           AND status IN ('assigned', 'delivering')
           AND bundle_group_id IS NULL`,
        [bundleGroupId, driver.id]
      );
    }

    await connection.execute(
      `UPDATE orders
       SET driver_id = ?,
           status = 'assigned',
           assigned_at = UTC_TIMESTAMP(),
           bundle_group_id = ?
       WHERE id = ?`,
      [driver.id, bundleGroupId, order.id]
    );

    await connection.execute(
      `UPDATE dispatch_offers
       SET status = 'accepted', responded_at = UTC_TIMESTAMP()
       WHERE id = ?`,
      [offer.id]
    );

    // Hủy các offer còn lại của các tài xế khác cho cùng đơn hàng này
    await connection.execute(
      `UPDATE dispatch_offers
       SET status = 'expired'
       WHERE order_id = ? AND id <> ? AND status = 'pending'`,
      [order.id, offer.id]
    );

    await connection.commit();
    return res.json({
      offer_id: offer.id,
      order_id: order.id,
      order_code: order.order_code,
      status: "accepted",
      is_bundled: bundleGroupId !== null,
      bundle_group_id: bundleGroupId,
      message: bundleGroupId
        ? "Bundled order accepted and added to your active route."
        : "Order accepted and added to your active deliveries.",
    });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); } catch {}
    }
    console.error("Respond to offer failed:", error.code || error.name);
    return res.status(500).json({ message: "Unable to process offer response." });
  } finally {
    connection?.release();
  }
});

module.exports = router;
