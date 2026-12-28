# Try Openparrot in Chrome

I built this side panel so you can try computer use without writing code. [Run the Folio investigation online](https://dennisabari.github.io/Openparrot/) before installing anything. To work on your own tabs, install the extension using the steps below.

## Install the preview

This is a manual installation for desktop Chrome 116 or newer on Windows, macOS and Linux. The preview is distributed through GitHub. It hasn’t been published to the Chrome Web Store.

1. [Download Openparrot for Chrome](https://raw.githubusercontent.com/Dennisabari/Openparrot/main/Openparrot-Chrome.zip). Extract the ZIP into a folder you’ll keep. On Windows, right-click the ZIP and select **Extract All**.
2. Type `chrome://extensions` into Chrome’s address bar and press Enter.
3. Turn on **Developer mode**. Click **Load unpacked** and select the extracted folder containing `manifest.json`. Choose the folder itself, not the ZIP.
4. Open a normal website. Click Chrome’s puzzle piece icon, pin **Openparrot**, then click the parrot. The panel opens beside your page.

Only load code you trust. If your organization blocks developer mode, ask your administrator. To update, replace the extracted files and click the extension’s reload icon. To uninstall, choose **Remove** on the extensions page.

## Walk through your first task

<img src="home.png" width="310" alt="The Openparrot side panel with a Try the demo button and quick actions">

Choose **Try the demo**. A new tab opens Folio, a sample support inbox, editor and issue tracker. Click **Start investigation**. The scripted controller reproduces an autosave bug, compares two builds and drafts a ticket. You decide whether to create the sample issue.

![Openparrot reviews a P0 software regression in Folio](ticket.png)

[Walk through the investigation](../walkthrough.md). Download the evidence report before closing the demo tab. No real ticket is submitted.

## Use a real webpage

On the website you want to use, click the parrot in Chrome’s toolbar. Check the domain shown above the task box. These tools work locally with no model account. The screenshots below use fictional Folio QA pages at folio.test to illustrate the controls. Use a webpage you already have open.

- **Page notes** saves the title, URL and first 10,000 characters of page text.
- **Export a table** lets you choose from up to 50 visible HTML tables to export as CSV. It includes up to 200 rows, 40 columns and 1,000 characters per cell. Open the file in a spreadsheet application.
- **Collect links** lists up to 200 visible web links and their destinations. Review links for private information before sharing.

| Choose a table | Review its rows before downloading |
| --- | --- |
| ![Choose Release checks or Customer reports](picker.png) | ![Download a CSV with release decisions for two builds](export.png) |

Select a tool, review the page address, and click **Read page**. Inspect the result before downloading. Chrome protects internal pages and its extension store. Content inside embedded frames, images and some custom grids may be unavailable.

## Research across tabs

Select a passage on the page, open **Research notebook** and choose **Save a quote**. Repeat on another page in the same window. Click the parrot again to grant access to a new site. Save up to 30 selections of 5,000 characters each. Download a text report or a CSV with titles, URLs and capture times.

With two or more passages and an AI provider connected, select **Compare sources with AI**. Ask a question, inspect the passages and decide whether to send them. Openparrot checks each returned excerpt against its numbered source and attaches the original URL locally. An exact excerpt does not guarantee a correct interpretation. Read the context before relying on a claim.

| Saved passages | Research brief |
| --- | --- |
| ![Passages selected from two separate builds](notebook.png) | ![Example comparison with excerpts from the notebook](brief.png) |

The brief shown here uses a simulated provider response. When you use your own provider, inspect the excerpts and URLs in the downloaded report.

## Check a page or prepare a form

**Compare page changes** saves a copy of the first 10,000 characters for up to ten URLs. Return to the exact URL in the same session and run the tool again to see added and removed lines. Changes in spacing and line order are ignored. This is a manual comparison, with no background monitoring.

**Form checklist** exports the labels, types and required markers of up to 200 visible fields. It does not export field values. A website can enforce additional rules after submission.

| Compare a saved page | Check form requirements |
| --- | --- |
| ![One release status line replaced](changes.png) | ![Issue title, priority and reproduction steps listed in a CSV](fields.png) |

## Ask an AI for help

Click **Connect AI**. Choose OpenAI, Anthropic, Gemini or DeepSeek. Enter a supported model ID and your own API key. Approve access to the selected provider. A chat subscription may not include API access. Provider charges can apply.

Try “Summarize this article in three bullet points” or “Fill the issue title with ‘Missing edits after switching notes’ and stop.” The extension asks before reading, before sending data to your provider and before each proposed click or edit. Inspect the text, target and destination. If you decline, the pending operation stops. Earlier steps remain in effect.

In Chrome 0.3.1 you can approve draft insertion in a blank, labeled web editor. Inspect the destination first because shared workspaces can publish edits immediately. [See the app guide](../in-app.md#edit-web-content).

The assistant can propose a click, text edit, checkbox change or single selection. Review the target and approve each step. Choose **Continue** for a fresh read on the same tab and origin. If a control changed, inspect the page before choosing **Replan**. Tasks have a ten-round limit. A successful click alone cannot prove the website saved anything.

## App skills and Spreadsheet lab

Choose **App skills** to start from a task template. Select **Pasted text only** to work from an excerpt without reading a page. This works well with Notion, Google Docs and other editors whose content may be hidden inside a canvas or frame. Templates do not grant account access.

| App skills | Spreadsheet lab |
| --- | --- |
| ![Task library](skills.png) | ![Grouped spreadsheet analysis](sheet.png) |

- **Meeting planning** — Give the date, times and time zone. Review the calendar file and import it yourself. Preparing an ICS sends no invitations.
- **Video captions** — Paste a timestamped transcript. Download the SRT and check wording and timing in your editor. Audio transcription is outside this workflow.
- **Spreadsheet lab** — Copy cells with headers from Excel or Sheets. For example, sum Hours grouped by Team. Use plain decimal numbers and inspect skipped rows. Manual calculations run locally. Optional AI query planning shares headers and your question after approval. In Current page mode, visible page text can include cell values.

For native apps, see the [launch catalog and desktop examples](../apps.md).

## Privacy and control

The extension requests temporary access through your toolbar click. No permanent permission to read every website is required. Page data can contain private text and URLs. Avoid sensitive pages, payments and passwords. Websites can react to typing before you click submit. Never approve an unexpected action.

Openparrot stores your key, notebook, comparison copies and recent results in Chrome session memory, scoped by window. Choose **Forget API key** in settings and **Clear history** in history to remove them. Remove saved copies separately in History and remove quotes in the notebook. Closing only the panel does not clear the session. Downloaded files remain on your computer. Provider site permissions remain until revoked in Chrome. Data sent to a provider is subject to its policies.

[Review the source](../../extension) · [Tell me how it went](https://github.com/Dennisabari/Openparrot/issues/new?template=review.md)
