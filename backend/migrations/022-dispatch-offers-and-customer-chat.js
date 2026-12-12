"use strict";

async function migrate(db) {
  await db.query(`
    CREATE TABLE IF NOT EXISTS dispatch_offers (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      batch_id CHAR(36) NULL,
      order_id INT UNSIGNED NOT NULL,
      driver_id INT UNSIGNED NOT NULL,
      rank_position TINYINT UNSIGNED NOT NULL,
      dss_score DECIMAL(8,2) NOT NULL DEFAULT 0.00,
      is_bundle_candidate TINYINT(1) NOT NULL DEFAULT 0,
      status ENUM('pending','accepted','declined','expired') NOT NULL DEFAULT 'pending',
      created_by INT UNSIGNED NULL,
      expires_at DATETIME NOT NULL,
      responded_at DATETIME NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

      UNIQUE KEY uq_offer_order_driver_batch (order_id, driver_id, batch_id),
      KEY idx_offer_driver_status (driver_id, status, expires_at),
      KEY idx_offer_order_status (order_id, status),
      CONSTRAINT fk_offer_order FOREIGN KEY (order_id) REFERENCES orders(id),
      CONSTRAINT fk_offer_driver FOREIGN KEY (driver_id) REFERENCES drivers(id)
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS order_customer_messages (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      order_id INT UNSIGNED NOT NULL,
      driver_id INT UNSIGNED NOT NULL,
      sender_type ENUM('driver','customer_sim') NOT NULL,
      message_text VARCHAR(1000) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

      KEY idx_ocm_order_driver (order_id, driver_id, id),
      CONSTRAINT fk_ocm_order FOREIGN KEY (order_id) REFERENCES orders(id),
      CONSTRAINT fk_ocm_driver FOREIGN KEY (driver_id) REFERENCES drivers(id)
    )
  `);

  const [cols] = await db.query("SHOW COLUMNS FROM orders");
  if (!cols.some(c => c.Field === "bundle_group_id")) {
    await db.query(
      "ALTER TABLE orders ADD COLUMN bundle_group_id CHAR(36) NULL AFTER driver_id"
    );
  }
}

module.exports = { migrate };
