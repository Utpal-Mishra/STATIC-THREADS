# Private beta acceptance

Use two disposable accounts, A and B, and synthetic clothing photos. Keep identifiers, photos, downloads and authentication links out of public issues and workflow logs. Record the deployment SHA, environment, device, outcome, severity and reviewer in the private release record.

| Gate | Acceptance evidence |
| --- | --- |
| App regression | All four CI jobs pass for the candidate SHA. Verify the Pages deployment and open the Account and Decide pages on that release. |
| Account | Request and open a magic link on the same device. Refresh, sign out, then verify the session has ended in a second tab. |
| Private wardrobe | A creates a garment, replaces its photo, and sees the replacement on another device. B cannot read the row, download its photo or issue a signed link to it. |
| Planner and outfit history | Plan around an available item. Mark it unavailable and request another outfit. Save, favourite and wear an outfit. Check history on another device. |
| Export | Open Account privacy. Download A's JSON. Compare garment and event counts and decode a private JPEG. Check A's export excludes B's records. |
| Deletion | With A, sign in again and confirm deletion. Interrupt after photo cleanup begins, retry and verify the identity, wardrobe rows, usage records, events and Storage objects are gone. Verify B still has its records. |
| Mobile and providers | On a phone exercise camera, gallery, editable garment recognition and Rush Hour. Verify consent and cancellation. Verify web suggestions and mannequin generation against the configured provider and quota. Record any intentionally disabled capability. |

A failed isolation, deletion, or account gate blocks private launch. Preserve the previous deployable commit. To roll back the interface, revert the release commit and verify the Pages deployment. A rollback cannot restore data an account holder has deleted.

## Database rollout

Apply the personal wardrobe setup before enabling account privacy. Existing installations can apply only `supabase/migrations/202612050001_account_privacy.sql`. The app uses the signed-in user's session. The export includes account metadata, wardrobe and photo records, available private photo bytes as JPEG data URLs, outfit events, purchase checks and feature usage. Chat drafts and browser-only preferences live on the device. Provider logs, backups and previously downloaded copies have separate retention.

Deletion needs a fresh sign-in and explicit confirmation. The app removes objects through the Storage API in batches and verifies their absence before deleting the active account and its dependent rows. Reopen Account privacy to retry interrupted cleanup. Run the destructive acceptance scenario only against disposable accounts.

For GitHub-managed database deployment, configure the production connection string as the environment secret `SUPABASE_DB_URL` in `supabase-production`. Run **Deploy account privacy migration** from main after the wardrobe setup is present. The workflow installs functions only. It never invokes an account deletion.

The separate **Deploy outfit services** workflow deploys the existing recognition and web mannequin functions. It reads `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_REF` from the production environment. Configure the provider-side secrets and models according to the photo import and web mannequin guides, run a consented test and then enable the appropriate frontend flags. Deploying a function does not consume model quota by itself.
