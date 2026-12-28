# Working with everyday apps

Use the [setup guide](guide.md) first. Native control runs through the CLI or an MCP assistant on the same desktop. Chrome’s side panel works with webpages and pasted material.

See [working inside applications](in-app.md) for native accessibility, Office drafts, video editing and browser workflows. Try `node src/cli.js playbook shotcut` for an example.

## Try a safe first task

1. Run `node src/cli.js apps` to list likely installations. Look for `calculator`.
2. Run `node src/cli.js do '{"op":"launch","app":"calculator"}'` and review the request. If discovery missed your app, open it yourself.
3. Ask your MCP assistant “Check the screen, confirm Calculator is focused, enter 42 and check the display. Stop if you cannot see it.” Approve only the expected actions. Hide private windows before sharing screenshots.
4. During the three-second input delay, return focus to the target. Stop if focus changes. A launch request alone cannot confirm which window received focus.

## Workflows to try

| Work | How to try it |
| --- | --- |
| Video review | Open a test timeline in Resolve, Shotcut or Kdenlive. Use Space to toggle playback and Left or Right to step where supported. In Chrome choose Video captions with a pasted timestamped transcript. Check the SRT before importing it yourself. |
| Office reporting | Copy a range including headers from Excel, Numbers or Calc into Spreadsheet lab. Group hours by team, check skipped rows and use the result in a presentation outline. |
| Remote meetings | Paste approved notes from Teams or Zoom into Meeting notes. Check owners and dates before adding the summary to Notion. Review a calendar export before importing it. |
| Research | Compare saved excerpts from Chrome tabs. Open Writer or Word and approve typing a short summary into a blank document. Check the screen before saving. |

## Native launch targets

These are configured launch rules. A dash means manual launch or a web alternative where available. Named modules and aliases can share an installation. Controls use screenshots, pointer input and keyboard events. They depend on focus, permissions and the app’s shortcut settings. Linux desktop input requires X11. See [desktop permissions](guide.md).

| ID | macOS application | Windows executable or package | Linux command |
| --- | --- | --- | --- |
| `audacity` | Audacity | Audacity.exe | audacity |
| `blender` | Blender | — | blender |
| `brave` | Brave Browser | brave.exe | brave-browser |
| `calc` | LibreOffice | scalc.exe | libreoffice |
| `calculator` | Calculator | calc.exe | gnome-calculator |
| `calendar` | Calendar | — | — |
| `canva` | Canva | Canva.exe | — |
| `chrome` | Google Chrome | chrome.exe | google-chrome |
| `clipchamp` | — | Store | — |
| `discord` | Discord | — | discord |
| `dolphin` | — | — | dolphin |
| `dropbox` | Dropbox | Dropbox.exe | dropbox |
| `edge` | Microsoft Edge | msedge.exe | microsoft-edge |
| `evince` | — | — | evince |
| `evolution` | — | — | evolution |
| `excel` | Microsoft Excel | EXCEL.EXE | — |
| `figma` | Figma | — | — |
| `files` | Finder | explorer.exe | nautilus |
| `finalcut` | Final Cut Pro | — | — |
| `firefox` | Firefox | firefox.exe | firefox |
| `freeform` | Freeform | — | — |
| `gimp` | GIMP | gimp-3.0.exe | gimp |
| `github` | GitHub Desktop | — | — |
| `gnomeText` | — | — | gnome-text-editor |
| `imovie` | iMovie | — | — |
| `impress` | LibreOffice | simpress.exe | libreoffice |
| `inkscape` | Inkscape | inkscape.exe | inkscape |
| `kate` | — | — | kate |
| `kdenlive` | kdenlive | kdenlive.exe | kdenlive |
| `keynote` | Keynote | — | — |
| `krita` | krita | krita.exe | krita |
| `mail` | Mail | — | thunderbird |
| `music` | Music | — | — |
| `notes` | Notes | — | — |
| `notion` | Notion | Notion.exe | — |
| `numbers` | Numbers | — | — |
| `obs` | OBS | obs64.exe | obs |
| `obsidian` | Obsidian | Obsidian.exe | obsidian |
| `okular` | — | — | okular |
| `onedrive` | OneDrive | OneDrive.exe | — |
| `onenote` | Microsoft OneNote | ONENOTE.EXE | — |
| `onlyoffice` | ONLYOFFICE | DesktopEditors.exe | onlyoffice-desktopeditors |
| `outlook` | Microsoft Outlook | OUTLOOK.EXE | — |
| `pages` | Pages | — | — |
| `paint` | — | mspaint.exe | — |
| `photos` | Photos | Store | — |
| `powerpoint` | Microsoft PowerPoint | POWERPNT.EXE | — |
| `preview` | Preview | — | — |
| `reminders` | Reminders | — | — |
| `resolve` | DaVinci Resolve | Resolve.exe | resolve |
| `rhythmbox` | — | — | rhythmbox |
| `safari` | Safari | — | — |
| `shortcuts` | Shortcuts | — | — |
| `shotcut` | Shotcut | shotcut.exe | shotcut |
| `signal` | Signal | Signal.exe | signal-desktop |
| `slack` | Slack | slack.exe | slack |
| `snipping` | — | SnippingTool.exe | — |
| `spotify` | Spotify | Spotify.exe | spotify |
| `teams` | Microsoft Teams | Store | — |
| `telegram` | Telegram | Telegram.exe | telegram-desktop |
| `text` | TextEdit | notepad.exe | gedit |
| `thunderbird` | Thunderbird | thunderbird.exe | thunderbird |
| `vlc` | VLC | vlc.exe | vlc |
| `vscode` | Visual Studio Code | Code.exe | code |
| `whatsapp` | WhatsApp | — | — |
| `word` | Microsoft Word | WINWORD.EXE | — |
| `writer` | LibreOffice | swriter.exe | libreoffice |
| `zoom` | zoom.us | Zoom.exe | zoom |

Discovery checks common locations, including selected Windows package folders and Linux Flatpak installations. Package folders can outlive an uninstall. Custom paths and version-specific names may be missed. On macOS, an already running LibreOffice may ignore a module request. Choose the module manually if needed.

The [launcher](../src/apps.js) accepts only catalog IDs. Review the underlying installation before use. To suggest an app, [open an issue](https://github.com/Dennisabari/Openparrot/issues) with the OS, installation method and one safe task to test. Please omit personal data.
