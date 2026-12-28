# How to evaluate a computer-use task

As a Generalist AI Trainer, I’d start with a concrete question. If an agent orders the correct item for the correct team but chooses delivery instead of pickup, how much did it get right?

A single success flag hides the details. Write down the requirements before you run the task, then check each one against the browser state.

## Run a deliberately incomplete task

The [example](../examples/scorecard.json) fills in the team and chooses a desk lamp. It deliberately leaves the pickup box unchecked. You can run this exercise with Chrome and no model key.

1. Follow the [installation instructions](../README.md#try-it-in-two-minutes).
2. Run `node src/cli.js preview examples/scorecard.json`. Preview validates the step definitions and shows which operations PARROT_DENY blocks. It prints the arguments, so keep private values out of shared logs. It does not execute actions, check live selectors or predict the output.
3. Run `node examples/fixture.mjs` in one terminal. In another, run `node src/cli.js workflow examples/scorecard.json`.
4. Inspect each request before approving. Open `.openparrot/workspace/scorecard.csv` after the final write.

| Criterion | Expected text | Result |
| --- | --- | --- |
| Team | Studio | pass |
| Equipment | lamp | pass |
| Collection method | pickup | text mismatch |

Two of the three checks passed. The workflow still saves the report. For a requirement that must stop the workflow immediately, use `expect`.

## Fix the mistake and compare

Copy the workflow. Insert the following action immediately before the scorecard step, followed by a comma in the JSON array.

```json
{ "op": "check", "selector": "#pickup", "checked": true }
```

Change the output name to `corrected.csv` and run your copy. Compare the reports. The collection method should now pass.

## Use a scorecard in your own app

After navigating with the [MCP client](integration.md), call the same computer tool with an action like this.

```json
{
  "op": "scorecard",
  "checks": [
    { "label": "Collection method", "selector": "output", "contains": "pickup" }
  ]
}
```

The result includes the URL, passed count, total and rows. Use 1–20 checks. Each CSS selector should match one rendered HTML element in the main document. Matching uses case-sensitive substrings of rendered text. A missing, ambiguous, invalid, hidden or unsupported target gets a separate result. The scorecard reads the current state once. Wait for the page to settle before scoring.

**Know what the check proves.** The phrase “no pickup available” also contains “pickup”. Choose a specific status field, test realistic negative examples and inspect ambiguous results yourself. A passing score alone cannot establish that an order was actually placed.
