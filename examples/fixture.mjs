import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const html = readFileSync(new URL("inventory.html", import.meta.url));
createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
}).listen(8181, "127.0.0.1", () =>
  console.log("Sample inventory at http://127.0.0.1:8181/"),
);
