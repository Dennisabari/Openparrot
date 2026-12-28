// Run only the checked-in fixture examples in an isolated browser and temp folder.
import { inspect } from "../extension/page.js";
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
          "drag",
          "revise",
          "fill",
          "select",
          "check",
          "expect",
          "create",
          "table",
          "scorecard",
          "load",
        ].includes(action.op);
  });
  for (const file of ["inventory", "draft", "scorecard"]) {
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
  const report = await readFile(join(root, "scorecard.csv"), "utf8");
  assert.match(report, /"Team","Studio","pass"/);
  assert.match(report, /"Collection method","pickup","text mismatch"/);
  const checks = ["#missing", "input", "[", "output"].map((selector) => ({
    selector,
    label: "test",
    contains: "Studio",
  }));
  const result = await act({ op: "scorecard", checks });
  assert.equal(result.passed, 1);
  assert.deepEqual(
    result.rows.slice(1).map((row) => row[2]),
    ["missing", "ambiguous", "invalid selector", "pass"],
  );
  await act({ op: "check", selector: "#pickup", checked: true });
  const fixed = await act({
    op: "scorecard",
    checks: [{ label: "Collection", selector: "output", contains: "pickup" }],
  });
  assert.equal(fixed.passed, 1);
  await session.page.setViewportSize({ width: 1160, height: 570 });
  await session.page.screenshot({ path: join(root, "equipment.png") });
  const page = session.page;
  await page.setContent(
    '<div contenteditable="true" id="doc">Prior</div><div aria-label="Reply" contenteditable="true"><br></div><div draggable="true" id="card">Fix sync</div><section style="height:100px" id="done" ondragover="event.preventDefault()" ondrop="this.append(document.querySelector(\'#card\'))">Done</section>',
  );
  await assert.rejects(
    act({ op: "revise", selector: "#doc", before: "stale", value: "Broken" }),
    /changed/,
  );
  await act({
    op: "revise",
    selector: "#doc",
    before: "Prior",
    value: "Reviewed",
  });
  assert.equal(await page.innerText("#doc"), "Reviewed");
  await act({ op: "drag", selector: "#card", destination: "#done" });
  await act({ op: "expect", selector: "#done", contains: "Fix sync" });
  const invoke = (mode, request) =>
    page.evaluate(
      ({ mode, request }) =>
        window.inspectFixture(mode, request, location.href),
      { mode, request },
    );
  await page.addScriptTag({
    content: "window.inspectFixture=" + inspect.toString(),
  });
  const { targets, snapshotId } = await invoke("snapshot");
  assert.equal(targets.length, 1);
  assert.equal(targets[0].type, "blank-editor");
  const req = {
    snapshotId,
    target: targets[0],
    id: 0,
    value: "Draft for review",
  };
  assert.equal((await invoke("fill", req)).verified, true);
  assert.equal(await page.innerText("[aria-label=Reply]"), req.value);
  assert.equal((await invoke("fill", req)).stale, true);
  console.log(
    "Verified stale edit rejection, draft insertion and card movement",
    root,
  );
} finally {
  await computer.close();
}
