/*
  worker/access.js
  What this file is: works out who is signed in.
  What it does: the login service (see CONVENTIONS.md) puts a signed pass in
  every request after someone signs in. This file checks that pass is real,
  meant for this site and not expired, then returns the person's email.
  Why check it here as well: the pass is the only thing that proves who is
  asking, so the API never trusts an email it hasn't verified itself.
  Settings it needs (set in the hosting dashboard, never in the repo):
    ACCESS_TEAM_DOMAIN  for example "loremaster.cloudflareaccess.com"
    ACCESS_AUD          the login app's "Application Audience (AUD) tag"
  Without them, nobody counts as signed in and the API answers 401.
*/

// Signing keys change rarely; keep them for an hour between checks.
const KEY_CACHE_MS = 60 * 60 * 1000;
let cachedKeys = { domain: null, keys: [], fetchedAt: 0 };

function base64UrlToBytes(text) {
  const base64 = text.replaceAll("-", "+").replaceAll("_", "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

function base64UrlToJson(text) {
  return JSON.parse(new TextDecoder().decode(base64UrlToBytes(text)));
}

async function signingKeys(domain, forceRefresh = false) {
  const fresh = Date.now() - cachedKeys.fetchedAt < KEY_CACHE_MS;
  if (!forceRefresh && cachedKeys.domain === domain && fresh) return cachedKeys.keys;
  const response = await fetch(`https://${domain}/cdn-cgi/access/certs`);
  if (!response.ok) throw new Error(`Login keys unavailable (${response.status})`);
  const { keys } = await response.json();
  cachedKeys = { domain, keys, fetchedAt: Date.now() };
  return keys;
}

/**
 * Who sent this request, checked.
 * @returns {Promise<{ email: string|null, reason: string }>}
 *   reason says why nobody counts as signed in (safe to show: it holds no
 *   keys or emails), or "ok".
 */
export async function checkSignIn(request, env) {
  const token = request.headers.get("cf-access-jwt-assertion");
  // Why the clean-up: a pasted "https://team.cloudflareaccess.com/" should still work
  const domain = String(env.ACCESS_TEAM_DOMAIN ?? "")
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
  const no = (reason) => ({ email: null, reason });
  // Why separate reasons: the first two mean a hosting setting is missing,
  // the rest mean the pass itself was wrong.
  if (!domain || !env.ACCESS_AUD) return no("login settings missing on the server");
  if (!token) return no("no login pass on the request");

  const parts = token.split(".");
  if (parts.length !== 3) return no("login pass is malformed");
  const [headerPart, payloadPart, signaturePart] = parts;
  let header;
  let payload;
  try {
    header = base64UrlToJson(headerPart);
    payload = base64UrlToJson(payloadPart);
  } catch {
    return no("login pass is malformed");
  }
  if (header.alg !== "RS256") return no("login pass uses an unexpected signature type");

  // Find the key that signed it; refresh once in case keys were rotated.
  let jwk = (await signingKeys(domain)).find((key) => key.kid === header.kid);
  if (!jwk) jwk = (await signingKeys(domain, true)).find((key) => key.kid === header.kid);
  if (!jwk) return no("login pass signed by an unknown key (check ACCESS_TEAM_DOMAIN)");

  const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("jwk", jwk, algorithm, false, ["verify"]);
  const signed = new TextEncoder().encode(`${headerPart}.${payloadPart}`);
  const valid = await crypto.subtle.verify(
    algorithm.name,
    key,
    base64UrlToBytes(signaturePart),
    signed,
  );
  if (!valid) return no("login pass signature is not valid");

  // Meant for this site, from our login service, and not expired
  const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  const nowSeconds = Date.now() / 1000;
  if (!audiences.includes(env.ACCESS_AUD.trim()))
    return no("login pass is for another app (check ACCESS_AUD)");
  if (payload.iss !== `https://${domain}`)
    return no("login pass is from another team (check ACCESS_TEAM_DOMAIN)");
  if (typeof payload.exp !== "number" || payload.exp < nowSeconds)
    return no("login pass has expired");
  if (typeof payload.email !== "string") return no("login pass has no email");
  return { email: payload.email.toLowerCase(), reason: "ok" };
}

/** The verified email of whoever sent this request, or null. */
export async function signedInEmail(request, env) {
  return (await checkSignIn(request, env)).email;
}

/** "a@x.com, b@y.com" from a setting, as a clean list. */
export function emailList(setting) {
  return String(setting ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}
