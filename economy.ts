import { event } from "./evolution";
import type { World } from "./engine";
import { distance } from "./mind";
export const tech = [
  "Herramientas",
  "Agricultura",
  "Construcción",
  "Domesticación",
  "Metalurgia",
  "Escritura",
  "Ingeniería",
  "Industrialización",
  "Electricidad",
  "Computación",
];
export function economy(w: World) {
  for (const t of w.towns) {
    const people = t.members.map((id) => w.agents[id]);
    if (!people.length) continue;
    const demand =
      people.filter((a) => a.hunger > 32).length + people.length * 0.25;
    t.price = Math.min(8, Math.max(0.2, demand / (1 + t.grain)));
    for (const a of people) {
      const b = w.land[a.p];
      a.job =
        a.genes.curiosity > 0.65
          ? "Investigador"
          : a.genes.resistance > 0.55
            ? "Minero"
            : "Agricultor";
      if (a.energy > 25 && a.hunger < 60) {
        const yieldRate = Math.min(
          b.food,
          (0.45 + a.skill * 0.01) * (1 + 0.1 * a.knowledge),
        );
        if (a.job === "Minero" && b.ore > 0) {
          const n = Math.min(b.ore, 0.6);
          b.ore -= n;
          t.ore += n;
        } else if (a.pack < 5 && yieldRate > 0) {
          b.food -= yieldRate;
          a.pack += yieldRate;
        }
        a.skill = Math.min(100, a.skill + 0.2);
        a.energy -= 1;
      }
      if (a.pack >= 1 && a.hunger >= 42) {
        a.pack--;
        a.hunger -= 18;
        a.socialAction = "Usar reserva";
      }
      if (a.pack >= 1 && t.funds >= t.price) {
        a.pack--;
        a.wealth += t.price;
        t.funds -= t.price;
        t.grain++;
        a.socialAction = "Vender";
      }
      if (
        a.hunger > 35 &&
        t.grain >= 1 &&
        (a.wealth >= t.price || t.homes >= 3)
      ) {
        const paid = Math.min(a.wealth, t.price);
        t.grain--;
        t.funds += paid;
        a.wealth -= paid;
        a.hunger -= 18;
        a.socialAction = "Comprar";
      }
      if (
        a.job === "Investigador" &&
        a.energy > 40 &&
        t.level < tech.length &&
        a.knowledge >= t.level &&
        t.grain >= 0.25 &&
        t.ore >= 0.1
      ) {
        t.grain -= 0.25;
        t.ore -= 0.1;
        a.energy -= 4;
        a.socialAction = "Investigar";
        t.progress +=
          (0.5 + a.genes.learning) *
          (1 + Math.min(2, t.price)) *
          (1 + Math.min(5, people.length) / 10);
        if (t.progress >= 6 * (1 + t.level)) {
          event(w, t.name + " descubrió " + tech[t.level]);
          t.progress = 0;
          t.level++;
          a.knowledge = t.level;
          a.reputation += 2;
        }
      }
    }
    const crisis = t.grain < 1 && people.some((a) => a.hunger > 65);
    if (crisis && !t.crisis) event(w, "Escasez en " + t.name);
    t.crisis = crisis;
    for (const [key, score] of Object.entries(t.ties)) {
      const u = w.towns[+key];
      if (
        score <= 0 ||
        !u.members.length ||
        u.price <= t.price ||
        t.grain < 2 ||
        u.funds < t.price ||
        (distance(t.p, u.p) > 40 && score < 5)
      )
        continue;
      u.grain++;
      t.grain--;
      u.funds -= t.price;
      t.funds += t.price;
      t.trade++;
      u.trade++;
    }
  }
}
