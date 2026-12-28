// CI only. Do not send input to a developer's active desktop.
import assert from "node:assert/strict";
import { desktop } from "./src/desktop.js";
if (process.env.GITHUB_ACTIONS !== "true")
  throw Error("Requires a disposable CI runner");
const { png } = await desktop({ op: "screen" });
assert.ok(png.startsWith("iVBORw0KGgo"));
if (process.platform === "linux") {
  await desktop({ op: "point", x: 12, y: 20 });
  await desktop({ op: "type", value: "--hello" });
  await desktop({ op: "key", key: "Escape" });
}
