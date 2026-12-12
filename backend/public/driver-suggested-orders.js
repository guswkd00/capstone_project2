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

  function formatCountdown(sec) {
    const s = Math.max(0, Number(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}m ${String(r).padStart(2, "0")}s`;
  }

  async function api(url, options = {}) {
    const response = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    const data = (await response.json().catch(() => null)) || {};
    if (!response.ok) {
      throw new Error(data.message || "Request failed.");
    }
    return data;
  }

  function injectStyles() {
    if (document.getElementById("driver-suggested-styles")) return;
    const style = document.createElement("style");
    style.id = "driver-suggested-styles";
    style.textContent = `
      .dso-tab-badge {
        display: none;
        margin-left: 5px;
        padding: 1px 6px;
        border-radius: 999px;
        background: #ee4d2d;
        color: #ffffff;
        font-size: 10px;
        font-weight: 700;
        vertical-align: middle;
        box-shadow: 0 1px 3px rgba(238, 77, 45, 0.35);
      }

      .dso-active-banner {
        margin: 0 0 12px;
        padding: 11px 13px;
        border-radius: 12px;
        background: linear-gradient(135deg, #fff7ed 0%, #fff1f2 100%);
        border: 1px solid #fdba74;
        color: #9a3412;
        font-size: 12px;
        line-height: 1.45;
        display: flex;
        align-items: flex-start;
        gap: 9px;
      }

      .dso-active-banner[hidden] {
        display: none;
      }

      .dso-active-banner-icon {
        width: 22px;
        height: 22px;
        border-radius: 7px;
        background: #ee4d2d;
        color: #ffffff;
        font-size: 11px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        margin-top: 1px;
      }

      .dso-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 10px;
      }

      .dso-title-wrap {
        display: flex;
        flex-direction: column;
        gap: 1px;
      }

      .dso-title {
        font-size: 14.5px;
        font-weight: 700;
        color: #0f172a;
        letter-spacing: -0.01em;
      }

      .dso-sub {
        font-size: 11.5px;
        color: #64748b;
      }

      .dso-refresh-btn {
        min-height: 30px;
        padding: 4px 11px;
        border-radius: 999px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        font-size: 11.5px;
        font-weight: 600;
        color: #334155;
        cursor: pointer;
        transition: all 0.15s ease;
      }

      .dso-refresh-btn:hover {
        border-color: #ee4d2d;
        color: #ee4d2d;
        background: #fff5f2;
      }

      .dso-bundle-hint {
        margin-bottom: 10px;
        padding: 9px 12px;
        border-radius: 11px;
        font-size: 11.5px;
        line-height: 1.45;
        background: #f5f3ff;
        border: 1px solid #ddd6fe;
        color: #5b21b6;
        font-weight: 500;
      }

      .dso-bundle-hint[hidden] {
        display: none;
      }

      .dso-status {
        margin: 0 0 10px;
        font-size: 12px;
        color: #64748b;
        font-weight: 500;
      }

      .dso-list {
        display: flex;
        flex-direction: column;
        gap: 11px;
      }

      .dso-empty {
        padding: 20px 16px;
        border-radius: 14px;
        border: 1.5px dashed #cbd5e1;
        background: #f8fafc;
        text-align: center;
      }

      .dso-empty-title {
        font-size: 13.5px;
        font-weight: 700;
        color: #334155;
        margin: 0 0 4px;
      }

      .dso-empty-copy {
        font-size: 12px;
        color: #64748b;
        margin: 0;
        line-height: 1.45;
      }

      .dso-card {
        border: 1.5px solid #e2e8f0;
        border-radius: 14px;
        padding: 13px;
        background: #ffffff;
        box-shadow: 0 3px 10px rgba(15, 23, 42, 0.05);
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }

      .dso-card:hover {
        border-color: #cbd5e1;
        box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08);
      }

      .dso-card-top {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        margin-bottom: 10px;
      }

      .dso-order-code {
        font-family: "JetBrains Mono", ui-monospace, monospace;
        font-size: 12.5px;
        font-weight: 700;
        color: #0f172a;
      }

      .dso-rank {
        padding: 2px 7px;
        border-radius: 999px;
        background: #eef2ff;
        color: #3730a3;
        font-size: 10px;
        font-weight: 700;
      }

      .dso-rank.is-first {
        background: #fff5f2;
        color: #d73818;
        border: 1px solid #fdba74;
      }

      .dso-bundle-pill {
        padding: 2px 7px;
        border-radius: 999px;
        background: #f3e8ff;
        color: #6b21a8;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.02em;
      }

      .dso-timer {
        margin-left: auto;
        padding: 2px 8px;
        border-radius: 999px;
        background: #fef3c7;
        color: #b45309;
        font-size: 11px;
        font-weight: 700;
      }

      .dso-timer.is-urgent {
        background: #fee2e2;
        color: #b91c1c;
      }

      .dso-route {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-left: 18px;
        margin-bottom: 10px;
      }

      .dso-route::before {
        content: "";
        position: absolute;
        left: 5px;
        top: 8px;
        bottom: 8px;
        width: 2px;
        background: repeating-linear-gradient(
          to bottom,
          #cbd5e1 0,
          #cbd5e1 4px,
          transparent 4px,
          transparent 7px
        );
      }

      .dso-stop {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 1px;
      }

      .dso-stop::before {
        content: "";
        position: absolute;
        left: -17px;
        top: 4px;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        border: 2px solid #ffffff;
        box-shadow: 0 0 0 1.5px #cbd5e1;
      }

      .dso-stop.is-pickup::before {
        background: #ee4d2d;
        box-shadow: 0 0 0 1.5px #fdba74;
      }

      .dso-stop.is-dropoff::before {
        background: #059669;
        box-shadow: 0 0 0 1.5px #6ee7b7;
      }

      .dso-stop-label {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: #64748b;
      }

      .dso-stop-name {
        font-size: 12.5px;
        font-weight: 700;
        color: #0f172a;
      }

      .dso-stop-addr {
        font-size: 11.5px;
        color: #475569;
        line-height: 1.35;
      }

      .dso-meta-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        padding: 8px 10px;
        border-radius: 10px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        font-size: 11.5px;
        font-weight: 600;
        color: #334155;
        margin-bottom: 10px;
      }

      .dso-fee {
        color: #059669;
        font-weight: 700;
      }

      .dso-pay-badge {
        margin-left: auto;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 10.5px;
        font-weight: 700;
        background: #e0f2fe;
        color: #0369a1;
      }

      .dso-pay-badge.is-cod {
        background: #fef3c7;
        color: #92400e;
      }

      .dso-actions {
        display: flex;
        gap: 8px;
      }

      .dso-btn-accept {
        flex: 1;
        min-height: 38px;
        border: 0;
        border-radius: 10px;
        background: linear-gradient(135deg, #059669 0%, #047857 100%);
        color: #ffffff;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 3px 8px rgba(5, 150, 105, 0.25);
        transition: transform 0.12s ease, opacity 0.15s ease;
      }

      .dso-btn-accept:hover:not(:disabled) {
        opacity: 0.94;
      }

      .dso-btn-accept:disabled {
        opacity: 0.45;
        cursor: not-allowed;
        box-shadow: none;
      }

      .dso-btn-decline {
        min-height: 38px;
        padding: 0 14px;
        border: 1.5px solid #cbd5e1;
        border-radius: 10px;
        background: #ffffff;
        color: #475569;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.15s ease;
      }

      .dso-btn-decline:hover:not(:disabled) {
        border-color: #ef4444;
        color: #dc2626;
        background: #fef2f2;
      }
    `;
    document.head.append(style);
  }

  function init() {
    const freeContainer = document.querySelector(".free-pick-state");
    if (!freeContainer) return;

    injectStyles();

    // Update first delivery tab label to "Suggested"
    const firstTab = document.querySelector(".delivery-tabs button");
    let badgeSpan = null;
    if (firstTab) {
      const strong = firstTab.querySelector("strong") || firstTab.firstElementChild;
      if (strong) {
        strong.textContent = "Suggested";
        badgeSpan = el("span", "", "dso-tab-badge");
        strong.append(badgeSpan);
      }
      const sub = firstTab.querySelector("small, span:last-child");
      if (sub && sub !== strong && sub !== badgeSpan) {
        sub.textContent = "Top 5 Offers";
      }
    }

    // Active tab bundled-route banner (shown when active orders >= 2)
    const activeContainer = document.querySelector(".active-sheet-content");
    const activeBundleBanner = el("div", "", "dso-active-banner");
    activeBundleBanner.hidden = true;
    const bannerIcon = el("span", "2+", "dso-active-banner-icon");
    const bannerText = el("div");
    activeBundleBanner.append(bannerIcon, bannerText);
    if (activeContainer) {
      activeContainer.prepend(activeBundleBanner);
    }

    // Build Suggested Orders view
    freeContainer.replaceChildren();
    freeContainer.style.textAlign = "left";

    const headerRow = el("div", "", "dso-header");
    const titleWrap = el("div", "", "dso-title-wrap");
    titleWrap.append(
      el("strong", "Suggested Orders", "dso-title"),
      el("span", "Matched via Top 5 DSS ranking", "dso-sub")
    );

    const refreshBtn = el("button", "↻ Refresh", "dso-refresh-btn");
    refreshBtn.type = "button";
    headerRow.append(titleWrap, refreshBtn);

    const bundleHint = el("div", "", "dso-bundle-hint");
    bundleHint.hidden = true;

    const statusMsg = el("p", "Loading suggested orders...", "dso-status");
    statusMsg.setAttribute("role", "status");

    const listEl = el("div", "", "dso-list");

    freeContainer.append(headerRow, bundleHint, statusMsg, listEl);

    let loading = false;

    function updateBadge(count) {
      if (!badgeSpan) return;
      if (count > 0) {
        badgeSpan.textContent = String(count);
        badgeSpan.style.display = "inline-block";
      } else {
        badgeSpan.style.display = "none";
      }
    }

    function updateActiveBundleBanner(activeCount, maxCount) {
      if (activeCount >= 2) {
        activeBundleBanner.hidden = false;
        bannerIcon.textContent = String(activeCount);
        bannerText.textContent =
          `Bundled Route Active (${activeCount}/${maxCount} orders). ` +
          `Tap "View stops & bundles" to follow the optimized pickup and drop-off sequence.`;
      } else {
        activeBundleBanner.hidden = true;
      }
    }

    async function respondOffer(offerId, action, cardBtnGroup) {
      cardBtnGroup.forEach(b => (b.disabled = true));
      statusMsg.textContent =
        action === "accept" ? "Accepting order..." : "Declining offer...";

      try {
        const res = await api(
          `/api/driver/suggested-orders/${offerId}/respond`,
          {
            method: "POST",
            body: JSON.stringify({ action }),
          }
        );

        statusMsg.textContent = res.message || "Offer updated.";
        await loadOffers();

        if (action === "accept") {
          document.dispatchEvent(new CustomEvent("driver:orders-refresh"));
          const tabs = document.querySelectorAll(".delivery-tabs button");
          if (tabs[1]) tabs[1].click();
          window.location.reload();
        }
      } catch (error) {
        statusMsg.textContent = error.message;
        await loadOffers();
      }
    }

    function renderOffers(data) {
      const offers = data.offers || [];
      const activeCount = Number(data.active_orders || 0);
      const maxCount = Number(data.max_active_orders || 3);

      updateBadge(offers.length);
      updateActiveBundleBanner(activeCount, maxCount);

      if (activeCount > 0) {
        bundleHint.hidden = false;
        bundleHint.textContent =
          `You currently have ${activeCount}/${maxCount} active order(s). ` +
          (activeCount < maxCount
            ? "Accepting an offer below will automatically add it to your Bundled Route."
            : "You have reached the maximum concurrent order limit.");
      } else {
        bundleHint.hidden = true;
      }

      listEl.replaceChildren();

      if (!offers.length) {
        statusMsg.textContent = "";
        const empty = el("div", "", "dso-empty");
        empty.append(
          el("p", "No suggested offers right now", "dso-empty-title"),
          el(
            "p",
            "When dispatch sends Top 5 DSS offers in your zone, they will appear here with a live countdown.",
            "dso-empty-copy"
          )
        );
        listEl.append(empty);
        return;
      }

      statusMsg.textContent = `${offers.length} offer(s) waiting for your response:`;

      for (const offer of offers) {
        const card = el("div", "", "dso-card");

        const topRow = el("div", "", "dso-card-top");
        topRow.append(el("span", offer.order_code, "dso-order-code"));

        const rankTag = el(
          "span",
          `Top #${offer.rank_position} DSS`,
          "dso-rank" + (Number(offer.rank_position) === 1 ? " is-first" : "")
        );
        topRow.append(rankTag);

        if (offer.is_bundle_candidate) {
          topRow.append(el("span", "BUNDLED", "dso-bundle-pill"));
        }

        const secLeft = Number(offer.seconds_remaining || 0);
        const timerTag = el(
          "span",
          `⏱ ${formatCountdown(secLeft)}`,
          "dso-timer" + (secLeft <= 60 ? " is-urgent" : "")
        );
        topRow.append(timerTag);

        // Route timeline (Pickup -> Drop-off)
        const route = el("div", "", "dso-route");

        const pickupStop = el("div", "", "dso-stop is-pickup");
        pickupStop.append(
          el("span", "Pickup", "dso-stop-label"),
          el("span", offer.restaurant_name || "Restaurant", "dso-stop-name")
        );
        if (offer.pickup_address) {
          pickupStop.append(el("span", offer.pickup_address, "dso-stop-addr"));
        }

        const dropoffStop = el("div", "", "dso-stop is-dropoff");
        dropoffStop.append(
          el("span", "Drop-off", "dso-stop-label"),
          el("span", offer.customer_name || "Customer", "dso-stop-name")
        );
        if (offer.delivery_address) {
          dropoffStop.append(el("span", offer.delivery_address, "dso-stop-addr"));
        }

        route.append(pickupStop, dropoffStop);

        // Fee & Payment strip
        const metaStrip = el("div", "", "dso-meta-strip");
        metaStrip.append(
          el("span", `Fee: ${formatVnd(offer.delivery_fee)}`, "dso-fee")
        );
        const isCash = offer.payment_method === "cash";
        metaStrip.append(
          el(
            "span",
            isCash ? `COD ${formatVnd(offer.cod_amount)}` : "Prepaid",
            "dso-pay-badge" + (isCash ? " is-cod" : "")
          )
        );

        // Action buttons
        const actions = el("div", "", "dso-actions");
        const acceptBtn = el(
          "button",
          offer.is_bundle_candidate ? "Accept Bundle" : "Accept Order",
          "dso-btn-accept"
        );
        acceptBtn.type = "button";
        acceptBtn.disabled = !data.can_accept_more;

        const declineBtn = el("button", "Decline", "dso-btn-decline");
        declineBtn.type = "button";

        acceptBtn.onclick = () =>
          respondOffer(offer.offer_id, "accept", [acceptBtn, declineBtn]);
        declineBtn.onclick = () =>
          respondOffer(offer.offer_id, "decline", [acceptBtn, declineBtn]);

        actions.append(acceptBtn, declineBtn);
        card.append(topRow, route, metaStrip, actions);
        listEl.append(card);
      }
    }

    async function loadOffers() {
      if (loading) return;
      loading = true;
      try {
        const data = await api("/api/driver/suggested-orders");
        renderOffers(data);
      } catch (error) {
        statusMsg.textContent = error.message;
      } finally {
        loading = false;
      }
    }

    refreshBtn.onclick = loadOffers;
    loadOffers();

    setInterval(() => {
      if (!document.hidden) loadOffers();
    }, 8000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(init, 200), {
      once: true,
    });
  } else {
    setTimeout(init, 200);
  }
})();
