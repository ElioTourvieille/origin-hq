import { test } from "node:test";
import assert from "node:assert/strict";
import { ago } from "../../src/ui/ago";

const now = Date.parse("2026-01-10T12:00:00Z");
const before = (seconds: number) => new Date(now - seconds * 1000).toISOString();

test("ago() formate la durée relative en français compact", () => {
  assert.equal(ago(before(5), now), "5s");
  assert.equal(ago(before(125), now), "2min");
  assert.equal(ago(before(3 * 3600), now), "3h");
  assert.equal(ago(before(2 * 86400), now), "2j");
});
