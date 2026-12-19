import { test } from "node:test";
import assert from "node:assert/strict";
import { isAllowedReturnUrl, safeInternalPath, safeReturnUrl } from "../safe-return-url.ts";

test("keeps return URLs on the production site and this project's previews", () => {
  assert.equal(isAllowedReturnUrl("https://move-spot.com/advertiser?pack=success"), true);
  assert.equal(isAllowedReturnUrl("https://move-spot.lovable.app/partner"), true);
  assert.equal(
    isAllowedReturnUrl(
      "https://id-preview--6602bfc2-6e2e-40ba-b6c6-422637ac09e4.lovable.app/provider",
    ),
    true,
  );
  assert.equal(isAllowedReturnUrl("http://localhost:8080/owner"), true);
});

test("rejects other sites, other Lovable projects and lookalike hosts", () => {
  assert.equal(isAllowedReturnUrl("https://evil.example/advertiser"), false);
  assert.equal(isAllowedReturnUrl("https://move-spot.com.evil.example/"), false);
  assert.equal(
    isAllowedReturnUrl("https://id-preview--11111111-2222-3333-4444-555555555555.lovable.app/"),
    false,
  );
  assert.equal(
    isAllowedReturnUrl("https://evil.example/6602bfc2-6e2e-40ba-b6c6-422637ac09e4.lovable.app"),
    false,
  );
  assert.equal(isAllowedReturnUrl("http://move-spot.com/"), false);
  assert.equal(isAllowedReturnUrl("https://user@move-spot.com/"), false);
  assert.equal(isAllowedReturnUrl("javascript:alert(1)"), false);
});

test("an off-site return URL falls back to the given page on the production site", () => {
  assert.equal(
    safeReturnUrl("https://evil.example/x", "/advertiser/portefeuille"),
    "https://move-spot.com/advertiser/portefeuille",
  );
  assert.equal(
    safeReturnUrl("https://move-spot.com/partner", "/partner"),
    "https://move-spot.com/partner",
  );
});

test("in-app redirects accept same-site paths only", () => {
  assert.equal(
    safeInternalPath("/advertiser/briefs/nouveau?x=1"),
    "/advertiser/briefs/nouveau?x=1",
  );
  assert.equal(safeInternalPath("https://evil.example"), undefined);
  assert.equal(safeInternalPath("//evil.example"), undefined);
  assert.equal(safeInternalPath("/\\evil.example"), undefined);
  assert.equal(safeInternalPath("javascript:alert(1)"), undefined);
  assert.equal(safeInternalPath(42), undefined);
});
