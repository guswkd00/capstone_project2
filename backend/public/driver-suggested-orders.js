(() => {
  "use strict";

  function el(tag, text = "", className = "") {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function formatVnd(amount) {
    return new Intl.NumberFormat("vi-VN").format(Number(amount || 0)) + " đ";
  }

  function formatCountdown(sec) {
    const s = Math.max(0, Number(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}p ${String(r).padStart(2, "0")}s`;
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
    const freeContainer = document.querySelector(".free-pick-state");
    if (!freeContainer) return;

    // Cập nhật nhãn tab đầu tiên thành "Suggested" để tài xế dễ nhận biết
    const firstTab = document.querySelector(".delivery-tabs button");
    let badgeSpan = null;
    if (firstTab) {
      const strong = firstTab.querySelector("strong") || firstTab.firstElementChild;
      if (strong) {
        strong.textContent = "Suggested";
        badgeSpan = el("span", "");
        badgeSpan.style.cssText =
          "display:none;margin-left:5px;padding:1px 6px;border-radius:99px;" +
          "background:#ee4d2d;color:#fff;font-size:10px;font-weight:700;";
        strong.append(badgeSpan);
      }
      const sub = firstTab.querySelector("small, span:last-child");
      if (sub && sub !== strong && sub !== badgeSpan) {
        sub.textContent = "Suggested orders";
      }
    }

    // Dải thông báo đơn ghép trong tab Active (hiện khi tài xế đang giữ >= 2 đơn)
    const activeContainer = document.querySelector(".active-sheet-content");
    const activeBundleBanner = el("div");
    activeBundleBanner.hidden = true;
    activeBundleBanner.style.cssText =
      "margin:0 0 10px;padding:10px 12px;border-radius:10px;" +
      "background:#fff4ec;border:1px solid #f7c5ae;color:#9a3412;font-size:12px;";
    if (activeContainer) {
      activeContainer.prepend(activeBundleBanner);
    }

    // Dựng giao diện bên trong tab Suggested Orders
    freeContainer.replaceChildren();
    freeContainer.style.textAlign = "left";

    const headerRow = el("div");
    headerRow.style.cssText =
      "display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;";

    const heading = el("strong", "Suggested Orders (Top 5 DSS)");
    heading.style.fontSize = "14px";

    const refreshBtn = el("button", "↻ Làm mới");
    refreshBtn.type = "button";
    refreshBtn.style.cssText =
      "min-height:32px;padding:4px 10px;border-radius:8px;border:1px solid #d1d5db;" +
      "background:#fff;font-size:11px;font-weight:600;color:#374151;";

    headerRow.append(heading, refreshBtn);

    const bundleHint = el("div");
    bundleHint.hidden = true;
    bundleHint.style.cssText =
      "margin-bottom:10px;padding:9px 11px;border-radius:10px;font-size:11.5px;" +
      "background:#f3e8ff;border:1px solid #c4b5fd;color:#4c1d95;";

    const statusMsg = el("p", "Đang tải đơn gợi ý...", "muted");
    statusMsg.setAttribute("role", "status");
    statusMsg.style.cssText = "margin:4px 0 8px;font-size:12px;";

    const listEl = el("div");
    listEl.style.cssText = "display:grid;gap:10px;";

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
        activeBundleBanner.textContent =
          `Đang chạy ĐƠN GHÉP (${activeCount}/${maxCount} đơn). ` +
          `Bấm "View stops & bundles" để xem thứ tự lấy quán & giao khách tối ưu.`;
      } else {
        activeBundleBanner.hidden = true;
      }
    }

    async function respondOffer(offerId, action, cardBtnGroup) {
      cardBtnGroup.forEach(b => (b.disabled = true));
      statusMsg.textContent =
        action === "accept" ? "Đang xác nhận nhận đơn..." : "Đang từ chối đơn...";

      try {
        const res = await api(
          `/api/driver/suggested-orders/${offerId}/respond`,
          {
            method: "POST",
            body: JSON.stringify({ action }),
          }
        );

        statusMsg.textContent = res.message;
        await loadOffers();

        if (action === "accept") {
          // Làm mới danh sách đơn Active và chuyển sang tab Active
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
          `Bạn đang có ${activeCount}/${maxCount} đơn đang chạy. ` +
          (activeCount < maxCount
            ? "Nhận thêm đơn bên dưới sẽ tự động gộp vào tuyến ĐƠN GHÉP của bạn."
            : "Bạn đã đạt giới hạn tối đa đơn cùng lúc.");
      } else {
        bundleHint.hidden = true;
      }

      listEl.replaceChildren();

      if (!offers.length) {
        statusMsg.textContent =
          "Hiện chưa có đơn hàng nào được gợi ý cho bạn. Khi Manager gửi Offer Top 5, đơn sẽ hiện ở đây.";
        return;
      }

      statusMsg.textContent = `Có ${offers.length} đơn gợi ý đang chờ bạn xác nhận:`;

      for (const offer of offers) {
        const card = el("div");
        card.style.cssText =
          "border:1px solid #e5e7eb;border-radius:12px;padding:11px;background:#fff;" +
          "box-shadow:0 2px 8px rgba(0,0,0,0.04);";

        const topRow = el("div");
        topRow.style.cssText =
          "display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:6px;";

        topRow.append(el("strong", offer.order_code));

        const rankTag = el("span", `Top #${offer.rank_position} DSS`);
        rankTag.style.cssText =
          "padding:2px 7px;border-radius:6px;background:#eef2ff;color:#3730a3;" +
          "font-size:10px;font-weight:700;";
        topRow.append(rankTag);

        if (offer.is_bundle_candidate) {
          const bundleTag = el("span", "ĐƠN GHÉP");
          bundleTag.style.cssText =
            "padding:2px 7px;border-radius:6px;background:#f3e8ff;color:#6b21a8;" +
            "font-size:10px;font-weight:800;";
          topRow.append(bundleTag);
        }

        const timerTag = el("span", `⏱ ${formatCountdown(offer.seconds_remaining)}`);
        timerTag.style.cssText =
          "margin-left:auto;font-size:11px;font-weight:700;color:#d97706;";
        topRow.append(timerTag);

        const details = el("div");
        details.style.cssText = "font-size:12px;color:#374151;display:grid;gap:3px;";
        details.append(
          el("div", `Lấy: ${offer.restaurant_name || "Quán"} — ${offer.pickup_address || ""}`),
          el("div", `Giao: ${offer.customer_name || "Khách"} — ${offer.delivery_address || ""}`),
          el(
            "div",
            `Phí giao: ${formatVnd(offer.delivery_fee)} · ` +
              (offer.payment_method === "cash"
                ? `COD: ${formatVnd(offer.cod_amount)}`
                : "Đã thanh toán trước")
          )
        );

        const actions = el("div");
        actions.style.cssText = "display:flex;gap:8px;margin-top:9px;";

        const acceptBtn = el(
          "button",
          offer.is_bundle_candidate ? "Nhận đơn ghép" : "Nhận đơn"
        );
        acceptBtn.type = "button";
        acceptBtn.disabled = !data.can_accept_more;
        acceptBtn.style.cssText =
          "flex:1;min-height:38px;border:0;border-radius:9px;background:#00a96b;" +
          "color:#fff;font-size:12px;font-weight:700;";

        const declineBtn = el("button", "Từ chối");
        declineBtn.type = "button";
        declineBtn.style.cssText =
          "min-height:38px;padding:0 14px;border:1px solid #d1d5db;border-radius:9px;" +
          "background:#fff;color:#4b5563;font-size:12px;font-weight:600;";

        acceptBtn.onclick = () =>
          respondOffer(offer.offer_id, "accept", [acceptBtn, declineBtn]);
        declineBtn.onclick = () =>
          respondOffer(offer.offer_id, "decline", [acceptBtn, declineBtn]);

        actions.append(acceptBtn, declineBtn);
        card.append(topRow, details, actions);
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

    // Tự động kiểm tra đơn gợi ý mới mỗi 8 giây khi tab đang mở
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
