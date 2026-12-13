(() => {
  "use strict";

  const VNPAY_ACCOUNT = {
    bankName: "VNPAY / VietQR (Napas 247)",
    bin: "971015",
    account: "0345148925",
    staticReceiveQr:
      "00020101021138540010A00000072701240006971015011003451489250208QRIBFTTA53037045802VN63045ABD",
    paymentQr:
      "hQVDUFYwMWFLTwY5OTAwMDFQC1ZOUGF5V2FsbGV0YzRXEjBERDEyM0QxNzk3MTY3MjIyRp8kHTAzNDUxNDg5MjUwMDAwMDAwMDAwMDAwMDAwMDAwYiVfIBVraGFjaCBoYW5nIDAzNDUxNDg5MjVfLQJ2aZ8IBTEuMC4wZSIBIEM5OTAxN0FEODZDQTNCQTdCRDI2RjAwREJBQTBGMzc1",
  };

  const QUICK_AMOUNTS = [50000, 100000, 200000, 500000];

  function tlv(id, val) {
    const str = String(val);
    return `${id}${String(str.length).padStart(2, "0")}${str}`;
  }

  function crc16Ccitt(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
  }

  function buildVietQrPayload(amount, note) {
    const cleanAmt = Math.floor(Number(amount) || 0);
    const cleanNote = String(note || "")
      .replace(/[^A-Za-z0-9 _-]/g, "")
      .trim()
      .slice(0, 50);

    if (cleanAmt < 1000 && !cleanNote) {
      return VNPAY_ACCOUNT.staticReceiveQr;
    }

    const bankAcc = tlv("00", VNPAY_ACCOUNT.bin) + tlv("01", VNPAY_ACCOUNT.account);
    const merchantInfo = tlv(
      "38",
      tlv("00", "A000000727") + tlv("01", bankAcc) + tlv("02", "QRIBFTTA")
    );

    let payload =
      tlv("00", "01") +
      tlv("01", cleanAmt >= 1000 ? "12" : "11") +
      merchantInfo +
      tlv("53", "704");

    if (cleanAmt >= 1000) {
      payload += tlv("54", String(cleanAmt));
    }

    payload += tlv("58", "VN");

    if (cleanNote) {
      payload += tlv("62", tlv("08", cleanNote));
    }

    payload += "6304";
    return payload + crc16Ccitt(payload);
  }

  function qrImageUrl(payload) {
    return (
      "https://api.qrserver.com/v1/create-qr-code/?size=280x280&ecc=M&margin=10&data=" +
      encodeURIComponent(payload)
    );
  }

  function el(tag, text = "", className = "") {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function formatVnd(amount) {
    return `${new Intl.NumberFormat("en-US").format(Math.round(Number(amount || 0)))} VND`;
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
    if (document.getElementById("driver-smart-shell-styles")) return;
    const style = document.createElement("style");
    style.id = "driver-smart-shell-styles";
    style.textContent = `
      /* Hide redundant top delivery tabs now that Suggested/Active/Completed are in bottom nav */
      .delivery-tabs {
        display: none !important;
      }

      /* SuperShip-inspired Orange Search & Quick Dock */
      .dss-hero-ext {
        background: linear-gradient(180deg, #ee4d2d 0%, #f96332 100%);
        padding: 2px 14px 10px;
        border-radius: 0 0 20px 20px;
        box-shadow: 0 6px 18px rgba(238, 77, 45, 0.18);
        position: relative;
        z-index: 6;
      }

      .dss-search-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        background: #ffffff;
        border-radius: 999px;
        padding: 4px 5px 4px 14px;
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.1);
      }

      .dss-search-icon {
        width: 17px;
        height: 17px;
        color: #94a3b8;
        flex-shrink: 0;
      }

      .dss-search-input {
        flex: 1;
        min-width: 0;
        border: 0 !important;
        background: transparent !important;
        font-size: 13px !important;
        color: #0f172a !important;
        padding: 6px 0 !important;
        outline: none !important;
        box-shadow: none !important;
      }

      .dss-search-input::placeholder {
        color: #94a3b8;
      }

      .sf-app .dss-qr-trigger {
        width: 34px !important;
        height: 34px !important;
        min-height: 34px !important;
        padding: 0 !important;
        border-radius: 50% !important;
        border: 0 !important;
        background: linear-gradient(135deg, #ee4d2d 0%, #ff6b3d 100%) !important;
        color: #ffffff !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        cursor: pointer;
        flex-shrink: 0;
        box-shadow: 0 2px 8px rgba(238, 77, 45, 0.35);
      }

      .dss-quick-dock {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
        margin-top: 8px;
        padding: 5px 6px;
        background: rgba(255, 255, 255, 0.16);
        border: 1px solid rgba(255, 255, 255, 0.24);
        border-radius: 12px;
      }

      .sf-app .dss-dock-btn {
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 5px !important;
        padding: 6px 4px !important;
        min-height: 0 !important;
        border: 0 !important;
        border-radius: 9px !important;
        background: rgba(255, 255, 255, 0.94) !important;
        color: #ee4d2d !important;
        font-size: 11.5px !important;
        font-weight: 700 !important;
        cursor: pointer;
      }

      .sf-app .dss-dock-btn.is-active {
        background: #ffffff !important;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.14) !important;
      }

      .dss-dock-icon {
        width: 18px;
        height: 18px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      /* Hidden original wallet/rewards bottom-nav triggers (kept for native event wiring) */
      .sf-app .bottom-nav button.dss-hidden-trigger {
        display: none !important;
      }

      /* Smart Search Overlay Panel */
      .dss-search-results {
        position: absolute;
        left: 14px;
        right: 14px;
        top: 50px;
        max-height: 320px;
        overflow-y: auto;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 10px;
        box-shadow: 0 16px 36px rgba(15, 23, 42, 0.18);
        z-index: 30;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .dss-search-results[hidden] {
        display: none;
      }

      .dss-search-count {
        font-size: 11.5px;
        font-weight: 700;
        color: #64748b;
        text-align: center;
        margin: 0;
      }

      .dss-search-card {
        border: 1px solid #e2e8f0;
        border-radius: 13px;
        padding: 11px;
        background: #ffffff;
        cursor: pointer;
        transition: border-color 0.15s ease;
      }

      .dss-search-card:hover {
        border-color: #ee4d2d;
        background: #fff9f7;
      }

      .dss-search-card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding-left: 8px;
        border-left: 3px solid #ee4d2d;
        margin-bottom: 8px;
      }

      .dss-search-code {
        font-family: "JetBrains Mono", ui-monospace, monospace;
        font-size: 12.5px;
        font-weight: 700;
        color: #0f172a;
      }

      .dss-search-status {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        padding: 2px 7px;
        border-radius: 999px;
        background: #fff5f2;
        color: #ee4d2d;
      }

      .dss-search-metrics {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
        margin-bottom: 8px;
      }

      .dss-metric-box {
        background: #f8fafc;
        border-radius: 10px;
        padding: 7px 9px;
        text-align: center;
      }

      .dss-metric-box small {
        display: block;
        font-size: 10px;
        color: #64748b;
      }

      .dss-metric-box strong {
        font-size: 12.5px;
        color: #0f172a;
      }

      .dss-metric-box.is-orange strong {
        color: #ee4d2d;
      }

      .dss-search-line {
        font-size: 11.5px;
        color: #475569;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      /* Wallet Bank QR CTA button inside Wallet screen */
      .sf-app .dss-wallet-qr-btn {
        width: 100%;
        min-height: 44px !important;
        margin-top: 12px;
        border: 0 !important;
        border-radius: 12px !important;
        background: linear-gradient(135deg, #ee4d2d 0%, #ff6b3d 100%) !important;
        color: #ffffff !important;
        font-size: 13px !important;
        font-weight: 700 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 8px;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(238, 77, 45, 0.25);
      }

      /* Bank QR & Wallet Top-Up Dialog */
      #bank-qr-dialog {
        width: min(400px, 94vw) !important;
        max-height: 90dvh !important;
        padding: 0 !important;
        border: 0 !important;
        border-radius: 22px !important;
        overflow: hidden !important;
        background: #f8fafc !important;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.28) !important;
      }

      #bank-qr-dialog::backdrop {
        background: rgba(15, 23, 42, 0.52);
        backdrop-filter: blur(4px);
      }

      #bank-qr-dialog .bqr-header {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        padding: 14px 16px !important;
        background: linear-gradient(135deg, #ee4d2d 0%, #ff6b3d 100%) !important;
        color: #ffffff !important;
      }

      #bank-qr-dialog .bqr-header h2 {
        margin: 0 !important;
        font-size: 15.5px !important;
        font-weight: 800 !important;
        color: #ffffff !important;
        letter-spacing: -0.01em;
      }

      #bank-qr-dialog .bqr-close {
        width: 30px !important;
        height: 30px !important;
        min-height: 30px !important;
        padding: 0 !important;
        border-radius: 50% !important;
        border: 1px solid rgba(255, 255, 255, 0.3) !important;
        background: rgba(255, 255, 255, 0.2) !important;
        color: #ffffff !important;
        font-weight: 700 !important;
        cursor: pointer;
      }

      #bank-qr-dialog .bqr-tabs {
        display: grid !important;
        grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
        background: #eef2f6 !important;
        border-bottom: 1px solid #e2e8f0 !important;
        padding: 5px 10px !important;
        gap: 5px !important;
      }

      #bank-qr-dialog .bqr-tab {
        min-height: 34px !important;
        padding: 6px 4px !important;
        border-radius: 9px !important;
        border: 0 !important;
        background: transparent !important;
        color: #64748b !important;
        font-size: 12px !important;
        font-weight: 700 !important;
        white-space: nowrap !important;
        cursor: pointer;
      }

      #bank-qr-dialog .bqr-tab.is-active {
        background: #ffffff !important;
        color: #ee4d2d !important;
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08) !important;
      }

      #bank-qr-dialog .bqr-body {
        padding: 12px 14px 14px !important;
        max-height: calc(90dvh - 102px) !important;
        overflow-y: auto !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 10px !important;
        scrollbar-width: thin;
        scrollbar-color: #cbd5e1 transparent;
      }

      #bank-qr-dialog .bqr-body::-webkit-scrollbar {
        width: 4px;
      }

      #bank-qr-dialog .bqr-body::-webkit-scrollbar-thumb {
        background: #cbd5e1;
        border-radius: 999px;
      }

      #bank-qr-dialog .bqr-field label {
        display: block !important;
        font-size: 11.5px !important;
        font-weight: 700 !important;
        color: #475569 !important;
        margin-bottom: 5px !important;
      }

      #bank-qr-dialog .bqr-field input,
      #bank-qr-dialog .bqr-field select {
        width: 100% !important;
        height: 38px !important;
        box-sizing: border-box !important;
        padding: 0 12px !important;
        border: 1.5px solid #cbd5e1 !important;
        border-radius: 10px !important;
        font-size: 14px !important;
        font-weight: 700 !important;
        color: #0f172a !important;
        background: #ffffff !important;
        outline: none;
        -moz-appearance: textfield;
      }

      #bank-qr-dialog .bqr-field input::-webkit-outer-spin-button,
      #bank-qr-dialog .bqr-field input::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }

      #bank-qr-dialog .bqr-field input:focus {
        border-color: #ee4d2d !important;
        box-shadow: 0 0 0 3px rgba(238, 77, 45, 0.14) !important;
      }

      #bank-qr-dialog .bqr-chips {
        display: grid !important;
        grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
        gap: 6px !important;
      }

      #bank-qr-dialog .bqr-chip {
        min-height: 30px !important;
        border-radius: 8px !important;
        border: 1px solid #e2e8f0 !important;
        background: #ffffff !important;
        color: #334155 !important;
        font-size: 11.5px !important;
        font-weight: 700 !important;
        cursor: pointer;
      }

      #bank-qr-dialog .bqr-chip.is-active,
      #bank-qr-dialog .bqr-chip:hover {
        border-color: #ee4d2d !important;
        background: #fff5f2 !important;
        color: #ee4d2d !important;
      }

      #bank-qr-dialog .bqr-card {
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        gap: 8px !important;
        padding: 14px 12px !important;
        border: 1px solid #e2e8f0 !important;
        border-radius: 16px !important;
        background: #ffffff !important;
        box-shadow: 0 4px 14px rgba(15, 23, 42, 0.05) !important;
        text-align: center !important;
      }

      #bank-qr-dialog .bqr-img {
        width: 178px !important;
        height: 178px !important;
        object-fit: contain !important;
        border-radius: 12px !important;
        background: #ffffff !important;
        border: 1px solid #f1f5f9 !important;
        padding: 6px !important;
        margin: 2px auto !important;
        box-shadow: 0 2px 10px rgba(15, 23, 42, 0.05) !important;
      }

      #bank-qr-dialog .bqr-bank-info {
        width: 100% !important;
        box-sizing: border-box !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 6px !important;
        padding: 10px 12px !important;
        background: #f8fafc !important;
        border: 1px solid #e2e8f0 !important;
        border-radius: 11px !important;
        font-size: 12px !important;
        color: #334155 !important;
        text-align: left !important;
      }

      #bank-qr-dialog .bqr-bank-row {
        display: flex !important;
        justify-content: space-between !important;
        align-items: center !important;
        gap: 8px !important;
      }

      #bank-qr-dialog .bqr-copy {
        min-height: 24px !important;
        padding: 2px 10px !important;
        border-radius: 7px !important;
        border: 1px solid #ffd5c8 !important;
        background: #fff5f2 !important;
        color: #ee4d2d !important;
        font-size: 11px !important;
        font-weight: 700 !important;
        cursor: pointer;
      }

      #bank-qr-dialog .bqr-scan-box {
        border: 1.5px dashed #cbd5e1 !important;
        border-radius: 14px !important;
        padding: 14px !important;
        background: #ffffff !important;
        text-align: center !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 10px !important;
      }

      #bank-qr-dialog .bqr-video {
        width: 100%;
        max-height: 200px;
        border-radius: 10px;
        background: #0f172a;
        object-fit: cover;
      }

      #bank-qr-dialog .bqr-primary {
        width: 100% !important;
        min-height: 40px !important;
        border: 0 !important;
        border-radius: 11px !important;
        background: linear-gradient(135deg, #ee4d2d 0%, #ff6b3d 100%) !important;
        color: #ffffff !important;
        font-size: 13px !important;
        font-weight: 700 !important;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(238, 77, 45, 0.25) !important;
      }

      #bank-qr-dialog .bqr-secondary {
        width: 100% !important;
        min-height: 36px !important;
        border: 1px solid #cbd5e1 !important;
        border-radius: 10px !important;
        background: #ffffff !important;
        color: #334155 !important;
        font-size: 12.5px !important;
        font-weight: 600 !important;
        cursor: pointer;
      }

      .bqr-status {
        margin: 0;
        font-size: 12px;
        font-weight: 600;
        color: #475569;
        text-align: center;
      }

      .bqr-status.is-ok {
        color: #059669;
      }

      .bqr-status.is-err {
        color: #dc2626;
      }
    `;
    document.head.append(style);
  }

  function svgIcon(pathD, size = 18) {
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

  function buildBankQrDialog() {
    const dialog = document.createElement("dialog");
    dialog.id = "bank-qr-dialog";

    const header = el("div", "", "bqr-header");
    header.append(el("h2", "Driver QR & Wallet"));
    const closeBtn = el("button", "✕", "bqr-close");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close");
    header.append(closeBtn);

    const tabs = el("div", "", "bqr-tabs");
    const receiveTab = el("button", "Receive QR", "bqr-tab is-active");
    receiveTab.type = "button";
    const payTab = el("button", "Pay QR", "bqr-tab");
    payTab.type = "button";
    const scanTab = el("button", "Scan QR", "bqr-tab");
    scanTab.type = "button";
    tabs.append(receiveTab, payTab, scanTab);

    const body = el("div", "", "bqr-body");

    let cachedDriverName = "";
    let cachedDriverCode = "";

    document.addEventListener("driver:data", event => {
      const prof = event.detail?.profile;
      if (prof?.full_name) cachedDriverName = String(prof.full_name).trim();
      if (prof?.driver_code) cachedDriverCode = String(prof.driver_code).trim();
      if (dialog.open) updateQrPreview();
    });

    function getDriverName() {
      if (cachedDriverName) return cachedDriverName;
      const navName = (document.getElementById("nav-driver-name")?.textContent || "").trim();
      if (navName && navName !== "Driver") return navName;
      const profileName = (
        document.querySelector("#profile-content dd:nth-of-type(2)")?.textContent || ""
      ).trim();
      if (profileName) return profileName;
      return "Driver";
    }

    function getDriverCode() {
      if (cachedDriverCode) {
        return cachedDriverCode.replace(/[^A-Za-z0-9-]/g, "") || "DRIVER";
      }
      const codeEl = document.getElementById("mobile-driver-code");
      const raw = (codeEl?.textContent || "DRIVER").trim();
      return raw.replace(/[^A-Za-z0-9-]/g, "") || "DRIVER";
    }

    // --- Panel 1: Receive Money QR (Real VNPAY / VietQR Napas 247) ---
    const transferPanel = el("div");
    transferPanel.style.cssText = "display:flex;flex-direction:column;gap:10px;";

    const amountField = el("div", "", "bqr-field");
    amountField.append(el("label", "Transfer / Top-Up Amount (VND — optional)"));
    const amountInput = document.createElement("input");
    amountInput.type = "number";
    amountInput.min = "0";
    amountInput.step = "10000";
    amountInput.value = "100000";
    amountInput.placeholder = "Leave 0 for any amount";
    amountField.append(amountInput);

    const chips = el("div", "", "bqr-chips");
    const chipButtons = QUICK_AMOUNTS.map(amt => {
      const btn = el("button", `${amt / 1000}k`, "bqr-chip" + (amt === 100000 ? " is-active" : ""));
      btn.type = "button";
      btn.onclick = () => {
        amountInput.value = String(amt);
        chipButtons.forEach(b => b.classList.toggle("is-active", b === btn));
        updateQrPreview();
      };
      chips.append(btn);
      return btn;
    });

    const qrCard = el("div", "", "bqr-card");
    const receiveBadge = el("div", "VNPAY · VietQR · Napas 247");
    receiveBadge.style.cssText =
      "display:inline-flex;align-self:center;width:fit-content;font-size:11px;font-weight:800;color:#ee4d2d;background:#fff5f2;border:1px solid #ffd5c8;padding:4px 12px;border-radius:999px;";

    const qrImg = document.createElement("img");
    qrImg.className = "bqr-img";
    qrImg.alt = "VNPAY VietQR Receive Money Code";

    const driverTitle = el("div", "");
    driverTitle.style.cssText =
      "font-size:15px;font-weight:800;color:#0f172a;text-align:center;line-height:1.25;";

    const bankInfo = el("div", "", "bqr-bank-info");
    const accRow = el("div", "", "bqr-bank-row");
    const accText = el("span");
    const copyAccBtn = el("button", "Copy", "bqr-copy");
    copyAccBtn.type = "button";
    accRow.append(accText, copyAccBtn);

    const noteRow = el("div", "", "bqr-bank-row");
    const noteText = el("span");
    const copyNoteBtn = el("button", "Copy", "bqr-copy");
    copyNoteBtn.type = "button";
    noteRow.append(noteText, copyNoteBtn);

    bankInfo.append(accRow, noteRow);
    qrCard.append(receiveBadge, qrImg, driverTitle, bankInfo);

    const confirmTransferBtn = el("button", "Confirm Transfer into Wallet", "bqr-primary");
    confirmTransferBtn.type = "button";

    transferPanel.append(amountField, chips, qrCard, confirmTransferBtn);

    // --- Panel 2: Payment QR (VNPAY Payment QR with Driver Name) ---
    const payPanel = el("div");
    payPanel.hidden = true;
    payPanel.style.cssText = "display:flex;flex-direction:column;gap:10px;";

    const payCard = el("div", "", "bqr-card");
    const payBadge = el("div", "VNPAY Payment QR");
    payBadge.style.cssText =
      "display:inline-flex;align-self:center;width:fit-content;font-size:11px;font-weight:800;color:#0369a1;background:#f0f9ff;border:1px solid #bae6fd;padding:4px 12px;border-radius:999px;";

    const payHint = el(
      "p",
      "Show this QR code to the merchant or cashier to pay for your order.",
      "bqr-status"
    );

    const payQrImg = document.createElement("img");
    payQrImg.className = "bqr-img";
    payQrImg.alt = "VNPAY Payment QR Code";
    payQrImg.src = qrImageUrl(VNPAY_ACCOUNT.paymentQr);

    const payDriverName = el("div", "");
    payDriverName.style.cssText =
      "font-size:15px;font-weight:800;color:#0f172a;text-align:center;";

    const paySub = el("div", `VNPAY Wallet · ${VNPAY_ACCOUNT.account}`);
    paySub.style.cssText = "font-size:12px;color:#64748b;font-weight:600;";

    payCard.append(payBadge, payHint, payQrImg, payDriverName, paySub);
    payPanel.append(payCard);

    // --- Panel 3: Scan Bank QR ---
    const scanPanel = el("div");
    scanPanel.hidden = true;
    scanPanel.style.cssText = "display:flex;flex-direction:column;gap:11px;";

    const scanBox = el("div", "", "bqr-scan-box");
    const video = document.createElement("video");
    video.className = "bqr-video";
    video.playsInline = true;
    video.muted = true;
    video.hidden = true;

    const scanHint = el(
      "p",
      "Point your camera at a VietQR / Bank QR code or upload a QR image from your device.",
      "bqr-status"
    );

    const startCamBtn = el("button", "Start Camera Scanner", "bqr-primary");
    startCamBtn.type = "button";

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/*";
    fileInput.hidden = true;

    const uploadQrBtn = el("button", "Upload QR Code Image", "bqr-secondary");
    uploadQrBtn.type = "button";
    uploadQrBtn.onclick = () => fileInput.click();

    const parsedBox = el("div", "", "bqr-bank-info");
    parsedBox.hidden = true;

    const scanAmountField = el("div", "", "bqr-field");
    scanAmountField.append(el("label", "Amount to Deposit into Wallet (VND)"));
    const scanAmountInput = document.createElement("input");
    scanAmountInput.type = "number";
    scanAmountInput.min = "10000";
    scanAmountInput.step = "10000";
    scanAmountInput.value = "100000";
    scanAmountField.append(scanAmountInput);

    const submitScanBtn = el("button", "Submit QR Top-Up to Wallet", "bqr-primary");
    submitScanBtn.type = "button";

    scanBox.append(video, scanHint, startCamBtn, uploadQrBtn, fileInput);
    scanPanel.append(scanBox, parsedBox, scanAmountField, submitScanBtn);

    const statusMsg = el("p", "", "bqr-status");
    body.append(transferPanel, payPanel, scanPanel, statusMsg);
    dialog.append(header, tabs, body);
    document.body.append(dialog);

    let cameraStream = null;
    let scanTimer = null;

    function stopCamera() {
      if (scanTimer) {
        clearInterval(scanTimer);
        scanTimer = null;
      }
      if (cameraStream) {
        cameraStream.getTracks().forEach(t => t.stop());
        cameraStream = null;
      }
      video.hidden = true;
      startCamBtn.textContent = "Start Camera Scanner";
    }

    function updateQrPreview() {
      const driverName = getDriverName();
      const amount = Math.max(0, Math.floor(Number(amountInput.value || 0)));
      const transferNote = `TOPUP ${getDriverCode()}`;
      const payload = buildVietQrPayload(amount, amount >= 1000 ? transferNote : "");

      qrImg.src = qrImageUrl(payload);
      driverTitle.textContent = driverName;
      payDriverName.textContent = driverName;

      accText.textContent = `VNPAY: ${VNPAY_ACCOUNT.account}`;
      noteText.textContent = `Note: ${transferNote}`;

      copyAccBtn.onclick = () => {
        navigator.clipboard?.writeText(VNPAY_ACCOUNT.account);
        setStatus("Account number copied.", "ok");
      };
      copyNoteBtn.onclick = () => {
        navigator.clipboard?.writeText(transferNote);
        setStatus("Transfer note copied.", "ok");
      };
    }

    function setStatus(text, tone = "") {
      statusMsg.textContent = text;
      statusMsg.className = "bqr-status" + (tone ? ` is-${tone}` : "");
    }

    async function submitWalletTopUp(amountVal, btn) {
      const amount = Number(amountVal);
      if (!Number.isFinite(amount) || amount < 10000) {
        setStatus("Please enter an amount of at least 10,000 VND.", "err");
        return;
      }
      btn.disabled = true;
      setStatus("Submitting top-up request to your wallet...");
      try {
        const res = await api("/api/driver/wallet/requests", {
          method: "POST",
          body: JSON.stringify({
            request_type: "topup",
            amount,
            request_key: crypto.randomUUID(),
          }),
        });
        setStatus(
          res.message || `Top-up request for ${formatVnd(amount)} submitted!`,
          "ok"
        );
        document.dispatchEvent(new CustomEvent("driver:updated"));
      } catch (error) {
        setStatus(error.message, "err");
      } finally {
        btn.disabled = false;
      }
    }

    function handleQrPayload(rawValue) {
      stopCamera();
      parsedBox.hidden = false;
      const preview = String(rawValue || "").slice(0, 80);
      parsedBox.textContent = `QR Detected: ${preview}${rawValue.length > 80 ? "..." : ""}`;
      setStatus("Bank QR code scanned! Confirm the amount below to top up your wallet.", "ok");
    }

    startCamBtn.onclick = async () => {
      if (cameraStream) {
        stopCamera();
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("Camera unavailable on this browser. Please upload a QR image instead.", "err");
        return;
      }
      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        video.srcObject = cameraStream;
        video.hidden = false;
        await video.play();
        startCamBtn.textContent = "Stop Camera";
        setStatus("Camera active — align the Bank QR code inside the frame.");

        if ("BarcodeDetector" in window) {
          const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
          scanTimer = setInterval(async () => {
            try {
              const codes = await detector.detect(video);
              if (codes.length && codes[0].rawValue) {
                handleQrPayload(codes[0].rawValue);
              }
            } catch {
              // ignore frame errors
            }
          }, 450);
        }
      } catch {
        setStatus("Camera permission denied. You can upload a Bank QR image instead.", "err");
      }
    };

    fileInput.onchange = async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      if ("BarcodeDetector" in window) {
        try {
          const bitmap = await createImageBitmap(file);
          const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
          const codes = await detector.detect(bitmap);
          if (codes.length && codes[0].rawValue) {
            handleQrPayload(codes[0].rawValue);
            return;
          }
        } catch {
          // fallback below
        }
      }
      parsedBox.hidden = false;
      parsedBox.textContent = `QR Image Selected: ${file.name}`;
      setStatus("QR image loaded. Enter the transfer amount and submit to your wallet.", "ok");
    };

    amountInput.oninput = () => {
      chipButtons.forEach(b => b.classList.remove("is-active"));
      updateQrPreview();
    };

    confirmTransferBtn.onclick = () =>
      submitWalletTopUp(amountInput.value, confirmTransferBtn);
    submitScanBtn.onclick = () =>
      submitWalletTopUp(scanAmountInput.value, submitScanBtn);

    function showMode(mode) {
      const isTransfer = mode === "transfer" || mode === "receive";
      const isPay = mode === "pay";
      const isScan = mode === "scan";
      receiveTab.classList.toggle("is-active", isTransfer);
      payTab.classList.toggle("is-active", isPay);
      scanTab.classList.toggle("is-active", isScan);
      transferPanel.hidden = !isTransfer;
      payPanel.hidden = !isPay;
      scanPanel.hidden = !isScan;
      if (!isScan) stopCamera();
      setStatus("");
    }

    receiveTab.onclick = () => showMode("transfer");
    payTab.onclick = () => showMode("pay");
    scanTab.onclick = () => showMode("scan");

    closeBtn.onclick = () => {
      stopCamera();
      dialog.close();
    };
    dialog.addEventListener("close", stopCamera);

    return {
      open(mode = "transfer") {
        updateQrPreview();
        showMode(mode);
        if (!dialog.open) dialog.showModal();
      },
    };
  }

  function setupBottomNavTabs() {
    const bottomNav = document.querySelector(".bottom-nav");
    if (!bottomNav || bottomNav.dataset.dssUpgraded === "1") return;
    bottomNav.dataset.dssUpgraded = "1";

    const deliveriesBtn = bottomNav.querySelector('button[data-screen="deliveries"]');
    const walletOrigBtn = bottomNav.querySelector('button[data-screen="wallet"]');
    const rewardsOrigBtn = bottomNav.querySelector('button[data-screen="rewards"]');
    if (!deliveriesBtn || !walletOrigBtn || !rewardsOrigBtn) return;

    // Keep original wallet/rewards buttons in DOM (hidden) so native listeners still work
    walletOrigBtn.classList.add("dss-hidden-trigger");
    rewardsOrigBtn.classList.add("dss-hidden-trigger");

    // Replace first bottom tab icon & label with crisp Motorbike icon + "Suggested"
    const motoSvg = svgIcon(
      "M5 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0M15 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0M11 17h4l-2-7h-4l-1 3M13 10l2-3h3M8 10h3",
      21
    );
    deliveriesBtn.replaceChildren(motoSvg, el("span", "Suggested"));

    function createNavTab(label, iconPath) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.append(svgIcon(iconPath, 21), el("span", label));
      return btn;
    }

    const activeNavBtn = createNavTab(
      "Active",
      "M13 2L3 14h9l-1 8 10-12h-9l1-8z"
    );
    const completedNavBtn = createNavTab(
      "Completed",
      "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"
    );

    // Insert Active & Completed in place of Wallet & Rewards
    walletOrigBtn.before(activeNavBtn, completedNavBtn);

    function setBottomActive(targetBtn) {
      [deliveriesBtn, activeNavBtn, completedNavBtn].forEach(btn => {
        if (btn === targetBtn) btn.setAttribute("aria-current", "page");
        else btn.removeAttribute("aria-current");
      });
    }

    function openDeliveryTab(index, navBtn) {
      deliveriesBtn.click();
      const topTabs = document.querySelectorAll(".delivery-tabs button");
      if (topTabs[index]) topTabs[index].click();
      setTimeout(() => setBottomActive(navBtn), 0);
    }

    deliveriesBtn.addEventListener("click", event => {
      if (!event.isTrusted) return;
      const topTabs = document.querySelectorAll(".delivery-tabs button");
      if (topTabs[0]) topTabs[0].click();
      setTimeout(() => setBottomActive(deliveriesBtn), 0);
    });

    activeNavBtn.addEventListener("click", () => openDeliveryTab(1, activeNavBtn));
    completedNavBtn.addEventListener("click", () => openDeliveryTab(2, completedNavBtn));

    // Sync active highlight when user starts on Active tab by default
    const selectedTopIndex = [
      ...document.querySelectorAll(".delivery-tabs button"),
    ].findIndex(b => b.getAttribute("aria-selected") === "true");
    if (selectedTopIndex === 1) setBottomActive(activeNavBtn);
    else if (selectedTopIndex === 2) setBottomActive(completedNavBtn);
    else setBottomActive(deliveriesBtn);

    return {
      openWallet() {
        walletOrigBtn.click();
        setBottomActive(null);
      },
      openRewards() {
        rewardsOrigBtn.click();
        setBottomActive(null);
      },
      openDeliveryTab(index) {
        const target = index === 1 ? activeNavBtn : index === 2 ? completedNavBtn : deliveriesBtn;
        openDeliveryTab(index, target);
      },
    };
  }

  function init() {
    const header = document.querySelector(".mobile-header");
    if (!header || document.querySelector(".dss-hero-ext")) return;

    injectStyles();
    const qrDialog = buildBankQrDialog();
    const navApi = setupBottomNavTabs();

    // 1. Insert Orange Search Bar + 3-Button Quick Dock (Bank QR, Wallet, Rewards)
    const heroExt = el("div", "", "dss-hero-ext");

    const searchBar = el("div", "", "dss-search-bar");
    const searchIcon = svgIcon("M21 21l-4.35-4.35M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", 17);
    searchIcon.classList.add("dss-search-icon");

    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "dss-search-input";
    searchInput.placeholder = "Search order code, customer, or address...";
    searchInput.setAttribute("aria-label", "Quick order search");

    const qrTrigger = el("button", "", "dss-qr-trigger");
    qrTrigger.type = "button";
    qrTrigger.title = "Scan Bank QR / Top-Up Wallet";
    qrTrigger.setAttribute("aria-label", "Scan Bank QR");
    qrTrigger.append(
      svgIcon("M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 7h3v3H7zM14 7h3v3h-3zM7 14h3v3H7zM14 14h3v3h-3z", 18)
    );
    qrTrigger.onclick = () => qrDialog.open("scan");

    searchBar.append(searchIcon, searchInput, qrTrigger);

    const searchResults = el("div", "", "dss-search-results");
    searchResults.hidden = true;

    const dock = el("div", "", "dss-quick-dock");
    const shortcuts = [
      {
        label: "Bank QR",
        icon: "M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M8 8h2v2H8zM14 8h2v2h-2zM8 14h2v2H8zM14 14h2v2h-2z",
        action: () => qrDialog.open("transfer"),
      },
      {
        label: "Wallet",
        icon: "M21 12V7H5a2 2 0 0 1 0-4h14v4M3 5v14a2 2 0 0 0 2 2h16v-5M18 12a2 2 0 0 0 0 4h4v-4z",
        action: () => navApi?.openWallet(),
      },
      {
        label: "Rewards",
        icon: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
        action: () => navApi?.openRewards(),
      },
    ];

    for (const s of shortcuts) {
      const btn = el("button", "", "dss-dock-btn");
      btn.type = "button";
      const iconWrap = el("span", "", "dss-dock-icon");
      iconWrap.append(svgIcon(s.icon, 15));
      btn.append(iconWrap, el("span", s.label));
      btn.onclick = s.action;
      dock.append(btn);
    }

    heroExt.append(searchBar, dock, searchResults);
    header.after(heroExt);

    // 2. Add Bank QR Top-Up button inside Wallet screen
    const walletCard = document.querySelector(".secondary-screen .wallet-card");
    if (walletCard && !document.querySelector(".dss-wallet-qr-btn")) {
      const walletQrBtn = el("button", "Scan Bank QR / Transfer into Wallet", "dss-wallet-qr-btn");
      walletQrBtn.type = "button";
      walletQrBtn.onclick = () => qrDialog.open("transfer");
      walletCard.append(walletQrBtn);
    }

    // 3. Wire Quick Search to driver's orders (/api/driver/orders)
    let cachedOrders = [];
    let searchLoaded = false;

    async function ensureOrdersLoaded() {
      if (searchLoaded) return;
      try {
        const res = await api("/api/driver/orders");
        cachedOrders = res.data || [];
        searchLoaded = true;
      } catch {
        cachedOrders = [];
      }
    }

    function renderSearch(query) {
      const q = query.trim().toLowerCase();
      if (!q) {
        searchResults.hidden = true;
        return;
      }

      const matches = cachedOrders.filter(o => {
        const hay = `${o.order_code || ""} ${o.customer_name || ""} ${o.customer_phone || ""} ${o.delivery_address || ""} ${o.restaurant_name || ""}`.toLowerCase();
        return hay.includes(q);
      });

      searchResults.replaceChildren();
      searchResults.hidden = false;
      searchResults.append(
        el("p", `${matches.length} matching order(s)`, "dss-search-count")
      );

      if (!matches.length) {
        searchResults.append(
          el("p", "No orders found for this keyword.", "bqr-status")
        );
        return;
      }

      for (const order of matches.slice(0, 8)) {
        const card = el("div", "", "dss-search-card");
        const head = el("div", "", "dss-search-card-head");
        head.append(
          el("span", order.order_code, "dss-search-code"),
          el("span", order.status || "active", "dss-search-status")
        );

        const metrics = el("div", "", "dss-search-metrics");
        const feeBox = el("div", "", "dss-metric-box");
        feeBox.append(el("small", "Delivery Fee"), el("strong", formatVnd(order.delivery_fee)));
        const codBox = el("div", "", "dss-metric-box is-orange");
        const isCash = order.payment_method === "cash";
        codBox.append(
          el("small", isCash ? "COD Collect" : "Payment"),
          el("strong", isCash ? formatVnd(order.cod_amount) : "Prepaid")
        );
        metrics.append(feeBox, codBox);

        card.append(
          head,
          metrics,
          el("div", `Customer: ${order.customer_name || "Guest"}`, "dss-search-line"),
          el("div", `Address: ${order.delivery_address || "—"}`, "dss-search-line")
        );

        card.onclick = () => {
          searchResults.hidden = true;
          searchInput.value = "";
          const select = document.querySelector(".mobile-order-select");
          if (select && [...select.options].some(opt => Number(opt.value) === Number(order.id))) {
            select.value = String(order.id);
            select.dispatchEvent(new Event("change", { bubbles: true }));
            navApi?.openDeliveryTab(1);
          } else {
            navApi?.openDeliveryTab(2);
          }
        };

        searchResults.append(card);
      }
    }

    searchInput.addEventListener("focus", ensureOrdersLoaded);
    searchInput.addEventListener("input", async () => {
      await ensureOrdersLoaded();
      renderSearch(searchInput.value);
    });

    document.addEventListener("click", event => {
      if (!heroExt.contains(event.target)) {
        searchResults.hidden = true;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(init, 280), {
      once: true,
    });
  } else {
    setTimeout(init, 280);
  }
})();
