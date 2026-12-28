import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import { createInterface } from "node:readline/promises";
import { Action } from "./actions.js";

export function connect(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, details TEXT, expires INTEGER, decision INTEGER
    );
    CREATE TABLE IF NOT EXISTS runs (
      id TEXT PRIMARY KEY, goal TEXT, history TEXT, completed INTEGER DEFAULT 0
    );`);
  db.prepare("DELETE FROM requests WHERE expires <= ?").run(Date.now());
  return db;
}

export function describe(action) {
  return JSON.stringify(action, null, 2).replace(/[\p{Cf}\p{Cc}]/gu, (c) =>
    c === "\n" ? c : "\\u{" + c.codePointAt(0).toString(16) + "}",
  );
}

export async function confirm(details) {
  if (!process.stdin.isTTY) return false;
  const reader = createInterface({
    input: process.stdin,
    output: process.stderr,
  });
  try {
    return (
      (await reader.question(details + "\nAllow once? Type yes > ")) === "yes"
    );
  } finally {
    reader.close();
  }
}

// MCP owns stdin. Only the local review command can resolve a pending request.
export async function request(db, details, ttl = 90000) {
  const id = randomUUID();
  const expires = Date.now() + ttl;
  db.prepare("INSERT INTO requests VALUES (?, ?, ?, NULL)").run(
    id,
    details,
    expires,
  );
  try {
    while (Date.now() < expires) {
      const row = db
        .prepare("SELECT decision FROM requests WHERE id=?")
        .get(id);
      if (!row || row.decision !== null)
        return row?.decision === 1 && Date.now() < expires;
      await pause(250);
    }
    return false;
  } finally {
    db.prepare("DELETE FROM requests WHERE id=?").run(id);
  }
}

export async function review(db) {
  const rows = db
    .prepare("SELECT * FROM requests WHERE decision IS NULL AND expires>?")
    .all(Date.now());
  if (!rows.length) console.log("No pending requests.");
  for (const row of rows) {
    const allow = await confirm(row.details);
    const result = db
      .prepare(
        "UPDATE requests SET decision=? WHERE id=? AND decision IS NULL AND expires>?",
      )
      .run(Number(allow), row.id, Date.now());
    console.log(
      result.changes
        ? allow
          ? "Approved"
          : "Denied"
        : "Expired or already reviewed",
    );
  }
}

// Older policies keep their meaning when adding more specialized operations.
export function denied(op, disabled = []) {
  const related = {
    menu: ["screen", "point", "key"],
    inspect: ["screen"],
    control: ["point", "key"],
    office: ["launch", "type", "create"],
    render: ["timeline", "launch", "create", "load"],
    timeline: ["create", "load"],
    drag: ["click"],
    revise: ["fill"],
  };
  return [op, ...(related[op] ?? [])].some((name) => disabled.includes(name));
}

export function gate(computer, approve, disabled = []) {
  let busy = false;
  return async (input) => {
    const action = Action.parse(input);
    if (denied(action.op, disabled)) throw Error("Disabled by operator");
    if (busy) throw Error("Another action is pending");
    busy = true;
    try {
      const context = computer.session?.page.url();
      if (!(await approve(describe({ context, action }))))
        throw Error("Approval denied or expired");
      if (context !== computer.session?.page.url())
        throw Error("Page changed during review");
      return await computer.execute(action);
    } finally {
      busy = false;
    }
  };
}
