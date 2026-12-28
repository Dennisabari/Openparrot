// Small offline application used by the demo. The controller operates its
// rendered controls, just as a person can when exploring the sample.
const $ = (id) => document.getElementById(id);
const reports = [
  ["R-208", "Edits disappear after switching notes", "2.4.1", "Data loss"],
  ["R-207", "Dark theme resets on launch", "2.4.1", "Display"],
  ["R-206", "Latest paragraph missing on return", "2.4.1", "Data loss"],
  ["R-205", "Search results load slowly", "2.4.0", "Search"],
  ["R-204", "Unsaved text lost on tab change", "2.4.1", "Data loss"],
  ["R-203", "Misaligned toolbar icons", "2.4.0", "Display"],
];
function render() {
  const matches = reports.filter((r) =>
    r.join(" ").toLowerCase().includes($("query").value.toLowerCase()),
  );
  $("total").textContent = reports.length;
  $("matched").textContent = matches.length;
  $("records").replaceChildren();
  for (const [id, title, build, category] of matches) {
    const row = document.createElement("div");
    row.className = "record";
    for (const [tag, text] of [
      ["span", id],
      ["b", title],
      ["span", build],
      ["i", category],
    ]) {
      const cell = document.createElement(tag);
      cell.textContent = text;
      if (text === "Data loss") cell.className = "loss";
      row.append(cell);
    }
    $("records").append(row);
  }
}
$("query").oninput = render;
render();
for (const button of document.querySelectorAll("[data-view]")) {
  button.onclick = () => {
    for (const article of document.querySelectorAll("article"))
      article.hidden = article.id !== button.dataset.view;
    document.querySelector("nav .active")?.classList.remove("active");
    button.classList.add("active");
  };
}
document.querySelector("nav button").click();
let current, documents;
function openDoc(id) {
  current = id;
  $("doc").value = documents[id];
  for (const tab of ["one", "two"])
    $(tab).classList.toggle("active", id === tab);
  $("autosave").textContent = "Document loaded";
}
$("build").onchange = () => {
  documents = { one: "", two: "Team standup · Monday" };
  openDoc("one");
};
$("build").onchange();
$("one").onclick = () => openDoc("one");
$("two").onclick = () => openDoc("two");
$("doc").oninput = () => {
  // Intentional regression: the second version reports success but drops edits.
  if ($("build").value === "2.4.0") documents[current] = $("doc").value;
  $("autosave").textContent = "Saved automatically";
};
$("ticket").onsubmit = (e) => e.preventDefault();
$("restart").onclick = () => location.reload();
