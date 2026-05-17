/**
 * Lightweight markdown utilities: stats, outline parser, formatter, and linter.
 * Designed to run in the browser and stay tree-shakeable on the server.
 */

export type MarkdownStats = {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  lines: number;
  paragraphs: number;
  readingTimeMinutes: number;
};

const WORDS_PER_MINUTE = 220;

export function computeStats(input: string): MarkdownStats {
  const characters = input.length;
  const charactersNoSpaces = input.replace(/\s/g, "").length;
  const lines = input.length === 0 ? 0 : input.split(/\r\n|\r|\n/).length;

  // Strip code blocks and inline code for an accurate word count.
  const plain = input
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]*`/g, "")
    .replace(/!?\[[^\]]*]\([^)]*\)/g, "")
    .replace(/[#>*_~`-]/g, " ");
  const words = plain.trim().length === 0 ? 0 : plain.trim().split(/\s+/).length;

  const paragraphs = input
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean).length;

  const readingTimeMinutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE));

  return { words, characters, charactersNoSpaces, lines, paragraphs, readingTimeMinutes };
}

/**
 * Strip common Markdown to approximate plain text (excerpts, meta descriptions).
 * Fenced code blocks are removed (not executed); this is not a full CommonMark parse.
 */
export function stripMarkdownToPlainText(input: string): string {
  let s = input.replace(/\r\n?/g, "\n");
  s = s.replace(/```[\s\S]*?```/g, "\n");
  s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
  s = s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
  s = s.replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1");
  s = s.replace(/<\s*(https?:[^>\s]+)\s*>/gi, "$1");
  s = s.replace(/`([^`]+)`/g, "$1");
  s = s.replace(/^#{1,6}\s+/gm, "");
  s = s.replace(/^>\s?/gm, "");
  s = s.replace(/^[\t ]*[-*+]\s+\[[ xX]\]\s+/gm, "");
  s = s.replace(/^[\t ]*[-*+]\s+/gm, "");
  s = s.replace(/^[\t ]*\d+\.\s+/gm, "");
  s = s.replace(/^[\t ]*([-*_]\s*){3,}[\t ]*$/gm, "");
  s = s.replace(/~~([^~]+)~~/g, "$1");
  s = s.replace(/\*\*([^*]+)\*\*/g, "$1");
  s = s.replace(/\*([^*]+)\*/g, "$1");
  s = s.replace(/__([^_]+)__/g, "$1");
  s = s.replace(/\[([^\]]+)\]/g, "$1");
  s = s.replace(/[#*`~]/g, "");
  return s.replace(/\s+/g, " ").trim();
}

export type Heading = {
  level: number;
  text: string;
  id: string;
  line: number;
};

/** Slugify GitHub-style: lowercase, replace whitespace with `-`, strip non-word. */
export function slugifyHeading(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function extractOutline(input: string): Heading[] {
  const headings: Heading[] = [];
  const lines = input.split(/\r\n|\r|\n/);
  let inFence = false;
  const seen = new Map<string, number>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (line.trimStart().startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const match = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!match) continue;
    const level = match[1]!.length;
    const text = match[2]!.trim();
    const base = slugifyHeading(text) || `section-${i}`;
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    const id = count === 1 ? base : `${base}-${count - 1}`;
    headings.push({ level, text, id, line: i + 1 });
  }

  return headings;
}

/**
 * A pragmatic markdown formatter. It normalizes whitespace and applies a small
 * set of opinionated fixes — useful for "Beautify" / lint-fix actions without
 * pulling in a heavyweight parser.
 */
export function formatMarkdown(input: string): string {
  if (!input) return input;
  let out = input.replace(/\r\n?/g, "\n");

  const lines = out.split("\n");
  const result: string[] = [];
  let inFence = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i] ?? "";

    if (line.trimStart().startsWith("```")) {
      inFence = !inFence;
      result.push(line.replace(/\s+$/g, ""));
      continue;
    }

    if (inFence) {
      result.push(line);
      continue;
    }

    // Strip trailing whitespace.
    line = line.replace(/[ \t]+$/g, "");

    // Normalize ATX headings: ensure one space before the title text.
    // Use [^\s#] — not \S — so "## Title" does not backtrack to "#" + "#" and
    // become "# # Title".
    line = line.replace(/^(#{1,6})([^\s#])/, "$1 $2");

    // Normalize unordered list bullets to `-`.
    line = line.replace(/^(\s*)[*+]\s+/, "$1- ");

    // Normalize task list checkboxes.
    line = line.replace(/^(\s*-\s*)\[\s\]/, "$1[ ]");
    line = line.replace(/^(\s*-\s*)\[(?:x|X)\]/, "$1[x]");

    // Collapse 3+ blank lines into a single blank line.
    if (line.trim() === "" && (result[result.length - 1] ?? "").trim() === "") {
      continue;
    }

    result.push(line);
  }

  out = result.join("\n");

  // Ensure a single trailing newline.
  out = out.replace(/\n+$/g, "") + "\n";
  return out;
}

export type LintIssue = {
  line: number;
  message: string;
  rule: string;
  severity: "info" | "warning" | "error";
};

/**
 * Detects common markdown issues. Intentionally conservative — every issue
 * reported here is something the formatter can typically resolve.
 */
export function lintMarkdown(input: string): LintIssue[] {
  const issues: LintIssue[] = [];
  const lines = input.split(/\r\n|\r|\n/);
  let inFence = false;
  let prevLevel = 0;
  let blankRun = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const lineNo = i + 1;

    if (line.trimStart().startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    if (/[ \t]+$/.test(line)) {
      issues.push({
        line: lineNo,
        rule: "no-trailing-whitespace",
        severity: "info",
        message: "Trailing whitespace.",
      });
    }

    const heading = /^(#{1,6})\s+(.+)/.exec(line);
    if (heading) {
      const level = heading[1]!.length;
      if (prevLevel && level > prevLevel + 1) {
        issues.push({
          line: lineNo,
          rule: "heading-increment",
          severity: "warning",
          message: `Heading jumps from h${prevLevel} to h${level}.`,
        });
      }
      prevLevel = level;
    }

    if (/^(#{1,6})[^#\s]/.test(line)) {
      issues.push({
        line: lineNo,
        rule: "heading-space",
        severity: "warning",
        message: "Missing space after `#` in heading.",
      });
    }

    if (/^\s*[*+]\s+/.test(line)) {
      issues.push({
        line: lineNo,
        rule: "consistent-bullets",
        severity: "info",
        message: "Use `-` for unordered list items.",
      });
    }

    if (line.trim() === "") {
      blankRun += 1;
      if (blankRun > 1) {
        issues.push({
          line: lineNo,
          rule: "no-multiple-blanks",
          severity: "info",
          message: "Multiple consecutive blank lines.",
        });
      }
    } else {
      blankRun = 0;
    }
  }

  return issues;
}

export type LinkTarget = { url: string; line: number; label?: string };

/** Extract markdown links and images from the document. */
export function extractLinks(input: string): { links: LinkTarget[]; images: LinkTarget[] } {
  const links: LinkTarget[] = [];
  const images: LinkTarget[] = [];
  const lines = input.split(/\r\n|\r|\n/);
  let inFence = false;

  const linkRe = /(!?)\[([^\]]*)]\((\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*)\)/g;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (line.trimStart().startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    let match: RegExpExecArray | null;
    while ((match = linkRe.exec(line))) {
      const target = { url: match[4]!, line: i + 1, label: match[2] };
      if (match[1] === "!") images.push(target);
      else links.push(target);
    }
  }

  return { links, images };
}

/**
 * Generate a markdown table skeleton.
 * Returns left-aligned columns by default.
 */
export function generateTable(rows: number, cols: number): string {
  const header = Array.from({ length: cols }, (_, c) => `Column ${c + 1}`);
  const align = Array.from({ length: cols }, () => "---");
  const body = Array.from({ length: Math.max(0, rows) }, (_, r) =>
    Array.from({ length: cols }, (_, c) => `Cell ${r + 1}-${c + 1}`),
  );
  const toRow = (cells: string[]) => `| ${cells.join(" | ")} |`;
  return [toRow(header), toRow(align), ...body.map(toRow)].join("\n");
}

export function generateChecklist(items: string[]): string {
  return items
    .map((item) => `- [ ] ${item.trim()}`)
    .filter((line) => line.length > 6)
    .join("\n");
}

/**
 * Build a Markdown table of contents from the document's headings.
 * - Skips H1 by default (treated as the page title)
 * - Indents nested headings by two spaces per level
 */
export function generateTableOfContents(
  input: string,
  options: { includeH1?: boolean; maxDepth?: number } = {},
): string {
  const { includeH1 = false, maxDepth = 6 } = options;
  const headings = extractOutline(input);
  if (headings.length === 0) return "";

  const filtered = headings.filter((h) => h.level <= maxDepth && (includeH1 || h.level > 1));
  if (filtered.length === 0) return "";

  const minLevel = Math.min(...filtered.map((h) => h.level));
  return filtered
    .map((h) => {
      const indent = "  ".repeat(Math.max(0, h.level - minLevel));
      return `${indent}- [${h.text}](#${h.id})`;
    })
    .join("\n");
}

export type AdvancedStats = {
  sentences: number;
  avgSentenceLength: number;
  avgWordLength: number;
  longestWord: string;
  uniqueWords: number;
  /** Top words by frequency, excluding common stopwords. */
  topWords: { word: string; count: number }[];
  readabilityScore: number;
  readabilityLabel: string;
};

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "but", "if", "of", "at", "by", "for", "with",
  "about", "against", "between", "into", "through", "during", "before", "after",
  "above", "below", "to", "from", "up", "down", "in", "out", "on", "off",
  "over", "under", "again", "further", "then", "once", "here", "there", "when",
  "where", "why", "how", "all", "any", "both", "each", "few", "more", "most",
  "other", "some", "such", "no", "nor", "not", "only", "own", "same", "so",
  "than", "too", "very", "can", "will", "just", "should", "now", "is", "are",
  "was", "were", "be", "been", "being", "have", "has", "had", "do", "does",
  "did", "this", "that", "these", "those", "i", "you", "we", "they", "he",
  "she", "it", "its", "their", "your", "my", "our", "his", "her", "as",
  "also", "would", "could", "may", "might", "must", "shall", "what",
]);

export function computeAdvancedStats(input: string): AdvancedStats {
  const plain = input
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]*`/g, "")
    .replace(/!?\[[^\]]*]\([^)]*\)/g, "")
    .replace(/[#>*_~`-]/g, " ");

  // Sentences: split on ., !, ? while ignoring decimals and abbreviations.
  const rawSentences = plain
    .split(/[.!?]+\s+(?=[A-Z0-9])|[.!?]+$/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const sentences = rawSentences.length;

  const wordTokens = plain
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  const totalChars = wordTokens.reduce((sum, w) => sum + w.length, 0);
  const avgWordLength = wordTokens.length === 0 ? 0 : Math.round((totalChars / wordTokens.length) * 10) / 10;

  const longestWord = wordTokens.reduce((longest, w) => (w.length > longest.length ? w : longest), "");

  const uniqueWords = new Set(wordTokens).size;
  const avgSentenceLength =
    sentences === 0 ? 0 : Math.round((wordTokens.length / sentences) * 10) / 10;

  // Approximate Flesch Reading Ease: 206.835 − 1.015 × ASL − 84.6 × ASW.
  // ASW is estimated via avg word length / 3 — a fair shorthand that avoids
  // pulling in a syllable counter.
  const asl = avgSentenceLength;
  const asw = avgWordLength / 3;
  const flesch = sentences === 0 ? 0 : 206.835 - 1.015 * asl - 84.6 * asw;
  const readabilityScore = Math.max(0, Math.min(100, Math.round(flesch)));
  const readabilityLabel = labelForFlesch(readabilityScore);

  // Top words by frequency, excluding stopwords and very short tokens.
  const counts = new Map<string, number>();
  for (const w of wordTokens) {
    if (w.length < 3) continue;
    if (STOPWORDS.has(w)) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  const topWords = Array.from(counts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, 8);

  return {
    sentences,
    avgSentenceLength,
    avgWordLength,
    longestWord,
    uniqueWords,
    topWords,
    readabilityScore,
    readabilityLabel,
  };
}

function labelForFlesch(score: number): string {
  if (score >= 90) return "Very easy";
  if (score >= 80) return "Easy";
  if (score >= 70) return "Fairly easy";
  if (score >= 60) return "Standard";
  if (score >= 50) return "Fairly difficult";
  if (score >= 30) return "Difficult";
  return "Very difficult";
}
