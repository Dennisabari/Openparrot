# Openparrot

**An open-source computer-use agent with a Chrome side panel, a command-line interface and an MCP server.**

[**Run the interactive demo →**](https://dennisabari.github.io/Openparrot/) · [Download Chrome 0.3.1](https://raw.githubusercontent.com/Dennisabari/Openparrot/main/Openparrot-Chrome.zip) · [Installation guide](docs/chrome/README.md) · [Developer guide](docs/integration.md)

I’m [Dennis Abari](https://www.linkedin.com/in/abaridennisjohn), a Software Engineer and Generalist AI Trainer. I built Openparrot to explore a question you can test yourself. **How can an agent do useful work while you stay in control of what happens next?**

## Investigate a release blocker in your browser

Six reports arrive before a release. Three people say their edits disappeared. [Open the live demo](https://dennisabari.github.io/Openparrot/) and choose **Run the demo**. No installation, sign-in or API key required.

[![Openparrot compares two editor builds and asks whether to create a P0 issue in Folio](docs/chrome/ticket.png)](https://dennisabari.github.io/Openparrot/)

Watch Openparrot filter the reports, write a line in each editor build and switch documents. Build 2.4.1 says the edit was saved, but the text disappears. Review the reproduction steps, then **Create sample issue** or **Decline**. Download the report to keep the evidence and your decision.

Folio is a working sample app with a deliberately faulty editor. The demonstration uses scripted actions and fictional reports. It never connects to your issue tracker. [Follow the walkthrough](docs/walkthrough.md) or [download the standalone HTML demo](https://github.com/Dennisabari/Openparrot/raw/refs/heads/main/Openparrot-Demo.html).

## Work inside an app

Try a task with a result you can check. [Follow the in-app guide](docs/in-app.md) to run these examples.

| Ask Openparrot to… | What you can review |
| --- | --- |
| Build a quarterly cost review | [Excel formulas and chart, Word report and PowerPoint deck](examples/office-review.json) in Windows desktop Office |
| Cut two clips into an eight-second sequence | [An editable Shotcut project and a silent MP4 preview](examples/rough-cut.json) |
| Move a task to Done | The card in its destination column in managed Chrome |
| Draft a reply | Text inserted into a compatible blank web editor after approval |
| Find a control by name | The foreground app, window, role and label before activation |

Native accessibility and Office adapters are experimental. The video renderer and browser edits have been tested with local examples. Run `node src/cli.js playbook excel` to see how the agent approaches one task. Each catalog entry has guidance. Dedicated integrations are listed above.

## Which apps can I use?

The [app guide](docs/apps.md) lists **68 launch targets** across macOS (58), Windows (42) and Linux (39). Some IDs share an application. Run `node src/cli.js apps` after setup to see likely matches on your computer.

Through the CLI or MCP, ask Openparrot to open Chrome, find text in Word, or step through a Shotcut timeline. It uses the screen, mouse and keyboard with your approval. You can also open an app yourself. Linux desktop input requires X11.

In Chrome, choose from **12 app skills**. Try turning meeting notes into a Notion-ready summary, drafting an Outlook reply or preparing captions for a video editor. Use pasted text for work inside an inaccessible editor. Check each result before sending or importing it.

| Choose a skill | Analyze spreadsheet cells |
| --- | --- |
| ![Chrome task templates](docs/chrome/skills.png) | ![Grouped results from a pasted range](docs/chrome/sheet.png) |

## Try it in Chrome without a terminal

The [Chrome extension](extension) works beside the tab you choose on Windows, macOS and Linux. Spreadsheet lab and the six quick actions run locally without an AI key.

| What you want to do | Choose |
| --- | --- |
| Save passages from multiple tabs and export their sources | **Research notebook** |
| Keep a page’s text, title and URL | **Page notes** |
| Pick a table and download a spreadsheet-ready CSV | **Export a table** |
| Review added and removed lines at the same URL | **Compare page changes** |
| Identify fields marked as required before you enter data | **Form checklist** |
| Export link labels and destinations | **Collect links** |

| Save evidence | Spot changes | Export results |
| --- | --- | --- |
| ![Two saved passages from Folio release tests](docs/chrome/notebook.png) | ![A saved page compared with the current version](docs/chrome/changes.png) | ![Test results for two builds ready to export](docs/chrome/export.png) |

**Optional AI tasks.** Connect OpenAI, Anthropic, Gemini or DeepSeek to ask questions, prepare a form or [compare saved sources](docs/chrome/README.md#research-across-tabs). Review the data before sharing it and approve each proposed click or edit. The notebook checks that each excerpt appears in its source. You still need to verify the interpretation.

**Install the preview.** [Download the ZIP](https://raw.githubusercontent.com/Dennisabari/Openparrot/main/Openparrot-Chrome.zip), extract it and open `chrome://extensions`. Enable **Developer mode**, choose **Load unpacked** and select the folder containing `manifest.json`. Pin the parrot and click it on a webpage. The preview is distributed through GitHub. [Read the illustrated guide](docs/chrome/README.md) or [share feedback](https://github.com/Dennisabari/Openparrot/issues/new?template=review.md).

## How the agent works

The Chrome extension reviews browser actions in the side panel. For file management or native desktop control, use the CLI or connect an MCP assistant. These tools check each proposed action against the allowed input format and your disabled operations, then request approval in a terminal.

Choose how you want to run the full agent.

| If you want to… | Start with… | Who chooses the next action? |
| --- | --- | --- |
| Learn one operation | [The terminal tutorial](docs/guide.md) | You |
| Repeat a known procedure | [A JSON workflow](#choose-a-workflow) | The ordered steps in your file |
| Give an existing assistant computer access | [The MCP server](#connect-an-mcp-assistant) | Your assistant |
| Experiment with models | [The agent CLI](#run-an-agent-directly) | The model you select |

## Try it in two minutes

This is the automated CLI version of the [interactive investigation](https://dennisabari.github.io/Openparrot/).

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

Try the inventory export and draft form examples without a model. Start `node examples/fixture.mjs` in one terminal. In a second terminal in the repo, run

```sh
node src/cli.js workflow examples/inventory.json
node src/cli.js workflow examples/draft.json
```

To inspect a workflow without executing it, use `node src/cli.js preview examples/draft.json`. When running the workflow, review each action and type `yes` to continue. Open `.openparrot/workspace/` to find the exports. Stop the sample server with Ctrl+C. [Follow the workflow guide](docs/guide.md#export-an-inventory) to adapt the examples.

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
        "PARROT_DENY": "launch,apps,shortcut,screen,point,type,key"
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
export PARROT_DENY=launch,apps,shortcut,screen,point,type,key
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

This is an early release. Each CLI or MCP session controls one Chrome tab. See [desktop setup](docs/guide.md#desktop-setup) for Windows, macOS and Linux X11. Wayland users can still automate Chrome and files. There is no built-in search index. Research uses the browser to visit sources and interact with search pages.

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
