"use strict";

const express = require("express");
const { pool } = require("./db");

const router = express.Router();

function validOrderId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function getDriverOrder(db, user, orderId) {
  if (!user || user.role !== "driver") return null;

  const [rows] = await db.execute(
    `
      SELECT
        o.id,
        o.order_code,
        o.status,
        o.customer_name,
        o.delivery_address,
        o.payment_method,
        o.cod_amount,
        d.id AS driver_id,
        r.name AS restaurant_name
      FROM orders o
      JOIN drivers d ON d.id = o.driver_id
      LEFT JOIN restaurants r ON r.id = o.restaurant_id
      WHERE o.id = ?
        AND d.user_id = ?
    `,
    [orderId, user.id]
  );

  return rows[0] || null;
}

function generateSimulatedReply(order, messageText) {
  const text = messageText.toLowerCase();
  const isCod = order.payment_method === "cash";
  const codFormatted = Number(order.cod_amount || 0).toLocaleString("vi-VN");

  if (/lấy món|tại quán|quán|pickup|restaurant/.test(text)) {
    return `Dạ cảm ơn anh/chị nhé! Em đang ở ${order.delivery_address}, quán ${order.restaurant_name || ""} làm xong anh/chị cứ mang qua giúp em ạ.`;
  }

  if (/đang tới|gần tới|sắp tới|xuống nhận|tới nơi|arriving|here|outside/.test(text)) {
    return isCod
      ? `Ok anh/chị ơi, em đang chuẩn bị sẵn ${codFormatted}đ tiền mặt và xuống cổng nhận ngay đây ạ!`
      : "Dạ vâng, em thấy đơn đã thanh toán trước rồi. Em ra cổng nhận ngay đây ạ, cảm ơn anh/chị!";
  }

  if (/tiền|cod|cash|thanh toán|chuyển khoản/.test(text)) {
    return isCod
      ? `Đơn này thanh toán tiền mặt ${codFormatted}đ đúng không ạ? Em cầm sẵn tiền lẻ rồi ạ.`
      : "Đơn này em đã thanh toán trước trên hệ thống rồi anh/chị nhé.";
  }

  if (/kẹt xe|tắc đường|trễ|muộn|đợi|chờ|delay|traffic/.test(text)) {
    return "Không sao đâu anh/chị ơi, cứ đi cẩn thận là được ạ, em chờ được!";
  }

  if (/gọi|điện thoại|không nghe|call|phone/.test(text)) {
    return "Xin lỗi anh/chị, nãy em để máy im lặng. Em đang mở chuông và ra cổng ngay ạ!";
  }

  if (/cảm ơn|xong|chúc|thanks|thank/.test(text)) {
    return "Cảm ơn anh/chị nhiều ạ! Chúc anh/chị chạy đơn an toàn nhé.";
  }

  return `Dạ em (${order.customer_name}) đã nhận được tin nhắn cho đơn ${order.order_code}. Anh/chị giao tới ${order.delivery_address} giúp em nhé!`;
}

// 1. Lấy lịch sử chat giả lập giữa Tài xế và Khách hàng theo đơn
router.get("/orders/:id/customer-chat", async (req, res) => {
  const orderId = validOrderId(req.params.id);
  if (!orderId) {
    return res.status(400).json({ message: "Invalid order ID." });
  }

  try {
    const order = await getDriverOrder(pool, req.user, orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found for this driver." });
    }

    const [messages] = await pool.execute(
      `
        SELECT
          id,
          order_id,
          sender_type,
          message_text,
          DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at
        FROM order_customer_messages
        WHERE order_id = ? AND driver_id = ?
        ORDER BY id ASC
        LIMIT 100
      `,
      [order.id, order.driver_id]
    );

    return res.json({
      simulated: true,
      order_id: order.id,
      order_code: order.order_code,
      customer_name: order.customer_name,
      delivery_address: order.delivery_address,
      can_send: ["assigned", "delivering"].includes(order.status),
      quick_replies: [
        "Em đã tới quán và đang chờ lấy món ạ.",
        "Em đã lấy món và đang trên đường giao tới mình.",
        "Em sắp tới nơi rồi, anh/chị chuẩn bị ra nhận giúp em nhé!",
        "Đường hơi đông nên em tới trễ vài phút, mong anh/chị thông cảm ạ."
      ],
      messages,
    });
  } catch (error) {
    console.error("Load customer chat failed:", error.code || error.name);
    return res.status(500).json({ message: "Unable to load customer messages." });
  }
});

// 2. Tài xế gửi tin nhắn & nhận phản hồi giả lập từ khách hàng
router.post("/orders/:id/customer-chat", async (req, res) => {
  const orderId = validOrderId(req.params.id);
  const rawText = req.body?.message;

  if (!orderId) {
    return res.status(400).json({ message: "Invalid order ID." });
  }

  if (
    typeof rawText !== "string" ||
    !rawText.trim() ||
    rawText.trim().length > 1000
  ) {
    return res.status(400).json({
      message: "Message must contain 1–1000 characters.",
    });
  }

  const messageText = rawText.trim();

  try {
    const order = await getDriverOrder(pool, req.user, orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found for this driver." });
    }

    if (!["assigned", "delivering"].includes(order.status)) {
      return res.status(409).json({
        message: "Customer chat is only available for active deliveries.",
      });
    }

    const [driverInsert] = await pool.execute(
      `INSERT INTO order_customer_messages
         (order_id, driver_id, sender_type, message_text)
       VALUES (?, ?, 'driver', ?)`,
      [order.id, order.driver_id, messageText]
    );

    const replyText = generateSimulatedReply(order, messageText);

    const [simInsert] = await pool.execute(
      `INSERT INTO order_customer_messages
         (order_id, driver_id, sender_type, message_text)
       VALUES (?, ?, 'customer_sim', ?)`,
      [order.id, order.driver_id, replyText]
    );

    const nowIso = new Date().toISOString();

    return res.status(201).json({
      simulated: true,
      driver_message: {
        id: driverInsert.insertId,
        order_id: order.id,
        sender_type: "driver",
        message_text: messageText,
        created_at: nowIso,
      },
      customer_reply: {
        id: simInsert.insertId,
        order_id: order.id,
        sender_type: "customer_sim",
        message_text: replyText,
        created_at: nowIso,
      },
    });
  } catch (error) {
    console.error("Send customer chat failed:", error.code || error.name);
    return res.status(500).json({ message: "Unable to send customer message." });
  }
});

module.exports = router;
