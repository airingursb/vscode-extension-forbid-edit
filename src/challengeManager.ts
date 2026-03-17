import * as vscode from "vscode";

export interface ChallengeRecord {
  startTime: number;
  endTime: number | null;
  days: number;
}

export interface ChallengeState {
  active: boolean;
  currentStartTime: number | null;
  records: ChallengeRecord[];
  longestDays: number;
}

const STATE_KEY = "forbidEdit.challengeState";

export class ChallengeManager {
  private state: ChallengeState;
  private readonly context: vscode.ExtensionContext;
  private readonly _onStateChanged = new vscode.EventEmitter<ChallengeState>();
  readonly onStateChanged = this._onStateChanged.event;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
    this.state = context.globalState.get<ChallengeState>(STATE_KEY) ?? {
      active: false,
      currentStartTime: null,
      records: [],
      longestDays: 0,
    };

    // Auto-start challenge on first install
    if (!this.state.active && this.state.records.length === 0 && this.state.currentStartTime === null) {
      this.startChallenge();
    }
  }

  getState(): ChallengeState {
    return { ...this.state };
  }

  getCurrentDays(): number {
    if (!this.state.active || !this.state.currentStartTime) {
      return 0;
    }
    const ms = Date.now() - this.state.currentStartTime;
    return Math.floor(ms / (1000 * 60 * 60 * 24)) + 1;
  }

  startChallenge(): void {
    this.state.active = true;
    this.state.currentStartTime = Date.now();
    this.save();
    this.setReadonly(true);
  }

  quitChallenge(): void {
    if (!this.state.active || !this.state.currentStartTime) {
      return;
    }

    const days = this.getCurrentDays();
    const record: ChallengeRecord = {
      startTime: this.state.currentStartTime,
      endTime: Date.now(),
      days,
    };

    this.state.records.push(record);
    if (days > this.state.longestDays) {
      this.state.longestDays = days;
    }

    this.state.active = false;
    this.state.currentStartTime = null;
    this.save();
    this.setReadonly(false);
  }

  private save(): void {
    this.context.globalState.update(STATE_KEY, this.state);
    this._onStateChanged.fire(this.getState());
  }

  private setReadonly(readonly: boolean): void {
    const config = vscode.workspace.getConfiguration("files");
    config.update("readonlyInclude", readonly ? { "**/*": true } : undefined, vscode.ConfigurationTarget.Global);
  }

  dispose(): void {
    this._onStateChanged.dispose();
  }
}
