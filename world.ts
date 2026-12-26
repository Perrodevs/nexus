export const W = 192,
  H = 126;
export function random(seed: string) {
  let s = 1779033703;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function terrain(seed: string) {
  const r = random(seed),
    grid = Float32Array.from({ length: 65536 }, () => r() - 0.5);
  function noise(x: number, y: number, k: number) {
    x = x / k + 12;
    y = y / k + 8;
    const i = Math.floor(x) + 256 * Math.floor(y),
      smooth = (v: number) => v * v * (3 - 2 * v);
    const u = smooth(x % 1),
      v = smooth(y % 1);
    return (
      (grid[i] * (1 - u) + grid[i + 1] * u) * (1 - v) +
      (grid[i + 256] * (1 - u) + grid[i + 257] * u) * v
    );
  }
  return Array.from({ length: W * H }, (_, i) => {
    const x = i % W,
      y = (i / W) | 0;
    const d = Math.min(
      ...[
        [55, 57, 52, 44],
        [135, 70, 45, 44],
        [99, 33, 32, 22],
        [86, 99, 26, 17],
      ].map(([a, b, c, e]) => Math.hypot((x - a) / c, (y - b) / e)),
    );
    const h =
      0.76 -
      d +
      noise(x, y, 30) * 0.88 +
      noise(x, y, 12) * 0.53 +
      noise(x, y, 5) * 0.27 +
      r() * 0.09;
    const river =
      (Math.abs(x - 52 - 9 * Math.sin(y / 11) - noise(y, 3, 6) * 6) < 1.1 &&
        y > 52) ||
      (Math.abs(x - 134 - 7 * Math.sin(y / 8) - noise(y, 4, 9) * 8) < 1 &&
        y < 70);
    const water = h < 0 || river;
    const temp = 32 - (21 * Math.abs(y - 63)) / 63 - 20 * Math.max(h, 0);
    const f = water
      ? 0
      : Math.max(
          0.04,
          Math.min(
            1,
            0.58 + noise(x + 70, y, 18) + noise(y, x, 6) * 0.25 - h * 0.26,
          ),
        );
    const biome = water
      ? h < 0
        ? "Océano"
        : "Río"
      : h < 0.065
        ? "Playa"
        : h > 0.68
          ? "Montaña"
          : f < 0.26
            ? "Desierto"
            : f > 0.62
              ? "Bosque"
              : "Pradera";
    return {
      ore: water ? 0 : Math.max(0, h) * 8,
      h,
      water,
      temp,
      f,
      biome,
      food: f * 10 * r(),
      detail: r(),
    };
  });
}
export type Land = ReturnType<typeof terrain>;
