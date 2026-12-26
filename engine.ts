import { measure, type Sample } from "./metrics";
import { economy } from "./economy";
import { society, type Town } from "./society";
import { life, event } from "./evolution";
import { terrain, random } from "./world";
import { act, person } from "./mind";
export const defaults = {
  seed: "Aurelia",
  count: 96,
  heat: 0,
  growth: 1,
  mutation: 0.04,
  pace: 1,
  fertility: 1,
  resources: 1,
  limit: 300,
  learning: true,
};
export function create(config = defaults) {
  const land = terrain(config.seed),
    r = random(config.seed),
    sites = land.flatMap((c, i) => (c.f > 0.3 ? [i] : []));
  for (const b of land) {
    b.f *= config.fertility;
    b.food *= config.resources * config.fertility;
  }
  return {
    samples: [] as Sample[],
    towns: [] as Town[],
    events: [] as string[],
    config,
    land,
    time: 0,
    agents: Array.from({ length: config.count }, (_, i) =>
      person(i, sites[Math.floor(r() * sites.length)], r),
    ),
    history: [config.count],
  };
}
export type World = ReturnType<typeof create>;
export function climate(w: World) {
  const hour = (w.time + 8) % 24,
    day = Math.floor((w.time + 8) / 24),
    s = Math.floor(day / 10) % 4,
    u = random(w.config.seed + ":" + Math.floor(day / 2))();
  return {
    hour,
    day: day + 1,
    night: hour < 6 || hour >= 20,
    season: ["Primavera", "Verano", "Otoño", "Invierno"][s],
    weather: u < 0.16 ? "Sequía" : u > 0.75 ? "Lluvia" : "Despejado",
    delta:
      w.config.heat +
      [0, 9, -1, -11][s] +
      (u < 0.16 ? 8 : u > 0.75 ? -4 : 0) +
      5 * Math.sin(((hour - 9) * Math.PI) / 12),
  };
}
export function step(w: World) {
  w.time++;
  const c = climate(w);
  for (const b of w.land)
    if (b.f)
      b.food = Math.min(
        10 * b.f * w.config.resources,
        b.food +
          b.f *
            w.config.growth *
            (c.weather === "Sequía"
              ? 0
              : c.weather === "Lluvia"
                ? 0.15
                : 0.075) *
            (b.temp + c.delta < 5 ? 0.1 : 1),
      );
  const pop = w.agents.filter((a) => a.health > 0);
  for (const a of pop)
    if (a.health > 0)
      act(
        a,
        w.land,
        w.time,
        w.land[a.p].temp + c.delta,
        c.night,
        w.config.learning,
      );
  life(w, pop);
  if (w.time % 6 === 0)
    society(
      w,
      w.agents.filter((a) => a.health > 0),
    );
  if (w.time % 6 === 0) economy(w);
  if (w.time % 24 === 0) {
    w.samples.push(measure(w));
    if (w.samples.length > 1000) w.samples.shift();
    w.history.push(w.agents.filter((a) => a.health > 0).length);
    if (w.history.length > 500) w.history.shift();
  }
}
