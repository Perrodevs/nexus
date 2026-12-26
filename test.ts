import assert from "node:assert/strict";
import { create, step, defaults } from "./engine";
import { distance } from "./mind";
const w = create(),
  copy = create(),
  hot = create({ ...defaults, heat: 25 });
assert.equal(new Set(w.land.map((c) => c.biome)).size, 7);
const start = performance.now();
for (let i = 0; i < 120; i++) {
  const prev = w.agents.map((a) => a.p);
  for (const world of [w, copy, hot]) step(world);
  for (const a of w.agents) {
    if (prev[a.id] === undefined) continue;
    assert(!w.land[a.p].water && distance(prev[a.id], a.p) < 1.5);
    assert.equal(a.scores[a.action], Math.max(...Object.values(a.scores)));
  }
}
assert.deepEqual(w, copy);
assert.notDeepEqual(w.agents, hot.agents);
assert(w.land.every((b) => b.food >= 0 && b.food <= 10 * b.f));
assert(w.agents.some((a) => a.log.some((s) => s.includes("Consumió"))));
console.log(
  "ms/tick (incluye validación)",
  (performance.now() - start) / 360,
  w.history,
  hot.history,
);
assert(
  w.agents.some(
    (a) =>
      a.brain.trials === 120 &&
      a.brain.weights.flat().some((v, i) => v !== a.brain.used.flat()[i]),
  ),
);
import { child } from "./evolution";
const f = create({ ...defaults, mutation: 0 });
const [mom, dad] = f.agents;
const kid = child(f, mom, dad);
assert.deepEqual(kid.parents, [0, 1]);
assert(
  kid.dna
    .flat()
    .every((n, i) => n === mom.dna.flat()[i] || n === dad.dna.flat()[i]),
);
f.config.mutation = 1;
assert(child(f, mom, dad).mutations > 0);
mom.age = 2000;
step(f);
assert.equal(mom.health, 0);
assert(w.agents.some((a) => a.generation > 0));
assert(w.towns.some((t) => t.members.length >= 2 && t.leader >= 0 && t.custom));
assert(w.towns.some((t) => t.grain > 0));
assert(w.towns.some((t) => t.level > 0));
assert(w.agents.every((a) => a.pack >= 0 && a.wealth >= 0));
assert(w.towns.every((t) => t.ore >= 0 && t.grain >= 0 && t.funds >= 0));
const restored = structuredClone(w);
for (let i = 0; i < 12; i++) {
  step(restored);
  step(w);
}
assert.deepEqual(restored, w);
const starved = create({
  ...defaults,
  count: 8,
  resources: 0,
  growth: 0,
  learning: false,
});
for (let i = 0; i < 110; i++) step(starved);
assert(starved.agents.every((a) => a.health === 0));
assert(starved.towns.every((t) => t.level === 0));
assert(w.samples.length === 5);
assert(w.towns.some((t) => t.trade > 0));
const control = create({ ...defaults, learning: false });
const original = structuredClone(control.agents[0].brain.weights);
for (let i = 0; i < 12; i++) step(control);
assert.deepEqual(control.agents[0].brain.weights, original);
