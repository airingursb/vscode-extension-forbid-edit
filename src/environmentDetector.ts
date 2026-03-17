import { execSync } from "child_process";
import * as fs from "fs";
import * as os from "os";

export interface IDEStatus {
  name: string;
  installed: boolean;
}

const IDE_CHECKS: { name: string; macPaths: string[]; commands: string[] }[] = [
  {
    name: "VS Code",
    macPaths: ["/Applications/Visual Studio Code.app"],
    commands: ["code"],
  },
  {
    name: "Cursor",
    macPaths: ["/Applications/Cursor.app"],
    commands: ["cursor"],
  },
  {
    name: "Zed",
    macPaths: ["/Applications/Zed.app"],
    commands: ["zed"],
  },
  {
    name: "Trae",
    macPaths: ["/Applications/Trae.app"],
    commands: ["trae"],
  },
];

function commandExists(cmd: string): boolean {
  try {
    execSync(`which ${cmd}`, { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

function pathExists(p: string): boolean {
  try {
    return fs.existsSync(p);
  } catch {
    return false;
  }
}

export function detectIDEs(): IDEStatus[] {
  const platform = os.platform();

  return IDE_CHECKS.map(({ name, macPaths, commands }) => {
    let installed = false;

    if (platform === "darwin") {
      installed = macPaths.some(pathExists);
    }

    if (!installed) {
      installed = commands.some(commandExists);
    }

    return { name, installed };
  });
}
