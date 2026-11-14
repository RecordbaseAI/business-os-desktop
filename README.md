# recordbase-desktop

Electron app for [recordbase-client](../recordbase-client). The window loads the client directly, and the client's own tab bar (tabs, split view, chat tabs, drag to reorder or split) is the window's title bar, like orchestrator-desktop. On macOS the sidebar and tab bar are translucent over window vibrancy.

## Run

```sh
pnpm install
pnpm --dir ../recordbase-client dev   # client on :3100
pnpm dev
```

If `pnpm dev` fails with `Electron uninstall`, run `node node_modules/electron/install.js` once. Restart `pnpm dev` after changing `src/main` or `src/preload`; those don't hot-reload.

- Client origin: `http://localhost:3100` in dev and `https://app.recordbase.ai` when packaged. Override it with `MAIN_VITE_RECORDBASE_CLIENT_URL` at build time or `RECORDBASE_CLIENT_URL` at runtime (see `.env.example`).
- `pnpm test`: URL policy. `pnpm dist`: macOS DMG.

## How it fits together

- **main** (`src/main`):
  - `window.ts`: the window. On macOS it has a hidden title bar with traffic lights at (16, 13) and `under-window` vibrancy.
    - Links to the client stay in the app; other sites open in the browser.
    - Permissions, the context menu, an offline page with Try again, and swipe / mouse back-forward.
  - `menu.ts`: the app menu. Tab shortcuts go to the client as commands.
  - `sign-in.ts`: browser sign-in (see below).
- **preload** (`src/preload/client.ts`):
  - Tags `<html>` with `desktop-shell`, `platform-<os>`, `desktop-vibrancy` (macOS) and `desktop-full-screen`.
  - Exposes `window.recordbaseDesktop`: `onCommand`, `closeWindow` and `signIn`.
  - Reports the client's theme setting, so the vibrancy matches it.
- **recordbase-client**:
  - `lib/desktop-shell.ts`: the bridge.
  - `src/styles/globals.css` ("recordbase-desktop window chrome"):
    - the tab bar is the drag region;
    - a 40px band at the top of the sidebar holds the traffic lights;
    - the first tab bar moves right when the sidebar is too narrow for them;
    - the sidebar and tab bar are translucent.
  - `WorkspaceShell`: handles the menu commands.

All of it is gated on the bridge, so the client is unchanged in a browser.

## Sign-in

Google blocks sign-in inside embedded browsers, and passkeys need a real browser, so sign-in runs in the default browser:

1. The client's login page calls `recordbaseDesktop.signIn.begin()`. Main starts a listener at `http://127.0.0.1:<random port>/callback?s=<state>`.
2. The client opens recordbase-auth `/authorize?client_id=recordbase-desktop&redirect_uri=<that loopback>` with its own PKCE challenge, through `signIn.open(url)`.
3. The auth site redirects the browser to the loopback address. Main focuses the app and hands `code` and `state` to the client, which redeems them.

recordbase-auth must know the `recordbase-desktop` client (`shared/clients.ts`), so deploy it before using a packaged build.

## Shortcuts

| | |
| --- | --- |
| New tab / close tab | ⌘T / ⌘W (no tab open: closes the window) |
| Next / previous tab | ⌃Tab, ⇧⌘], ⌥⌘→ / ⌃⇧Tab, ⇧⌘[, ⌥⌘← |
| Select tab 1–8 / last | ⌘1–⌘8 / ⌘9 |
| Back / forward | ⌘[ / ⌘], or swipe |
| Reload / zoom | ⌘R / ⌘+ ⌘- ⌘0 |
