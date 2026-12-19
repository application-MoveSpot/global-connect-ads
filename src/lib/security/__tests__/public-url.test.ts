import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePublicHttpsUrl } from "../public-url.ts";

test("an ordinary public HTTPS website is accepted", () => {
  assert.equal(
    parsePublicHttpsUrl("https://atelier-covering.fr/contact")?.hostname,
    "atelier-covering.fr",
  );
});

test("addresses that are not public websites are refused", () => {
  for (const url of [
    "http://atelier-covering.fr",
    "https://127.0.0.1/",
    "https://169.254.169.254/latest/meta-data",
    "https://[::1]/",
    "https://localhost/",
    "https://intranet/",
    "https://db.internal/",
    "https://printer.local/",
    "https://user:pass@atelier-covering.fr/",
    "https://atelier-covering.fr:8443/",
    "https://0x7f000001/",
    "ftp://atelier-covering.fr",
    "pas une url",
  ]) {
    assert.equal(parsePublicHttpsUrl(url), null, url);
  }
});
