// Module declarations for non-TypeScript assets that we import directly
// (e.g. CSS files that ship with third-party libraries like KaTeX).
declare module "*.css" {
  const content: string;
  export default content;
}

// turndown-plugin-gfm doesn't ship types — declare a minimal surface so we
// can pass the plugins through `service.use(...)`.
declare module "turndown-plugin-gfm" {
  type TurndownPlugin = (service: unknown) => void;
  export const gfm: TurndownPlugin;
  export const tables: TurndownPlugin;
  export const strikethrough: TurndownPlugin;
  export const taskListItems: TurndownPlugin;
}

declare module "html2pdf.js" {
  type Html2PdfWorker = {
    set: (options: Record<string, unknown>) => Html2PdfWorker;
    from: (source: HTMLElement | string) => Html2PdfWorker;
    save: (filename?: string) => Promise<void>;
  };
  const html2pdf: (opts?: Record<string, unknown>) => Html2PdfWorker;
  export default html2pdf;
}
