import { test } from "node:test";
import assert from "node:assert/strict";
import catalog from "../supabase/functions/oreo-open/catalog.json" with { type: "json" };
import { draw, rank } from "../supabase/functions/oreo-open/draw.ts";
test("Every pack stays in set and has the right size", () => {
  for (const p of catalog)
    for (const n of [1, 10]) {
      const ids = draw(p, n);
      assert.equal(ids.length, n * (p.pocket ? 5 : 10));
      assert.ok(ids.every((id) => p.cards.some((c) => c[0] === id)));
    }
});
test("rare slot, invalid batch", () => {
  const p = catalog.find((x) => x.id === "A1");
  assert.equal(
    rank(p.cards.find((c) => c[0] === draw(p, 1, () => 0).at(-1))),
    4,
  );
  assert.throws(() => draw(p, 2));
});
