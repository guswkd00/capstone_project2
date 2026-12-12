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
    const activeContainer = document.querySelector(".active-sheet-content");
    const orderSelect = document.querySelector(".mobile-order-select");
    if (!activeContainer || !orderSelect) return;

    // Nút mở khung chat khách hàng ngay trên thẻ đơn đang giao
    const openBtn = el("button", "Nhắn khách hàng (Giả lập)");
    openBtn.type = "button";
    openBtn.id = "open-customer-chat-btn";
    openBtn.style.cssText =
      "width:100%;min-height:40px;margin:8px 0 10px;border:1px solid #f7c5ae;" +
      "border-radius:10px;background:#fff7f3;color:#ee4d2d;font-size:12.5px;font-weight:700;";

    activeContainer.append(openBtn);

    // Tạo hộp thoại (dialog) chat khách hàng
    const dialog = document.createElement("dialog");
    dialog.id = "customer-sim-chat-dialog";
    dialog.style.cssText =
      "width:min(400px,94vw);max-height:85dvh;padding:18px;border:0;border-radius:16px;" +
      "box-shadow:0 20px 50px rgba(0,0,0,0.28);";

    const header = el("div", "", "dialog-header");
    header.style.cssText =
      "display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;";

    const title = el("h2", "Chat với khách hàng");
    title.style.cssText = "margin:0;font-size:15px;";

    const closeBtn = el("button", "Đóng");
    closeBtn.type = "button";
    closeBtn.onclick = () => dialog.close();
    header.append(title, closeBtn);

    const subInfo = el("p", "", "muted");
    subInfo.style.cssText = "margin:0 0 10px;font-size:12px;";

    const feed = el("div");
    feed.style.cssText =
      "height:250px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;" +
      "padding:10px;border:1px solid #e5e7eb;border-radius:10px;background:#f8fafc;";

    const typingNote = el("p", "", "muted");
    typingNote.style.cssText = "margin:6px 0;font-size:11.5px;min-height:16px;";

    const quickBox = el("div");
    quickBox.style.cssText =
      "display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px;";

    const form = document.createElement("form");
    form.style.cssText = "display:flex;gap:8px;";

    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Nhập tin nhắn gửi khách hàng...";
    input.maxLength = 500;
    input.style.cssText =
      "flex:1;min-height:40px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;";

    const sendBtn = el("button", "Gửi");
    sendBtn.type = "submit";
    sendBtn.style.cssText =
      "min-height:40px;padding:0 16px;border:0;border-radius:10px;background:#ee4d2d;" +
      "color:#fff;font-size:13px;font-weight:700;";

    form.append(input, sendBtn);
    dialog.append(header, subInfo, feed, typingNote, quickBox, form);
    document.body.append(dialog);

    let currentOrderId = null;

    function syncButtonState() {
      const selected = Number(orderSelect.value);
      openBtn.hidden = !Number.isSafeInteger(selected) || selected <= 0;
    }

    function appendBubble(msg) {
      const isDriver = msg.sender_type === "driver";
      const wrap = el("div");
      wrap.style.cssText = `display:flex;flex-direction:column;align-items:${
        isDriver ? "flex-end" : "flex-start"
      };`;

      const bubble = el("div", msg.message_text);
      bubble.style.cssText =
        "max-width:82%;padding:8px 11px;border-radius:12px;font-size:12.5px;line-height:1.4;" +
        (isDriver
          ? "background:#ee4d2d;color:#fff;border-bottom-right-radius:3px;"
          : "background:#e2e8f0;color:#0f172a;border-bottom-left-radius:3px;");

      const meta = el("small", isDriver ? "Bạn (Tài xế)" : "Khách hàng (Giả lập)");
      meta.style.cssText = "font-size:10px;color:#64748b;margin-top:2px;";

      wrap.append(bubble, meta);
      feed.append(wrap);
      feed.scrollTop = feed.scrollHeight;
    }

    async function sendMessage(text) {
      const trimmed = (text || "").trim();
      if (!trimmed || !currentOrderId) return;

      input.disabled = true;
      sendBtn.disabled = true;
      typingNote.textContent = "Khách hàng đang nhập phản hồi...";

      try {
        const res = await api(
          `/api/driver/orders/${currentOrderId}/customer-chat`,
          {
            method: "POST",
            body: JSON.stringify({ message: trimmed }),
          }
        );

        appendBubble(res.driver_message);
        input.value = "";

        setTimeout(() => {
          typingNote.textContent = "";
          appendBubble(res.customer_reply);
        }, 550);
      } catch (error) {
        typingNote.textContent = error.message;
      } finally {
        input.disabled = false;
        sendBtn.disabled = false;
        input.focus();
      }
    }

    async function openChat() {
      const id = Number(orderSelect.value);
      if (!Number.isSafeInteger(id) || id <= 0) return;

      currentOrderId = id;
      feed.replaceChildren();
      quickBox.replaceChildren();
      typingNote.textContent = "Đang tải hội thoại...";
      dialog.showModal();

      try {
        const data = await api(`/api/driver/orders/${id}/customer-chat`);
        title.textContent = `Chat khách hàng · ${data.order_code}`;
        subInfo.textContent = `${data.customer_name || "Khách"} — ${
          data.delivery_address || ""
        } (Mô phỏng tự động)`;
        typingNote.textContent = "";

        if (!data.messages.length) {
          feed.append(
            el(
              "p",
              "Chưa có tin nhắn nào. Chọn một câu mẫu bên dưới hoặc gõ tin nhắn để gửi cho khách hàng.",
              "muted"
            )
          );
        } else {
          data.messages.forEach(appendBubble);
        }

        input.disabled = !data.can_send;
        sendBtn.disabled = !data.can_send;

        for (const q of data.quick_replies || []) {
          const chip = el("button", q);
          chip.type = "button";
          chip.disabled = !data.can_send;
          chip.style.cssText =
            "padding:5px 9px;border:1px solid #cbd5e1;border-radius:99px;" +
            "background:#fff;color:#334155;font-size:11px;text-align:left;";
          chip.onclick = () => sendMessage(q);
          quickBox.append(chip);
        }
      } catch (error) {
        typingNote.textContent = error.message;
      }
    }

    openBtn.onclick = openChat;
    form.onsubmit = event => {
      event.preventDefault();
      sendMessage(input.value);
    };

    orderSelect.addEventListener("change", syncButtonState);
    new MutationObserver(syncButtonState).observe(orderSelect, {
      childList: true,
    });
    syncButtonState();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(init, 250), {
      once: true,
    });
  } else {
    setTimeout(init, 250);
  }
})();
