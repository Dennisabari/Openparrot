// Run from the repository root. Approve each call in a second terminal.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { resolve } from "node:path";

const client = new Client({ name: "research-notebook", version: "1.0.0" });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [resolve("src/cli.js"), "mcp"],
  env: {
    PARROT_HOME: resolve(process.env.PARROT_HOME || ".openparrot"),
    PARROT_DENY:
      "launch,apps,shortcut,point,screen,type,key,click,fill,check,select,create,edit,move,load,list",
  },
});
async function computer(action) {
  console.log("Run node src/cli.js review in another terminal for", action.op);
  const reply = await client.callTool(
    { name: "computer", arguments: { action } },
    undefined,
    { timeout: 120000 },
  );
  const block = reply.content[0];
  if (reply.isError || block?.type !== "text")
    throw Error("Tool failed or approval was declined");
  return JSON.parse(block.text);
}
try {
  await client.connect(transport);
  await computer({ op: "open", url: "https://example.com" });
  const page = await computer({ op: "read" });
  console.log(JSON.stringify(page, null, 2));
} finally {
  await client.close();
}
