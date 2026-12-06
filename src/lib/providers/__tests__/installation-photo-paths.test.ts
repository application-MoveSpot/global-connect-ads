import { test } from "node:test";
import assert from "node:assert/strict";
import {
  POSE_PHOTO_URL_TTL_SECONDS,
  impossiblePhotoFolder,
  installationPhotoFolder,
  isPathInFolder,
} from "../installation-photo-paths.ts";

const JOB = "11111111-1111-4111-8111-111111111111";
const OTHER_JOB = "22222222-2222-4222-8222-222222222222";
const USER = "33333333-3333-4333-8333-333333333333";
const OTHER_USER = "44444444-4444-4444-8444-444444444444";

test("les liens vers les photos de pose durent 2 heures au maximum", () => {
  assert.equal(POSE_PHOTO_URL_TTL_SECONDS, 7200);
});

test("une photo de pose impossible n'est acceptée que dans le dossier de sa mission", () => {
  const folder = impossiblePhotoFolder(JOB);
  assert.equal(isPathInFolder(`impossible/${JOB}/1_photo.jpg`, folder), true);
  assert.equal(isPathInFolder(`impossible/${OTHER_JOB}/1_photo.jpg`, folder), false);
  assert.equal(isPathInFolder(`impossible/${JOB}/../${OTHER_JOB}/x.jpg`, folder), false);
  assert.equal(isPathInFolder(`https://example.com/impossible/${JOB}/x.jpg`, folder), false);
  assert.equal(isPathInFolder(folder, folder), false);
});

test("une photo de pose n'est acceptée que dans le dossier du poseur pour cette mission", () => {
  const folder = installationPhotoFolder(USER, JOB);
  assert.equal(isPathInFolder(`${USER}/installations/${JOB}/front-1.jpg`, folder), true);
  assert.equal(isPathInFolder(`${OTHER_USER}/installations/${JOB}/front-1.jpg`, folder), false);
  assert.equal(isPathInFolder(`${USER}/installations/${OTHER_JOB}/front-1.jpg`, folder), false);
});
