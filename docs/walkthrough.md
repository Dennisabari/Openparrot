# Investigate a software regression with Openparrot

A customer says an edit vanished even though the editor showed “Saved automatically.” How would you demonstrate the problem to an engineer?

Choose **Run the demo** on the [project website](https://dennisabari.github.io/Openparrot/) to start immediately. You can also open the [Chrome extension](chrome/README.md) and choose **Try the demo**, or download [Openparrot-Demo.html](https://github.com/Dennisabari/Openparrot/raw/refs/heads/main/Openparrot-Demo.html) and open the file in a browser. The investigation runs locally in a working sample app called Folio. It uses scripted actions and fictional data, with no external accounts or model calls.

## 1. Triage the reports

If you opened the full-screen or offline version, click **Start investigation**. The pointer shows which controls Openparrot uses. It filters six reports by the Data loss category and groups three associated with build 2.4.1. These are related symptoms. We still need to reproduce the failure.

![Folio incident inbox with six reports and the investigation controller](chrome/inbox.png)

## 2. Reproduce the bug

Watch the agent write a line in Release notes, switch to Meeting notes and switch back. It tests the same sequence in both versions. The important check is whether the text survived, even if the interface reported success.

![The same editor test passes in build 2.4.0 and fails in 2.4.1](chrome/test.png)

Use **Pause** and **Resume** to inspect the run. Select **Restart** for a clean session. To reproduce it by hand, choose **Test lab**, select a build and repeat the edit yourself. The second build intentionally drops edits.

## 3. Review the engineering ticket

![The issue draft contains the affected build, owner, priority, reports and reproduction steps](chrome/ticket.png)

The agent drafts a P0 issue because the earlier build retained the edit and the candidate lost it. Inspect the linked reports and reproduction steps. Choose **Create sample issue** to create FOL-109 in this tab, or **Decline** to keep the issue count at zero. Download the report to keep the evidence and decision. Restarting or closing the demo discards its state.

For an automated check, run `npm run demo` after [installation](../README.md#try-it-in-two-minutes). It runs the decline path in headless Chrome and prints the output folder.

## What to try next

Use the [Chrome side panel](chrome/README.md) to collect evidence on your own pages, or [build a repeatable workflow](guide.md#adapt-a-workflow) with the CLI.
