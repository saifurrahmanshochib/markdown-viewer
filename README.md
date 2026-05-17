# Markdown Viewer

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18.17-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/)

Self-hosted [Markdown Viewer](https://trymarkdownviewer.com) — run the live Markdown editor on your own machine with Docker or Node.js.

The UI and behavior match the online editor at [trymarkdownviewer.com/editor](https://trymarkdownviewer.com/editor) (toolbar, preview, drafts, export, sidebar tools, and more).

## Features

- Live split / editor / preview modes
- GitHub Flavored Markdown, syntax highlighting, math (KaTeX), Mermaid diagrams
- Drafts (`localStorage`), find & replace, format, export (MD / HTML / PDF / print)
- Built-in tools sidebar (outline, lint, stats, tables, and more)
- Dark / light theme (follows system preference)

## Quick start (Docker)

**Requirements:** [Docker](https://docs.docker.com/get-docker/) and Docker Compose v2.

```bash
git clone https://github.com/saifurrahmanshochib/markdown-viewer.git
cd markdown-viewer
docker compose up --build
```

Open **http://localhost:3847** (default).

### Custom port

Set `PORT` in the environment or a `.env` file (see `.env.example`):

```bash
# .env
PORT=9001
```

```bash
docker compose up --build
# → http://localhost:9001
```

Or one-off:

```bash
PORT=9001 docker compose up --build
```

Default port **3847** avoids clashes with common dev ports (3000, 5173, 8080, 8000).

### Docker only (no Compose)

```bash
docker build -t markdown-viewer .
docker run --rm -p 3847:3847 -e PORT=3847 markdown-viewer
```

When using a custom port, change the host mapping and `PORT` together, e.g. `-p 9001:9001 -e PORT=9001`.

## Development (without Docker)

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (Next.js dev default).

Production-like run locally:

```bash
npm run build
PORT=3847 npm run start
```

## Project layout

| Path | Purpose |
|------|---------|
| `app/` | Next.js app shell (editor at `/`) |
| `components/editor/` | Editor UI |
| `components/ui/` | Shared UI primitives |
| `lib/` | Markdown, export, emoji, HTML paste helpers |
| `Dockerfile` | Multi-stage production image (`output: standalone`) |

## License

[MIT](LICENSE)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports and pull requests are welcome.
