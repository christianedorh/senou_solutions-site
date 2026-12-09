const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { Readable } = require("node:stream");

const configFile = path.join(os.homedir(), ".config", "senou-site.env");
for (const line of fs.readFileSync(configFile, "utf8").split(/\r?\n/)) {
  const match = line.match(/^\s*(TURNSTILE_SECRET_KEY|TURNSTILE_ALLOWED_HOSTNAMES|QUOTE_EMAIL_FROM)\s*[:=]\s*(.*?)\s*$/i);
  if (match) process.env[match[1].toUpperCase()] = match[2].replace(/^(["'])(.*)\1$/, "$2");
}
process.env.TURNSTILE_ALLOWED_HOSTNAMES ||= "senousolutions.com,www.senousolutions.com";
process.env.QUOTE_EMAIL_FROM ||= "contact@senousolutions.com";
process.env.QUOTE_EMAIL_TRANSPORT = "sendmail";

const { POST } = require("./quote.cjs");

http.createServer(async (incoming, outgoing) => {
  const pathname = new URL(incoming.url, "https://senousolutions.com").pathname;
  if (pathname !== "/" && pathname !== "/senou-forms" && pathname !== "/api/card-quotes") {
    outgoing.writeHead(404).end();
    return;
  }
  if (incoming.method !== "POST") {
    outgoing.writeHead(405, { Allow: "POST" }).end();
    return;
  }

  try {
    const request = new Request("https://senousolutions.com/api/card-quotes", {
      method: "POST",
      headers: incoming.headers,
      body: Readable.toWeb(incoming),
      duplex: "half",
    });
    const response = await POST(request);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(await response.text());
  } catch {
    outgoing.writeHead(503, { "Content-Type": "application/json" }).end('{"error":"unavailable"}');
  }
}).listen(process.env.PORT || 3000);
