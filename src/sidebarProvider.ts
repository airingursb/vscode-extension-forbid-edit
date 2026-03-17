import * as vscode from "vscode";
import { ChallengeManager } from "./challengeManager";
import { detectIDEs } from "./environmentDetector";

export class SidebarProvider implements vscode.WebviewViewProvider {
  private view?: vscode.WebviewView;

  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly challengeManager: ChallengeManager
  ) {
    challengeManager.onStateChanged(() => this.updateView());
  }

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    this.view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
    };

    webviewView.webview.onDidReceiveMessage((message) => {
      switch (message.command) {
        case "quit":
          this.confirmQuit();
          break;
        case "start":
          this.challengeManager.startChallenge();
          break;
        case "refresh":
          this.updateView();
          break;
      }
    });

    this.updateView();

    // Update every minute to keep day count fresh
    const timer = setInterval(() => this.updateView(), 60_000);
    webviewView.onDidDispose(() => clearInterval(timer));
  }

  updateView(): void {
    if (!this.view) {
      return;
    }
    this.view.webview.html = this.getHtml();
  }

  private async confirmQuit(): Promise<void> {
    const days = this.challengeManager.getCurrentDays();
    const result = await vscode.window.showWarningMessage(
      `Are you sure you want to quit? You've lasted ${days} day(s). Your streak will be reset!`,
      { modal: true },
      "Quit"
    );
    if (result === "Quit") {
      this.challengeManager.quitChallenge();
    }
  }

  private getHtml(): string {
    const state = this.challengeManager.getState();
    const currentDays = this.challengeManager.getCurrentDays();
    const ides = detectIDEs();

    const startDate = state.currentStartTime
      ? new Date(state.currentStartTime).toLocaleDateString("en-US")
      : "-";

    const ideListHtml = ides
      .map((ide) => {
        if (ide.name === "VS Code") {
          return `<div class="ide-item installed"><span class="dot green"></span>${ide.name} - Installed</div>`;
        }
        if (ide.installed) {
          return `<div class="ide-item installed warning"><span class="dot yellow"></span>${ide.name} - Installed <span class="warn-text">Don't cheat with it!</span></div>`;
        }
        return `<div class="ide-item"><span class="dot gray"></span>${ide.name} - Not installed</div>`;
      })
      .join("");

    const recordsHtml = [...state.records]
      .reverse()
      .map((r, i) => {
        const idx = state.records.length - i;
        const start = new Date(r.startTime).toLocaleDateString("en-US");
        const end = r.endTime ? new Date(r.endTime).toLocaleDateString("en-US") : "Ongoing";
        return `<div class="record-item"><span class="record-idx">#${idx}</span> ${start} ~ ${end}<br/><span class="record-days">Lasted ${r.days} day(s)</span></div>`;
      })
      .join("");

    const totalAttempts = state.records.length + (state.active ? 1 : 0);
    const totalDays = state.records.reduce((sum, r) => sum + r.days, 0) + (state.active ? currentDays : 0);

    const activeCurrentHtml = state.active
      ? `<div class="record-item current"><span class="record-idx">#${state.records.length + 1}</span> ${startDate} ~ Ongoing<br/><span class="record-days">Day ${currentDays} and counting</span></div>`
      : "";

    return /*html*/ `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<style>
  :root {
    --bg: var(--vscode-sideBar-background);
    --fg: var(--vscode-sideBar-foreground);
    --border: var(--vscode-panel-border);
    --btn-bg: var(--vscode-button-background);
    --btn-fg: var(--vscode-button-foreground);
    --btn-hover: var(--vscode-button-hoverBackground);
    --warn-bg: var(--vscode-inputValidation-warningBackground);
    --badge: var(--vscode-badge-background);
    --badge-fg: var(--vscode-badge-foreground);
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: var(--vscode-font-family);
    font-size: var(--vscode-font-size);
    color: var(--fg);
    background: var(--bg);
    padding: 16px;
    line-height: 1.6;
  }

  .section { margin-bottom: 20px; }
  .section-title {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    opacity: 0.7;
    margin-bottom: 10px;
  }

  .hero {
    text-align: center;
    padding: 20px 0;
  }
  .hero .day-count {
    font-size: 48px;
    font-weight: 700;
    line-height: 1;
  }
  .hero .day-label {
    font-size: 14px;
    opacity: 0.7;
    margin-top: 4px;
  }
  .hero .fire { font-size: 24px; }

  .stats {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    margin: 12px 0;
  }
  .stat-box {
    flex: 1;
    text-align: center;
    padding: 8px;
    background: var(--vscode-editor-background);
    border-radius: 6px;
  }
  .stat-box .value {
    font-size: 18px;
    font-weight: 600;
  }
  .stat-box .label {
    font-size: 11px;
    opacity: 0.6;
  }

  .meta { font-size: 12px; opacity: 0.7; text-align: center; margin-top: 8px; }

  .btn {
    display: block;
    width: 100%;
    padding: 8px 16px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 500;
    text-align: center;
    margin-top: 12px;
  }
  .btn-primary {
    background: var(--btn-bg);
    color: var(--btn-fg);
  }
  .btn-primary:hover { background: var(--btn-hover); }
  .btn-danger {
    background: var(--vscode-inputValidation-warningBackground, #6c4400);
    color: var(--vscode-errorForeground, #f5a623);
    border: 1px solid var(--vscode-inputValidation-warningBorder, #f5a623);
  }
  .btn-danger:hover { opacity: 0.9; }

  .divider {
    border: none;
    border-top: 1px solid var(--border);
    margin: 16px 0;
  }

  .ide-item {
    font-size: 12px;
    padding: 4px 0;
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
    flex-shrink: 0;
  }
  .dot.green { background: #4caf50; }
  .dot.yellow { background: #f5a623; }
  .dot.gray { background: #666; }
  .warn-text { font-size: 11px; opacity: 0.7; }

  .record-item {
    font-size: 12px;
    padding: 6px 0;
    border-bottom: 1px solid var(--border);
  }
  .record-item.current { opacity: 1; }
  .record-idx {
    font-weight: 600;
    display: inline-block;
    min-width: 24px;
  }
  .record-days {
    opacity: 0.7;
    margin-left: 24px;
  }

  .summary {
    font-size: 12px;
    opacity: 0.7;
    margin-top: 8px;
  }

  .unlocked {
    text-align: center;
    padding: 16px;
    background: var(--vscode-editor-background);
    border-radius: 8px;
  }
  .unlocked .icon { font-size: 32px; }
  .unlocked .text { margin: 8px 0; font-size: 13px; opacity: 0.8; }
</style>
</head>
<body>

${
  state.active
    ? /*html*/ `
  <div class="section hero">
    <div class="fire">🔥</div>
    <div class="day-count">${currentDays}</div>
    <div class="day-label">day(s)</div>
  </div>

  <div class="section">
    <div class="stats">
      <div class="stat-box">
        <div class="value">${state.longestDays}</div>
        <div class="label">Best Streak</div>
      </div>
      <div class="stat-box">
        <div class="value">${totalAttempts}</div>
        <div class="label">Attempts</div>
      </div>
      <div class="stat-box">
        <div class="value">${totalDays}</div>
        <div class="label">Total Days</div>
      </div>
    </div>
    <div class="meta">Started: ${startDate}</div>
    <button class="btn btn-danger" onclick="post('quit')">Quit Challenge</button>
  </div>
`
    : /*html*/ `
  <div class="section unlocked">
    <div class="icon">✏️</div>
    <div class="text">Editing unlocked. No active challenge.</div>
    <button class="btn btn-primary" onclick="post('start')">Start Challenge</button>
  </div>
`
}

  <hr class="divider"/>

  <div class="section">
    <div class="section-title">Environment</div>
    ${ideListHtml}
  </div>

  <hr class="divider"/>

  <div class="section">
    <div class="section-title">History</div>
    ${activeCurrentHtml}
    ${recordsHtml || '<div style="font-size:12px;opacity:0.5;">No records yet</div>'}
    <div class="summary">${totalAttempts} attempt(s) · ${totalDays} total day(s)</div>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    function post(cmd) { vscode.postMessage({ command: cmd }); }
  </script>
</body>
</html>`;
  }
}
