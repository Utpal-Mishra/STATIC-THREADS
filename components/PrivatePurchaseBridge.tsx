"use client";
import { useEffect, useRef, useState } from "react";
import { PurchaseBridge } from "@/components/PurchaseBridge";
import { personalSession } from "@/lib/personal-wardrobe";
import type { PurchaseItem } from "@/lib/purchase-check";

export function PrivatePurchaseBridge({ userId }: { userId: string }) {
  const request = useRef<AbortController | null>(null);
  const [snapshot, setSnapshot] = useState<{ items: PurchaseItem[]; complete: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => request.current?.abort(), []);
  async function load() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setError(""); setSnapshot(null);
    try {
      const session = await personalSession(userId, controller.signal);
      const items = new Map<string, PurchaseItem>();
      let complete = false;
      for (let page = 0; page < 10; page++) {
        const rows = await session.list(page);
        controller.signal.throwIfAborted();
        for (const row of rows.slice(0, 20)) {
          if (!row.deleted_at) items.set(row.id, {id: row.id, name: row.name, category: row.category, subcategory: row.subcategory, colour: row.primary_colour || "", status: row.status});
        }
        if (rows.length <= 20) { complete = true; break; }
      }
      if (!controller.signal.aborted) setSnapshot({ items: Array.from(items.values()), complete });
    } catch { if (!controller.signal.aborted) setError("Could not verify your wardrobe. Retry after checking your connection."); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }
  return <section className="personal-editor" aria-label="Private purchase decision">
    <h2>Shopping decision</h2>
    <p>Compare a potential purchase with up to 200 garments from your private wardrobe. No photos or shopping inputs are sent to an AI service.</p>
    <div className="personal-actions"><button type="button" disabled={busy} onClick={() => void load()}>{busy ? "Loading wardrobe…" : snapshot ? "Refresh wardrobe for check" : "Check a potential purchase"}</button></div>
    {error && <p role="alert">{error}</p>}
    {snapshot && <><p className="personal-sync">{snapshot.complete ? "Wardrobe snapshot loaded. Refresh if you change any items." : "Partial snapshot; no confident purchase verdict is given."}</p><PurchaseBridge items={snapshot.items} complete={snapshot.complete} scope="Private wardrobe snapshot" /></>}
  </section>;
}
