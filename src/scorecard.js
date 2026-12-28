import { z } from "zod";

export const criteria = z
  .array(
    z.strictObject({
      label: z.string().trim().min(1).max(80),
      selector: z.string().trim().min(1).max(256),
      contains: z.string().trim().min(1).max(120),
    }),
  )
  .min(1)
  .max(20);

// Take one snapshot so every criterion refers to the same page state.
// Only return verdicts, never the full contents of the selected elements.
export async function scorecard(page, checks) {
  const results = await page.evaluate(
    (checks) =>
      checks.map(({ selector, contains }) => {
        let matches;
        try {
          matches = document.querySelectorAll(selector);
        } catch {
          return "invalid selector";
        }
        if (!matches.length) return "missing";
        if (matches.length !== 1) return "ambiguous";
        const element = matches[0];
        if (!(element instanceof HTMLElement)) return "unsupported element";
        if (
          !element.checkVisibility({
            opacityProperty: true,
            visibilityProperty: true,
          })
        )
          return "hidden";
        return element.innerText.includes(contains) ? "pass" : "text mismatch";
      }),
    checks,
  );
  const passed = results.filter((result) => result === "pass").length;
  const rows = checks.map(({ label, contains }, i) => [
    label,
    contains,
    results[i],
  ]);
  return {
    url: page.url(),
    passed,
    total: checks.length,
    rows: [["Criterion", "Expected text", "Result"], ...rows],
  };
}
