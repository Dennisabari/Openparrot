import { playbook } from "./playbooks.js";
import { target, officeTask, foreground, native } from "./native/index.js";
import { clip, timeline } from "./timeline.js";
import { applications, launchApp, installedApps } from "./apps.js";
import { analyze } from "../extension/analysis.js";
import { criteria, scorecard } from "./scorecard.js";
import { desktop } from "./desktop.js";
import { z } from "zod";
import { chromium } from "playwright-core";
import {
  lstat,
  readFile,
  readdir,
  writeFile,
  link,
  unlink,
  mkdir,
} from "node:fs/promises";
import { join } from "node:path";

const text = z.string().min(1).max(12000);
export const name = z
  .string()
  .regex(/^[\p{L}\p{N}_-][\p{L}\p{N} ._-]{0,119}$/u);
const action = (op, fields = {}) =>
  z.strictObject({ op: z.literal(op), ...fields });
const coordinate = z.number().int().nonnegative();

export const Action = z.discriminatedUnion("op", [
  action("open", { url: z.url({ protocol: /^https?$/ }) }),
  action("read"),
  action("apps"),
  action("playbook", { app: z.enum(Object.keys(applications)) }),
  action("inspect"),
  action("menu", {
    context: target.pick({ pid: true, app: true, window: true }),
    path: z.array(z.string().min(1).max(120)).min(1).max(4),
    press: z.boolean(),
  }),
  action("control", { target, method: z.enum(["press", "focus"]) }),
  action("office", { task: officeTask }),
  action("render", {
    name: name.regex(/\.mp4$/i),
    clips: z.array(clip).min(1).max(40),
  }),
  action("timeline", {
    name: name.regex(/\.mlt$/i),
    clips: z.array(clip).min(1).max(40),
  }),
  action("drag", { selector: text, destination: text }),
  action("revise", {
    selector: text,
    before: z.string().max(12000),
    value: text,
  }),
  action("shortcut", {
    name: z.enum([
      "find",
      "save",
      "undo",
      "bold",
      "italic",
      "newTab",
      "addressBar",
      "selectAll",
      "zoomIn",
      "zoomOut",
    ]),
  }),
  action("launch", { app: z.enum(Object.keys(applications)) }),
  action("analyze", {
    selector: text,
    metric: z.enum(["count", "unique", "sum", "average", "min", "max"]),
    column: text.optional(),
    group: text.optional(),
    filter: z.strictObject({ column: text, equals: text }).optional(),
  }),
  action("scorecard", { checks: criteria }),
  action("links"),
  action("table", { selector: text }),
  action("expect", { selector: text, contains: text }),
  action("select", { selector: text, value: text }),
  action("check", { selector: text, checked: z.boolean() }),
  action("click", { selector: text }),
  action("fill", { selector: text, value: text }),
  action("list"),
  action("load", { name }),
  action("create", { name, content: text }),
  action("edit", { name, find: text, replacement: text }),
  action("move", { name, to: name }),
  action("screen"),
  action("point", { x: coordinate, y: coordinate }),
  action("type", { value: text }),
  action("key", {
    key: z.enum([
      "Enter",
      "Tab",
      "Escape",
      "Backspace",
      "Down",
      "Up",
      "Left",
      "Right",
      "Space",
      "Home",
      "End",
    ]),
  }),
]);

export async function launch(headless = false) {
  const executablePath = process.env.PARROT_CHROME;
  const browser = await chromium.launch({
    headless,
    chromiumSandbox: true,
    ...(executablePath ? { executablePath } : { channel: "chrome" }),
  });
  const page = await browser.newPage({
    acceptDownloads: false,
    permissions: [],
  });
  page.setDefaultTimeout(8000);
  return { browser, page };
}

// File names are single path components. Never follow an existing symlink or
// overwrite a destination. A failed unlink can leave both names intact.
async function files(root, a) {
  await mkdir(root, { recursive: true });
  if (!(await lstat(root)).isDirectory())
    throw Error("Expected a workspace directory");
  if (a.op === "list") return (await readdir(root)).slice(0, 200);
  const file = join(root, a.name);
  if (a.op === "create") {
    await writeFile(file, a.content, { flag: "wx", mode: 0o600 });
    return a.name;
  }
  const stat = await lstat(file);
  if (!stat.isFile() || stat.nlink !== 1)
    throw Error("Expected a regular, unlinked file");
  if (["load", "edit"].includes(a.op)) {
    if (stat.size > 64000) throw Error("File exceeds 64 KB");
    const content = new TextDecoder("utf-8", { fatal: true }).decode(
      await readFile(file),
    );
    if (a.op === "load") return content;
    if (
      content.indexOf(a.find) < 0 ||
      content.indexOf(a.find) !== content.lastIndexOf(a.find)
    )
      throw Error("Expected exactly one matching passage");
    const backup = join(root, a.name + ".bak");
    await writeFile(backup, content, { flag: "wx", mode: 0o600 });
    await writeFile(
      file,
      content.replace(a.find, () => a.replacement),
    );
    return { edited: a.name, backup: a.name + ".bak" };
  }
  await link(file, join(root, a.to));
  await unlink(file);
  return a.to;
}

export class Computer {
  constructor(root, session) {
    this.root = root;
    this.session = session;
  }
  async close() {
    await this.session?.browser.close();
  }

  async execute(a) {
    if (a.op === "playbook") return playbook(a.app);
    if (a.op === "menu" && process.platform !== "darwin")
      throw Error("Menu paths require macOS");
    if (a.op === "menu" || a.op === "inspect" || a.op === "control")
      return foreground(a);
    if (a.op === "office") return native(a);
    if (a.op === "timeline" || a.op === "render") return timeline(this.root, a);
    if (a.op === "apps") return installedApps();
    if (a.op === "launch") return launchApp(a.app);
    if (["list", "load", "edit", "create", "move"].includes(a.op))
      return files(this.root, a);
    if (["screen", "point", "type", "key", "shortcut"].includes(a.op))
      return desktop(a);
    this.session ??= await launch(process.env.PARROT_HEADLESS === "1");
    const { page } = this.session;
    switch (a.op) {
      case "drag":
        await page.locator(a.selector).dragTo(page.locator(a.destination));
        break;
      case "revise": {
        const editor = await page.locator(a.selector).elementHandle();
        if ((await page.locator(a.selector).count()) !== 1)
          throw Error("Expected one editor");
        const actual = await editor.evaluate((el) => {
          if (
            !el.isContentEditable ||
            !el.hasAttribute("contenteditable") ||
            el.querySelector(":not(br)")
          )
            throw Error("Expected a plain editable block");
          return el.innerText;
        });
        if (actual !== a.before) throw Error("Editor changed. Read again.");
        await editor.fill(a.value);
        if ((await editor.innerText()) !== a.value)
          throw Error("Edit uncertain. Check the document.");
        return { verified: true, url: page.url() };
      }
      case "open":
        await page.goto(a.url, { waitUntil: "domcontentloaded" });
        break;
      case "click":
        await page.locator(a.selector).click();
        break;
      case "fill":
        await page.locator(a.selector).fill(a.value);
        break;
      case "links":
        return {
          url: page.url(),
          rows: await page.locator("a[href]").evaluateAll((anchors) =>
            anchors
              .filter((a) => /^https?:$/.test(a.protocol))
              .slice(0, 100)
              .map((a) => [
                a.innerText?.trim().slice(0, 200) ?? "",
                a.href.slice(0, 2048),
              ]),
          ),
        };
      case "analyze": {
        const { selector, op, ...query } = a;
        const table = await this.execute({ op: "table", selector });
        return { url: table.url, ...analyze(table.rows, query) };
      }
      case "table":
        return {
          url: page.url(),
          rows: await page.locator(a.selector).evaluate((table) => {
            if (!(table instanceof HTMLTableElement))
              throw Error("Select one HTML table");
            if (table.rows.length > 200) throw Error("Table exceeds 200 rows");
            const rows = Array.from(table.rows, (row) =>
              Array.from(row.cells, (c) => c.innerText.trim()),
            );
            if (JSON.stringify(rows).length > 64000)
              throw Error("Table exceeds 64000 characters");
            return rows;
          }),
        };
      case "scorecard":
        return scorecard(page, a.checks);
      case "expect":
        await page.locator(a.selector).waitFor({ state: "visible" });
        if (!(await page.locator(a.selector).innerText()).includes(a.contains))
          throw Error("Expected text missing");
        return "Verified";
      case "select":
        await page.locator(a.selector).selectOption({ value: a.value });
        break;
      case "check":
        await page.locator(a.selector).setChecked(a.checked);
        break;
      case "read":
        return {
          url: page.url(),
          tree: (await page.locator("body").ariaSnapshot()).slice(0, 12000),
        };
      default:
        throw Error("Unknown action");
    }
    return page.url();
  }
}
