import { config } from "../config.js";

/** Swap this implementation for SES etc. without touching business logic. */
export interface EmailProvider {
  send(to: string, subject: string, html: string, text: string): Promise<void>;
}

const consoleProvider: EmailProvider = {
  async send(to, subject, _html, text) {
    console.log(`\n📧 [DEV EMAIL] to=${to}\n   ${subject}\n   ${text}\n`);
  },
};

const resendProvider: EmailProvider = {
  async send(to, subject, html, text) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.resendApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: config.emailFrom, to: [to], subject, html, text }),
    });
    if (!res.ok) throw new Error(`Email send failed: ${res.status} ${await res.text()}`);
  },
};

export const email: EmailProvider = config.resendApiKey ? resendProvider : consoleProvider;
