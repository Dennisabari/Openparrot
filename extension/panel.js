import { skills, suggested, calendar, subtitles } from "./skills.js";
import { actionKey } from "./planner.js";
import { analyze as calculateRows, summary, pastedTable } from "./analysis.js";
import { inspect, csv } from "./page.js";
import { providers, propose } from "./model.js";
import { compare, report, brief } from "./research.js";
const $ = (s) => document.querySelector(s);
const main = $("main");
const icon = (name) => '<img alt="" src="icons/' + name + '.svg">';
const tools = [
  [
    "notebook",
    "Research notebook",
    "Collect quotes from multiple tabs",
    "book-open",
  ],
  ["notes", "Page notes", "Save the page text and source", "notebook-text"],
  ["table", "Export a table", "Choose a table and save as CSV", "table-2"],
  [
    "changes",
    "Compare page changes",
    "Check a page against a saved copy",
    "git-compare",
  ],
  ["fields", "Form checklist", "See fields and requirements", "clipboard-list"],
  ["links", "Collect links", "Gather links from this page", "link-2"],
];
const { id: windowId } = await chrome.windows.getCurrent();
const active = async () =>
  (await chrome.tabs.query({ active: true, windowId }))[0];
const key = "parrot" + windowId;
const { [key]: session = {} } = await chrome.storage.session.get(key);
let notes = session.notes || [],
  snapshots = session.snapshots || [];
let config = session.config,
  history = session.history || [],
  draft = "",
  controller,
  revision = 0;
const persist = () =>
  chrome.storage.session.set({ [key]: { config, history, notes, snapshots } });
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
  $("#library").onclick = skillLibrary;
  $("#sheet").onclick = sheet;
  $("#source").onchange = () =>
    ($("#excerpt").hidden = $("#source").value !== "paste");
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
    if ($("#source").value === "paste" && !$("#excerpt").value.trim())
      return $("#excerpt").focus();
    if (draft.trim())
      run(
        "ai",
        draft.trim(),
        $("#source").value === "paste" ? $("#excerpt").value.trim() : "",
      );
  };
  for (const [mode, title, sub, img] of tools) {
    const b = button(
      "",
      () => (mode === "notebook" ? notebook() : run(mode, title)),
      "tool",
      $("#tools"),
    );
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

async function skillLibrary() {
  reset();
  back();
  const view = revision;
  element("h1", "App skills");
  element(
    "p",
    "Choose a starting prompt, then add your instructions. Use the current website or paste only what you want to share.",
  );
  const tab = await active();
  if (view !== revision) return;
  const first = suggested(tab?.url);
  for (const [i, [title, apps, prompt]] of skills.entries()) {
    const b = button(
      "",
      () => {
        draft = prompt;
        home().then(() => $("textarea")?.focus());
      },
      "tool",
    );
    const span = element("span", title, "", b);
    element("small", apps, "", span);
    b.insertAdjacentHTML("beforeend", icon("chevron-right"));
    if (first === i && first > 0)
      main.insertBefore(b, main.querySelector(".tool"));
  }
}

function sheet() {
  reset();
  back();
  element("h1", "Spreadsheet analysis");
  element(
    "p",
    "Copy cells with a header row from Excel or Sheets. Calculate locally, or ask AI to choose a calculation. Only the headers and question go to the model after approval.",
  );
  const area = element("textarea", "", "box");
  area.placeholder = "Paste a spreadsheet range here";
  area.setAttribute("aria-label", "Spreadsheet data");
  button(
    "Use sample data",
    () => {
      area.value =
        "Team\tStatus\tHours\nEditor\tFail\t6\nSync\tFail\t3\nEditor\tFail\t4\nSync\tPass\t2";
      build();
    },
    "wide",
  );
  const controls = element("div");
  area.oninput = build;
  function build() {
    controls.replaceChildren();
    if (!area.value) return;
    let rows;
    try {
      rows = pastedTable(area.value);
    } catch (e) {
      element("p", e.message, "error", controls);
      return;
    }
    const columns = rows[0];
    const box = element("section", "", "card", controls);
    const pick = (title, choices) => {
      const node = element("select", "", "", element("label", title, "", box));
      for (const choice of choices)
        node.add(new Option(choice || "None", choice));
      return node;
    };
    const metric = pick("Calculation", [
      "count",
      "sum",
      "average",
      "min",
      "max",
      "unique",
    ]);
    const column = pick("Value column (ignored for count)", columns);
    const group = pick("Group by", ["", ...columns]);
    const filter = pick("Filter column", ["", ...columns]);
    const equals = element("input", "", "", box);
    equals.placeholder = "Exact value to include";
    const output = element("section", "", "", controls);
    function calculate(query) {
      output.replaceChildren();
      try {
        const result = calculateRows(rows, query);
        element("h2", "Calculated locally", "", output);
        element("pre", summary(result), "", output);
        download({ text: csv(result.rows), file: "analysis.csv" }, output);
        output.scrollIntoView({ block: "nearest" });
      } catch (err) {
        element("p", err.message, "error", output);
      }
    }
    button(
      "Calculate",
      () =>
        calculate({
          metric: metric.value,
          column: column.value,
          group: group.value || undefined,
          filter: filter.value
            ? { column: filter.value, equals: equals.value }
            : undefined,
        }),
      "wide dark",
      box,
    );
    if (!config) return;
    const ask = element("input", "", "", box);
    ask.placeholder = "Which team has the most failures?";
    button(
      "Ask AI about these columns",
      async () => {
        if (!ask.value.trim()) return ask.focus();
        const input = {
          task: ask.value,
          page: {
            targets: [],
            text: "Only propose an analyze action for table 0.",
            tables: [{ id: 0, headers: columns }],
          },
          previous: [],
        };
        reset();
        back();
        controller = new AbortController();
        const { signal } = controller;
        if (
          !(await approve(
            "Send headers and question?",
            config.provider + "\n" + JSON.stringify(input, null, 2),
            "Send once",
          ))
        )
          return home();
        try {
          const plan = await propose(config, input, signal);
          signal.throwIfAborted();
          if (plan.op !== "analyze")
            throw Error(
              "Ask for a count, total, average, minimum, maximum or unique count.",
            );
          main.append(output);
          calculate(plan.query);
        } catch (err) {
          if (!signal.aborted) element("p", err.message, "error");
        }
      },
      "wide",
      box,
    );
  }
}

function clarify(question) {
  const box = element("section", "", "choice");
  element("h2", "One detail needed", "", box);
  element("p", question, "", box);
  element(
    "small",
    "Do not enter credentials, payment details or private data.",
    "",
    box,
  );
  const input = element("input", "", "", box);
  input.maxLength = 600;
  input.placeholder = "Your reply";
  return new Promise((resolve) => {
    button(
      "Add answer",
      () => {
        if (input.value.trim()) {
          box.remove();
          resolve(input.value.trim());
        }
      },
      "dark wide",
      box,
    );
    input.focus();
  });
}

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
async function analyze() {
  reset();
  back();
  controller = new AbortController();
  const { signal } = controller;
  element("h1", "Compare sources");
  element(
    "p",
    "Your question and all saved passages will go to " +
      config.provider +
      " after review. Check each conclusion against its excerpt.",
  );
  const question = element("textarea", "", "box");
  question.placeholder = "What do the sources agree or disagree about?";
  question.setAttribute("aria-label", "Research question");
  const submit = button(
    "Review sources",
    async () => {
      submit.remove();
      question.readOnly = true;
      const input = {
        question: question.value.trim() || question.placeholder,
        sources: notes.map((n, i) => ({ source: i + 1, text: n.text })),
      };
      if (
        !(await approve(
          "Share with " + config.provider + "?",
          JSON.stringify(input, null, 2),
          "Send once",
        ))
      )
        return notebook();
      const pending = element("p", "Checking source excerpts…");
      try {
        const findings = await propose(config, input, signal);
        signal.throwIfAborted();
        const result = brief(findings, notes);
        finish("Research brief", input.question + "\n\n" + result, "brief.txt");
      } catch (e) {
        if (!signal.aborted) element("p", e.message, "error");
      } finally {
        pending.remove();
      }
    },
    "dark wide",
  );
}
function notebook() {
  reset();
  back();
  element("h1", "Research notebook");
  element(
    "p",
    "Keep up to 30 quotes across tabs in this window. Download them before closing Chrome.",
  );
  button("Save a quote", () => run("clip", "Save a quote"), "dark wide");
  element(
    "p",
    "Select text on the website, then choose Save a quote. On a new site, click the parrot in the toolbar first.",
    "hint",
  );
  if (!notes.length) return;
  const controls = element("section", "", "card");
  if (notes.length >= 2)
    button(
      config ? "Compare sources with AI" : "Connect AI to compare sources",
      config ? analyze : settings,
      "wide",
      controls,
    );
  download({ text: report(notes), file: "research.txt" }, controls);
  download(
    {
      text: csv([
        ["Title", "Source", "Captured", "Quote"],
        ...notes.map((n) => [n.title, n.url, n.time, n.text]),
      ]),
      file: "sources.csv",
    },
    controls,
  );
  for (const [i, note] of notes.entries()) {
    const card = element("section", "", "card");
    element("h2", note.title || "Untitled page", "", card);
    element("small", note.url, "", card);
    element("pre", note.text, "", card);
    button(
      "Remove quote",
      () => {
        notes.splice(i, 1);
        persist();
        notebook();
      },
      "wide",
      card,
    );
  }
}
function changes(page, url) {
  const old = snapshots.find((s) => s.url === url);
  const time = new Date().toLocaleString();
  element(
    "p",
    "Compares text lines at this exact URL when you ask. Reordering and extra spaces are ignored. No background monitoring.",
  );
  if (page.truncated || old?.truncated)
    element("p", "Only the first 10,000 characters are compared.", "hint");
  if (!old) element("pre", page.text);
  else {
    const { added, removed } = compare(old.text, page.text);
    const summary = [
      "Compared with " + old.time,
      url,
      "",
      added.length + " added • " + removed.length + " removed",
      ...added.map((line) => "+ " + line),
      ...removed.map((line) => "− " + line),
    ].join("\n");
    finish("Page changes · " + page.title, summary, "changes.txt");
    button(
      "Forget saved copy",
      () => {
        snapshots = snapshots.filter((s) => s.url !== url);
        persist();
        home();
      },
      "wide",
    );
  }
  if (!old && snapshots.length >= 10)
    return element(
      "p",
      "Ten saved pages reached. Remove a saved copy from History first.",
    );
  button(
    old ? "Replace saved copy" : "Save for comparison",
    () => {
      snapshots = [
        { ...page, url, time },
        ...snapshots.filter((s) => s.url !== url),
      ];
      persist();
      showHistory();
    },
    "dark wide",
  );
}
function chooseTable(options) {
  const box = element("section", "", "card");
  element("h2", "Choose a table", "", box);
  return new Promise((resolve) => {
    for (const t of options)
      button(
        t.index + 1 + ". " + t.label + " · " + t.count + " rows",
        () => {
          box.remove();
          resolve(t.index);
        },
        "table-choice",
        box,
      );
  });
}
function showHistory() {
  reset();
  back();
  element("h1", "Recent results");
  element("p", "Up to ten results in this window for this browser session.");
  for (const s of snapshots) {
    const card = element("section", "", "card");
    element("h2", "Saved for comparison", "", card);
    element("p", s.url, "", card);
    element("small", s.time, "", card);
    button(
      "Remove saved copy",
      () => {
        snapshots = snapshots.filter((x) => x !== s);
        persist();
        showHistory();
      },
      "wide",
      card,
    );
  }
  if (!history.length && !snapshots.length)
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
function demo() {
  chrome.tabs.create({ url: chrome.runtime.getURL("lab.html") });
}

async function run(mode, title, pasted = "") {
  reset();
  back("Stop and return");
  controller = new AbortController();
  const { signal } = controller;
  element("h1", mode === "ai" ? "AI task" : title);
  if (mode === "ai") element("p", title);
  try {
    const tab = await active();
    signal.throwIfAborted();
    if (!pasted && !/^https?:/.test(tab?.url))
      throw Error(
        "Open a normal website and click the Openparrot toolbar icon on that tab. Chrome settings and store pages are protected.",
      );
    let url = pasted ? "" : tab.url;
    element("div", pasted ? "Pasted text only" : new URL(url).host, "badge");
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
      if (out.result.error && !out.result.stale) throw Error(out.result.error);
      documentId = out.documentId;
      return out.result;
    }
    const previous = [],
      attempted = new Set();
    const planBox = element("div");
    for (let round = 0; round < 10; round++) {
      if (round && !pasted) {
        const current = await active();
        signal.throwIfAborted();
        if (
          current.id !== tab.id ||
          !current.url ||
          new URL(current.url).origin !== new URL(url).origin
        )
          throw Error("Tab or site changed. Reconnect and start a new task.");
        url = current.url;
        documentId = undefined;
      }
      const consent =
        pasted ||
        (await approve(
          "Read this page?",
          url +
            "\n\n" +
            (mode === "clip"
              ? "Add your selection, page title and URL to this session’s notebook."
              : mode === "ai"
                ? "Read visible text, controls, options and table headers locally. Review before sharing."
                : "Process this tab locally. No data goes to an AI provider."),
          "Read page",
        ));
      if (!consent) return step("Read declined. Task stopped.");
      let page;
      if (pasted) page = { text: pasted, targets: [], tables: [] };
      else if (mode === "table") {
        const { options, token } = await execute("tables");
        const index = options.length === 1 ? 0 : await chooseTable(options);
        page = await execute("table", { token, index });
      } else page = await execute(mode === "ai" ? "snapshot" : mode);
      if (mode === "clip") {
        if (notes.length >= 30)
          throw Error("Remove a quote before saving another.");
        if (notes.some((n) => n.url === url && n.text === page.text))
          throw Error("This passage is already in your notebook.");
        notes.push({ ...page, url, time: new Date().toLocaleString() });
        persist();
        return notebook();
      }
      if (mode === "changes") return changes(page, url);
      if (!pasted) step("Read " + new URL(url).host);
      if (mode !== "ai") {
        if (page.count > 200) step("Showing the first 200 entries.");
        const text = page.rows ? csv(page.rows) : page.text;
        if (text.length > 1200000)
          throw Error("Export too large. Try a smaller page.");
        return finish(title, text, mode + (page.rows ? ".csv" : ".txt"));
      }
      const { snapshotId, ...observation } = page;
      const input = { task: title, page: observation, previous };
      const preview = JSON.stringify(input, null, 2);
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
      if (plan.plan.length) {
        planBox.className = "card";
        planBox.replaceChildren();
        element("div", "PROPOSED PLAN", "badge", planBox);
        for (const [i, task] of plan.plan.entries())
          element("p", i + 1 + ". " + task, "", planBox);
      }
      if (plan.purpose) element("p", plan.purpose);
      if (plan.op === "ask") {
        const reply = await clarify(plan.question);
        previous.push({ question: plan.question, reply });
        continue;
      }
      if (plan.op === "subtitles") {
        const file = subtitles(plan.cues);
        if (!(await approve("Prepare subtitles?", file, "Prepare file")))
          return step("Declined.");
        return finish(title, file, "captions.srt");
      }
      if (plan.op === "calendar") {
        const file = calendar(plan);
        if (
          !(await approve(
            "Prepare a calendar file?",
            plan.title +
              "\n" +
              plan.start +
              " → " +
              plan.end +
              "\nLocal .ics file only. No invitation will be sent.",
            "Prepare file",
          ))
        )
          return step("Declined.");
        return finish(title, file, "meeting.ics");
      }
      if (plan.op === "answer") {
        const proof = plan.evidence.length
          ? "\n\nMatched excerpts\n" + plan.evidence.join("\n")
          : "";
        const log = previous
          .filter((item) => item.result)
          .map((item) => item.op + " · " + item.target + " · " + item.result);
        return finish(
          title,
          plan.text +
            proof +
            (log.length ? "\n\nActivity\n" + log.join("\n") : ""),
          "answer.txt",
        );
      }
      if (plan.op === "analyze") {
        if (
          !(await approve(
            "Calculate on this page?",
            JSON.stringify(
              { table: page.tables[plan.table], ...plan.query },
              null,
              2,
            ) +
              "\nCalculation runs locally. Earlier page text may include table data. You can review the result before sending it.",
            "Calculate",
          ))
        )
          return step("Declined.");
        const { rows } = await execute("analyze", {
          id: plan.table,
          snapshotId,
        });
        const analysis = calculateRows(rows, plan.query);
        const result = summary(analysis);
        element("pre", result);
        download({ text: csv(analysis.rows), file: "analysis.csv" }, main);
        if (
          result.length > 10000 ||
          !(await approve(
            "Ask AI to interpret?",
            "You will review the calculated result before sharing.",
            "Continue",
            "Finish",
          ))
        )
          return finish(title, result, "analysis.txt");
        previous.push({
          op: "analyze",
          target: "Table " + (plan.table + 1),
          result,
        });
        continue;
      }
      const target = page.targets[plan.id];
      const signature = actionKey(plan, target);
      if (attempted.has(signature))
        throw Error(
          "Stopped a repeated action. Inspect the page before trying again.",
        );
      const request = { id: plan.id, target };
      if (["fill", "select"].includes(plan.op)) request.value = plan.value;
      if (plan.op === "check") request.checked = plan.checked;
      const label = {
        click: "Click this control?",
        fill: "Fill this field?",
        select: "Choose this option?",
        check: "Change this checkbox?",
      }[plan.op];
      if (
        !(await approve(
          label,
          [
            url,
            "Target · " +
              (target.label || "Unlabeled") +
              " (" +
              target.tag.toLowerCase() +
              ")",
            target.href && "Link · " + target.href,
            target.form && "Form · " + target.form,
            plan.op === "select" &&
              "Option · " +
                target.options.find((o) => o.value === plan.value).label,
            plan.op === "check" && (plan.checked ? "Check" : "Uncheck"),
            plan.value !== undefined && "Value · " + JSON.stringify(plan.value),
            "This may send information or change the page.",
          ]
            .filter(Boolean)
            .join("\n"),
        ))
      )
        return step("Action declined. Task stopped.");
      attempted.add(signature);
      const result = await execute(plan.op, { ...request, snapshotId });
      if (result.stale) {
        element("p", result.error, "error");
        if (
          !(await approve(
            "Replan from this page?",
            "The original target changed. Read a fresh snapshot and review a new proposal.",
            "Replan",
            "Stop",
          ))
        )
          return;
        attempted.delete(signature);
        previous.push({
          op: plan.op,
          target: target.label,
          result: result.error,
        });
        continue;
      }
      step(result.text);
      previous.push({ op: plan.op, target: target.label, result: result.text });
      if (result.verified === false)
        return finish(title, result.text, "outcome.txt");
      if (
        !(await approve(
          "Continue this task?",
          "Review the updated page before another step. A click alone cannot confirm success.",
          "Continue",
          "Finish",
        ))
      )
        return finish(
          title,
          previous
            .map((p) => p.result)
            .filter(Boolean)
            .join("\n"),
          "activity.txt",
        );
    }
    step("Step limit reached. Check the page.");
  } catch (error) {
    if (!signal.aborted) element("p", error.message, "card error");
  }
}
home();
