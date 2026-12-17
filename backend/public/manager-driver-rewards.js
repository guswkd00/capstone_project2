(() => {
  "use strict";

  function formatVnd(value) {
    return `${Number(value || 0).toLocaleString("vi-VN")} ₫`;
  }

  function formatDateTime(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function injectStyles() {
    if (document.getElementById("mgr-driver-rewards-styles")) return;
    const style = document.createElement("style");
    style.id = "mgr-driver-rewards-styles";
    style.textContent = `
      .mdr-section {
        margin-top: 24px;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 16px;
        box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
        overflow: hidden;
      }
      .mdr-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 18px 20px;
        background: linear-gradient(135deg, #fff5f2 0%, #ffffff 100%);
        border-bottom: 1px solid #e2e8f0;
      }
      .mdr-title-group h2 {
        margin: 0;
        font-size: 18px;
        font-weight: 800;
        color: #0f172a;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .mdr-badge {
        font-size: 11px;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 999px;
        background: #ee4d2d;
        color: #ffffff;
      }
      .mdr-title-group p {
        margin: 4px 0 0;
        font-size: 13px;
        color: #64748b;
      }
      .mdr-controls {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .mdr-search {
        min-width: 240px;
        height: 38px;
        padding: 0 12px;
        border: 1.5px solid #cbd5e1;
        border-radius: 10px;
        font-size: 13px;
        color: #0f172a;
        background: #ffffff;
        outline: none;
      }
      .mdr-search:focus {
        border-color: #ee4d2d;
        box-shadow: 0 0 0 3px rgba(238, 77, 45, 0.14);
      }
      .mdr-refresh-btn {
        height: 38px;
        padding: 0 14px;
        border-radius: 10px;
        border: 1px solid #ffd5c8;
        background: #fff5f2;
        color: #ee4d2d;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
      }
      .mdr-refresh-btn:hover {
        background: #ffe8e0;
      }
      .mdr-kpis {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 12px;
        padding: 16px 20px;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
      }
      .mdr-kpi {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 12px 14px;
      }
      .mdr-kpi small {
        display: block;
        font-size: 11.5px;
        font-weight: 600;
        color: #64748b;
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }
      .mdr-kpi strong {
        display: block;
        margin-top: 4px;
        font-size: 20px;
        font-weight: 800;
        color: #0f172a;
      }
      .mdr-kpi.is-accent strong {
        color: #ee4d2d;
      }
      .mdr-table-wrap {
        overflow-x: auto;
      }
      .mdr-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .mdr-table th {
        text-align: left;
        padding: 11px 16px;
        background: #f8fafc;
        color: #475569;
        font-size: 11.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        border-bottom: 1px solid #e2e8f0;
      }
      .mdr-table td {
        padding: 12px 16px;
        border-bottom: 1px solid #f1f5f9;
        color: #0f172a;
        vertical-align: middle;
      }
      .mdr-table tr:hover td {
        background: #fffaf8;
      }
      .mdr-driver-name {
        font-weight: 700;
        color: #0f172a;
      }
      .mdr-driver-code {
        font-family: "JetBrains Mono", monospace;
        font-size: 11.5px;
        color: #64748b;
      }
      .mdr-pts-pill {
        display: inline-flex;
        align-items: center;
        padding: 4px 10px;
        border-radius: 999px;
        background: #fff5f2;
        color: #ee4d2d;
        border: 1px solid #ffd5c8;
        font-weight: 800;
        font-size: 12.5px;
      }
      .mdr-progress-wrap {
        min-width: 155px;
      }
      .mdr-progress-track {
        height: 7px;
        border-radius: 999px;
        background: #e2e8f0;
        overflow: hidden;
        margin-top: 5px;
      }
      .mdr-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #ee4d2d, #ff7849);
        border-radius: 999px;
      }
      .mdr-next-text {
        font-size: 12px;
        color: #475569;
      }
      .mdr-next-text.is-max {
        color: #15803d;
        font-weight: 700;
      }
      .mdr-action-btn {
        padding: 7px 12px;
        border-radius: 9px;
        border: 1px solid #ee4d2d;
        background: #ffffff;
        color: #ee4d2d;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }
      .mdr-action-btn:hover {
        background: #ee4d2d;
        color: #ffffff;
      }
      .mdr-empty {
        padding: 28px;
        text-align: center;
        color: #64748b;
        font-size: 13.5px;
      }

      /* History & Manual Adjust Dialog */
      #mdr-dialog {
        width: min(560px, 95vw);
        max-height: 90dvh;
        padding: 0;
        border: 0;
        border-radius: 18px;
        overflow: hidden;
        background: #f8fafc;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.28);
      }
      #mdr-dialog::backdrop {
        background: rgba(15, 23, 42, 0.5);
        backdrop-filter: blur(3px);
      }
      .mdr-dlg-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 15px 18px;
        background: linear-gradient(135deg, #ee4d2d 0%, #f96332 100%);
        color: #ffffff;
      }
      .mdr-dlg-header h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 800;
        color: #ffffff;
      }
      .mdr-dlg-close {
        padding: 5px 12px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.35);
        background: rgba(255, 255, 255, 0.2);
        color: #ffffff;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .mdr-dlg-body {
        padding: 16px;
        max-height: calc(90dvh - 60px);
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .mdr-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        padding: 14px 16px;
      }
      .mdr-card h4 {
        margin: 0 0 10px;
        font-size: 13.5px;
        font-weight: 800;
        color: #0f172a;
      }
      .mdr-form-grid {
        display: grid;
        grid-template-columns: 140px 1fr;
        gap: 10px;
      }
      .mdr-field label {
        display: block;
        font-size: 11.5px;
        font-weight: 700;
        color: #475569;
        margin-bottom: 5px;
      }
      .mdr-field input {
        width: 100%;
        height: 38px;
        box-sizing: border-box;
        padding: 0 11px;
        border: 1.5px solid #cbd5e1;
        border-radius: 9px;
        font-size: 13px;
        color: #0f172a;
        background: #ffffff;
      }
      .mdr-field input:focus {
        outline: none;
        border-color: #ee4d2d;
      }
      .mdr-quick-row {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        margin: 10px 0 12px;
      }
      .mdr-quick-chip {
        padding: 4px 10px;
        border-radius: 8px;
        border: 1px solid #e2e8f0;
        background: #f8fafc;
        color: #334155;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .mdr-quick-chip:hover {
        border-color: #ee4d2d;
        color: #ee4d2d;
        background: #fff5f2;
      }
      .mdr-submit-btn {
        width: 100%;
        height: 40px;
        border: 0;
        border-radius: 10px;
        background: linear-gradient(135deg, #ee4d2d 0%, #f96332 100%);
        color: #ffffff;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .mdr-submit-btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .mdr-msg {
        margin: 8px 0 0;
        font-size: 12.5px;
        font-weight: 600;
      }
      .mdr-msg.ok { color: #15803d; }
      .mdr-msg.err { color: #dc2626; }
      .mdr-hist-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        max-height: 290px;
        overflow-y: auto;
      }
      .mdr-hist-item {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
        padding: 10px 12px;
        border: 1px solid #f1f5f9;
        border-radius: 10px;
        background: #f8fafc;
      }
      .mdr-hist-desc {
        font-size: 12.5px;
        font-weight: 600;
        color: #0f172a;
      }
      .mdr-hist-meta {
        font-size: 11px;
        color: #64748b;
        margin-top: 3px;
      }
      .mdr-hist-delta {
        font-size: 12.5px;
        font-weight: 800;
        white-space: nowrap;
        text-align: right;
      }
      .mdr-hist-delta.pos { color: #15803d; }
      .mdr-hist-delta.neg { color: #dc2626; }
    `;
    document.head.appendChild(style);
  }

  function init() {
    const main = document.querySelector("main") || document.body;
    if (!main || document.getElementById("mdr-rewards-section")) return;

    injectStyles();

    const section = document.createElement("section");
    section.id = "mdr-rewards-section";
    section.className = "mdr-section";
    section.setAttribute("aria-label", "Driver Rewards Management");

    section.innerHTML = `
      <div class="mdr-header">
        <div class="mdr-title-group">
          <h2>Driver Rewards <span class="mdr-badge">Points & Tiers</span></h2>
          <p>Monitor driver loyalty points, bonus payouts, tier progress, and manual Manager adjustments.</p>
        </div>
        <div class="mdr-controls">
          <input
            type="search"
            id="mdr-search-input"
            class="mdr-search"
            placeholder="Search by driver name or code..."
          >
          <button type="button" id="mdr-refresh-btn" class="mdr-refresh-btn">Refresh</button>
        </div>
      </div>
      <div class="mdr-kpis" id="mdr-kpis"></div>
      <div class="mdr-table-wrap">
        <table class="mdr-table">
          <thead>
            <tr>
              <th>Driver</th>
              <th>Zone</th>
              <th>Current Points</th>
              <th>Total Bonus Paid</th>
              <th>Next Tier Progress</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="mdr-tbody">
            <tr><td colspan="6" class="mdr-empty">Loading driver rewards...</td></tr>
          </tbody>
        </table>
      </div>
    `;

    main.appendChild(section);

    // Build History & Manual Adjustment Dialog
    const dialog = document.createElement("dialog");
    dialog.id = "mdr-dialog";
    dialog.innerHTML = `
      <div class="mdr-dlg-header">
        <h3 id="mdr-dlg-title">Driver Reward Details</h3>
        <button type="button" class="mdr-dlg-close" id="mdr-dlg-close">Close</button>
      </div>
      <div class="mdr-dlg-body">
        <div class="mdr-card" id="mdr-dlg-summary"></div>
        <div class="mdr-card">
          <h4>Manual Points Adjustment</h4>
          <form id="mdr-adjust-form">
            <div class="mdr-form-grid">
              <div class="mdr-field">
                <label for="mdr-delta-input">Points (+/-)</label>
                <input id="mdr-delta-input" type="number" step="1" placeholder="e.g. 20 or -10" required>
              </div>
              <div class="mdr-field">
                <label for="mdr-reason-input">Reason (recorded in audit log)</label>
                <input id="mdr-reason-input" type="text" minlength="3" maxlength="180" placeholder="e.g. Peak-hour rain bonus / Policy correction" required>
              </div>
            </div>
            <div class="mdr-quick-row">
              <button type="button" class="mdr-quick-chip" data-delta="10">+10 pts</button>
              <button type="button" class="mdr-quick-chip" data-delta="20">+20 pts</button>
              <button type="button" class="mdr-quick-chip" data-delta="50">+50 pts</button>
              <button type="button" class="mdr-quick-chip" data-delta="-10">-10 pts</button>
              <button type="button" class="mdr-quick-chip" data-delta="-20">-20 pts</button>
            </div>
            <button type="submit" class="mdr-submit-btn" id="mdr-submit-btn">Apply Points Adjustment</button>
            <p class="mdr-msg" id="mdr-adjust-msg"></p>
          </form>
        </div>
        <div class="mdr-card">
          <h4>Latest 30 Reward & Points Transactions</h4>
          <div class="mdr-hist-list" id="mdr-hist-list"></div>
        </div>
      </div>
    `;
    document.body.appendChild(dialog);

    const searchInput = document.getElementById("mdr-search-input");
    const refreshBtn = document.getElementById("mdr-refresh-btn");
    const kpisEl = document.getElementById("mdr-kpis");
    const tbody = document.getElementById("mdr-tbody");
    const dlgTitle = document.getElementById("mdr-dlg-title");
    const dlgSummary = document.getElementById("mdr-dlg-summary");
    const histList = document.getElementById("mdr-hist-list");
    const adjustForm = document.getElementById("mdr-adjust-form");
    const deltaInput = document.getElementById("mdr-delta-input");
    const reasonInput = document.getElementById("mdr-reason-input");
    const adjustMsg = document.getElementById("mdr-adjust-msg");
    const submitBtn = document.getElementById("mdr-submit-btn");

    let activeDriverId = null;
    let searchTimer = null;

    async function loadDriverRewards() {
      const q = searchInput.value.trim();
      const url = q
        ? `/api/fleet/driver-rewards?q=${encodeURIComponent(q)}`
        : "/api/fleet/driver-rewards";
      try {
        const res = await fetch(url);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Failed to load driver rewards.");

        const s = data.summary || {};
        const tiersLabel = (s.tiers || [])
          .map((t) => `${t.points} pts (${formatVnd(t.bonus)})`)
          .join(" · ");

        kpisEl.innerHTML = `
          <div class="mdr-kpi">
            <small>Total Fleet Points</small>
            <strong>${Number(s.total_points || 0).toLocaleString("en-US")} pts</strong>
          </div>
          <div class="mdr-kpi is-accent">
            <small>Total Bonus Paid</small>
            <strong>${formatVnd(s.total_bonus_received || 0)}</strong>
          </div>
          <div class="mdr-kpi">
            <small>Near Next Tier (≤ 40 pts)</small>
            <strong>${Number(s.near_next_tier || 0)} drivers</strong>
          </div>
          <div class="mdr-kpi">
            <small>Reward Policy</small>
            <strong style="font-size:12.5px;line-height:1.4;font-weight:700;color:#334155;">${escapeHtml(tiersLabel || "Default tiers")}</strong>
          </div>
        `;

        const drivers = data.drivers || [];
        if (!drivers.length) {
          tbody.innerHTML = `<tr><td colspan="6" class="mdr-empty">No drivers match your search.</td></tr>`;
          return;
        }

        tbody.innerHTML = drivers
          .map((d) => {
            const nextInfo = d.all_tiers_unlocked
              ? `<div class="mdr-next-text is-max">All reward tiers unlocked</div>`
              : `<div class="mdr-next-text"><strong>${d.points_to_next_tier} pts</strong> to ${d.next_tier_points}-pt tier (${formatVnd(d.next_tier_bonus)})</div>`;

            return `
              <tr>
                <td>
                  <div class="mdr-driver-name">${escapeHtml(d.full_name)}</div>
                  <div class="mdr-driver-code">${escapeHtml(d.driver_code)}</div>
                </td>
                <td>${escapeHtml(d.zone_name)}</td>
                <td><span class="mdr-pts-pill">${d.points} pts</span></td>
                <td><strong>${formatVnd(d.total_bonus_received)}</strong></td>
                <td>
                  <div class="mdr-progress-wrap">
                    ${nextInfo}
                    <div class="mdr-progress-track">
                      <div class="mdr-progress-fill" style="width:${d.progress_pct}%"></div>
                    </div>
                  </div>
                </td>
                <td>
                  <button type="button" class="mdr-action-btn" data-driver-id="${d.driver_id}">
                    History & Adjust
                  </button>
                </td>
              </tr>
            `;
          })
          .join("");

        tbody.querySelectorAll(".mdr-action-btn").forEach((btn) => {
          btn.onclick = () => openDriverDialog(Number(btn.dataset.driverId));
        });
      } catch (err) {
        tbody.innerHTML = `<tr><td colspan="6" class="mdr-empty">${escapeHtml(err.message)}</td></tr>`;
      }
    }

    async function loadDriverHistory(driverId) {
      histList.innerHTML = `<div class="mdr-empty" style="padding:14px;">Loading transactions...</div>`;
      try {
        const res = await fetch(`/api/fleet/driver-rewards/${driverId}/history`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Failed to load history.");

        const d = data.driver;
        dlgTitle.textContent = `${d.full_name} (${d.driver_code})`;
        dlgSummary.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <div>
              <div style="font-size:11.5px;color:#64748b;font-weight:700;text-transform:uppercase;">Current Balance</div>
              <div style="font-size:22px;font-weight:800;color:#ee4d2d;">${d.points} pts</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11.5px;color:#64748b;font-weight:700;text-transform:uppercase;">Next Milestone</div>
              <div style="font-size:13px;font-weight:700;color:#0f172a;">
                ${
                  d.all_tiers_unlocked
                    ? "All reward tiers unlocked"
                    : `${d.points_to_next_tier} pts left → ${d.next_tier_points} pts (${formatVnd(d.next_tier_bonus)})`
                }
              </div>
            </div>
          </div>
        `;

        const entries = data.entries || [];
        if (!entries.length) {
          histList.innerHTML = `<div class="mdr-empty" style="padding:14px;">No points or reward transactions yet.</div>`;
          return;
        }

        histList.innerHTML = entries
          .map((e) => {
            const isBonus = e.entry_type === "reward_bonus";
            const isAdj = e.entry_type === "manager_points_adjustment";
            const typeTag = isBonus
              ? "Reward Bonus"
              : isAdj
              ? "Manager Adjustment"
              : "Delivery Points";
            const deltaText = isBonus
              ? `+${formatVnd(e.cash_delta)}`
              : `${e.points_delta > 0 ? "+" : ""}${e.points_delta} pts`;
            const deltaClass = (isBonus ? e.cash_delta : e.points_delta) >= 0 ? "pos" : "neg";

            return `
              <div class="mdr-hist-item">
                <div>
                  <div class="mdr-hist-desc">${escapeHtml(e.description)}</div>
                  <div class="mdr-hist-meta">${typeTag} · ${formatDateTime(e.created_at)}</div>
                </div>
                <div class="mdr-hist-delta ${deltaClass}">${deltaText}</div>
              </div>
            `;
          })
          .join("");
      } catch (err) {
        histList.innerHTML = `<div class="mdr-empty" style="padding:14px;color:#dc2626;">${escapeHtml(err.message)}</div>`;
      }
    }

    function openDriverDialog(driverId) {
      activeDriverId = driverId;
      adjustMsg.textContent = "";
      adjustMsg.className = "mdr-msg";
      deltaInput.value = "";
      reasonInput.value = "";
      if (!dialog.open) dialog.showModal();
      loadDriverHistory(driverId);
    }

    dialog.querySelectorAll(".mdr-quick-chip").forEach((chip) => {
      chip.onclick = () => {
        deltaInput.value = chip.dataset.delta;
        deltaInput.focus();
      };
    });

    adjustForm.onsubmit = async (event) => {
      event.preventDefault();
      if (!activeDriverId) return;
      submitBtn.disabled = true;
      adjustMsg.textContent = "Saving adjustment...";
      adjustMsg.className = "mdr-msg";
      try {
        const res = await fetch(
          `/api/fleet/driver-rewards/${activeDriverId}/adjust`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              points_delta: Number(deltaInput.value),
              reason: reasonInput.value.trim(),
            }),
          }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Adjustment failed.");

        adjustMsg.textContent = data.message || "Points updated successfully.";
        adjustMsg.className = "mdr-msg ok";
        deltaInput.value = "";
        reasonInput.value = "";
        await Promise.all([loadDriverHistory(activeDriverId), loadDriverRewards()]);
      } catch (err) {
        adjustMsg.textContent = err.message;
        adjustMsg.className = "mdr-msg err";
      } finally {
        submitBtn.disabled = false;
      }
    };

    document.getElementById("mdr-dlg-close").onclick = () => dialog.close();
    refreshBtn.onclick = loadDriverRewards;
    searchInput.addEventListener("input", () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(loadDriverRewards, 220);
    });

    loadDriverRewards();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
