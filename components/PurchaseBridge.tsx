"use client";
import { useState } from "react";
import { purchaseCategories, purchaseEvidence, type PurchaseItem } from "@/lib/purchase-check";

export function PurchaseBridge({ items, complete, scope }: { items: readonly PurchaseItem[]; complete: boolean; scope: string }) {
  const [category, setCategory] = useState<string>("shirt");
  const [colour, setColour] = useState("");
  const [price, setPrice] = useState("");
  const [budget, setBudget] = useState("");
  const [wears, setWears] = useState("");
  const [checked, setChecked] = useState(false);
  const numeric = (v: string) => v.trim() === "" ? null : Number(v);
  const result = purchaseEvidence(items, { category, colour, price: numeric(price), budget: numeric(budget), expectedWears: wears, complete, source: "manual" });
  return <section className="decision-panel purchase-panel" aria-label="Check any purchase">
    <div className="decision-panel-head"><div><h3>Check before you buy</h3><p className="decision-explanation">{scope} · {items.length} recorded pieces. Enter details from a shop or product page.</p></div></div>
    <form onSubmit={event => { event.preventDefault(); setChecked(true); }} onChange={() => setChecked(false)}>
      <div className="decision-controls">
        <label><span>Garment type</span><select value={category} onChange={e => setCategory(e.target.value)}>{purchaseCategories.map(c => <option key={c} value={c}>{c}</option>)}</select></label>
        <label><span>Colour</span><input required maxLength={100} value={colour} onChange={e => setColour(e.target.value)} placeholder="e.g. navy" /></label>
        <label><span>Price (€)</span><input required type="number" min="0.01" max="100000" step="0.01" value={price} onChange={e => setPrice(e.target.value)} /></label>
        <label><span>Budget (€, optional)</span><input type="number" min="0" max="100000" step="0.01" value={budget} onChange={e => setBudget(e.target.value)} /></label>
        <label><span>Expected wears (optional)</span><input type="number" min="1" step="1" value={wears} onChange={e => setWears(e.target.value)} /></label>
      </div>
      <div className="decision-actions"><button type="submit">Evaluate purchase</button></div>
    </form>
    {checked && <div aria-live="polite">
      <div className="decision-panel-head"><h4>{result.verdict}</h4><span className="decision-explanation">{result.reason}</span></div>
      <div className="value-metrics"><div><span>Similar type + colour</span><strong>{result.duplicates.length}</strong></div><div><span>Same garment type</span><strong>{result.alternatives.length}</strong></div><div><span>Possible pairings</span><strong>{result.compatible.length}</strong></div><div><span>Estimated cost per wear</span><strong>{result.costPerWear === null ? "—" : "€" + result.costPerWear.toFixed(2)}</strong></div></div>
      {result.duplicates.length > 0 && <div className="pairs-preview"><span>Compare these owned pieces</span>{result.duplicates.slice(0, 8).map(i => <small key={i.id}>{i.name} · {i.colour} · {i.status}</small>)}</div>}
      {result.compatible.length > 0 && <div className="pairs-preview"><span>Available pieces to try</span>{result.compatible.slice(0, 8).map(i => <small key={i.id}>{i.name} · {i.colour}</small>)}</div>}
      <p className="checked-at">Rule-based estimate using recorded categories, colours and availability. Possible pairings are pieces, not guaranteed new outfits. Price and wears are your inputs; verify fit, quality and retailer stock. No external service receives these details.</p>
    </div>}
  </section>;
}
