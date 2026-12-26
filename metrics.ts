import type { World } from "./engine";
export function measure(w: World) {
  const p = w.agents.filter((a) => a.health > 0),
    n = p.length || 1;
  const mean = p.reduce((s, a) => s + a.genes.metabolism, 0) / n;
  return {
    paso: w.time,
    vivos: p.length,
    nacidos: w.agents.length - w.config.count,
    muertes: w.agents.length - p.length,
    generacion: p.reduce((s, a) => Math.max(s, a.generation), 0),
    metabolismo: mean,
    diversidad: Math.sqrt(
      p.reduce((s, a) => s + (a.genes.metabolism - mean) ** 2, 0) / n,
    ),
    recompensa:
      p.reduce((s, a) => s + a.brain.total / Math.max(1, a.brain.trials), 0) /
      n,
    riqueza: p.reduce((s, a) => s + a.wealth, 0),
    comercio: w.towns.reduce((s, t) => s + t.trade, 0) / 2,
    tecnologia: w.towns.reduce((s, t) => Math.max(s, t.level), 0),
  };
}
export type Sample = Record<
  | "paso"
  | "vivos"
  | "nacidos"
  | "muertes"
  | "generacion"
  | "metabolismo"
  | "diversidad"
  | "recompensa"
  | "riqueza"
  | "comercio"
  | "tecnologia",
  number
>;
