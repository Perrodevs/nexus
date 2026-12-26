import { W, type Land } from "./world";
import type { Person } from "./mind";
export const goals = ["Beber", "Comer", "Descansar", "Explorar"];
export function think(a: Person, inputs: number[], enabled: boolean) {
  const b = a.brain;
  b.inputs = inputs;
  b.hidden = b.weights
    .slice(0, 3)
    .map((row) => Math.tanh(row.reduce((s, x, i) => s + x * inputs[i], 0)));
  b.outputs = b.weights
    .slice(3)
    .map((row) => Math.tanh(row.reduce((s, x, i) => s + x * b.hidden[i], 0)));
  b.used = b.weights.map((r) => r.slice());
  goals.forEach((g, i) => (a.scores[g] += enabled ? 6 * b.outputs[i] : 0));
}
export function reinforce(a: Person, reward: number, learning: boolean) {
  const b = a.brain,
    k = goals.indexOf(a.action);
  b.reward = reward;
  b.total += reward;
  b.trials++;
  if (!learning || k < 0) return;
  const y = b.outputs[k],
    delta = (reward - y) * (1 - y * y) * a.genes.learning * 0.06;
  const bound = (n: number) => Math.max(-2, Math.min(2, n));
  b.hidden.forEach((h, j) => {
    const d = delta * b.weights[k + 3][j] * (1 - h * h);
    b.weights[j] = b.weights[j].map((x, i) => bound(x + d * b.inputs[i]));
    b.weights[k + 3][j] = bound(b.weights[k + 3][j] + delta * h);
  });
}
// Forward search over perceived walkable cells until the goal action is applicable.
export function plan(a: Person, l: Land, v: number) {
  const queue = [a.p],
    parent = new Map([[a.p, -1]]);
  const dist = (i: number, j: number) =>
    Math.max(
      Math.abs((i % W) - (j % W)),
      Math.abs(Math.floor(i / W) - Math.floor(j / W)),
    );
  for (let k = 0; k < queue.length; k++) {
    let i = queue[k];
    if (dist(i, a.target) <= 1) {
      const route: number[] = [];
      while (i !== a.p) {
        route.unshift(i);
        i = parent.get(i)!;
      }
      return route;
    }
    for (const d of [-1, 1, W, -W, W + 1, W - 1, 1 - W, -1 - W]) {
      const j = i + d;
      if (
        !parent.has(j) &&
        l[j] &&
        !l[j].water &&
        dist(i, j) === 1 &&
        Math.hypot(
          (j % W) - (a.p % W),
          Math.floor(j / W) - Math.floor(a.p / W),
        ) <= v
      ) {
        parent.set(j, i);
        queue.push(j);
      }
    }
  }
  return [];
}
