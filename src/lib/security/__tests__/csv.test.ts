import { test } from "node:test";
import assert from "node:assert/strict";
import { neutralizeCsvCell, neutralizeCsvRows } from "../csv.ts";

test("text that a spreadsheet would run as a formula is turned into plain text", () => {
  assert.equal(
    neutralizeCsvCell('=HYPERLINK("https://evil.example")'),
    `'=HYPERLINK("https://evil.example")`,
  );
  assert.equal(neutralizeCsvCell("+cmd|' /C calc'!A0"), "'+cmd|' /C calc'!A0");
  assert.equal(neutralizeCsvCell("@SUM(A1:A9)"), "'@SUM(A1:A9)");
  assert.equal(neutralizeCsvCell("-2+3"), "'-2+3");
  assert.equal(neutralizeCsvCell("\t=1+1"), "'\t=1+1");
});

test("ordinary text, numbers and empty values are unchanged", () => {
  assert.equal(neutralizeCsvCell("Rakoun Klub"), "Rakoun Klub");
  assert.equal(neutralizeCsvCell("-12,50"), "-12,50");
  assert.equal(neutralizeCsvCell(-1250), -1250);
  assert.equal(neutralizeCsvCell(null), null);
  assert.deepEqual(neutralizeCsvRows([{ name: "=1+1", amount: 10 }]), [
    { name: "'=1+1", amount: 10 },
  ]);
});
