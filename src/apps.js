import { spawn } from "node:child_process";
import { posix, win32 } from "node:path";
import { existsSync } from "node:fs";

// Stable application IDs only. No model-supplied executable, URL or arguments.
export const applications = {
  signal: ["Signal", "Signal/Signal.exe", "signal-desktop"],
  inkscape: ["Inkscape", "Inkscape/bin/inkscape.exe", "inkscape"],
  krita: ["krita", "Krita (x64)/bin/krita.exe", "krita"],
  gimp: ["GIMP", "GIMP 3/bin/gimp-3.0.exe", "gimp"],
  spotify: ["Spotify", "Spotify/Spotify.exe", "spotify"],
  onlyoffice: [
    "ONLYOFFICE",
    "ONLYOFFICE/DesktopEditors/DesktopEditors.exe",
    "onlyoffice-desktopeditors",
  ],
  photos: ["Photos"],
  paint: [null, "System32/mspaint.exe"],
  snipping: [null, "System32/SnippingTool.exe"],
  clipchamp: [null],
  kate: [null, null, "kate"],
  dolphin: [null, null, "dolphin"],
  okular: [null, null, "okular"],
  evince: [null, null, "evince"],
  evolution: [null, null, "evolution"],
  gnomeText: [null, null, "gnome-text-editor"],
  rhythmbox: [null, null, "rhythmbox"],
  music: ["Music"],
  freeform: ["Freeform"],
  shortcuts: ["Shortcuts"],
  edge: [
    "Microsoft Edge",
    "Microsoft/Edge/Application/msedge.exe",
    "microsoft-edge",
  ],
  brave: [
    "Brave Browser",
    "BraveSoftware/Brave-Browser/Application/brave.exe",
    "brave-browser",
  ],
  safari: ["Safari"],
  notion: ["Notion", "Notion/Notion.exe"],
  teams: ["Microsoft Teams"],
  onenote: ["Microsoft OneNote", "Microsoft Office/root/Office16/ONENOTE.EXE"],
  onedrive: ["OneDrive", "Microsoft OneDrive/OneDrive.exe"],
  pages: ["Pages"],
  numbers: ["Numbers"],
  keynote: ["Keynote"],
  reminders: ["Reminders"],
  preview: ["Preview"],
  impress: [
    "LibreOffice",
    "LibreOffice/program/simpress.exe",
    "libreoffice",
    "--impress",
  ],
  resolve: [
    "DaVinci Resolve",
    "Blackmagic Design/DaVinci Resolve/Resolve.exe",
    "/opt/resolve/bin/resolve",
  ],
  shotcut: ["Shotcut", "Shotcut/shotcut.exe", "shotcut"],
  kdenlive: ["kdenlive", "kdenlive/bin/kdenlive.exe", "kdenlive"],
  imovie: ["iMovie"],
  finalcut: ["Final Cut Pro"],
  vlc: ["VLC", "VideoLAN/VLC/vlc.exe", "vlc"],
  obs: ["OBS", "obs-studio/bin/64bit/obs64.exe", "obs"],
  blender: ["Blender", null, "blender"],
  audacity: ["Audacity", "Audacity/Audacity.exe", "audacity"],
  figma: ["Figma"],
  canva: ["Canva", "Canva/Canva.exe"],
  discord: ["Discord", null, "discord"],
  telegram: ["Telegram", "Telegram Desktop/Telegram.exe", "telegram-desktop"],
  whatsapp: ["WhatsApp"],
  thunderbird: [
    "Thunderbird",
    "Mozilla Thunderbird/thunderbird.exe",
    "thunderbird",
  ],
  obsidian: ["Obsidian", "Obsidian/Obsidian.exe", "obsidian"],
  dropbox: ["Dropbox", "Dropbox/Client/Dropbox.exe", "dropbox"],
  github: ["GitHub Desktop"],
  chrome: [
    "Google Chrome",
    "Google/Chrome/Application/chrome.exe",
    "google-chrome",
  ],
  firefox: ["Firefox", "Mozilla Firefox/firefox.exe", "firefox"],
  word: ["Microsoft Word", "Microsoft Office/root/Office16/WINWORD.EXE"],
  excel: ["Microsoft Excel", "Microsoft Office/root/Office16/EXCEL.EXE"],
  powerpoint: [
    "Microsoft PowerPoint",
    "Microsoft Office/root/Office16/POWERPNT.EXE",
  ],
  outlook: ["Microsoft Outlook", "Microsoft Office/root/Office16/OUTLOOK.EXE"],
  writer: [
    "LibreOffice",
    "LibreOffice/program/swriter.exe",
    "libreoffice",
    "--writer",
  ],
  calc: [
    "LibreOffice",
    "LibreOffice/program/scalc.exe",
    "libreoffice",
    "--calc",
  ],
  vscode: ["Visual Studio Code", "Microsoft VS Code/Code.exe", "code"],
  slack: ["Slack", "slack/slack.exe", "slack"],
  zoom: ["zoom.us", "Zoom/bin/Zoom.exe", "zoom"],
  mail: ["Mail", null, "thunderbird"],
  calendar: ["Calendar"],
  notes: ["Notes"],
  text: ["TextEdit", "system", "gedit"],
  calculator: ["Calculator", "system", "gnome-calculator"],
  files: ["Finder", "system", "nautilus"],
};

const packages = {
  teams: "MSTeams_8wekyb3d8bbwe!MSTeams",
  photos: "Microsoft.Windows.Photos_8wekyb3d8bbwe!App",
  clipchamp: "Clipchamp.Clipchamp_yxz26nhyzhsrt!App",
  outlook:
    "Microsoft.OutlookForWindows_8wekyb3d8bbwe!Microsoft.OutlookforWindows",
};
const flatpak = {
  chrome: "com.google.Chrome",
  firefox: "org.mozilla.firefox",
  edge: "com.microsoft.Edge",
  brave: "com.brave.Browser",
  slack: "com.slack.Slack",
  zoom: "us.zoom.Zoom",
  kdenlive: "org.kde.kdenlive",
  shotcut: "org.shotcut.Shotcut",
  obs: "com.obsproject.Studio",
  writer: "org.libreoffice.LibreOffice",
  calc: "org.libreoffice.LibreOffice",
  impress: "org.libreoffice.LibreOffice",
  vlc: "org.videolan.VLC",
  vscode: "com.visualstudio.code",
  telegram: "org.telegram.desktop",
  inkscape: "org.inkscape.Inkscape",
  gimp: "org.gimp.GIMP",
  krita: "org.kde.krita",
  signal: "org.signal.Signal",
  spotify: "com.spotify.Client",
  blender: "org.blender.Blender",
  obsidian: "md.obsidian.Obsidian",
  discord: "com.discordapp.Discord",
  thunderbird: "org.mozilla.Thunderbird",
  kate: "org.kde.kate",
  okular: "org.kde.okular",
  gnomeText: "org.gnome.TextEditor",
};
export function launchSpec(
  app,
  platform = process.platform,
  env = process.env,
  exists = existsSync,
) {
  if (!Object.hasOwn(applications, app)) throw Error("Unknown app");
  const [mac, win, linux, arg] = applications[app];
  const join = platform === "win32" ? win32.join : posix.join;
  if (platform === "darwin" && mac)
    return ["/usr/bin/open", ["-a", mac, ...(arg ? ["--args", arg] : [])]];
  if (platform === "linux" && linux) {
    if (linux.startsWith("/") && exists(linux)) return [linux, []];
    for (const root of ["/usr/bin", "/snap/bin", "/usr/local/bin"]) {
      const path = join(root, linux);
      if (exists(path)) return [path, arg ? [arg] : []];
    }
    const id = flatpak[app];
    if (id && exists("/usr/bin/flatpak")) {
      for (const root of [
        env.HOME && join(env.HOME, ".local/share/flatpak"),
        "/var/lib/flatpak",
      ]) {
        if (root && exists(join(root, "app", id, "current/active")))
          return ["/usr/bin/flatpak", ["run", id, ...(arg ? [arg] : [])]];
      }
    }
  }
  if (platform === "win32" && win) {
    if (win.startsWith("System32/"))
      return [join(env.SystemRoot || "C:\\Windows", win), []];
    if (win === "system")
      return [
        join(
          env.SystemRoot || "C:\\Windows",
          {
            text: "System32/notepad.exe",
            calculator: "System32/calc.exe",
            files: "explorer.exe",
          }[app],
        ),
        [],
      ];
    for (const root of [
      env.ProgramFiles,
      env["ProgramFiles(x86)"],
      env.LOCALAPPDATA,
      env.APPDATA,
      env.LOCALAPPDATA && join(env.LOCALAPPDATA, "Programs"),
    ]) {
      if (root && exists(join(root, win))) return [join(root, win), []];
    }
  }
  if (platform === "win32" && packages[app] && env.LOCALAPPDATA) {
    const id = packages[app];
    if (exists(join(env.LOCALAPPDATA, "Packages", id.split("!")[0])))
      return [
        join(env.SystemRoot || "C:\\Windows", "explorer.exe"),
        ["shell:AppsFolder\\" + id],
      ];
  }
  throw Error(
    "App unavailable at supported installation paths. Open it manually.",
  );
}
export async function launchApp(app) {
  const [program, args] = launchSpec(app);
  const child = spawn(program, args, {
    shell: false,
    stdio: "ignore",
    detached: true,
  });
  await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("spawn", resolve);
  });
  child.unref();
  return "Launch requested. Check the foreground window before input.";
}

export function installedApps(
  platform = process.platform,
  env = process.env,
  exists = existsSync,
) {
  return Object.keys(applications).filter((id) => {
    if (platform === "darwin") {
      if (!applications[id][0]) return false;
      const join = posix.join;
      const name = applications[id][0] + ".app";
      return [
        "/Applications",
        "/System/Applications",
        "/System/Library/CoreServices",
        "/Applications/DaVinci Resolve",
        env.HOME && join(env.HOME, "Applications"),
      ].some((root) => root && exists(join(root, name)));
    }
    try {
      return exists(launchSpec(id, platform, env, exists)[0]);
    } catch {
      return false;
    }
  });
}
