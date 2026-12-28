# Security boundaries

Openparrot is a local tool for a trusted operator. Run it in a disposable environment with only the data and accounts needed for the task.

- Inspect every action. A click, navigation, field change or keystroke can send data, make a payment or delete a file. Page text may try to manipulate the model. Deny unexpected actions. There is no automatic classification of sensitive buttons.
- The approval gate controls individual calls. It cannot freeze the UI, prevent redirects, restrict network access or constrain what a desktop application can do. Use network isolation and disable desktop actions when unnecessary.
- Protect PARROT_HOME. The SQLite database contains goals, action values, observations and pending requests in plaintext. Screenshots go to the client or model and are omitted from the run journal. Do not enter secrets. Stop all processes before archiving or removing local state.
- Use a separate home per trusted client. A process with write access to the database could approve requests. Never give the assistant shell access under the reviewer's account. Avoid shared directories and concurrent writers. File checks assume a trusted local filesystem.
- Approval is single-use. Cancellation by a client may leave an in-flight request active until expiry. Never approve a stale request. Closing a browser or stopping the process cannot undo completed actions.

Report vulnerabilities privately to the maintainer through GitHub private vulnerability reporting when available. Keep credentials, screenshots and real run logs out of public issues.
