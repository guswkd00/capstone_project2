"use strict";

const { pool } = require("../src/db");
const { migrate } = require("../migrations/022-dispatch-offers-and-customer-chat");

(async () => {
  try {
    await migrate(pool);
    console.log("Migration 022 completed successfully.");
  } catch (error) {
    console.error("Migration 022 failed:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
