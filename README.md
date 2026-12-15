<div align="center">

<img src="./public/icon/128.png" width="72" height="72" alt="Fission logo" />

# Fission

**Nested to-do lists that float on top.**

Break any task down up to 10 levels deep, float the tree in an always-on-top Picture-in-Picture window, and export to PDF or Markdown.

[![Chrome 116+][chrome-badge]][pip-docs]
[![Manifest V3][mv3-badge]][repo-url]
[![Local-Only][privacy-badge]](./PRIVACY.md)
[![MIT License][license-badge]](./LICENSE)

[Features](#features) · [Screenshots](#screenshots) · [Install](#install) · [Shortcuts](#keyboard-shortcuts) · [Development](#development)

<br />

<img src="./store-assets/01-nested-checklists.png" alt="Fission nested checklists" width="840" />

</div>

---

## Features

- **10-level nesting** — Split tasks into subtasks (`＋`), indent/outdent up to 10 tiers, collapse branches (`▾`/`▸`), and reorder sibling tasks via drag-and-drop.
- **Down-only cascade & progress** — Checking a parent cascades to its subtree without letting child toggles overwrite the parent, paired with live `done/total` progress badges.
- **Floating Document PiP** — Click **⧉ Float** to pop the live checklist into an always-on-top window with full editing, active-row highlight, and optional **◑ Fade** (dims on pointer leave while keeping the active task crisp).
- **Per-task timers** — Start `5 / 15 / 25 / 45 min` or custom countdowns (`⏱ Timer`) that persist across reloads and stay live inside the floating window.
- **Click-safe, scannable UI** — Read-only labels prevent accidental edits (`✎` or `Enter` opens the anchored editor); long lines clamp with a `⤢` expand toggle and deep trees scroll horizontally with snap-to-active.
- **Visual PDF & Markdown export** — Export a left-to-right vector tree diagram (lazy-loaded jsPDF with bundled CJK font support) or a nested `- [x]` Markdown checklist.
- **100% local & private** — Write-through persistence in `chrome.storage.local`. No network calls, telemetry, or account required ([Privacy Policy](./PRIVACY.md)).

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="./store-assets/02-floating-pip.png" alt="Floating Picture-in-Picture window" /></td>
    <td width="50%"><img src="./store-assets/03-task-timers.png" alt="Per-task countdown timers" /></td>
  </tr>
  <tr>
    <td width="50%"><img src="./store-assets/04-pdf-and-markdown-export.png" alt="Visual PDF and Markdown export" /></td>
    <td width="50%"><img src="./store-assets/05-deep-nesting-and-privacy.png" alt="Deep nesting and local-only privacy" /></td>
  </tr>
</table>

## Install

Requires **Chrome 116+** (for [Document Picture-in-Picture][pip-docs]) and [pnpm](https://pnpm.io/).

```sh
git clone https://github.com/gy5563/fission.git
cd fission
pnpm install
pnpm build
```

Load the unpacked extension in Chrome:

1. Open `chrome://extensions` and enable **Developer mode**
2. Click **Load unpacked** and select `.output/chrome-mv3`
3. Click the Fission toolbar icon → **Open Fission**

## Keyboard Shortcuts

| Key | Context | Action |
| --- | --- | --- |
| `Enter` | Selected task | Open editor popover |
| `Enter` | Task editor | Save and close |
| `Shift + Enter` | Task editor | Insert newline |
| `Tab` / `Shift + Tab` | Task editor | Indent / outdent |
| `Esc` | Task editor | Cancel edit |

## Development

```sh
pnpm dev        # WXT dev server with HMR
pnpm compile    # TypeScript typecheck (run `pnpm exec wxt prepare` if .wxt types are missing)
pnpm test       # Unit tests via Node's built-in test runner
pnpm build      # Production build → .output/chrome-mv3
```

<details>
<summary><strong>Chromium note for <code>pnpm dev</code> (Chrome ≥ 137)</strong></summary>

Branded Chrome ≥ 137 blocks `--load-extension`. `pnpm dev` automatically uses an unbranded Chromium if installed once (or point `FISSION_CHROMIUM` at any Chromium / Chrome-for-Testing binary):

```sh
npx @puppeteer/browsers install chromium@latest --path ~/.hermes/browsers
```

</details>

<details>
<summary><strong>Project architecture &amp; stack</strong></summary>

Built with **WXT**, **React 19**, **Tailwind CSS v4**, **Base UI**, **dnd-kit**, and **jsPDF**.

| Path | Role |
| --- | --- |
| `utils/tree.ts` | Topic/task model (incl. timers), tree ops, 10-tier depth rules, down-only cascade, Markdown export |
| `utils/pdf.ts` | Lazy-loaded jsPDF horizontal tree diagram renderer with bundled Noto Sans CJK (OFL-1.1) |
| `entrypoints/background.ts` | Opens and focuses the single persistent board window |
| `entrypoints/board/` | Topic sidebar, sortable checklist tree, Document PiP host, exports |
| `entrypoints/popup/` | Toolbar launcher (popups unload on blur and cannot host PiP) |
| `public/icon/` | MV3 PNG icons (`16`–`128` px); source vector in `docs/fission-logo.svg` |

</details>

## License

Distributed under the MIT License. See [LICENSE](./LICENSE) for details.

[repo-url]: https://github.com/gy5563/fission
[pip-docs]: https://developer.chrome.com/docs/web-platform/document-picture-in-picture
[chrome-badge]: https://img.shields.io/badge/Chrome-116%2B-18181b?style=flat-square&logo=googlechrome&logoColor=white
[mv3-badge]: https://img.shields.io/badge/Manifest-V3-18181b?style=flat-square
[privacy-badge]: https://img.shields.io/badge/Privacy-100%25%20Local-16a34a?style=flat-square
[license-badge]: https://img.shields.io/badge/License-MIT-18181b?style=flat-square
