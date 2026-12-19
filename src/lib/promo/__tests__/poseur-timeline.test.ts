import { test } from "node:test";
import { strict as assert } from "node:assert";
import {
  POSEUR_CAPTIONS,
  POSEUR_DURATION,
  POSEUR_PHOTOS,
  POSEUR_SEQUENCES,
  poseurCaptionAt,
  poseurSequenceAt,
} from "../poseur-timeline.ts";
import { PROVIDER_PLANS, PROVIDER_TRIAL_DAYS } from "../../providers/provider-plans.ts";

test("le film Poseurs dure 35 s en 4 séquences : 0–7, 7–16, 16–27, 27–35", () => {
  assert.equal(POSEUR_DURATION, 35);
  assert.deepEqual(
    POSEUR_SEQUENCES.map((s) => [s.start, s.end]),
    [
      [0, 7],
      [7, 16],
      [16, 27],
      [27, 35],
    ],
  );
  assert.equal(poseurSequenceAt(6.9), "accroche");
  assert.equal(poseurSequenceAt(7), "missions");
  assert.equal(poseurSequenceAt(26.9), "validation");
  assert.equal(poseurSequenceAt(35), "paiement");
});

test("les sous-titres couvrent tout le film sans trou ni chevauchement", () => {
  let cursor = 0;
  for (const c of POSEUR_CAPTIONS) {
    assert.equal(c.start, cursor);
    assert.ok(c.end > c.start);
    cursor = c.end;
  }
  assert.equal(cursor, POSEUR_DURATION);
});

test("la validation requiert quatre angles distincts : avant, arrière, conducteur, passager", () => {
  assert.equal(POSEUR_PHOTOS.length, 4);
  assert.deepEqual(
    POSEUR_PHOTOS.map((photo) => photo.view),
    ["front", "rear", "driver", "passenger"],
  );
});

test("le film ne mentionne jamais les vitres teintées", () => {
  for (const c of POSEUR_CAPTIONS) assert.doesNotMatch(c.text, /vitres? teintées?/i);
});

test("l'essai et les prix annoncés sont ceux des plans prestataires", () => {
  const offer = poseurCaptionAt(5);
  assert.ok(offer.includes(`${PROVIDER_TRIAL_DAYS} jours d'essai gratuit`));
  for (const plan of PROVIDER_PLANS) assert.ok(offer.includes(`${plan.amountEur} €`));
});
