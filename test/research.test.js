import test from "node:test";
import assert from "node:assert/strict";
import { compare, report } from "../extension/research.js";
import { csv } from "../extension/page.js";
test("comparison ignores layout changes but counts duplicate lines", () => {
  assert.deepEqual(compare("Red  lamp\nBlue\nBlue", "Blue\nRed lamp\nGreen"), {
    added: ["Green"],
    removed: ["Blue"],
  });
  assert.deepEqual(compare("abc\r\n", "  abc"), { added: [], removed: [] });
});
test("source exports retain provenance and escape spreadsheet formulas", () => {
  const note = {
    title: "Guide",
    url: "https://example.com",
    text: "=1+1",
    time: "noon",
  };
  assert.match(report([note]), /Guide\nhttps:\/\/example.com\nnoon\n\n=1\+1/);
  assert.equal(csv([[note.text, 'a"b']]), '"\'=1+1","a""b"');
});
import { brief } from "../extension/research.js";
test("brief uses original source and rejects invented citations", () => {
  const notes = [
    { text: "An exact passage.", title: "Source", url: "https://example.com" },
  ];
  const item = { claim: "Finding", source: 1, quote: "exact passage" };
  assert.match(brief([item], notes), /https:\/\/example.com/);
  for (const change of [{ source: 2 }, { quote: "fabricated" }, { quote: "" }])
    assert.throws(() => brief([{ ...item, ...change }], notes), /excerpt/);
});
