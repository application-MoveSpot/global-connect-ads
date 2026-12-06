import { test } from "node:test";
import assert from "node:assert/strict";
import { imageExtension, sniffImageMime } from "../image-sniff.ts";

test("an image is recognised from its first bytes", () => {
  assert.equal(sniffImageMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0])), "image/jpeg");
  assert.equal(
    sniffImageMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])),
    "image/png",
  );
  assert.equal(
    sniffImageMime(new TextEncoder().encode("RIFF\u0001\u0001\u0001\u0001WEBPVP8 ")),
    "image/webp",
  );
});

test("a file that only claims to be an image is refused", () => {
  assert.equal(sniffImageMime(new TextEncoder().encode("<html><script>alert(1)</script>")), null);
  assert.equal(sniffImageMime(new TextEncoder().encode("%PDF-1.7")), null);
  assert.equal(sniffImageMime(new Uint8Array([])), null);
});

test("the stored extension follows the detected type", () => {
  assert.equal(imageExtension("image/png"), "png");
  assert.equal(imageExtension("image/webp"), "webp");
  assert.equal(imageExtension("image/jpeg"), "jpg");
});
