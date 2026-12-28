import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { Computer, launch } from "./actions.js";
import { gate } from "./session.js";

const fixture = `<!doctype html><meta charset=utf-8><style>
body{background:#102f2d;color:#f9f7e9;font:20px system-ui;margin:60px auto;width:1050px}
header,main,section{display:flex;justify-content:space-between;align-items:center}
header{border-bottom:1px solid #41625e;padding-bottom:24px;font-weight:650}
small{color:#baf795;letter-spacing:2px;font:bold 14px monospace}
h1{font-size:52px;letter-spacing:-2px;margin:44px 0 6px}
p{color:#b2cbc5;margin:0 0 36px}
article{width:510px}section,aside{border-radius:16px;background:#21423e;padding:26px;margin:12px 0}
section.active{background:#baf795;color:#102f2d}
aside{background:#faf7eb;color:#102f2d;width:430px;padding:32px}
h2{margin:0 0 20px}input,button{display:block;width:100%;box-sizing:border-box;font:inherit;padding:14px;border:1px solid #ccd3c3;border-radius:9px;margin:10px 0 20px}
button{background:#102f2d;color:white;margin-bottom:0}footer{color:#ffcc85;margin-top:22px}
</style><header>◒ &nbsp; Openparrot <small>LOCAL DEMO &nbsp; / &nbsp; 01</small></header>
<h1>Studio supply run</h1><p>Find the lowest quote for 12 desk lamps and prepare a purchase request.</p>
<main><article><small>VENDOR QUOTES &nbsp; / &nbsp; PER UNIT</small>
<section>Juniper <b>$48</b></section><section>Harbor <b>$32</b></section><section>Fieldwork <b>$41</b></section>
</article><aside><h2>Purchase request</h2>Vendor<input id="vendor">Order total<input id="total">
<button onclick="document.body.dataset.sent='true'">Submit request</button></aside></main>
<footer></footer>`;

export async function demo() {
  const root = await mkdtemp(join(tmpdir(), "openparrot-"));
  const session = await launch(true);
  const computer = new Computer(root, session);
  const { page } = session;
  try {
    await page.setViewportSize({ width: 1170, height: 750 });
    await page.setContent(fixture);
    await page.screenshot({ path: join(root, "quotes.png") });
    const act = gate(computer, async (details) => {
      const { action } = JSON.parse(details);
      console.log(
        action.op === "click" ? "DENY" : "ALLOW",
        action.op,
        action.selector ?? "",
      );
      return ["read", "fill", "create", "load"].includes(action.op);
    });
    const { tree } = await act({ op: "read" });
    const quotes = [
      ...tree.matchAll(/(Juniper|Harbor|Fieldwork)[^$]*\$(\d+)/g),
    ];
    assert.equal(quotes.length, 3);
    const [, vendor, price] = quotes.sort((a, b) => a[2] - b[2])[0];
    const total = "$" + Number(price) * 12;
    await act({ op: "fill", selector: "#vendor", value: vendor });
    await act({ op: "fill", selector: "#total", value: total });
    assert.equal(await page.locator("#total").inputValue(), "$384");
    await page.locator("aside").screenshot({ path: join(root, "draft.png") });
    await assert.rejects(act({ op: "click", selector: "button" }), /denied/);
    assert.equal(await page.getAttribute("body", "data-sent"), null);
    const name = "quote.md";
    const content =
      "# " +
      vendor +
      " — 12 lamps for " +
      total +
      "\nSubmission blocked. No order placed.\n";
    await act({ op: "create", name, content });
    assert.equal(await act({ op: "load", name }), content);
    await page
      .getByText(vendor)
      .first()
      .evaluate((el) => (el.className = "active"));
    await page
      .locator("footer")
      .evaluate(
        (el) =>
          (el.textContent =
            "●   Submission blocked by policy     ·     Draft saved to quote.md"),
      );
    await page.screenshot({ path: join(root, "preview.png") });
    console.log(content, root);
  } finally {
    await computer.close();
  }
}
