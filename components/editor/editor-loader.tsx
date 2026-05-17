"use client";

import dynamic from "next/dynamic";

// Lazy-loaded so the heavy react-markdown / highlight.js bundle never lands on
// any other route. The editor reads `localStorage`, so SSR is disabled.
const MarkdownEditor = dynamic(
  () => import("@/components/editor/markdown-editor").then((m) => m.MarkdownEditor),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full place-items-center text-sm text-muted-foreground">
        Loading editor…
      </div>
    ),
  },
);

export function EditorLoader() {
  return <MarkdownEditor />;
}
