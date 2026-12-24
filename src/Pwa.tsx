import { useEffect, useState } from "react";
import { Download, RefreshCw, WifiOff, X } from "lucide-react";
import { reconnect, useOffline } from "./snapshots";

interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallCard() {
  const [install, offer] = useState<InstallEvent>();
  const [installed, mark] = useState(
    () =>
      matchMedia("(display-mode: standalone)").matches ||
      !!(navigator as Navigator & { standalone?: boolean }).standalone,
  );
  useEffect(() => {
    function available(event: Event) {
      event.preventDefault();
      offer(event as InstallEvent);
    }
    function done() {
      offer(undefined);
      mark(true);
    }
    window.addEventListener("beforeinstallprompt", available);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", available);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  async function prompt() {
    if (!install) return;
    offer(undefined);
    try {
      await install.prompt();
      if ((await install.userChoice).outcome === "accepted") mark(true);
    } catch {
      /* The browser menu remains available if the prompt expires. */
    }
  }
  return (
    <section className="installCard">
      <div>
        <img src="/icon-192.png" alt="" width="46" height="46" />
        <div>
          <strong>HDB Resale Explorer</strong>
          {installed ? (
            <span>Installed</span>
          ) : install ? (
            <button onClick={prompt}>
              <Download />
              Install app
            </button>
          ) : (
            <span>
              {isSecureContext
                ? "Install from your browser menu"
                : "Open over HTTPS or localhost to install"}
            </span>
          )}
        </div>
      </div>
      {!installed && isSecureContext && (
        <details>
          <summary>How to install</summary>
          <div>
            On iPhone or iPad, open in Safari and tap Share → Add to Home
            Screen. Enable Open as Web App if shown, then tap Add.
          </div>
          <div>
            In Chrome or Edge, choose Install app from the address bar or
            browser menu.
          </div>
        </details>
      )}
      <div>
        Recent results are saved on this device. Map tiles and new address
        searches require a connection.
      </div>
    </section>
  );
}

export function Connection() {
  const offline = useOffline();
  useEffect(() => {
    if (!offline) return;
    // Some standalone browsers miss the online event after an offline launch.
    const controller = new AbortController();
    const timer = setInterval(async () => {
      try {
        const result = await fetch("/health", {
          method: "HEAD",
          cache: "no-store",
          signal: controller.signal,
        });
        if (result.ok && !controller.signal.aborted) reconnect();
      } catch {
        /* Retry while disconnected. */
      }
    }, 5000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [offline]);
  if (!offline) return null;
  return (
    <div className="connection" role="status">
      <WifiOff size={15} /> Offline · Saved results only{" "}
      <button onClick={reconnect}>Retry</button>
    </div>
  );
}

export function UpdateNotice() {
  const [waiting, setWaiting] = useState<ServiceWorker>();
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    const service = navigator.serviceWorker;
    let registration: ServiceWorkerRegistration | undefined;
    function ready() {
      if (registration?.waiting && service.controller)
        setWaiting(registration.waiting);
    }
    function installing() {
      const worker = registration?.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "installed") ready();
      });
    }
    function check() {
      if (document.visibilityState === "visible" && navigator.onLine)
        void registration?.update().catch(() => {});
    }
    service
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        registration = reg;
        ready();
        installing();
        reg.addEventListener("updatefound", installing);
        document.addEventListener("visibilitychange", check);
      })
      .catch(() => {
        /* App still works in browsers with workers disabled. */
      });
    return () => {
      registration?.removeEventListener("updatefound", installing);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  if (!waiting) return null;
  const refresh = () => {
    if (waiting.state === "activated" || waiting.state === "redundant")
      return location.reload();
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      () => location.reload(),
      { once: true },
    );
    waiting.postMessage("activate");
  };
  return (
    <div role="status" className="updateNotice">
      <RefreshCw size={15} />
      New app update ready<button onClick={refresh}>Refresh</button>
      <button aria-label="Dismiss update" onClick={() => setWaiting(undefined)}>
        <X />
      </button>
    </div>
  );
}
