// CSS pixels. At Calderdale's latitude z6 ≈ 40 km, z11 ≈ 2 km, z15 ≈ 130 m.
export function radius(zoom: number) {
  return Math.min(96, Math.max(56, 56 + (zoom - 6) * 7))
}

export type Spot = { x: number, y: number, rate: number }

// All stations compete for the same pixel. Compare alpha before assigning
// colour, so neither drawing order nor duplicate gauges can increase it.
export function paint(pixels: Uint8ClampedArray, width: number, height: number,
                      r: number, spots: Spot[]) {
  pixels.fill(0)
  for (const {x, y, rate} of spots) {
    if (!(rate > 0)) continue
    const peak = Math.sqrt(Math.min(1, rate / 40))
    const right = Math.min(width, x + r)
    const bottom = Math.min(height, y + r)
    for (let j = Math.max(0, Math.floor(y - r)); j < bottom; j++) {
      for (let i = Math.max(0, Math.floor(x - r)); i < right; i++) {
        const distance = ((i - x) ** 2 + (j - y) ** 2) / (r * r)
        if (distance >= 1) continue
        const strength = peak * (1 - distance) ** 2
        const alpha = Math.round(128 * strength)
        const k = 4 * (j * width + i)
        if (alpha <= pixels[k + 3]) continue
        pixels[k] = 0
        pixels[k + 1] = 180 - alpha
        pixels[k + 2] = 255
        pixels[k + 3] = alpha
      }
    }
  }
}
