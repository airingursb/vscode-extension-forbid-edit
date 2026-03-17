import * as vscode from "vscode";
import { ChallengeManager } from "./challengeManager";
import { SidebarProvider } from "./sidebarProvider";

let statusBarItem: vscode.StatusBarItem;
let challengeManager: ChallengeManager;

export function activate(context: vscode.ExtensionContext) {
  challengeManager = new ChallengeManager(context);

  // Sidebar
  const sidebarProvider = new SidebarProvider(context, challengeManager);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider("forbidEdit.sidebar", sidebarProvider)
  );

  // Status bar
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);
  updateStatusBar();

  // Update status bar every minute
  const timer = setInterval(updateStatusBar, 60_000);
  context.subscriptions.push({ dispose: () => clearInterval(timer) });

  // Listen for state changes
  challengeManager.onStateChanged(() => updateStatusBar());

  // Commands
  context.subscriptions.push(
    vscode.commands.registerCommand("forbidEdit.quitChallenge", async () => {
      const days = challengeManager.getCurrentDays();
      const result = await vscode.window.showWarningMessage(
        `Are you sure you want to quit? You've lasted ${days} day(s). Your streak will be reset!`,
        { modal: true },
        "Quit"
      );
      if (result === "Quit") {
        challengeManager.quitChallenge();
      }
    }),
    vscode.commands.registerCommand("forbidEdit.startChallenge", () => {
      challengeManager.startChallenge();
    })
  );
}

function updateStatusBar() {
  const state = challengeManager.getState();
  if (state.active) {
    const days = challengeManager.getCurrentDays();
    statusBarItem.text = `$(lock) Challenge: Day ${days} | Best: ${state.longestDays}`;
    statusBarItem.tooltip = "Forbid Edit Challenge - Click to quit";
    statusBarItem.command = "forbidEdit.quitChallenge";
  } else {
    statusBarItem.text = `$(edit) Editing Unlocked`;
    statusBarItem.tooltip = "Forbid Edit Challenge - Click to start";
    statusBarItem.command = "forbidEdit.startChallenge";
  }
}

export function deactivate() {
  challengeManager?.dispose();
}
