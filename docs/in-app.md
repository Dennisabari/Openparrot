# Working inside applications

Start with a small copy of your work. A successful launch means the operating system accepted a request. To tell whether a task succeeded, decide what you should be able to see afterwards.

For example, ask the agent to “Move Fix sync from Review to Done. Check that Done contains the card and stop without notifying anyone.” If the board sends notifications automatically, decline the move.

| Tool | What runs | How to check it |
| --- | --- | --- |
| Chrome side panel | Insert text into a labeled empty editable area on the chosen page | Check the composer and recipient. A site may sync drafts immediately. |
| Managed Chrome through CLI or MCP | Revise a plain editable block or drag a card between columns | Read the page again and check the destination. |
| Windows desktop Office | Create an Excel workbook with formulas and a chart, a structured Word document or a PowerPoint presentation | Compare returned values and inspect the visible drafts. |
| Shotcut and MLT | Assemble an editable timeline and render a silent MP4 preview | Check the duration and both sides of each cut. |
| Native desktop | Discover and activate accessible controls in a foreground app. macOS can also explore and select menu commands. | Read the updated control labels or inspect a screenshot. |

The browser paths were exercised on local fixtures and the video path with synthetic clips. The native accessibility and Windows Office adapters are experimental. We welcome reports with the application version, operating system and a reproducible example using fictional data.

## Build a quarterly review in Microsoft Office

After [setup](../README.md), use a Windows desktop with Excel, Word and PowerPoint installed. Close private documents first. You can preview this example on any operating system.

```sh
node src/cli.js preview examples/office-review.json
node src/cli.js workflow examples/office-review.json
```

Each of the three proposals creates a new, visible, unsaved draft. Review each one separately. The [sample](../examples/office-review.json) contains fictional figures and prewritten commentary. Its later steps use the supplied text. For a dynamic report, ask a connected agent to build the budget first and use the returned totals when writing the report.

1. In Excel, check that planned spend is 2,000, actual spend is 1,950 and variance is −50. Change one actual amount in the draft to see the totals and chart respond.
2. In Word, inspect the title and section headings. Confirm the overrun is attributed to hosting.
3. In PowerPoint, check the three slides and the proposed decision. Save only the files you want to keep.

Declining a step leaves previous drafts open. If a dialog interrupts automation, inspect the app before retrying.

## Make an eight-second rough cut

Place trusted local media in `.openparrot/workspace/` under the project root, or the workspace under your configured PARROT_HOME. Use an `intro.mp4` at least four seconds long and a `demo.mp4` at least seven seconds long. The [example](../examples/rough-cut.json) uses 25 frames per second, zero-based start positions and frame counts.

```mermaid
flowchart LR
  A["intro.mp4 · 1s to 4s"] --> C["V1 · 3s intro + 5s demo"]
  B["demo.mp4 · 2s to 7s"] --> C
  C --> D["review.mlt · editable project"]
  C --> E["review.mp4 · silent preview"]
```

Set PARROT_MELT to the absolute path of a trusted MLT melt executable for the preview. For example, on macOS with Shotcut installed in Applications, use `export PARROT_MELT=/Applications/Shotcut.app/Contents/MacOS/melt`. On Linux use the installed melt path. In PowerShell use `$env:PARROT_MELT` with the full path to melt.exe.

```sh
node src/cli.js preview examples/rough-cut.json
node src/cli.js workflow examples/rough-cut.json
```

Approve the project first. Open review.mlt in Shotcut alongside the original media. Decline the render if you only want the project. Rendering independently uses the reviewed clip list, so later manual changes to the MLT file will not appear. Output uses a single 1080p video track. The preview is silent and capped at five minutes. Check the source lengths yourself. A short source can freeze on its final frame. Choose fresh output names for each run.

To reproduce the frame test, set PARROT_MELT and put ffmpeg on PATH or set FFMPEG to its path. Run `node examples/verify-timeline.mjs`. The test creates two clips in a temporary directory and checks all 25 output frames.

## Use a native app with an assistant

1. Follow the [desktop setup](guide.md#desktop-setup). macOS needs Accessibility and permission to automate System Events. Windows uses UI Automation. Linux requires X11, an accessible desktop session and the system Python package python3-pyatspi.
2. Try `node src/cli.js playbook notion` for a task and its checks. Replace notion with any [catalog ID](apps.md). A playbook provides guidance. It grants no permissions and executes no actions.
3. Ask “Inspect the active app. Find the search control by name, focus it, and check the window again. Stop if the target is ambiguous.” Approve the inspection and return to the app within three seconds.
4. Inspect returns a window context and up to 150 visited nodes. To build a control request, merge that context with one returned control. For example, a fictional request might look like this.

```json
{"op":"control","method":"focus","target":{"pid":412,"app":"Editor","window":"Draft","index":8,"role":"AXTextField","label":"Search"}}
```

Use the live values. A changed process, title, index, role or label should stop the action. A different control with identical details can still be indistinguishable. Use press for an invokable button. On macOS a menu request with the same context, path ["View"] and press set to false lists commands. Review the exact command path before setting press to true. Commands can delete, send or publish.

Some tools render their own canvas and expose few controls. Use an approved screenshot and pointer input when the destination is clear. Stop when evidence is missing. A focused field can lose focus before the next keystroke.

## Edit web content

The extension accepts labeled, empty, top-level contenteditable areas. It checks the result immediately and never adds an Enter keystroke to a draft. Complex editors, frames and canvases may need manual intervention. For an existing single plain editable block in managed Chrome, use an exact prior value. For a task board, drag and verify in the same session.

```json
[
  {"op":"revise","selector":"#summary","before":"In review","value":"Reviewed by QA"},
  {"op":"drag","selector":"#card","destination":"#done"},
  {"op":"expect","selector":"#done","contains":"Fix sync"}
]
```

These selectors illustrate a page you already opened. Sites have different structures. Inspect the actual page before proposing edits. A changed DOM does not prove a server saved the result.
