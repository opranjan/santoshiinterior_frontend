const PRINT_STYLES = `
  @page { size: A4 landscape; margin: 0; }
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #fff !important;
    color: #111;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .no-print, .empty-slot, input[type="file"], button { display: none !important; }
  .catalog-print-sheet {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    background: transparent !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    font-family: "Montserrat", "Segoe UI", Arial, sans-serif;
  }
  .catalog-print-sheet input,
  .catalog-print-sheet textarea {
    border: none !important;
    background: transparent !important;
    box-shadow: none !important;
    outline: none !important;
    width: 100%;
    font: inherit;
    color: inherit;
    resize: none;
    padding: 0 !important;
  }
  .catalog-page {
    width: 297mm;
    height: 210mm;
    overflow: hidden;
    break-after: page;
    page-break-after: always;
    position: relative;
  }
  /* Signature Series PDF is landscape (792×612) — same as material sheet */
  .catalog-page:last-child {
    break-after: auto;
    page-break-after: auto;
  }
  .catalog-cover {
    display: grid;
    grid-template-columns: 42% 58%;
    background: #000 !important;
    color: #fff;
  }
  /* Full-bleed collection banner (no black side panel) */
  .catalog-collection-banner {
    display: block !important;
    position: relative !important;
    background: #111 !important;
    color: #fff;
    min-height: 210mm;
    overflow: hidden;
  }
  .catalog-collection-banner .collection-banner-hero {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
  }
  .catalog-collection-banner .collection-banner-shade {
    position: absolute;
    inset: 0 auto 0 0;
    width: 55%;
    background: linear-gradient(
      90deg,
      rgba(0, 0, 0, 0.55),
      rgba(0, 0, 0, 0.25),
      transparent
    ) !important;
    z-index: 1;
  }
  .catalog-collection-banner .collection-banner-copy {
    position: absolute;
    inset: 0 auto 0 0;
    width: 48%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 18mm 14mm;
    z-index: 2;
  }
  .catalog-cover-left {
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 18mm 14mm;
  }
  .catalog-cover-title {
    font-size: 42pt !important;
    font-weight: 800;
    letter-spacing: 0.08em;
    line-height: 1;
    color: #fff !important;
    margin: 0;
  }
  .catalog-cover-subtitle {
    font-size: 18pt !important;
    font-weight: 600;
    letter-spacing: 0.28em;
    color: #c4a574 !important;
    margin: 4mm 0 0;
  }
  .catalog-cover-rule {
    width: 48px;
    height: 2px;
    margin-top: 8mm;
    background: linear-gradient(90deg, #c4a574, transparent) !important;
  }
  .catalog-cover-right {
    position: relative;
    overflow: hidden;
  }
  .catalog-cover-right img.cover-hero {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: right center;
  }
  .catalog-brand-badge {
    position: absolute;
    top: 10mm;
    right: 12mm;
    text-align: right;
    z-index: 2;
  }
  .catalog-brand-top {
    font-size: 14pt !important;
    font-weight: 800;
    letter-spacing: 0.12em;
    color: #fff !important;
  }
  .catalog-brand-bottom {
    font-size: 9pt !important;
    font-weight: 600;
    letter-spacing: 0.28em;
    color: #c4a574 !important;
  }
  .catalog-table-page {
    background: #fff !important;
    padding: 8mm 8mm 10mm;
    display: flex;
    flex-direction: column;
  }
  .catalog-table-page.variant-green { background: #00332b !important; }
  .catalog-table-head {
    display: flex;
    align-items: center;
    gap: 4mm;
    margin-bottom: 4mm;
  }
  .catalog-logo-mark {
    width: 12mm;
    height: 9mm;
    flex-shrink: 0;
    object-fit: contain;
    display: block;
  }
  .catalog-head-brand {
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: #fff !important;
  }
  .catalog-banner {
    margin: 2mm auto 2mm;
    background: linear-gradient(90deg, #b8924e, #e8d5b5, #b8924e) !important;
    color: #111 !important;
    font-size: 16pt !important;
    font-weight: 800;
    letter-spacing: 0.18em;
    text-align: center;
    padding: 2.5mm 8mm;
    width: fit-content;
    min-width: 70%;
  }
  .catalog-tag {
    margin: 0 auto 4mm;
    background: #fff !important;
    color: #111 !important;
    border: 1.5px solid #00332b;
    font-size: 10pt !important;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-align: center;
    padding: 1.5mm 8mm;
    width: fit-content;
  }
  .catalog-table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    flex: 1;
    background: #fff !important;
  }
  .catalog-table th,
  .catalog-table td {
    border: 1.2px solid #e2b84c;
    vertical-align: middle;
    padding: 2mm 2.5mm;
  }
  .variant-green .catalog-table th {
    background: #00332b !important;
    color: #f5e6c8 !important;
  }
  .variant-yellow .catalog-table th {
    background: #f0c419 !important;
    color: #111 !important;
  }
  .variant-blue .catalog-table th {
    background: #9ec9e8 !important;
    color: #111 !important;
  }
  .catalog-table th {
    font-size: 8pt;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    text-align: center;
  }
  .catalog-table td {
    font-size: 7.5pt;
    color: #111;
    background: #fffaf0 !important;
  }
  .variant-blue .catalog-table td { background: #fff !important; }
  .col-sr { width: 10mm; text-align: center; font-weight: 800; }
  .col-rate { width: 26mm; text-align: center; font-weight: 700; }
  .col-model {
    width: 28mm;
    min-width: 26mm;
    text-align: center;
    font-weight: 800;
    white-space: pre-wrap;
    overflow-wrap: break-word;
    word-break: normal;
    line-height: 1.25;
  }
  .col-area { width: 22mm; text-align: center; font-weight: 700; }
  .col-pics { width: 34%; }
  .catalog-desc-cell {
    padding: 1.5mm !important;
    vertical-align: top;
    overflow: visible !important;
  }
  .catalog-desc-list {
    display: flex;
    flex-direction: column;
    gap: 4mm;
    background: #f7f3ec !important;
    color: #1a1410 !important;
    border: 0.3mm solid #eadfcf;
    padding: 2.5mm;
    overflow: visible !important;
    max-height: none !important;
  }
  .catalog-desc-item {
    display: flex;
    flex-direction: column;
    gap: 1.5mm;
    overflow: visible !important;
    page-break-inside: avoid;
    border-bottom: 0.3mm solid #eadfcf;
    padding-bottom: 2.5mm;
  }
  .catalog-desc-item:last-child {
    border-bottom: 0;
    padding-bottom: 0;
  }
  .catalog-desc-text,
  .catalog-desc-text div,
  .catalog-desc-textarea {
    color: #1a1410 !important;
    font-size: 7pt;
    line-height: 1.35;
    white-space: pre-wrap;
    overflow: visible !important;
    height: auto !important;
  }
  .catalog-desc-name {
    color: #1a1410 !important;
    font-size: 8pt;
    font-weight: 700;
  }
  .catalog-desc-media-row {
    display: flex;
    align-items: center;
    gap: 3mm;
  }
  .catalog-desc-thumb {
    width: 16mm;
    height: 16mm;
    object-fit: cover;
    border: 0.3mm solid #d9c7a8;
    background: #fff !important;
    flex-shrink: 0;
  }
  .catalog-desc-thumb-empty { display: none; }
  .catalog-desc-add-image { display: none !important; }
  .catalog-desc-warranty,
  .catalog-desc-warranty span,
  .catalog-desc-warranty div {
    color: #1a1410 !important;
    font-size: 11pt;
    font-weight: 800;
    line-height: 1.2;
  }
  .catalog-desc-meta {
    display: flex !important;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 1mm 6mm;
  }
  .catalog-desc-area,
  .catalog-desc-area span,
  .catalog-desc-area div,
  .catalog-desc-qty,
  .catalog-desc-qty span,
  .catalog-desc-qty div,
  .catalog-desc-price,
  .catalog-desc-price span,
  .catalog-desc-price div {
    color: #1a1410 !important;
    font-size: 8pt;
    font-weight: 600;
  }
  .catalog-area-field {
    display: inline-flex !important;
    align-items: baseline;
    gap: 1.5mm;
    min-width: 0;
  }
  .catalog-area-field div { width: auto !important; }
  .catalog-area-field input,
  .catalog-area-field select {
    width: auto !important;
    border: none !important;
    background: transparent !important;
    appearance: none !important;
  }
  .catalog-hero-pic {
    width: 100%;
    max-height: 78mm;
    min-height: 52mm;
    object-fit: cover;
    border: 0.3mm solid #e2b84c;
    display: block;
  }
  .pic-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 1.5mm;
    align-items: center;
    justify-content: flex-start;
  }
  .pic-grid img {
    height: auto;
    width: 100%;
    max-width: 70mm;
    max-height: 78mm;
    min-height: 52mm;
    object-fit: cover;
    border: 0.6px solid #e2b84c;
  }
  .pic-label {
    display: block;
    font-size: 5.5pt;
    text-align: center;
    margin-top: 0.5mm;
  }
  .catalog-closing {
    background: #f0f2f5 !important;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 16mm 24mm;
    color: #333;
  }
  .closing-headline {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 22pt !important;
    font-weight: 500;
    color: #2f343a !important;
    margin: 0 0 6mm;
  }
  .closing-body {
    max-width: 170mm;
    font-size: 9.5pt;
    line-height: 1.55;
    color: #6b7280 !important;
    margin: 0 0 10mm;
  }
  .closing-visit {
    width: 100%;
    background: #e5e7eb !important;
    padding: 5mm 8mm;
    margin-bottom: 8mm;
  }
  .closing-visit-title {
    font-size: 12pt !important;
    font-weight: 800;
    letter-spacing: 0.14em;
    margin: 0 0 1mm;
  }
  .closing-visit-body {
    font-size: 8.5pt;
    color: #4b5563 !important;
    margin: 0;
  }
  .closing-web-label {
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 0.12em;
    margin: 0 0 1mm;
  }
  .closing-web-url {
    font-size: 9pt;
    color: #374151 !important;
    margin: 0 0 6mm;
  }
  .closing-follow {
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 0.16em;
    color: #9a7748 !important;
    margin: 0 0 1mm;
  }
  .closing-handle {
    font-size: 9pt;
    margin: 0 0 8mm;
  }
  .closing-experience {
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 0.14em;
    margin: 0 0 6mm;
  }
  .closing-tagline {
    font-size: 8pt;
    font-weight: 600;
    letter-spacing: 0.35em;
    color: #4b5563 !important;
  }
  .catalog-signature-hero,
  .catalog-signature-specs {
    background: #e9eff1 !important;
    color: #213141;
    padding: 6mm 8mm 5mm;
    display: flex;
    flex-direction: column;
  }
  .signature-hero-inner,
  .signature-specs-inner {
    height: 100%;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .signature-hero-top,
  .signature-specs-header {
    display: grid;
    grid-template-columns: 34mm 1fr 34mm;
    align-items: center;
    margin-bottom: 2.5mm;
  }
  .signature-logo-row {
    display: flex;
    align-items: center;
    gap: 2mm;
  }
  .signature-logo { height: 12mm; width: auto; max-width: 42mm; object-fit: contain; }
  .signature-logo-fallback {
    display: flex;
    flex-direction: column;
    font-size: 7pt;
    font-weight: 800;
    letter-spacing: 0.1em;
    line-height: 1.15;
    color: #213141 !important;
  }
  .signature-logo-fallback span {
    font-size: 6pt;
    letter-spacing: 0.16em;
    color: #c4a574 !important;
  }
  .signature-series-title {
    text-align: center;
    font-family: "Times New Roman", Georgia, serif;
    font-size: 22pt !important;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: #213141 !important;
  }
  .signature-ornament {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2mm;
    margin-top: 1.5mm;
  }
  .signature-ornament-line {
    width: 18mm;
    height: 1.2px;
    background: #213141 !important;
  }
  .signature-ornament-diamond {
    width: 2.2mm;
    height: 2.2mm;
    border: 1.2px solid #213141;
    border-radius: 50%;
    background: #e9eff1 !important;
    box-shadow: 0 0 0 1.2mm #e9eff1, 0 0 0 1.5mm #213141;
  }
  .signature-kitchen-name {
    font-size: 10pt !important;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    margin: 0.5mm 0 1.5mm;
    color: #213141 !important;
  }
  .signature-description {
    font-size: 7.5pt;
    line-height: 1.45;
    margin-bottom: 3mm;
    max-width: 92%;
    white-space: pre-wrap;
    color: #222 !important;
  }
  .signature-description strong {
    font-weight: 700 !important;
    color: #111 !important;
  }
  .signature-hero-media {
    width: 100%;
    flex: 1 1 auto;
    min-height: 118mm;
    overflow: hidden;
    background: transparent !important;
    line-height: 0;
  }
  .signature-hero-media img {
    display: block;
    width: 100%;
    height: 100%;
    min-height: 118mm;
    object-fit: cover;
    object-position: center;
  }
  .signature-empty-hero {
    display: flex !important;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 118mm;
    width: 100%;
    background: #eef2f4 !important;
  }
  .signature-specs-mid {
    display: grid;
    grid-template-columns: 1fr 44mm;
    gap: 3mm;
    flex: 0 1 auto;
    min-height: 0;
    align-items: stretch;
  }
  .signature-elevations {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: auto auto;
    gap: 2.5mm;
    min-height: 0;
  }
  .signature-elevation-card {
    border: 1px solid #c8c8c8;
    padding: 0;
    background: #fff !important;
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
  }
  .signature-elevation-title {
    font-size: 6.5pt !important;
    font-weight: 800;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    margin-bottom: 1mm;
    text-align: center;
    color: #213141 !important;
  }
  .signature-elevation-media {
    flex: 1;
    min-height: 28mm;
    overflow: hidden;
    background: #fff !important;
  }
  .signature-elevation-media img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
  }
  .signature-elevation-note {
    font-size: 5.5pt;
    color: #6b645b !important;
    margin-top: 0.8mm;
  }
  .signature-hardware {
    border: 1px solid #c5ccd3;
    background: #fff !important;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .signature-hardware-title {
    background: #213141 !important;
    color: #c5a059 !important;
    font-size: 6.5pt !important;
    font-weight: 800;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    padding: 2mm 1.5mm;
    text-align: center;
  }
  .signature-hardware-list {
    list-style: none;
    margin: 0;
    padding: 2mm;
    display: flex;
    flex-direction: column;
    gap: 1.8mm;
    flex: 1;
  }
  .signature-hardware-item {
    display: flex;
    gap: 0;
    align-items: center;
  }
  .signature-hardware-thumb {
    width: 8mm;
    height: 8mm;
    border: 1px solid #c8c8c8;
    overflow: hidden;
    flex-shrink: 0;
    background: #f4f4f4 !important;
  }
  .signature-hardware-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .signature-hardware-rule {
    width: 0.4mm;
    height: 7mm;
    margin: 0 1.5mm;
    background: #c5a059 !important;
    flex-shrink: 0;
  }
  .signature-hardware-label {
    font-size: 6.5pt;
    font-weight: 700;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    color: #213141 !important;
  }
  .signature-price-wrap { margin-top: 8mm; flex: 0 0 auto; }
  .signature-price-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 7.5pt;
  }
  .signature-price-table th {
    background: #24190f !important;
    color: #fff !important;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    padding: 1.8mm 2mm;
    text-align: center;
    border-top: 1.2px solid #a68966;
    border-bottom: 1.2px solid #a68966;
  }
  .signature-price-table td {
    border: 1px solid #c8c8c8;
    padding: 1.2mm 1.8mm;
    text-align: center;
    background: #fff !important;
    color: #213141 !important;
  }
  .signature-price-table tr.is-alt td {
    background: #f3f3f3 !important;
  }
  .signature-footer-logo {
    display: flex;
    justify-content: flex-end;
    margin-top: 2mm;
  }
  .signature-footer-logo img {
    height: 7mm;
    width: auto;
    object-fit: contain;
  }
`;

function replaceFields(clone: HTMLElement) {
  clone.querySelectorAll("input, textarea").forEach((node) => {
    const el = node as HTMLInputElement | HTMLTextAreaElement;
    const span = document.createElement("div");
    span.className = el.getAttribute("data-print-class") || "";
    span.textContent = el.value.trim();
    span.style.whiteSpace = "pre-wrap";
    el.replaceWith(span);
  });
  clone.querySelectorAll("select").forEach((node) => {
    const el = node as HTMLSelectElement;
    const span = document.createElement("div");
    span.className = el.getAttribute("data-print-class") || "";
    span.textContent =
      el.options[el.selectedIndex]?.text?.trim() || el.value.trim();
    span.style.whiteSpace = "pre-wrap";
    el.replaceWith(span);
  });
}

function prepareCatalogClone() {
  const sheet = document.querySelector(".catalog-print-sheet");
  if (!sheet) return null;
  const clone = sheet.cloneNode(true) as HTMLElement;
  clone.querySelectorAll(".no-print").forEach((el) => el.remove());
  clone.querySelectorAll(".empty-slot").forEach((el) => el.remove());
  replaceFields(clone);
  return clone;
}

function openCatalogPrintFrame(title: string, bodyHtml: string) {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    return null;
  }
  doc.open();
  doc.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title.replace(/[<>&"]/g, "")}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>${PRINT_STYLES}</style>
</head>
<body>${bodyHtml}</body>
</html>`);
  doc.close();
  return { iframe, doc, win };
}

async function waitForFrameImages(doc: Document) {
  await Promise.all(
    Array.from(doc.images).map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          img.onload = () => resolve();
          img.onerror = () => resolve();
        })
    )
  );
}

export async function printCatalogPdf(title = "KITCHEN COLLECTION material sheet") {
  const clone = prepareCatalogClone();
  if (!clone) {
    window.print();
    return;
  }

  const frame = openCatalogPrintFrame(title, clone.outerHTML);
  if (!frame) {
    window.print();
    return;
  }
  const { iframe, doc, win } = frame;

  const cleanup = () => iframe.remove();
  const runPrint = () => {
    win.addEventListener("afterprint", cleanup, { once: true });
    win.focus();
    win.print();
    setTimeout(cleanup, 60_000);
  };

  await waitForFrameImages(doc);
  setTimeout(runPrint, 250);
}

/** Build a real PDF blob (landscape A4) for save / download. */
export async function buildCatalogPdf(
  filename = "Santoshi-Catalog.pdf"
): Promise<{ blob: Blob; url: string; filename: string; pageCount: number }> {
  const clone = prepareCatalogClone();
  if (!clone) {
    throw new Error("Catalog preview not ready");
  }

  const title = filename.replace(/\.pdf$/i, "") || "Catalog";
  const frame = openCatalogPrintFrame(title, clone.outerHTML);
  if (!frame) {
    throw new Error("Could not prepare catalog PDF");
  }
  const { iframe, doc } = frame;

  try {
    await new Promise<void>((resolve) => {
      if (doc.readyState === "complete") {
        window.setTimeout(() => resolve(), 200);
      } else {
        iframe.addEventListener("load", () => window.setTimeout(() => resolve(), 200), {
          once: true,
        });
      }
    });
    await waitForFrameImages(doc);

    const html2canvas = (await import("html2canvas")).default;
    const { jsPDF } = await import("jspdf");

    const pages = Array.from(
      doc.querySelectorAll(".catalog-page")
    ) as HTMLElement[];
    const targets = pages.length
      ? pages
      : [
          (doc.querySelector(".catalog-print-sheet") as HTMLElement | null) ||
            doc.body,
        ];

    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
      compress: true,
    });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    let pageIndex = 0;
    for (const target of targets) {
      const canvas = await html2canvas(target, {
        scale: 1.4,
        useCORS: true,
        allowTaint: false,
        backgroundColor: "#ffffff",
        logging: false,
        width: target.scrollWidth || target.offsetWidth,
        height: target.scrollHeight || target.offsetHeight,
        windowWidth: target.scrollWidth || 1123,
        windowHeight: target.scrollHeight || 794,
        scrollX: 0,
        scrollY: 0,
      });
      if (!canvas.width || !canvas.height) continue;

      const imgData = canvas.toDataURL("image/jpeg", 0.92);
      if (pageIndex > 0) pdf.addPage();
      pdf.addImage(imgData, "JPEG", 0, 0, pageWidth, pageHeight);
      pageIndex += 1;
      if (pageIndex > 60) break;
    }

    if (pageIndex === 0) {
      throw new Error("Could not render catalog for PDF");
    }

    const safeName =
      filename.replace(/[<>:"/\\|?*]+/g, "-").trim() || "Santoshi-Catalog.pdf";
    const finalName = safeName.endsWith(".pdf") ? safeName : `${safeName}.pdf`;
    const blob = pdf.output("blob");
    const url = URL.createObjectURL(blob);
    return { blob, url, filename: finalName, pageCount: pageIndex };
  } finally {
    iframe.remove();
  }
}
