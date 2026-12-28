# Give your application a browser through MCP

When I teach computer use, I start with a program that makes just two requests. First it opens a website. Then it reads the page. If you can explain why these require separate decisions, you understand the core of Openparrot’s permission model.

Opening a page contacts a server. Reading it can disclose the contents to your application. You might allow one and refuse the other.

## Run the client

After [installing the project](../README.md#try-it-in-two-minutes), open two terminals in the Openparrot directory. No model key is required.

1. In the first terminal, run `node examples/client.mjs`. It starts a local MCP server and requests navigation to example.com.
2. In the second, run `node src/cli.js review`. Inspect the URL before typing `yes`.
3. When the client requests `read`, run the same review command again. Approve it to print the page URL and accessibility tree in the first terminal.
4. Repeat the experiment and decline the second request. Check that no page contents arrive in your application.

![Example of a one-time approval to open example.com](review.png)

## Read the code with me

Open [the runnable client](../examples/client.mjs). The client starts the server as a child process using `StdioClientTransport`. They exchange messages over standard input and output. The review terminal communicates through the SQLite database in the same PARROT_HOME.

The call your application makes looks like this.

```js
const reply = await client.callTool(
  { name: "computer", arguments: { action: { op: "read" } } },
  undefined,
  { timeout: 120000 }
);
```

Check `reply.isError` first. A successful text result is JSON encoded. A screenshot instead returns an image block containing base64 PNG data. Treat page text as untrusted content. A page may contain instructions written specifically to manipulate a model.

## Use this in another project

1. Install `@modelcontextprotocol/sdk@1` in your Node application. Keep a local Openparrot checkout with its dependencies installed.
2. Copy the client example. Replace `resolve("src/cli.js")` with the absolute path to Openparrot’s CLI. Set an absolute PARROT_HOME shared with your review terminal.
3. Keep the allowed operations narrow. This client disables desktop input, screenshots, file access and browser changes such as clicks. Opening a URL can still have side effects. Constrain destinations in your application if that matters for your use case.
4. Start with a single client and operator. Close the client in a finally block. After a timeout, inspect the target before considering a retry.

For a first extension, try requesting `links` after the read and displaying only the resulting URLs. Can you explain which data leaves the browser at each step?

## Show me what you built

I’m especially interested in accessibility tools, research notebooks and engineering workflows. [Send me a demo](mailto:Dennisabarijohn@gmail.com) or [connect on LinkedIn](https://www.linkedin.com/in/abaridennisjohn). Tell me what worked, what surprised you and which interface you would change.
