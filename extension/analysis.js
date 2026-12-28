// Shared by the side panel, CLI and MCP. Models choose columns, never code.
export function analyze(rows, query) {
  const [header, ...data] = rows;
  if (!header?.length || !data.length)
    throw Error("A header and at least one data row are required.");
  const { metric, group, column, filter } = query;
  if (!["count", "sum", "average", "min", "max", "unique"].includes(metric))
    throw Error("Unsupported metric");
  function index(label) {
    const i = header.indexOf(label);
    if (
      typeof label !== "string" ||
      !label.trim() ||
      i === -1 ||
      header.lastIndexOf(label) !== i
    )
      throw Error("Missing or ambiguous column: " + label);
    return i;
  }
  const groupBy = group == null ? -1 : index(group);
  const valueAt = metric === "count" ? -1 : index(column);
  const where = filter == null ? -1 : index(filter.column);
  if (where >= 0 && typeof filter.equals !== "string")
    throw Error("Use a text filter.");
  const buckets = new Map();
  let excluded = 0;
  const skipped = [];
  for (const [i, row] of data.entries()) {
    if (row.length !== header.length) {
      skipped.push(i + 2);
      continue;
    }
    if (
      where >= 0 &&
      row[where].trim().toLowerCase() !== filter.equals.trim().toLowerCase()
    ) {
      excluded++;
      continue;
    }
    const name = groupBy < 0 ? "All records" : row[groupBy].trim();
    let value = valueAt < 0 ? 1 : row[valueAt].trim();
    if (!name || value === "") {
      skipped.push(i + 2);
      continue;
    }
    if (!["unique", "count"].includes(metric)) {
      // Reject mixed units, currencies, ranges and ambiguous separators.
      if (
        !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value) ||
        Math.abs(Number(value)) > 1e12
      ) {
        skipped.push(i + 2);
        continue;
      }
      value = Number(value);
    }
    if (!buckets.has(name)) buckets.set(name, []);
    buckets.get(name).push(value);
  }
  const ranked = Array.from(buckets, ([key, values]) => {
    let result;
    switch (metric) {
      case "count":
        result = values.length;
        break;
      case "unique":
        result = new Set(values).size;
        break;
      case "max":
        result = Math.max(...values);
        break;
      case "min":
        result = Math.min(...values);
        break;
      default:
        result =
          values.reduce((sum, x) => sum + x, 0) /
          (metric === "average" ? values.length : 1);
    }
    return [key, result, values.length];
  }).sort((a, b) => b[1] - a[1]);
  return {
    metric,
    group,
    column,
    filter,
    examined: data.length,
    excluded,
    skipped,
    rows: [
      [
        group || "Scope",
        metric + (valueAt < 0 ? "" : " · " + column),
        "Used rows",
      ],
      ...ranked.map(([key, n, size]) => [
        key,
        String(Number(n.toFixed(6))),
        String(size),
      ]),
    ],
  };
}

export function summary(result) {
  const { examined, excluded, skipped, rows, filter } = result;
  return [
    filter ? "Filter: " + filter.column + " = " + filter.equals : "All rows",
    examined +
      " examined · " +
      excluded +
      " filtered out · " +
      skipped.length +
      " skipped",
    skipped.length
      ? "Skipped row numbers (header = 1): " + skipped.join(", ")
      : "",
    rows.length === 1
      ? "No usable matches."
      : rows.map((r) => r.join("  |  ")).join("\n"),
  ]
    .filter(Boolean)
    .join("\n");
}

// Parse the quoted tab-separated text copied by common spreadsheet editors.
export function pastedTable(text) {
  if (text.length > 250000) throw Error("Paste at most 250,000 characters.");
  const rows = [],
    row = [];
  let cell = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === "\t" || c === "\n" || c === "\r") {
      row.push(cell);
      cell = "";
      if (c !== "\t") {
        rows.push(row.splice(0));
        if (c === "\r" && text[i + 1] === "\n") i++;
      }
    } else cell += c;
  }
  if (quoted) throw Error("Unclosed quoted cell.");
  if (row.length || cell) rows.push([...row, cell]);
  if (rows.length < 2 || rows.length > 501 || rows.some((r) => r.length > 40))
    throw Error("Include a header and 1–500 data rows, up to 40 columns.");
  return rows;
}
