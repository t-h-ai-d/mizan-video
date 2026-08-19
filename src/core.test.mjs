import test from "node:test";
import assert from "node:assert/strict";
import { addUniqueFirst, emptyState, normalizeText, safeState, searchVideos, toggleListItem } from "./core.mjs";

test("normalizes Arabic text without stripping harakat", () => {
  assert.equal(normalizeText("  الدَّرسُ   الأوّل  "), "الدَّرسُ الأوّل");
});

test("uses a truthful empty state for new viewers", () => {
  assert.deepEqual(emptyState().videos, []);
  assert.equal(safeState(null).channel, null);
});

test("searches only real video records", () => {
  const videos = [{ title: "دَرسٌ", description: "تجويد" }, { title: "تقنية", description: "ويب" }];
  assert.deepEqual(searchVideos(videos, "تجويد"), [videos[0]]);
});

test("toggles library items without duplicates", () => {
  assert.deepEqual(toggleListItem(["a"], "a"), []);
  assert.deepEqual(toggleListItem(["a"], "b"), ["a", "b"]);
  assert.deepEqual(addUniqueFirst(["a", "b"], "b"), ["b", "a"]);
});
