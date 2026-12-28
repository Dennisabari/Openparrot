#!/usr/bin/env node
import { playbook } from "./playbooks.js";
import { installedApps } from "./apps.js";
import { workflow, plan } from "./workflow.js";
import { readFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { mkdirSync } from "node:fs";
import { Computer } from "./actions.js";
import {
  denied,
  connect,
  gate,
  confirm,
  review,
  request,
  describe,
} from "./session.js";
import { agent, selectModel } from "./agent.js";
import { serve } from "./mcp.js";
import { demo } from "./demo.js";

const [command, arg, example] = process.argv.slice(2);
const home = resolve(process.env.PARROT_HOME || ".openparrot");
const workspace = join(home, "workspace");
const computer = new Computer(workspace);

async function main() {
  if (command === "demo") return demo();
  if (command === "playbook") return console.log(describe(playbook(arg)));
  if (command === "apps") return console.log(describe(installedApps()));
  if (command === "preview") {
    const steps = plan.parse(JSON.parse(await readFile(arg, "utf8")));
    return console.log(
      describe(
        steps.map((action, i) => ({
          step: i + 1,
          ...action,
          disabled: denied(
            action.op === "save" ? "create" : action.op,
            process.env.PARROT_DENY?.split(","),
          ),
        })),
      ),
    );
  }
  mkdirSync(home, { recursive: true, mode: 0o700 });
  const db = connect(join(home, "state.sqlite"));
  const approve =
    command === "mcp" ? (details) => request(db, details) : confirm;
  const act = gate(computer, approve, process.env.PARROT_DENY?.split(","));
  switch (command) {
    case "workflow":
      return workflow(JSON.parse(await readFile(arg, "utf8")), act);
    case "mcp":
      return serve(act, computer);
    case "review":
      return review(db);
    case "history":
      return console.log(
        describe(
          db
            .prepare("SELECT id, goal, completed FROM runs ORDER BY rowid DESC")
            .all(),
        ),
      );
    case "show":
      return console.log(
        describe(
          JSON.parse(
            db.prepare("SELECT history FROM runs WHERE id=?").get(arg)
              ?.history ?? "null",
          ),
        ),
      );
    case "run":
    case "resume":
      if (!arg) throw Error("Supply a goal or run ID");
      return agent(
        db,
        act,
        selectModel(),
        arg,
        command === "resume" && arg,
        example,
      );
    case "do":
      return console.log(describe(await act(JSON.parse(arg))));
    default:
      console.log(
        'openparrot playbook APP | apps | demo | preview FILE | workflow FILE | run "goal" [example-id] | history | show ID | resume ID | do JSON | mcp | review',
      );
  }
}

try {
  await main();
} catch (error) {
  console.error(describe(error.message));
  process.exitCode = 1;
} finally {
  if (command !== "mcp") await computer.close();
}
