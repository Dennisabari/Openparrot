import { z } from "zod";
import { Action } from "./actions.js";
import { describe } from "./session.js";

// A saved observation is always displayed and approved as a normal create.
// Page text cannot supply a selector, path or a later operation.
const save = z.strictObject({
  op: z.literal("save"),
  name: z.string().min(1),
  format: z.enum(["json", "csv", "text"]),
});
const plan = z
  .array(z.union([Action, save]))
  .min(1)
  .max(50);

function cell(value) {
  // Spreadsheet applications can interpret untrusted cells as formulas.
  const s = /^[\s\uFEFF]*[=+@-]/u.test(value) ? "'" + value : value;
  return '"' + s.replaceAll('"', '""') + '"';
}

export function serialize(result, format) {
  if (format === "json") return JSON.stringify(result, null, 2);
  if (format === "text" && typeof result === "string") return result;
  if (format === "csv" && Array.isArray(result?.rows))
    return result.rows.map((row) => row.map(cell).join(",")).join("\r\n");
  throw Error("Expected a matching observation before save");
}

export async function workflow(input, act, log = console.log) {
  const steps = plan.parse(input);
  let result;
  for (const [i, step] of steps.entries()) {
    const action =
      step.op === "save"
        ? Action.parse({
            op: "create",
            name: step.name,
            content: serialize(result, step.format),
          })
        : step;
    log("Step " + (i + 1) + "/" + steps.length + " · " + action.op);
    result = await act(action);
    log(result?.png ? "Screen captured" : describe(result));
  }
  return result;
}
