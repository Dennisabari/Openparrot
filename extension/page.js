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
    const table = [...document.querySelectorAll("table")].find(visible);
    if (!table)
      return { error: "No visible HTML table found. Try a different page." };
    return {
      rows: [...table.rows]
        .slice(0, 200)
        .map((r) =>
          [...r.cells].slice(0, 40).map((c) => c.innerText.slice(0, 1000)),
        ),
      count: table.rows.length,
    };
  }
  const describe = (el, id) => ({
    id,
    tag: el.tagName,
    type: el.type || "",
    label: clean(
      el.labels?.[0]?.innerText ||
        el.getAttribute("aria-label") ||
        el.innerText ||
        el.placeholder ||
        el.name ||
        el.title,
    ),
    href: el.tagName === "A" ? el.href : "",
    form: el.form?.action || "",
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
        "a[href],button,input:not([type]),input[type=text],input[type=email],input[type=search],textarea",
      ),
    ]
      .filter(allowed)
      .slice(0, 60);
    const targets = elements.map(describe);
    const snapshotId = crypto.randomUUID();
    globalThis.openparrotTargets = { elements, targets, snapshotId };
    return { text, targets, snapshotId };
  }
  const state = globalThis.openparrotTargets;
  const el = state?.elements[request.id];
  if (
    !el?.isConnected ||
    !allowed(el) ||
    state.snapshotId !== request.snapshotId ||
    JSON.stringify(describe(el, request.id)) !==
      JSON.stringify(state.targets[request.id]) ||
    JSON.stringify(Object.entries(state.targets[request.id]).sort()) !==
      JSON.stringify(Object.entries(request.target).sort())
  )
    throw Error("Target changed");
  globalThis.openparrotTargets = null;
  if (mode === "fill" && el.matches("input,textarea")) {
    el.focus();
    Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(el),
      "value",
    ).set.call(el, request.value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return {
      text:
        el.value === request.value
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
