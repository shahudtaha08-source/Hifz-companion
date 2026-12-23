import assert from "node:assert/strict";
import test from "node:test";
import { resolvePauseEventStatus } from "./mediaPauseState";

test("ignores a stale pause event when the audio element is already playing", () => {
  assert.equal(resolvePauseEventStatus("playing", false, false), "playing");
});

test("turns an explicit user pause into paused state", () => {
  assert.equal(resolvePauseEventStatus("playing", true, true), "paused");
});

test("reflects an operating-system interruption while playback is active", () => {
  assert.equal(resolvePauseEventStatus("playing", true, false), "paused");
});

test("does not turn an internal source transition into a pause", () => {
  assert.equal(resolvePauseEventStatus("loading", true, false), "loading");
});

test("preserves an existing playback error", () => {
  assert.equal(resolvePauseEventStatus("error", true, true), "error");
});
