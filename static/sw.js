// Network only. Never cache a user's private library or session.
self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (
    request.method === "GET" &&
    request.mode === "navigate" &&
    new URL(request.url).origin === self.location.origin
  ) {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(
            '<!doctype html><meta name="viewport" content="width=device-width"><title>Stash</title><main style="font:18px system-ui;margin:10%"><h1>Stash is offline</h1><p>Start Stash on your laptop and check the connection. Then share the link again. Nothing was saved.</p><a href="/">Try opening Stash</a></main>',
            {
              headers: {
                "Content-Type": "text/html; charset=utf-8",
                "Cache-Control": "no-store",
              },
            },
          ),
      ),
    );
  }
});
