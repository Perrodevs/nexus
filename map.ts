import { W, H, type Land } from "./world";
export function paint(land: Land, layer: string) {
  const el = document.createElement("canvas");
  el.width = W * 6;
  el.height = H * 6;
  const c = el.getContext("2d")!;
  land.forEach(({ water, h, detail: d, biome: b, f, temp }, i) => {
    const x = (i % W) * 6,
      y = Math.floor(i / W) * 6;
    const color = water
      ? b === "Río"
        ? "#499eae"
        : h < -0.45
          ? "#0a2337"
          : h < -0.28
            ? "#0d2c43"
            : h < -0.15
              ? "#113b51"
              : h < -0.07
                ? "#155268"
                : "#267484"
      : layer === "Fertilidad"
        ? "hsl(" + (38 + f * 115) + " 52% 45%)"
        : layer === "Temperatura"
          ? "hsl(" + (218 - temp * 6.6) + " 68% 57%)"
          : b === "Playa"
            ? "#d7c88e"
            : b === "Montaña"
              ? h > 0.86
                ? "#dce7df"
                : "#8a9991"
              : b === "Desierto"
                ? "#c8a568"
                : b === "Bosque"
                  ? "#27664e"
                  : f > 0.47
                    ? "#589559"
                    : "#91aa61";
    c.fillStyle = color;
    c.fillRect(x, y, 6, 6);
    c.fillStyle = d > 0.5 ? "white" : "#071923";
    c.globalAlpha = Math.abs(d - 0.5) * (water ? 0.065 : 0.32);
    c.fillRect(x, y, 6, 6);
    c.globalAlpha = 1;
    if (!water && layer === "Relieve") {
      c.fillStyle = "#142e3044";
      c.fillRect(x + 1, y + 4, 3, 1);
      if (b === "Bosque" && d > 0.22) {
        c.fillStyle = "#103e37";
        c.fillRect(x + 1, y + 2, 4, 3);
        c.fillRect(x + 2, y, 2, 3);
        c.fillStyle = "#45865a";
        c.fillRect(x + 2, y, 1, 3);
      }
      if (b === "Montaña") {
        c.fillStyle = "#36455666";
        c.beginPath();
        c.moveTo(x + 3, y);
        c.lineTo(x + 6, y + 6);
        c.lineTo(x + 3, y + 5);
        c.fill();
      }
    }
  });
  return el;
}
