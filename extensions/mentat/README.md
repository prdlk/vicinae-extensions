# Mentat

Control [Mentat](https://github.com/prdlk/mentat), the desktop voice copilot, from Vicinae. It does everything the Omarchy bar widget does, plus the assistant trigger and typed questions, through the `mentat` CLI.

| Command | What it does |
|---|---|
| Mentat | Status at a glance (refreshed every 3 s) with toggles for listening, meeting mode and history recording; trigger or cancel the assistant; ask a question; dismiss the sidebar; memories, screen captures, workers and Hermes capture. Offers Start or Install when Mentat is not running |
| Ask Mentat | Ask a question (inline argument or a form); the answer streams in. Copy it, ask again, or ask another |
| Trigger Mentat Assistant | Listen for a request as if you said the wake word, or cancel the running one (`mentat toggle`) |
| Toggle Mentat Listening | Pause or resume listening |
| Toggle Mentat Meeting Mode | Meeting mode on or off |
| Toggle Mentat History Recording | Screen history recording on or off |
| Dismiss Mentat Sidebar | Hide the sidebar |
| Start Mentat | Start `mentat.service`; when Mentat is not installed, run the source checkout's `packaging/install.sh --enable` in a terminal |

## Preferences

- **Mentat Source Checkout**: the Mentat repository, used to install Mentat when the CLI is missing.
- **Additional PATH**: directories holding `mentat` if it is not in `~/.local/bin` or `/usr/bin`.
- **Sidebar** (Ask Mentat): also show answers in the Mentat sidebar (`mentat query --ui`).
- **Tools** (Ask Mentat): answer without local or MCP tools (`--no-tools`).

Bind any command to a key in Vicinae's settings, e.g. Trigger Mentat Assistant.
