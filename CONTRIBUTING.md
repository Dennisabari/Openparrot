# Contributing

Use Node 24. Run `npm ci`, `npm test`, then `npm run demo` with Chrome installed. Format changes with `npx prettier --write src test`. Tests use temporary directories, an in-memory planner fixture and a real stdio MCP client. They need no credentials.

Start in src/cli.js. Both agent.js and mcp.js call the gate in session.js. It validates the action, checks disabled operations, serializes approval and dispatches to actions.js. Native inputs live in desktop.js. The deterministic browser fixture is isolated in demo.js.

When adding an operation, update the Zod union, implement the adapter and document all side effects. Add a denial test and a success test. Keep protocol stdout clean. In pull requests include reproduction steps and the platforms you verified. Use synthetic data in examples.
