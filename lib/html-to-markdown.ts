/**
 * HTML → Markdown conversion using `turndown` with the GitHub Flavored Markdown
 * plugin so tables, strikethrough, and task lists round-trip cleanly.
 *
 * The library is loaded lazily on demand so it never lands on routes that
 * don't need it (smart paste only fires inside the editor).
 */

type TurndownLike = {
  turndown: (html: string) => string;
  addRule: (key: string, rule: Record<string, unknown>) => void;
  use: (plugin: unknown) => void;
};

let servicePromise: Promise<TurndownLike> | null = null;

export async function getHtmlToMarkdown(): Promise<(html: string) => string> {
  if (!servicePromise) {
    servicePromise = (async () => {
      const [{ default: TurndownService }, gfm] = await Promise.all([
        import("turndown"),
        import("turndown-plugin-gfm"),
      ]);

      const service = new TurndownService({
        headingStyle: "atx",
        codeBlockStyle: "fenced",
        bulletListMarker: "-",
        emDelimiter: "_",
        strongDelimiter: "**",
        hr: "---",
        linkStyle: "inlined",
        fence: "```",
      }) as unknown as TurndownLike;

      service.use(gfm.gfm);

      // Preserve fenced code language hints from highlight.js style class names.
      service.addRule("fenced-code-with-lang", {
        filter: function (this: unknown, node: HTMLElement) {
          return (
            node.nodeName === "PRE" &&
            node.firstChild != null &&
            (node.firstChild as HTMLElement).nodeName === "CODE"
          );
        },
        replacement: function (this: unknown, _content: string, node: HTMLElement) {
          const code = node.firstChild as HTMLElement;
          const className = code.getAttribute("class") ?? "";
          const langMatch = /language-([\w+-]+)/.exec(className);
          const lang = langMatch ? langMatch[1] : "";
          const text = code.textContent ?? "";
          return `\n\n\`\`\`${lang}\n${text.replace(/\n$/, "")}\n\`\`\`\n\n`;
        },
      });

      return service;
    })();
  }
  const service = await servicePromise;
  return (html: string) => service.turndown(html);
}

/**
 * Detect whether the given HTML is "rich" enough to be worth converting.
 * Tiny snippets are typically already markdown — converting them adds noise.
 */
export function shouldConvertHtmlToMarkdown(html: string): boolean {
  if (!html) return false;
  // Look for at least one structural HTML tag.
  return /<\s*(p|a|ul|ol|li|table|tr|td|th|h[1-6]|blockquote|pre|code|img|strong|em|b|i)\b/i.test(
    html,
  );
}
