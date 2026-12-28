// Templates scope the task. They don't grant access to an account or approve changes.
export const skills = [
  [
    "Video captions",
    "DaVinci Resolve · Premiere Pro · Final Cut · Shotcut",
    "Convert my timestamped transcript to SRT captions. Preserve supplied timing and wording. Ask if any timestamps are missing. Do not invent captions.",
  ],
  [
    "Presentation",
    "PowerPoint · Google Slides · Keynote",
    "Turn the supplied material into a five-slide outline. Provide a title, one takeaway and presenter notes per slide. Flag unsupported claims.",
  ],
  [
    "Browser research",
    "Chrome · Edge · Firefox",
    "Identify key claims, supporting excerpts and unanswered questions in the visible article. Do not navigate.",
  ],
  [
    "Email",
    "Gmail · Outlook · Yahoo Mail",
    "Summarize this thread. List the open questions and draft a concise reply in the panel. Do not send or change the page.",
  ],
  [
    "Team update",
    "Slack · Teams · Discord · WhatsApp Web",
    "Turn the visible discussion into decisions, owners, next actions and unresolved questions. Draft a team update here. Do not post.",
  ],
  [
    "Schedule",
    "Google Calendar · Outlook · Apple Calendar",
    "Extract one meeting from this page and prepare a calendar file. Confirm the date, time and UTC offset with me if unclear. Never send invitations.",
  ],
  [
    "Document review",
    "Notion · Google Docs · Word",
    "Review the visible document. Identify contradictions and missing decisions with exact supporting excerpts. Suggest a revised summary here. Ask for a pasted excerpt if text is unavailable.",
  ],
  [
    "Spreadsheet analysis",
    "Sheets · Excel · HTML tables",
    "Ask me which metric and group to compare if unclear. Use analyze for a visible HTML table. For a canvas grid ask me to paste selected rows with headers. Never guess missing numbers.",
  ],
  [
    "Project planning",
    "Trello · Asana · Jira · Linear",
    "Group visible tasks by owner. Highlight blocked work and missing deadlines. Draft a prioritized handoff with evidence. Do not change cards.",
  ],
  [
    "Issue triage",
    "GitHub · GitLab",
    "Review the visible issue or pull request. Extract reproduction steps, expected and actual behavior, uncertainties and a test plan. Draft a reply without submitting.",
  ],
  [
    "Form assistant",
    "Web forms · surveys",
    "Ask for missing non-sensitive details, then fill only the fields I specify. Verify each result. Leave consent and submission to me.",
  ],
  [
    "Meeting notes",
    "Zoom · Meet · Teams transcripts",
    "Use only visible transcript text. Extract decisions, deadlines and action items. Mark uncertain owners as unknown and prepare a follow-up draft.",
  ],
];
export function suggested(url) {
  let h, p;
  try {
    const u = new URL(url);
    h = u.hostname;
    p = u.pathname;
  } catch {
    return 0;
  }
  if (h === "docs.google.com" && p.startsWith("/spreadsheets/")) return 7;
  if (h === "docs.google.com" && p.startsWith("/presentation/")) return 1;
  if (
    ["outlook.office.com", "outlook.live.com"].includes(h) &&
    p.startsWith("/calendar")
  )
    return 5;
  const domains = [
    ["clipchamp.com"],
    ["powerpoint.cloud.microsoft"],
    [],
    [
      "mail.google.com",
      "outlook.office.com",
      "outlook.live.com",
      "mail.yahoo.com",
    ],
    ["slack.com", "teams.microsoft.com", "discord.com", "web.whatsapp.com"],
    ["calendar.google.com"],
    ["notion.so", "docs.google.com", "word.cloud.microsoft"],
    ["excel.cloud.microsoft"],
    ["trello.com", "asana.com", "atlassian.net", "linear.app"],
    ["github.com", "gitlab.com"],
    ["forms.office.com"],
    ["zoom.us", "meet.google.com"],
  ];
  const match = domains.findIndex((group) =>
    group.some((d) => h === d || h.endsWith("." + d)),
  );
  return match < 0 ? 2 : match;
}

// Timed calendar events only. No recipients, alarms, links or scheduling method.
export function calendar(event, uid = crypto.randomUUID(), now = new Date()) {
  const stamp = (d) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  function parse(s) {
    if (
      typeof s !== "string" ||
      !/^20\d\d-(0[1-9]|1[0-2])-([0-2]\d|3[01])T([01]\d|2[0-3]):[0-5]\d(Z|[+-](0\d|1[0-4]):[0-5]\d)$/.test(
        s,
      )
    )
      throw Error("Specify a valid date, time and UTC offset.");
    const d = new Date(s);
    const day = new Date(s.slice(0, 10) + "T00:00Z");
    if (
      !Number.isFinite(+d) ||
      day.toISOString().slice(0, 10) !== s.slice(0, 10)
    )
      throw Error("Invalid calendar date.");
    return d;
  }
  const start = parse(event.start),
    end = parse(event.end);
  if (end <= start) throw Error("End must be after start.");
  if (
    typeof event.title !== "string" ||
    !event.title.trim() ||
    event.title.length > 180 ||
    /[\x00-\x1f]/.test(event.title)
  )
    throw Error("Invalid event title.");
  let line = "SUMMARY:",
    bytes = 8;
  for (const char of event.title.replace(/[\\,;]/g, "\\$&")) {
    const size = new TextEncoder().encode(char).length;
    if (bytes + size > 75) {
      line += "\r\n ";
      bytes = 1;
    }
    line += char;
    bytes += size;
  }
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Openparrot//Calendar//EN",
    "BEGIN:VEVENT",
    "UID:" + uid + "@openparrot",
    "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(start),
    "DTEND:" + stamp(end),
    line,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function subtitles(cues) {
  if (!Array.isArray(cues) || cues.length < 1 || cues.length > 200)
    throw Error("Use 1–200 timed captions.");
  let end = 0;
  function time(ms) {
    if (!Number.isInteger(ms) || ms < 0 || ms >= 86400000)
      throw Error("Use milliseconds within one day.");
    return new Date(ms).toISOString().slice(11, 23).replace(".", ",");
  }
  return (
    cues
      .map((cue, i) => {
        if (
          !cue ||
          typeof cue.text !== "string" ||
          !cue.text.trim() ||
          cue.text.length > 500 ||
          cue.start < end ||
          cue.end <= cue.start
        )
          throw Error(
            "Check timing or text at caption " +
              (i + 1) +
              ". Captions cannot overlap.",
          );
        end = cue.end;
        const text = cue.text
          .trim()
          .replace(/\s+/g, " ")
          .replaceAll("-->", "→")
          .replace(/[<>]/g, "");
        if (!text) throw Error("Empty caption");
        return [
          String(i + 1),
          time(cue.start) + " --> " + time(cue.end),
          text,
        ].join("\r\n");
      })
      .join("\r\n\r\n") + "\r\n"
  );
}
