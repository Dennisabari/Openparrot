# Try Openparrot in Chrome

I built this side panel so you can try computer use without writing code. The first exercise takes place entirely inside Openparrot. You don’t need an API key, a shopping account or a terminal.

## Install the preview

This is a manual installation for desktop Chrome 116 or newer on Windows, macOS and Linux. The preview is distributed through GitHub. It hasn’t been published to the Chrome Web Store.

1. [Download Openparrot for Chrome](https://raw.githubusercontent.com/Dennisabari/Openparrot/main/Openparrot-Chrome.zip). Extract the ZIP into a folder you’ll keep. On Windows, right-click the ZIP and select **Extract All**.
2. Type `chrome://extensions` into Chrome’s address bar and press Enter.
3. Turn on **Developer mode**. Click **Load unpacked** and select the extracted folder containing `manifest.json`. Choose the folder itself, not the ZIP.
4. Open a normal website. Click Chrome’s puzzle piece icon, pin **Openparrot**, then click the parrot. The panel opens beside your page.

Only load code you trust. If your organization blocks developer mode, ask your administrator. To update, replace the extracted files and click the extension’s reload icon. To uninstall, choose **Remove** on the extensions page.

## Walk through your first task

<img src="home.png" width="310" alt="The Openparrot side panel with a Try the demo button and three quick actions">

Choose **Try the demo**. You need twelve desk lamps. Click **Compare** to find the best quote, then **Fill draft** to see the supplier and total. The practice exercise is scripted and uses fictional prices.

<img src="approval.png" width="310" alt="The draft shows Harbor at $384 with Decline and Simulate choices">

Click **Decline**. The draft is ready and nothing was submitted. Even **Simulate** stays inside the practice exercise. Open the clock icon to review the result. You can download a copy or clear your history.

## Use a real webpage

On the website you want to use, click the parrot in Chrome’s toolbar. Check the domain shown above the task box. These three tools work locally with no model account.

- **Page notes** saves the title, URL and first 10,000 characters of page text.
- **Export a table** turns the first visible HTML table into a CSV. It includes up to 200 rows, 40 columns and 1,000 characters per cell. Open the file in a spreadsheet application.
- **Collect links** lists up to 200 visible web links and their destinations. Review links for private information before sharing.

<img src="export.png" width="310" alt="A sample equipment inventory exported with the Download table.csv button">

Select a tool, review the page address, and click **Read page**. Inspect the result before downloading. Chrome protects internal pages and its extension store. Content inside embedded frames, images and some custom grids may be unavailable.

## Ask an AI for help

Click **Connect AI**. Choose OpenAI, Anthropic, Gemini or DeepSeek. Enter a supported model ID and your own API key. Approve access to the selected provider. A chat subscription may not include API access. Provider charges can apply.

Try “Summarize this article in three bullet points” or “Fill the team name with Studio and stop.” The extension asks before reading, before sending data to your provider and before each proposed click or edit. Inspect the text, target and destination. If you decline, the pending operation stops. Earlier steps remain in effect.

The assistant can answer, fill plain text fields or click a link or button. It pauses after each edit and ends after a click. Check the website for the actual outcome. It cannot operate other desktop applications. For cross-application workflows see the [full project](../../README.md).

## Privacy and control

The extension requests temporary access through your toolbar click. No permanent permission to read every website is required. Page data can contain private text and URLs. Avoid sensitive pages, payments and passwords. Websites can react to typing before you click submit. Never approve an unexpected action.

Openparrot stores your key and recent results in Chrome session memory, scoped by window. Choose **Forget API key** in settings and **Clear history** in history to remove them. Closing only the panel does not clear the session. Downloaded files remain on your computer. Provider site permissions remain until revoked in Chrome. Data sent to a provider is subject to its policies.

[Review the source](../../extension) · [Tell me how it went](https://github.com/Dennisabari/Openparrot/issues/new?template=review.md)
