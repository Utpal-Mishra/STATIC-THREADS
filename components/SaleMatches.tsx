"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { verifiedWardrobeRequest } from "@/lib/personal-wardrobe";

type Match = { retailer: string; product_key: string; name: string; product_url: string; price_eur: number; discount: number; matched_size: string; pairing: string; checked_at: string };
type Rules = { retailers: string[]; minimumDiscount: string; maximumPrice: string };

export function SaleMatches({ rules }: { rules: Rules }) {
  const { user, status } = useAuth();
  const userId = user?.id;
  const [results, setResults] = useState<{ userId: string; matches: Match[]; message: string; rules: Rules }>();
  useEffect(() => {
    if (status !== "signed-in" || !userId) return;
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (!userId || pending || document.hidden) return;
      pending = true;
      try {
        const { request } = await verifiedWardrobeRequest(userId, controller.signal);
        const matches = await request("/rest/v1/rpc/my_sale_matches", { method: "POST", body: JSON.stringify({
          retailers: rules.retailers, min_discount: Number(rules.minimumDiscount), max_price: Number(rules.maximumPrice)
        }) });
        if (!Array.isArray(matches)) throw Error();
        if (controller.signal.aborted) return;
        // Deliver only while the account is active and the owner has opted in on this device.
        if ("Notification" in window && Notification.permission === "granted" && localStorage.getItem("static-threads-sale-alerts") === "on" && matches.length) {
          const key = "static-threads-sale-notified-" + userId;
          const previous: string[] = JSON.parse(localStorage.getItem(key) || "[]");
          const ids = matches.map((m: Match) => JSON.stringify([m.retailer, m.product_key, m.price_eur]));
          if (ids.some(id => !previous.includes(id))) {
            try {
              new Notification("Static Threads sale matches", { body: "Open Sale Radar to review your matching offers.", tag: "static-threads-offers" });
              localStorage.setItem(key, JSON.stringify([...new Set([...ids, ...previous])].slice(0, 500)));
            } catch { /* The in-app inbox remains available on browsers without desktop notifications. */ }
          }
        }
        setResults({ userId, matches, rules, message: matches.length ? "" : "No fresh offers match your wardrobe sizes and saved rules." });
      } catch {
        if (!controller.signal.aborted) setResults({userId, rules, matches: [], message: "Sale matches are unavailable. Check your connection or try again later."});
      } finally { pending = false; }
    }
    refresh();
    const timer = window.setInterval(refresh, 300000);
    document.addEventListener("visibilitychange", refresh);
    return () => { controller.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [status, userId, rules]);
  if (status !== "signed-in") return <p>Sign in to match offers with your wardrobe.</p>;
  const current = results?.userId === userId && results?.rules === rules ? results : undefined;
  return <section aria-label="Matching sale offers"><h3>Your sale matches</h3>
    <p role="status">{current ? current.message : "Checking offers…"}</p>
    {current?.matches.map(m => <article key={m.retailer + ":" + m.product_key}>
      <a href={m.product_url} target="_blank" rel="noreferrer">{m.name}</a>
      <p>{m.retailer} · €{Number(m.price_eur).toFixed(2)} · {m.discount}% off · Size {m.matched_size}</p>
      <p>Pairs with {m.pairing}. Checked {new Date(m.checked_at).toLocaleString()}.</p>
    </article>)}
  </section>;
}
