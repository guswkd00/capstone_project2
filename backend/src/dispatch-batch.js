"use strict";

const express = require("express");
const { randomUUID } = require("node:crypto");
const { pool } = require("./db");
const { MODEL, recommendDrivers } = require("./dss");

const router = express.Router();

function parseOrderIds(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > 50) {
    return null;
  }
  const unique = [...new Set(input.map(Number))];
  if (unique.some(id => !Number.isSafeInteger(id) || id <= 0)) {
    return null;
  }
  return unique;
}

async function loadOrdersAndDrivers(db, orderIds) {
  const placeholders = orderIds.map(() => "?").join(",");

  const [orders] = await db.execute(
    `
      SELECT
        o.id, o.order_code, o.customer_name, o.delivery_address,
        o.status, o.zone_id, o.driver_id, o.weight_kg,
        o.latitude, o.longitude, o.delivery_fee,
        DATE_FORMAT(o.due_at, '%Y-%m-%d %H:%i:%s') AS due_at,
        z.name AS service_zone, z.active AS zone_active,
        r.name AS restaurant_name, r.address AS pickup_address,
        r.latitude AS pickup_latitude, r.longitude AS pickup_longitude
      FROM orders o
      LEFT JOIN zones z ON z.id = o.zone_id
      LEFT JOIN restaurants r
        ON r.id = o.restaurant_id AND r.zone_id = o.zone_id
      WHERE o.id IN (${placeholders})
      ORDER BY o.due_at ASC, o.id ASC
    `,
    orderIds
  );

  const [drivers] = await db.query(`
    SELECT
      d.id, d.driver_code, d.full_name, d.phone,
      d.zone_id, d.vehicle_id, d.status, d.latitude, d.longitude,
      z.name AS service_zone, z.active AS zone_active,
      v.plate_number, v.capacity_kg, v.cost_per_km,
      v.status AS vehicle_status,
      DATE_FORMAT(v.maintenance_due, '%Y-%m-%d') AS maintenance_due,
      COALESCE(w.active_orders, 0) AS active_orders,
      COALESCE(w.active_weight_kg, 0) AS active_weight_kg
    FROM drivers d
    JOIN zones z ON z.id = d.zone_id
    JOIN vehicles v ON v.id = d.vehicle_id
    LEFT JOIN (
      SELECT
        driver_id,
        COUNT(*) AS active_orders,
        SUM(weight_kg) AS active_weight_kg
      FROM orders
      WHERE status IN ('assigned', 'delivering')
      GROUP BY driver_id
    ) w ON w.driver_id = d.id
    ORDER BY d.id
  `);

  return { orders, drivers };
}

function top5ForOrder(order, drivers) {
  if (
    !["pending", "confirmed"].includes(order.status) ||
    Number(order.zone_active) !== 1 ||
    order.latitude == null ||
    order.longitude == null ||
    order.pickup_latitude == null ||
    order.pickup_longitude == null ||
    !order.due_at
  ) {
    return { eligible: false, top5: [], reason: "Order not eligible for batch dispatch." };
  }

  const ranked = recommendDrivers(order, drivers);
  const top5 = ranked
    .filter(c => c.eligible)
    .slice(0, 5)
    .map((c, index) => ({
      rank: index + 1,
      driver_id: c.id,
      driver_code: c.driver_code,
      full_name: c.full_name,
      service_zone: c.service_zone,
      score: c.score,
      pickup_km: c.pickup_km,
      delivery_km: c.delivery_km,
      eta_minutes: c.eta_minutes,
      active_orders: Number(c.active_orders),
      is_bundle_candidate: Number(c.active_orders) > 0,
    }));

  return { eligible: true, top5 };
}

// 1. Xem Top 5 tài xế phù hợp nhất cho nhiều đơn cùng lúc
router.post("/batch-recommendations", async (req, res) => {
  const orderIds = parseOrderIds(req.body?.order_ids);
  if (!orderIds) {
    return res.status(400).json({ message: "Provide 1–50 valid order IDs." });
  }

  try {
    const { orders, drivers } = await loadOrdersAndDrivers(pool, orderIds);
    const results = orders.map(order => {
      const { eligible, top5, reason } = top5ForOrder(order, drivers);
      return {
        order_id: order.id,
        order_code: order.order_code,
        customer_name: order.customer_name,
        restaurant_name: order.restaurant_name,
        service_zone: order.service_zone,
        status: order.status,
        eligible,
        reason: reason || null,
        top5,
      };
    });

    return res.json({ model: MODEL, count: results.length, results });
  } catch (error) {
    console.error("Batch recommendations failed:", error.code || error.name);
    return res.status(500).json({ message: "Unable to compute batch recommendations." });
  }
});

// 2. Gửi Offer (Suggested Orders) tới Top 5 tài xế của từng đơn đã chọn
router.post("/batch-offer", async (req, res) => {
  const orderIds = parseOrderIds(req.body?.order_ids);
  const ttlMinutes = Math.min(Math.max(Number(req.body?.ttl_minutes || 5), 1), 30);

  if (!orderIds) {
    return res.status(400).json({ message: "Provide 1–50 valid order IDs." });
  }

  const batchId = randomUUID();
  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const { orders, drivers } = await loadOrdersAndDrivers(connection, orderIds);
    const summary = [];

    for (const order of orders) {
      const { eligible, top5, reason } = top5ForOrder(order, drivers);
      if (!eligible || top5.length === 0) {
        summary.push({
          order_id: order.id,
          order_code: order.order_code,
          offered_count: 0,
          skipped_reason: reason || "No eligible drivers found.",
        });
        continue;
      }

      await connection.execute(
        `UPDATE dispatch_offers
         SET status = 'expired'
         WHERE order_id = ? AND status = 'pending'`,
        [order.id]
      );

      for (const cand of top5) {
        await connection.execute(
          `INSERT INTO dispatch_offers
             (batch_id, order_id, driver_id, rank_position, dss_score,
              is_bundle_candidate, status, created_by, expires_at)
           VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? MINUTE))`,
          [
            batchId,
            order.id,
            cand.driver_id,
            cand.rank,
            cand.score ?? 0,
            cand.is_bundle_candidate ? 1 : 0,
            req.user.id,
            ttlMinutes,
          ]
        );
      }

      summary.push({
        order_id: order.id,
        order_code: order.order_code,
        offered_count: top5.length,
        top5,
      });
    }

    await connection.commit();
    return res.status(201).json({
      batch_id: batchId,
      ttl_minutes: ttlMinutes,
      summary,
      message: "Sent Top 5 driver offers for selected orders.",
    });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); } catch {}
    }
    console.error("Batch offer failed:", error.code || error.name);
    return res.status(500).json({ message: "Unable to send batch offers." });
  } finally {
    connection?.release();
  }
});

// 3. Tự động chọn tài xế nhận đơn (Auto-Assign Top 1 theo DSS, có cân bằng tải)
router.post("/auto-assign", async (req, res) => {
  const orderIds = parseOrderIds(req.body?.order_ids);
  if (!orderIds) {
    return res.status(400).json({ message: "Provide 1–50 valid order IDs." });
  }

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const { orders, drivers } = await loadOrdersAndDrivers(connection, orderIds);
    const assigned = [];
    const skipped = [];

    for (const order of orders) {
      const { eligible, top5, reason } = top5ForOrder(order, drivers);
      if (!eligible || top5.length === 0) {
        skipped.push({
          order_id: order.id,
          order_code: order.order_code,
          reason: reason || "No eligible driver available.",
        });
        continue;
      }

      const best = top5[0];
      const driverObj = drivers.find(d => d.id === best.driver_id);

      const [updated] = await connection.execute(
        `UPDATE orders
         SET driver_id = ?, status = 'assigned', assigned_at = UTC_TIMESTAMP()
         WHERE id = ? AND status IN ('pending', 'confirmed')`,
        [best.driver_id, order.id]
      );

      if (!updated.affectedRows) {
        skipped.push({
          order_id: order.id,
          order_code: order.order_code,
          reason: "Order status changed before assignment.",
        });
        continue;
      }

      await connection.execute(
        `UPDATE dispatch_offers SET status = 'expired'
         WHERE order_id = ? AND status = 'pending'`,
        [order.id]
      );

      if (driverObj) {
        driverObj.active_orders = Number(driverObj.active_orders) + 1;
        driverObj.active_weight_kg =
          Number(driverObj.active_weight_kg) + Number(order.weight_kg || 0);
      }

      assigned.push({
        order_id: order.id,
        order_code: order.order_code,
        driver_id: best.driver_id,
        driver_code: best.driver_code,
        full_name: best.full_name,
        score: best.score,
        is_bundled: best.is_bundle_candidate,
      });
    }

    await connection.commit();
    return res.json({
      assigned_count: assigned.length,
      skipped_count: skipped.length,
      assigned,
      skipped,
      message: `Auto-assigned ${assigned.length} order(s).`,
    });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); } catch {}
    }
    console.error("Auto-assign failed:", error.code || error.name);
    return res.status(500).json({ message: "Unable to auto-assign orders." });
  } finally {
    connection?.release();
  }
});

module.exports = router;
