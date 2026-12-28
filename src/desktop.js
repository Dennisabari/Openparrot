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

const windowsScript = new URL("./windows.ps1", import.meta.url);

export async function dispatch(a, platform, env, execute) {
  const options = { timeout: 30000, windowsHide: true };
  if (platform === "win32") {
    // The script is fixed. Values (including paths and quotes) travel as JSON.
    const script = await readFile(windowsScript, "utf8");
    return execute(
      join(
        env.SystemRoot || "C:\\Windows",
        "System32",
        "WindowsPowerShell",
        "v1.0",
        "powershell.exe",
      ),
      ["-NoProfile", "-NonInteractive", "-STA", "-Command", script],
      { ...options, env: { ...env, PARROT_INPUT: JSON.stringify(a) } },
    );
  }
  if (platform === "linux") {
    if (
      env.XDG_SESSION_TYPE === "wayland" ||
      env.WAYLAND_DISPLAY ||
      !env.DISPLAY
    )
      throw Error(
        "Desktop requires a graphical X11 session. Log into Xorg or use browser/file actions.",
      );
    if (a.op === "screen") return execute("scrot", ["-o", a.path], options);
    const key = { Enter: "Return", Backspace: "BackSpace" }[a.key] ?? a.key;
    const args = {
      point: ["mousemove", String(a.x), String(a.y), "click", "1"],
      key: ["key", key],
      type: ["type", "--delay", "5", "--", a.value],
    }[a.op];
    return execute("xdotool", args, { ...options, timeout: 180000 });
  }
  if (platform !== "darwin") throw Error("Unsupported desktop platform");
  if (a.op === "screen")
    return execute("/usr/sbin/screencapture", ["-mx", a.path], options);
  const command = {
    point: "click at {" + a.x + ", " + a.y + "}",
    type: "keystroke (item 1 of args)",
    key: "key code " + codes[a.key],
  }[a.op];
  return execute(
    "/usr/bin/osascript",
    [
      "-e",
      'on run args\ntell application "System Events" to ' +
        command +
        "\nend run",
      "--",
      a.value ?? "",
    ],
    options,
  );
}

export async function desktop(a) {
  // Give the operator time to return focus to the intended window.
  await pause(3000);
  const perform = (input) =>
    dispatch(input, process.platform, process.env, run);
  if (a.op !== "screen") {
    await perform(a);
    return "Input dispatched";
  }
  const dir = await mkdtemp(join(tmpdir(), "parrot-"));
  try {
    const path = join(dir, "main.png");
    await perform({ ...a, path });
    return { png: await readFile(path, "base64") };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
