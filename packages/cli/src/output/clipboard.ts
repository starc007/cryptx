import { execSync } from "node:child_process";
import { platform } from "node:os";

/**
 * Copies text to the system clipboard.
 * Supports macOS (pbcopy), Linux (xclip, xsel, wl-copy).
 * Returns true if copy succeeded, false otherwise.
 */
export function copyToClipboard(text: string): boolean {
  try {
    const plat = platform();
    if (plat === "darwin") {
      execSync("pbcopy", { input: text, encoding: "utf-8" });
      return true;
    }
    if (plat === "linux") {
      try {
        execSync("wl-copy", { input: text, encoding: "utf-8" });
        return true;
      } catch {
        try {
          execSync("xclip -selection clipboard", {
            input: text,
            encoding: "utf-8",
          });
          return true;
        } catch {
          try {
            execSync("xsel --clipboard --input", {
              input: text,
              encoding: "utf-8",
            });
            return true;
          } catch {
            return false;
          }
        }
      }
    }
    if (plat === "win32") {
      try {
        execSync("clip", { input: text, encoding: "utf-8" });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  } catch {
    return false;
  }
}
