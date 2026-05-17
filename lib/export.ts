/**
 * Client-side export helpers.
 *
 * - Markdown / HTML downloads are pure DOM operations.
 * - **Print** — hidden iframe + `window.print()` (native print / user picks “Save as PDF”).
 * - **Download PDF** — the *same* HTML/CSS is written into a hidden iframe (matching
 *   print), then html2pdf.js rasterizes that document and saves a `.pdf` file — one click,
 *   no print dialog. Visual fidelity is close to print; complex pages may need a moment
 *   for images/fonts.
 */

/**
 * Light-theme tokens aligned with `app/globals.css` `:root`, so print/PDF match the editor preview
 * (Tailwind class names in copied innerHTML do nothing inside the export iframe).
 */
const PRINT_STYLES = `
  :root {
    color-scheme: light;
    --background: 0 0% 100%;
    --foreground: 222.2 47.4% 11.2%;
    --card: 0 0% 100%;
    --muted: 210 40% 96.1%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --border: 214.3 31.8% 91.4%;
    --primary: 221.2 83.2% 53.3%;
    --radius: 0.625rem;
    --font-sans: "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    --font-mono: "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace;
  }
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body {
    margin: 0;
    padding: 1.5rem 1.35rem 2rem;
    background: hsl(var(--background));
    color: hsl(var(--foreground));
    font-family: var(--font-sans);
    font-size: 1rem;
    line-height: 1.75;
    font-feature-settings: "rlig" 1, "calt" 1;
    -webkit-font-smoothing: antialiased;
  }
  /* Same column feel as in-app preview + browser print */
  .markdown-preview {
    max-width: 65ch;
    margin: 0 auto;
    color: #334155;
    font-size: 1rem;
    line-height: 1.75;
  }
  .markdown-preview > :first-child { margin-top: 0; }
  .markdown-preview > :last-child { margin-bottom: 0; }
  .markdown-preview h1, .markdown-preview h2, .markdown-preview h3,
  .markdown-preview h4, .markdown-preview h5, .markdown-preview h6 {
    font-weight: 600;
    letter-spacing: -0.025em;
    line-height: 1.25;
    color: hsl(var(--foreground));
  }
  .markdown-preview h1 { font-size: 2.25em; margin: 0 0 0.8888889em; }
  .markdown-preview h2 { font-size: 1.5em; margin-top: 2em; margin-bottom: 1em; }
  .markdown-preview h3 { font-size: 1.25em; margin-top: 1.6em; margin-bottom: 0.6em; }
  .markdown-preview h4 { font-size: 1.125em; margin-top: 1.5em; margin-bottom: 0.5em; }
  .markdown-preview p { margin-top: 1.25em; margin-bottom: 1.25em; }
  .markdown-preview a {
    color: hsl(var(--primary));
    font-weight: 500;
    text-decoration: underline;
    text-underline-offset: 2px;
    word-break: break-word;
  }
  .markdown-preview strong { color: hsl(var(--foreground)); font-weight: 600; }
  .markdown-preview ul, .markdown-preview ol { margin-top: 1.25em; margin-bottom: 1.25em; padding-left: 1.625em; }
  .markdown-preview li { margin-top: 0.5em; margin-bottom: 0.5em; }
  .markdown-preview hr {
    margin: 3em 0;
    border: 0;
    border-top: 1px solid hsl(var(--border));
  }
  .markdown-preview code {
    font-family: var(--font-mono);
    font-size: 0.9em;
    font-weight: 500;
    padding: 0.125rem 0.375rem;
    border-radius: calc(var(--radius) - 4px);
    background: hsl(var(--muted));
    color: hsl(var(--foreground));
  }
  .markdown-preview pre {
    margin: 1.75em 0;
    padding: 0;
    border-radius: var(--radius);
    border: 1px solid hsl(var(--border));
    background: hsl(var(--muted) / 0.4);
    overflow: auto;
    font-size: 0.875em;
    line-height: 1.7;
  }
  .markdown-preview pre code {
    display: block;
    padding: 1rem;
    background: transparent;
    font-size: 0.875rem;
    font-weight: 400;
    line-height: 1.7;
    color: hsl(var(--foreground));
  }
  .markdown-preview blockquote {
    margin: 1.75em 0;
    padding-left: 1em;
    border-left: 4px solid hsl(var(--primary) / 0.4);
    color: #475569;
    font-style: normal;
  }
  .markdown-preview blockquote p { margin: 0.75em 0; }
  .markdown-preview table {
    width: 100%;
    margin: 1.75em 0;
    font-size: 0.95em;
    border-collapse: collapse;
    border-radius: var(--radius);
    border: 1px solid hsl(var(--border));
    overflow: hidden;
  }
  .markdown-preview thead tr { border-bottom: 1px solid hsl(var(--border)); }
  .markdown-preview tr { border-bottom: 1px solid hsl(var(--border)); }
  .markdown-preview th {
    background: hsl(var(--muted));
    padding: 0.5rem 1rem;
    text-align: left;
    font-weight: 600;
  }
  .markdown-preview td { padding: 0.5rem 1rem; text-align: left; }
  .markdown-preview img {
    margin: 1.75em 0;
    max-width: 100%;
    height: auto;
    border-radius: var(--radius);
    border: 1px solid hsl(var(--border));
  }
  .markdown-preview input[type="checkbox"] {
    margin-right: 0.5rem;
    height: 1rem;
    width: 1rem;
    vertical-align: middle;
    border-radius: calc(var(--radius) - 4px);
    border: 1px solid hsl(var(--border));
  }
  /* Mermaid and other centered diagram wrappers (Tailwind classes are inert here) */
  .markdown-preview div:has(> svg) {
    margin: 1.5em 0;
    display: flex;
    justify-content: center;
    overflow-x: auto;
    border-radius: var(--radius);
    border: 1px solid hsl(var(--border));
    background: hsl(var(--card));
    padding: 1rem;
  }
  .markdown-preview svg { max-width: 100%; height: auto; }
  .markdown-preview details { margin: 1.25em 0; }
  .markdown-preview summary { cursor: pointer; font-weight: 600; }
  .markdown-preview kbd {
    font-family: var(--font-mono);
    font-size: 0.8em;
    padding: 0.1rem 0.35rem;
    border-radius: 4px;
    border: 1px solid hsl(var(--border));
    background: hsl(var(--muted));
  }
  .markdown-preview mark { background: hsl(48 96% 89%); color: inherit; padding: 0.05em 0.2em; }
  /* highlight.js bridge — mirrors \`globals.css\` */
  .markdown-preview .hljs { background: transparent; color: hsl(var(--foreground)); }
  .markdown-preview .hljs-comment, .markdown-preview .hljs-quote {
    color: hsl(var(--muted-foreground));
    font-style: italic;
  }
  .markdown-preview .hljs-keyword, .markdown-preview .hljs-selector-tag, .markdown-preview .hljs-subst {
    color: hsl(221 83% 53%);
  }
  .markdown-preview .hljs-string, .markdown-preview .hljs-doctag { color: hsl(142 71% 45%); }
  .markdown-preview .hljs-number, .markdown-preview .hljs-literal { color: hsl(25 95% 53%); }
  .markdown-preview .hljs-title, .markdown-preview .hljs-section, .markdown-preview .hljs-name {
    color: hsl(262 83% 58%);
  }
  .markdown-preview .hljs-attribute, .markdown-preview .hljs-symbol, .markdown-preview .hljs-bullet {
    color: hsl(330 81% 60%);
  }
  .markdown-preview .katex { font-size: 1.05em; }
  .markdown-preview pre, .markdown-preview blockquote, .markdown-preview table, .markdown-preview img,
  .markdown-preview div:has(> svg) {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .markdown-preview h1, .markdown-preview h2, .markdown-preview h3 {
    page-break-after: avoid;
    break-after: avoid;
  }
  @media print {
    body { padding: 0.75in 0.65in; }
    .markdown-preview { max-width: none; }
  }
`;

const KATEX_VERSION = "0.16.11";

function exportHeadLinks(): string {
  return `
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.css" crossorigin="anonymous" />`;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadMarkdown(content: string, filename = "document.md") {
  downloadBlob(new Blob([content], { type: "text/markdown;charset=utf-8" }), filename);
}

export function buildHtmlDocument(htmlBody: string, title: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(title)}</title>
${exportHeadLinks()}
<style>${PRINT_STYLES}</style>
</head>
<body>
${htmlBody}
</body>
</html>`;
}

export function downloadHtml(htmlBody: string, title: string, filename = "document.html") {
  const doc = buildHtmlDocument(htmlBody, title);
  downloadBlob(new Blob([doc], { type: "text/html;charset=utf-8" }), filename);
}

function waitForDocumentReady(doc: Document): Promise<void> {
  return new Promise((resolve) => {
    const done = () => requestAnimationFrame(() => resolve());
    if (doc.readyState === "complete") {
      done();
      return;
    }
    doc.addEventListener("readystatechange", () => {
      if (doc.readyState === "complete") done();
    });
  });
}

/** Best-effort: don’t block forever on broken images. */
function waitForImages(doc: Document): Promise<void> {
  const imgs = Array.from(doc.images).filter((img) => !img.complete);
  if (imgs.length === 0) return Promise.resolve();
  return Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          const finish = () => resolve();
          img.addEventListener("load", finish, { once: true });
          img.addEventListener("error", finish, { once: true });
          setTimeout(finish, 12_000);
        }),
    ),
  ).then(() => undefined);
}

/** Font + linked stylesheet loading (KaTeX, Google Fonts) before rasterizing PDF. */
function waitForExportAssets(doc: Document): Promise<void> {
  const fontWait = doc.fonts.ready.catch(() => undefined);
  const sheets = Array.from(doc.querySelectorAll('link[rel="stylesheet"]')) as HTMLLinkElement[];
  const sheetWaits =
    sheets.length === 0
      ? Promise.resolve()
      : Promise.all(
          sheets.map(
            (link) =>
              new Promise<void>((resolve) => {
                if (link.sheet) {
                  resolve();
                  return;
                }
                link.addEventListener("load", () => resolve(), { once: true });
                link.addEventListener("error", () => resolve(), { once: true });
                setTimeout(resolve, 6000);
              }),
          ),
        ).then(() => undefined);
  return Promise.all([fontWait, sheetWaits]).then(() => undefined);
}

type Html2PdfWorker = {
  set: (options: Record<string, unknown>) => Html2PdfWorker;
  from: (source: HTMLElement | string) => Html2PdfWorker;
  save: (filename?: string) => Promise<void>;
};

let html2pdfPromise: Promise<(opts?: Record<string, unknown>) => Html2PdfWorker> | null = null;

function loadHtml2Pdf(): Promise<(opts?: Record<string, unknown>) => Html2PdfWorker> {
  if (!html2pdfPromise) {
    html2pdfPromise = import("html2pdf.js").then((mod) => {
      return (mod.default ?? mod) as (opts?: Record<string, unknown>) => Html2PdfWorker;
    });
  }
  return html2pdfPromise;
}

/**
 * Builds the same HTML document used for **print**, writes it into an off-screen iframe,
 * then runs html2pdf on `document.body` so the saved file matches what you see when printing.
 */
export async function downloadPdfFromPrintDocument(
  previewElement: HTMLElement | null,
  title: string,
  filename = "document.pdf",
): Promise<void> {
  if (!previewElement) {
    throw new Error("Nothing to export — open the preview or use split view.");
  }

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  // Match print width (~ content column) so line breaks resemble the print preview.
  iframe.style.width = "816px";
  iframe.style.height = "1200px";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  if (!doc) {
    document.body.removeChild(iframe);
    throw new Error("Could not create export frame.");
  }

  doc.open();
  doc.write(buildHtmlDocument(previewElement.innerHTML, title));
  doc.close();

  try {
    await waitForDocumentReady(doc);
    await waitForImages(doc);
    await waitForExportAssets(doc);
    // One extra frame so KaTeX / SVG / Mermaid can paint after layout.
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

    const scrollH = Math.max(
      doc.documentElement.scrollHeight,
      doc.body.scrollHeight,
    );
    iframe.style.height = `${Math.min(Math.max(scrollH + 48, 720), 32_000)}px`;
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    const captureH = Math.max(
      doc.documentElement.scrollHeight,
      doc.body.scrollHeight,
    );

    const html2pdf = await loadHtml2Pdf();
    await html2pdf()
      .set({
        margin: [10, 12, 12, 12],
        filename,
        image: { type: "jpeg", quality: 0.92 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          allowTaint: false,
          logging: false,
          letterRendering: true,
          backgroundColor: "#ffffff",
          scrollX: 0,
          scrollY: 0,
          windowWidth: doc.documentElement.scrollWidth,
          windowHeight: captureH,
        },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
        pagebreak: { mode: ["css", "legacy"] },
      })
      .from(doc.body)
      .save();
  } finally {
    iframe.remove();
  }
}

/**
 * Renders the live preview HTML into a hidden iframe and calls print().
 */
export function printPreview(previewElement: HTMLElement | null, title: string) {
  if (!previewElement) {
    window.print();
    return;
  }
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  if (!doc) {
    document.body.removeChild(iframe);
    window.print();
    return;
  }

  doc.open();
  doc.write(buildHtmlDocument(previewElement.innerHTML, title));
  doc.close();

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 500);
  };

  const triggerPrint = () => {
    const win = iframe.contentWindow;
    if (!win) {
      cleanup();
      return;
    }
    win.focus();
    win.addEventListener("afterprint", cleanup, { once: true });
    win.print();
  };

  if (doc.readyState === "complete") {
    setTimeout(triggerPrint, 50);
  } else {
    iframe.addEventListener("load", triggerPrint, { once: true });
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function compressForShare(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decompressFromShare(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "===".slice((padded.length + 3) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
