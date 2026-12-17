"use strict";

const crypto = require("node:crypto");
const { recommendDrivers } = require("./dss");

function automationError(status, message) {
  return Object.assign(new Error(message), { status });
}

function cleanText(value, fallback, maxLength) {
  if (typeof value !== "string" || !value.trim()) {
    return fallback;
  }
  return value.trim().slice(0, maxLength);
}

function generateOrderCode(now = Date.now()) {
  const date = new Date(now);
  const stamp = [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0")
  ].join("");
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `AI-${stamp}-${suffix}`;
}

function normalizePhone(phone) {
  if (typeof phone !== "string") return "0900000000";
  const cleaned = phone.replace(/[\s.-]/g, "");
  return /^\+?[0-9]{8,15}$/.test(cleaned) ? cleaned : "0900000000";
}

function normalizeOrderCode(code, now) {
  if (typeof code === "string") {
    const trimmed = code.trim();
    if (/^[A-Za-z0-9_-]{3,30}$/.test(trimmed)) {
      return trimmed;
    }
  }
  return generateOrderCode(now);
}

function normalizeWeight(weight) {
  const num = Number(weight);
  if (!Number.isFinite(num) || num < 0.01 || num > 1000) {
    return 1.5;
  }
  return Number(num.toFixed(2));
}

function normalizeDeliveryFee(fee) {
  const num = Number(fee);
  if (!Number.isFinite(num) || num < 0 || num > 1000000) {
    return 15000;
  }
  return Math.round(num);
}

function normalizeItems(rawItems) {
  if (!Array.isArray(rawItems) || !rawItems.length) {
    return [
      {
        item_name: "Combo món ăn (tạo tự động)",
        quantity: 1,
        unit_price: 55000
      }
    ];
  }

  const normalized = [];

  for (const item of rawItems.slice(0, 50)) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      continue;
    }

    const name = cleanText(item.item_name, "Món ăn", 150);
    const qtyNum = Number(item.quantity);
    const quantity = Number.isFinite(qtyNum) && qtyNum >= 1 && qtyNum <= 100
      ? Math.round(qtyNum)
      : 1;
    const priceNum = Number(item.unit_price);
    const unit_price = Number.isFinite(priceNum) && priceNum >= 0 && priceNum <= 1000000000
      ? Math.round(priceNum)
      : 50000;

    normalized.push({
      item_name: name,
      quantity,
      unit_price
    });
  }

  return normalized.length
    ? normalized
    : [
      {
        item_name: "Combo món ăn (tạo tự động)",
        quantity: 1,
        unit_price: 55000
      }
    ];
}

function formatVnd(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "0 VND";
  return `${Math.round(num).toLocaleString("vi-VN")} VND`;
}

// Chọn tài xế hợp lệ gần nhất (pickup_km nhỏ nhất, hòa thì lấy điểm DSS thấp nhất)
function pickNearestEligible(candidates) {
  const eligible = (candidates || []).filter(driver => driver.eligible === true);
  if (!eligible.length) return null;

  return [...eligible].sort((a, b) =>
    (a.pickup_km ?? Infinity) - (b.pickup_km ?? Infinity) ||
    (a.score ?? Infinity) - (b.score ?? Infinity) ||
    Number(a.id ?? a.driver_id) - Number(b.id ?? b.driver_id)
  )[0];
}

async function resolveRestaurant(connection, orderInput) {
  const requestedId = Number(orderInput?.restaurant_id);
  const requestedName = typeof orderInput?.restaurant_name === "string"
    ? orderInput.restaurant_name.trim().toLowerCase()
    : "";

  const [restaurants] = await connection.execute(
    `SELECT r.id, r.name, r.address, r.zone_id, r.latitude, r.longitude,
            r.estimated_prep_minutes, z.name AS service_zone
     FROM restaurants r
     JOIN zones z ON z.id = r.zone_id
     WHERE r.accepting_orders = 1 AND z.active = 1
     ORDER BY r.id
     FOR UPDATE`
  );

  if (!restaurants.length) {
    throw automationError(
      409,
      "No active restaurants are currently accepting orders."
    );
  }

  if (Number.isSafeInteger(requestedId) && requestedId > 0) {
    const exact = restaurants.find(r => Number(r.id) === requestedId);
    if (exact) return exact;
  }

  if (requestedName) {
    const byName = restaurants.find(r =>
      String(r.name || "").toLowerCase().includes(requestedName) ||
      requestedName.includes(String(r.name || "").toLowerCase())
    );
    if (byName) return byName;
  }

  return restaurants[0];
}

async function createOrderInDb(db, orderInput = {}, now = Date.now()) {
  if (!db || typeof db.getConnection !== "function") {
    throw automationError(500, "Database connection is unavailable.");
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const restaurant = await resolveRestaurant(connection, orderInput);

    const orderCode = normalizeOrderCode(orderInput.order_code, now);
    const customerName = cleanText(orderInput.customer_name, "Khách hàng", 100);
    const customerPhone = normalizePhone(orderInput.customer_phone);
    const deliveryAddress = cleanText(
      orderInput.delivery_address,
      restaurant.address || "Hà Nội",
      255
    );

    const restLat = Number(restaurant.latitude);
    const restLng = Number(restaurant.longitude);
    const rawLat = Number(orderInput.latitude);
    const rawLng = Number(orderInput.longitude);

    const latitude = Number.isFinite(rawLat) && rawLat >= -90 && rawLat <= 90
      ? rawLat
      : Number((restLat + 0.008).toFixed(6));

    const longitude = Number.isFinite(rawLng) && rawLng >= -180 && rawLng <= 180
      ? rawLng
      : Number((restLng + 0.008).toFixed(6));

    const weight = normalizeWeight(orderInput.weight_kg);
    const deliveryFee = normalizeDeliveryFee(orderInput.delivery_fee);
    const paymentMethod = orderInput.payment_method === "prepaid"
      ? "prepaid"
      : "cash";

    const dueInMinutesRaw = Number(orderInput.due_in_minutes);
    const dueInMinutes =
      Number.isFinite(dueInMinutesRaw) &&
      dueInMinutesRaw >= 15 &&
      dueInMinutesRaw <= 720
        ? Math.round(dueInMinutesRaw)
        : 45;

    const deadline = new Date(now + dueInMinutes * 60000);
    const items = normalizeItems(orderInput.items);
    const foodSubtotal = items.reduce(
      (sum, item) => sum + item.quantity * item.unit_price,
      0
    );
    const totalAmount = foodSubtotal + deliveryFee;

    if (!Number.isSafeInteger(totalAmount) || totalAmount > 1000000000) {
      throw automationError(
        400,
        "Order total cannot exceed 1,000,000,000 VND."
      );
    }

    const codAmount = paymentMethod === "cash" ? totalAmount : 0;

    if (orderInput.allow_duplicate !== true) {
      const [duplicates] = await connection.execute(
        `SELECT id, order_code, status
         FROM orders
         WHERE customer_phone = ?
           AND restaurant_id = ?
           AND LOWER(TRIM(delivery_address)) = LOWER(TRIM(?))
           AND total_amount = ?
           AND status IN ('pending', 'confirmed', 'assigned', 'delivering')
           AND created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 10 MINUTE)
         LIMIT 1`,
        [
          customerPhone,
          restaurant.id,
          deliveryAddress,
          totalAmount
        ]
      );

      if (duplicates.length) {
        const existing = duplicates[0];
        throw automationError(
          409,
          `Đơn hàng tương tự đã tồn tại (${existing.order_code}, trạng thái: ${existing.status}). Không tạo trùng.`
        );
      }
    }

    const [result] = await connection.execute(
      `INSERT INTO orders (
         order_code,
         customer_name,
         customer_phone,
         delivery_address,
         restaurant_id,
         zone_id,
         latitude,
         longitude,
         weight_kg,
         due_at,
         food_subtotal,
         delivery_fee,
         total_amount,
         payment_method,
         cod_amount,
         status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        orderCode,
        customerName,
        customerPhone,
        deliveryAddress,
        restaurant.id,
        restaurant.zone_id,
        latitude,
        longitude,
        weight,
        deadline,
        foodSubtotal,
        deliveryFee,
        totalAmount,
        paymentMethod,
        codAmount
      ]
    );

    for (const item of items) {
      await connection.execute(
        `INSERT INTO order_items (
           order_id,
           item_name,
           quantity,
           unit_price
         )
         VALUES (?, ?, ?, ?)`,
        [
          result.insertId,
          item.item_name,
          item.quantity,
          item.unit_price
        ]
      );
    }

    await connection.commit();

    return {
      id: Number(result.insertId),
      order_code: orderCode,
      customer_name: customerName,
      customer_phone: customerPhone,
      delivery_address: deliveryAddress,
      restaurant_id: Number(restaurant.id),
      restaurant_name: restaurant.name,
      zone_id: Number(restaurant.zone_id),
      service_zone: restaurant.service_zone || null,
      weight_kg: weight,
      due_at: deadline.toISOString(),
      food_subtotal: foodSubtotal,
      delivery_fee: deliveryFee,
      total_amount: totalAmount,
      payment_method: paymentMethod,
      cod_amount: codAmount,
      items,
      status: "pending"
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Preserve original error.
    }

    if (error.code === "ER_DUP_ENTRY") {
      throw automationError(409, "This order code already exists.");
    }

    throw error;
  } finally {
    connection.release();
  }
}

async function assignDriverInDb(
  db,
  {
    orderId,
    driverId = null,
    reason = "",
    allowReassign = false,
    now = Date.now()
  }
) {
  if (!db || typeof db.getConnection !== "function") {
    throw automationError(500, "Database connection is unavailable.");
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    await connection.query("SELECT id FROM drivers ORDER BY id FOR UPDATE");
    await connection.query("SELECT id FROM vehicles ORDER BY id FOR UPDATE");
    await connection.query("SELECT id FROM zones ORDER BY id FOR UPDATE");

    const [orders] = await connection.execute(
      `SELECT
         o.*,
         DATE_FORMAT(o.due_at, '%Y-%m-%d %H:%i:%s') AS due_at,
         z.active AS zone_active,
         r.name AS restaurant_name,
         r.address AS pickup_address,
         r.latitude AS pickup_latitude,
         r.longitude AS pickup_longitude
       FROM orders o
       LEFT JOIN zones z ON z.id = o.zone_id
       LEFT JOIN restaurants r
         ON r.id = o.restaurant_id AND r.zone_id = o.zone_id
       WHERE o.id = ?
       FOR UPDATE`,
      [orderId]
    );

    if (!orders.length) {
      throw automationError(404, "Order not found.");
    }

    const order = orders[0];

    if (!["pending", "confirmed", "assigned"].includes(order.status)) {
      throw automationError(
        409,
        "This order has already started or is closed."
      );
    }

    if (order.status === "assigned" && !allowReassign) {
      throw automationError(409, "This order is already assigned to a driver.");
    }

    if (Number(order.zone_active) !== 1) {
      throw automationError(409, "The service zone is inactive.");
    }

    const [drivers] = await connection.execute(
      `SELECT
         d.*,
         z.active AS zone_active,
         v.plate_number,
         v.capacity_kg,
         v.cost_per_km,
         v.status AS vehicle_status,
         DATE_FORMAT(v.maintenance_due, '%Y-%m-%d') AS maintenance_due,
         COALESCE(workload.active_orders, 0) AS active_orders,
         COALESCE(workload.active_weight_kg, 0) AS active_weight_kg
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
           AND id <> ?
         GROUP BY driver_id
       ) workload ON workload.driver_id = d.id
       ORDER BY d.id`,
      [orderId]
    );

    const candidates = recommendDrivers(order, drivers, now);
    const recommended = candidates.find(driver => driver.eligible);
    const nearest = pickNearestEligible(candidates);

    if (!recommended || !nearest) {
      throw automationError(
        409,
        "No eligible drivers are available for this order."
      );
    }

    const selected = driverId != null
      ? candidates.find(driver => Number(driver.id) === Number(driverId))
      : nearest;

    if (!selected || !selected.eligible) {
      throw automationError(
        409,
        selected
          ? selected.reasons.join(" ")
          : "Selected driver is not eligible."
      );
    }

    if (
      order.status === "assigned" &&
      Number(order.driver_id) === Number(selected.id)
    ) {
      throw automationError(
        409,
        "This order is already assigned to this driver."
      );
    }

    const isOverride =
      Number(selected.id) !== Number(recommended.id) ||
      order.status === "assigned";

    const finalReason = isOverride
      ? cleanText(reason, "AI automated nearest-driver dispatch", 500)
      : "AI automated DSS recommendation";

    const estimatedDistance = Number(
      (selected.pickup_km + selected.delivery_km).toFixed(2)
    );
    const estimatedCost = Math.round(
      estimatedDistance * Number(selected.cost_per_km || 0)
    );

    await connection.execute(
      `UPDATE orders
       SET
         driver_id = ?,
         status = 'assigned',
         assigned_at = UTC_TIMESTAMP(),
         estimated_distance_km = ?,
         estimated_delivery_minutes = ?,
         estimated_cost = ?
       WHERE id = ?`,
      [
        selected.id,
        estimatedDistance,
        selected.eta_minutes,
        estimatedCost,
        orderId
      ]
    );

    await connection.execute(
      `INSERT INTO dispatch_history (
         order_id,
         driver_id,
         vehicle_id,
         decision_type,
         reason,
         score,
         estimated_distance_km,
         estimated_delivery_minutes,
         estimated_cost,
         candidates_snapshot
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        selected.id,
        selected.vehicle_id,
        isOverride ? "override" : "recommended",
        finalReason,
        selected.score,
        estimatedDistance,
        selected.eta_minutes,
        estimatedCost,
        JSON.stringify(candidates)
      ]
    );

    await connection.commit();

    return {
      order_id: Number(orderId),
      order_code: order.order_code,
      driver_id: Number(selected.id),
      driver_code: selected.driver_code,
      driver_name: selected.full_name,
      plate_number: selected.plate_number,
      pickup_km: selected.pickup_km,
      delivery_km: selected.delivery_km,
      estimated_distance_km: estimatedDistance,
      eta_minutes: selected.eta_minutes,
      late_minutes: selected.late_minutes,
      estimated_cost_vnd: estimatedCost,
      active_orders: Number(selected.active_orders),
      score: selected.score,
      decision_type: isOverride ? "override" : "recommended",
      reason: finalReason,
      status: "assigned"
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Preserve original error.
    }
    throw error;
  } finally {
    connection.release();
  }
}

function buildAutomationSummary(automation, language) {
  const isVi = language === "vi";
  const lines = [];

  if (automation.created_order) {
    const o = automation.created_order;
    lines.push(
      isVi
        ? `✅ Đã tự động tạo đơn hàng ${o.order_code} (${o.customer_name} · quán ${o.restaurant_name} · giao tới ${o.delivery_address} · tổng ${formatVnd(o.total_amount)}, ${o.payment_method === "cash" ? "COD" : "đã thanh toán"}).`
        : `✅ Automatically created order ${o.order_code} (${o.customer_name} · ${o.restaurant_name} · ${o.delivery_address} · total ${formatVnd(o.total_amount)}, ${o.payment_method}).`
    );
  }

  if (automation.assigned_driver) {
    const d = automation.assigned_driver;
    const deadlineText = d.late_minutes > 0
      ? (isVi ? `có nguy cơ trễ ${d.late_minutes} phút` : `predicted ${d.late_minutes} min late`)
      : (isVi ? "kịp hạn giao" : "within deadline");

    lines.push(
      isVi
        ? `✅ Đã tự động gán tài xế ${d.driver_code} (${d.driver_name} · xe ${d.plate_number}) cho đơn ${d.order_code}: cách quán ${d.pickup_km} km, tổng quãng đường ${d.estimated_distance_km} km, ETA ~${d.eta_minutes} phút (${deadlineText}), chi phí ước tính ${formatVnd(d.estimated_cost_vnd)}, điểm DSS ${d.score}.`
        : `✅ Automatically assigned driver ${d.driver_code} (${d.driver_name} · ${d.plate_number}) to order ${d.order_code}: ${d.pickup_km} km to pickup, ${d.estimated_distance_km} km total, ETA ~${d.eta_minutes} min (${deadlineText}), est. cost ${formatVnd(d.estimated_cost_vnd)}, DSS score ${d.score}.`
    );
  } else if (automation.error) {
    lines.push(
      isVi
        ? `⚠️ Không thể hoàn tất tự động gán tài xế: ${automation.error}`
        : `⚠️ Automatic driver assignment could not complete: ${automation.error}`
    );
  }

  return lines.join("\n");
}

async function executeAIAutomation({
  db,
  rawAnswer,
  validated,
  context,
  autoExecute = false,
  now = Date.now(),
  createOrder = createOrderInDb,
  assignDriver = assignDriverInDb
}) {
  if (!autoExecute || rawAnswer?.scope !== "IN_SCOPE") {
    return null;
  }

  const action = rawAnswer?.action && typeof rawAnswer.action === "object"
    ? rawAnswer.action
    : { type: "none" };

  let actionType = typeof action.type === "string" ? action.type : "none";

  // Khi bật auto_execute và AI gợi ý 1 hoặc nhiều tài xế cho đơn chưa gán -> tự động gán luôn
  if (
    actionType === "none" &&
    context?.order &&
    ["pending", "confirmed"].includes(context.order.status) &&
    context.assignment_allowed === true &&
    Array.isArray(validated?.suggestions) &&
    validated.suggestions.length > 0
  ) {
    actionType = "assign_driver";
  }

  if (actionType === "none") {
    return null;
  }

  const automation = {
    action_type: actionType,
    status: "skipped",
    created_order: null,
    assigned_driver: null,
    error: null,
    summary: ""
  };

  try {
    if (
      actionType === "create_order" ||
      actionType === "create_and_assign_order"
    ) {
      const created = await createOrder(db, action.order || {}, now);
      automation.created_order = created;
      automation.status = "executed";

      if (actionType === "create_and_assign_order") {
        try {
          const assigned = await assignDriver(db, {
            orderId: created.id,
            driverId: null,
            reason: action.override_reason || "",
            allowReassign: false,
            now
          });
          automation.assigned_driver = assigned;
          automation.created_order.status = "assigned";
          automation.status = "executed";
        } catch (assignError) {
          automation.error = assignError.message;
          automation.status = "partial";
        }
      }
    } else if (actionType === "assign_driver") {
      if (
        !context?.order ||
        !["pending", "confirmed", "assigned"].includes(context.order.status) ||
        context.assignment_allowed !== true
      ) {
        return null;
      }

      // Nếu gợi ý nhiều tài xế mà không chỉ định đích danh -> chọn tài xế gần nhất hợp lệ
      const suggestedPool = Array.isArray(validated?.suggestions) && validated.suggestions.length > 1
        ? validated.suggestions.map(s =>
            context.candidates.find(c => c.driver_id === s.driver_id)
          ).filter(Boolean)
        : context.candidates;

      const nearestCandidate = pickNearestEligible(suggestedPool);

      const preferredDriverId =
        Number.isSafeInteger(action.driver_id) && action.driver_id > 0
          ? action.driver_id
          : (validated.suggestions?.length === 1
              ? validated.suggestions[0].driver_id
              : (nearestCandidate?.driver_id || context.recommended_driver_id));

      const candidate = context.candidates.find(
        c => c.driver_id === preferredDriverId && c.eligible === true
      );

      if (!candidate) {
        automation.status = "failed";
        automation.error = "No eligible driver matched the assignment request.";
      } else {
        const allowReassign =
          context.order.status === "assigned" &&
          action.type === "assign_driver" &&
          Number(context.order.assigned_driver_id) !== Number(candidate.driver_id);

        if (context.order.status === "assigned" && !allowReassign) {
          return null;
        }

        const assigned = await assignDriver(db, {
          orderId: context.order.id,
          driverId: candidate.driver_id,
          reason: action.override_reason || validated.suggestions?.[0]?.reason || "",
          allowReassign,
          now
        });

        automation.assigned_driver = assigned;
        automation.status = "executed";
      }
    }
  } catch (error) {
    automation.status = automation.created_order ? "partial" : "failed";
    automation.error = error.message || "Automation failed.";
  }

  automation.summary = buildAutomationSummary(
    automation,
    validated?.language || "vi"
  );

  return automation;
}

module.exports = {
  pickNearestEligible,
  createOrderInDb,
  assignDriverInDb,
  executeAIAutomation
};
