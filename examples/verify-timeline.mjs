// Use two synthetic clips so a swapped cut or incorrect duration fails visibly.
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { Computer, Action } from "../src/actions.js";
const cwd = await mkdtemp(join(tmpdir(), "parrot-cuts-"));
const ffmpeg = process.env.FFMPEG || "ffmpeg";
const run = (exe, args) => execFileSync(exe, args, { cwd, timeout: 30000 });
for (const color of ["red", "blue"])
  run(ffmpeg, [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=c=" + color + ":s=320x180:r=25:d=2",
    "-c:v",
    "mpeg4",
    color + ".mp4",
  ]);
const project = Action.parse({
  op: "timeline",
  name: "review.mlt",
  clips: [
    { source: "blue.mp4", start: 8, frames: 15 },
    { source: "red.mp4", start: 3, frames: 10 },
  ],
});
const computer = new Computer(cwd);
const result = await computer.execute(project);
assert.equal(result.frames, 25);
await computer.execute(
  Action.parse({ ...project, op: "render", name: "preview.mp4" }),
);
const pixels = run(ffmpeg, [
  "-v",
  "error",
  "-i",
  "preview.mp4",
  "-vf",
  "scale=1:1",
  "-pix_fmt",
  "rgb24",
  "-f",
  "rawvideo",
  "-",
]);
assert.equal(pixels.length, 75);
for (let i = 0; i < 25; i++)
  assert.ok(pixels[3 * i + (i < 15 ? 2 : 0)] > 180, "unexpected color at " + i);
console.log("Verified all 25 frames", cwd);
