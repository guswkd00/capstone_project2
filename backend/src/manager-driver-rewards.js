"use strict";

const crypto = require("crypto");
const express = require("express");
const { pool } = require("./db");
const { policy } = require("./driver-workspace-policy");

const router = express.Router();

function computeTierInfo(points, config = policy()) {
  const pts = Math.max(0, Number(points) || 0);
  const tiers = [...(config.tiers || [])].sort((a, b) => a.points - b.points);
  const unlocked = tiers.filter((t) => pts >= t.points);
  const nextTier = tiers.find((t) => pts < t.points) || null;
  const currentTier = unlocked.length ? unlocked[unlocked.length - 1] : null;
  const prevThreshold = currentTier ? currentTier.points : 0;

  let progressPct = 100;
  if (nextTier) {
    const span = Math.max(1, nextTier.points - prevThreshold);
    progressPct = Math.min(
      100,
      Math.max(0, Math.round(((pts - prevThreshold) / span) * 100))
    );
  }

  return {
    points: pts,
    current_tier_points: currentTier ? currentTier.points : 0,
    next_tier_points: nextTier ? nextTier.points : null,
    next_tier_bonus: nextTier ? nextTier.bonus : 0,
    points_to_next_tier: nextTier ? Math.max(0, nextTier.points - pts) : 0,
    progress_pct: progressPct,
    all_tiers_unlocked: !nextTier,
  };
}

// GET /api/fleet/driver-rewards?q=
router.get("/driver-rewards", async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim().toLowerCase();
    const config = policy();

    const [rows] = await pool.query(`
      SELECT
        d.id AS driver_id,
        d.driver_code,
        d.full_name,
        d.status,
        z.name AS zone_name,
        COALESCE(w.points, 0) AS points,
        COALESCE(w.cash_balance, 0) AS cash_balance,
        COALESCE(b.total_bonus_received, 0) AS total_bonus_received,
        COALESCE(b.bonus_count, 0) AS bonus_count,
        COALESCE(b.adjustment_count, 0) AS adjustment_count
      FROM drivers d
      LEFT JOIN zones z ON z.id = d.zone_id
      LEFT JOIN driver_wallets w ON w.driver_id = d.id
      LEFT JOIN (
        SELECT
          driver_id,
          SUM(CASE WHEN entry_type = 'reward_bonus' THEN cash_delta ELSE 0 END) AS total_bonus_received,
          SUM(CASE WHEN entry_type = 'reward_bonus' THEN 1 ELSE 0 END) AS bonus_count,
          SUM(CASE WHEN entry_type = 'manager_points_adjustment' THEN 1 ELSE 0 END) AS adjustment_count
        FROM driver_wallet_entries
        GROUP BY driver_id
      ) b ON b.driver_id = d.id
      ORDER BY COALESCE(w.points, 0) DESC, d.id ASC
    `);

    const allDrivers = rows.map((row) => {
      const tier = computeTierInfo(row.points, config);
      return {
        driver_id: Number(row.driver_id),
        driver_code: row.driver_code,
        full_name: row.full_name,
        status: row.status,
        zone_name: row.zone_name || "Unassigned",
        points: tier.points,
        cash_balance: Number(row.cash_balance || 0),
        total_bonus_received: Number(row.total_bonus_received || 0),
        bonus_count: Number(row.bonus_count || 0),
        adjustment_count: Number(row.adjustment_count || 0),
        ...tier,
      };
    });

    const filtered = q
      ? allDrivers.filter(
          (d) =>
            String(d.full_name || "").toLowerCase().includes(q) ||
            String(d.driver_code || "").toLowerCase().includes(q)
        )
      : allDrivers;

    const summary = {
      total_drivers: allDrivers.length,
      total_points: allDrivers.reduce((s, d) => s + d.points, 0),
      total_bonus_received: allDrivers.reduce((s, d) => s + d.total_bonus_received, 0),
      near_next_tier: allDrivers.filter(
        (d) => d.next_tier_points !== null && d.points_to_next_tier <= 40
      ).length,
      tiers: config.tiers,
      points_per_delivery: config.points_per_delivery,
    };

    res.json({ summary, drivers: filtered });
  } catch (err) {
    next(err);
  }
});

// GET /api/fleet/driver-rewards/:driverId/history
router.get("/driver-rewards/:driverId/history", async (req, res, next) => {
  try {
    const driverId = Number(req.params.driverId);
    if (!Number.isSafeInteger(driverId) || driverId <= 0) {
      return res.status(400).json({ message: "Invalid driver ID." });
    }

    const [drivers] = await pool.execute(
      `SELECT d.id, d.driver_code, d.full_name, COALESCE(w.points, 0) AS points
       FROM drivers d
       LEFT JOIN driver_wallets w ON w.driver_id = d.id
       WHERE d.id = ?`,
      [driverId]
    );

    if (!drivers.length) {
      return res.status(404).json({ message: "Driver not found." });
    }

    const [entries] = await pool.execute(
      `SELECT id, event_key, entry_type, cash_delta, points_delta, description, created_at
       FROM driver_wallet_entries
       WHERE driver_id = ?
         AND (
           points_delta <> 0
           OR entry_type IN ('reward_bonus', 'manager_points_adjustment')
         )
       ORDER BY id DESC
       LIMIT 30`,
      [driverId]
    );

    const config = policy();
    const tier = computeTierInfo(drivers[0].points, config);

    res.json({
      driver: {
        driver_id: Number(drivers[0].id),
        driver_code: drivers[0].driver_code,
        full_name: drivers[0].full_name,
        ...tier,
      },
      entries: entries.map((e) => ({
        id: Number(e.id),
        entry_type: e.entry_type,
        cash_delta: Number(e.cash_delta || 0),
        points_delta: Number(e.points_delta || 0),
        description: e.description,
        created_at: e.created_at,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/fleet/driver-rewards/:driverId/adjust
router.post("/driver-rewards/:driverId/adjust", async (req, res, next) => {
  const driverId = Number(req.params.driverId);
  const delta = Number(req.body?.points_delta);
  const reason = String(req.body?.reason || "").trim();

  if (!Number.isSafeInteger(driverId) || driverId <= 0) {
    return res.status(400).json({ message: "Invalid driver ID." });
  }
  if (!Number.isSafeInteger(delta) || delta === 0 || Math.abs(delta) > 10000) {
    return res.status(400).json({
      message: "Points adjustment must be a non-zero integer between -10,000 and +10,000.",
    });
  }
  if (reason.length < 3 || reason.length > 180) {
    return res.status(400).json({
      message: "Please enter a clear reason (3 to 180 characters).",
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [driverRows] = await conn.execute(
      "SELECT id, driver_code, full_name FROM drivers WHERE id = ?",
      [driverId]
    );
    if (!driverRows.length) {
      await conn.rollback();
      return res.status(404).json({ message: "Driver not found." });
    }

    await conn.execute(
      "INSERT IGNORE INTO driver_wallets (driver_id) VALUES (?)",
      [driverId]
    );

    const [walletRows] = await conn.execute(
      "SELECT points FROM driver_wallets WHERE driver_id = ? FOR UPDATE",
      [driverId]
    );
    const currentPoints = Number(walletRows[0]?.points || 0);
    const nextPoints = currentPoints + delta;

    if (nextPoints < 0) {
      await conn.rollback();
      return res.status(400).json({
        message: `Cannot deduct ${Math.abs(delta)} points — driver currently has only ${currentPoints} points.`,
      });
    }

    await conn.execute(
      "UPDATE driver_wallets SET points = ? WHERE driver_id = ?",
      [nextPoints, driverId]
    );

    const managerLabel =
      (req.user?.full_name || req.user?.email || "Manager").trim().slice(0, 50);
    const auditDesc = `[Manager: ${managerLabel}] ${reason}`.slice(0, 255);
    const eventKey = `mgr-pts-${crypto.randomUUID()}`;

    await conn.execute(
      `INSERT INTO driver_wallet_entries (
        driver_id, event_key, entry_type, cash_delta, deposit_delta, points_delta, description
      ) VALUES (?, ?, 'manager_points_adjustment', 0, 0, ?, ?)`,
      [driverId, eventKey, delta, auditDesc]
    );

    await conn.commit();

    const tier = computeTierInfo(nextPoints, policy());
    res.json({
      message: `Updated ${driverRows[0].full_name} (${delta > 0 ? "+" : ""}${delta} pts).`,
      driver: {
        driver_id: driverId,
        driver_code: driverRows[0].driver_code,
        full_name: driverRows[0].full_name,
        ...tier,
      },
    });
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      // ignore rollback error
    }
    next(err);
  } finally {
    conn.release();
  }
});

module.exports = router;
