/*
  worker/index.js
  What this file is: the small server program in front of the website.
  What it does: sends each /api/<project>/ address to that project's API,
  sends Cliff to his own app if he opens any other page (send-cliff-home.js),
  runs each project's weekly job on the hosting schedule (backups),
  and lets everything else fall through to the static files in dist/.
  Why one server for the whole repo: one hosting setup, one address. Each
  project keeps its own API code in projects/<name>/worker/.
  Only /api/* and a few page addresses reach this code (see
  run_worker_first in wrangler.jsonc); everything else is served directly.
*/

import { handleFreeAgentApi } from "../projects/free-agent/worker/api.js";
import { sendCliffHome } from "../projects/free-agent/worker/send-cliff-home.js";
import { weeklyBackup } from "../projects/free-agent/worker/backups.js";
import { jsonResponse } from "./responses.js";

// ---------- Scheduled jobs (see "triggers" in wrangler.jsonc) ----------
// Each project's weekly job; one failing never stops the others.
const WEEKLY_JOBS = [weeklyBackup];

// ---------- Project APIs by address ----------
const PROJECT_APIS = {
  "free-agent": handleFreeAgentApi,
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const [, area, project] = url.pathname.split("/");
    if (area !== "api") {
      const redirect = await sendCliffHome(request, env, url).catch((error) => {
        // Why carry on: a login check failure must never block the page.
        console.error(error);
        return null;
      });
      return redirect ?? env.ASSETS.fetch(request);
    }

    const handler = PROJECT_APIS[project];
    if (!handler) return jsonResponse({ error: "Not found" }, 404);
    try {
      return await handler(request, env, url, ctx);
    } catch (error) {
      // Why a plain message: details go to the hosting logs, not to the phone.
      console.error(error);
      return jsonResponse({ error: "Something went wrong" }, 500);
    }
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      Promise.allSettled(WEEKLY_JOBS.map((job) => job(env))).then((results) =>
        results
          .filter((result) => result.status === "rejected")
          .forEach((result) => console.error(result.reason)),
      ),
    );
  },
};
