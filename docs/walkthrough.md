# Investigate a software regression with Openparrot

A customer says an edit vanished even though the editor showed “Saved automatically.” How would you demonstrate the problem to an engineer?

Open the [Chrome extension](chrome/README.md) and choose **Try the demo**, or download [Openparrot-Demo.html](https://github.com/Dennisabari/Openparrot/raw/refs/heads/main/Openparrot-Demo.html) and open the file in a browser. The investigation runs locally in a working sample app called Folio. It uses scripted actions and fictional data, with no external accounts or model calls.

## 1. Triage the reports

Click **Start investigation**. The pointer shows which controls Openparrot uses. It filters six reports by the Data loss category and groups three associated with build 2.4.1. These are related symptoms. We still need to reproduce the failure.

![Folio incident inbox with six reports and the investigation controller](chrome/inbox.png)

## 2. Reproduce the bug

Watch the agent write a line in Release notes, switch to Meeting notes and switch back. It tests the same sequence in both versions. The important check is whether the text survived, even if the interface reported success.

![The same editor test passes in build 2.4.0 and fails in 2.4.1](chrome/test.png)

Use **Pause** and **Resume** to inspect the run. Select **Restart** for a clean session. To reproduce it by hand, choose **Test lab**, select a build and repeat the edit yourself. The second build intentionally drops edits.

## 3. Review the engineering ticket

![The issue draft contains the affected build, owner, priority, reports and reproduction steps](chrome/ticket.png)

The agent drafts a P0 issue because the earlier build retained the edit and the candidate lost it. Inspect the linked reports and reproduction steps. Choose **Create sample issue** to create FOL-109 in this tab, or **Decline** to keep the issue count at zero. Download the report to keep the evidence and decision. Restarting or closing the demo discards its state.

For an automated check, run `npm run demo` after [installation](../README.md#try-it-in-two-minutes). It runs the decline path in headless Chrome and prints the output folder.

## 4. Export an inventory

Run the [equipment examples](../README.md#choose-a-workflow). The left side supplies the CSV. The right side is a separate draft workflow.

![An inventory table and a completed pickup request with a matching summary](equipment.png)

Open `inventory.csv` as UTF-8 with a comma delimiter. You should see three equipment rows plus a header. The draft uses `fill`, `select` and `check`, then verifies the summary. It saves the accessibility tree to `request.json`. The browser closes at the end. The sample server stores no orders.

## 5. Adapt a workflow

Copy an example JSON file. Change the URL, selector and output name. Run it with `node src/cli.js workflow your-file.json`. For a public source example, run `node src/cli.js workflow examples/research.json`. It requires internet access and checks the page text before saving anything.

Each file is an ordered array of 1–50 [actions](guide.md). The workflow-only `save` step converts the immediately preceding result into a separate, approved `create` action. Use `csv` after table or links, `json` for structured results, and `text` after loading a text file. CSV has no automatically generated headers. Links use label and URL columns. Review untrusted spreadsheet data before opening it.

Output must fit the 12,000-character create limit. Choose a smaller table for larger exports. If a destination exists, choose a fresh name. A failed check, denial or other error stops the sequence. Earlier actions remain in effect. Inspect them before rerunning. JSON workflows do not use the model run journal.
