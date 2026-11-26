const PRINT_STYLES = `
  @page {
    margin: 10mm 8mm 16mm 8mm;
    size: A4 portrait;
  }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #fff !important;
    color: #111;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    min-height: 0 !important;
    height: auto !important;
  }
  .no-print { display: none !important; }
  .quotation-print-sheet {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 0 8mm 0 !important;
    background: #fff !important;
    color: #111;
    font-family: Outfit, system-ui, sans-serif;
    min-height: 0 !important;
    box-shadow: none !important;
  }
  /* End-of-document thank-you footer */
  .quotation-doc-footer {
    margin-top: 22px !important;
    padding-top: 12px !important;
    border-top: 2px solid #171717 !important;
    text-align: center !important;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .quotation-doc-footer p {
    margin: 0 0 4px 0 !important;
    color: #171717 !important;
  }
  .quotation-doc-footer p:first-child {
    font-size: 13px !important;
    font-weight: 700 !important;
    letter-spacing: 0.12em !important;
    text-transform: none !important;
  }
  .quotation-doc-footer p:nth-child(2) {
    font-size: 10px !important;
    color: #525252 !important;
    line-height: 1.45 !important;
  }
  .quotation-doc-footer p:nth-child(3) {
    font-size: 9px !important;
    letter-spacing: 0.22em !important;
    text-transform: uppercase !important;
    color: #737373 !important;
    margin-top: 6px !important;
  }
  /* Repeating strip on every printed page */
  .quotation-print-page-footer {
    position: fixed !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    display: flex !important;
    visibility: visible !important;
    justify-content: space-between !important;
    align-items: center !important;
    gap: 8px !important;
    padding: 5px 2px 0 2px !important;
    border-top: 1px solid #171717 !important;
    background: #fff !important;
    font-size: 9px !important;
    font-weight: 500 !important;
    letter-spacing: 0.06em !important;
    color: #404040 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .quotation-print-page-footer span:nth-child(2) {
    color: #737373 !important;
  }
  .quotation-print-sheet img {
    max-width: 100%;
    display: block;
  }
  /* Standalone logo upload slots must never appear in PDF */
  .maker-image-frame.maker-logo-dupe,
  .maker-logo-dupe {
    display: none !important;
  }
  .quotation-items-table img,
  .quotation-item-image {
    width: 96px !important;
    height: 96px !important;
    max-width: 96px !important;
    max-height: 96px !important;
    object-fit: contain !important;
    margin: 0 auto !important;
  }
  .quotation-items-table td {
    vertical-align: middle !important;
  }
  .quotation-section {
    margin: 0 0 14px 0 !important;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .quotation-section-title {
    color: #171717 !important;
    font-size: 12px !important;
    font-weight: 700 !important;
    letter-spacing: 0.12em !important;
    text-transform: uppercase !important;
    margin: 0 0 8px 0 !important;
    break-after: avoid;
    page-break-after: avoid;
  }
  .mb-4 {
    margin-bottom: 12px !important;
  }
  .flex { display: flex; }
  .flex-wrap { flex-wrap: wrap; }
  .flex-1 { flex: 1 1 auto; }
  .shrink-0 { flex-shrink: 0; }
  .min-w-0 { min-width: 0; }
  .hidden:not(.quotation-print-page-footer),
  .no-print,
  input[type="file"] { display: none !important; }
  .bank-details-row {
    display: flex !important;
    flex-direction: row !important;
    flex-wrap: nowrap !important;
    align-items: flex-start !important;
    justify-content: space-between !important;
    gap: 16px !important;
    width: 100%;
    padding: 8px 12px 12px 12px !important;
  }
  .bank-details-copy {
    flex: 1 1 auto !important;
    min-width: 0 !important;
    min-height: 0 !important;
    padding: 0 !important;
    font-size: 12px !important;
    line-height: 1.5 !important;
  }
  .bank-details-copy p {
    margin: 0 0 4px 0 !important;
  }
  .bank-qr-slot {
    flex: 0 0 100px !important;
    width: 100px !important;
    max-width: 100px !important;
    text-align: center;
  }
  .bank-qr-slot img {
    width: 88px !important;
    height: 88px !important;
    object-fit: contain !important;
    margin: 0 auto !important;
    border-radius: 8px !important;
  }
  .quotation-bank-details {
    overflow: hidden !important;
  }
  .quotation-terms,
  .quotation-richtext-body {
    letter-spacing: normal !important;
    word-spacing: normal !important;
    font-stretch: normal !important;
  }
  .quotation-terms .quotation-section-title {
    margin: 0 !important;
    padding: 0 !important;
    letter-spacing: 0.12em !important;
  }
  .quotation-terms .quotation-richtext-body,
  .quotation-terms [contenteditable],
  .quotation-richtext-body {
    padding: 10px 14px 14px 14px !important;
    font-size: 11.5px !important;
    line-height: 1.55 !important;
    color: #171717 !important;
    letter-spacing: 0.01em !important;
    word-spacing: 0.04em !important;
  }
  .quotation-terms p,
  .quotation-richtext-body p {
    margin: 0 0 8px 0 !important;
    letter-spacing: 0.01em !important;
  }
  .quotation-terms ol,
  .quotation-terms ul,
  .quotation-richtext-body ol,
  .quotation-richtext-body ul {
    margin: 0 !important;
    padding: 0 !important;
    list-style: none !important;
  }
  .quotation-terms-list,
  .quotation-terms .quotation-terms-list,
  .quotation-richtext-body .quotation-terms-list {
    display: block !important;
    margin: 0 !important;
    padding: 0 !important;
    list-style: none !important;
  }
  .quotation-terms-list > li,
  .quotation-terms li,
  .quotation-richtext-body li {
    display: flex !important;
    align-items: flex-start !important;
    gap: 10px !important;
    margin: 0 0 9px 0 !important;
    padding: 0 !important;
    list-style: none !important;
    line-height: 1.55 !important;
    letter-spacing: 0.01em !important;
  }
  .quotation-terms-list .terms-bullet,
  .quotation-terms .terms-bullet {
    flex: 0 0 12px !important;
    width: 12px !important;
    text-align: center !important;
    font-size: 14px !important;
    line-height: 1.55 !important;
    color: #171717 !important;
  }
  .quotation-terms-list .terms-text,
  .quotation-terms .terms-text {
    flex: 1 1 auto !important;
    min-width: 0 !important;
    display: block !important;
  }
  .grid { display: grid; }
  .grid-cols-1 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
  .gap-3 { gap: 12px; }
  .w-full { width: 100%; }
  .mb-4 { margin-bottom: 16px; }
  .relative { position: relative; }
  .z-10 { z-index: 10; }
  .bg-white { background: #fff; }
  .rounded-md { border-radius: 6px; }
  .text-center { text-align: center; }
  .text-2xl { font-size: 1.5rem; line-height: 2rem; }
  .font-semibold { font-weight: 600; }
  .font-serif { font-family: Georgia, serif; }
  .text-base { font-size: 1rem; }
  .text-sm { font-size: 0.875rem; }
  .text-xs { font-size: 0.75rem; }
  .font-medium { font-weight: 500; }
  .h-28 { height: 7rem; }
  .h-32 { height: 8rem; }
  .h-40 { height: 10rem; }
  .h-48 { height: 12rem; }
  .h-56 { height: 14rem; }
  .h-64 { height: 16rem; }
  @media (min-width: 640px) {
    .sm\\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .sm\\:h-32 { height: 8rem; }
    .sm\\:h-48 { height: 12rem; }
    .sm\\:h-64 { height: 16rem; }
    .sm\\:w-\\[calc\\(50\\%-0\\.375rem\\)\\] { width: calc(50% - 0.375rem); }
    .sm\\:border-l { border-left: 1px solid #e5e5e5; }
    .sm\\:pl-8 { padding-left: 2rem; }
    .sm\\:pr-8 { padding-right: 2rem; }
  }
  /* Force two-column details on A4 print */
  .quotation-details-card > .grid {
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 0 !important;
  }
  .quotation-details-card .quotation-details-col:first-child {
    border-right: 1.5px solid #171717 !important;
    border-bottom: 0 !important;
  }
  .quotation-details-card .quotation-details-col:last-child {
    border-left: 0 !important;
  }
  .maker-image-frame {
    overflow: hidden !important;
    width: 100%;
    border-radius: 6px;
  }
  .maker-upload-slot {
    display: block;
    width: 100%;
    height: 100%;
    padding: 0;
    margin: 0;
    border: 0 !important;
    background: transparent !important;
    overflow: hidden !important;
  }
  .maker-upload-slot img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 12px !important;
  }
  .maker-banner-slot img {
    object-fit: contain !important;
    width: auto !important;
    height: auto !important;
    max-width: 100% !important;
    max-height: 100% !important;
    border-radius: 12px !important;
  }
  .quotation-brand-banner {
    position: relative !important;
    overflow: hidden !important;
    width: 100% !important;
    margin: 0 0 14px 0 !important;
    border-radius: 14px !important;
    box-shadow: none !important;
    border: 1px solid rgba(196, 165, 116, 0.45) !important;
    background: #000 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .quotation-brand-banner-inner {
    position: relative !important;
    width: 100% !important;
    height: 168px !important;
    overflow: hidden !important;
    background: #000 !important;
  }
  .quotation-brand-banner-hero {
    position: absolute !important;
    inset: 0 !important;
    width: 100% !important;
    height: 100% !important;
    max-width: none !important;
    max-height: none !important;
    object-fit: cover !important;
    object-position: center center !important;
    display: block !important;
  }
  .quotation-brand-banner-lockup {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    bottom: 0 !important;
    width: 42% !important;
    z-index: 2 !important;
    display: flex !important;
    flex-direction: column !important;
    align-items: flex-start !important;
    justify-content: center !important;
    gap: 10px !important;
    padding: 0 12px 0 22px !important;
    box-sizing: border-box !important;
  }
  .quotation-brand-banner-logo {
    height: 88px !important;
    width: auto !important;
    max-width: 280px !important;
    max-height: 100px !important;
    object-fit: contain !important;
    object-position: left center !important;
    display: block !important;
  }
  .quotation-brand-banner-tagline {
    display: flex !important;
    align-items: center !important;
    gap: 8px !important;
    padding-left: 2px !important;
  }
  .quotation-brand-banner-rule {
    display: block !important;
    width: 22px !important;
    height: 1px !important;
    background: #c4a574 !important;
    flex-shrink: 0 !important;
  }
  .quotation-brand-banner-tagline p {
    margin: 0 !important;
    font-size: 8px !important;
    font-weight: 600 !important;
    letter-spacing: 0.34em !important;
    text-transform: uppercase !important;
    color: rgba(255, 255, 255, 0.88) !important;
  }
  .quotation-brand-banner-actions {
    display: none !important;
  }
  .quotation-details-card {
    background: #fff !important;
    border: 1.5px solid #171717 !important;
    border-radius: 6px !important;
    padding: 0 !important;
    margin: 0 0 14px 0 !important;
    overflow: hidden !important;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .quotation-details-label {
    margin: 0 0 8px 0 !important;
    font-size: 10px !important;
    font-weight: 600 !important;
    letter-spacing: 0.18em !important;
    text-transform: uppercase !important;
    color: #737373 !important;
  }
  .quotation-details-col {
    min-width: 0;
    padding: 14px 16px !important;
    box-sizing: border-box !important;
  }
  .quotation-details-editor p {
    margin: 0 0 4px 0 !important;
    font-size: 13px !important;
    line-height: 1.45 !important;
    color: #171717 !important;
  }
  .quotation-details-editor p strong {
    font-size: 14px !important;
    font-weight: 700 !important;
  }
  .quotation-heading-wrap {
    padding: 10px 0 14px 0 !important;
    text-align: center !important;
  }
  .quotation-heading {
    width: 100% !important;
    border: 0 !important;
    background: transparent !important;
    text-align: center !important;
    font-size: 20px !important;
    font-weight: 600 !important;
    letter-spacing: 0.08em !important;
    color: #171717 !important;
  }
  .quotation-heading-wrap > div {
    margin: 8px auto 0 auto !important;
    width: 64px !important;
    height: 1px !important;
    background: #171717 !important;
  }
  .quotation-items-table,
  .quotation-summary-table > div,
  .quotation-payment-plan {
    border: 1.5px solid #171717 !important;
    border-radius: 4px !important;
    overflow: hidden !important;
  }
  .quotation-items-table thead tr,
  .quotation-summary-table thead tr,
  .quotation-payment-plan thead tr {
    background: #171717 !important;
    color: #fff !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .quotation-items-table thead th,
  .quotation-summary-table thead th {
    border-color: #171717 !important;
    color: #fff !important;
    font-size: 10px !important;
    text-transform: uppercase !important;
    letter-spacing: 0.04em !important;
    padding: 7px 8px !important;
  }
  .quotation-items-table tbody td,
  .quotation-summary-table tbody td {
    border-color: #d4d4d4 !important;
    padding: 7px 8px !important;
    font-size: 11px !important;
  }
  .quotation-payment-plan .quotation-section-title {
    margin: 0 !important;
    padding: 12px 14px 10px !important;
    border-bottom: 1px solid #e5e5e5 !important;
  }
  .quotation-payment-plan thead th {
    border-color: #171717 !important;
    color: #fff !important;
    font-size: 10px !important;
    font-weight: 600 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.04em !important;
    padding: 10px 12px !important;
    vertical-align: middle !important;
    line-height: 1.35 !important;
  }
  .quotation-payment-plan tbody td {
    border-color: #d4d4d4 !important;
    padding: 10px 12px !important;
    font-size: 11px !important;
    vertical-align: middle !important;
    line-height: 1.4 !important;
  }
  .quotation-payment-plan input {
    display: block !important;
    width: 100% !important;
    height: auto !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 2px 0 !important;
    border: none !important;
    background: transparent !important;
    font-size: 11px !important;
    line-height: 1.4 !important;
    color: inherit !important;
    box-shadow: none !important;
  }
  .quotation-print-sheet table {
    width: 100%;
    border-collapse: collapse;
  }
  .quotation-print-sheet th,
  .quotation-print-sheet td {
    border: 1px solid #111;
    padding: 6px 8px;
    font-size: 12px;
    vertical-align: top;
  }
  .quotation-print-sheet input {
    border: 0 !important;
    background: transparent !important;
    box-shadow: none !important;
    font: inherit;
    color: inherit;
  }
  .quotation-print-sheet input[type="file"] {
    display: none !important;
    width: 0 !important;
    height: 0 !important;
  }
  .quotation-print-sheet [contenteditable="true"] {
    outline: none !important;
  }
  .print-break-before { break-before: page; page-break-before: always; }
  .print-break-after { break-after: page; page-break-after: always; }
  .print-page-break { break-before: page; page-break-before: always; }
  [class*="border-dashed"] { border: none !important; }
  button { display: none !important; }
`;

async function blobUrlToDataUrl(url: string): Promise<string> {
  if (!url.startsWith("blob:")) return url;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? url));
      reader.onerror = () => reject(new Error("Failed to read image"));
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

function toAbsoluteUrl(src: string): string {
  if (
    src.startsWith("http://") ||
    src.startsWith("https://") ||
    src.startsWith("data:") ||
    src.startsWith("blob:")
  ) {
    return src;
  }
  try {
    return new URL(src, window.location.origin).href;
  } catch {
    return src;
  }
}

async function inlineImages(root: ParentNode) {
  const imgs = root.querySelectorAll("img");
  await Promise.all(
    Array.from(imgs).map(async (img) => {
      const src = img.getAttribute("src");
      if (!src) return;
      const absolute = toAbsoluteUrl(src);
      // Prefer data URLs so the print iframe (about:blank) always has the pixels
      try {
        if (absolute.startsWith("blob:") || absolute.startsWith("data:")) {
          img.setAttribute("src", await blobUrlToDataUrl(absolute));
          return;
        }
        const res = await fetch(absolute);
        if (!res.ok) {
          img.setAttribute("src", absolute);
          return;
        }
        const blob = await res.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result ?? absolute));
          reader.onerror = () => reject(new Error("Failed to read image"));
          reader.readAsDataURL(blob);
        });
        img.setAttribute("src", dataUrl);
      } catch {
        img.setAttribute("src", absolute);
      }
    })
  );
}

function hasMeaningfulContent(el: Element): boolean {
  if (
    el.classList.contains("print-page-break") ||
    el.querySelector(".print-page-break")
  ) {
    return true;
  }
  if (el.querySelector("img, table, input, textarea, svg")) return true;
  const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
  return text.length > 0;
}

function isEmptyBreakOnly(el: Element): boolean {
  if (el.classList.contains("print-page-break")) {
    return !el.querySelector("img, table") && !(el.textContent ?? "").trim();
  }
  const breakEl = el.querySelector(".print-page-break");
  if (!breakEl) return false;
  return (
    !el.querySelector("img, table") &&
    !(el.textContent ?? "").trim() &&
    !el.querySelector("input")
  );
}

function isLogoSrc(src: string | null | undefined) {
  const u = (src || "").toLowerCase();
  return (
    u.includes("santoshi-interiors") ||
    u.includes("santoshi-mark") ||
    u.includes("/images/logo/")
  );
}

function stripEditorChrome(root: ParentNode) {
  root.querySelectorAll(".no-print").forEach((el) => el.remove());
  root.querySelectorAll('input[type="file"]').forEach((el) => el.remove());
  root.querySelectorAll(".maker-logo-dupe").forEach((el) => el.remove());

  // Drop brand-logo mistakenly used as payment QR
  root.querySelectorAll(".bank-qr-slot img").forEach((img) => {
    if (isLogoSrc(img.getAttribute("src"))) {
      const slot = img.closest(".bank-qr-slot");
      slot?.remove();
    }
  });

  root.querySelectorAll(".maker-upload-slot").forEach((slot) => {
    const img = slot.querySelector("img");
    if (!img) {
      const frame = slot.closest(".maker-image-frame");
      const wrap = slot.closest("[class*='mb-4']") || frame || slot;
      wrap.remove();
      return;
    }
    // Drop leftover standalone logo image blocks (logo belongs in banner only)
    if (
      isLogoSrc(img.getAttribute("src")) &&
      !slot.closest(".quotation-brand-banner")
    ) {
      const frame = slot.closest(".maker-image-frame");
      const wrap = slot.closest("[class*='mb-4']") || frame || slot;
      wrap.remove();
      return;
    }
    if (slot instanceof HTMLButtonElement) {
      const div = document.createElement("div");
      div.className = slot.className;
      div.innerHTML = slot.innerHTML;
      slot.replaceWith(div);
    }
  });

  root.querySelectorAll("button").forEach((el) => el.remove());

  // Drop empty layout wrappers (hidden empty image slots, etc.)
  const sheet =
    root instanceof HTMLElement && root.classList.contains("quotation-print-sheet")
      ? root
      : root.querySelector(".quotation-print-sheet");

  if (sheet instanceof HTMLElement) {
    sheet.classList.remove("min-h-[720px]", "shadow-sm", "p-6", "sm:p-10", "max-w-[860px]", "mx-auto");
    sheet.style.minHeight = "0";
    sheet.style.padding = "0";
    sheet.style.maxWidth = "none";
    sheet.style.margin = "0";
    sheet.style.width = "100%";

    const flow = sheet.querySelector(".flex.flex-wrap");
    if (flow) {
      Array.from(flow.children).forEach((child) => {
        if (child.querySelector(".print-page-break")) return;
        if (!hasMeaningfulContent(child)) {
          child.remove();
        }
      });

      // Never start the document with a forced page break (causes blank page 1)
      while (flow.firstElementChild) {
        const first = flow.firstElementChild;
        if (isEmptyBreakOnly(first)) {
          first.remove();
          continue;
        }
        first.classList.remove("print-page-break", "print-break-before");
        first
          .querySelectorAll(".print-page-break, .print-break-before")
          .forEach((el) => {
            el.classList.remove("print-page-break", "print-break-before");
          });
        break;
      }
    }
  }
}

async function preparePrintClone() {
  const sheet = document.querySelector(".quotation-print-sheet");
  if (!sheet) return null;
  const clone = sheet.cloneNode(true) as HTMLElement;
  stripEditorChrome(clone);
  // Footers are stamped by jsPDF at page bottom — remove in-flow footers from capture
  clone
    .querySelectorAll(".quotation-print-page-footer, .quotation-doc-footer")
    .forEach((el) => el.remove());
  await inlineImages(clone);
  return clone;
}

/** Footer only on the last PDF page. */
function stampPdfLastPageFooter(pdf: import("jspdf").jsPDF) {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const total = pdf.getNumberOfPages();
  pdf.setPage(total);

  const baseline = pageHeight - 4;

  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, pageHeight - 18, pageWidth, 18, "F");

  pdf.setDrawColor(23, 23, 23);
  pdf.setLineWidth(0.4);
  pdf.line(8, pageHeight - 16, pageWidth - 8, pageHeight - 16);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(23, 23, 23);
  pdf.text("Thank you for choosing Santoshi Interiors", pageWidth / 2, pageHeight - 12, {
    align: "center",
  });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(6.8);
  pdf.setTextColor(70, 70, 70);
  pdf.text(
    "Mes Junction, Vidhyanagar Colony, Sancoale, Goa 403726  ·  9766195560  ·  santoshisalessouthgoa@gmail.com",
    pageWidth / 2,
    pageHeight - 8,
    { align: "center", maxWidth: pageWidth - 16 }
  );

  pdf.setFontSize(6.2);
  pdf.setTextColor(110, 110, 110);
  pdf.text("DESIGN  ·  BUILD  ·  INSPIRE", pageWidth / 2, baseline, {
    align: "center",
  });

  pdf.setFontSize(7);
  pdf.setTextColor(120, 120, 120);
  pdf.text(`Page ${total} of ${total}`, pageWidth - 8, baseline, { align: "right" });
}

/** Preferred cut Y positions (canvas px) — section starts, so pages don't split mid-block. */
function collectSectionBreakYs(root: HTMLElement, scale: number): number[] {
  const rootRect = root.getBoundingClientRect();
  const ys: number[] = [];
  const nodes = root.querySelectorAll(
    [
      ".quotation-brand-banner",
      ".quotation-details-card",
      ".quotation-heading-wrap",
      ".quotation-items-table",
      ".quotation-summary-table",
      ".quotation-payment-plan",
      ".quotation-section",
    ].join(",")
  );
  nodes.forEach((node) => {
    const r = (node as HTMLElement).getBoundingClientRect();
    const y = Math.round((r.top - rootRect.top) * scale);
    if (y > 24) ys.push(y);
  });
  return [...new Set(ys)].sort((a, b) => a - b);
}

function pickSliceEnd(
  startY: number,
  pagePx: number,
  canvasHeight: number,
  breakYs: number[]
): number {
  const ideal = startY + pagePx;
  if (ideal >= canvasHeight - 8) return canvasHeight;

  // Prefer the latest section boundary in the lower 40% of this page window
  const windowStart = startY + pagePx * 0.55;
  let best = ideal;
  for (const y of breakYs) {
    if (y > windowStart && y <= ideal) best = y;
  }

  // Avoid leaving a tiny orphan strip on the next page
  if (canvasHeight - best < pagePx * 0.18) return canvasHeight;
  return Math.min(Math.max(best, startY + pagePx * 0.45), canvasHeight);
}

function canvasSliceToDataUrl(
  source: HTMLCanvasElement,
  srcY: number,
  sliceH: number
): { dataUrl: string; height: number } {
  const h = Math.max(1, Math.min(sliceH, source.height - srcY));
  const pageCanvas = document.createElement("canvas");
  pageCanvas.width = source.width;
  pageCanvas.height = h;
  const ctx = pageCanvas.getContext("2d");
  if (!ctx) {
    return { dataUrl: source.toDataURL("image/jpeg", 0.92), height: h };
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
  ctx.drawImage(source, 0, srcY, source.width, h, 0, 0, source.width, h);
  return { dataUrl: pageCanvas.toDataURL("image/jpeg", 0.92), height: h };
}

export type QuotationPdfResult = {
  blob: Blob;
  url: string;
  filename: string;
};

/**
 * Build a PDF blob for preview / download (no browser localhost headers).
 * Renders inside an iframe with print CSS only — avoids Tailwind oklch breaking html2canvas.
 */
export async function buildQuotationPdf(
  filename = "Santoshi-Interiors-Quotation.pdf"
): Promise<QuotationPdfResult> {
  const clone = await preparePrintClone();
  if (!clone) {
    throw new Error("Quotation layout not found — open Preview first");
  }

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;left:0;top:0;width:794px;height:1123px;opacity:0;border:0;pointer-events:none;z-index:-1;";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    throw new Error("Could not create PDF renderer");
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <style>
    ${PRINT_STYLES}
    html, body { width: 794px; margin: 0; padding: 0; background: #fff; }
    .quotation-print-page-footer,
    .quotation-doc-footer { display: none !important; }
    .quotation-print-sheet {
      width: 794px !important;
      max-width: 794px !important;
      padding: 12px !important;
      margin: 0 !important;
      box-shadow: none !important;
      min-height: 0 !important;
    }
    .quotation-section,
    .quotation-items-table,
    .quotation-summary-table,
    .quotation-payment-plan,
    .quotation-details-card,
    .quotation-brand-banner,
    .quotation-heading-wrap {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
      margin-bottom: 16px !important;
    }
    .no-print, button, input[type="file"] { display: none !important; }
  </style>
</head>
<body>${clone.outerHTML}</body>
</html>`;

  doc.open();
  doc.write(html);
  doc.close();

  try {
    const html2canvas = (await import("html2canvas")).default;
    const { jsPDF } = await import("jspdf");

    await new Promise<void>((resolve) => {
      const done = () => resolve();
      if (doc.readyState === "complete") {
        window.setTimeout(done, 200);
      } else {
        iframe.addEventListener("load", () => window.setTimeout(done, 200), {
          once: true,
        });
      }
    });

    await Promise.all(
      Array.from(doc.images).map(
        (img) =>
          new Promise<void>((resolve) => {
            if (img.complete) {
              resolve();
              return;
            }
            img.addEventListener("load", () => resolve(), { once: true });
            img.addEventListener("error", () => resolve(), { once: true });
          })
      )
    );

    const target =
      (doc.querySelector(".quotation-print-sheet") as HTMLElement | null) ||
      doc.body;

    const fullHeight = Math.max(target.scrollHeight, target.offsetHeight, 1123);
    iframe.style.height = `${fullHeight + 40}px`;

    const scale = 1.5;
    const canvas = await html2canvas(target, {
      scale,
      useCORS: true,
      allowTaint: false,
      backgroundColor: "#ffffff",
      logging: false,
      windowWidth: 794,
      windowHeight: fullHeight + 40,
      scrollX: 0,
      scrollY: 0,
    });

    if (!canvas.width || !canvas.height) {
      throw new Error("Could not render quotation for PDF");
    }

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const footerReserve = 18; // last page only
    const usableWidth = pageWidth - margin * 2;
    // Full content height for non-last pages; last page keeps footer room
    const pageContentMm = pageHeight - margin * 2;
    const pagePx = Math.floor((pageContentMm / usableWidth) * canvas.width);

    const breakYs = collectSectionBreakYs(target, scale);
    let srcY = 0;
    let pageIndex = 0;

    while (srcY < canvas.height - 2) {
      const remaining = canvas.height - srcY;
      const isLikelyLast = remaining <= pagePx + 8;
      const maxSlice = isLikelyLast
        ? Math.floor(((pageContentMm - footerReserve) / usableWidth) * canvas.width)
        : pagePx;

      const endY = pickSliceEnd(srcY, Math.min(maxSlice, remaining), canvas.height, breakYs);
      const sliceH = Math.max(1, endY - srcY);
      const { dataUrl, height } = canvasSliceToDataUrl(canvas, srcY, sliceH);
      const sliceMm = (height * usableWidth) / canvas.width;

      if (pageIndex > 0) pdf.addPage();
      pdf.addImage(dataUrl, "JPEG", margin, margin, usableWidth, sliceMm);

      srcY = endY;
      pageIndex += 1;
      if (pageIndex > 40) break; // safety
    }

    stampPdfLastPageFooter(pdf);

    const safeName =
      filename.replace(/[<>:"/\\|?*]+/g, "-").trim() || "Quotation.pdf";
    const finalName = safeName.endsWith(".pdf") ? safeName : `${safeName}.pdf`;
    const blob = pdf.output("blob");
    const url = URL.createObjectURL(blob);
    return { blob, url, filename: finalName };
  } finally {
    iframe.remove();
  }
}

/** @deprecated Prefer buildQuotationPdf + preview modal */
export async function downloadQuotationPdf(
  filename = "Santoshi-Interiors-Quotation.pdf",
  openInWindow?: Window | null
) {
  const result = await buildQuotationPdf(filename);
  if (openInWindow && !openInWindow.closed) {
    try {
      openInWindow.location.href = result.url;
    } catch {
      openInWindow.location.replace(result.url);
    }
  }
  const a = document.createElement("a");
  a.href = result.url;
  a.download = result.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(result.url), 120_000);
}

export async function printQuotationSheet(title = "Santoshi Interiors Quotation") {
  const clone = await preparePrintClone();
  if (!clone) {
    window.print();
    return;
  }

  // Use a blob URL window so Chrome does not stamp the app localhost URL
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${String(title || "Santoshi Interiors Quotation").replace(/[<>&"]/g, "")}</title>
  <style>${PRINT_STYLES}</style>
</head>
<body>${clone.outerHTML}</body>
</html>`;

  const blob = new Blob([html], { type: "text/html" });
  const blobUrl = URL.createObjectURL(blob);
  const win = window.open(blobUrl, "_blank", "noopener,noreferrer");
  if (!win) {
    URL.revokeObjectURL(blobUrl);
    // Fallback: still print via hidden iframe
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.cssText =
      "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";
    document.body.appendChild(iframe);
    const doc = iframe.contentDocument;
    const iframeWin = iframe.contentWindow;
    if (!doc || !iframeWin) {
      iframe.remove();
      window.print();
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();
    window.setTimeout(() => {
      iframeWin.focus();
      iframeWin.print();
      window.setTimeout(() => iframe.remove(), 1000);
    }, 400);
    return;
  }

  const cleanup = () => {
    try {
      win.close();
    } catch {
      /* ignore */
    }
    URL.revokeObjectURL(blobUrl);
  };

  const startPrint = () => {
    try {
      win.focus();
      win.print();
    } finally {
      window.setTimeout(cleanup, 1200);
    }
  };

  window.setTimeout(startPrint, 500);
}
