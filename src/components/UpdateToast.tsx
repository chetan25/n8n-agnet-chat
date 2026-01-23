"use client";

import { useEffect, useRef, useState } from "react";
import { Workbox } from "workbox-window";

const AUTO_REFRESH_SECONDS = 10;
export const UpdateToast = () => {
  const [updateReady, setUpdateReady] = useState(false);
  const [secondsRemaining, setSecondsRemaining] =
    useState(AUTO_REFRESH_SECONDS);
  const workboxRef = useRef<Workbox | null>(null);
  const refreshingRef = useRef(false);
  const countdownRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    const workbox = new Workbox("/sw.js");
    workboxRef.current = workbox;

    const handleWaiting = () => setUpdateReady(true);
    const handleInstalled = (event: { isUpdate?: boolean }) => {
      if (event.isUpdate) setUpdateReady(true);
    };
    const handleControlling = () => {
      if (!refreshingRef.current) return;
      window.location.reload();
    };

    workbox.addEventListener("waiting", handleWaiting);
    workbox.addEventListener("installed", handleInstalled);
    workbox.addEventListener("controlling", handleControlling);

    workbox
      .register()
      .then((registration) => {
        if (registration?.waiting) setUpdateReady(true);
        workbox.update().catch(() => {
          // Ignore update check failures.
        });
      })
      .catch(() => {
        // Ignore registration failures (unsupported or blocked).
      });

    return () => {
      workbox.removeEventListener("waiting", handleWaiting);
      workbox.removeEventListener("installed", handleInstalled);
      workbox.removeEventListener("controlling", handleControlling);
    };
  }, []);

  useEffect(() => {
    if (!updateReady) {
      if (countdownRef.current !== null) {
        window.clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
      setSecondsRemaining(AUTO_REFRESH_SECONDS);
      return;
    }

    if (countdownRef.current !== null) return;

    countdownRef.current = window.setInterval(() => {
      setSecondsRemaining((current) => {
        if (current <= 1) {
          window.clearInterval(countdownRef.current as number);
          countdownRef.current = null;
          handleRefresh();
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => {
      if (countdownRef.current !== null) {
        window.clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
    };
  }, [updateReady]);

  const handleRefresh = () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    workboxRef.current?.messageSkipWaiting();
    window.setTimeout(() => {
      if (refreshingRef.current) window.location.reload();
    }, 500);
  };

  if (!updateReady) return null;

  return (
    <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      <div className="flex w-full max-w-md items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm text-card-foreground shadow-lg">
        <span>
          Update available. Refreshing in {secondsRemaining}s to get the latest
          version.
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="rounded-md bg-primary px-3 py-1.5 text-primary-foreground hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setUpdateReady(false)}
            className="rounded-md border border-border px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
};
