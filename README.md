# Forbid Edit Challenge

A VS Code extension that disables all editing capabilities, challenging you to use [Claude Code](https://docs.anthropic.com/en/docs/claude-code) (or other AI coding tools) instead of editing files manually.

## Features

### Challenge Mode
- **Read-only by default**: Once installed, all files in VS Code become read-only. You can view code but not edit it.
- **Day counter**: Tracks how many days you've sustained the challenge (Day 1, Day 2, ...).
- **Best streak**: Records your longest challenge streak across all attempts.

### Quit & Resume
- **Quit Challenge**: A sidebar button lets you quit when you need to edit manually. A confirmation dialog prevents accidental exits.
- **Streak reset**: Quitting resets your current day count to zero.
- **History**: Every attempt is recorded — start date, end date, and days lasted.
- **Restart anytime**: After quitting, click "Start Challenge" to begin a new attempt.

### Environment Detection
Detects whether the following IDEs are installed on your machine (to discourage cheating via other editors):
- VS Code
- Cursor
- Zed
- Trae

### Status Bar
The bottom status bar shows your current challenge status at a glance:
- `$(lock) Challenge: Day N | Best: X` when active
- `$(edit) Editing Unlocked` when not in a challenge

## Installation

```bash
code --install-extension forbid-edit-0.0.1.vsix
```

Or in VS Code: `Cmd+Shift+P` → `Extensions: Install from VSIX...` → select the `.vsix` file.

## Development

```bash
npm install
npm run watch    # Development with auto-rebuild
# Press F5 in VS Code to launch Extension Development Host
```

## Build

```bash
npm run build          # Build once
npx vsce package       # Package as .vsix
```

## How It Works

The extension uses VS Code's `files.readonlyInclude` setting to make all files (`**/*`) read-only when the challenge is active. Challenge state is persisted via `globalState`, so it survives across VS Code restarts.

## License

MIT
