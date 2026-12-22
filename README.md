# YT Desk
Unofficial YouTube desktop client for Windows (Tauri 2), inspired by ytm-desk-next.
Not affiliated with Google or YouTube.

## Run
Needs Node.js 20+, Rust stable, MSVC Build Tools and WebView2.

    npm install
    npm run dev      # try it
    npm run build    # installer in src-tauri/target/release/bundle/nsis

## Features
| Key | Action |
|---|---|
| F11 | Fullscreen window |
| Ctrl+K | Search |
| Ctrl+Right | Next video |
| Ctrl+Left | Go back |
| Alt+V | Theater mode (Esc leaves) |
| Alt+P | Picture-in-picture |
| Alt+N | Loudness leveling |
| Alt+L | Loop video |
| Alt+T | Always on top |
| Alt+S | Sleep timer (15 to 60 minutes) |

Also: close to tray, single instance, remembered speed, ad blocking, SponsorBlock segment skipping
(data from sponsor.ajay.app, which receives the ID of each video you open).
