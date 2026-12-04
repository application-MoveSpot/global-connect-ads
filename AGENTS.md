# Project architecture rules

- Incident administration must verify has_role through the authenticated client before privileged reads or updates; incident email alerts use a fixed admin recipient and event-derived idempotency, and email failures must never prevent report persistence.
- Admin insurance-lock queries cast only the lagging column names and payloads (`as never`) while generated types lack `auto_insurance_verified` / `rcpro_verified`; remove the casts once the columns exist and types are regenerated, never edit generated types by hand.
- Legacy financial query results use scoped PostgREST overrideTypes when generated types lag existing migrations; keep generated clients untouched and preserve the selected fields and charging rules during type-only repairs.
- Legacy function helpers use the imported SupabaseClient type and native promises before catch; normalize to-one relations with singleRelation and reject missing or ambiguous assigned profiles, because query builders and embedded cardinality are not ordinary promises or guaranteed objects.
- The standalone /promo-short studio omits site chrome but retains BetaGuard; an AudioContext clock drives a client-only R3F scene composited with aligned captions onto one 1080×1920 canvas. MediaRecorder combines its video track with a Web Audio destination, so export includes the same picture and audio as preview in the actual supported format; saved narration is reused without page-load regeneration. Studio vinyl uses DecalGeometry projected onto body triangles, avoiding floating panels and wheel/glass coverage.

- Standalone promo films live at `/promo-*` routes (root omits site chrome for that prefix, BetaGuard stays); `/promo-poseur` is a deterministic 1080×1920 DOM film driven by one clock and `src/lib/promo/poseur-timeline.ts`. It is internal: `beforeLoad` permits preview hosts or a signed-in admin (`isAdmin`), else `notFound()`; never link to it publicly. Its download prepares frames offline through mediabunny, then plays the prepared film onto `canvas.captureStream(30)` for native MediaRecorder export, because live DOM rasterisation cannot sustain 30 fps. Validation previews use four distinct schematic orientations, never zooms of one photograph, to distinguish front, rear, driver and passenger views.

- Public provider listings use the restricted public_provider_profiles view with approved status and Stripe active/trialing filtering; its explicit public-field allowlist permits anonymous reads without exposing private profile fields.

- AppBrandShell supplies a white official-logo band around all page states; CSS suppresses it only when the rendered page already has a branded header, preventing duplicate navigation without changing authentication.
- AI brief summary cache grants are read-only for authenticated advertisers with owner-scoped RLS, with writes reserved to service_role; cache schema lives in applied migrations rather than hand-written database types.
- Refund and chat AI schema is restored through applied additive Drizzle migrations; caches have privileged-only writes, translations inherit message visibility, and summary uniqueness is per conversation and user to prevent cross-user cache leakage.
- Never install legacy AI database triggers targeting another backend; automatic analysis requires a verified same-backend service so unavailable AI cannot block message or refund persistence.

- Logo background removal uses an isolated public fetch to the externally deployed remove-logo-bg endpoint without session tokens or cookies; never repoint the app auth/database client for this integration.

- Covering geometry uses validated clockwise quadrilaterals in a shared centered 16:9 object-cover frame and CSS matrix3d homography solved with ml-matrix; all artwork shares one projected plane so logos and colors follow the same perspective. Newly saved zones include the raw photo path to prevent reuse after photo reordering; preserve legacy index-only zones.

- Covering editor corners support pointer dragging and pixel keyboard nudging; normalize reverse winding before saving but reject crossed polygons, so users can refine door edges without weakening projection validation.

- Booking availability uses the dates-only `get_vehicle_booked_periods` RPC, executable by signed-in users only and limited to approved vehicles; visitors see an unblocked calendar and overlaps are refused at submission. Never broaden campaign row read policies for availability, because those rows contain private contact and financial data.

- AI image analysis must inline trusted Cloud Storage image bytes with their actual MIME type, rather than sending signed URLs to providers, because crawler restrictions can reject otherwise accessible photos.

- AI brief actions return typed error results for expired sessions or provider failures, because thrown HTTP responses can escape TanStack server functions and blank the page.

- `vehicles.owner_id` references `owner_profiles.id`, never `auth.users.id`: queries that scope vehicles to their owner must resolve the profile first with `getOwnerProfileId()` from `src/lib/fleet/owner-profile.ts`, because filtering on the authenticated id silently returns no rows. `vehicle_positions.owner_id` is the opposite — it stores the authenticated id, so position inserts keep `auth.uid()`.

- Provider plan prices and trial length live in `src/lib/providers/provider-plans.ts`; public installer pages (`/devenir-poseur`) import them and the `setup-fee.ts` constants instead of restating amounts, so marketing copy cannot drift from what is charged.

- Approval, certification, subscription and payout fields (`status`, `certification_status`, `stripe_*`, `admin_notes`, proposal acceptance) are guarded by `*_a_protect_fields` BEFORE triggers that let only service_role or an admin change them; app code writes them through `supabaseAdmin` after verifying the caller, never through the user client, because RLS alone cannot restrict columns.
- `bank_transfer_requests.kind` separates user top-up declarations (`topup`) from server-created payouts (`payout`); payout processing reads `kind = 'payout'` only, so a user-created row can never trigger a transfer.
- A server function that takes a campaign, vehicle, proposal, brief or storage path from the request must bind it to the caller (owner profile, advertiser id, claimant, own folder) before any `supabaseAdmin` read or write, because the admin client bypasses RLS.
- Payment return URLs pass through `safeReturnUrl` and in-app redirect params through `safeInternalPath` (`src/lib/security/safe-return-url.ts`); trial lengths, plan ids and billed quantities for a bound campaign are decided server-side, never read from the request.
- User text placed in map popups, printed HTML or e-mail HTML is escaped (`htmlEscape`, `esc` in edge functions), and CSV exports go through `src/lib/security/csv.ts`, to block script and spreadsheet-formula injection.
- Browser-supplied chat history reaches the model as one user message built by `foldHistoryIntoUserMessage`, never as assistant turns; server-side fetches of user URLs go through `parsePublicHttpsUrl` with manual redirects.
- Run targeted test files, never the whole `npm test`, in a sandbox that holds backend secrets: the integration suites write to the live database (e.g. `unknown-job-integration-test` rows in `admin_cron_logs`).

## Règle absolue — témoignages et avis utilisateurs

**INTERDIT** d'ajouter des témoignages, avis, citations ou retours d'expérience fictifs sur n'importe quelle page publique ou privée de l'application (pages marketing, landing pages, pages "pourquoi nous choisir", pages "exemples", etc.).

Les seuls contenus autorisés dans les sections témoignages sont :

- Un placeholder "à venir" (ex. : "Les premiers témoignages arrivent bientôt")
- Des témoignages réels fournis explicitement par l'équipe MoveSpot avec le nom complet, le rôle et l'accord de la personne

Ne jamais inventer de noms (ex. Sophie M., Karim B.), d'entreprises, de résultats chiffrés ou de citations présentées comme authentiques. Cela constitue une pratique commerciale trompeuse.

Si une section témoignages est vide, utiliser systématiquement le composant placeholder suivant (cf. `/annonceur/exemples`) :

```tsx
<div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
  <p className="text-4xl mb-4">💬</p>
  <p className="font-semibold text-lg mb-2">Les premiers témoignages arrivent bientôt</p>
  <p className="text-sm text-muted-foreground max-w-md mx-auto">
    Vous avez utilisé MoveSpot pour votre campagne ? Nous serions ravis de partager votre
    expérience.
  </p>
  <a
    href="mailto:contact@move-spot.com?subject=Témoignage MoveSpot"
    className="inline-flex items-center gap-2 mt-6 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-medium hover:bg-secondary transition-colors"
  >
    Partager mon expérience →
  </a>
</div>
```

- The browser Supabase client must read the Lovable Cloud backend from env (VITE_SUPABASE_*), never a hard-coded other project, because browser and server must share one auth/database or sign-ups and server functions break.

- A valid QR signature is not enough: every token-authenticated server function calls `assertQrTokenActive` (`src/lib/qr/qr-access.server.ts`) so a driver token dies when the vehicle's `driver_id` no longer matches, because tokens may have no expiry.
- Client INSERTs get the same field protection as UPDATEs: `campaign_requests_a_protect_insert` and `obstacle_reports_a_protect_fields` reset payment, status and admin-validation columns for non-service, non-admin callers, because an UPDATE-only guard lets a crafted INSERT set them.

- `has_role(uid,'admin')` / `is_admin()` are true only at `aal2` for the caller's own session (sign-in page uses `check_is_admin()`); admin policies are `TO authenticated`, because `anon` cannot execute `has_role`. Server admin checks use the `has_role` RPC; `admin_profiles` does not exist here.
- DB triggers own these fields for non-service callers: campaign price (`trg_aa_enforce_campaign_total_price`, vehicle rate × date span), owner payout/vigilance status (`owner_profiles_a_protect_fields`), quote ↔ AI brief link (`service_quotes_a_protect_links`).
- `anon` reads `vehicles` via a column grant of public listing columns only: extend the grant before a visitor page selects a new column, never `select("*")` there.
- Uploads are typed with `sniffImageMime` (`src/lib/security/image-sniff.ts`), and a stored path is signed only inside the folder of its vehicle, mission or user.
- Edge functions import only files inside `supabase/functions`, or the deploy bundle fails.
