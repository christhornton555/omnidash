// Node 24, no map, network, or live data required.
import { test } from "node:test"
import assert from "node:assert/strict"
import { paint, radius } from "./rise.ts"

const slow = { x: 12, y: 16, rate: 5 }
const fast = { x: 20, y: 16, rate: 40 }
function render(...spots) {
  const pixels = new Uint8ClampedArray(32 * 32 * 4)
  paint(pixels, 32, 32, 12, spots)
  return pixels
}
test("overlapping synthetic stations use the strongest contribution at every pixel", () => {
  const both = render(slow, fast)
  const a = render(slow), b = render(fast)
  for (let i = 3; i < both.length; i += 4)
    assert.equal(both[i], Math.max(a[i], b[i]))
  assert.deepEqual(both, render(fast, slow, fast))
})
test("fade, cap, clearing after a fall and zoom scaling", () => {
  const pixels = render(fast)
  const alpha = x => pixels[(16 * 32 + x) * 4 + 3]
  assert.equal(alpha(20), 128)
  assert.ok(alpha(14) > 0 && alpha(14) < 128)
  assert.equal(alpha(8), 0)
  assert.deepEqual(pixels, render({...fast, rate: 60}))
  paint(pixels, 32, 32, 12, [{...fast, rate: 0}])
  assert.deepEqual(pixels, render())
  for (let z = 1; z <= 20; z++)
    assert.ok(radius(z) / 2 ** z < radius(z - 1) / 2 ** (z - 1))
})
