import { person, type Person, distance } from "./mind";
import type { World } from "./engine";
import { random, W } from "./world";
export function event(w: World, message: string) {
  w.events.unshift(w.time + " · " + message);
  if (w.events.length > 300) w.events.pop();
}
export function neighbors(pop: Person[]) {
  const bins = new Map<number, Person[]>();
  const key = (p: number) =>
    Math.floor((p % W) / 10) + 100 * Math.floor(p / W / 10);
  for (const a of pop) {
    const i = key(a.p);
    if (!bins.has(i)) bins.set(i, []);
    bins.get(i)!.push(a);
  }
  return (a: Person) =>
    [-101, -100, -99, -1, 0, 1, 99, 100, 101]
      .flatMap((d) => bins.get(key(a.p) + d) ?? [])
      .filter((b) => b !== a && distance(a.p, b.p) <= a.genes.vision)
      .sort((b, c) => distance(a.p, b.p) - distance(a.p, c.p));
}
export function child(w: World, a: Person, b: Person) {
  const id = w.agents.length,
    r = random(w.config.seed + "@" + id + ":" + w.time),
    c = person(id, a.p, r);
  function inherit(x: number, y: number, low: number, high: number) {
    let n = r() < 0.5 ? x : y;
    if (r() < w.config.mutation) {
      n += (r() - 0.5) * (high - low) * 0.25;
      c.mutations++;
    }
    return Math.max(low, Math.min(high, n));
  }
  for (const k of Object.keys(c.genes) as (keyof Person["genes"])[]) {
    const [lo, hi] =
      k === "vision" ? [3, 10] : k === "metabolism" ? [0.6, 1.5] : [0, 1];
    c.genes[k] = inherit(a.genes[k], b.genes[k], lo, hi);
  }
  c.genes.vision = Math.round(c.genes.vision);
  c.brain.weights = a.dna.map((row, i) =>
    row.map((x, j) => inherit(x, b.dna[i][j], -2, 2)),
  );
  c.dna = c.brain.weights.map((row) => row.slice());
  c.town = a.town >= 0 ? a.town : b.town;
  c.word = a.word;
  c.age = 0;
  c.parents = [a.id, b.id];
  c.generation = Math.max(a.generation, b.generation) + 1;
  for (const p of [a, b]) {
    p.children.push(id);
    p.cooldown = 145;
    p.energy -= 20;
    p.hunger += 12;
  }
  w.agents.push(c);
  event(w, "Nació " + c.name + " · generación " + c.generation);
  return c;
}
export function life(w: World, pop: Person[]) {
  for (const a of pop) {
    a.age += w.config.pace;
    a.cooldown -= w.config.pace;
    if (a.age >= 850 + 500 * a.genes.resistance) a.health = 0;
    if (a.health <= 0) {
      a.health = 0;
      a.death = w.time;
      a.memory = [];
      a.visited = [];
      a.route = [];
      a.dna = [];
      a.brain.weights = [];
      event(w, "Murió " + a.name);
    }
  }
  if (w.time % 6) return;
  const living = pop.filter((a) => a.health > 0),
    local = neighbors(living);
  let slots = w.config.limit - living.length;
  const ready = (a: Person) =>
    a.age >= 130 &&
    a.age < 840 &&
    a.cooldown <= 0 &&
    a.health > 75 &&
    a.hunger < 50 &&
    a.energy > 35 &&
    a.thirst < 55;
  for (const a of living) {
    if (!slots || !ready(a)) continue;
    const mate = local(a).find(
      (b) =>
        ready(b) &&
        !a.parents.includes(b.id) &&
        !b.parents.includes(a.id) &&
        !a.parents.some((i) => b.parents.includes(i)) &&
        distance(a.p, b.p) <
          Math.min(
            2 + a.genes.social * 4,
            Math.min(a.genes.vision, b.genes.vision) -
              ((w.time + 8) % 24 < 6 || (w.time + 8) % 24 >= 20 ? 2 : 0),
          ),
    );
    if (mate && slots > 0) {
      child(w, a, mate);
      slots--;
    }
  }
}
