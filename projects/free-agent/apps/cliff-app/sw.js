/*
  sw.js
  What this file is: the app's "offline helper" (a service worker).
  What it does: every time Cliff's app loads a file (screens, styles, data,
  icons), it saves a copy on the phone. When there is no signal, the app
  uses those copies, so it still opens and shows his plans and ideas.
  How it chooses: always tries the internet first (so updates show up right
  away) and only falls back to the saved copy when that fails.
  What it never touches: the /api/ calls (his saved taps sync on their own,
  see scripts/sync.js) and the sign-in pages.
*/

// Why a version in the name: bump it to throw away every old copy at once.
const CACHE = "free-agent-v3";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  // Remove copies made by older versions of this file.
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))),
      )
      .then(() => self.clients.claim()),
  );
});

/** Only plain, same-site file loads are kept; never logins or the API. */
function shouldKeep(request) {
  if (request.method !== "GET") return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  return !url.pathname.startsWith("/api/") && !url.pathname.startsWith("/cdn-cgi/");
}

self.addEventListener("fetch", (event) => {
  if (!shouldKeep(event.request)) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Why only "ok" and not redirected: a sign-in redirect is not the app.
        if (response.ok && !response.redirected) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() =>
        caches
          .match(event.request, { ignoreSearch: true })
          .then((saved) => saved ?? Response.error()),
      ),
  );
});
