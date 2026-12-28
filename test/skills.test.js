import test from "node:test";
import assert from "node:assert/strict";
import { Action } from "../src/actions.js";
import { pendingChecks, agent } from "../src/agent.js";
import { installedApps, launchSpec, applications } from "../src/apps.js";
import { dispatch } from "../src/desktop.js";
import { MockLanguageModelV3 } from "ai/test";
import { connect } from "../src/session.js";
import { calendar, subtitles, suggested, skills } from "../extension/skills.js";
import { analyze, pastedTable } from "../extension/analysis.js";
import { validatePlan } from "../extension/planner.js";
test("app launcher accepts fixed ids, never paths or custom arguments", () => {
  for (const id of Object.keys(applications))
    assert.ok(Action.safeParse({ op: "launch", app: id }).success);
  for (const input of [
    { app: "/bin/sh" },
    { app: "chrome", args: ["--anything"] },
    { app: "constructor" },
  ])
    assert.ok(!Action.safeParse({ op: "launch", ...input }).success);
  assert.deepEqual(launchSpec("resolve", "darwin"), [
    "/usr/bin/open",
    ["-a", "DaVinci Resolve"],
  ]);
  assert.deepEqual(
    launchSpec("shotcut", "linux", {}, () => true),
    ["/usr/bin/shotcut", []],
  );
  assert.match(
    launchSpec("word", "win32", { ProgramFiles: "Office" }, () => true)[0],
    /WINWORD.EXE$/,
  );
  assert.ok(
    installedApps(
      "darwin",
      {},
      (path) => path === "/Applications/Notion.app",
    ).includes("notion"),
  );
});
test("shortcuts use platform-specific key conventions", async () => {
  for (const name of ["save", "find", "undo"]) {
    for (const platform of ["win32", "darwin", "linux"]) {
      const cmd = await dispatch(
        { op: "shortcut", name },
        platform,
        { DISPLAY: ":0" },
        (...args) => args,
      );
      assert.match(
        JSON.stringify(cmd),
        /PARROT_INPUT|using command down|ctrl\+/,
      );
    }
  }
});
test("spreadsheet analysis groups, filters, and reports malformed rows", () => {
  const rows = pastedTable(
    "Team\tHours\tStatus\r\nA\t3.5\tFail\nA\t2\tfail\nB\t4\tPass\nB\t$20\tFail\nA\t4",
  );
  const result = analyze(rows, {
    group: "Team",
    column: "Hours",
    filter: { column: "Status", equals: "fail" },
    metric: "sum",
  });
  assert.deepEqual(result.rows[1], ["A", "5.5", "2"]);
  assert.equal(result.excluded, 1);
  assert.deepEqual(result.skipped, [5, 6]);
  assert.throws(
    () =>
      analyze(
        [
          ["X", "X"],
          ["1", "1"],
        ],
        { metric: "max", column: "X" },
      ),
    /ambiguous/,
  );
  assert.deepEqual(pastedTable('Title\tNotes\n"One"\t"two\nlines"')[1], [
    "One",
    "two\nlines",
  ]);
});
test("calendar files preserve offset, escape delimiters and block injected fields", () => {
  const event = {
    title: "Team, review",
    start: "2027-06-03T09:00+02:00",
    end: "2027-06-03T10:00+02:00",
  };
  const file = calendar(event);
  assert.ok(file.includes("SUMMARY:Team\\, review"));
  assert.match(file, /DTSTART:20270603T070000Z/);
  for (const change of [
    { title: "abc\nATTENDEE:bad" },
    { end: event.start },
    { start: "2027-02-30T09:00Z" },
  ])
    assert.throws(() => calendar({ ...event, ...change }));
});
test("captions format milliseconds and stop on overlap", () => {
  const cue = { start: 500, end: 3200, text: "Sample" };
  assert.match(subtitles([cue]), /00:00:00,500 --> 00:00:03,200/);
  assert.throws(() => subtitles([cue, cue]));
});
test("app suggestions match domains and actions must fit the observed control", () => {
  assert.equal(
    skills[suggested("https://docs.google.com/spreadsheets/d/123")][0],
    "Spreadsheet analysis",
  );
  assert.equal(skills[suggested("https://github.com/a/b")][0], "Issue triage");
  const page = {
    targets: [{ tag: "SELECT", options: [{ value: "yes" }] }],
    text: "Ready",
  };
  assert.throws(() =>
    validatePlan({ op: "answer", text: "Done", evidence: ["Saved"] }, page),
  );
  assert.throws(() => validatePlan({ op: "select", id: 0, value: "no" }, page));
  assert.equal(
    validatePlan({ op: "select", id: 0, value: "yes" }, page).value,
    "yes",
  );
});
test("a browser read cannot clear outstanding file or desktop checks", () => {
  const history = [
    { action: { op: "edit", name: "task" } },
    { action: { op: "launch" } },
    { action: { op: "click" } },
    { action: { op: "read" }, result: "done" },
  ];
  assert.equal(pendingChecks(history).length, 2);
});
test("agent requests an observation after premature completion", async () => {
  const db = connect(":memory:");
  const responses = [
    { op: "fill", selector: "#subject", value: "Report" },
    { done: "premature" },
    { op: "read" },
    { done: "Observed" },
  ];
  const model = new MockLanguageModelV3({
    doGenerate: async () => ({
      content: [{ type: "text", text: JSON.stringify(responses.shift()) }],
      finishReason: { unified: "stop" },
      usage: { inputTokens: {}, outputTokens: {} },
      warnings: [],
    }),
  });
  const seen = [];
  await agent(
    db,
    async (a) => {
      seen.push(a.op);
      return "Report";
    },
    model,
    "Fill subject",
  );
  assert.deepEqual(seen, ["fill", "read"]);
  assert.equal(responses.length, 0);
  db.close();
});
test("packaged apps use fixed launchers and require installation markers", () => {
  const has = (path) =>
    path
      .replaceAll("\\", "/")
      .endsWith("app/org.libreoffice.LibreOffice/current/active") ||
    path === "/usr/bin/flatpak";
  assert.deepEqual(launchSpec("calc", "linux", {}, has), [
    "/usr/bin/flatpak",
    ["run", "org.libreoffice.LibreOffice", "--calc"],
  ]);
  assert.throws(() =>
    launchSpec("teams", "win32", { LOCALAPPDATA: "local" }, () => false),
  );
  assert.match(
    launchSpec("teams", "win32", { LOCALAPPDATA: "local" }, () => true)[1][0],
    /^shell:AppsFolder\\MSTeams_/,
  );
  assert.throws(() => launchSpec("kate", "darwin"));
  assert.throws(() => launchSpec("safari", "linux"));
});
