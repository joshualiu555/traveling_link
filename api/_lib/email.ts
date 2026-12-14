import { Resend } from "resend";

const resend = new Resend(process.env.TRAVELING_LINK_RESEND_API_KEY);

const FROM = "The Traveling Link <results@thetravelinglink.com>";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Tell someone a journey they were part of has ended, with a link to see where it went.
// Throws if Resend refuses the email. The idempotency key stops a retry from sending it twice.
export async function sendResultsEmail({
  to,
  prompt,
  link,
  idempotencyKey,
}: {
  to: string;
  prompt: string;
  link: string;
  idempotencyKey?: string;
}) {
  const text = [
    "Hi there,",
    "",
    `A journey you were part of has ended:`,
    "",
    `"${prompt}"`,
    "",
    "See where it traveled:",
    link,
    "",
    "Thanks for passing it on!",
    "The Traveling Link",
  ].join("\n");

  const safePrompt = escapeHtml(prompt);
  const safeLink = escapeHtml(link);
  const html = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1f2937;line-height:1.5;">
    <div style="max-width:480px;margin:0 auto;">
      <p>Hi there,</p>
      <p>A journey you were part of has ended:</p>
      <p style="font-size:18px;font-style:italic;margin:16px 0;">&ldquo;${safePrompt}&rdquo;</p>
      <p style="margin:24px 0;">
        <a href="${safeLink}" style="display:inline-block;padding:12px 20px;background:#111827;color:#ffffff;text-decoration:none;border-radius:8px;">See where it traveled</a>
      </p>
      <p>Thanks for passing it on!<br>The Traveling Link</p>
    </div>
  </body>
</html>`;

  const { error } = await resend.emails.send(
    {
      from: FROM,
      to,
      subject: "Your journey has ended",
      text,
      html,
    },
    idempotencyKey ? { idempotencyKey } : undefined,
  );
  if (error) {
    throw new Error(`Resend: ${error.name}: ${error.message}`);
  }
}
