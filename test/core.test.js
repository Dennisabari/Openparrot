import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, symlink, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { Computer, Action } from "../src/actions.js";
import { gate, connect, request } from "../src/session.js";
import { agent } from "../src/agent.js";
import { MockLanguageModelV3 } from "ai/test";

async function temp(t) {
  const root = await mkdtemp(join(tmpdir(), "parrot-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

test("deny before execution and reject unrecognized input", async () => {
  const act = gate({ execute: assert.fail }, () => false, ["screen"]);
  await assert.rejects(act({ op: "click", selector: "button" }), /denied/);
  await assert.rejects(act({ op: "screen" }), /Disabled/);
  for (const name of ["../x", "/tmp/x", "a/b", ".env"]) {
    assert.equal(Action.safeParse({ op: "load", name }).success, false);
  }
  assert.equal(
    Action.safeParse({ op: "open", url: "file:///etc/passwd" }).success,
    false,
  );
});

test("no overwrites or symlink reads", async (t) => {
  const root = await temp(t);
  const act = gate(new Computer(root), () => true);
  const create = { op: "create", name: "draft", content: "ok" };
  await act(create);
  await assert.rejects(act(create), /EEXIST/);
  await act({ op: "move", name: "draft", to: "final" });
  await symlink(join(root, "final"), join(root, "draft"));
  await assert.rejects(act({ op: "load", name: "draft" }), /regular/);
  assert.equal(await act({ op: "load", name: "final" }), "ok");
});

test("expired requests fail closed", async () => {
  assert.equal(await request(connect(":memory:"), "test", 0), false);
});

test("MCP client discovers and calls the gated tool over stdio", async (t) => {
  const home = await temp(t);
  const client = new Client({ name: "test", version: "1" });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["src/cli.js", "mcp"],
      env: { PARROT_HOME: home },
    }),
  );
  t.after(() => client.close());
  assert.equal((await client.listTools()).tools[0].name, "computer");
  const db = connect(join(home, "state.sqlite"));
  const timer = setInterval(
    () => db.exec("UPDATE requests SET decision=1"),
    50,
  );
  try {
    const reply = await client.callTool({
      name: "computer",
      arguments: { action: { op: "list" } },
    });
    assert.equal(reply.content[0].text, "[]");
  } finally {
    clearInterval(timer);
    db.close();
  }
});

test("planner resumes after interruption without replaying a completed step", async () => {
  const db = connect(":memory:");
  let calls = 0;
  const model = new MockLanguageModelV3({
    doGenerate: async () => {
      if (++calls === 2) throw Error("offline");
      return {
        content: [
          {
            type: "text",
            text: calls === 1 ? '{"op":"list"}' : '{"done":"verified"}',
          },
        ],
        finishReason: { unified: "stop" },
        usage: { inputTokens: {}, outputTokens: {} },
        warnings: [],
      };
    },
  });
  await assert.rejects(
    agent(db, () => [], model, "list files"),
    /offline/,
  );
  const { id } = db.prepare("SELECT id FROM runs").get();
  await agent(db, assert.fail, model, null, id);
  assert.equal(db.prepare("SELECT completed FROM runs").get().completed, 1);
});

test("edits require a unique passage and preserve the original", async (t) => {
  const act = gate(new Computer(await temp(t)), () => true);
  await act({ op: "create", name: "note", content: "one one two" });
  const change = {
    op: "edit",
    name: "note",
    find: "one",
    replacement: "three",
  };
  await assert.rejects(act(change), /exactly one/);
  await act({ ...change, find: "two" });
  assert.equal(await act({ op: "load", name: "note.bak" }), "one one two");
  assert.equal(await act({ op: "load", name: "note" }), "one one three");
});

test("approval cannot be reused after navigation or shared across concurrent requests", async () => {
  let url = "https://example.com/";
  const decision = Promise.withResolvers();
  const computer = {
    session: { page: { url: () => url } },
    execute: assert.fail,
  };
  const act = gate(computer, () => decision.promise);
  const pending = act({ op: "click", selector: "button" });
  await assert.rejects(act({ op: "read" }), /pending/);
  url = "https://example.org/";
  decision.resolve(true);
  await assert.rejects(pending, /changed/);
});
