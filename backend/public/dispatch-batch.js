(() => {
  "use strict";

  function el(tag, text = "", className = "") {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function formatVnd(amount) {
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return "";
    return `${Math.round(num).toLocaleString("en-US")} VND`;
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
    if (document.getElementById("batch-dispatch-styles")) return;
    const style = document.createElement("style");
    [invalid URL] = "batch-dispatch-styles";
    style.textContent = `
      #batch-dispatch-panel {
        margin: 20px 0 24px;
        padding: 22px 24px;
        background: #ffffff;
        border: 1.5px solid #cbd5e1;
        border-radius: 16px;
        box-shadow: 0 4px 12px -2px rgba(15, 23, 42, 0.07);
      }

      #batch-dispatch-panel .bd-header {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 16px;
      }

      #batch-dispatch-panel .bd-title {
        margin: 0 0 4px;
        font-size: 19px;
        font-weight: 700;
        color: #0f172a;
        letter-spacing: -0.015em;
      }

      #batch-dispatch-panel .bd-subtitle {
        margin: 0;
        font-size: 13.5px;
        color: #64748b;
        max-width: 720px;
      }

      #batch-dispatch-panel .bd-counters {
        display: flex;
        gap: 8px;
        align-items: center;
        flex-shrink: 0;
      }

      #batch-dispatch-panel .bd-pill {
        display: inline-flex;
        align-items: center;
        padding: 5px 12px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
        background: #f1f5f9;
        color: #334155;
        border: 1px solid #cbd5e1;
      }

      #batch-dispatch-panel .bd-pill.is-active {
        background: #fff5f2;
        color: #d73818;
        border-color: #fdba74;
      }

      #batch-dispatch-panel .bd-toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        align-items: center;
        justify-content: space-between;
        padding: 12px 14px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        margin-bottom: 14px;
      }

      #batch-dispatch-panel .bd-toolbar-left,
      #batch-dispatch-panel .bd-toolbar-right {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }

      #batch-dispatch-panel .bd-search {
        padding: 8px 12px;
        border: 1.5px solid #cbd5e1;
        border-radius: 8px;
        font: inherit;
        font-size: 13px;
        color: #0f172a;
        background: #ffffff;
        width: 220px;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }

      #batch-dispatch-panel .bd-search:focus {
        outline: none;
        border-color: #ee4d2d;
        box-shadow: 0 0 0 3px rgba(238, 77, 45, 0.14);
      }

      #batch-dispatch-panel label.bd-select-all {
        display: inline-flex;
        flex-direction: row;
        align-items: center;
        gap: 7px;
        min-width: 0;
        padding: 7px 11px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        font-size: 13px;
        font-weight: 600;
        color: #334155;
        cursor: pointer;
        user-select: none;
      }

      #batch-dispatch-panel label.bd-select-all input {
        margin: 0;
        width: 15px;
        height: 15px;
        accent-color: #ee4d2d;
        cursor: pointer;
      }

      #batch-dispatch-panel .bd-select {
        padding: 8px 12px;
        font-size: 13px;
        border: 1.5px solid #cbd5e1;
        border-radius: 8px;
        background: #ffffff;
        color: #0f172a;
        font-weight: 600;
      }

      #batch-dispatch-panel .bd-btn {
        padding: 8px 14px;
        font-size: 13px;
        font-weight: 600;
        border-radius: 8px;
        border: 1.5px solid #cbd5e1;
        background: #ffffff;
        color: #1e293b;
        cursor: pointer;
        transition: all 0.15s ease;
        white-space: nowrap;
      }

      #batch-dispatch-panel .bd-btn:hover:not(:disabled) {
        border-color: #64748b;
        background: #f8fafc;
      }

      #batch-dispatch-panel .bd-btn-primary {
        background: #ee4d2d;
        border-color: #ee4d2d;
        color: #ffffff;
      }

      #batch-dispatch-panel .bd-btn-primary:hover:not(:disabled) {
        background: #d73818;
        border-color: #d73818;
      }

      #batch-dispatch-panel .bd-btn-success {
        background: #059669;
        border-color: #059669;
        color: #ffffff;
      }

      #batch-dispatch-panel .bd-btn-success:hover:not(:disabled) {
        background: #047857;
        border-color: #047857;
      }

      #batch-dispatch-panel .bd-status {
        margin: 0 0 12px;
        font-size: 13px;
        font-weight: 600;
        color: #475569;
      }

      #batch-dispatch-panel .bd-status.is-error {
        color: #dc2626;
      }

      #batch-dispatch-panel .bd-status.is-success {
        color: #059669;
      }

      #batch-dispatch-panel .bd-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
        gap: 10px;
        max-height: 270px;
        overflow-y: auto;
        overflow-x: hidden;
        padding: 2px 4px 4px 2px;
      }

      #batch-dispatch-panel label.bd-order-card {
        display: flex;
        flex-direction: row;
        align-items: flex-start;
        gap: 10px;
        min-width: 0;
        padding: 12px;
        border: 1.5px solid #e2e8f0;
        border-radius: 12px;
        background: #ffffff;
        cursor: pointer;
        transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
      }

      #batch-dispatch-panel label.bd-order-card:hover {
        border-color: #94a3b8;
        background: #f8fafc;
      }

      #batch-dispatch-panel label.bd-order-card.is-selected {
        border-color: #ee4d2d;
        background: #fff5f2;
        box-shadow: 0 0 0 2px rgba(238, 77, 45, 0.12);
      }

      #batch-dispatch-panel label.bd-order-card input {
        margin: 2px 0 0;
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        accent-color: #ee4d2d;
        cursor: pointer;
      }

      #batch-dispatch-panel .bd-order-body {
        min-width: 0;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      #batch-dispatch-panel .bd-order-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }

      #batch-dispatch-panel .bd-order-code {
        font-family: "JetBrains Mono", monospace;
        font-size: 12.5px;
        font-weight: 700;
        color: #0f172a;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      #batch-dispatch-panel .bd-order-badge {
        font-size: 10.5px;
        font-weight: 700;
        text-transform: uppercase;
        padding: 2px 7px;
        border-radius: 999px;
        background: #fef3c7;
        color: #92400e;
        flex-shrink: 0;
      }

      #batch-dispatch-panel .bd-order-meta {
        font-size: 12.5px;
        font-weight: 500;
        color: #475569;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      #batch-dispatch-panel .bd-order-amount {
        font-size: 12px;
        font-weight: 700;
        color: #059669;
      }

      #batch-dispatch-panel .bd-results {
        margin-top: 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      #batch-dispatch-panel .bd-results-title {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
        color: #0f172a;
      }

      #batch-dispatch-panel .bd-result-card {
        border: 1.5px solid #e2e8f0;
        border-radius: 12px;
        padding: 14px 16px;
        background: #f8fafc;
      }

      #batch-dispatch-panel .bd-result-head {
        font-size: 13.5px;
        font-weight: 700;
        color: #0f172a;
        margin-bottom: 10px;
      }

      #batch-dispatch-panel .bd-driver-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      #batch-dispatch-panel .bd-driver-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 12px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        font-size: 13px;
      }

      #batch-dispatch-panel .bd-rank {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 22px;
        height: 22px;
        border-radius: 999px;
        background: #0f172a;
        color: #ffffff;
        font-size: 11px;
        font-weight: 700;
        margin-right: 6px;
      }

      #batch-dispatch-panel .bd-rank.is-top {
        background: #ee4d2d;
      }

      #batch-dispatch-panel .bd-metrics {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        font-size: 12px;
        color: #475569;
      }

      #batch-dispatch-panel .bd-score {
        padding: 2px 8px;
        border-radius: 999px;
        background: #ecfdf5;
        color: #065f46;
        font-weight: 700;
      }

      #batch-dispatch-panel .bd-bundle-tag {
        padding: 2px 8px;
        border-radius: 999px;
        background: #ede9fe;
        color: #5b21b6;
        font-weight: 700;
      }

      @media (max-width: 768px) {
        #batch-dispatch-panel { padding: 16px; }
        #batch-dispatch-panel .bd-search { width: 100%; }
      }
    `;
    document.head.append(style);
  }

  function init() {
    const toolbar = document.querySelector("main .toolbar");
    if (!toolbar) return;

    injectStyles();

    const section = el("section", "", "card");
    [invalid URL] = "batch-dispatch-panel";

    // Header
    const header = el("div", "", "bd-header");
    const headerText = el("div");
    headerText.append(
      el("h2", "Batch Dispatch · Top 5 Offers & Auto-Assign", "bd-title"),
      el(
        "p",
        "Select multiple pending orders to preview Top 5 DSS driver matches, broadcast offers to Driver Suggested Orders, or auto-assign the highest-ranked driver.",
        "bd-subtitle"
      )
    );

    const counters = el("div", "", "bd-counters");
    const pendingPill = el("span", "0 Pending", "bd-pill");
    const selectedPill = el("span", "0 Selected", "bd-pill");
    counters.append(pendingPill, selectedPill);
    header.append(headerText, counters);

    // Action Toolbar
    const controls = el("div", "", "bd-toolbar");
    const leftGroup = el("div", "", "bd-toolbar-left");
    const rightGroup = el("div", "", "bd-toolbar-right");

    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "bd-search";
    searchInput.placeholder = "Search order code or customer...";
    searchInput.setAttribute("aria-label", "Filter pending orders");

    const selectAllWrap = el("label", "", "bd-select-all");
    const selectAll = document.createElement("input");
    selectAll.type = "checkbox";
    selectAllWrap.append(selectAll, document.createTextNode("Select all"));

    const ttlSelect = el("select", "", "bd-select");
    ttlSelect.setAttribute("aria-label", "Offer expiration time");
    for (const [val, label] of [
      ["3", "Offer TTL: 3 min"],
      ["5", "Offer TTL: 5 min"],
      ["10", "Offer TTL: 10 min"],
    ]) {
      ttlSelect.append(new Option(label, val, val === "5", val === "5"));
    }

    leftGroup.append(searchInput, selectAllWrap, ttlSelect);

    const previewBtn = el("button", "Preview Top 5", "bd-btn");
    previewBtn.type = "button";

    const offerBtn = el("button", "Send Top 5 Offers", "bd-btn bd-btn-primary");
    offerBtn.type = "button";

    const autoBtn = el("button", "Auto-Assign Top 1", "bd-btn bd-btn-success");
    autoBtn.type = "button";

    const reloadBtn = el("button", "↻ Refresh", "bd-btn");
    reloadBtn.type = "button";

    rightGroup.append(previewBtn, offerBtn, autoBtn, reloadBtn);
    controls.append(leftGroup, rightGroup);

    const status = el("p", "", "bd-status");
    status.setAttribute("role", "status");

    const orderList = el("div", "", "bd-grid");
    const resultsBox = el("div", "", "bd-results");

    section.append(header, controls, status, orderList, resultsBox);
    toolbar.before(section);

    let pendingOrders = [];
    const selectedIds = new Set();

    function setStatus(message, tone = "") {
      status.textContent = message;
      status.className = "bd-status" + (tone ? ` is-${tone}` : "");
    }

    function setBusy(busy) {
      previewBtn.disabled = busy;
      offerBtn.disabled = busy;
      autoBtn.disabled = busy;
      reloadBtn.disabled = busy;
    }

    function getFilteredOrders() {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) return pendingOrders;
      return pendingOrders.filter(o => {
        const hay = `${o.order_code || ""} ${o.customer_name || ""} ${[invalid URL]_name || ""}`.toLowerCase();
        return hay.includes(q);
      });
    }

    function updateCounters() {
      const filtered = getFilteredOrders();
      pendingPill.textContent = `${pendingOrders.length} Pending`;
      selectedPill.textContent = `${selectedIds.size} Selected`;
      selectedPill.className =
        "bd-pill" + (selectedIds.size > 0 ? " is-active" : "");
      selectAll.checked =
        filtered.length > 0 && filtered.every(o => selectedIds.has([invalid URL]));
    }

    function renderOrderList() {
      orderList.replaceChildren();
      const visible = getFilteredOrders();
      updateCounters();

      if (!visible.length) {
        orderList.append(
          el(
            "p",
            pendingOrders.length
              ? "No pending orders match your search."
              : "No pending orders awaiting dispatch.",
            "muted"
          )
        );
        return;
      }

      for (const order of visible) {
        const isSelected = selectedIds.has([invalid URL]);
        const card = el(
          "label",
          "",
          "bd-order-card" + (isSelected ? " is-selected" : "")
        );

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = isSelected;
        cb.onchange = () => {
          if (cb.checked) selectedIds.add([invalid URL]);
          else selectedIds.delete([invalid URL]);
          card.classList.toggle("is-selected", cb.checked);
          updateCounters();
        };

        const body = el("div", "", "bd-order-body");
        const top = el("div", "", "bd-order-top");
        top.append(
          el("span", order.order_code || `#${[invalid URL]}`, "bd-order-code"),
          el("span", order.status || "pending", "bd-order-badge")
        );

        body.append(top);
        body.append(
          el("div", `Customer: ${order.customer_name || "Guest"}`, "bd-order-meta")
        );

        if ([invalid URL]_name) {
          body.append(
            el("div", `Store: ${[invalid URL]_name}`, "bd-order-meta")
          );
        }

        const amountText = formatVnd([invalid URL]_amount);
        if (amountText) {
          body.append(el("div", amountText, "bd-order-amount"));
        }

        card.append(cb, body);
        orderList.append(card);
      }
    }

    function renderTop5(items, modeLabel) {
      resultsBox.replaceChildren();
      resultsBox.append(el("h3", modeLabel, "bd-results-title"));

      for (const item of items) {
        const box = el("div", "", "bd-result-card");
        const routeParts = [[invalid URL]_name, item.customer_name].filter(Boolean);
        box.append(
          el(
            "div",
            `${item.order_code}${routeParts.length ? " — " + routeParts.join(" → ") : ""}`,
            "bd-result-head"
          )
        );

        const list = item.top5 || [];
        if (!list.length) {
          box.append(
            el(
              "p",
              item.reason || item.skipped_reason || "No eligible drivers found.",
              "muted"
            )
          );
          resultsBox.append(box);
          continue;
        }

        const ul = el("ul", "", "bd-driver-list");
        list.forEach((d, idx) => {
          const li = el("li", "", "bd-driver-row");

          const left = el("div");
          left.append(
            el("span", `#${idx + 1}`, "bd-rank" + (idx === 0 ? " is-top" : "")),
            el("strong", `${d.driver_code} · ${d.full_name}`)
          );

          const metrics = el("div", "", "bd-metrics");
          metrics.append(
            el("span", `DSS ${d.score}`, "bd-score"),
            el("span", `Pickup: ${d.pickup_km} km`),
            el("span", `ETA: ${d.eta_minutes} min`),
            el("span", `Active: ${d.active_orders}`)
          );
          if ([invalid URL]_bundle_candidate) {
            metrics.append(el("span", "Bundled", "bd-bundle-tag"));
          }

          li.append(left, metrics);
          ul.append(li);
        });

        box.append(ul);
        resultsBox.append(box);
      }
    }

    async function loadPendingOrders() {
      setBusy(true);
      setStatus("Loading pending orders...");
      try {
        const result = await api("/api/orders");
        pendingOrders = (result.data || []).filter(o =>
          ["pending", "confirmed"].includes(o.status)
        );
        selectedIds.clear();
        renderOrderList();
        setStatus(
          pendingOrders.length
            ? `${pendingOrders.length} pending orders ready for dispatch.`
            : "All orders have been dispatched."
        );
      } catch (error) {
        setStatus(error.message, "error");
      } finally {
        setBusy(false);
      }
    }

    searchInput.oninput = renderOrderList;

    selectAll.onchange = () => {
      const visible = getFilteredOrders();
      if (selectAll.checked) {
        visible.forEach(o => selectedIds.add([invalid URL]));
      } else {
        visible.forEach(o => selectedIds.delete([invalid URL]));
      }
      renderOrderList();
    };

    reloadBtn.onclick = loadPendingOrders;

    previewBtn.onclick = async () => {
      if (!selectedIds.size) {
        setStatus("Please select at least 1 order first.", "error");
        return;
      }
      setBusy(true);
      setStatus(`Calculating Top 5 drivers for ${selectedIds.size} selected order(s)...`);
      try {
        const data = await api("/api/dispatch/batch-recommendations", {
          method: "POST",
          body: JSON.stringify({ order_ids: [...selectedIds] }),
        });
        renderTop5(data.results || [], "Top 5 Recommended Drivers per Order");
        setStatus(`Computed Top 5 recommendations for ${data.count} order(s).`, "success");
      } catch (error) {
        setStatus(error.message, "error");
      } finally {
        setBusy(false);
      }
    };

    offerBtn.onclick = async () => {
      if (!selectedIds.size) {
        setStatus("Please select at least 1 order to broadcast offers.", "error");
        return;
      }
      setBusy(true);
      setStatus(`Broadcasting offers to Top 5 drivers for ${selectedIds.size} order(s)...`);
      try {
        const data = await api("/api/dispatch/batch-offer", {
          method: "POST",
          body: JSON.stringify({
            order_ids: [...selectedIds],
            ttl_minutes: Number(ttlSelect.value),
          }),
        });
        renderTop5(
          data.summary || [],
          `Top 5 Offers Sent (Valid for ${data.ttl_minutes} min)`
        );
        setStatus(data.message || "Offers broadcast successfully.", "success");
      } catch (error) {
        setStatus(error.message, "error");
      } finally {
        setBusy(false);
      }
    };

    autoBtn.onclick = async () => {
      if (!selectedIds.size) {
        setStatus("Please select at least 1 order to auto-assign.", "error");
        return;
      }
      setBusy(true);
      setStatus(`Auto-assigning Top 1 drivers for ${selectedIds.size} order(s)...`);
      try {
        const data = await api("/api/dispatch/auto-assign", {
          method: "POST",
          body: JSON.stringify({ order_ids: [...selectedIds] }),
        });
        resultsBox.replaceChildren();
        resultsBox.append(
          el(
            "h3",
            `Auto-Assign Complete: ${data.assigned_count} assigned, ${data.skipped_count} skipped`,
            "bd-results-title"
          )
        );
        const ul = el("ul", "", "bd-driver-list");
        for (const a of data.assigned || []) {
          const li = el("li", "", "bd-driver-row");
          li.append(
            el("strong", `${a.order_code} → ${a.driver_code} (${a.full_name})`)
          );
          const metrics = el("div", "", "bd-metrics");
          metrics.append(el("span", `DSS ${a.score}`, "bd-score"));
          if ([invalid URL]_bundled) {
            metrics.append(el("span", "Bundled", "bd-bundle-tag"));
          }
          li.append(metrics);
          ul.append(li);
        }
        resultsBox.append(ul);
        setStatus(data.message || "Auto-assign completed.", "success");
        await loadPendingOrders();
        document.getElementById("refresh-dispatch")?.click();
      } catch (error) {
        setStatus(error.message, "error");
      } finally {
        setBusy(false);
      }
    };

    loadPendingOrders();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
