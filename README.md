# Openparrot

Give an AI assistant a browser, a file workspace and a pair of hands on macOS. Review each action in your terminal before it happens.

Openparrot runs locally as a **stdio MCP server**, a **model-driven CLI**, or a single-action command. The same validator and approval checks sit in front of all three. Bring an existing MCP assistant or connect a model directly.

![Openparrot compares three quotes, prepares a $384 request and blocks submission](docs/preview.png)

## Try it in two minutes

Install [Node.js](https://nodejs.org/) 24 with npm and [Google Chrome](https://www.google.com/chrome/). In a terminal, run

```sh
git clone https://github.com/Dennisabari/Openparrot.git
cd Openparrot
npm ci
npm run demo
```

The demo opens a local fixture in headless Chrome. A scripted buyer reads three quotes from the accessibility tree, calculates the best price for 12 lamps, fills the form and attempts to submit it. A fixed demo policy rejects the click. The script checks the form was never submitted and reads back the report it wrote.

Expect **Harbor — 12 lamps for $384** and a temporary folder containing `preview.png` and `quote.md`. No model, account or purchase is involved. For a nonstandard Chrome installation set `PARROT_CHROME` to the browser executable.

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
2. Ask your assistant to “Open https://example.com, read the heading, and save the heading and URL in source.md using Openparrot.”
3. While each call is pending, run `node src/cli.js review` from the repo in another terminal. Check the target and arguments. Type `yes` to approve once. Any other answer denies it. Repeat for each call.
4. Look in `.openparrot/workspace/`. The assistant supplies the intelligence, so this mode needs no provider key in Openparrot.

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

This is an early release. Browser control targets one Chrome tab per session. Native desktop control currently supports macOS only. There is no built-in search index. Research uses the browser to visit sources and interact with search pages.

See the [operator guide](docs/guide.md) for actions, desktop permissions and troubleshooting. See [contributing](CONTRIBUTING.md) for the code map and tests. Released under the [MIT license](LICENSE).
