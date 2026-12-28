# Operator guide

I use this exercise to show how a single approval maps to a single effect. Before each step, predict which file will change. Then compare the result with your prediction. For an example of embedding the same controls in your application, follow the [MCP integration lesson](integration.md).
## One action at a time

From the project folder, try a local file workflow. Approve each prompt separately.

```sh
node src/cli.js do '{"op":"create","name":"plan.txt","content":"Draft"}'
node src/cli.js do '{"op":"edit","name":"plan.txt","find":"Draft","replacement":"Ready"}'
node src/cli.js do '{"op":"move","name":"plan.txt","to":"ready.txt"}'
node src/cli.js do '{"op":"load","name":"ready.txt"}'
```

Each command starts a new process. For browser sessions use MCP or `run` so the page stays open. MCP takes the same object wrapped in an action field, for example `{"action":{"op":"read"}}`.

| op | Required fields | Behavior |
| --- | --- | --- |
| open | url | Navigate to an HTTP or HTTPS address |
| read | none | Return URL and up to 12,000 characters of accessibility information |
| links | none | Collect up to 100 HTTP(S) links as label and URL pairs |
| table | selector | Extract up to 200 HTML table rows |
| scorecard | checks | [Evaluate up to 20 text criteria](scorecard.md) and return individual outcomes and a pass count |
| expect | selector, contains | Stop a workflow if visible text does not include the expected phrase |
| check | selector, checked | Set a checkbox to true or false |
| select | selector, value | Choose an option by its HTML value |
| fill | selector, value | Replace a field value |
| click | selector | Click one matching element |
| list | none | Show up to 200 workspace names |
| load | name | Read a UTF-8 text file up to 64,000 bytes |
| create | name, content | Write a new file only |
| edit | name, find, replacement | Replace a unique literal passage after creating a .bak copy |
| move | name, to | Rename within the workspace without overwriting |
| screen | none | Capture the primary display or X11 desktop as PNG |
| point | x, y | Click at desktop coordinates |
| type | value | Send keystrokes to the focused application |
| key | key | Enter, Tab, Escape, Backspace, Up or Down |

Use a Playwright selector like `role=button[name="Search"]` or `input[name="q"]`. If it matches multiple elements, read again and narrow the selector. The browser starts with a clean profile. Set `PARROT_HEADLESS=1` to hide it. A changed URL during review cancels the action. Changes on the same URL can still alter the target.

Files live directly under `PARROT_HOME/workspace`. The default home is .openparrot in the working directory. Start names with a letter, number, underscore or hyphen. Subdirectories, hidden files and direct deletion are unsupported. Move an existing backup to a unique name before editing again. Moves use a hard link followed by unlink. If interrupted, check for both names before proceeding.

## Desktop setup

Desktop actions require an unlocked, interactive session. The README's example MCP configuration disables them. Remove only the operations you need from PARROT_DENY and restart the client. On any platform, start with a blank document and harmless text.

### Windows

Use Windows PowerShell 5.1 with Windows Forms on a desktop installation of Windows. No third-party desktop driver is needed. Use a normal account and a non-elevated target such as Notepad. Secure prompts, locked sessions and elevated applications can block input. Keep the target on your primary display. Use forward slashes in MCP JSON paths, for example `C:/Projects/Openparrot/src/cli.js`. If PowerShell strips quotes from inline JSON, use a workflow file instead.

### Linux

Use an X11 desktop. On Debian or Ubuntu install the input and screenshot utilities with `sudo apt install xdotool scrot`. Check `echo "$XDG_SESSION_TYPE"` for `x11`. Start your assistant in that session so it inherits DISPLAY and any required XAUTHORITY. X11 capture can include multiple monitors. Desktop calls decline Wayland and headless sessions. Use browser and file operations there.

### macOS

Use a separate test account. In System Settings → Privacy & Security, allow Accessibility for the launching terminal or MCP host for input, and Screen Recording for screenshots. macOS may also ask for Automation access to System Events. Restart the host if prompted. Remove the desired operations from PARROT_DENY.

### Test input

Open a blank TextEdit, Notepad or Linux text editor document. Run the command below, approve it and switch back to TextEdit within three seconds.

```sh
node src/cli.js do '{"op":"type","value":"Hello from Openparrot"}'
```

All desktop operations wait three seconds after approval. Focus is the operator's responsibility. Screen pixels may differ from logical points on Retina displays. Coordinate clicks and non-US keyboard layouts can be unreliable. Verify each outcome. Avoid capturing private windows.

## Recovery

A denied CLI action stops the agent. Other execution errors are returned to the planner so it can inspect the page and try another approach. A provider outage may stop the process. Use history and show before resume. If you see invalid JSON repeatedly, choose another model. MCP clients manage their own workflow history and retries.
