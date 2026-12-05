"use client";

import { useEffect, useRef, useState } from "react";
import { verifiedWardrobeRequest, WardrobeError } from "@/lib/personal-wardrobe";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

type Photo = { path: string; uploaded: boolean; data?: string };
type Snapshot = { account_id: string; photos: Photo[] };

function encodePhoto(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function AccountPrivacy({ userId }: { userId: string }) {
  const operation = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => () => operation.current?.abort(), []);

  async function run(action: "export" | "delete") {
    if (operation.current || (action === "delete" && confirm !== "DELETE")) return;
    const controller = new AbortController();
    operation.current = controller;
    setBusy(true);
    setMessage(action === "export" ? "Preparing your download…" : "Removing account data…");
    try {
      const { request } = await verifiedWardrobeRequest(userId, controller.signal);
      if (action === "export") {
        const snapshot: Snapshot = await request("/rest/v1/rpc/export_my_account", { method: "POST", body: "{}" });
        if (snapshot?.account_id !== userId || !Array.isArray(snapshot.photos)) throw Error();
        for (const photo of snapshot.photos) {
          if (!photo.path.startsWith(userId + "/")) throw Error();
          if (!photo.uploaded) continue;
          const client = getSupabaseBrowser();
          const session = await client?.auth.getSession();
          if (!client || session?.data.session?.user.id !== userId) throw Error();
          const { data, error } = await client.storage.from("wardrobe-private").download(photo.path);
          if (error || !data) throw Error();
          photo.data = await encodePhoto(data);
          controller.signal.throwIfAborted();
        }
        controller.signal.throwIfAborted();
        const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot)], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "static-threads-account.json";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        setMessage("Your account download is ready.");
      } else {
        let previous = "";
        while (true) {
          const result = await request("/rest/v1/rpc/delete_my_account", { method: "POST", body: JSON.stringify({ confirmation: confirm }) });
          if (result?.deleted === true) break;
          if (!Array.isArray(result?.paths) || !result.paths.length || result.paths.some((p: unknown) => typeof p !== "string" || !p.startsWith(userId + "/"))) throw Error();
          const batch = JSON.stringify(result.paths);
          if (batch === previous) throw Error();
          previous = batch;
          await request("/storage/v1/object/wardrobe-private", { method: "DELETE", body: JSON.stringify({ prefixes: result.paths }) });
        }
        try { localStorage.removeItem("static-threads-sale-notified-" + userId); } catch { /* Storage may be disabled. */ }
        setMessage("Account deleted.");
        const client = getSupabaseBrowser();
        if ((await client?.auth.getSession())?.data.session?.user.id === userId) await client?.auth.signOut({ scope: "local" });
      }
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error instanceof WardrobeError && error.kind === "setup"
        ? "Account privacy setup is pending on this Supabase project. Your administrator can apply the account privacy migration."
        : action === "export"
        ? "Download incomplete. Check your connection and account setup, then retry."
        : "Deletion could not be confirmed. Sign in with a fresh email link and retry to finish any pending cleanup.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
      operation.current = null;
    }
  }

  return <details>
    <summary>Account privacy</summary>
    <p>Download your account records and private photos together. The JSON file contains your personal information.</p>
    <button type="button" disabled={busy} onClick={() => run("export")}>Download my data</button>
    <p>Permanently delete your account, garments, photos, saved outfits and wear history. Sign in with a fresh email link within 15 minutes of starting. Download anything you want to keep first.</p>
    <label>Type DELETE to confirm<input value={confirm} autoComplete="off" disabled={busy} onChange={event => setConfirm(event.target.value)} /></label>
    <button type="button" disabled={busy || confirm !== "DELETE"} onClick={() => run("delete")}>Permanently delete my account</button>
    <details>
      <summary>Clear this browser’s demo history and sale rules</summary>
      <p>This clears saved demo outfits, demo wear history and Sale Radar preferences for everyone using this browser.</p>
      <button type="button" disabled={busy} onClick={() => {
        try {
          localStorage.removeItem("static-threads-outfit-chat-demo-v1");
          localStorage.removeItem("static-threads-sale-preferences");
          localStorage.removeItem("static-threads-sale-alerts");
          localStorage.removeItem("static-threads-sale-notified-" + userId);
          setMessage("Demo history and sale rules cleared on this browser.");
        } catch { setMessage("Browser storage could not be cleared."); }
      }}>Clear demo history and sale rules</button>
    </details>
    <p role="status">{message}</p>
  </details>;
}
