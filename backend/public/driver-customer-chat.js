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
      /* Polish existing #chat-dialog (Order Messages) */
      #chat-dialog {
        padding: 0 !important;
        border: 0 !important;
        border-radius: 20px !important;
        overflow: hidden !important;
        background: #ffffff !important;
      }

      #chat-dialog .dialog-header {
        margin: 0 !important;
        padding: 14px 16px !important;
        background: linear-gradient(135deg, #ee4d2d 0%, #ff6b3d 100%) !important;
        color: #ffffff !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
      }

      #chat-dialog #chat-dialog-title {
        margin: 0 !important;
        font-size: 16px !important;
        font-weight: 700 !important;
        color: #ffffff !important;
      }

      .sf-app #chat-dialog #close-chat {
        min-height: 30px !important;
        padding: 0 12px !important;
        border-radius: 999px !important;
        border: 1px solid rgba(255, 255, 255, 0.35) !important;
        background: rgba(255, 255, 255, 0.18) !important;
        color: #ffffff !important;
        font-size: 12px !important;
        font-weight: 700 !important;
        cursor: pointer;
      }

      /* Hide redundant "External customer messaging is not connected" notices */
      #chat-dialog > p:first-of-type,
      #chat-dialog .dcc-hide-notice {
        display: none !important;
      }

      #chat-dialog .dcc-channel-tabs {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        padding: 6px;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
      }

      .sf-app #chat-dialog .dcc-channel-tab {
        min-height: 36px !important;
        border: 0 !important;
        border-radius: 10px !important;
        background: transparent !important;
        color: #64748b !important;
        font-size: 12.5px !important;
        font-weight: 600 !important;
        cursor: pointer;
      }

      .sf-app #chat-dialog .dcc-channel-tab.is-active {
        background: #ffffff !important;
        color: #ee4d2d !important;
        font-weight: 700 !important;
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
      }

      #chat-dialog .dcc-inner-pad {
        padding: 12px 14px 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      #chat-dialog #chat-order-selector {
        width: 100%;
        padding: 9px 12px !important;
        border-radius: 11px !important;
        border: 1.5px solid #e2e8f0 !important;
        background: #f8fafc !important;
        font-size: 12.5px !important;
        font-weight: 600 !important;
        color: #0f172a !important;
      }

      #chat-dialog #chat-messages {
        height: 230px !important;
        border-radius: 14px !important;
        border: 1px solid #e2e8f0 !important;
        background: #f8fafc !important;
        padding: 10px !important;
      }

      #chat-dialog .quick-replies {
        display: flex !important;
        flex-wrap: wrap !important;
        gap: 6px !important;
      }

      .sf-app #chat-dialog .quick-replies .quick-chip {
        min-height: 30px !important;
        padding: 4px 10px !important;
        border-radius: 999px !important;
        border: 1px solid #e2e8f0 !important;
        background: #ffffff !important;
        color: #334155 !important;
        font-size: 11.5px !important;
        font-weight: 600 !important;
      }

      .sf-app #chat-dialog .quick-replies .quick-chip:hover {
        border-color: #ee4d2d !important;
        color: #ee4d2d !important;
        background: #fff5f2 !important;
      }

      .sf-app #chat-dialog button[type="submit"] {
        background: #ee4d2d !important;
        color: #ffffff !important;
        border: 0 !important;
        border-radius: 10px !important;
        font-weight: 700 !important;
      }

      /* Active-order shortcut button */
      #open-customer-chat-btn {
        width: 100%;
        min-height: 40px;
        margin: 8px 0 6px;
        padding: 0 14px;
        border: 1.5px solid #fdba74;
        border-radius: 12px;
        background: linear-gradient(135deg, #fff7ed 0%, #fff1f2 100%);
        color: #d73818;
        font-size: 12.5px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        cursor: pointer;
      }

      #open-customer-chat-btn[hidden] {
        display: none;
      }

      /* Embedded Customer Chat Panel inside #chat-dialog */
      .dcc-sim-panel {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .dcc-sim-panel[hidden] {
        display: none !important;
      }

      .dcc-sim-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 11px;
        border-radius: 10px;
        background: #fff5f2;
        border: 1px solid #fed7aa;
        font-size: 11.5px;
        color: #9a3412;
        font-weight: 600;
      }

      .dcc-feed {
        height: 230px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 9px;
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
        min-height: 15px;
        font-style: italic;
      }

      .dcc-quick {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .sf-app .dcc-chip {
        min-height: 28px !important;
        padding: 4px 10px !important;
        border: 1px solid #cbd5e1 !important;
        border-radius: 999px !important;
        background: #ffffff !important;
        color: #334155 !important;
        font-size: 11.5px !important;
        font-weight: 600 !important;
        cursor: pointer;
      }

      .sf-app .dcc-chip:hover:not(:disabled) {
        border-color: #ee4d2d !important;
        color: #d73818 !important;
        background: #fff5f2 !important;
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
      }

      .sf-app .dcc-send {
        min-height: 40px !important;
        padding: 0 18px !important;
        border: 0 !important;
        border-radius: 999px !important;
        background: #ee4d2d !important;
        color: #ffffff !important;
        font-size: 13px !important;
        font-weight: 700 !important;
        cursor: pointer;
      }

      .sf-app .dcc-send:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    `;
    document.head.append(style);
  }

  function init() {
    const chatDialog = document.getElementById("chat-dialog");
    const orderSelector = document.getElementById("chat-order-selector");
    if (!chatDialog || !orderSelector) return;

    injectStyles();

    // Suppress duplicate "External customer messaging is not connected" in #chat-status
    const chatStatus = document.getElementById("chat-status");
    if (chatStatus) {
      const cleanStatus = () => {
        if (/External customer messaging is not connected/i.test(chatStatus.textContent || "")) {
          chatStatus.classList.add("dcc-hide-notice");
        } else {
          chatStatus.classList.remove("dcc-hide-notice");
        }
      };
      new MutationObserver(cleanStatus).observe(chatStatus, {
        childList: true,
        characterData: true,
        subtree: true,
      });
      cleanStatus();
    }

    // Wrap everything after .dialog-header inside a padded container
    const dialogHeader = chatDialog.querySelector(".dialog-header");
    const tabsBar = el("div", "", "dcc-channel-tabs");
    const customerTabBtn = el("button", "Customer Chat", "dcc-channel-tab is-active");
    customerTabBtn.type = "button";
    const managerTabBtn = el("button", "Manager Support", "dcc-channel-tab");
    managerTabBtn.type = "button";
    tabsBar.append(customerTabBtn, managerTabBtn);

    const innerPad = el("div", "", "dcc-inner-pad");
    const existingNodes = [...chatDialog.children].filter(n => n !== dialogHeader);
    existingNodes.forEach(n => innerPad.append(n));

    dialogHeader.after(tabsBar, innerPad);

    // Elements belonging to Manager Support view
    const managerNodes = existingNodes.filter(
      n => n !== orderSelector && n.tagName !== "P"
    );

    // Build Customer Chat panel right inside #chat-dialog
    const simPanel = el("div", "", "dcc-sim-panel");
    const simBanner = el("div", "Simulated Customer Chat · Instant auto-reply", "dcc-sim-banner");
    const feed = el("div", "", "dcc-feed");
    const typingNote = el("p", "", "dcc-typing");
    const quickBox = el("div", "", "dcc-quick");

    const form = document.createElement("form");
    form.className = "dcc-form";

    const input = document.createElement("input");
    input.type = "text";
    input.className = "dcc-input";
    input.placeholder = "Message customer...";
    input.maxLength = 500;

    const sendBtn = el("button", "Send", "dcc-send");
    sendBtn.type = "submit";
    form.append(input, sendBtn);

    simPanel.append(simBanner, feed, typingNote, quickBox, form);
    orderSelector.after(simPanel);

    let mode = "customer";
    let currentOrderId = null;

    function appendBubble(msg) {
      const isDriver = msg.sender_type === "driver";
      const wrap = el("div", "", `dcc-msg ${isDriver ? "is-driver" : "is-customer"}`);
      wrap.append(
        el("div", msg.message_text, "dcc-bubble"),
        el("small", isDriver ? "You (Driver)" : "Customer", "dcc-meta")
      );
      feed.append(wrap);
      feed.scrollTop = feed.scrollHeight;
    }

    async function loadCustomerChat() {
      const id = Number(orderSelector.value);
      currentOrderId = Number.isSafeInteger(id) && id > 0 ? id : null;
      feed.replaceChildren();
      quickBox.replaceChildren();

      if (!currentOrderId) {
        simBanner.textContent = "Select an order above to chat with the customer.";
        input.disabled = true;
        sendBtn.disabled = true;
        return;
      }

      typingNote.textContent = "Loading customer messages...";
      try {
        const data = await api(`/api/driver/orders/${currentOrderId}/customer-chat`);
        simBanner.textContent = `${data.customer_name || "Customer"} · ${data.delivery_address || data.order_code}`;
        typingNote.textContent = "";

        if (!data.messages || !data.messages.length) {
          feed.append(
            el("p", "No messages yet. Tap a quick reply below or type a message.", "muted")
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
          chip.onclick = () => sendCustomerMessage(q);
          quickBox.append(chip);
        }
      } catch (error) {
        typingNote.textContent = error.message;
      }
    }

    async function sendCustomerMessage(text) {
      const trimmed = (text || "").trim();
      if (!trimmed || !currentOrderId) return;

      input.disabled = true;
      sendBtn.disabled = true;
      typingNote.textContent = "Customer is typing...";

      try {
        const res = await api(`/api/driver/orders/${currentOrderId}/customer-chat`, {
          method: "POST",
          body: JSON.stringify({ message: trimmed }),
        });

        appendBubble(res.driver_message);
        input.value = "";

        setTimeout(() => {
          typingNote.textContent = "";
          if (res.customer_reply) appendBubble(res.customer_reply);
        }, 500);
      } catch (error) {
        typingNote.textContent = error.message;
      } finally {
        input.disabled = false;
        sendBtn.disabled = false;
        input.focus();
      }
    }

    function switchMode(next) {
      mode = next;
      const isCust = mode === "customer";
      customerTabBtn.classList.toggle("is-active", isCust);
      managerTabBtn.classList.toggle("is-active", !isCust);
      simPanel.hidden = !isCust;
      managerNodes.forEach(n => {
        n.hidden = isCust;
      });
      if (isCust) loadCustomerChat();
    }

    customerTabBtn.onclick = () => switchMode("customer");
    managerTabBtn.onclick = () => switchMode("manager");
    orderSelector.addEventListener("change", () => {
      if (mode === "customer") loadCustomerChat();
    });

    form.onsubmit = event => {
      event.preventDefault();
      sendCustomerMessage(input.value);
    };

    // Reload Customer Chat whenever #chat-dialog is opened
    new MutationObserver(() => {
      if (chatDialog.open && mode === "customer") {
        setTimeout(loadCustomerChat, 120);
      }
    }).observe(chatDialog, { attributes: true, attributeFilter: ["open"] });

    // Also add quick button inside Active order sheet
    const activeContainer = document.querySelector(".active-sheet-content");
    const mobileOrderSelect = document.querySelector(".mobile-order-select");
    if (activeContainer && mobileOrderSelect && !document.getElementById("open-customer-chat-btn")) {
      const openBtn = el("button", "💬 Chat with Customer");
      openBtn.type = "button";
      openBtn.id = "open-customer-chat-btn";
      openBtn.onclick = () => {
        const selectedId = mobileOrderSelect.value;
        document.getElementById("open-chat-btn")?.click();
        setTimeout(() => {
          if (selectedId) orderSelector.value = selectedId;
          switchMode("customer");
        }, 120);
      };
      activeContainer.append(openBtn);

      const syncBtn = () => {
        const id = Number(mobileOrderSelect.value);
        openBtn.hidden = !Number.isSafeInteger(id) || id <= 0;
      };
      mobileOrderSelect.addEventListener("change", syncBtn);
      new MutationObserver(syncBtn).observe(mobileOrderSelect, { childList: true });
      syncBtn();
    }

    switchMode("customer");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(init, 260), {
      once: true,
    });
  } else {
    setTimeout(init, 260);
  }
})();
