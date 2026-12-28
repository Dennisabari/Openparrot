import { applications } from "./apps.js";

// Guidance only. Every effect still goes through the normal action gate.
const groups = [
  [
    "chrome edge firefox safari brave",
    "Research comparison",
    "Open separate tabs for the requested sources. Find each relevant passage and capture its URL. Compare conflicting claims in a source table.",
    "Match each quotation to its visible source. Use Playwright only in the separate managed Chrome tab.",
  ],
  [
    "word pages writer onlyoffice",
    "Structured report",
    "Start a blank document. Draft an executive summary, apply heading styles to sections, and use the insert menu for a contents table if available. Windows Word supports office/report.",
    "Review heading order in the outline and check the last paragraph.",
  ],
  [
    "excel numbers calc",
    "Variance review",
    "In a new sheet enter labels, planned and actual columns. Compute actual minus planned, sum each column and chart the two series. Windows Excel supports office/budget.",
    "Compare totals against source rows. Check chart labels and negative differences.",
  ],
  [
    "powerpoint keynote impress",
    "Briefing deck",
    "Create a presentation with a title, one slide per finding and a closing decision. Use native slide layouts. Windows PowerPoint supports office/deck.",
    "Inspect slide sorter for count and order. Check for overflowing text.",
  ],
  [
    "notion obsidian notes onenote",
    "Project register",
    "Create a draft page in the approved space. Organize decisions, owners and due dates into sections. Turn outstanding work into checkboxes. Preserve links to source notes.",
    "Compare owners and deadlines against the source. Treat shared spaces as immediately visible.",
  ],
  [
    "teams slack discord whatsapp signal telegram",
    "Channel handoff",
    "Find the exact conversation, inspect relevant messages and group blockers by owner. Draft a handoff in the approved composer. Avoid Enter.",
    "Confirm destination and draft text. Leave unsent.",
  ],
  [
    "zoom",
    "Meeting preparation",
    "Open meeting details. Compare the scheduled time with the agenda and inspect the selected speaker and microphone in settings.",
    "Read back device names and time zone. Stop before joining or recording.",
  ],
  [
    "outlook mail thunderbird evolution",
    "Email triage",
    "Search by subject and sender. Compare the latest reply with the original request, identify missing attachments and prepare a draft.",
    "Check thread, recipients and quoted context. Leave unsent.",
  ],
  [
    "calendar reminders",
    "Schedule review",
    "Review the proposed day for conflicts. Prepare a draft event or reminder with explicit time zone and recurrence.",
    "Check date, recurrence and guests before saving. Avoid invitations.",
  ],
  [
    "resolve finalcut imovie shotcut kdenlive clipchamp",
    "Rough cut",
    "Use a duplicate project. Locate clips by name, set in and out points, and assemble them on the requested track. For Shotcut use timeline with workspace files and render for a silent preview.",
    "Check both sides of every cut and the end time. Ask before replacing media or exporting.",
  ],
  [
    "obs",
    "Scene setup",
    "In a test scene add the intended capture source. Fit it to the canvas, reposition overlays and inspect the mixer.",
    "Check preview for private windows and clipped content. Do not go live.",
  ],
  [
    "audacity",
    "Audio cleanup",
    "In a duplicate project select the specified region, inspect its waveform and preview a noise reduction or normalization setting.",
    "Compare peak levels and listen for clipping before applying changes.",
  ],
  [
    "vlc music spotify rhythmbox",
    "Playback review",
    "Find the requested material, check duration and organize a private playback queue in the requested order.",
    "Check queue order and privacy. Avoid account changes or public playlists.",
  ],
  [
    "figma canva freeform inkscape",
    "Design review",
    "Duplicate the approved frame or page, align elements using the arrange controls and check spacing at the requested size.",
    "Compare dimensions and labels. Check shared workspace visibility.",
  ],
  [
    "paint krita gimp photos",
    "Image preparation",
    "Use a copy. Crop to the requested ratio, resize with proportions locked and inspect the result at full scale.",
    "Verify dimensions and destination. Keep the original intact.",
  ],
  [
    "blender",
    "Scene review",
    "Select the named object in the outliner, inspect its transform, adjust a duplicate and frame it in camera view.",
    "Check camera framing and render dimensions before any render.",
  ],
  [
    "preview evince okular",
    "Document audit",
    "Search the PDF for each required term and inspect adjacent text, page numbers and exceptions.",
    "Cite page numbers with short matching passages.",
  ],
  [
    "vscode kate gnomeText text",
    "Scoped refactor",
    "Find exact references, inspect context and edit one occurrence at a time. Use the comparison view where available.",
    "Review the diff and remaining matches. Do not execute workspace commands.",
  ],
  [
    "github",
    "Change review",
    "Inspect the current repository and branch. Review each changed file and summarize hunks by purpose.",
    "Check the file count. Stop before committing or pushing.",
  ],
  [
    "files dolphin dropbox onedrive",
    "File organization",
    "Inspect names, types and sync status. Propose groups and check each destination for collisions before moving approved files.",
    "Check source and destination counts. Report sync errors.",
  ],
  [
    "calculator",
    "Reconciliation",
    "Compute individual subtotals and compare them against a separate calculation of the grand total.",
    "Read the final display and report rounding differences.",
  ],
  [
    "snipping",
    "Capture review",
    "Choose the requested region mode and delay. Capture only the approved area and annotate the relevant control.",
    "Check the preview for private data before saving.",
  ],
  [
    "shortcuts",
    "Automation audit",
    "Open the requested shortcut in the editor and trace inputs, conditional branches and network actions without running it.",
    "Report all external destinations and missing permissions.",
  ],
];

export function playbook(app) {
  if (!Object.hasOwn(applications, app)) throw Error("Unknown app");
  const [, task, steps, verify] = groups.find(([ids]) =>
    ids.split(" ").includes(app),
  );
  return { app, task, steps, verify };
}
