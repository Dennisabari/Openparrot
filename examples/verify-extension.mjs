import { chromium } from "playwright-core";
import { mkdtemp, cp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const temp = await mkdtemp(join(tmpdir(), "op-chrome-"));
const path = join(temp, "extension");
await cp("extension", path, { recursive: true });
const manifest = JSON.parse(await readFile(join(path, "manifest.json")));
assert.ok(!manifest.host_permissions);
assert.deepEqual(manifest.permissions, [
  "activeTab",
  "scripting",
  "sidePanel",
  "storage",
]);
// Stand in for clicking the Chrome toolbar icon on the isolated fixture.
manifest.host_permissions = ["http://127.0.0.1/*", "https://api.openai.com/*"];
await writeFile(join(path, "manifest.json"), JSON.stringify(manifest));
const ctx = await chromium.launchPersistentContext(join(temp, "profile"), {
  channel: "chromium",
  headless: true,
  chromiumSandbox: true,
  viewport: { width: 380, height: 780 },
  args: ["--disable-extensions-except=" + path, "--load-extension=" + path],
});
let panelRef;
try {
  const worker =
    ctx.serviceWorkers()[0] ||
    (await ctx.waitForEvent("serviceworker", { timeout: 12000 }));
  const panel = (panelRef = await ctx.newPage());
  panel.on("pageerror", (err) => console.error(err));
  panel.setDefaultTimeout(4000);
  await panel.goto(new URL("panel.html", worker.url()).href);
  const click = (txt) => panel.getByText(txt, { exact: true }).click();
  const shot = async (file) =>
    panel.screenshot({ path: join(temp, file + ".png") });
  console.log(temp);
  await panel.waitForSelector("#demo");
  await panel.evaluate(() => document.fonts.ready);
  await shot("home");
  const [lab] = await Promise.all([
    ctx.waitForEvent("page"),
    click("Try the demo"),
  ]);
  await lab.setViewportSize({ width: 1260, height: 880 });
  await lab.waitForSelector(".record");
  await lab.screenshot({ path: join(temp, "inbox.png") });
  for (const approve of [false, true]) {
    await lab.click("#start");
    await lab.click("#pause");
    await lab.click("#pause");
    await lab.waitForSelector(".fail");
    await lab.screenshot({ path: join(temp, "test.png") });
    await lab.getByText("Create sample issue", { exact: true }).waitFor();
    await lab.screenshot({ path: join(temp, "ticket.png") });
    await lab
      .getByText(approve ? "Create sample issue" : "Decline", { exact: true })
      .click();
    assert.equal(await lab.innerText("#count"), approve ? "1" : "0");
    const [log] = await Promise.all([
      lab.waitForEvent("download"),
      lab.getByText("Download report").click(),
    ]);
    assert.match(
      await readFile(await log.path(), "utf8"),
      approve ? /FOL-109 created/ : /Draft declined/,
    );
    if (!approve) await lab.reload();
  }
  await lab.close();
  await panel.click("#settings");
  await panel.locator("select").selectOption("Gemini");
  await click("Home");
  const site = await ctx.newPage();
  const html = await readFile("examples/inventory.html", "utf8");
  await site.route("**/*", (r) =>
    r.fulfill({ contentType: "text/html", body: html }),
  );
  await site.goto("http://127.0.0.1:8181/");
  await site.bringToFront();
  await panel.waitForSelector("#tab:not(.off)");
  await shot("connected");
  await panel.getByText("Export a table").click();
  await click("Read page");
  await panel.getByText(/Desk lamp/).waitFor();
  await shot("export");
  console.log("Demo, denial, history, settings and CSV passed");
  const readTool = async (name) => {
    await panel.getByText(name).click();
    await click("Read page");
  };
  await click("New task");
  await site.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      "<table><caption>Shipping</caption><tr><td>Standard</td><td>$7</td></tr></table>",
    );
    document.querySelector("#team").required = true;
  });
  await readTool("Export a table");
  await panel.getByText(/2\. Shipping/).click();
  await panel.getByText(/Standard/).waitFor();
  await click("New task");
  await readTool("Form checklist");
  await panel.getByText(/"Team","text","Required"/).waitFor();
  await click("New task");
  await readTool("Compare page changes");
  await click("Save for comparison");
  await click("Home");
  await site.evaluate(
    () => (document.querySelector("caption").textContent = "Express delivery"),
  );
  await readTool("Compare page changes");
  await panel.getByText(/1 added • 1 removed/).waitFor();
  await shot("changes");
  await click("New task");
  await site.evaluate(() =>
    window.getSelection().selectAllChildren(document.querySelector("h1")),
  );
  await panel.getByText("Research notebook").click();
  await click("Save a quote");
  await click("Read page");
  await panel.getByText("Download sources.csv").waitFor();
  await shot("notebook");
  const [download] = await Promise.all([
    panel.waitForEvent("download"),
    click("Download sources.csv"),
  ]);
  assert.match(await readFile(await download.path(), "utf8"), /Equipment desk/);
  await click("Remove quote");
  await click("Home");
  console.log(
    "Table selection, field checklist, page comparison and quote download passed",
  );
  await panel.evaluate(async () => {
    const id = (await chrome.windows.getCurrent()).id;
    await chrome.storage.session.set({
      ["parrot" + id]: {
        config: { provider: "OpenAI", model: "test", key: "fake" },
      },
    });
  });
  await panel.route("https://api.openai.com/**", async (route) => {
    const body = route.request().postDataJSON();
    const { page, sources } = JSON.parse(body.messages[1].content);
    if (sources)
      return route.fulfill({
        json: {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  findings: [
                    { claim: "Test", quote: sources[0].text, source: 1 },
                  ],
                }),
              },
            },
          ],
        },
      });
    const id = page.targets.find((item) => item.label === "Team").id;
    await route.fulfill({
      json: {
        choices: [
          {
            message: {
              content: JSON.stringify({ op: "fill", id, value: "Studio" }),
            },
          },
        ],
      },
    });
  });
  await panel.reload();
  await panel.getByText("Research notebook").click();
  for (const selector of ["h1", "caption"]) {
    await site.evaluate(
      (s) => window.getSelection().selectAllChildren(document.querySelector(s)),
      selector,
    );
    await click("Save a quote");
    await click("Read page");
  }
  await click("Compare sources with AI");
  await click("Review sources");
  await click("Send once");
  await panel.getByText("Download brief.txt").waitFor();
  await click("New task");
  async function prepare() {
    await panel.fill("textarea", "Enter Studio in the team field");
    await panel.click(".send");
    await click("Read page");
    await click("Send once");
    await panel.getByText("Approve once").waitFor();
  }
  await prepare();
  await click("Decline");
  assert.equal(await site.inputValue("#team"), "");
  await click("Stop and return");
  await prepare();
  await click("Approve once");
  await click("Finish");
  assert.equal(await site.inputValue("#team"), "Studio");
  console.log("Mock provider, denied and approved edits passed");
  await click("New task");
  await prepare();
  await site.evaluate(() => {
    const el = document.querySelector("#team");
    const copy = el.cloneNode(true);
    copy.value = "";
    el.replaceWith(copy);
  });
  await click("Approve once");
  await panel.locator(".error").waitFor();
  assert.equal(await site.inputValue("#team"), "");
  console.log("Replaced target correctly rejected");
  await click("Replan");
  await click("Read page");
  await click("Send once");
  await click("Approve once");
  await click("Finish");
  assert.equal(await site.inputValue("#team"), "Studio");
  await click("New task");
  const replies = [
    { op: "select", value: "lamp", plan: ["Pick equipment", "Verify pickup"] },
    { op: "check", checked: true },
    { op: "answer", text: "Done", evidence: ["Studio"] },
    {
      op: "calendar",
      title: "Review",
      start: "2027-03-01T09:00Z",
      end: "2027-03-01T10:00Z",
    },
    { op: "subtitles", cues: [{ start: 0, end: 1200, text: "Welcome" }] },
  ];
  await panel.route("https://api.openai.com/**", async (route) => {
    const { page } = JSON.parse(
      route.request().postDataJSON().messages[1].content,
    );
    const action = replies.shift();
    if (action.op === "select")
      action.id = page.targets.find((t) => t.tag === "SELECT").id;
    if (action.op === "check")
      action.id = page.targets.find((t) => t.type === "checkbox").id;
    if (["calendar", "subtitles"].includes(action.op))
      assert.equal(page.targets.length, 0);
    await route.fulfill({
      json: { choices: [{ message: { content: JSON.stringify(action) } }] },
    });
  });
  await panel.fill("#ask textarea:first-child", "Select lamp for pickup.");
  await panel.click(".send");
  for (let i = 0; i < 3; i++) {
    await click("Read page");
    await click("Send once");
    if (i < 2) {
      await click("Approve once");
      await click("Continue");
    }
  }
  await panel.getByText("Download answer.txt").waitFor();
  assert.equal(await site.inputValue("#item"), "lamp");
  assert.equal(await site.isChecked("#pickup"), true);
  await click("New task");
  for (const name of ["meeting.ics", "captions.srt"]) {
    await panel.selectOption("#source", "paste");
    await panel.fill("#excerpt", "Example only");
    await panel.fill("#ask textarea:first-child", "Create a local export");
    await panel.click(".send");
    await click("Send once");
    await click("Prepare file");
    const [file] = await Promise.all([
      panel.waitForEvent("download"),
      click("Download " + name),
    ]);
    assert.match(
      await readFile(await file.path(), "utf8"),
      /BEGIN:VCALENDAR|Welcome/,
    );
    await click("New task");
  }
  console.log(
    "Recovery, multi-step controls, pasted-only context, calendar and captions passed",
  );
} catch (e) {
  if (panelRef) console.log(await panelRef.locator("body").innerText());
  throw e;
} finally {
  await ctx.close();
}
