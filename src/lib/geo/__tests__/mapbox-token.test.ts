import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveMapboxToken } from "../mapbox-token.ts";

test("prefers the URL-restricted token when it is set", () => {
  assert.equal(
    resolveMapboxToken({
      MAPBOX_PUBLIC_TOKEN_RESTRICTED: "pk.restricted",
      MAPBOX_PUBLIC_TOKEN: "pk.default",
    }),
    "pk.restricted",
  );
});

test("falls back to the connector token when the restricted one is missing or blank", () => {
  assert.equal(resolveMapboxToken({ MAPBOX_PUBLIC_TOKEN: "pk.default" }), "pk.default");
  assert.equal(
    resolveMapboxToken({ MAPBOX_PUBLIC_TOKEN_RESTRICTED: "  ", MAPBOX_PUBLIC_TOKEN: "pk.default" }),
    "pk.default",
  );
  assert.equal(
    resolveMapboxToken({ MAPBOX_PUBLIC_TOKEN_RESTRICTED: "", MAPBOX_PUBLIC_TOKEN: "pk.default" }),
    "pk.default",
  );
});

test("returns an empty string when no token is configured", () => {
  assert.equal(resolveMapboxToken({}), "");
});
