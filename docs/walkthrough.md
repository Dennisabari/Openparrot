# From a web page to a checked result

I designed this lesson around a decision you can check yourself. Look at the prices, calculate the order total, and decide which action you would stop if the goal were only to collect a quote.
## 1. Read the quotes

Run `npm run demo` after [installation](../README.md#try-it-in-two-minutes). The demo uses a local page and saves screenshots in the temporary folder printed at the end.

![Three suppliers offer the same desk lamp for $48, $32 and $41](quotes.png)

Each quote is a unit price. The demo extracts the prices from Chrome's accessibility tree and compares them as numbers. Harbor is cheapest at $32.

## 2. Check the draft

<img src="draft.png" width="425" alt="The form shows Harbor and a $384 total above the Submit request button">

Twelve lamps at $32 each cost $384. The script checks the total field and tries to click Submit. The demo policy blocks the click automatically. You should see `DENY click button` in the terminal. Open `quote.md` in the printed folder to inspect the result.

## 3. Make the decision yourself

In MCP mode, run `node src/cli.js review` in a separate terminal when a tool call is pending. These illustrations show the real prompt format with sample requests.

| Approve one navigation | Reject a form submission |
| --- | --- |
| ![Review shows a single open action to example.com and yes](review.png) | ![Review shows a submit button click and no](deny.png) |

Check the current page, requested operation and arguments. Only type `yes` if you understand the effect. A form can save as you type. Never assume you have to click Submit for data to leave a page.

## 4. Export an inventory

Run the [equipment examples](../README.md#choose-a-workflow). The left side supplies the CSV. The right side is a separate draft workflow.

![An inventory table and a completed pickup request with a matching summary](equipment.png)

Open `inventory.csv` as UTF-8 with a comma delimiter. You should see three equipment rows plus a header. The draft uses `fill`, `select` and `check`, then verifies the summary. It saves the accessibility tree to `request.json`. The browser closes at the end. The sample server stores no orders.

## 5. Adapt a workflow

Copy an example JSON file. Change the URL, selector and output name. Run it with `node src/cli.js workflow your-file.json`. For a public source example, run `node src/cli.js workflow examples/research.json`. It requires internet access and checks the page text before saving anything.

Each file is an ordered array of 1–50 [actions](guide.md). The workflow-only `save` step converts the immediately preceding result into a separate, approved `create` action. Use `csv` after table or links, `json` for structured results, and `text` after loading a text file. CSV has no automatically generated headers. Links use label and URL columns. Review untrusted spreadsheet data before opening it.

Output must fit the 12,000-character create limit. Choose a smaller table for larger exports. If a destination exists, choose a fresh name. A failed check, denial or other error stops the sequence. Earlier actions remain in effect. Inspect them before rerunning. JSON workflows do not use the model run journal.
