"use client";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

/** Password links (?token=) and guest booking links (?t=) work like keys, so never report them. */
function withoutKeys<E extends { url: string }>(event: E): E {
  const url = new URL(event.url);
  url.searchParams.delete("token");
  url.searchParams.delete("t");
  return { ...event, url: url.toString() };
}

export function SiteAnalytics() {
  return (
    <>
      <Analytics beforeSend={withoutKeys} />
      <SpeedInsights beforeSend={withoutKeys} />
    </>
  );
}
