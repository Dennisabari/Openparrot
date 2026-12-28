import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { constants } from "node:fs";
import {
  copyFile,
  mkdtemp,
  rm,
  lstat,
  writeFile,
  readFile,
} from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { z } from "zod";

// Fixed 25 fps. No URLs, arbitrary MLT services, filters or external XML.
export const clip = z.strictObject({
  source: z
    .string()
    .regex(/^[a-zA-Z0-9_-][a-zA-Z0-9 _-]{0,95}\.(mp4|mov|mkv|webm)$/i),
  start: z.number().int().min(0).max(2160000),
  frames: z.number().int().min(1).max(90000),
});

export async function timeline(root, action) {
  if (!(await lstat(root)).isDirectory())
    throw Error("Expected workspace directory");
  const prefix = action.op === "render" ? "../" : "";
  let frames = 0;
  const producers = [],
    entries = [];
  for (const [i, c] of action.clips.entries()) {
    const stat = await lstat(join(root, c.source));
    if (!stat.isFile() || stat.nlink !== 1 || !stat.size)
      throw Error("Expected a regular local media file");
    const last = c.start + c.frames - 1;
    producers.push(
      `<producer id="clip${i}"><property name="mlt_service">avformat</property><property name="resource">${prefix}${c.source}</property></producer>`,
    );
    entries.push(`<entry producer="clip${i}" in="${c.start}" out="${last}"/>`);
    frames += c.frames;
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<mlt LC_NUMERIC="C" producer="main">
<profile width="1920" height="1080" progressive="1" frame_rate_num="25" frame_rate_den="1" sample_aspect_num="1" sample_aspect_den="1" display_aspect_num="16" display_aspect_den="9"/>
${producers.join("\n")}
<playlist id="main_bin"><property name="xml_retain">1</property>${entries.join("")}</playlist>
<producer id="black"><property name="resource">black</property><property name="mlt_service">color</property></producer>
<playlist id="background"><entry producer="black" in="0" out="${frames - 1}"/></playlist>
<playlist id="video"><property name="shotcut:video">1</property><property name="shotcut:name">V1</property>
${entries.join("\n")}
</playlist>
<tractor id="main" in="0" out="${frames - 1}"><property name="shotcut">1</property><track producer="background"/><track producer="video"/></tractor>
</mlt>\n`;
  if (action.op === "render") {
    // Rebuild from permitted inputs. Never ask melt to execute a supplied project.
    const melt = process.env.PARROT_MELT;
    if (!melt || !isAbsolute(melt))
      throw Error(
        "Set PARROT_MELT to the absolute path of a trusted melt executable",
      );
    if (frames > 7500)
      throw Error("Silent previews are limited to five minutes");
    const dir = await mkdtemp(join(root, ".render-"));
    try {
      await writeFile(join(dir, "cut.mlt"), xml, { flag: "wx", mode: 0o600 });
      await promisify(execFile)(
        melt,
        [
          "cut.mlt",
          "-consumer",
          "avformat:preview.mp4",
          "vcodec=mpeg4",
          "an=1",
          "real_time=-1",
        ],
        { cwd: dir, timeout: 300000, windowsHide: true },
      );
      const output = join(dir, "preview.mp4");
      const bytes = (await lstat(output)).size;
      if (!bytes) throw Error("Empty render");
      await copyFile(output, join(root, action.name), constants.COPYFILE_EXCL);
      return { silentPreview: action.name, bytes, requestedFrames: frames };
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
  const file = join(root, action.name);
  await writeFile(file, xml, { flag: "wx", mode: 0o600 });
  if ((await readFile(file, "utf8")) !== xml)
    throw Error("Project readback failed");
  return {
    project: action.name,
    frames,
    seconds: frames / 25,
    clips: entries.length,
    check: "Review source lengths and cuts in Shotcut before export.",
  };
}
