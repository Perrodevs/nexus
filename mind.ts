import { think, reinforce, plan } from "./cognition";
import { W, type Land } from "./world";
export function person(id: number, p: number, r: () => number) {
  const a = {
    id,
    p,
    name:
      ["Kael", "Nara", "Ivo", "Lía", "Aren", "Noa", "Ena", "Tao"][id % 8] +
      " · " +
      String(id + 1).padStart(3, "0"),
    health: 100,
    hunger: r() * 55,
    thirst: r() * 60,
    energy: 50 + r() * 49,
    threat: -1,
    alert: 0,
    town: -1,
    links: {} as Record<number, number>,
    word: ["ka", "mu", "ti", "na"][id % 4],
    socialAction: "",
    reputation: 0,
    knowledge: 0,
    pack: 0,
    wealth: 2,
    job: "Recolector",
    skill: 0,
    age: 135 + r() * 200,
    cooldown: 0,
    parents: [] as number[],
    children: [] as number[],
    generation: 0,
    mutations: 0,
    death: 0,
    dna: [] as number[][],
    route: [] as number[],
    brain: {
      weights: Array.from({ length: 7 }, (_, i) =>
        Array.from({ length: i < 3 ? 5 : 3 }, () => r() - 0.5),
      ),
      used: [] as number[][],
      inputs: [] as number[],
      hidden: [] as number[],
      outputs: [] as number[],
      reward: 0,
      total: 0,
      trials: 0,
    },
    genes: {
      social: r(),
      resistance: r(),
      aggression: r(),
      learning: r(),
      vision: 4 + Math.floor(r() * 5),
      curiosity: r(),
      metabolism: 0.8 + r() * 0.4,
    },
    memory: [] as number[],
    visited: [] as number[],
    scores: {} as Record<string, number>,
    action: "Observar",
    result: "",
    log: [] as string[],
    target: -1,
  };
  a.dna = a.brain.weights.map((row) => row.slice());
  return a;
}
export type Person = ReturnType<typeof person>;
export const distance = (a: number, b: number) =>
  Math.sqrt(
    ((a % W) - (b % W)) ** 2 + (Math.floor(a / W) - Math.floor(b / W)) ** 2,
  );
export function act(
  a: Person,
  l: Land,
  t: number,
  temp: number,
  night: boolean,
  learning = true,
) {
  const p = a.p,
    g = a.genes,
    v = g.vision - (night ? 2 : 0),
    near: number[] = [],
    seen: number[] = [];
  for (let y = -v; y <= v; y++)
    for (let x = -v; x <= v; x++) {
      const i = p + x + y * W;
      if (!l[i] || distance(p, i) > v) continue;
      if (l[i].water || l[i].food >= 2) seen.push(i);
      if (i !== p && !l[i].water && distance(p, i) < 1.5) near.push(i);
    }
  a.memory = [...seen, ...a.memory.filter((i) => distance(p, i) > v)].slice(
    0,
    300,
  );
  let drink: number | undefined,
    eat: number | undefined,
    waterDist = Infinity,
    foodDist = Infinity;
  for (const i of a.memory) {
    const d = distance(p, i);
    if (l[i].water) {
      if (d < waterDist) {
        drink = i;
        waterDist = d;
      }
    } else if (d < foodDist) {
      eat = i;
      foodDist = d;
    }
  }
  a.hunger += 1.4 * g.metabolism;
  a.thirst += 1.9 + Math.max(0, temp - 24) * 0.13;
  a.scores = {
    Beber: a.thirst + (drink === undefined ? -110 : 0),
    Comer: a.hunger + (eat === undefined ? -110 : 0),
    Descansar: 100 - a.energy + (night ? 9 : 0),
    Explorar: 31 + g.curiosity * 17,
  };
  if (a.alert > 0) {
    a.scores.Huir = 70 - 20 * g.aggression;
    a.alert--;
  }
  think(
    a,
    [
      a.thirst / 100,
      a.hunger / 100,
      a.energy / 100,
      1 / (1 + waterDist),
      1 / (1 + foodDist),
    ],
    learning,
  );
  a.route = [];
  a.action = Object.keys(a.scores).sort((i, j) => a.scores[j] - a.scores[i])[0];
  a.target =
    (a.action === "Beber" ? drink : a.action === "Comer" ? eat : undefined) ??
    -1;
  a.visited = [p, ...a.visited.slice(0, 19)];
  if (a.action === "Descansar") {
    a.energy = Math.min(100, a.energy + 21);
    a.result = "Recuperó energía";
  } else if (a.target !== -1 && distance(p, a.target) < 1.5) {
    if (a.action === "Beber") {
      a.thirst = 0;
      a.result = "Bebió agua";
    } else {
      const c = l[a.target],
        n = Math.min(c.food, 3);
      c.food -= n;
      if (c.food >= 1 && a.pack < 6) {
        c.food--;
        a.pack++;
      }
      a.hunger = Math.max(0, a.hunger - n * 20);
      a.result = "Consumió " + n.toFixed(1) + " de alimento";
    }
  } else {
    const cost = (i: number) =>
      (a.action === "Huir"
        ? -distance(i, a.threat) * 4
        : a.target < 0
          ? -distance(i, a.visited.at(-1)!)
          : distance(i, a.target)) +
      (a.visited.includes(i) ? 3 : 0) +
      l[i].h * 0.2 +
      Math.abs(l[i].temp - l[p].temp) * 0.01;
    if (a.target >= 0) a.route = plan(a, l, v);
    a.p = a.route[0] ?? near.sort((i, j) => cost(i) - cost(j))[0] ?? p;
    a.energy = Math.max(0, a.energy - 2 - l[a.p].h);
    a.result =
      a.p === p
        ? "Sin paso"
        : "Avanzó a " + (a.p % W) + ", " + Math.floor(a.p / W);
  }
  a.health = Math.min(
    100,
    a.health + (Math.max(a.hunger, a.thirst) >= 100 || a.energy === 0 ? -5 : 1),
  );
  reinforce(
    a,
    a.health < 1 || Math.max(a.hunger, a.thirst) > 100
      ? -1
      : a.action === "Descansar"
        ? 0.35
        : a.p === p
          ? a.target >= 0 && distance(p, a.target) < 1.5
            ? 1
            : -0.5
          : a.target >= 0
            ? distance(a.p, a.target) < distance(p, a.target)
              ? 0.4
              : -0.4
            : a.visited.includes(a.p)
              ? -0.3
              : 0.15,
    learning,
  );
  a.log = [t + " · " + a.action + " — " + a.result, ...a.log.slice(0, 7)];
}
