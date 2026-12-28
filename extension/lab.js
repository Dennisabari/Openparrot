import "./folio.js";
const $ = (selector) => document.querySelector(selector);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let paused = false;
const events = [];
function step(message, progress) {
  events.push(message);
  const line = document.createElement("li");
  line.textContent = message;
  $("#log").append(line);
  $("#bar").style.width = progress + "%";
}
$("#pause").onclick = () => {
  paused = !paused;
  $("#status").textContent = paused ? "Paused" : "Working";
  $("#pause").textContent = paused ? "Resume" : "Pause";
};
async function wait(ms) {
  await sleep(ms);
  while (paused) await sleep(100);
}
async function operate(selector, value) {
  const el = $(selector);
  if (!el?.getClientRects().length)
    throw Error("The view changed. Restart the investigation.");
  el.scrollIntoView({ block: "nearest" });
  const r = el.getBoundingClientRect();
  Object.assign($("#cursor").style, {
    left: r.left + r.width * 0.72 + "px",
    top: r.top + r.height * 0.57 + "px",
  });
  el.classList.add("focused");
  await wait(420);
  if (value === undefined) el.click();
  else {
    el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }
  el.classList.remove("focused");
  await wait(240);
}
async function testBuild(build) {
  await operate("#build", build);
  const marker = "Release checklist · Save the final revision";
  await operate("#doc", marker);
  await operate("#two");
  await operate("#one");
  if ($("#build").value !== build || !$("#one").classList.contains("active"))
    throw Error("Editor state changed during the test.");
  const passed = $("#doc").value === marker;
  const row = document.createElement("div");
  row.className = "test";
  const title = document.createElement("b");
  title.textContent = "Build " + build;
  const badge = document.createElement("i");
  badge.className = passed ? "pass" : "fail";
  badge.textContent = passed ? "PASS · Edit retained" : "FAIL · Edit lost";
  row.append(title, badge);
  $("#tests").append(row);
  step(
    build + (passed ? " retained the edit." : " lost the edit on return."),
    passed ? 43 : 62,
  );
  await wait(750);
  return passed;
}
function action(label, fn, primary = true) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  if (primary) b.className = "primary";
  $("#decision").append(b);
}
function decision(text) {
  $("#decision").replaceChildren();
  const p = document.createElement("p");
  p.textContent = text;
  $("#decision").append(p);
}
const fields = ["subject", "priority", "owner", "related", "body"];
function finalize(approved) {
  $("#ticket").inert = true;
  const outcome = approved ? "FOL-109 created" : "Draft declined";
  if (approved) {
    $("#issueTitle").textContent = "FOL-109 · Open";
    $("#count").textContent = "1";
    $("#state").textContent = "Saved in this sample tab only.";
  } else {
    $("#state").textContent = "Declined · No ticket created.";
  }
  $("#status").textContent = "Finished";
  step(outcome, 100);
  decision(
    "Nothing was sent outside this tab. Download the evidence and decision log for your review.",
  );
  const text = [
    outcome,
    "Folio · Sample investigation",
    "",
    ...fields.map((f) => $("#" + f).value),
    "",
    ...events,
  ].join("\n");
  action("Download report", () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    link.download = "folio-investigation.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  });
  action("Run again", () => location.reload(), false);
}
async function investigate() {
  $("#status").textContent = "Working";
  $("#decision").hidden = true;
  $("#pause").hidden = false;
  $("#cursor").hidden = false;
  await operate('[data-view="reports"]');
  await operate("#query", "Data loss");
  const records = [...document.querySelectorAll(".record")];
  if (
    !records.length ||
    records.some((row) => !row.textContent.includes("2.4.1"))
  )
    throw Error("Reports changed. Restart to try again.");
  const ids = records
    .map((row) => row.querySelector("span").textContent)
    .join(", ");
  step("Grouped " + records.length + " related reports on 2.4.1.", 22);
  await wait(650);
  await operate('[data-view="lab"]');
  $("#tests").replaceChildren();
  const baseline = await testBuild("2.4.0");
  const candidate = await testBuild("2.4.1");
  if (!baseline || candidate)
    throw Error("Regression not confirmed. No ticket prepared.");
  await operate('[data-view="issues"]');
  await operate("#subject", "Switching notes discards edits in 2.4.1");
  await operate("#priority", "P0 · Release blocker");
  await operate("#owner", "Editor team");
  await operate("#related", ids);
  await operate(
    "#body",
    "1. Edit Release notes and wait for the saved message.\n2. Open Meeting notes, then return.\n3. Compare the text with the original edit.\n\nExpected: The edit persists, as in 2.4.0.\nActual: 2.4.1 displays a blank document.",
  );
  step("Drafted a P0 issue for the Editor team.", 85);
  $("#ticket").inert = true;
  $("#status").textContent = "Review";
  decision(
    "Create this release blocker in the sample tracker? Review the evidence and linked reports first.",
  );
  action("Create sample issue", () => finalize(true));
  action("Decline", () => finalize(false), false);
}
$("#start").onclick = async () => {
  try {
    await investigate();
  } catch (err) {
    $("#status").textContent = "Stopped";
    decision(err.message);
  } finally {
    $("#pause").hidden = true;
    $("#cursor").hidden = true;
    $("#decision").hidden = false;
    $("#decision").scrollIntoView({ block: "nearest" });
  }
};
