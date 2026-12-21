// triage.ts — inbound email triage for commet-workflow
// Uses Workers AI with JSON mode so the reply is typed, not parsed from prose.

export interface Env {
  AI: { run: (model: string, input: Record<string, unknown>, options?: Record<string, unknown>) => Promise<unknown> };
  EMAIL: { send: (message: Record<string, unknown>) => Promise<unknown> };
  ALERT_EMAIL: string;
  EMAIL_FROM: string;
  [key: string]: unknown;
}

const TriageSchema = {
  type: "object",
  additionalProperties: false,
  required: ["category", "urgency", "needs_human", "confidence", "summary", "suggested_reply"],
  properties: {
    category: {
      type: "string",
      enum: ["billing", "bug_report", "feature_request", "account_access", "spam", "other"],
    },
    urgency: { type: "string", enum: ["low", "normal", "high", "critical"] },
    needs_human: { type: "boolean" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    summary: { type: "string" },
    suggested_reply: { type: "string" },
  },
} as const;

const SYSTEM = `You triage inbound email for prvail.my, a transactional email service.
Classify each message and draft a reply.

Rules:
- "billing" covers invoices, refunds, plan changes, failed payments.
- "account_access" covers login failures, 2FA lockout, password resets.
- "spam" covers unsolicited marketing, phishing, and anything impersonating prvail.my.
- Set needs_human=true for billing disputes, legal threats, security reports,
  data-deletion requests, and anything you are less than 0.7 confident about.
- Never promise a refund, a timeline, or a fix. The reply may only acknowledge,
  ask for missing detail, or say a human will follow up.
- Keep summary under 40 words and suggested_reply under 120 words.
- If the body is empty or unreadable, use category "other", urgency "normal",
  needs_human true, confidence 0.`;

export interface TriageResult {
  category: string;
  urgency: string;
  needs_human: boolean;
  confidence: number;
  summary: string;
  suggested_reply: string;
}

export async function triageEmail(
  env: Env,
  mail: { from: string; subject: string; text: string }
): Promise<TriageResult> {
  // Cap input so a giant thread cannot blow the context window or the budget.
  const body = (mail.text || "").slice(0, 8000);

  const res = await env.AI.run(
    "anthropic/claude-haiku-4.5",
    {
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `From: ${mail.from}\nSubject: ${mail.subject}\n\n${body}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "email_triage", schema: TriageSchema, strict: true },
      },
      max_tokens: 512,
    },
    { gateway: { id: "default" } }
  );

  // Third-party (OpenAI-compatible) models return choices[0].message.content.
  const raw =
    (res as { choices?: { message?: { content?: string } }[] })?.choices?.[0]?.message?.content ??
    (res as { response?: string })?.response;
  if (!raw) throw new Error("triage: empty model response");
  return JSON.parse(raw) as TriageResult;
}

/**
 * Run triage on an inbound email and route it: auto-reply, forward to a human, or drop spam.
 * Returns a short status string describing what happened.
 */
export async function triageAndRoute(
  env: Env,
  mail: { from: string; subject: string; text: string }
): Promise<{ status: string; triage: TriageResult }> {
  const t = await triageEmail(env, mail);

  // Spam path: drop (quarantine) rather than reply, so we never confirm the address is live.
  if (t.category === "spam") {
    console.log(JSON.stringify({ level: "info", message: "spam dropped", from: mail.from, subject: mail.subject, confidence: t.confidence }));
    return { status: "spam_dropped", triage: t };
  }

  // Auto-send only the low-risk, high-confidence cases.
  if (!t.needs_human && t.confidence >= 0.85) {
    await env.EMAIL.send({
      to: mail.from,
      from: env.EMAIL_FROM,
      subject: `Re: ${mail.subject}`,
      text: t.suggested_reply,
    });
    return { status: "auto_replied", triage: t };
  }

  // Everything else (including uncertain cases) goes to a human.
  await env.EMAIL.send({
    to: env.ALERT_EMAIL,
    from: env.EMAIL_FROM,
    subject: `[${t.urgency}] ${t.category}: ${mail.subject}`,
    text: `${t.summary}\n\nFrom: ${mail.from}\nConfidence: ${t.confidence}\n\n---\n${mail.text.slice(0, 4000)}`,
  });
  return { status: "forwarded", triage: t };
}
