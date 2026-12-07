"use client";

import { useEffect, useState } from "react";
import ContributionSkyline, { type ContributionDay } from "@/components/ui/contribution-skyline";

// Live: a Vercel Function that asks GitHub (api/contributions.js), cached for 5 minutes.
const LIVE_URL = "/api/contributions";
// Fallback: the file written by `npm run sync:contributions` and the daily GitHub Action.
const DATA_URL = "/data/contributions.json";
// While the page stays open, check again this often.
const REFRESH_MS = 5 * 60 * 1000;

type Synced = { login: string; total: number; updatedAt: string; days: ContributionDay[]; live?: boolean };

const load = (url: string) =>
  fetch(url, { cache: "no-cache" })
    .then((r) => (r.ok ? (r.json() as Promise<Synced>) : Promise.reject(new Error(String(r.status)))))
    .then((d) => (Array.isArray(d?.days) ? d : Promise.reject(new Error("bad data"))));

/* Shows real GitHub activity: live from the function when it answers, otherwise from
   the synced file. While loading nothing renders. If neither source works, a note asks
   for a sync instead of inventing numbers: no fake totals reach the heading or the
   accessible label. */
export function GithubContributionSkyline() {
  const [state, setState] = useState<{ status: "loading" } | { status: "ready"; data: Synced } | { status: "missing" }>({
    status: "loading",
  });

  useEffect(() => {
    let cancelled = false;
    const refresh = (first: boolean) =>
      load(LIVE_URL)
        .then((d) => ({ ...d, live: true }))
        .catch(() => load(DATA_URL).then((d) => ({ ...d, live: false })))
        .then((data) => {
          if (!cancelled) setState({ status: "ready", data });
        })
        .catch(() => {
          // a failed refresh keeps what is already on screen
          if (!cancelled && first) setState({ status: "missing" });
        });
    refresh(true);
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh(false);
    }, REFRESH_MS);
    // coming back to the tab after a while: refresh straight away
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh(false);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (state.status === "loading") return null;

  if (state.status === "missing") {
    return (
      <section className="rounded-xl border border-white/10 bg-black/40 p-6 text-sm text-neutral-400">
        GitHub activity is not synced yet. Run <code className="text-neutral-200">npm run sync:contributions</code> to load it.
      </section>
    );
  }

  const { data } = state;
  const when = new Date(data.updatedAt);
  const footer = data.live
    ? `Live from GitHub @${data.login}, as of ${when.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`
    : `Synced from GitHub @${data.login} on ${when.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
  return <ContributionSkyline data={data.days} footer={footer} />;
}
