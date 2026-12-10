/*
  projects/free-agent/worker/feedback-mail.js
  What this file is: what happens on the server after Cliff sends feedback.
  What it does, for each new note on his Feedback screen:
    1. Logs it once in the feedback_log table (so it is never emailed twice).
    2. If his words are longer than SUMMARY_MIN_CHARS, asks the AI service
       for a short summary and stores it beside his exact words.
    3. Emails John: the chip, Cliff's exact words, and the summary if any.
  Runs after the save has already answered his phone (waitUntil), so a slow
  email or AI call never makes the app feel slow, and a failure never loses
  his note (his words are always saved in his taps first).
  Settings (hosting dashboard, never in the repo):
    RESEND_API_KEY      secret: the email service key. Without it, no email
                        is sent (the note and summary are still saved).
    FEEDBACK_EMAIL_TO   optional: who gets the email. Default: the first
                        address in ADMIN_EMAILS.
  Product names behind "email service" and "AI service" are in CONVENTIONS.md.
*/

import { emailList } from "../../../worker/access.js";

// John's rule: only summarize long notes; short ones are quicker to read as is.
export const SUMMARY_MIN_CHARS = 1000;

// Why this model: large enough to summarize faithfully, on the free daily allowance.
const SUMMARY_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

// Why a copy here: the app's chip list lives in a browser-only file
// (apps/cliff-app/scripts/screens/feedback.js). Keep the two in step.
const CHIP_LABELS = {
  working: "👍 It's working",
  "too-much": "😮‍💨 Too much",
  "not-enough": "🙂 Not enough",
  "something-wrong": "🛠️ Something's wrong",
  idea: "💡 I have an idea",
};

const ADMIN_PATH = "/projects/free-agent/apps/admin-panel/#feedback";

// ---------- Which notes are new ----------

/** A stable id for one note: its time stamp plus a fingerprint of its words. */
export async function noteKey(note) {
  const bytes = new TextEncoder().encode(`${note.at}|${note.chip ?? ""}|${note.text ?? ""}`);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const hex = [...hash.slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${note.at}#${hex}`;
}

/** Notes in the new save that weren't in the previous one. */
async function newNotes(before, after) {
  const notes = Array.isArray(after?.feedback) ? after.feedback : [];
  const known = new Set(
    await Promise.all((Array.isArray(before?.feedback) ? before.feedback : []).map(noteKey)),
  );
  const fresh = [];
  for (const note of notes) {
    if (!note || typeof note !== "object") continue;
    const key = await noteKey(note);
    if (!known.has(key)) fresh.push({ key, note });
  }
  return fresh;
}

// ---------- Summary ----------

const SUMMARY_PROMPT = `You summarize feedback that Cliff, a 69-year-old retiree, spoke or typed into "Free Agent", a simple phone app his son John built to help him plan outings and activities.
Write a short Markdown summary for John, who will use it as a source when improving the app.
Use exactly these headings, and leave out any heading with nothing under it:
**Gist** (one or two sentences)
**What he likes**
**Problems or confusion**
**Requests and ideas**
**Mood**
Use short bullet points. Stay faithful to his words: never add ideas he didn't say. Quote him briefly when a phrase matters. Speech-to-text may have mangled words; if a word looks misheard, give your best reading in [brackets].`;

/** A Markdown summary of long feedback, or null when the AI service is missing or fails. */
export async function summarize(env, text) {
  if (!env.AI) return { summary: null, error: "No AI service connected" };
  try {
    const result = await env.AI.run(SUMMARY_MODEL, {
      messages: [
        { role: "system", content: SUMMARY_PROMPT },
        { role: "user", content: text },
      ],
      max_tokens: 700,
      temperature: 0.2,
    });
    const summary = (result?.response ?? "").trim();
    return summary ? { summary, model: SUMMARY_MODEL } : { summary: null, error: "Empty answer" };
  } catch (error) {
    console.error(error);
    return { summary: null, error: String(error?.message ?? error).slice(0, 300) };
  }
}

// ---------- Email ----------

function escapeHtml(text) {
  return String(text ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

/** Light Markdown (bold + bullets) to HTML, enough for the summary. */
function summaryHtml(markdown) {
  return escapeHtml(markdown)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/^\s*[-*] (.*)$/gm, "• $1")
    .replace(/\n/g, "<br>");
}

function buildEmail({ note, summary, adminUrl }) {
  const chip = CHIP_LABELS[note.chip] ?? null;
  const words = (note.text ?? "").trim();
  const preview = words ? words.slice(0, 50) + (words.length > 50 ? "…" : "") : chip;
  const subject = `Free Agent: Cliff sent feedback${preview ? ` (${preview})` : ""}`;

  const text = [
    `Cliff sent feedback at ${note.at} (his phone's time).`,
    chip ? `Quick pick: ${chip}` : "Quick pick: none",
    "",
    summary ? `SUMMARY (made by AI, check his words below)\n${summary}\n` : null,
    words ? `HIS EXACT WORDS (${words.length} characters)\n${words}` : "He didn't add any words.",
    "",
    `Admin panel: ${adminUrl}`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const html = `
    <div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;max-width:640px">
      <p>Cliff sent feedback at <strong>${escapeHtml(note.at)}</strong> (his phone's time).</p>
      <p>Quick pick: <strong>${escapeHtml(chip ?? "none")}</strong></p>
      ${
        summary
          ? `<h3 style="margin-bottom:4px">Summary <small style="font-weight:normal;color:#666">(made by AI, check his words below)</small></h3>
             <div style="background:#f4efe6;padding:12px;border-radius:8px">${summaryHtml(summary)}</div>`
          : ""
      }
      <h3 style="margin-bottom:4px">His exact words</h3>
      ${
        words
          ? `<blockquote style="margin:0;padding:8px 12px;border-left:4px solid #0f766e;white-space:pre-wrap">${escapeHtml(words)}</blockquote>`
          : "<p>He didn't add any words.</p>"
      }
      <p><a href="${escapeHtml(adminUrl)}">Open the admin panel</a></p>
    </div>`;

  return { subject, text, html };
}

/**
 * Send one email through the email service.
 * Why this service: the hosting's own email sending needs a domain of our own
 * on the hosting account, which we don't have yet. Until then, the email service's
 * free plan can send from its shared test address to the account owner's
 * own inbox, which is exactly John. Swap this one function when we have a domain.
 */
async function sendEmail(env, to, { subject, text, html }) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: env.FEEDBACK_EMAIL_FROM || "Free Agent <onboarding@resend.dev>",
      to: [to],
      subject,
      text,
      html,
    }),
  });
  if (!response.ok) {
    throw new Error(
      `Email service answered ${response.status}: ${(await response.text()).slice(0, 200)}`,
    );
  }
}

function recipient(env) {
  return emailList(env.FEEDBACK_EMAIL_TO)[0] ?? emailList(env.ADMIN_EMAILS)[0] ?? null;
}

// ---------- The whole job ----------

/**
 * Called after every save from Cliff's phone, with the save before and after.
 * Never throws: problems are written to the log row and the hosting logs.
 */
export async function handleNewFeedback(env, before, after, origin) {
  const db = env.RESPONSES_DB;
  for (const { key, note } of await newNotes(before, after)) {
    try {
      const text = typeof note.text === "string" ? note.text.trim() : "";
      // Why INSERT OR IGNORE: two saves racing can't both email the same note.
      const inserted = await db
        .prepare(
          `INSERT OR IGNORE INTO feedback_log (note_key, note_at, chip, text, logged_at)
           VALUES (?1, ?2, ?3, ?4, ?5)`,
        )
        .bind(key, String(note.at ?? ""), note.chip ?? null, text, new Date().toISOString())
        .run();
      if (!inserted.meta?.changes) continue;

      let summary = null;
      if (text.length > SUMMARY_MIN_CHARS) {
        const result = await summarize(env, text);
        summary = result.summary;
        await saveSummary(db, key, result);
      }

      const to = recipient(env);
      if (!env.RESEND_API_KEY || !to) {
        await markEmail(db, key, null, "Email not set up (RESEND_API_KEY or address missing)");
        continue;
      }
      await sendEmail(env, to, buildEmail({ note, summary, adminUrl: `${origin}${ADMIN_PATH}` }));
      await markEmail(db, key, new Date().toISOString(), null);
    } catch (error) {
      console.error(error);
      await markEmail(db, key, null, String(error?.message ?? error).slice(0, 300)).catch(() => {});
    }
  }
}

export async function saveSummary(db, key, { summary, model, error }) {
  await db
    .prepare(
      `UPDATE feedback_log SET summary = ?2, summary_model = ?3, summary_error = ?4,
       summarized_at = ?5 WHERE note_key = ?1`,
    )
    .bind(key, summary ?? null, model ?? null, error ?? null, new Date().toISOString())
    .run();
}

async function markEmail(db, key, emailedAt, error) {
  await db
    .prepare("UPDATE feedback_log SET emailed_at = ?2, email_error = ?3 WHERE note_key = ?1")
    .bind(key, emailedAt, error)
    .run();
}

// ---------- For the admin panel ----------

/** Every logged note, newest first. */
export async function readFeedbackLog(db) {
  const { results } = await db
    .prepare(
      `SELECT note_key, note_at, chip, text, logged_at, summary, summary_model,
              summary_error, summarized_at, emailed_at, email_error
       FROM feedback_log ORDER BY note_at DESC`,
    )
    .all();
  return results.map((row) => ({
    key: row.note_key,
    at: row.note_at,
    chip: row.chip,
    text: row.text,
    loggedAt: row.logged_at,
    summary: row.summary,
    summaryModel: row.summary_model,
    summaryError: row.summary_error,
    summarizedAt: row.summarized_at,
    emailedAt: row.emailed_at,
    emailError: row.email_error,
  }));
}

/**
 * Make (or remake) the summary for one note, from the admin panel.
 * Body: { note: { at, chip, text } }. Works for notes from before this
 * feature too: they are logged (without an email) the first time.
 */
export async function summarizeOne(env, note) {
  const text = typeof note?.text === "string" ? note.text.trim() : "";
  if (!note?.at || text.length <= SUMMARY_MIN_CHARS) {
    return { error: `Only notes over ${SUMMARY_MIN_CHARS} characters get a summary` };
  }
  const key = await noteKey(note);
  await env.RESPONSES_DB.prepare(
    `INSERT OR IGNORE INTO feedback_log (note_key, note_at, chip, text, logged_at, email_error)
     VALUES (?1, ?2, ?3, ?4, ?5, 'Logged from the admin panel, not emailed')`,
  )
    .bind(key, String(note.at), note.chip ?? null, text, new Date().toISOString())
    .run();
  const result = await summarize(env, text);
  await saveSummary(env.RESPONSES_DB, key, result);
  return { key, ...result };
}
