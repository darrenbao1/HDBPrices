import { useSyncExternalStore } from "react";

// The shell worker never intercepts API requests. Save only successful public
// results. Address searches and calculator entries stay out of persistent storage.
const cacheName = "hdb-explorer-results-v1";
const limit = 24;
let refresh = 0;
let disconnected = !navigator.onLine;
export class OfflineMiss extends Error {}
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
function notify() {
  for (const listener of listeners) listener();
}
function offline() {
  disconnected = true;
  notify();
}
export function reconnect() {
  disconnected = !navigator.onLine;
  refresh++;
  notify();
}
window.addEventListener("online", reconnect);
window.addEventListener("offline", offline);
export const useOffline = () =>
  useSyncExternalStore(subscribe, () => disconnected);
export const useRefresh = () => useSyncExternalStore(subscribe, () => refresh);

async function save(url: string, response: Response) {
  const cache = await caches.open(cacheName);
  await cache.put(url, response);
  const entries = await cache.keys();
  await Promise.all(
    entries
      .slice(0, Math.max(0, entries.length - limit))
      .map((entry) => cache.delete(entry)),
  );
}

export async function fetchResults(
  url: string,
  options: { signal: AbortSignal },
) {
  if (
    !/^\/api\/(results|rents|compare|block\/\d{6})(\?|$)/.test(url) ||
    !("caches" in window)
  )
    return fetch(url, options);
  try {
    const response = await fetch(url, options);
    if (
      response.status === 200 &&
      response.headers.get("Content-Type")?.startsWith("application/json")
    ) {
      // Storage limits or private browsing must never break the online application.
      void save(url, response.clone()).catch(() => {});
    }
    return response;
  } catch (error) {
    if (options.signal.aborted) throw error;
    offline();
    const previous = await caches
      .match(url, { cacheName })
      .catch(() => undefined);
    if (previous) return previous;
    throw new OfflineMiss();
  }
}
