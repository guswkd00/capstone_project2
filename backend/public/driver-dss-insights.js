(() => {
  "use strict";

  function el(tag, text = "", className = "") {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function formatVnd(amount) {
    return `${new Intl.NumberFormat("en-US").format(Math.round(Number(amount || 0)))} VND`;
  }

  async function api(url) {
    const response = await fetch(url, {
      headers: { "Content-Type": "application/json" },
    });
    const data = (await response.json().catch(() => null)) || {};
    if (!response.ok) {
      throw new Error(data.message || "Request failed.");
    }
    return data;
  }

  function svgIcon(pathD, size = 15) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", pathD);
    svg.append(path);
    return svg;
  }

  function injectStyles() {
    if (document.getElementById("driver-dss-insights-styles")) return;
    const style = document.createElement("style");
    style.id = "driver-dss-insights-styles";
    style.textContent = `
      /* Adjust quick dock to 4 compact columns when DSS button is added */
      .dss-quick-dock.has-four {
        grid-template-columns: repeat(4, 1fr) !important;
      }

      #driver-dss-dialog {
        width: min(420px, 95vw);
        max-height: 88dvh;
        padding: 0 !important;
        border: 0 !important;
        border-radius: 20px !important;
        overflow: hidden;
        background: #ffffff;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.28);
      }

      #driver-dss-dialog::backdrop {
        background: rgba(15, 23, 42, 0.5);
        backdrop-filter: blur(3px);
      }

      .ddss-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 15px 16px;
        background: linear-gradient(135deg, #ee4d2d 0%, #ff6b3d 100%);
        color: #ffffff;
      }

      .ddss-header h2 {
        margin: 0;
        font-size: 15.5px !important;
        color: #ffffff !important;
      }

      .sf-app .ddss-close {
        width: 30px !important;
        height: 30px !important;
        min-height: 30px !important;
        padding: 0 !important;
        border-radius: 50% !important;
        border: 0 !important;
        background: rgba(255, 255, 255, 0.22) !important;
        color: #ffffff !important;
        font-weight: 700 !important;
        cursor: pointer;
      }

      .ddss-tabs {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        padding: 6px;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
      }

      .sf-app .ddss-tab {
        min-height: 36px !important;
        border-radius: 10px !important;
        border: 0 !important;
        background: transparent !important;
        color: #64748b !important;
        font-size: 12.5px !important;
        font-weight: 600 !important;
        cursor: pointer;
      }

      .sf-app .ddss-tab.is-active {
        background: #ffffff !important;
        color: #ee4d2d !important;
        font-weight: 700 !important;
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
      }

      .ddss-body {
        padding: 14px 16px 18px;
        overflow-y: auto;
        max-height: calc(88dvh - 110px);
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .ddss-callout {
        padding: 12px 13px;
        border-radius: 14px;
        background: linear-gradient(135deg, #fff5f2 0%, #fffbeb 100%);
        border: 1px solid #fed7aa;
        color: #7c2d12;
        font-size: 12.5px;
        line-height: 1.48;
      }

      .ddss-callout-badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 999px;
        background: #ee4d2d;
        color: #ffffff;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.03em;
        margin-bottom: 6px;
      }

      .ddss-zone-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .ddss-zone-card {
        border: 1.5px solid #e2e8f0;
        border-radius: 14px;
        padding: 12px;
        background: #ffffff;
      }

      .ddss-zone-card.is-best {
        border-color: #fdba74;
        background: #fffaf7;
      }

      .ddss-zone-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
      }

      .ddss-zone-name {
        font-size: 13.5px;
        font-weight: 700;
        color: #0f172a;
      }

      .ddss-level {
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 10px;
        font-weight: 700;
        background: #f1f5f9;
        color: #475569;
      }

      .ddss-level.is-high {
        background: #fee2e2;
        color: #b91c1c;
      }

      .ddss-level.is-balanced {
        background: #ecfdf5;
        color: #047857;
      }

      .ddss-score-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
        font-size: 11.5px;
        font-weight: 700;
        color: #334155;
      }

      .ddss-bar {
        flex: 1;
        height: 7px;
        border-radius: 999px;
        background: #f1f5f9;
        overflow: hidden;
      }

      .ddss-bar-fill {
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #ee4d2d 0%, #f97316 100%);
      }

      .ddss-zone-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
      }

      .ddss-mini {
        background: #f8fafc;
        border-radius: 9px;
        padding: 6px 7px;
        text-align: center;
      }

      .ddss-mini small {
        display: block;
        font-size: 10px;
        color: #64748b;
      }

      .ddss-mini strong {
        font-size: 11.5px;
        color: #0f172a;
      }

      .ddss-kpi-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }

      .ddss-kpi {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 13px;
        padding: 11px;
      }

      .ddss-kpi small {
        display: block;
        font-size: 10.5px;
        color: #64748b;
        margin-bottom: 3px;
      }

      .ddss-kpi strong {
        font-size: 14.5px;
        color: #0f172a;
      }

      .ddss-kpi.is-highlight {
        background: #fff5f2;
        border-color: #fed7aa;
      }

      .ddss-kpi.is-highlight strong {
        color: #ee4d2d;
      }

      .ddss-tier-box {
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        padding: 12px;
        background: #ffffff;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .ddss-tier-head {
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        font-weight: 700;
        color: #0f172a;
      }

      .ddss-formula {
        font-size: 11px;
        color: #94a3b8;
        text-align: center;
        margin: 2px 0 0;
      }
    `;
    document.head.append(style);
  }

  function buildDssDialog() {
    const dialog = document.createElement("dialog");
    dialog.id = "driver-dss-dialog";

    const header = el("div", "", "ddss-header");
    header.append(el("h2", "Driver DSS Advisor"));
    const closeBtn = el("button", "✕", "ddss-close");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.onclick = () => dialog.close();
    header.append(closeBtn);

    const tabs = el("div", "", "ddss-tabs");
    const hotspotsTab = el("button", "Demand Hotspots", "ddss-tab is-active");
    hotspotsTab.type = "button";
    const earningsTab = el("button", "Earnings & Bonus", "ddss-tab");
    earningsTab.type = "button";
    tabs.append(hotspotsTab, earningsTab);

    const body = el("div", "", "ddss-body");
    dialog.append(header, tabs, body);
    document.body.append(dialog);

    async function loadHotspots() {
      body.replaceChildren(el("p", "Analyzing live zone demand & supply...", "muted"));
      try {
        const data = await api("/api/driver/dss/hotspots");
        body.replaceChildren();

        const callout = el("div", "", "ddss-callout");
        callout.append(
          el("span", "REPOSITIONING DSS", "ddss-callout-badge"),
          el("div", data.recommendation)
        );
        body.append(callout);

        const list = el("div", "", "ddss-zone-list");
        (data.zones || []).forEach((z, idx) => {
          const card = el("div", "", "ddss-zone-card" + (idx === 0 ? " is-best" : ""));

          const top = el("div", "", "ddss-zone-top");
          const label = z.zone_name + (z.is_current_zone ? " (You)" : "");
          top.append(el("span", label, "ddss-zone-name"));

          const levelClass =
            z.hotspot_level === "HIGH DEMAND"
              ? " is-high"
              : z.hotspot_level === "BALANCED"
                ? " is-balanced"
                : "";
          top.append(el("span", z.hotspot_level, "ddss-level" + levelClass));

          const scoreRow = el("div", "", "ddss-score-row");
          const bar = el("div", "", "ddss-bar");
          const fill = el("div", "", "ddss-bar-fill");
          fill.style.width = `${z.opportunity_score}%`;
          bar.append(fill);
          scoreRow.append(el("span", `Score ${z.opportunity_score}/100`), bar);

          const grid = el("div", "", "ddss-zone-grid");
          const m1 = el("div", "", "ddss-mini");
          m1.append(el("small", "Demand / Drivers"), el("strong", `${z.pending_orders} / ${z.available_drivers}`));
          const m2 = el("div", "", "ddss-mini");
          m2.append(el("small", "Distance"), el("strong", `${z.distance_km} km · ${z.travel_minutes}m`));
          const m3 = el("div", "", "ddss-mini");
          m3.append(el("small", "Avg Fee"), el("strong", z.avg_delivery_fee ? formatVnd(z.avg_delivery_fee) : "—"));
          grid.append(m1, m2, m3);

          card.append(top, scoreRow, grid);
          list.append(card);
        });

        body.append(list);
        if (data.formula) {
          body.append(el("p", `Model: ${data.formula}`, "ddss-formula"));
        }
      } catch (error) {
        body.replaceChildren(el("p", error.message, "muted"));
      }
    }

    async function loadEarnings() {
      body.replaceChildren(el("p", "Calculating shift earnings & bonus pace...", "muted"));
      try {
        const data = await api("/api/driver/dss/earnings-optimizer");
        body.replaceChildren();

        const callout = el("div", "", "ddss-callout");
        callout.append(
          el("span", data.pacing_badge || "SHIFT DSS", "ddss-callout-badge"),
          el("div", data.strategy)
        );
        body.append(callout);

        const kpis = el("div", "", "ddss-kpi-grid");
        const items = [
          { label: "Today's Earnings", value: formatVnd(data.earnings_today), hl: false },
          { label: "Est. Hourly Rate", value: `${formatVnd(data.estimated_vnd_per_hour)}/hr`, hl: false },
          { label: "Completed Today", value: `${data.completed_today} orders`, hl: false },
          { label: "Effective / Next Order", value: formatVnd(data.effective_value_per_next_order), hl: true },
        ];
        for (const item of items) {
          const box = el("div", "", "ddss-kpi" + (item.hl ? " is-highlight" : ""));
          box.append(el("small", item.label), el("strong", item.value));
          kpis.append(box);
        }
        body.append(kpis);

        if (data.next_tier) {
          const pct = Math.min(
            100,
            Math.round((Number(data.current_points || 0) / Number(data.next_tier.points || 1)) * 100)
          );
          const tierBox = el("div", "", "ddss-tier-box");
          const head = el("div", "", "ddss-tier-head");
          head.append(
            el("span", `Next Bonus: +${formatVnd(data.next_tier.bonus)}`),
            el("span", `${data.current_points} / ${data.next_tier.points} pts`)
          );
          const bar = el("div", "", "ddss-bar");
          const fill = el("div", "", "ddss-bar-fill");
          fill.style.width = `${pct}%`;
          bar.append(fill);

          const sub = el(
            "small",
            `Need ${data.orders_needed} more delivery(s) (~${data.est_minutes_to_bonus} min) · Bonus uplift: +${formatVnd(data.bonus_uplift_per_order)}/order`,
            "muted"
          );
          tierBox.append(head, bar, sub);
          body.append(tierBox);
        }
      } catch (error) {
        body.replaceChildren(el("p", error.message, "muted"));
      }
    }

    function selectTab(mode) {
      const isHotspots = mode === "hotspots";
      hotspotsTab.classList.toggle("is-active", isHotspots);
      earningsTab.classList.toggle("is-active", !isHotspots);
      if (isHotspots) loadHotspots();
      else loadEarnings();
    }

    hotspotsTab.onclick = () => selectTab("hotspots");
    earningsTab.onclick = () => selectTab("earnings");

    return {
      open(mode = "hotspots") {
        if (!dialog.open) dialog.showModal();
        selectTab(mode);
      },
    };
  }

  function init() {
    injectStyles();
    const dssDialog = buildDssDialog();

    // Add "DSS" button to top quick dock if present
    const dock = document.querySelector(".dss-quick-dock");
    if (dock && !dock.querySelector(".dss-advisor-trigger")) {
      dock.classList.add("has-four");
      const btn = el("button", "", "dss-dock-btn dss-advisor-trigger");
      btn.type = "button";
      const iconWrap = el("span", "", "dss-dock-icon");
      iconWrap.append(svgIcon("M18 20V10M12 20V4M6 20v-6", 15));
      btn.append(iconWrap, el("span", "Advisor"));
      btn.onclick = () => dssDialog.open("hotspots");
      dock.append(btn);
    }

    // Also add quick "Earnings & Bonus DSS" button inside Rewards screen
    const rewardCard = document.querySelector(".secondary-screen .reward-card");
    if (rewardCard && !rewardCard.querySelector(".ddss-reward-btn")) {
      const btn = el("button", "Open Shift Earnings & Bonus DSS", "dss-wallet-qr-btn ddss-reward-btn");
      btn.type = "button";
      btn.onclick = () => dssDialog.open("earnings");
      rewardCard.append(btn);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(init, 420), {
      once: true,
    });
  } else {
    setTimeout(init, 420);
  }
})();
