(() => {
  "use strict";

  function el(tag, text = "", className = "") {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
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

  function init() {
    const toolbar = document.querySelector("main .toolbar");
    if (!toolbar) return;

    const section = el("section", "", "card");
    section.id = "batch-dispatch-panel";
    section.style.margin = "18px 0";

    const title = el("h2", "Batch Dispatch · Top 5 Offers & Auto-Assign");
    const desc = el(
      "p",
      "Chọn nhiều đơn hàng chờ điều phối cùng lúc để xem Top 5 tài xế phù hợp nhất, " +
        "gửi lời mời vào mục Suggested Orders của tài xế, hoặc tự động gán Top 1 DSS.",
      "muted"
    );

    const controls = el("div");
    controls.style.cssText =
      "display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0;";

    const selectAllWrap = el("label");
    selectAllWrap.style.cssText =
      "display:inline-flex;align-items:center;gap:6px;font-weight:600;cursor:pointer;";
    const selectAll = document.createElement("input");
    selectAll.type = "checkbox";
    selectAllWrap.append(selectAll, document.createTextNode("Chọn tất cả đơn chờ"));

    const ttlSelect = el("select");
    ttlSelect.setAttribute("aria-label", "Offer expiration minutes");
    for (const [val, label] of [
      ["3", "Hạn offer: 3 phút"],
      ["5", "Hạn offer: 5 phút"],
      ["10", "Hạn offer: 10 phút"],
    ]) {
      ttlSelect.append(new Option(label, val, val === "5", val === "5"));
    }

    const previewBtn = el("button", "Xem Top 5 tài xế");
    previewBtn.type = "button";

    const offerBtn = el("button", "Gửi Offer Top 5 cho tài xế");
    offerBtn.type = "button";
    offerBtn.style.cssText = "background:#ee4d2d;color:#fff;border-color:#ee4d2d;";

    const autoBtn = el("button", "Tự động chọn tài xế (Auto-Assign)");
    autoBtn.type = "button";
    autoBtn.style.cssText = "background:#00a96b;color:#fff;border-color:#00a96b;";

    const reloadBtn = el("button", "↻ Tải lại đơn chờ");
    reloadBtn.type = "button";

    controls.append(
      selectAllWrap,
      ttlSelect,
      previewBtn,
      offerBtn,
      autoBtn,
      reloadBtn
    );

    const status = el("p", "", "muted");
    status.setAttribute("role", "status");
    status.style.fontWeight = "600";

    const orderList = el("div");
    orderList.style.cssText =
      "display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));" +
      "gap:10px;margin-top:10px;max-height:240px;overflow-y:auto;padding:4px 2px;";

    const resultsBox = el("div");
    resultsBox.style.marginTop = "16px";

    section.append(title, desc, controls, status, orderList, resultsBox);
    toolbar.before(section);

    let pendingOrders = [];
    const selectedIds = new Set();

    function setBusy(busy) {
      previewBtn.disabled = busy;
      offerBtn.disabled = busy;
      autoBtn.disabled = busy;
      reloadBtn.disabled = busy;
    }

    function renderOrderList() {
      orderList.replaceChildren();
      if (!pendingOrders.length) {
        orderList.append(el("p", "Không có đơn hàng nào đang chờ điều phối.", "muted"));
        selectAll.checked = false;
        return;
      }

      for (const order of pendingOrders) {
        const card = el("label");
        card.style.cssText =
          "display:flex;gap:8px;align-items:flex-start;padding:10px;border:1px solid #e2e8f0;" +
          "border-radius:10px;background:#fff;cursor:pointer;";

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = selectedIds.has(order.id);
        cb.onchange = () => {
          if (cb.checked) selectedIds.add(order.id);
          else selectedIds.delete(order.id);
          selectAll.checked =
            pendingOrders.length > 0 &&
            selectedIds.size === pendingOrders.length;
        };

        const info = el("div");
        info.style.fontSize = "12px";
        info.append(
          el("strong", `${order.order_code} · ${order.service_zone || "N/A"}`),
          el("div", `Quán: ${order.restaurant_name || "N/A"}`),
          el("div", `Khách: ${order.customer_name || "N/A"}`)
        );

        card.append(cb, info);
        orderList.append(card);
      }
    }

    function renderTop5(items, modeLabel) {
      resultsBox.replaceChildren();
      resultsBox.append(el("h3", modeLabel));

      for (const item of items) {
        const box = el("div");
        box.style.cssText =
          "border:1px solid #e5e7eb;border-radius:10px;padding:12px;margin-top:10px;background:#fafafa;";

        box.append(
          el(
            "strong",
            `${item.order_code} — ${item.restaurant_name || ""} → ${item.customer_name || ""}`
          )
        );

        const list = item.top5 || [];
        if (!list.length) {
          box.append(
            el("p", item.reason || item.skipped_reason || "Không có tài xế phù hợp.", "muted")
          );
          resultsBox.append(box);
          continue;
        }

        const ul = el("ol");
        ul.style.cssText = "margin:8px 0 0;padding-left:20px;font-size:13px;";
        for (const d of list) {
          const bundleTag = d.is_bundle_candidate ? " [Đơn ghép]" : "";
          ul.append(
            el(
              "li",
              `${d.driver_code} · ${d.full_name} — Điểm DSS: ${d.score} · ` +
                `Tới quán: ${d.pickup_km} km · ETA: ${d.eta_minutes} phút · ` +
                `Đang chạy: ${d.active_orders} đơn${bundleTag}`
            )
          );
        }
        box.append(ul);
        resultsBox.append(box);
      }
    }

    async function loadPendingOrders() {
      setBusy(true);
      status.textContent = "Đang tải danh sách đơn chờ...";
      try {
        const result = await api("/api/orders");
        pendingOrders = (result.data || []).filter(o =>
          ["pending", "confirmed"].includes(o.status)
        );
        selectedIds.clear();
        selectAll.checked = false;
        renderOrderList();
        status.textContent = `Có ${pendingOrders.length} đơn đang chờ điều phối.`;
      } catch (error) {
        status.textContent = error.message;
      } finally {
        setBusy(false);
      }
    }

    selectAll.onchange = () => {
      selectedIds.clear();
      if (selectAll.checked) {
        pendingOrders.forEach(o => selectedIds.add(o.id));
      }
      renderOrderList();
    };

    reloadBtn.onclick = loadPendingOrders;

    previewBtn.onclick = async () => {
      if (!selectedIds.size) {
        status.textContent = "Hãy chọn ít nhất 1 đơn hàng trước.";
        return;
      }
      setBusy(true);
      status.textContent = "Đang tính Top 5 tài xế phù hợp nhất...";
      try {
        const data = await api("/api/dispatch/batch-recommendations", {
          method: "POST",
          body: JSON.stringify({ order_ids: [...selectedIds] }),
        });
        renderTop5(data.results || [], "Top 5 tài xế phù hợp nhất cho từng đơn");
        status.textContent = `Đã tính xong Top 5 cho ${data.count} đơn.`;
      } catch (error) {
        status.textContent = error.message;
      } finally {
        setBusy(false);
      }
    };

    offerBtn.onclick = async () => {
      if (!selectedIds.size) {
        status.textContent = "Hãy chọn ít nhất 1 đơn hàng để gửi Offer.";
        return;
      }
      setBusy(true);
      status.textContent = "Đang gửi Offer tới Top 5 tài xế của từng đơn...";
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
          `Đã gửi Offer Top 5 (hiệu lực ${data.ttl_minutes} phút)`
        );
        status.textContent = data.message;
      } catch (error) {
        status.textContent = error.message;
      } finally {
        setBusy(false);
      }
    };

    autoBtn.onclick = async () => {
      if (!selectedIds.size) {
        status.textContent = "Hãy chọn ít nhất 1 đơn hàng để tự động gán.";
        return;
      }
      setBusy(true);
      status.textContent = "Đang tự động chọn tài xế nhận đơn...";
      try {
        const data = await api("/api/dispatch/auto-assign", {
          method: "POST",
          body: JSON.stringify({ order_ids: [...selectedIds] }),
        });
        resultsBox.replaceChildren();
        resultsBox.append(
          el(
            "h3",
            `Auto-Assign hoàn tất: ${data.assigned_count} đơn đã gán, ${data.skipped_count} đơn bỏ qua`
          )
        );
        const ul = el("ul");
        for (const a of data.assigned || []) {
          ul.append(
            el(
              "li",
              `${a.order_code} → ${a.driver_code} (${a.full_name}) · Điểm DSS: ${a.score}` +
                (a.is_bundled ? " [Đơn ghép]" : "")
            )
          );
        }
        resultsBox.append(ul);
        status.textContent = data.message;
        await loadPendingOrders();
        document.getElementById("refresh-dispatch")?.click();
      } catch (error) {
        status.textContent = error.message;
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
