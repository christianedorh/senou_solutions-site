import { spawn } from "node:child_process";
import { quoteEmail } from "@/lib/card-quote";

export function sendLocalQuote(from: string, replyTo: string, subject: string, text: string) {
  return new Promise<boolean>((resolve) => {
    const mailer = spawn("/usr/sbin/sendmail", ["-i", "-f", from, "--", quoteEmail], {
      stdio: ["pipe", "ignore", "ignore"],
      timeout: 8000,
    });
    const encodedSubject = Buffer.from(subject).toString("base64");
    const encodedBody = Buffer.from(text).toString("base64").match(/.{1,76}/g)?.join("\r\n") ?? "";
    const message = [
      `From: ${from}`,
      `To: ${quoteEmail}`,
      `Reply-To: ${replyTo}`,
      `Subject: =?UTF-8?B?${encodedSubject}?=`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      encodedBody,
      "",
    ].join("\r\n");

    mailer.once("error", () => resolve(false));
    mailer.stdin.once("error", () => resolve(false));
    mailer.once("close", (code) => resolve(code === 0));
    mailer.stdin.end(message);
  });
}
