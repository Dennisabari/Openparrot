# Build Openparrot with me

I’m Dennis Abari, a Software Engineer, Generalist AI Trainer and the creator of Openparrot. I welcome contributions from first-time open-source contributors, researchers and experienced engineers. A careful account of where an approval prompt confused you is useful even if you never change a line of code.

## Your first contribution

1. Run [the illustrated demo](docs/walkthrough.md). Pick one behavior you can observe, such as the result of declining a click.
2. [Share a review](https://github.com/Dennisabari/Openparrot/issues/new?template=review.md), [report a bug](https://github.com/Dennisabari/Openparrot/issues/new?template=bug.md), or choose a project below. For a larger design change, explain the expected behavior before you start coding.
3. Fork the repository, clone your fork, and create a branch with `git switch -c improve-table-export`. Choose a name that describes your change.
4. Make one focused improvement. For a bug fix, add a test that fails before your change and passes afterward.
5. Push your branch to your fork and open a pull request against `Dennisabari/Openparrot` on `main`. Explain how I can reproduce your result and which platforms you tested.

## Trace one action through the code

Follow a click from the model in [agent.js](src/agent.js), a tool call in [mcp.js](src/mcp.js), or a saved plan in [workflow.js](src/workflow.js). Each route reaches the gate in [session.js](src/session.js). What stops a rejected click from reaching [actions.js](src/actions.js)? Find the denial test in [core.test.js](test/core.test.js) and try changing the selector.

## Development setup

Use Node 24. Run `npm ci`, `npm test`, then `npm run demo` with Chrome installed. Format changes with `npx prettier --write src test`. Tests use temporary directories, an in-memory planner fixture and a real stdio MCP client. They need no credentials.

Start in src/cli.js. Both agent.js and mcp.js call the gate in session.js. It validates the action, checks disabled operations, serializes approval and dispatches to actions.js. Native inputs live in desktop.js. The Folio sample application lives in extension/folio.js. Its controller is extension/lab.js. Regenerate Openparrot-Demo.html using standalone() in src/demo.js after changing these files.

When adding an operation, update the Zod union, implement the adapter and document all side effects. Add a denial test and a success test. Keep protocol stdout clean. In pull requests include reproduction steps and the platforms you verified. Use synthetic data in examples.

## Open projects

Pick a project, open a [proposal](https://github.com/Dennisabari/Openparrot/issues/new?template=workflow.md) and describe how you will verify it. A fork and pull request are enough to contribute.

| Project | What to ship | How to demonstrate it |
| --- | --- | --- |
| AI training · evaluation | Write a [scorecard](docs/scorecard.md) for a synthetic task | Show one correctly completed task and one plausible mistake that the checks catch |
| First contribution · table fixtures | Add a local table with quotes, Unicode and empty cells | Verify the exported CSV in a regression test |
| Desktop engineering · Wayland | Explore consent-based desktop portals with a visible session indicator | Demonstrate start, deny and revoke in an isolated session |
| Accessibility · forms | Add a sample form navigable by accessible labels | Complete it without coordinates or a submit action |
| Reliability · recovery | Show ambiguous actions before resuming a model run | Simulate a crash after dispatch and ensure no automatic replay |
| Documentation · platform guides | Contribute a walkthrough for your operating system | Include version, permissions and screenshots using only synthetic data |

Run `node examples/verify.mjs` to check the equipment workflows and scoring example in Chrome. The script intercepts navigation and uses a temporary output folder. Run `node docs/render.mjs` to regenerate the illustrated review prompts. Desktop adapter tests stub system commands. Manual tests should use a disposable account and a blank document.

## Support Openparrot

If you prefer to contribute financially, I welcome optional [USDT donations on TRON (TRC20)](README.md#support-openparrot). You’ll find the wallet address in the README.

## Collaborations and invitations

Want to invite me to an AI training project, discuss an engineering role or book a talk? [Email me](mailto:Dennisabarijohn@gmail.com) or [message me on LinkedIn](https://www.linkedin.com/in/abaridennisjohn). For public technical discussions, use a GitHub issue so other contributors can learn from the conversation.

## Test the Chrome extension

Run `node node_modules/playwright-core/cli.js install chromium --no-shell` and `node examples/verify-extension.mjs` after installing dependencies. The test uses a temporary profile, grants the test copy access to a loopback fixture and mocks an AI response. It loads the panel document directly. Verify the actual toolbar gesture separately by following the [setup guide](docs/chrome/README.md).

After editing extension files, recreate the ZIP from inside the extension folder with `zip -r ../Openparrot-Chrome.zip manifest.json *.js *.html *.css icons -x '*.DS_Store'`. Check that manifest.json sits at the archive root and that the ZIP contains no test permissions or credentials.

## Keep the live demo and screenshots current

The GitHub Pages homepage embeds `extension/lab.html` directly. Test **Run the demo**, **Restart**, both decisions and the report download whenever you change the sample app. Keep the standalone HTML in sync by running the following command from the repository root.

```sh
node --input-type=module -e 'import {standalone} from "./src/demo.js"; import {writeFile} from "node:fs/promises"; await writeFile("Openparrot-Demo.html",await standalone())'
```

Run `node docs/chrome/capture.mjs` with the test browser installed to capture the side panel on synthetic Folio QA pages. The script prints a temporary directory. Inspect its PNGs before copying them to `docs/chrome/`. The research brief uses a simulated response. For the inbox, test and ticket screens, use the matching images from `examples/verify-extension.mjs`.
