// The default document is intentionally a tour of *every* feature the editor
// supports — emoji shortcodes, GFM, syntax highlighting, math (KaTeX), and
// Mermaid diagrams — so first-time visitors immediately see what the preview
// can do without having to construct an example themselves.

export const DEFAULT_MARKDOWN = `# Welcome to Markdown Viewer :rocket:

A fast, secure, **distraction-free** Markdown editor with a live preview.
Type on the left, see the result on the right.

> :bulb: **Tip** — press \`Ctrl/⌘ + B\` for bold, \`Ctrl/⌘ + I\` for italic,
> \`Ctrl/⌘ + K\` to insert a link, and \`Ctrl/⌘ + F\` to find & replace.

## Headings

# H1   ## H2   ### H3   #### H4

## Text styles

You can write **bold**, _italic_, ~~strikethrough~~, \`inline code\`,
and superscripts^2 / subscripts (with raw HTML: H<sub>2</sub>O, E = mc<sup>2</sup>).

Emoji shortcodes work too: :heart: :sparkles: :100: :tada: :fire: :coffee:

## Lists

### Bulleted

- Item one
- Item two
  - Nested item
- Item three

### Numbered

1. First
2. Second
3. Third

### Task list

- [x] Write some Markdown
- [x] Render it live
- [ ] Export to PDF or HTML
- [ ] Share with a teammate

## Quote

> "Markdown is the most underrated productivity tool of the last 20 years."
> — Every developer who's tried it

## Links and images

Visit [Markdown Viewer](https://trymarkdownviewer.com "Free online Markdown editor")
or jump to [the features section](#features).

![A subtle gradient placeholder](https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=70 "Photo from Unsplash")

## Code blocks

\`\`\`ts
import { useState } from "react";

export function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount((c) => c + 1)}>
      Clicks: {count}
    </button>
  );
}
\`\`\`

\`\`\`bash
$ npm install markdown-viewer
$ markdown-viewer my-document.md
\`\`\`

\`\`\`diff
- const greet = (name) => \`Hello, \${name}!\`;
+ const greet = (name: string) => \`Hello, \${name}!\`;
\`\`\`

## Tables

| Feature              | Status | Notes                         |
| -------------------- | :----: | ----------------------------- |
| Live preview         |   ✅   | Real-time, no flicker         |
| GFM tables           |   ✅   | Left / center / right aligned |
| Task lists           |   ✅   | Checkboxes are interactive    |
| Math (KaTeX)         |   ✅   | Inline and block              |
| Mermaid diagrams     |   ✅   | Lazy-loaded                   |
| Export PDF / HTML    |   ✅   | One click, no upload          |

## Math (KaTeX)

Inline: the Pythagorean theorem states that $a^2 + b^2 = c^2$.

Block:

$$
\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}
$$

## Diagrams (Mermaid)

\`\`\`mermaid
flowchart LR
  Idea --> Draft --> Review --> Publish
  Review -- needs work --> Draft
\`\`\`

## Footnotes

Markdown supports footnotes too[^1] — perfect for citations.

[^1]: Footnotes render at the bottom of the document automatically.

## Keyboard shortcuts

| Action            | Shortcut             |
| ----------------- | -------------------- |
| Bold              | \`Ctrl/⌘ + B\`        |
| Italic            | \`Ctrl/⌘ + I\`        |
| Insert link       | \`Ctrl/⌘ + K\`        |
| Inline code       | \`Ctrl/⌘ + /\`        |
| Find & replace    | \`Ctrl/⌘ + F\`        |
| Beautify          | \`Ctrl/⌘ + Shift + F\`|
| Toggle preview    | \`Ctrl/⌘ + Shift + P\`|
| Focus mode        | \`Ctrl/⌘ + .\`        |
| Fullscreen        | \`F11\`               |

---

Happy writing! Open the **Tools** sidebar on the right for a Markdown
beautifier, document outline, table generator, link checker, and readability
stats. :sparkles:
`;

/**
 * Compact "Hello world" used by the **Clear** action — gives the user a tiny
 * starting point instead of dropping them into an empty buffer.
 */
export const EMPTY_TEMPLATE = `# Untitled

Start writing…
`;

/**
 * Reset action — used by the **Load sample** button. Identical to the default
 * we ship today but kept as a stable export so we can evolve the two in
 * isolation if we ever want to.
 */
export const SAMPLE_DOCUMENT = DEFAULT_MARKDOWN;

export type MarkdownTemplate = {
  id: string;
  name: string;
  description: string;
  content: string;
};

export const TEMPLATES: MarkdownTemplate[] = [
  {
    id: "showcase",
    name: "Feature showcase",
    description: "A tour of every Markdown Viewer feature.",
    content: SAMPLE_DOCUMENT,
  },
  {
    id: "readme",
    name: "Project README",
    description: "A polished open source README template.",
    content: `# Project Name

> One-line description of your project.

## Features

- Feature one
- Feature two
- Feature three

## Installation

\`\`\`bash
npm install your-package
\`\`\`

## Usage

\`\`\`ts
import { something } from "your-package";

something();
\`\`\`

## Contributing

Pull requests are welcome. For major changes, please open an issue first.

## License

[MIT](./LICENSE)
`,
  },
  {
    id: "blog-post",
    name: "Blog post",
    description: "Article structure with intro, headings, and CTA.",
    content: `---
title: A great blog post title
date: ${new Date().toISOString().split("T")[0]}
description: Short summary used for SEO and social previews.
---

# A great blog post title

> Short, compelling lede that explains what the reader will learn.

## Introduction

Why this post matters, who it's for, and what they'll walk away with.

## Section 1

Body content with **examples**, [links](https://trymarkdownviewer.com), and \`code\`.

## Section 2

\`\`\`ts
// A short, tasteful code example.
const greet = (name: string) => \`Hello, \${name}!\`;
\`\`\`

## Conclusion

Recap the key points and end with a clear call to action.
`,
  },
  {
    id: "meeting-notes",
    name: "Meeting notes",
    description: "Agenda, attendees, decisions, action items.",
    content: `# Meeting — ${new Date().toLocaleDateString("en-US", { dateStyle: "long" })}

**Attendees:** Alice, Bob, Carol
**Goal:** Align on next release scope

## Agenda

1. Recap of last week
2. Open issues
3. Action items

## Decisions

- Ship v1.2 next Friday
- Defer search redesign to next quarter

## Action items

- [ ] @alice — finalize release notes
- [ ] @bob — write migration guide
- [ ] @carol — schedule QA pass
`,
  },
  {
    id: "changelog",
    name: "Changelog",
    description: "Keep-a-Changelog style release notes.",
    content: `# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added
- New feature A
- New feature B

### Changed
- Improved performance of X

### Fixed
- Bug in Y

## [1.0.0] — ${new Date().toISOString().split("T")[0]}
- Initial release.
`,
  },
];
