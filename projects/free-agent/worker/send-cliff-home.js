/*
  worker/send-cliff-home.js
  What this file is: keeps Cliff on his own app.
  What it does: when someone on the Cliff list (CLIFF_EMAILS) opens the
  launcher, John's admin panel, the demo panel, or a demo link of his app,
  they are sent straight to the real Free Agent home screen instead.
  Why: Cliff should only ever see his app, even if he is sent the wrong
  link. Anyone also on the admin list (ADMIN_EMAILS) is left alone, so John
  can still test with his own login.
  Which addresses reach this code: see run_worker_first in wrangler.jsonc.
*/

import { checkSignIn, emailList } from "../../../worker/access.js";

export const CLIFF_HOME = "/projects/free-agent/apps/cliff-app/";

/** True for a page opening in the browser (not a script, picture or data file). */
function isPageLoad(request) {
  return (
    request.headers.get("sec-fetch-mode") === "navigate" ||
    request.headers.get("sec-fetch-dest") === "document"
  );
}

/** True when this address is already Cliff's real app (no demo). */
function isCliffHome(url) {
  const onApp = url.pathname === CLIFF_HOME || url.pathname === `${CLIFF_HOME}index.html`;
  return onApp && !url.searchParams.has("demo");
}

/**
 * A redirect to Cliff's home screen, or null to carry on as normal.
 * @returns {Promise<Response|null>}
 */
export async function sendCliffHome(request, env, url) {
  if (!isPageLoad(request) || isCliffHome(url)) return null;
  const { email } = await checkSignIn(request, env);
  if (!email) return null;
  const isCliff = emailList(env.CLIFF_EMAILS).includes(email);
  const isAdmin = emailList(env.ADMIN_EMAILS).includes(email);
  if (!isCliff || isAdmin) return null;
  // Why 302 (temporary): the same address still works for John.
  return Response.redirect(new URL(CLIFF_HOME, url).toString(), 302);
}
