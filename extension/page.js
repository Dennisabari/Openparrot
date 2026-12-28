// Chrome serializes this function into its isolated world on the chosen tab.
// Keep element references there so a re-render cannot silently retarget a click.
export function inspect(mode, request, url) {
  if (location.href !== url || document.visibilityState !== "visible")
    throw Error("Page changed");
  const visible = (el) =>
    el.getClientRects().length &&
    el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const clean = (value) =>
    String(value || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 240);
  const text = document.body.innerText.slice(0, 10000);
  if (mode === "clip") {
    const selected = window.getSelection()?.toString().trim();
    if (!selected)
      return {
        error:
          "Highlight a passage on the page first, then try Save a quote again.",
      };
    if (selected.length > 5000)
      return { error: "Select a shorter passage (up to 5,000 characters)." };
    return { text: selected, title: document.title.slice(0, 300) };
  }
  if (mode === "changes")
    return {
      text,
      title: document.title.slice(0, 300),
      truncated: document.body.innerText.length > 10000,
    };
  if (mode === "fields") {
    const fields = [
      ...document.querySelectorAll("input,select,textarea"),
    ].filter(
      (el) =>
        visible(el) &&
        !el.matches(
          "input[type=hidden],input[type=submit],input[type=button],input[type=reset],input[type=image]",
        ),
    );
    if (!fields.length) return { error: "No visible form fields found." };
    return {
      count: fields.length,
      rows: [
        ["Field", "Type", "Requirement"],
        ...fields
          .slice(0, 200)
          .map((el, i) => [
            clean(
              el.labels?.[0]?.innerText ||
                el.getAttribute("aria-label") ||
                el.name ||
                el.placeholder,
            ) || "Field " + (i + 1),
            el.type,
            el.required || el.getAttribute("aria-required") === "true"
              ? "Required"
              : "Not marked required",
          ]),
      ],
    };
  }
  if (mode === "tables") {
    const tables = [...document.querySelectorAll("table")].filter(visible);
    if (!tables.length)
      return { error: "No visible HTML table found. Try a different page." };
    const token = crypto.randomUUID();
    globalThis.parrotTables = { token, tables };
    return {
      token,
      options: tables.slice(0, 50).map((table, index) => ({
        index,
        label:
          clean(table.caption?.innerText || table.rows[0]?.innerText) ||
          "Untitled table",
        count: table.rows.length,
      })),
    };
  }
  if (mode === "notes")
    return { text: document.title + "\n" + url + "\n\n" + text };
  if (mode === "links") {
    const links = [...document.links].filter(
      (el) => visible(el) && /^https?:$/.test(el.protocol),
    );
    return {
      rows: [
        ["Label", "URL"],
        ...links
          .slice(0, 200)
          .map((el) => [clean(el.innerText), el.href.slice(0, 2000)]),
      ],
      count: links.length,
    };
  }
  if (mode === "table") {
    const stored = globalThis.parrotTables;
    const table = stored?.tables[request.index];
    if (
      !table?.isConnected ||
      !visible(table) ||
      stored.token !== request.token
    )
      return { error: "The table changed. Please choose it again." };
    return {
      rows: [...table.rows]
        .slice(0, 200)
        .map((r) =>
          [...r.cells].slice(0, 40).map((c) => c.innerText.slice(0, 1000)),
        ),
      count: table.rows.length,
    };
  }
  const blankEditor = (el) =>
    el.isContentEditable &&
    el.hasAttribute("contenteditable") &&
    !el.parentElement?.isContentEditable &&
    !el.textContent &&
    !el.querySelector(":not(br)") &&
    el.getAttribute("aria-label")?.trim() &&
    el.getAttribute("aria-disabled") !== "true" &&
    el.getAttribute("aria-readonly") !== "true";
  const describe = (el, id) => ({
    id,
    tag: el.tagName,
    type: blankEditor(el) ? "blank-editor" : el.type || "",
    label: clean(
      el.labels?.[0]?.innerText ||
        el.getAttribute("aria-label") ||
        (el.tagName !== "SELECT" && el.innerText) ||
        el.placeholder ||
        el.name ||
        el.title,
    ),
    href: el.tagName === "A" ? el.href : "",
    form: el.form?.action || "",
    ...(el.tagName === "SELECT"
      ? {
          options: Array.from(el.options)
            .filter((o) => !o.matches(":disabled"))
            .slice(0, 50)
            .map((o) => ({
              label: clean(o.text),
              value: o.value.slice(0, 240),
            })),
        }
      : {}),
    ...(el.type === "checkbox" ? { checked: el.checked } : {}),
  });
  const allowed = (el) =>
    visible(el) &&
    !el.matches(
      ":disabled,[readonly],[autocomplete*=cc-],[autocomplete*=password]",
    ) &&
    !/password|credit.card|cvv|passcode|security.code|one.time.code/i.test(
      [el.name, el.id, el.autocomplete, describe(el, 0).label].join(" "),
    );
  if (mode === "snapshot") {
    const elements = [
      ...document.querySelectorAll(
        "a[href],button,input:not([type]),input[type=text],input[type=email],input[type=search],input[type=checkbox],select:not([multiple]),textarea,[contenteditable]",
      ),
    ]
      .filter(
        (el) =>
          (!el.hasAttribute("contenteditable") || blankEditor(el)) &&
          allowed(el),
      )
      .slice(0, 60);
    const targets = elements.map(describe);
    const snapshotId = crypto.randomUUID();
    const nodes = [...document.querySelectorAll("table")]
      .filter(visible)
      .slice(0, 10);
    const tables = nodes.map((table, id) => ({
      id,
      headers: Array.from(table.rows[0]?.cells || [])
        .slice(0, 40)
        .map((c) => clean(c.innerText)),
      rows: table.rows.length - 1,
    }));
    globalThis.openparrotTargets = {
      elements,
      targets,
      snapshotId,
      nodes,
      tables,
      values: elements.map((el) => el.value),
    };
    return { text, targets, tables, snapshotId };
  }
  const state = globalThis.openparrotTargets;
  if (mode === "analyze") {
    const table = state?.nodes[request.id];
    if (
      !table?.isConnected ||
      !visible(table) ||
      state.snapshotId !== request.snapshotId
    )
      return { error: "Table changed. Read the page again." };
    if (
      table.rows.length > 501 ||
      Array.from(table.rows).some((r) => r.cells.length > 40)
    )
      return { error: "Choose a smaller table (500 data rows, 40 columns)." };
    const rows = Array.from(table.rows, (r) =>
      Array.from(r.cells, (c) => c.innerText.trim()),
    );
    if (
      JSON.stringify(rows[0]) !==
        JSON.stringify(state.tables[request.id].headers) ||
      JSON.stringify(rows).length > 250000
    )
      return { error: "Headers changed or table too large." };
    return { rows };
  }
  const el = state?.elements[request.id];
  if (
    !el?.isConnected ||
    !allowed(el) ||
    state.snapshotId !== request.snapshotId ||
    JSON.stringify(describe(el, request.id)) !==
      JSON.stringify(state.targets[request.id]) ||
    state.values[request.id] !== el.value ||
    JSON.stringify(
      state.targets[request.id],
      Object.keys(state.targets[request.id]).concat("label", "value").sort(),
    ) !==
      JSON.stringify(
        request.target,
        Object.keys(request.target).concat("label", "value").sort(),
      )
  )
    return { error: "Target changed. No action was taken.", stale: true };
  globalThis.openparrotTargets = null;
  if (mode === "fill" && blankEditor(el)) {
    el.focus();
    if (document.activeElement !== el || !blankEditor(el))
      return { verified: false, text: "Editor changed during focus." };
    const selection = window.getSelection();
    selection.collapse(el, 0);
    document.execCommand("insertText", false, request.value);
    const verified = el.isConnected && el.innerText === request.value;
    return {
      verified,
      text: verified
        ? "Draft inserted. Verify before sending."
        : "Editor outcome uncertain. Check the draft.",
    };
  }
  if (mode === "check" && el.matches("input[type=checkbox]")) {
    if (el.checked !== request.checked) el.click();
    const verified = el.isConnected && el.checked === request.checked;
    return {
      verified,
      text: verified
        ? "Checkbox state confirmed."
        : "Checkbox outcome uncertain.",
    };
  }
  if (
    (mode === "fill" && el.matches("input:not([type=checkbox]),textarea")) ||
    (mode === "select" &&
      el.matches("select:not([multiple])") &&
      state.targets[request.id].options.some((o) => o.value === request.value))
  ) {
    el.focus();
    Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(el),
      "value",
    ).set.call(el, request.value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return {
      verified: el.isConnected && el.value === request.value,
      text:
        el.isConnected && el.value === request.value
          ? "Field updated."
          : "Check the field. The page changed its value.",
    };
  }
  if (
    mode === "click" &&
    el.matches("button,a[href]") &&
    (el.tagName !== "A" || /^https?:$/.test(el.protocol))
  ) {
    el.click();
    return { text: "Click sent. Check the page to confirm the outcome." };
  }
  throw Error("Unsupported target");
}

export function csv(rows) {
  return rows
    .map((row) =>
      row
        .map((value) => {
          const s = /^\s*[=+@-]/.test(value) ? "'" + value : value;
          return '"' + s.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
}
