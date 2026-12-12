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

  function injectStyles() {
    if (document.getElementById("driver-customer-chat-styles")) return;
    const style = document.createElement("style");
    style.id = "driver-customer-chat-styles";
    style.textContent = `
      #open-customer-chat-btn {
        width: 100%;
        min-height: 42px;
        margin: 10px 0 8px;
        padding: 0 14px;
        border: 1.5px solid #fdba74;
        border-radius: 12px;
        background: linear-gradient(135deg, #fff7ed 0%, #fff1f2 100%);
        color: #d73818;
        font-size: 13px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        cursor: pointer;
        transition: all 0.15s ease;
      }

      #open-customer-chat-btn:hover {
        border-color: #ee4d2d;
        background: #fff1eb;
        box-shadow: 0 3px 10px rgba(238, 77, 45, 0.14);
      }

      #open-customer-chat-btn[hidden] {
        display: none;
      }

      #customer-sim-chat-dialog {
        width: min(410px, 94vw);
        max-height: 86dvh;
        padding: 0;
        border: 0;
        border-radius: 18px;
        overflow: hidden;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.32);
        background: #ffffff;
      }

      #customer-sim-chat-dialog::backdrop {
        background: rgba(15, 23, 42, 0.5);
        backdrop-filter: blur(3px);
      }

      .dcc-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 14px 16px;
        background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
        color: #ffffff;
      }

      .dcc-header-left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .dcc-avatar {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        background: #ee4d2d;
        color: #ffffff;
        font-size: 14px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .dcc-title-col {
        min-width: 0;
      }

      .dcc-title {
        margin: 0;
        font-size: 14px;
        font-weight: 700;
        color: #ffffff;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .dcc-subtitle {
        margin: 2px 0 0;
        font-size: 11px;
        color: #cbd5e1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .dcc-close {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 0;
        background: rgba(255, 255, 255, 0.14);
        color: #ffffff;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        flex-shrink: 0;
      }

      .dcc-close:hover {
        background: rgba(255, 255, 255, 0.26);
      }

      .dcc-body {
        padding: 14px 16px 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .dcc-feed {
        height: 260px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        background: #f8fafc;
      }

      .dcc-msg {
        display: flex;
        flex-direction: column;
        max-width: 84%;
      }

      .dcc-msg.is-driver {
        align-self: flex-end;
        align-items: flex-end;
      }

      .dcc-msg.is-customer {
        align-self: flex-start;
        align-items: flex-start;
      }

      .dcc-bubble {
        padding: 9px 12px;
        border-radius: 14px;
        font-size: 12.5px;
        line-height: 1.45;
        word-break: break-word;
      }

      .dcc-msg.is-driver .dcc-bubble {
        background: #ee4d2d;
        color: #ffffff;
        border-bottom-right-radius: 4px;
        box-shadow: 0 2px 6px rgba(238, 77, 45, 0.22);
      }

      .dcc-msg.is-customer .dcc-bubble {
        background: #ffffff;
        color: #0f172a;
        border: 1px solid #e2e8f0;
        border-bottom-left-radius: 4px;
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
      }

      .dcc-meta {
        font-size: 10px;
        color: #64748b;
        margin-top: 3px;
      }

      .dcc-typing {
        margin: 0;
        font-size: 11.5px;
        color: #64748b;
        min-height: 16px;
        font-style: italic;
      }

      .dcc-quick {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .dcc-chip {
        padding: 5px 10px;
        border: 1px solid #cbd5e1;
        border-radius: 999px;
        background: #ffffff;
        color: #334155;
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.15s ease;
      }

      .dcc-chip:hover:not(:disabled) {
        border-color: #ee4d2d;
        color: #d73818;
        background: #fff5f2;
      }

      .dcc-form {
        display: flex;
        gap: 8px;
      }

      .dcc-input {
        flex: 1;
        min-height: 40px;
        padding: 8px 13px;
        border: 1.5px solid #cbd5e1;
        border-radius: 999px;
        font-size: 13px;
        color: #0f172a;
        background: #ffffff;
      }

      .dcc-input:focus {
        outline: none;
        border-color: #ee4d2d;
        box-shadow: 0 0 0 3px rgba(238, 77, 45, 0.14);
      }

      .dcc-send {
        min-height: 40px;
        padding: 0 18px;
        border: 0;
        border-radius: 999px;
        background: #ee4d2d;
        color: #ffffff;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        transition: background 0.15s ease;
      }

      .dcc-send:hover:not(:disabled) {
        background: #d73818;
      }

      .dcc-send:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    `;
    document.head.append(style);
  }

  function init() {
    const activeContainer = document.querySelector(".active-sheet-content");
    const orderSelect = document.querySelector(".mobile-order-select");
    if (!activeContainer || !orderSelect) return;

    injectStyles();

    const openBtn = el("button", "💬 Chat with Customer");
    openBtn.type = "button";
    openBtn.id = "open-customer-chat-btn";
    activeContainer.append(openBtn);

    const dialog = document.createElement("dialog");
    dialog.id = "customer-sim-chat-dialog";

    const header = el("div", "", "dcc-header");
    const headerLeft = el("div", "", "dcc-header-left");
    const avatar = el("span", "C", "dcc-avatar");
    const titleCol = el("div", "", "dcc-title-col");
    const title = el("h2", "Customer Chat", "dcc-title");
    const subInfo = el("p", "Simulated customer conversation", "dcc-subtitle");
    titleCol.append(title, subInfo);
    headerLeft.append(avatar, titleCol);

    const closeBtn = el("button", "✕", "dcc-close");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close chat");
    closeBtn.onclick = () => dialog.close();
    header.append(headerLeft, closeBtn);

    const body = el("div", "", "dcc-body");
    const feed = el("div", "", "dcc-feed");
    const typingNote = el("p", "", "dcc-typing");
    const quickBox = el("div", "", "dcc-quick");

    const form = document.createElement("form");
    form.className = "dcc-form";

    const input = document.createElement("input");
    input.type = "text";
    input.className = "dcc-input";
    input.placeholder = "Type a message to customer...";
    input.maxLength = 500;

    const sendBtn = el("button", "Send", "dcc-send");
    sendBtn.type = "submit";

    form.append(input, sendBtn);
    body.append(feed, typingNote, quickBox, form);
    dialog.append(header, body);
    document.body.append(dialog);

    let currentOrderId = null;

    function syncButtonState() {
      const selected = Number(orderSelect.value);
      openBtn.hidden = !Number.isSafeInteger(selected) || selected <= 0;
    }

    function appendBubble(msg) {
      const isDriver = msg.sender_type === "driver";
      const wrap = el("div", "", `dcc-msg ${isDriver ? "is-driver" : "is-customer"}`);
      const bubble = el("div", msg.message_text, "dcc-bubble");
      const meta = el("small", isDriver ? "You (Driver)" : "Customer (Simulated)", "dcc-meta");
      wrap.append(bubble, meta);
      feed.append(wrap);
      feed.scrollTop = feed.scrollHeight;
    }

    async function sendMessage(text) {
      const trimmed = (text || "").trim();
      if (!trimmed || !currentOrderId) return;

      input.disabled = true;
      sendBtn.disabled = true;
      typingNote.textContent = "Customer is typing...";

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
          if (res.customer_reply) appendBubble(res.customer_reply);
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
      typingNote.textContent = "Loading conversation...";
      dialog.showModal();

      try {
        const data = await api(`/api/driver/orders/${id}/customer-chat`);
        const custName = data.customer_name || "Customer";
        avatar.textContent = custName.charAt(0).toUpperCase();
        title.textContent = `${custName} · ${data.order_code}`;
        subInfo.textContent = data.delivery_address || "Simulated customer chat";
        typingNote.textContent = "";

        if (!data.messages || !data.messages.length) {
          feed.append(
            el(
              "p",
              "No messages yet. Pick a quick reply below or type a message to contact the customer.",
              "muted"
            )
          );
        } else {
          data.messages.forEach(appendBubble);
        }

        input.disabled = !data.can_send;
        sendBtn.disabled = !data.can_send;

        for (const q of data.quick_replies || []) {
          const chip = el("button", q, "dcc-chip");
          chip.type = "button";
          chip.disabled = !data.can_send;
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
