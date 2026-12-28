import test from "node:test";
import assert from "node:assert/strict";
import { serialize, workflow } from "../src/workflow.js";
test("spreadsheet export quotes delimiters and guards formula prefixes", () => {
  assert.equal(
    serialize({ rows: [["a,b", '"x"', " =1", "line\nbreak"]] }, "csv"),
    `"a,b","""x""","' =1","line\nbreak"`,
  );
});
test("a save requires a distinct approved write and denial stops the workflow", async () => {
  const actions = [];
  await assert.rejects(
    workflow(
      [
        { op: "links" },
        { op: "save", name: "out.csv", format: "csv" },
        { op: "screen" },
      ],
      async (a) => {
        actions.push(a);
        if (a.op === "create") throw Error("denied");
        return { rows: [["sample", "https://example.com"]] };
      },
      () => {},
    ),
    /denied/,
  );
  assert.deepEqual(actions, [
    { op: "links" },
    {
      op: "create",
      name: "out.csv",
      content: '"sample","https://example.com"',
    },
  ]);
});
test("reject a malformed workflow before the first action", async () => {
  await assert.rejects(
    workflow([{ op: "read" }, { op: "unknown" }], assert.fail),
    /Invalid/,
  );
});
