import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { win32 } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { z } from "zod";

const label = z.string().max(256);
export const target = z.strictObject({
  pid: z.number().int().positive(),
  app: label.min(1),
  window: label,
  index: z.number().int().min(0).max(149),
  role: label.min(1),
  label: label.min(1),
});

const line = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .regex(/^[^\p{Cc}]+$/u);
export const officeTask = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("report"),
    title: line,
    sections: z
      .array(z.strictObject({ heading: line, body: line }))
      .min(1)
      .max(10),
  }),
  z.strictObject({
    kind: z.literal("deck"),
    slides: z
      .array(z.strictObject({ title: line, body: line }))
      .min(1)
      .max(12),
  }),
  z.strictObject({
    kind: z.literal("budget"),
    rows: z
      .array(
        z.strictObject({
          item: line.regex(/^[^=+@-]/),
          planned: z.number().min(0).max(1e10),
          actual: z.number().min(0).max(1e10),
        }),
      )
      .min(1)
      .max(60),
  }),
]);

// Keep model data out of source code and command-line arguments.
export async function native(
  action,
  platform = process.platform,
  env = process.env,
  run = promisify(execFile),
) {
  const path = (file) => fileURLToPath(new URL(file, import.meta.url));
  const options = {
    env: { ...env, OPENPARROT_REQUEST: JSON.stringify(action) },
    timeout: 45000,
    windowsHide: true,
  };
  if (Buffer.byteLength(options.env.OPENPARROT_REQUEST) > 24000)
    throw Error("Shorten the native request");
  let result;
  if (platform === "win32") {
    const script = await readFile(
      path(action.op === "office" ? "office.ps1" : "controls.ps1"),
      "utf8",
    );
    result = await run(
      win32.join(
        env.SystemRoot || "C:\\Windows",
        "System32/WindowsPowerShell/v1.0/powershell.exe",
      ),
      ["-NoProfile", "-NonInteractive", "-STA", "-Command", script],
      options,
    );
  } else if (action.op === "office")
    throw Error("Office automation requires Windows desktop Office");
  else if (platform === "darwin")
    result = await run(
      "/usr/bin/osascript",
      ["-l", "JavaScript", path("controls.jxa")],
      options,
    );
  else if (
    platform === "linux" &&
    env.DISPLAY &&
    !env.WAYLAND_DISPLAY &&
    env.XDG_SESSION_TYPE !== "wayland"
  )
    result = await run("/usr/bin/python3", [path("controls.py")], options);
  else
    throw Error("Use macOS, Windows or Linux X11 with accessibility enabled");
  return JSON.parse(result.stdout);
}

export async function foreground(action) {
  await wait(3000);
  return native(action);
}
