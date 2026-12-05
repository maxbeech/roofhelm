/**
 * ThreadCamp Mail: this product's transactional email, sent directly through
 * ThreadCamp with the product's OWN API key.
 *
 * ⚠️ GENERATED. The canonical copy is
 * `_services/threadcamp-mail/threadcamp-mail.ts`; edit it there and re-run
 * `node _services/threadcamp-mail/install.mjs --write <product>` rather than
 * editing this file in a product. One implementation across every product that
 * sends through ThreadCamp is the point: a per-product hand-rolled mail client
 * is how sending rules, error handling and from-addresses drift apart.
 *
 * WHY DIRECT. This replaces the OpenHelm Mail worker client
 * (`openhelm-mail.ts`), which put a shared white-label API in front of
 * ThreadCamp and authenticated with a platform key that can be revoked out from
 * under a product. ThreadCamp's own API is Resend-compatible
 * (`POST /v1/emails`), and a product holding its own key against its own
 * verified domain has nothing between it and the mail engine.
 *
 * THE FROM-ADDRESS. ThreadCamp refuses a `from` that is not one of the
 * account's own inbox addresses (it never rewrites one), so the address is
 * configuration, not a guess: THREADCAMP_FROM_EMAIL must name an inbox that
 * exists on the account and is on a verified domain. `from` on a send selects
 * another of the account's inboxes: a full address, or a bare local-part
 * ("support") which is placed on the configured address's domain. An unowned
 * address is an error from ThreadCamp, never a silent fallback to the default.
 *
 * NO SILENT SUCCESS. An unconfigured product returns
 * `{ sent: false, reason: "not_configured" }` and a failed send returns
 * `{ sent: false, reason: "error", error, status }` carrying ThreadCamp's own
 * message. Nothing here returns a made-up message id, and nothing here retries
 * into a duplicate send: pass `clientId` (sent as the idempotency key) if the
 * caller may retry.
 *
 * SENT MEANS ACCEPTED, NOT DELIVERED. `sent: true` carries ThreadCamp's message
 * `status`: "sent", "scheduled", "pending_approval" (the inbox is holding it
 * for a human: it has NOT gone out) or "test" (a test-mode key: validated,
 * never delivered). Callers must look at `status`, not just `sent`.
 *
 * SERVER ONLY. `THREADCAMP_API_KEY` is a credential that can send as this
 * product; shipping it to a browser would hand any visitor that ability. The
 * guard below is a runtime one rather than an `import "server-only"` because
 * these products do not all declare that package, and a build that fails to
 * resolve an import is a worse outcome than a clear throw.
 */

/** Default deployment. Override with THREADCAMP_API_URL (e.g. a staging host). */
const DEFAULT_API_URL = "https://www.threadcamp.com/v1";

/**
 * A send that has not answered by now never will, and this runs inside a
 * server action that a user is waiting on. Aborting surfaces as a normal
 * `{ sent: false, reason: "error" }`.
 */
const REQUEST_TIMEOUT_MS = 15_000;

function assertServer(): void {
  if (typeof window !== "undefined") {
    throw new Error(
      "threadcamp-mail must only be used on the server - it carries the product's API key. " +
        "Move this call into a route handler, server action or server component.",
    );
  }
}

export interface MailConfig {
  apiUrl: string;
  apiKey: string | null;
  /** Bare address of the default sending inbox, e.g. `hello@mail.example.com`. */
  fromEmail: string | null;
  /** Optional display name on outbound mail. */
  fromName: string | null;
}

/**
 * THREADCAMP_FROM_EMAIL may be `Name <addr>` (the shape Resend used); the API
 * wants the bare address in `from` and the name in `from_name`, so the two are
 * split here rather than trusted to be pre-split.
 */
function parseFrom(raw: string | undefined): { email: string | null; name: string | null } {
  const v = raw?.trim();
  if (!v) return { email: null, name: null };
  const m = v.match(/^(.*?)\s*<([^<>]+)>$/);
  if (m) return { email: m[2]!.trim() || null, name: m[1]!.trim().replace(/^"|"$/g, "") || null };
  return { email: v, name: null };
}

export function mailConfig(): MailConfig {
  assertServer();
  const from = parseFrom(process.env.THREADCAMP_FROM_EMAIL);
  return {
    apiUrl: (process.env.THREADCAMP_API_URL?.trim() || DEFAULT_API_URL).replace(/\/+$/, ""),
    apiKey: process.env.THREADCAMP_API_KEY?.trim() || null,
    fromEmail: from.email,
    fromName: process.env.THREADCAMP_FROM_NAME?.trim() || from.name,
  };
}

/** True when this deployment can actually send. Check before promising a user mail. */
export function emailEnabled(): boolean {
  const c = mailConfig();
  return Boolean(c.apiKey && c.fromEmail);
}

export interface SendEmailInput {
  /**
   * Recipient(s). Several recipients are delivered as ONE message: they see
   * each other in the To header, which is what a shared alert should do. Use
   * `bcc` when they must not.
   */
  to: string | string[];
  subject: string;
  /** Body as HTML. Supply this, `text`, or `markdown`; at least one is required. */
  html?: string;
  text?: string;
  /** Markdown body; ThreadCamp renders both an HTML and a text part from it. */
  markdown?: string;
  cc?: string[];
  /** Blind copies. Never rendered into a header the other recipients can see. */
  bcc?: string[];
  replyTo?: string;
  /**
   * Send from another of this account's inboxes: a full address, or a bare
   * local-part ("support") placed on THREADCAMP_FROM_EMAIL's domain. Omit to
   * send from the configured default. ThreadCamp refuses an address the account
   * does not own; there is no fallback to the default.
   */
  from?: string;
  /**
   * Idempotency key. Re-sending with the same value returns the original
   * message instead of delivering twice: use it anywhere a retry is possible
   * (webhook handlers, queue consumers, form posts).
   */
  clientId?: string;
  /** Reply inside an existing conversation rather than starting a new one. */
  replyToThreadId?: string;
  /**
   * Files to attach. 10MB across all of them; ThreadCamp enforces that and
   * rejects the send rather than delivering a truncated message.
   *
   * `content` is base64 of the raw bytes: for a string body,
   * `Buffer.from(ics, "utf8").toString("base64")`. Give `contentType` whenever
   * you know it: a calendar invite that arrives as application/octet-stream is
   * a file the recipient's mail client will not offer to add to their calendar.
   */
  attachments?: Array<{ filename: string; content: string; contentType?: string }>;
}

export interface ReplyToInfo {
  address: string | null;
  /** "sending_domain" when replies land on this product's own domain. */
  reason: string;
  detail: string;
}

export type SendResult =
  | {
      sent: true;
      /** ThreadCamp message id. */
      id: string;
      /**
       * "sent" | "scheduled" | "pending_approval" | "test". `pending_approval`
       * means the inbox is holding it for human release: it has NOT been
       * delivered, so a caller that wants to say "check your inbox" should
       * require "sent". `test` means a test-mode key: nothing was delivered.
       */
      status: string;
      threadId: string | null;
      /** Where replies will actually land, and why. Null if ThreadCamp did not say. */
      replyTo: ReplyToInfo | null;
      /** Recipients dropped because they are suppressed (hard bounce/complaint).
       *  The message WAS delivered to everyone else. */
      suppressed: string[];
    }
  | {
      sent: false;
      reason: "not_configured" | "error";
      error?: string;
      /** HTTP status of ThreadCamp's rejection, when there was one. Lets a
       *  caller tell "our key is bad" (401/403) from "this recipient is bad". */
      status?: number;
    };

/**
 * ThreadCamp's own reason for a rejected request, as one line.
 *
 * It answers with `{ "error": { "type": "authentication_error", "message":
 * "Missing or invalid API key...", "param": "from", "request_id": "..." } }`
 * (a `code` is read too, for the OpenHelm-style shape). Reading only a string
 * turns every structured rejection into a bare "HTTP 401", which hides the one
 * fact that distinguishes a bad key from a quota stop from an unowned `from`.
 * Falls back to the status only when the body says nothing usable.
 */
export function failureDetail(payload: unknown, status: number): string {
  const p = (payload && typeof payload === "object" ? payload : {}) as Record<string, unknown>;
  const err = p.error;
  if (typeof err === "string" && err.trim()) return err;
  if (err && typeof err === "object") {
    const e = err as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
    const message = str(e.message);
    const kind = str(e.type) || str(e.code);
    const param = str(e.param);
    const requestId = str(e.request_id);
    const meta = [kind, param && `param ${param}`, `HTTP ${status}`, requestId && `request ${requestId}`]
      .filter(Boolean)
      .join(", ");
    if (message) return `${message} (${meta})`;
    if (kind) return meta;
  }
  if (typeof p.message === "string" && p.message.trim()) return p.message;
  return `HTTP ${status}`;
}

/**
 * ThreadCamp reports reply routing as `{ address, reason, detail }` (a bare
 * address string is tolerated). Anything else is "not said", never a guess.
 */
function replyToInfo(v: unknown): ReplyToInfo | null {
  if (typeof v === "string" && v.trim()) return { address: v.trim(), reason: "unknown", detail: "" };
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return {
      address: typeof o.address === "string" ? o.address : null,
      reason: typeof o.reason === "string" ? o.reason : "unknown",
      detail: typeof o.detail === "string" ? o.detail : "",
    };
  }
  return null;
}

/** The address to send from, given the optional per-send `from` override. */
function resolveFrom(cfg: MailConfig, from: string | undefined): string {
  const wanted = from?.trim();
  if (!wanted) return cfg.fromEmail!;
  if (wanted.includes("@")) return parseFrom(wanted).email ?? wanted;
  const domain = cfg.fromEmail!.split("@")[1] ?? "";
  return `${wanted.toLowerCase()}@${domain}`;
}

/**
 * Send one transactional email.
 *
 * ONE request, one message, however many recipients: a five-person alert is one
 * thread and one unit of the inbox's daily cap, and a partial failure has a
 * single coherent result to report.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendResult> {
  const cfg = mailConfig();
  if (!cfg.apiKey || !cfg.fromEmail) {
    console.warn(
      `[mail] ThreadCamp is not configured (THREADCAMP_API_KEY / THREADCAMP_FROM_EMAIL) - ` +
        `skipped "${input.subject}"`,
    );
    return { sent: false, reason: "not_configured" };
  }

  const to = (Array.isArray(input.to) ? input.to : [input.to]).map((r) => r.trim()).filter(Boolean);
  if (to.length === 0) return { sent: false, reason: "error", error: "no recipient" };
  if (!input.html && !input.text && !input.markdown) {
    return { sent: false, reason: "error", error: "no body (html, text or markdown)" };
  }

  const body: Record<string, unknown> = {
    from: resolveFrom(cfg, input.from),
    from_name: cfg.fromName ?? undefined,
    to,
    subject: input.subject,
    html: input.html,
    text: input.text,
    markdown: input.markdown,
    cc: input.cc,
    bcc: input.bcc,
    reply_to: input.replyTo,
    client_id: input.clientId,
    thread_id: input.replyToThreadId,
    attachments: input.attachments?.map((a) => ({
      filename: a.filename,
      content_base64: a.content,
      content_type: a.contentType,
    })),
  };
  for (const k of Object.keys(body)) if (body[k] === undefined) delete body[k];

  const headers: Record<string, string> = {
    "content-type": "application/json",
    authorization: `Bearer ${cfg.apiKey}`,
  };
  // The header and `client_id` are the same key to ThreadCamp (it refuses a
  // mismatch), so both carry the one value.
  if (input.clientId) headers["idempotency-key"] = input.clientId;

  try {
    const res = await fetch(`${cfg.apiUrl}/emails`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      // ThreadCamp's own message, not a paraphrase: "Missing or invalid API
      // key", "from must be one of your inbox addresses" and a 402 quota stop
      // each need a different fix.
      const detail = failureDetail(payload, res.status);
      console.error(`[mail] send failed: ${detail}`);
      return { sent: false, reason: "error", error: detail, status: res.status };
    }
    // A 2xx without a message id is not a send we can vouch for.
    const id = typeof payload.id === "string" ? payload.id : "";
    if (!id) {
      const detail = `ThreadCamp answered HTTP ${res.status} without a message id`;
      console.error(`[mail] send failed: ${detail}`);
      return { sent: false, reason: "error", error: detail, status: res.status };
    }
    return {
      sent: true,
      id,
      // Never default to "sent": a status we were not told is not one to claim.
      status: typeof payload.status === "string" ? payload.status : "unknown",
      threadId: typeof payload.thread_id === "string" ? payload.thread_id : null,
      replyTo: replyToInfo(payload.reply_to),
      suppressed: Array.isArray(payload.suppressed) ? (payload.suppressed as string[]) : [],
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error(`[mail] send failed: ${detail}`);
    return { sent: false, reason: "error", error: detail };
  }
}
