// Count repeated lines independently. A moved line isn't a new fact.
function unmatched(lines, reference) {
  const remaining = new Map();
  for (const line of reference)
    remaining.set(line, (remaining.get(line) || 0) + 1);
  return lines.filter((line) => {
    const count = remaining.get(line) || 0;
    if (!count) return true;
    remaining.set(line, count - 1);
    return false;
  });
}
export function compare(before, after) {
  const lines = (s) =>
    s
      .split(/\r?\n/)
      .map((line) => line.trim().replace(/\s+/g, " "))
      .filter(Boolean);
  const a = lines(before),
    b = lines(after);
  return { added: unmatched(b, a), removed: unmatched(a, b) };
}
export function report(notes) {
  return notes
    .map((note, i) =>
      [
        String(i + 1) + ". " + note.title,
        note.url,
        note.time,
        "",
        note.text,
      ].join("\n"),
    )
    .join("\n\n────────────────────\n\n");
}

// Only the notebook supplies citations. Never trust a model-generated URL.
export function brief(findings, notes) {
  if (!Array.isArray(findings) || !findings.length || findings.length > 12)
    throw Error("Expected 1–12 findings.");
  return findings
    .map(({ claim, source, quote }) => {
      const note = notes[source - 1];
      if (
        !Number.isInteger(source) ||
        !note ||
        typeof claim !== "string" ||
        !claim.trim() ||
        typeof quote !== "string" ||
        !quote.trim() ||
        !note.text.includes(quote)
      )
        throw Error("An excerpt did not match its source. No brief was saved.");
      return [
        claim,
        "“" + quote + "”",
        "[" + source + "] " + note.title,
        note.url,
      ].join("\n");
    })
    .join("\n\n");
}
