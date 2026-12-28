import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, link } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Action, Computer } from "../src/actions.js";
import { native } from "../src/native/index.js";
import { applications } from "../src/apps.js";
import { gate, denied } from "../src/session.js";
import { pendingChecks } from "../src/agent.js";

const context = { app: "Editor", window: "Draft", pid: 2 };
const control = {
  op: "control",
  method: "press",
  target: { ...context, index: 3, role: "button", label: "Format" },
};
const office = {
  op: "office",
  task: {
    kind: "budget",
    rows: [{ item: "Travel", planned: 300, actual: 280 }],
  },
};
const timeline = {
  op: "timeline",
  name: "rough.mlt",
  clips: [{ source: "Take 1.mp4", start: 7, frames: 25 }],
};

test("each launcher has retrievable task instructions and checks", async () => {
  const computer = new Computer();
  for (const app of Object.keys(applications)) {
    const book = await computer.execute(Action.parse({ op: "playbook", app }));
    assert.equal(book.app, app);
    assert.ok(book.steps && book.verify);
  }
});
test("native requests carry arguments as data, never code", async () => {
  for (const platform of ["win32", "linux", "darwin"]) {
    const action = {
      ...control,
      target: { ...control.target, label: '"$(untrusted)"' },
    };
    const result = await native(
      action,
      platform,
      { DISPLAY: ":0" },
      async (exe, args, opts) => {
        assert.ok(!args.join(" ").includes("untrusted"));
        assert.deepEqual(JSON.parse(opts.env.OPENPARROT_REQUEST), action);
        assert.match(exe, /osascript|powershell.exe|python3/);
        return { stdout: '{"dispatched":"press"}' };
      },
    );
    assert.equal(result.dispatched, "press");
  }
  await assert.rejects(
    native(control, "linux", { WAYLAND_DISPLAY: "1" }),
    /X11/,
  );
  await assert.rejects(native(office, "darwin"), /Windows/);
});
test("legacy restrictions also block specialized operations", async () => {
  for (const [op, blocked] of Object.entries({
    control: "point",
    menu: "key",
    inspect: "screen",
    office: "launch",
    render: "load",
    timeline: "create",
    revise: "fill",
    drag: "click",
  }))
    assert.ok(denied(op, [blocked]));
  let ran = false;
  const act = gate(
    {
      execute: () => {
        ran = true;
      },
    },
    () => false,
  );
  for (const action of [
    office,
    timeline,
    control,
    { op: "menu", context, path: ["View"], press: false },
  ])
    await assert.rejects(act(action), /denied/);
  assert.equal(ran, false);
});
test("draft and control requests require exact data", () => {
  for (const action of [
    office,
    control,
    {
      op: "office",
      task: { kind: "deck", slides: [{ title: "Summary", body: "Draft" }] },
    },
    {
      op: "office",
      task: {
        kind: "report",
        title: "Review",
        sections: [{ heading: "Scope", body: "Draft" }],
      },
    },
  ])
    assert.deepEqual(Action.parse(action), action);
  for (const action of [
    { ...office, save: true },
    { ...control, method: "execute" },
    { ...control, target: { ...control.target, pid: 0 } },
    { ...timeline, name: "../out.mlt" },
    {
      ...timeline,
      clips: [{ source: "http://site/a.mp4", start: 1, frames: 5 }],
    },
  ])
    assert.ok(!Action.safeParse(action).success);
});
test("project preserves cut order and refuses linked sources or overwrite", async () => {
  const dir = await mkdtemp(join(tmpdir(), "timeline-test-"));
  const computer = new Computer(dir);
  const source = join(dir, "Take 1.mp4");
  await writeFile(source, "fixture");
  const result = await computer.execute(Action.parse(timeline));
  assert.equal(result.seconds, 1);
  assert.match(
    await readFile(join(dir, timeline.name), "utf8"),
    /in="7" out="31"/,
  );
  await assert.rejects(computer.execute(timeline), /EEXIST/);
  await link(source, join(dir, "alias.mp4"));
  await assert.rejects(computer.execute(timeline), /regular/);
});
test("agent needs fresh evidence after native actions and project creation", () => {
  const history = [control, timeline, office].map((action) => ({
    action,
    result: "ok",
  }));
  assert.equal(pendingChecks(history).length, 2);
  history.push({
    action: { op: "inspect" },
    result: { error: "Focus changed" },
  });
  assert.equal(pendingChecks(history).length, 2);
  history.push(
    { action: { op: "screen" }, result: "captured" },
    { action: { op: "load", name: timeline.name }, result: "project" },
  );
  assert.deepEqual(pendingChecks(history), []);
});
