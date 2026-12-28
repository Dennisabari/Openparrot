// Render illustrative transcripts with the same formatter as the terminal.
import { launch } from "../src/actions.js";
import { describe } from "../src/session.js";
const { browser, page } = await launch(true);
try {
  await page.setViewportSize({ width: 1100, height: 780 });
  const examples = [
    [
      "review",
      "01",
      "Check the destination",
      { op: "open", url: "https://example.com" },
      "yes",
      "Approved",
      "Return to your assistant for the page result.",
    ],
    [
      "deny",
      "02",
      "Stop a submission",
      { op: "click", selector: 'button[type="submit"]' },
      "no",
      "Denied",
      "The click never reaches the browser.",
    ],
  ];
  for (const [file, num, title, action, answer, result, note] of examples) {
    const color = answer === "yes" ? "#baf795" : "#ffbc86";
    await page.setContent(`<style>
    body{margin:0;background:#102f2d;color:#faf7eb;font:24px system-ui}
    main{padding:42px 54px}header{display:flex;align-items:center;gap:24px;margin-bottom:28px}
    b{color:${color};font:600 24px monospace}h1{font-size:38px;margin:0}
    pre{padding:32px;background:#081e1e;border-radius:18px;font:24px/1.4 monospace;margin:0}
    footer{margin-top:24px;color:#d0dfd9}em{font-style:normal;color:${color}}
    </style><main><header><b>${num}</b><h1>${title}</h1></header><pre><em>$</em> node src/cli.js review
<span></span>
Allow once? Type yes &gt; <b>${answer}</b>
<em>${result}</em></pre><footer>${note}</footer></main>`);
    await page
      .locator("span")
      .evaluate(
        (el, text) => (el.textContent = text),
        describe({
          context: file === "deny" ? "https://example.com/" : undefined,
          action,
        }),
      );
    await page.locator("main").screenshot({ path: "docs/" + file + ".png" });
  }
} finally {
  await browser.close();
}
