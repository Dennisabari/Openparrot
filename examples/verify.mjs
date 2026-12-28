// Run only the checked-in fixture examples in an isolated browser and temp folder.
import { launch, Computer } from "../src/actions.js";
import { gate } from "../src/session.js";
import { workflow } from "../src/workflow.js";
import assert from "node:assert/strict";
import { readFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const root = await mkdtemp(join(tmpdir(), "parrot-examples-"));
const session = await launch(true);
const computer = new Computer(root, session);
const local = "http://127.0.0.1:8181/";
try {
  const html = await readFile(
    new URL("inventory.html", import.meta.url),
    "utf8",
  );
  await session.page.route("**/*", (route) =>
    route.request().url() === local
      ? route.fulfill({ contentType: "text/html; charset=utf-8", body: html })
      : route.abort(),
  );
  const act = gate(computer, (details) => {
    const { action } = JSON.parse(details);
    return action.op === "open"
      ? action.url === local
      : [
          "read",
          "fill",
          "select",
          "check",
          "expect",
          "create",
          "table",
          "load",
        ].includes(action.op);
  });
  for (const file of ["inventory", "draft"]) {
    const steps = JSON.parse(
      await readFile(new URL(file + ".json", import.meta.url), "utf8"),
    );
    await workflow(steps, act, () => {});
  }
  assert.match(
    await readFile(join(root, "inventory.csv"), "utf8"),
    /"Desk lamp","18","\$32"/,
  );
  assert.match(
    await readFile(join(root, "request.json"), "utf8"),
    /Studio • lamp • pickup/,
  );
  await session.page.setViewportSize({ width: 1160, height: 570 });
  await session.page.screenshot({ path: join(root, "equipment.png") });
  console.log(root);
} finally {
  await computer.close();
}
