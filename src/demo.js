import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { launch } from "./actions.js";

// Embed only the local sample app and its controller for offline use.
// No extension APIs or access to the user's other tabs are needed.
export async function standalone() {
  const asset = (name) =>
    readFile(new URL("../extension/" + name, import.meta.url));
  const text = async (name) => (await asset(name)).toString();
  const font = (await asset("icons/font.woff2")).toString("base64");
  const css = (await text("lab.css")).replace(
    "icons/font.woff2",
    "data:font/woff2;base64," + font,
  );
  const controller = (await text("lab.js")).replace('import "./folio.js";', "");
  const scripts = "(()=>{" + (await text("folio.js")) + "})();\n" + controller;
  let html = (await text("lab.html"))
    .replace(/<link rel="stylesheet"[^>]+>/, () => "<style>" + css + "</style>")
    .replace(
      /<script type="module" src="lab.js"><\/script>/,
      () => '<script type="module">' + scripts + "</script>",
    );
  for (const [file] of html.matchAll(/icons\/[\w-]+\.(?:svg|png)/g)) {
    const type = file.endsWith("svg") ? "svg+xml" : "png";
    html = html.replace(
      file,
      "data:image/" +
        type +
        ";base64," +
        (await asset(file)).toString("base64"),
    );
  }
  return html;
}

export async function demo() {
  const root = await mkdtemp(join(tmpdir(), "openparrot-"));
  const html = await standalone();
  await writeFile(join(root, "Openparrot-Demo.html"), html);
  const { browser, page } = await launch(true);
  try {
    await page.setViewportSize({ width: 1260, height: 880 });
    await page.setContent(html);
    await page.click("#start");
    await page
      .locator("#decision")
      .getByText("Create sample issue")
      .waitFor({ timeout: 45000 });
    assert.equal(await page.locator(".pass").count(), 1);
    assert.equal(await page.locator(".fail").count(), 1);
    assert.equal(await page.inputValue("#related"), "R-208, R-206, R-204");
    await page.screenshot({ path: join(root, "preview.png") });
    await page.getByText("Decline", { exact: true }).click();
    assert.equal(await page.innerText("#count"), "0");
    const log = await page.innerText("#log");
    await writeFile(join(root, "investigation.txt"), log);
    console.log(log, "\nOpen the interactive demo in", root);
  } finally {
    await browser.close();
  }
}
