# Openparrot

**An open-source computer-use agent with a Chrome extension for Windows, macOS and Linux.**

[**Download Openparrot for Chrome (ZIP)**](https://raw.githubusercontent.com/Dennisabari/Openparrot/main/Openparrot-Chrome.zip) · [Installation guide](docs/chrome/README.md) · [See the extension in action](#try-it-in-chrome-without-a-terminal)

**Chrome extension 0.2 · [Try the standalone software demo](https://github.com/Dennisabari/Openparrot/raw/refs/heads/main/Openparrot-Demo.html)**

Download the HTML file and open it in a browser, or choose **Try the demo** in the extension. Watch Openparrot work through a software incident in Folio, a sample application. No terminal, login or API key required.

I’m [Dennis Abari](https://www.linkedin.com/in/abaridennisjohn), a Software Engineer and Generalist AI Trainer. I built Openparrot to explore a question you can test on your own computer. **How do we give a model the ability to act while keeping a person in control of what happens next?**

Six customer reports arrive before a release. Three describe disappearing edits. Can we reproduce the problem before filing an urgent ticket?

![Openparrot drafts a release blocker with evidence from two editor builds](docs/chrome/ticket.png)

Openparrot filters the inbox, edits a document in two builds, switches documents and checks the saved text. One build silently loses the edit. Review the evidence and decide whether to create a sample issue. Download the report to see exactly what happened. The demo uses scripted browser actions and a deliberately faulty editor. [Follow the investigation](docs/walkthrough.md).

[Run the demo](#try-it-in-two-minutes) · [Follow the pictures](docs/walkthrough.md) · [Integrate with your app](docs/integration.md) · [Contribute](CONTRIBUTING.md) · [Contact me](#talk-to-me)

## Try it in Chrome without a terminal

I built the Chrome extension for anyone who wants to try Openparrot on a familiar webpage. It runs beside your chosen tab. You can watch each step, decline a request and open the clock icon to review recent results.

| What you want to do | How to start |
| --- | --- |
| Save an article or gather links | Choose **Page notes** or **Collect links**. Both work locally. |
| Open website data in Excel or Google Sheets | Choose **Export a table**, pick the table you need, check the preview and download the CSV. |
| Compare research across tabs | Save selected passages in **Research notebook**. Export the sources or request an AI brief with excerpts. |
| Check a page for changes | Save a copy with **Compare page changes** and run it again at the same URL. |
| Prepare for an application | Run **Form checklist** to identify required fields before entering information. |
| Ask questions or fill a field | Choose **Connect AI** and enter your provider key. Review what will be shared before sending it. |

**Installation preview** · [Download ZIP](https://raw.githubusercontent.com/Dennisabari/Openparrot/main/Openparrot-Chrome.zip) · [Illustrated setup guide](docs/chrome/README.md) · [Source code](extension)

This preview is distributed through GitHub and isn’t listed in the Chrome Web Store. Extract the ZIP, open `chrome://extensions`, enable **Developer mode** and select **Load unpacked**. Choose the folder containing `manifest.json`. Click Openparrot in Chrome’s toolbar and choose **Try the demo**. This preview is installed manually on Windows, macOS and Linux.

<img src="docs/chrome/home.png" width="30%" alt="Start a guided demonstration"> <img src="docs/chrome/changes.png" width="30%" alt="Review added and removed text"> <img src="docs/chrome/export.png" width="30%" alt="Review and download table data">

The extension works inside Chrome. For native desktop actions on Windows, macOS or Linux X11, use the [full agent](#run-an-agent-directly). [Tell me how the extension worked for you](https://github.com/Dennisabari/Openparrot/issues/new?template=review.md).


## How the agent works

A model can propose a small action such as `{"op":"read"}`. Openparrot checks that the request has the right shape, checks your disabled operations, and asks for approval. After approval, the browser, file or desktop adapter carries out that action. The result gives the model evidence for its next decision.

You can study this process at four levels.

| If you want to… | Start with… | Who chooses the next action? |
| --- | --- | --- |
| Learn one operation | [The terminal tutorial](docs/guide.md) | You |
| Repeat a known procedure | [A JSON workflow](#choose-a-workflow) | The ordered steps in your file |
| Give an existing assistant computer access | [The MCP server](#connect-an-mcp-assistant) | Your assistant |
| Experiment with models | [The agent CLI](#run-an-agent-directly) | The model you select |

## Try it in two minutes

Install [Node.js](https://nodejs.org/) 24 with npm and [Google Chrome](https://www.google.com/chrome/). In a terminal, run

```sh
git clone https://github.com/Dennisabari/Openparrot.git
cd Openparrot
npm ci
npm run demo
```

The automated demo runs the Folio investigation in headless Chrome, checks both test outcomes and declines issue creation. The printed folder contains an interactive HTML demo, a screenshot and the investigation log. For a nonstandard Chrome installation set `PARROT_CHROME` to the browser executable.

## Choose a workflow

| Task | Start here | Result |
| --- | --- | --- |
| Evaluate an agent’s work | [Scorecard lesson](docs/scorecard.md) | A CSV showing which requirements passed and which need attention |
| Research a page | [Source collection](examples/research.json) | Page snapshot with source URL and a CSV of links |
| Export a web table | [Inventory export](examples/inventory.json) | A CSV you can open in Excel or LibreOffice |
| Prepare a request | [Draft form](examples/draft.json) | A filled form with a verified summary and saved snapshot |
| Investigate a regression | [Visual walkthrough](docs/walkthrough.md) | Reproduction evidence and a release-blocking ticket draft |
| Update a document | [File tutorial](docs/guide.md) | A revised text file and original backup |

![Equipment desk showing the source table and a draft for Studio to collect a desk lamp](docs/equipment.png)

Try these two equipment examples without a model. Start `node examples/fixture.mjs` in one terminal. In a second terminal in the repo, run

```sh
node src/cli.js workflow examples/inventory.json
node src/cli.js workflow examples/draft.json
```

To inspect a workflow without executing it, use `node src/cli.js preview examples/draft.json`. When running the workflow, review each action and type `yes` to continue. Open `.openparrot/workspace/` to find the exports. Stop the sample server with Ctrl+C. [Follow the illustrated guide](docs/walkthrough.md) to adapt the examples.

## Connect an MCP assistant

Add this entry to your client's MCP server settings. Replace both absolute paths with paths on your machine. Use `pwd` inside the repo to find the first directory. If your client cannot find Node, replace `node` with the output of `which node`.

```json
{
  "mcpServers": {
    "openparrot": {
      "command": "node",
      "args": ["/absolute/path/Openparrot/src/cli.js", "mcp"],
      "env": {
        "PARROT_HOME": "/absolute/path/Openparrot/.openparrot",
        "PARROT_DENY": "screen,point,type,key"
      }
    }
  }
}
```

1. Restart your client. Look for a tool named `computer`. The example disables desktop access.
2. Ask your assistant to “Open https://example.com, read the first paragraph, and save the paragraph and URL in source.md using Openparrot.”
3. While each call is pending, run `node src/cli.js review` from the repo in another terminal. Check the target and arguments. Type `yes` to approve once. Any other answer denies it. Repeat for each call.
4. Look in `.openparrot/workspace/`. The assistant supplies the intelligence, so this mode needs no provider key in Openparrot.

The review prompt shows exactly what the assistant requested. This illustrated example approves one navigation.

<img src="docs/review.png" width="650" alt="Terminal example approving navigation to example.com once">

If review finds nothing, check that both processes use the same absolute `PARROT_HOME`. Requests expire after 90 seconds. Set your client timeout above that if possible. If the client times out, deny any outstanding request before retrying.

## Run an agent directly

Use an interactive terminal. Set the provider key in your environment using your usual secret manager, then choose a model ID available to your account. The following examples use a POSIX shell.

```sh
export PROVIDER=openai
export MODEL=gpt-4.1-mini
export PARROT_DENY=screen,point,type,key
node src/cli.js run "Read https://example.com and save a summary with its source URL in research.md"
```

| PROVIDER | Environment variables in addition to MODEL |
| --- | --- |
| openai (default) | OPENAI_API_KEY |
| anthropic | ANTHROPIC_API_KEY |
| google (Gemini) | GOOGLE_GENERATIVE_AI_API_KEY |
| deepseek | MODEL_KEY |
| compatible | MODEL_KEY and BASE_URL including any API path such as /v1 |

Choose a model that follows JSON instructions. Screenshots require image input. Model calls can incur charges. A run allows up to 24 planning steps per invocation. The model can make mistakes, including claiming success prematurely. Check the result.

## Remember and resume

```sh
node src/cli.js history
node src/cli.js show RUN_ID
node src/cli.js resume RUN_ID
node src/cli.js run "Repeat the research for a different website, https://example.org" COMPLETED_RUN_ID
```

Replace the IDs with values from history. Resume gives the planner the last 12 entries and a fresh browser. Inspect the last step first. A crash can leave an action with an unknown outcome. Verify any external effects before approving a retry. Supplying a completed ID shares its action arguments as an example with the model. Every new action still needs approval.

## Before giving an agent access

**Use a disposable account and a private workspace.** Approved reads can send page contents, files or the main screen to the model or MCP client. Run history is plaintext. Desktop input can operate any focused app, including a terminal. Review the [security boundaries](SECURITY.md) before enabling it.

This is an early release. Browser control targets one Chrome tab per session. See [desktop setup](docs/guide.md#desktop-setup) for Windows, macOS and Linux X11. Wayland users can still automate Chrome and files. There is no built-in search index. Research uses the browser to visit sources and interact with search pages.

See the [operator guide](docs/guide.md) for actions, desktop permissions and troubleshooting. See [contributing](CONTRIBUTING.md) for the code map and tests. Released under the [MIT license](LICENSE).

## Build Openparrot with us

I’m looking for engineers, designers, accessibility testers and technical writers. Help make computer control more reliable on the devices you use. Start with a [scoped project](CONTRIBUTING.md#open-projects), [propose a workflow](https://github.com/Dennisabari/Openparrot/issues/new?template=workflow.md), or [report a reproducible bug](https://github.com/Dennisabari/Openparrot/issues/new?template=bug.md). First-time contributors are welcome.

## Review the project

I’d love an honest review from anyone who tries Openparrot. Which action did you hesitate to approve? Was there enough information to make that decision? Did your application behave differently from the example?

[Share a review on GitHub](https://github.com/Dennisabari/Openparrot/issues/new?template=review.md) or send me a private note. Please keep real customer data, private screenshots and credentials out of public reports. Follow [SECURITY.md](SECURITY.md) for vulnerabilities.

## Support Openparrot

If Openparrot helped you build something or learn how computer-use agents work, you can support continued development with an optional donation. I also appreciate bug reports, documentation improvements and reviews.

**USDT on TRON (TRC20)**

<img src="docs/usdt-trc20.png" width="296" alt="QR code for Openparrot’s TRON donation address, also printed below">

Scan with your wallet or copy the address below. The QR code contains only the address.

```text
TMDFXCpJDu9s5jynr88gdsAr42WLLL1F1x
```

> [!IMPORTANT]
> **Before sending USDT, select the TRON (TRC20) network.** After scanning the QR code or pasting the address, compare the entire recipient address in your wallet with the one printed above. If the address or network doesn't match, do not send.

## Talk to me

**Invite me to an AI training project.** I’m interested in evaluating model responses, designing scoring rubrics, reviewing training examples and testing how agents handle real computer tasks. [Email me about your project](mailto:Dennisabarijohn@gmail.com?subject=AI%20training%20project) with the task, the expertise you need and your timeline.

I’m also available for engineering roles, technical collaborations, conference talks, workshops and live demonstrations. If you’re building a team working on AI agents or computer use, I’d love to hear what you’re trying to solve. For a speaking invitation, please include the audience, date, time zone and format.

**Dennis Abari** · Software Engineer · Generalist AI Trainer · Creator of Openparrot
[Email me at Dennisabarijohn@gmail.com](mailto:Dennisabarijohn@gmail.com) · [Connect on LinkedIn](https://www.linkedin.com/in/abaridennisjohn)
