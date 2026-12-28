// Capture real extension UI against fictional release notes. All requests
// to the provider are intercepted. No credentials or live sites are needed.
import { chromium } from "playwright-core";
import { mkdtemp, cp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const dir = await mkdtemp(join(tmpdir(), "folio-docs-"));
const ext = join(dir, "extension");
await cp("extension", ext, { recursive: true });
const path = join(ext, "manifest.json");
const manifest = JSON.parse(await readFile(path));
manifest.host_permissions = [
  "https://folio.test/*",
  "https://api.openai.com/*",
];
await writeFile(path, JSON.stringify(manifest));
const ctx = await chromium.launchPersistentContext(join(dir, "profile"), {
  channel: "chromium",
  headless: true,
  chromiumSandbox: true,
  viewport: { width: 380, height: 780 },
  args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
});
try {
  const worker =
    ctx.serviceWorkers()[0] || (await ctx.waitForEvent("serviceworker"));
  const panel = await ctx.newPage();
  panel.setDefaultTimeout(5000);
  await panel.goto(new URL("panel.html", worker.url()).href);
  const click = (t) => panel.getByText(t, { exact: true }).click();
  const capture = async (file) => {
    await panel.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo(0, 0);
    });
    await panel.screenshot({ path: join(dir, file + ".png"), fullPage: true });
  };
  const start = async (name) => {
    await panel.getByText(name).click();
    await click("Read page");
  };
  const a = "Build 2.4.0 retained the edit after switching documents.";
  const b = "Build 2.4.1 lost the edit despite displaying a saved message.";
  const site = await ctx.newPage();
  await ctx.route("https://folio.test/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<title>Folio QA · Editor tests</title>
<h1>Editor regression</h1><p id="note">${a}</p>
<table><caption>Release checks</caption><tr><th>Build</th><th>Autosave</th><th>Decision</th></tr>
<tr><td>2.4.0</td><td>Pass</td><td>Baseline</td></tr><tr><td>2.4.1</td><td>Fail</td><td>Hold</td></tr></table>
<table><caption>Customer reports</caption><tr><td>Data loss</td><td>3 reports</td></tr></table>
<label>Issue title<input required></label><label>Priority<select required><option>P0</option></select></label>
<label>Reproduction steps<textarea required></textarea></label>`,
    }),
  );
  await site.goto("https://folio.test/editor");
  await site.bringToFront();
  await panel.waitForSelector("#tab:not(.off)");
  await capture("home");
  await panel.click("#library");
  await panel.getByText("Video captions").waitFor();
  await capture("skills");
  await click("Home");
  await click("Spreadsheet lab");
  await click("Use sample data");
  await panel.getByLabel("Group by").selectOption("Team");
  await panel.getByLabel("Filter column").selectOption("Status");
  await panel.getByPlaceholder("Exact value to include").fill("Fail");
  await click("Calculate");
  await panel.getByText(/Editor  \|  2/).waitFor();
  await capture("sheet");
  await click("Home");
  await start("Export a table");
  await panel.getByText(/1\. Release checks/).waitFor();
  await capture("picker");
  await panel.getByText(/1\. Release checks/).click();
  await panel.getByText("Download table.csv").waitFor();
  await capture("export");
  await click("New task");
  await start("Form checklist");
  await panel.getByText("Download fields.csv").waitFor();
  await capture("fields");
  await click("New task");
  await start("Compare page changes");
  await click("Save for comparison");
  await click("Home");
  await site
    .locator("#note")
    .evaluate((node, txt) => (node.textContent = txt), b);
  await start("Compare page changes");
  await panel.getByText(/1 added • 1 removed/).waitFor();
  await capture("changes");
  await click("New task");
  await panel.evaluate(async () => {
    const id = (await chrome.windows.getCurrent()).id;
    await chrome.storage.session.set({
      ["parrot" + id]: {
        config: { provider: "OpenAI", model: "test", key: "fake" },
      },
    });
  });
  await panel.route("https://api.openai.com/**", (route) =>
    route.fulfill({
      json: {
        choices: [
          {
            message: {
              content: JSON.stringify({
                findings: [
                  {
                    claim: "The baseline preserved the edit.",
                    source: 1,
                    quote: a,
                  },
                  {
                    claim:
                      "The candidate displayed a misleading save confirmation.",
                    source: 2,
                    quote: b,
                  },
                ],
              }),
            },
          },
        ],
      },
    }),
  );
  await panel.reload();
  await panel.getByText("Research notebook").click();
  for (const [version, txt] of [
    ["2.4.0", a],
    ["2.4.1", b],
  ]) {
    await site.goto("https://folio.test/build/" + version);
    await site.evaluate(
      ({ version, txt }) => {
        document.title = "Folio QA · " + version;
        const el = document.querySelector("#note");
        el.textContent = txt;
        window.getSelection().selectAllChildren(el);
      },
      { version, txt },
    );
    await click("Save a quote");
    await click("Read page");
    await panel.getByText(txt, { exact: true }).waitFor();
  }
  await capture("notebook");
  await click("Compare sources with AI");
  await panel.fill("textarea", "How did autosave change between builds?");
  await click("Review sources");
  await click("Send once");
  await panel.getByText("Download brief.txt").waitFor();
  assert.match(await panel.innerText("main"), /2.4.1 lost/);
  await capture("brief");
  console.log(dir);
} finally {
  await ctx.close();
}
