/*
  worker/responses.js
  What this file is: small helpers every project API shares.
  What it does: builds JSON replies with safe, never-cached headers.
*/

/** A JSON reply. Why no-store: saved taps must never come from a stale cache. */
export function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
