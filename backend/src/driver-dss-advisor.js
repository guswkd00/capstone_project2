"use strict";

const express = require("express");
const { pool } = require("./db");
const { policy } = require("./driver-workspace-policy");

const router = express.Router();

const DEFAULT_HANOI = { lat: 21.0285, lng: 105.8542 };
const AVG_SPEED_KMH = 22;

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = deg => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

async function getSignedInDriver(db, user) {
  if (!user || user.role !== "driver") return null;
  const [rows] = await db.execute(
    `SELECT id, driver_code, full_name, zone_id, status, latitude, longitude
     FROM drivers
     WHERE user_id = ?`,
    [user.id]
  );
  return rows[0] || null;
}

// DSS #1: Demand Hotspot & Repositioning Advisor
router.get("/dss/hotspots", async (req, res) => {
  try {
    const driver = await getSignedInDriver(pool, req.user);
    if (!driver) {
      return res.status(403).json({ message: "A driver account is required." });
    }

    const driverLat = Number.isFinite(Number(driver.latitude)) && Number(driver.latitude) !== 0
      ? Number(driver.latitude)
      : DEFAULT_HANOI.lat;
    const driverLng = Number.isFinite(Number(driver.longitude)) && Number(driver.longitude) !== 0
      ? Number(driver.longitude)
      : DEFAULT_HANOI.lng;

    const [zones] = await pool.execute(`
      SELECT
        z.id,
        z.name,
        AVG(r.latitude) AS center_lat,
        AVG(r.longitude) AS center_lng,
        COUNT(DISTINCT r.id) AS restaurant_count
      FROM zones z
      LEFT JOIN restaurants r ON r.zone_id = z.id AND r.accepting_orders = 1
      WHERE z.active = 1
      GROUP BY z.id, z.name
      ORDER BY z.id ASC
    `);

    const [pendingRows] = await pool.execute(`
      SELECT
        zone_id,
        COUNT(*) AS pending_orders,
        AVG(COALESCE(delivery_fee, 0)) AS avg_fee,
        SUM(
          CASE
            WHEN due_at IS NOT NULL AND due_at <= DATE_ADD(UTC_TIMESTAMP(), INTERVAL 45 MINUTE)
            THEN 1 ELSE 0
          END
        ) AS urgent_orders
      FROM orders
      WHERE status IN ('pending', 'confirmed')
        AND zone_id IS NOT NULL
      GROUP BY zone_id
    `);

    const [supplyRows] = await pool.execute(`
      SELECT
        zone_id,
        COUNT(*) AS available_drivers
      FROM drivers
      WHERE status = 'available'
        AND zone_id IS NOT NULL
      GROUP BY zone_id
    `);

    const pendingByZone = new Map(pendingRows.map(r => [Number(r.zone_id), r]));
    const supplyByZone = new Map(
      supplyRows.map(r => [Number(r.zone_id), Number(r.available_drivers || 0)])
    );

    const ranked = zones
      .map(z => {
        const zid = Number(z.id);
        const p = pendingByZone.get(zid);
        const pendingOrders = Number(p?.pending_orders || 0);
        const urgentOrders = Number(p?.urgent_orders || 0);
        const avgFee = Math.round(Number(p?.avg_fee || 0));
        const availableDrivers = supplyByZone.get(zid) || 0;
        const ratio = Number((pendingOrders / Math.max(1, availableDrivers)).toFixed(2));

        const cLat = Number(z.center_lat) || DEFAULT_HANOI.lat;
        const cLng = Number(z.center_lng) || DEFAULT_HANOI.lng;
        const distanceKm = Number(haversineKm(driverLat, driverLng, cLat, cLng).toFixed(2));
        const travelMinutes = Math.max(1, Math.round((distanceKm / AVG_SPEED_KMH) * 60));

        // Multi-criteria Opportunity Score (0-100)
        const demandSupplyScore = clamp((ratio / 4) * 100, 0, 100);
        const proximityScore = clamp(100 - distanceKm * 12, 0, 100);
        const feeScore = avgFee > 0 ? clamp((avgFee / 40000) * 100, 0, 100) : 40;
        const urgencyScore = pendingOrders > 0 ? clamp((urgentOrders / pendingOrders) * 100, 0, 100) : 0;

        const opportunityScore = Math.round(
          0.4 * demandSupplyScore +
            0.3 * proximityScore +
            0.2 * feeScore +
            0.1 * urgencyScore
        );

        let level = "BALANCED";
        if (pendingOrders >= 3 && ratio >= 1.5) level = "HIGH DEMAND";
        else if (pendingOrders === 0 || ratio < 0.5) level = "LOW DEMAND";

        return {
          zone_id: zid,
          zone_name: z.name,
          is_current_zone: zid === Number(driver.zone_id),
          pending_orders: pendingOrders,
          urgent_orders: urgentOrders,
          available_drivers: availableDrivers,
          demand_supply_ratio: ratio,
          avg_delivery_fee: avgFee,
          distance_km: distanceKm,
          travel_minutes: travelMinutes,
          opportunity_score: opportunityScore,
          hotspot_level: level,
        };
      })
      .sort((a, b) => b.opportunity_score - a.opportunity_score);

    const best = ranked[0] || null;
    const current = ranked.find(z => z.is_current_zone) || null;

    let recommendation = "No active zones available for hotspot analysis.";
    if (best) {
      if (best.is_current_zone) {
        recommendation = `Stay in ${best.zone_name} — top opportunity score (${best.opportunity_score}/100) with ${best.pending_orders} pending order(s) and ${best.demand_supply_ratio}x demand-to-driver ratio.`;
      } else if (current && best.opportunity_score - current.opportunity_score >= 12) {
        recommendation = `Reposition to ${best.zone_name} (${best.distance_km} km · ~${best.travel_minutes} min) for a higher opportunity score (${best.opportunity_score} vs ${current.opportunity_score}) and ${best.pending_orders} pending order(s).`;
      } else {
        recommendation = `Your current zone (${current?.zone_name || "assigned zone"}) is competitive. ${best.zone_name} is slightly ahead (${best.opportunity_score}/100).`;
      }
    }

    return res.json({
      driver_zone_id: driver.zone_id,
      recommendation,
      formula: "40% Demand/Supply + 30% Proximity + 20% Avg Fee + 10% Urgency",
      zones: ranked,
    });
  } catch (error) {
    console.error("Driver hotspots DSS failed:", error.code || error.message);
    return res.status(500).json({ message: "Unable to calculate demand hotspots." });
  }
});

// DSS #2: Shift Earnings & Reward-Tier Optimizer
router.get("/dss/earnings-optimizer", async (req, res) => {
  try {
    const driver = await getSignedInDriver(pool, req.user);
    if (!driver) {
      return res.status(403).json({ message: "A driver account is required." });
    }

    const config = policy();
    const pointsPerDelivery = Number(config.points_per_delivery || 10);
    const tiers = (config.tiers || []).slice().sort((a, b) => a.points - b.points);

    const [[walletRow]] = await pool.execute(
      `SELECT points, available_cash, deposit_balance
       FROM driver_wallets
       WHERE driver_id = ?`,
      [driver.id]
    );

    const [[todayRow]] = await pool.execute(
      `SELECT
         COUNT(*) AS completed_today,
         COALESCE(SUM(delivery_fee), 0) AS earnings_today,
         AVG(
           CASE
             WHEN assigned_at IS NOT NULL AND delivered_at IS NOT NULL
             THEN GREATEST(5, TIMESTAMPDIFF(MINUTE, assigned_at, delivered_at))
             ELSE NULL
           END
         ) AS avg_minutes
       FROM orders
       WHERE driver_id = ?
         AND status = 'delivered'
         AND DATE(COALESCE(delivered_at, updated_at, created_at)) = CURDATE()`,
      [driver.id]
    );

    const [[activeRow]] = await pool.execute(
      `SELECT COUNT(*) AS active_orders
       FROM orders
       WHERE driver_id = ?
         AND status IN ('assigned', 'delivering')`,
      [driver.id]
    );

    const currentPoints = Number(walletRow?.points || 0);
    const completedToday = Number(todayRow?.completed_today || 0);
    const earningsToday = Math.round(Number(todayRow?.earnings_today || 0));
    const activeOrders = Number(activeRow?.active_orders || 0);

    const avgFee = completedToday > 0 ? Math.round(earningsToday / completedToday) : 22000;
    const avgMinutes = Math.round(Number(todayRow?.avg_minutes || 18));
    const estimatedVndPerHour = Math.round((60 / Math.max(8, avgMinutes)) * avgFee);

    const nextTier = tiers.find(t => currentPoints < t.points) || null;
    const pointsNeeded = nextTier ? Math.max(0, nextTier.points - currentPoints) : 0;
    const ordersNeeded = nextTier
      ? Math.ceil(pointsNeeded / Math.max(1, pointsPerDelivery))
      : 0;
    const estMinutesToBonus = ordersNeeded * avgMinutes;

    const bonusPerOrderUplift =
      nextTier && ordersNeeded > 0
        ? Math.round(Number(nextTier.bonus || 0) / ordersNeeded)
        : 0;
    const effectiveValuePerNextOrder = avgFee + bonusPerOrderUplift;

    let pacingBadge = "ON TRACK";
    let strategy = "";

    if (!nextTier) {
      pacingBadge = "ALL TIERS UNLOCKED";
      strategy =
        "You have unlocked all configured reward tiers! Focus on high-fee or bundled orders in high-demand zones to maximize hourly earnings.";
    } else if (ordersNeeded <= 3) {
      pacingBadge = "PUSH FOR BONUS";
      strategy =
        `Only ${ordersNeeded} more delivery(s) (~${estMinutesToBonus} min) to unlock +${Number(nextTier.bonus).toLocaleString("en-US")} VND bonus! ` +
        `This boosts your effective pay to ${effectiveValuePerNextOrder.toLocaleString("en-US")} VND/order.`;
    } else if (completedToday === 0 && activeOrders === 0) {
      pacingBadge = "START SHIFT";
      strategy =
        `Complete ${ordersNeeded} deliveries (~${Math.round(estMinutesToBonus / 60 * 10) / 10} hrs) to reach the ${nextTier.points}-pt tier (+${Number(nextTier.bonus).toLocaleString("en-US")} VND). ` +
        "Check Demand Hotspots and accept bundled offers to reach your target faster.";
    } else {
      pacingBadge = "ON TRACK";
      strategy =
        `${ordersNeeded} deliveries remaining (~${estMinutesToBonus} min) for the ${nextTier.points}-pt tier (+${Number(nextTier.bonus).toLocaleString("en-US")} VND). ` +
        `Bundling 2 orders per trip can cut time-to-bonus by ~30%.`;
    }

    return res.json({
      pacing_badge: pacingBadge,
      strategy,
      completed_today: completedToday,
      active_orders: activeOrders,
      earnings_today: earningsToday,
      avg_fee_per_order: avgFee,
      avg_minutes_per_order: avgMinutes,
      estimated_vnd_per_hour: estimatedVndPerHour,
      current_points: currentPoints,
      points_per_delivery: pointsPerDelivery,
      next_tier: nextTier,
      points_needed: pointsNeeded,
      orders_needed: ordersNeeded,
      est_minutes_to_bonus: estMinutesToBonus,
      bonus_uplift_per_order: bonusPerOrderUplift,
      effective_value_per_next_order: effectiveValuePerNextOrder,
    });
  } catch (error) {
    console.error("Driver earnings optimizer DSS failed:", error.code || error.message);
    return res.status(500).json({ message: "Unable to calculate earnings optimizer." });
  }
});

module.exports = router;
