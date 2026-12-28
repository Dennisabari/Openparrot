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
  await click("Try the demo");
  await click("Compare");
  await click("Fill draft");
  await shot("approval");
  await click("Decline");
  await panel.getByText(/Submission declined/).waitFor();
  await panel.click("#history");
  await panel.getByText("Lamp demo").waitFor();
  await click("Home");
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
    const { page } = JSON.parse(body.messages[1].content);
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
} catch (e) {
  console.log(await panelRef.locator("body").innerText());
  throw e;
} finally {
  await ctx.close();
}
