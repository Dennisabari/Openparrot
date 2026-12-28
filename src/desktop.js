import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { setTimeout as pause } from "node:timers/promises";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const run = promisify(execFile);
const codes = {
  Enter: 36,
  Escape: 53,
  Tab: 48,
  Backspace: 51,
  Down: 125,
  Up: 126,
};

export async function desktop(a) {
  if (process.platform !== "darwin") throw Error("Desktop requires macOS");
  // Give the operator time to return focus to the intended window.
  await pause(3000);
  if (a.op === "screen") {
    const dir = await mkdtemp(join(tmpdir(), "parrot-"));
    try {
      const path = join(dir, "main.png");
      await run("/usr/sbin/screencapture", ["-mx", path]);
      return { png: await readFile(path, "base64") };
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
  // User text goes in argv, never in AppleScript source.
  const command = {
    point: "click at {" + a.x + ", " + a.y + "}",
    type: "keystroke (item 1 of args)",
    key: "key code " + codes[a.key],
  }[a.op];
  await run(
    "/usr/bin/osascript",
    [
      "-e",
      'on run args\ntell application "System Events" to ' +
        command +
        "\nend run",
      "--",
      a.value ?? "",
    ],
    { timeout: 15000 },
  );
  return "Input dispatched";
}
