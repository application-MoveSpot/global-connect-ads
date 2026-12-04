import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidFullName } from "../full-name.ts";

test("a first name and a last name are accepted", () => {
  assert.equal(isValidFullName("Garry Palerme"), true);
  assert.equal(isValidFullName("  Jean-Noël  D'Almeida "), true);
  assert.equal(isValidFullName("Élodie Übel Martin"), true);
});

test("a single word, a one-letter part or other characters are refused", () => {
  assert.equal(isValidFullName("Garry"), false);
  assert.equal(isValidFullName("Garry P"), false);
  assert.equal(isValidFullName("Garry Palerme2"), false);
  assert.equal(isValidFullName(""), false);
});

test("a long invalid entry is answered immediately instead of freezing the form", () => {
  const hostile = "a ".repeat(74) + "!";
  const started = performance.now();
  assert.equal(isValidFullName(hostile), false);
  assert.equal(isValidFullName("ab ".repeat(2000)), false);
  assert.ok(performance.now() - started < 50);
});
