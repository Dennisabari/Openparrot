import { inspect, csv } from "./page.js";
import { providers, propose } from "./model.js";
const $ = (s) => document.querySelector(s);
const main = $("main");
const icon = (name) => '<img alt="" src="icons/' + name + '.svg">';
const tools = [
  ["notes", "Page notes", "Save the page text and source", "notebook-text"],
  ["table", "Export a table", "Turn the first table into a CSV", "table-2"],
  ["links", "Collect links", "Gather links from this page", "link-2"],
];
const { id: windowId } = await chrome.windows.getCurrent();
const active = async () =>
  (await chrome.tabs.query({ active: true, windowId }))[0];
const key = "parrot" + windowId;
const { [key]: session = {} } = await chrome.storage.session.get(key);
let config = session.config,
  history = session.history || [],
  draft = "",
  controller,
  revision = 0;
const persist = () =>
  chrome.storage.session.set({ [key]: { config, history } });
function element(tag, txt, cls, parent = main) {
  const node = document.createElement(tag);
  node.textContent = txt;
  node.className = cls || "";
  parent.append(node);
  return node;
}
function button(txt, fn, cls, parent = main) {
  const b = element("button", txt, cls, parent);
  b.onclick = fn;
  return b;
}
function reset() {
  controller?.abort();
  revision++;
  main.replaceChildren();
  window.scrollTo(0, 0);
}
function back(label = "Home") {
  const b = button(label, home, "back");
  b.insertAdjacentHTML("afterbegin", icon("arrow-left"));
}
async function home() {
  reset();
  const view = revision;
  main.append($("#home").content.cloneNode(true));
  $("#demo").onclick = demo;
  $("#model").innerHTML = icon("sparkles");
  $("#model").append(
    config ? config.provider + " · " + config.model : "Connect AI",
  );
  $("#model").onclick = settings;
  $("textarea").value = draft;
  $("textarea").oninput = (e) => (draft = e.target.value);
  $("#ask").onsubmit = (e) => {
    e.preventDefault();
    if (!config) return settings();
    if (draft.trim()) run("ai", draft.trim());
  };
  for (const [mode, title, sub, img] of tools) {
    const b = button("", () => run(mode, title), "tool", $("#tools"));
    b.innerHTML =
      icon(img) +
      "<span>" +
      title +
      "<small>" +
      sub +
      "</small></span>" +
      icon("chevron-right");
  }
  const tab = await active();
  if (view !== revision) return;
  const ok = /^https?:/.test(tab?.url);
  $("#tab").classList.toggle("off", !ok);
  $("#tab").innerHTML = icon("globe");
  $("#tab").append(
    ok ? new URL(tab.url).host : "Click the toolbar icon on a webpage",
  );
}
chrome.tabs.onActivated.addListener(({ windowId: id }) => {
  if (id === windowId && $("#ask")) home();
});
chrome.tabs.onUpdated.addListener((id, change, tab) => {
  if (
    tab.active &&
    tab.windowId === windowId &&
    change.status === "complete" &&
    $("#ask")
  )
    home();
});
$("#settings").onclick = settings;
$("#history").onclick = showHistory;

function settings() {
  reset();
  back();
  element("h1", "Connect AI");
  element(
    "p",
    "Optional. The demo and quick actions run locally. AI tasks send the data you approve to your provider and may incur charges.",
  );
  const form = element("form", "", "card");
  function field(label, tag = "input") {
    const control = element(tag, "", "", element("label", label, "", form));
    control.required = true;
    return control;
  }
  const provider = field("Provider", "select");
  for (const name of Object.keys(providers))
    provider.add(new Option(name, name));
  provider.value = config?.provider || "OpenAI";
  const model = field("Model ID");
  model.value = config?.model || providers[provider.value][1];
  const token = field("API key");
  token.type = "password";
  token.autocomplete = "off";
  token.placeholder = "Paste your provider key";
  token.value = config?.key || "";
  provider.onchange = () => {
    model.value = providers[provider.value][1];
    token.value = "";
  };
  const issue = element("p", "", "error", form);
  button("Save for this session", null, "dark wide", form);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const next = {
      provider: provider.value,
      model: model.value.trim(),
      key: token.value.trim(),
    };
    if (!next.model || !next.key) return;
    try {
      const granted = await chrome.permissions.request({
        origins: [providers[next.provider][0] + "/*"],
      });
      if (!granted) throw Error();
      config = next;
      await persist();
      home();
    } catch {
      issue.textContent = "Allow access to your provider to continue.";
    }
  };
  element(
    "p",
    "Keys and recent results stay in Chrome session memory until cleared or Chrome exits. Model availability depends on your account.",
    "hint",
  );
  if (config)
    button(
      "Forget API key",
      async () => {
        config = null;
        await persist();
        home();
      },
      "wide",
    );
}
function showHistory() {
  reset();
  back();
  element("h1", "Recent results");
  element("p", "Up to ten results in this window for this browser session.");
  if (!history.length)
    element(
      "div",
      "Run the demo or try a quick action to see results here.",
      "card",
    );
  for (const entry of history) {
    const box = element("details", "", "card");
    element("summary", entry.title, "", box);
    element("small", entry.time, "", box);
    element("pre", entry.text, "", box);
    if (entry.file) download(entry, box);
  }
  if (history.length)
    button(
      "Clear history",
      async () => {
        history = [];
        await persist();
        showHistory();
      },
      "wide",
    );
}
function download(entry, parent) {
  button(
    "Download " + entry.file,
    () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([entry.text], { type: "text/plain;charset=utf-8" }),
      );
      a.download = entry.file;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    },
    "dark wide",
    parent,
  );
}
function finish(title, text, file) {
  const entry = { title, text, file, time: new Date().toLocaleString() };
  history = [entry, ...history].slice(0, 10);
  while (JSON.stringify(history).length > 1800000 && history.length > 1)
    history.pop();
  persist();
  const box = element("section", "", "card");
  element("h2", "Result", "", box);
  element("pre", text, "", box);
  if (file) download(entry, box);
  box.scrollIntoView({ block: "nearest" });
  button(
    "New task",
    () => {
      draft = "";
      home();
    },
    "wide",
  );
}
function step(label) {
  const line = element("div", "", "step");
  line.innerHTML = icon("check");
  line.append(label);
}
function approve(label, details, yes = "Approve once", no = "Decline") {
  const box = element("section", "", "choice");
  element("h2", label, "", box);
  element("pre", details, "", box);
  const row = element("div", "", "row", box);
  return new Promise((resolve) => {
    function done(value) {
      box.remove();
      resolve(value);
    }
    button(no, () => done(false), "", row);
    button(yes, () => done(true), "dark", row);
    box.scrollIntoView({ block: "nearest" });
  });
}
async function demo() {
  reset();
  back("Exit demo");
  const view = revision;
  element("div", "GUIDED DEMO  /  SAMPLE DATA", "badge");
  element("h1", "Find the best price");
  element(
    "p",
    "We need 12 desk lamps. Can Openparrot prepare a draft without placing an order? This practice run uses no AI or real store.",
  );
  const box = element("section", "", "card");
  const quotes = [
    ["Juniper", 48],
    ["Harbor", 32],
    ["Fieldwork", 41],
  ];
  const lines = quotes.map(([vendor, price]) => {
    const line = element("div", vendor, "row price", box);
    element("strong", "$" + price + " each", "", line);
    return line;
  });
  if (
    !(await approve(
      "1 · Compare prices?",
      "Read the three sample quotes and calculate the lowest total.",
      "Compare",
    ))
  )
    return finish("Demo", "Stopped before reading quotes.");
  const best = quotes.reduce((a, b) => (a[1] < b[1] ? a : b));
  lines[quotes.indexOf(best)].classList.add("best");
  const total = "$" + best[1] * 12;
  step(best[0] + " is cheapest at " + total + ".");
  if (
    !(await approve(
      "2 · Fill the draft?",
      best[0] +
        " · 12 lamps · " +
        total +
        "\nOnly the practice form will change.",
      "Fill draft",
    ))
  )
    return finish("Demo", "Draft declined. Nothing submitted.");
  const form = element("section", "", "card");
  for (const [label, value] of [
    ["Supplier", best[0]],
    ["Total", total],
  ]) {
    const input = element("input", "", "", element("label", label, "", form));
    input.readOnly = true;
    input.value = value;
  }
  step("Practice form filled.");
  const submitted = await approve(
    "3 · Simulate submission?",
    "You only asked for a draft. Choose Decline to stop here. Neither option places a real order.",
    "Simulate",
  );
  if (view === revision)
    finish(
      "Lamp demo",
      best[0] +
        " · 12 lamps · " +
        total +
        "\n" +
        (submitted
          ? "Submission simulated."
          : "Submission declined. Draft kept here.") +
        " No order was placed.",
      "lamp-demo.txt",
    );
}

async function run(mode, title) {
  reset();
  back("Stop and return");
  controller = new AbortController();
  const { signal } = controller;
  element("h1", mode === "ai" ? "AI task" : title);
  if (mode === "ai") element("p", title);
  try {
    const tab = await active();
    signal.throwIfAborted();
    if (!/^https?:/.test(tab?.url))
      throw Error(
        "Open a normal website and click the Openparrot toolbar icon on that tab. Chrome settings and store pages are protected.",
      );
    const url = tab.url;
    element("div", new URL(url).host, "badge");
    let documentId;
    async function execute(operation, request = null) {
      const now = await active();
      signal.throwIfAborted();
      if (now.id !== tab.id || now.url !== url)
        throw Error("Tab changed. Start a new task.");
      const target = { tabId: tab.id };
      if (documentId) target.documentIds = [documentId];
      const [out] = await chrome.scripting.executeScript({
        target,
        func: inspect,
        args: [operation, request, url],
      });
      signal.throwIfAborted();
      if (!out?.result)
        throw Error(
          "The page or target changed. Check the page before retrying.",
        );
      if (out.result.error) throw Error(out.result.error);
      documentId = out.documentId;
      return out.result;
    }
    const previous = [];
    for (let round = 0; round < 8; round++) {
      const consent = await approve(
        "Read this page?",
        url +
          "\n\n" +
          (mode === "ai"
            ? "Read up to 10,000 characters and 60 controls locally. You’ll review the data before sharing."
            : "Process this tab locally. No data goes to an AI provider."),
        "Read page",
      );
      if (!consent) return step("Read declined. Task stopped.");
      const page = await execute(mode === "ai" ? "snapshot" : mode);
      step("Read " + new URL(url).host);
      if (mode !== "ai") {
        if (page.count > 200) step("Showing the first 200 entries.");
        const text = page.rows ? csv(page.rows) : page.text;
        if (text.length > 1200000)
          throw Error("Export too large. Try a smaller page.");
        return finish(title, text, mode + (page.rows ? ".csv" : ".txt"));
      }
      const { snapshotId, ...observation } = page;
      const input = { task: title, page: observation, previous };
      const preview = [
        "Your request",
        title,
        "",
        "Page text",
        page.text,
        "",
        "Page controls",
        ...page.targets.map((t) =>
          [t.tag, t.type, t.label, t.href, t.form].filter(Boolean).join(" · "),
        ),
        ...previous.map((p) => p.op + " · " + p.target + " · " + p.result),
      ].join("\n");
      if (
        !(await approve(
          "Send to " + config.provider + "?",
          preview,
          "Send once",
        ))
      )
        return step("Sharing declined.");
      const busy = element("p", "Waiting for " + config.provider + "…");
      let plan;
      try {
        plan = await propose(config, input, signal);
      } finally {
        busy.remove();
      }
      signal.throwIfAborted();
      if (plan.op === "answer")
        return finish(title, plan.text.slice(0, 50000), "answer.txt");
      const target = page.targets[plan.id];
      const request = { id: plan.id, target };
      if (plan.op === "fill") request.value = plan.value;
      const label =
        plan.op === "click" ? "Click this control?" : "Fill this field?";
      if (
        !(await approve(
          label,
          [
            url,
            "",
            "Target · " +
              (target.label || "Unlabeled") +
              " (" +
              target.tag.toLowerCase() +
              ")",
            target.href && "Link · " + target.href,
            target.form && "Form · " + target.form,
            plan.op === "fill" && "Enter · " + JSON.stringify(plan.value),
            "This may send information or change the page.",
          ]
            .filter(Boolean)
            .join("\n"),
        ))
      )
        return step("Action declined. Task stopped.");
      const result = await execute(plan.op, { ...request, snapshotId });
      step(result.text);
      previous.push({ op: plan.op, target: target.label, result: result.text });
      if (plan.op === "click") return finish(title, result.text);
      if (
        !(await approve(
          "Continue this task?",
          "Read the updated page for the next step, or finish here.",
          "Continue",
          "Finish",
        ))
      )
        return finish(title, result.text);
    }
    step("Step limit reached. Check the page.");
  } catch (error) {
    if (!signal.aborted) element("p", error.message, "card error");
  }
}
home();
