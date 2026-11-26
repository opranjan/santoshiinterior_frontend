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
    display: block !important;
  }
  /* Bank + terms + thank-you footer stay together on the last page */
  .quotation-closing-block {
    display: block !important;
    width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    break-inside: avoid !important;
    page-break-inside: avoid !important;
    break-before: auto;
    page-break-before: auto;
  }
  .quotation-closing-block > * {
    break-inside: avoid !important;
    page-break-inside: avoid !important;
    margin-bottom: 10px !important;
  }
  .quotation-closing-block > *:last-child {
    margin-bottom: 0 !important;
  }
  .quotation-closing-block .quotation-bank-details,
  .quotation-closing-block .quotation-terms {
    margin: 0 0 10px 0 !important;
  }
  /* End-of-document thank-you footer */
  .quotation-doc-footer {
    margin-top: auto !important;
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
  .quotation-doc-footer .quotation-system-generated,
  .quotation-doc-footer p:nth-child(4) {
    margin-top: 8px !important;
    font-size: 9px !important;
    font-style: italic !important;
    letter-spacing: 0.04em !important;
    text-transform: none !important;
    color: #a3a3a3 !important;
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
  .quotation-collection-block {
    display: block !important;
    margin: 0 0 8px 0 !important;
    padding: 0 !important;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .quotation-collection-banner {
    position: relative !important;
    display: block !important;
    width: 100% !important;
    height: 20mm !important;
    min-height: 20mm !important;
    max-height: 20mm !important;
    overflow: hidden !important;
    border: 1px solid #171717 !important;
    background: #000 !important;
    padding: 3.5mm 5mm !important;
    box-sizing: border-box !important;
    margin: 0 0 2mm 0 !important;
    break-inside: avoid;
    page-break-inside: avoid;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .quotation-collection-banner-hero,
  .quotation-collection-banner-fallback,
  .quotation-collection-banner-shade {
    display: none !important;
  }
  .quotation-collection-banner-copy {
    position: relative !important;
    display: block !important;
    width: auto !important;
    max-width: 80% !important;
    height: auto !important;
    padding: 0 !important;
    margin: 0 !important;
  }
  .quotation-collection-banner-title {
    display: block !important;
    margin: 0 0 1mm 0 !important;
    padding: 0 !important;
    color: #fff !important;
    font-size: 15pt !important;
    font-weight: 800 !important;
    letter-spacing: 0.08em !important;
    line-height: 1.05 !important;
    text-transform: uppercase !important;
  }
  .quotation-collection-banner-subtitle {
    display: block !important;
    margin: 0 !important;
    padding: 0 !important;
    color: #c4a574 !important;
    font-size: 7pt !important;
    font-weight: 600 !important;
    letter-spacing: 0.18em !important;
    line-height: 1.2 !important;
    text-transform: uppercase !important;
  }
  .quotation-collection-table {
    margin: 0 !important;
    border-collapse: collapse !important;
    width: 100% !important;
  }
  .quotation-collection-table thead th {
    padding: 2mm 2mm !important;
    vertical-align: middle !important;
  }
  .quotation-collection-table tbody td {
    padding: 2mm !important;
    vertical-align: middle !important;
  }
  .quotation-items-table td {
    vertical-align: middle !important;
  }
  .quotation-desc-cell {
    padding: 2mm !important;
    vertical-align: top !important;
  }
  .quotation-catalog-desc {
    display: block !important;
    margin: 0 !important;
    padding: 0 !important;
  }
  .quotation-catalog-head {
    display: block !important;
    margin: 0 0 1.5mm 0 !important;
    padding: 0 !important;
  }
  .quotation-catalog-name {
    display: block !important;
    font-size: 9.5pt !important;
    font-weight: 700 !important;
    color: #171717 !important;
    line-height: 1.2 !important;
    margin: 0 0 0.6mm 0 !important;
    padding: 0 !important;
  }
  .quotation-catalog-model {
    display: block !important;
    font-size: 7.5pt !important;
    font-weight: 600 !important;
    letter-spacing: 0.08em !important;
    text-transform: uppercase !important;
    color: #737373 !important;
    margin: 0 !important;
    padding: 0 !important;
  }
  .quotation-nested-list {
    display: block !important;
    border: 1px solid #e5e5e5 !important;
    background: #f7f3ec !important;
    padding: 0 !important;
    margin: 0 !important;
    overflow: hidden !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .quotation-nested-row {
    display: block !important;
    overflow: hidden !important;
    margin: 0 !important;
    padding: 2.2mm 2.5mm !important;
    border-bottom: 1px solid #e7ddd0 !important;
    box-sizing: border-box !important;
  }
  .quotation-nested-row:last-child {
    border-bottom: 0 !important;
  }
  .quotation-nested-index {
    float: left !important;
    width: 5.5mm !important;
    font-size: 8pt !important;
    font-weight: 700 !important;
    color: #737373 !important;
    line-height: 1.35 !important;
    margin: 0 !important;
    padding: 0 !important;
  }
  .quotation-nested-thumb-wrap {
    float: right !important;
    width: 12mm !important;
    margin: 0 0 0 2mm !important;
    padding: 0 !important;
  }
  .quotation-nested-body {
    display: block !important;
    overflow: hidden !important;
    margin: 0 !important;
    padding: 0 !important;
  }
  .quotation-nested-name {
    display: block !important;
    font-size: 9pt !important;
    font-weight: 700 !important;
    color: #171717 !important;
    line-height: 1.3 !important;
    margin: 0 0 0.8mm 0 !important;
    padding: 0 !important;
  }
  .quotation-nested-text {
    display: block !important;
    font-size: 8pt !important;
    color: #525252 !important;
    line-height: 1.35 !important;
    margin: 0 0 0.8mm 0 !important;
    padding: 0 !important;
  }
  .quotation-nested-meta {
    display: block !important;
    margin: 0 !important;
    padding: 0 !important;
    line-height: 1.3 !important;
  }
  .quotation-nested-meta-bit {
    display: inline-block !important;
    margin: 0 3.5mm 0 0 !important;
    padding: 0 !important;
    font-size: 7.5pt !important;
    color: #737373 !important;
  }
  .quotation-nested-thumb {
    display: block !important;
    width: 12mm !important;
    height: 12mm !important;
    max-width: 12mm !important;
    max-height: 12mm !important;
    object-fit: cover !important;
    border: 1px solid #d4d4d4 !important;
    margin: 0 !important;
  }
  .quotation-image-cell {
    width: 26mm !important;
    text-align: center !important;
    vertical-align: middle !important;
    padding: 2mm !important;
  }
  .quotation-image-wrap {
    display: block !important;
    width: 22mm !important;
    height: 22mm !important;
    margin: 0 auto !important;
    overflow: hidden !important;
    border: 1px solid #d4d4d4 !important;
    background: #fafafa !important;
  }
  .quotation-item-image {
    display: block !important;
    width: 22mm !important;
    height: 22mm !important;
    max-width: 22mm !important;
    max-height: 22mm !important;
    object-fit: cover !important;
    margin: 0 !important;
  }
  .quotation-items-table td img.quotation-nested-thumb {
    width: 12mm !important;
    height: 12mm !important;
    max-width: 12mm !important;
    max-height: 12mm !important;
    object-fit: cover !important;
    margin: 0 !important;
  }
  .quotation-items-table td img.quotation-item-image {
    width: 22mm !important;
    height: 22mm !important;
    max-width: 22mm !important;
    max-height: 22mm !important;
    object-fit: cover !important;
    margin: 0 !important;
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
    padding: 8px 12px 12px 12px !important;
    font-size: 11px !important;
    line-height: 1.5 !important;
    color: #171717 !important;
    letter-spacing: 0.01em !important;
    word-spacing: normal !important;
  }
  .quotation-terms p,
  .quotation-richtext-body p {
    display: block !important;
    margin: 0 0 7px 0 !important;
    padding: 0 !important;
    letter-spacing: 0.01em !important;
    line-height: 1.5 !important;
    text-align: left !important;
  }
  .quotation-terms p strong,
  .quotation-richtext-body p strong {
    display: inline !important;
    font-weight: 700 !important;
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
    width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    list-style: none !important;
  }
  /* Block + absolute bullet — flex breaks contenteditable spans in PDF */
  .quotation-terms-list > li,
  .quotation-terms li,
  .quotation-richtext-body li {
    display: block !important;
    position: relative !important;
    width: 100% !important;
    margin: 0 0 7px 0 !important;
    padding: 0 0 0 14px !important;
    list-style: none !important;
    line-height: 1.5 !important;
    letter-spacing: 0.01em !important;
    text-align: left !important;
    float: none !important;
  }
  .quotation-terms-list .terms-bullet,
  .quotation-terms .terms-bullet {
    position: absolute !important;
    left: 0 !important;
    top: 0 !important;
    display: inline !important;
    width: 12px !important;
    margin: 0 !important;
    padding: 0 !important;
    float: none !important;
    flex: none !important;
    text-align: left !important;
    font-size: 12px !important;
    line-height: 1.5 !important;
    color: #171717 !important;
  }
  .quotation-terms-list .terms-text,
  .quotation-terms .terms-text {
    display: inline !important;
    width: auto !important;
    max-width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    float: none !important;
    flex: none !important;
    white-space: normal !important;
    word-break: normal !important;
    overflow-wrap: anywhere !important;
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
  .text-left { text-align: left; }
  .text-right { text-align: right; }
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
  .quotation-heading-inner {
    display: inline-flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    width: auto !important;
    max-width: 100% !important;
  }
  .quotation-heading {
    display: block !important;
    width: auto !important;
    min-width: 0 !important;
    margin: 0 auto !important;
    padding: 0 !important;
    border: 0 !important;
    background: transparent !important;
    text-align: center !important;
    font-size: 20px !important;
    font-weight: 600 !important;
    letter-spacing: 0.08em !important;
    color: #171717 !important;
    white-space: nowrap !important;
    field-sizing: content;
  }
  .quotation-heading-rule {
    display: block !important;
    align-self: stretch !important;
    width: 100% !important;
    height: 1px !important;
    margin: 8px 0 0 0 !important;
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
  .quotation-items-table thead th {
    border-color: #171717 !important;
    color: #fff !important;
    font-size: 10px !important;
    text-transform: uppercase !important;
    letter-spacing: 0.04em !important;
    padding: 5px 6px !important;
    vertical-align: middle !important;
  }
  .quotation-items-table tbody td {
    border-color: #d4d4d4 !important;
    padding: 5px 6px !important;
    font-size: 11px !important;
    vertical-align: middle !important;
  }
  .quotation-items-table tbody td.quotation-desc-cell {
    vertical-align: top !important;
  }
  /* Summary: match on-screen spacing (equal padding; don't rely on vertical-align in html2canvas) */
  .quotation-summary-table {
    margin-bottom: 12px !important;
  }
  .quotation-summary-table .quotation-section-title {
    margin: 0 0 8px 0 !important;
  }
  .quotation-summary-table table {
    width: 100% !important;
    border-collapse: collapse !important;
    table-layout: fixed !important;
  }
  .quotation-summary-table thead th,
  .quotation-summary-table tbody td {
    border-color: #d4d4d4 !important;
    padding: 10px 12px !important;
    font-size: 11px !important;
    line-height: 1.35 !important;
    height: auto !important;
    min-height: 0 !important;
    max-height: none !important;
    vertical-align: middle !important;
    box-sizing: border-box !important;
  }
  .quotation-summary-table thead th {
    border-color: #171717 !important;
    color: #fff !important;
    font-size: 10px !important;
    font-weight: 600 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.04em !important;
    padding: 10px 12px !important;
  }
  .quotation-summary-table th:nth-child(1),
  .quotation-summary-table td:nth-child(1) {
    width: 8% !important;
    text-align: left !important;
  }
  .quotation-summary-table th:nth-child(2),
  .quotation-summary-table td:nth-child(2) {
    width: 28% !important;
    text-align: left !important;
  }
  .quotation-summary-table th:nth-child(3),
  .quotation-summary-table td:nth-child(3),
  .quotation-summary-table th:nth-child(4),
  .quotation-summary-table td:nth-child(4),
  .quotation-summary-table th:nth-child(5),
  .quotation-summary-table td:nth-child(5) {
    width: 14% !important;
    text-align: center !important;
  }
  .quotation-summary-table th:nth-child(6),
  .quotation-summary-table td:nth-child(6),
  .quotation-summary-table tbody tr td:last-child {
    width: 18% !important;
    text-align: right !important;
    padding-right: 14px !important;
  }
  .quotation-summary-table tbody tr:last-child td {
    padding: 11px 12px !important;
    font-weight: 600 !important;
    background: #f5f5f5 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .quotation-summary-table tbody tr:last-child td:first-child {
    text-align: right !important;
  }
  .quotation-summary-table tr.quotation-summary-breakdown td {
    padding: 8px 12px !important;
    font-size: 11px !important;
    line-height: 1.35 !important;
    background: #faf8f4 !important;
    vertical-align: middle !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .quotation-summary-table tr.quotation-summary-breakdown td:nth-child(1) {
    text-align: center !important;
    color: #737373 !important;
    font-size: 10px !important;
  }
  .quotation-summary-table tr.quotation-summary-breakdown td:nth-child(2) {
    text-align: left !important;
    padding-left: 22px !important;
    color: #404040 !important;
  }
  .quotation-summary-table tr.quotation-summary-breakdown td:nth-child(3),
  .quotation-summary-table tr.quotation-summary-breakdown td:nth-child(4),
  .quotation-summary-table tr.quotation-summary-breakdown td:nth-child(5) {
    text-align: center !important;
  }
  .quotation-summary-table tr.quotation-summary-breakdown td:last-child {
    text-align: right !important;
    padding-right: 14px !important;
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
  .quotation-payment-plan input,
  .quotation-payment-plan .quotation-payment-print-value {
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
    color: #171717 !important;
    box-shadow: none !important;
  }
  .quotation-payment-plan .quotation-payment-print-value {
    white-space: pre-wrap !important;
    word-break: break-word !important;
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
    vertical-align: middle;
  }
  .quotation-print-sheet .quotation-desc-cell {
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

/** Keep bank details + terms as one last-page unit (footer stamped at page bottom). */
function groupClosingSections(clone: HTMLElement) {
  if (clone.querySelector(".quotation-closing-block")) return;

  const bank = clone.querySelector(".quotation-bank-details");
  const terms = clone.querySelector(".quotation-terms");
  if (!bank && !terms) return;

  const blockWrap = (el: Element | null) => {
    if (!el) return null;
    const wrap =
      el.closest(".mb-4") ||
      el.closest("[class*='mb-4']") ||
      el.parentElement;
    return wrap instanceof HTMLElement ? wrap : null;
  };

  const pieces: HTMLElement[] = [];
  const bankWrap = blockWrap(bank);
  const termsWrap = blockWrap(terms);
  if (bankWrap) pieces.push(bankWrap);
  if (termsWrap && termsWrap !== bankWrap) pieces.push(termsWrap);
  if (!pieces.length) return;

  const closing = clone.ownerDocument!.createElement("div");
  closing.className = "quotation-closing-block";

  const host = pieces[0].parentElement || clone;
  host.insertBefore(closing, pieces[0]);
  for (const piece of pieces) closing.appendChild(piece);
}

/** React controlled inputs store value on the property, not the attribute — sync before clone. */
function syncFormControlValues(root: ParentNode) {
  root.querySelectorAll("input:not([type='file']), textarea, select").forEach((node) => {
    if (node instanceof HTMLInputElement) {
      node.setAttribute("value", node.value);
      if (node.type === "checkbox" || node.type === "radio") {
        if (node.checked) node.setAttribute("checked", "checked");
        else node.removeAttribute("checked");
      }
    } else if (node instanceof HTMLTextAreaElement) {
      node.textContent = node.value;
    } else if (node instanceof HTMLSelectElement) {
      Array.from(node.options).forEach((opt) => {
        if (opt.selected) opt.setAttribute("selected", "selected");
        else opt.removeAttribute("selected");
      });
    }
  });
}

/** html2canvas often skips input text — replace payment-plan fields with plain spans. */
function flattenPaymentPlanInputs(root: ParentNode) {
  root.querySelectorAll(".quotation-payment-plan input").forEach((node) => {
    const input = node as HTMLInputElement;
    const span = (root instanceof Document ? root : root.ownerDocument!).createElement(
      "span"
    );
    span.className = "quotation-payment-print-value";
    const raw = (input.getAttribute("value") ?? input.value ?? "").trim();
    if (input.type === "number" && raw !== "") {
      const n = Number(raw);
      const step = input.getAttribute("step") || input.step || "";
      // Payable uses step=1; percent uses step=0.01
      const isPayable = step === "1" && !Number.isNaN(n);
      span.textContent = isPayable
        ? `₹ ${Math.round(n).toLocaleString("en-IN")}`
        : raw;
    } else {
      span.textContent = raw;
    }
    input.replaceWith(span);
  });
}

/** Turn heading input into text so the underline can match the full word width in PDF. */
function flattenHeadingInputs(root: ParentNode) {
  const doc = root instanceof Document ? root : root.ownerDocument!;
  root.querySelectorAll(".quotation-heading").forEach((node) => {
    if (!(node instanceof HTMLInputElement)) return;
    const span = doc.createElement("div");
    span.className = node.className;
    span.textContent = (node.getAttribute("value") ?? node.value ?? "").trim() || "Estimate";
    node.replaceWith(span);
  });
}

/**
 * Rebuild terms markup for PDF: contenteditable often splits text into many spans,
 * and flex layout then sprays those fragments across the page.
 */
function normalizeTermsForPrint(root: ParentNode) {
  const doc = root instanceof Document ? root : root.ownerDocument!;
  const termsRoots = root.querySelectorAll(".quotation-terms, .quotation-terms-list");
  if (!termsRoots.length) return;

  root.querySelectorAll(".quotation-terms li, .quotation-terms-list > li").forEach((node) => {
    const li = node as HTMLElement;
    const bulletEl = li.querySelector(".terms-bullet");
    const textEl = li.querySelector(".terms-text");
    const mark = (bulletEl?.textContent || "•").replace(/\s+/g, " ").trim() || "•";
    let body = "";
    if (textEl) {
      body = (textEl.textContent || "").replace(/\s+/g, " ").trim();
    } else {
      const clone = li.cloneNode(true) as HTMLElement;
      clone.querySelectorAll(".terms-bullet").forEach((b) => b.remove());
      body = (clone.textContent || "")
        .replace(/^[\s•·▪◦●]+/, "")
        .replace(/\s+/g, " ")
        .trim();
    }
    li.innerHTML = "";
    li.style.display = "block";
    li.style.position = "relative";
    li.style.paddingLeft = "14px";
    li.style.margin = "0 0 7px 0";
    const b = doc.createElement("span");
    b.className = "terms-bullet";
    b.textContent = mark;
    const t = doc.createElement("span");
    t.className = "terms-text";
    t.textContent = body;
    li.appendChild(b);
    li.appendChild(t);
  });

  root.querySelectorAll(".quotation-terms p, .quotation-terms .quotation-richtext-body p").forEach((node) => {
    const p = node as HTMLElement;
    const strong = p.querySelector("strong");
    const full = (p.textContent || "").replace(/\s+/g, " ").trim();
    if (!full) {
      p.remove();
      return;
    }
    p.innerHTML = "";
    p.style.display = "block";
    p.style.margin = "0 0 7px 0";
    if (strong) {
      const label = (strong.textContent || "").replace(/\s+/g, " ").trim();
      const rest = full.startsWith(label)
        ? full.slice(label.length).trim()
        : full.replace(label, "").trim();
      const s = doc.createElement("strong");
      s.textContent = label;
      p.appendChild(s);
      if (rest) p.appendChild(doc.createTextNode(` ${rest}`));
    } else {
      p.textContent = full;
    }
  });

  // Drop a redundant in-body "Terms and conditions" title under the section heading
  root.querySelectorAll(".quotation-terms .quotation-richtext-body > p:first-child").forEach((node) => {
    const text = (node.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
    if (
      text === "terms and conditions" ||
      text === "terms & conditions" ||
      text === "terms and condition"
    ) {
      node.remove();
    }
  });
}

async function preparePrintClone() {
  const sheet = document.querySelector(".quotation-print-sheet");
  if (!sheet) return null;
  // Capture live React input values before cloneNode (attributes alone are stale)
  syncFormControlValues(sheet);
  const clone = sheet.cloneNode(true) as HTMLElement;
  stripEditorChrome(clone);
  flattenPaymentPlanInputs(clone);
  flattenHeadingInputs(clone);
  normalizeTermsForPrint(clone);
  // Footer is stamped at the bottom of the last PDF page — omit from canvas
  clone
    .querySelectorAll(".quotation-print-page-footer, .quotation-doc-footer")
    .forEach((el) => el.remove());
  groupClosingSections(clone);
  await inlineImages(clone);
  return clone;
}

/** Thank-you footer pinned to bottom of last page + page numbers on every page. */
function stampPdfFooters(pdf: import("jspdf").jsPDF) {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const total = pdf.getNumberOfPages();

  for (let i = 1; i <= total; i++) {
    pdf.setPage(i);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(120, 120, 120);
    pdf.text(`Page ${i} of ${total}`, pageWidth - 8, pageHeight - 4, {
      align: "right",
    });
  }

  // Pin document footer to the bottom of the last page
  pdf.setPage(total);
  const baseline = pageHeight - 4;

  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, pageHeight - 20, pageWidth, 16, "F");

  pdf.setDrawColor(23, 23, 23);
  pdf.setLineWidth(0.4);
  pdf.line(8, pageHeight - 18, pageWidth - 8, pageHeight - 18);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(23, 23, 23);
  pdf.text("Thank you for choosing Santoshi Interiors", pageWidth / 2, pageHeight - 14, {
    align: "center",
  });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(6.8);
  pdf.setTextColor(70, 70, 70);
  pdf.text(
    "Mes Junction, Vidhyanagar Colony, Sancoale, Goa 403726  ·  9766195560  ·  santoshisalessouthgoa@gmail.com",
    pageWidth / 2,
    pageHeight - 10,
    { align: "center", maxWidth: pageWidth - 16 }
  );

  pdf.setFontSize(6.2);
  pdf.setTextColor(110, 110, 110);
  pdf.text("DESIGN  ·  BUILD  ·  INSPIRE", pageWidth / 2, pageHeight - 6.5, {
    align: "center",
  });

  pdf.setFont("helvetica", "italic");
  pdf.setFontSize(6);
  pdf.setTextColor(150, 150, 150);
  pdf.text("This is a system generated quotation", pageWidth / 2, baseline, {
    align: "center",
  });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);
  pdf.setTextColor(120, 120, 120);
  pdf.text(`Page ${total} of ${total}`, pageWidth - 8, baseline, {
    align: "right",
  });
}

type ClosingSpan = { startY: number; endY: number };

/** Preferred cut Y positions (canvas px) — section starts, so pages don't split mid-block. */
function collectSectionBreakYs(root: HTMLElement, scale: number): number[] {
  const rootRect = root.getBoundingClientRect();
  const ys: number[] = [];
  const nodes = root.querySelectorAll(
    [
      ".quotation-brand-banner",
      ".quotation-details-card",
      ".quotation-heading-wrap",
      ".quotation-collection-banner",
      ".quotation-collection-block",
      ".quotation-items-table",
      ".quotation-summary-table",
      ".quotation-payment-plan",
      ".quotation-closing-block",
      ".quotation-bank-details",
      ".quotation-terms",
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

function measureClosingSpan(
  root: HTMLElement,
  scale: number
): ClosingSpan | null {
  const block = root.querySelector(".quotation-closing-block") as HTMLElement | null;
  if (!block) return null;
  const rootRect = root.getBoundingClientRect();
  const r = block.getBoundingClientRect();
  const startY = Math.round((r.top - rootRect.top) * scale);
  const endY = Math.round((r.bottom - rootRect.top) * scale);
  if (endY <= startY) return null;
  return { startY, endY };
}

function pickSliceEnd(
  startY: number,
  pagePx: number,
  canvasHeight: number,
  breakYs: number[],
  closing: ClosingSpan | null
): number {
  const ideal = startY + pagePx;
  if (ideal >= canvasHeight - 8) return canvasHeight;

  // Keep bank + terms + footer on one page: never cut inside the closing block
  if (closing) {
    const { startY: cStart, endY: cEnd } = closing;
    const closingH = cEnd - cStart;

    if (startY < cStart && ideal > cStart) {
      // Page would land inside or past the start of closing content
      if (ideal < cEnd || (ideal >= cEnd && cStart - startY > pagePx * 0.25)) {
        // Prefer starting a fresh page at bank/terms when they won't fit fully
        if (cStart - startY >= pagePx * 0.2) {
          return cStart;
        }
      }
      // Closing starts early on this page — take the whole closing unit if it fits
      if (closingH <= pagePx + 8 && cEnd - startY <= pagePx + 8) {
        return Math.min(Math.max(cEnd, ideal), canvasHeight);
      }
    }

    if (startY >= cStart && startY < cEnd) {
      // Already inside closing — finish the block in one go when possible
      if (cEnd - startY <= pagePx + 8) {
        return Math.min(cEnd, canvasHeight);
      }
    }
  }

  // Prefer the latest section boundary in the lower 40% of this page window
  const windowStart = startY + pagePx * 0.55;
  let best = ideal;
  for (const y of breakYs) {
    // Don't pick a cut inside the closing block
    if (closing && y > closing.startY && y < closing.endY) continue;
    if (y > windowStart && y <= ideal) best = y;
  }

  // If the preferred cut still lands inside closing, snap to closing start
  if (closing && best > closing.startY && best < closing.endY) {
    if (closing.startY > startY + pagePx * 0.2) best = closing.startY;
    else best = Math.min(closing.endY, canvasHeight);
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
    .quotation-closing-block {
      display: block !important;
      width: 100% !important;
      break-inside: avoid !important;
      page-break-inside: avoid !important;
      margin: 0 0 8px 0 !important;
    }
    .quotation-closing-block .quotation-bank-details,
    .quotation-closing-block .quotation-terms {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
    .quotation-terms li,
    .quotation-terms-list > li {
      display: block !important;
      position: relative !important;
      padding-left: 14px !important;
      margin: 0 0 7px 0 !important;
      float: none !important;
    }
    .quotation-terms .terms-bullet {
      position: absolute !important;
      left: 0 !important;
      top: 0 !important;
      display: inline !important;
      float: none !important;
    }
    .quotation-terms .terms-text {
      display: inline !important;
      float: none !important;
      white-space: normal !important;
    }
    .quotation-terms p {
      display: block !important;
      margin: 0 0 7px 0 !important;
    }
    .quotation-terms p strong {
      display: inline !important;
    }
    .quotation-print-sheet {
      width: 794px !important;
      max-width: 794px !important;
      padding: 12px !important;
      margin: 0 !important;
      box-shadow: none !important;
      min-height: 0 !important;
    }
    .quotation-section,
    .quotation-details-card,
    .quotation-brand-banner,
    .quotation-heading-wrap,
    .quotation-payment-plan {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
      margin-bottom: 12px !important;
    }
    .quotation-items-table {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
      margin-bottom: 10px !important;
    }
    .quotation-summary-table {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
      margin-bottom: 12px !important;
    }
    .quotation-summary-table table {
      width: 100% !important;
      border-collapse: collapse !important;
      table-layout: fixed !important;
    }
    .quotation-summary-table thead th,
    .quotation-summary-table tbody td {
      padding: 10px 12px !important;
      line-height: 1.35 !important;
      height: auto !important;
      min-height: 0 !important;
      vertical-align: middle !important;
      box-sizing: border-box !important;
    }
    .quotation-summary-table th:nth-child(3),
    .quotation-summary-table td:nth-child(3),
    .quotation-summary-table th:nth-child(4),
    .quotation-summary-table td:nth-child(4),
    .quotation-summary-table th:nth-child(5),
    .quotation-summary-table td:nth-child(5) {
      text-align: center !important;
    }
    .quotation-summary-table th:nth-child(6),
    .quotation-summary-table td:nth-child(6),
    .quotation-summary-table tbody tr td:last-child {
      text-align: right !important;
      padding-right: 14px !important;
    }
    .quotation-summary-table tbody tr:last-child td {
      padding: 11px 12px !important;
      font-weight: 600 !important;
    }
    .quotation-summary-table tbody tr:last-child td:first-child {
      text-align: right !important;
    }
    .quotation-summary-table tr.quotation-summary-breakdown td {
      padding: 8px 12px !important;
      font-size: 11px !important;
      line-height: 1.35 !important;
      background: #faf8f4 !important;
      vertical-align: middle !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .quotation-summary-table tr.quotation-summary-breakdown td:nth-child(2) {
      text-align: left !important;
      padding-left: 22px !important;
    }
    .quotation-collection-block {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
      margin-bottom: 8px !important;
    }
    .quotation-collection-banner {
      height: 64px !important;
      min-height: 64px !important;
      max-height: 64px !important;
      background: #000 !important;
      margin-bottom: 6px !important;
    }
    .quotation-collection-table tbody td {
      vertical-align: middle !important;
    }
    .quotation-desc-cell {
      vertical-align: top !important;
    }
    .quotation-nested-row {
      display: block !important;
      overflow: hidden !important;
      padding: 8px 10px !important;
    }
    .quotation-nested-index {
      float: left !important;
      width: 18px !important;
    }
    .quotation-nested-thumb-wrap {
      float: right !important;
    }
    .quotation-nested-body {
      display: block !important;
      overflow: hidden !important;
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

    // Force compact, even summary cell boxes before html2canvas (avoids tall top-aligned rows)
    doc.querySelectorAll(".quotation-summary-table th, .quotation-summary-table td").forEach((node) => {
      const el = node as HTMLElement;
      const isBreakdown = Boolean(el.closest("tr.quotation-summary-breakdown"));
      el.style.padding = isBreakdown ? "8px 12px" : "10px 12px";
      el.style.lineHeight = "1.35";
      el.style.height = "auto";
      el.style.minHeight = "0";
      el.style.verticalAlign = "middle";
      el.style.boxSizing = "border-box";
      if (isBreakdown) {
        el.style.background = "#faf8f4";
        el.style.fontSize = "11px";
      }
    });
    doc.querySelectorAll(".quotation-summary-table tbody tr").forEach((row) => {
      const cells = Array.from(row.children) as HTMLElement[];
      const isBreakdown = row.classList.contains("quotation-summary-breakdown");
      cells.forEach((cell, idx) => {
        const isLast = idx === cells.length - 1;
        const isFinalLabel = cells.length === 2 && idx === 0;
        if (isLast || cell.classList.contains("text-right")) {
          cell.style.textAlign = "right";
          cell.style.paddingRight = "14px";
        } else if (isFinalLabel) {
          cell.style.textAlign = "right";
        } else if (idx >= 2 && idx <= 4) {
          cell.style.textAlign = "center";
        } else if (idx === 0 && isBreakdown) {
          cell.style.textAlign = "center";
        } else {
          cell.style.textAlign = "left";
          if (idx === 1 && isBreakdown) cell.style.paddingLeft = "22px";
        }
      });
    });
    doc.querySelectorAll(".quotation-summary-table thead th").forEach((node, idx) => {
      const el = node as HTMLElement;
      if (idx >= 2 && idx <= 4) el.style.textAlign = "center";
      else if (idx === 5) {
        el.style.textAlign = "right";
        el.style.paddingRight = "14px";
      } else el.style.textAlign = "left";
    });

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
    const footerReserve = 20; // last page: room for pinned thank-you footer
    const usableWidth = pageWidth - margin * 2;
    const pageContentMm = pageHeight - margin * 2;
    const pagePx = Math.floor((pageContentMm / usableWidth) * canvas.width);

    const breakYs = collectSectionBreakYs(target, scale);
    const closing = measureClosingSpan(target, scale);
    let srcY = 0;
    let pageIndex = 0;

    while (srcY < canvas.height - 2) {
      const remaining = canvas.height - srcY;
      const isLikelyLast = remaining <= pagePx + 8;
      const maxSlice = isLikelyLast
        ? Math.floor(((pageContentMm - footerReserve) / usableWidth) * canvas.width)
        : pagePx;

      const endY = pickSliceEnd(
        srcY,
        Math.min(maxSlice, remaining),
        canvas.height,
        breakYs,
        closing
      );
      const sliceH = Math.max(1, endY - srcY);
      const { dataUrl, height } = canvasSliceToDataUrl(canvas, srcY, sliceH);
      const sliceMm = (height * usableWidth) / canvas.width;

      if (pageIndex > 0) pdf.addPage();
      pdf.addImage(dataUrl, "JPEG", margin, margin, usableWidth, sliceMm);

      srcY = endY;
      pageIndex += 1;
      if (pageIndex > 40) break; // safety
    }

    stampPdfFooters(pdf);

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
