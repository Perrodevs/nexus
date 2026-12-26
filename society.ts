import { type Person, distance } from "./mind";
import type { World } from "./engine";
import { event, neighbors } from "./evolution";
export function settlement(id: number, p: number) {
  return {
    id,
    p,
    name:
      ["Oria", "Tir", "Sila", "Nim", "Luma", "Aris"][id % 6] + " " + (id + 1),
    leader: -1,
    members: [] as number[],
    funds: 10,
    homes: 0,
    grain: 0,
    ore: 0,
    price: 1,
    trade: 0,
    level: 0,
    progress: 0,
    crisis: false,
    custom: "",
    ties: {} as Record<number, number>,
    culture: [] as string[],
    rank: "Grupo",
  };
}
export type Town = ReturnType<typeof settlement>;
export function society(w: World, pop: Person[]) {
  const local = neighbors(pop);
  for (const a of pop) {
    const b = local(a)[0];
    if (
      !b ||
      distance(a.p, b.p) >
        a.genes.vision -
          ((w.time + 8) % 24 < 6 || (w.time + 8) % 24 >= 20 ? 2 : 0)
    )
      continue;
    const kin = a.parents.includes(b.id) || b.parents.includes(a.id);
    const clash =
      !kin && a.hunger > 65 && a.genes.aggression > 0.68 && b.pack >= 1;
    let trust =
      (a.links[b.id] ?? 0) + (clash ? -4 : 1 + Number(kin) + a.genes.social);
    if (clash) {
      a.pack++;
      b.pack--;
      b.alert = 3;
      b.threat = a.p;
      b.links[a.id] = (b.links[a.id] ?? 0) - 6;
      b.health = Math.max(1, b.health - 6);
      a.reputation--;
      a.socialAction = "Disputar alimento";
    } else {
      if (a.pack >= 1 && b.hunger > 48 && a.genes.social > 0.25) {
        a.pack--;
        b.hunger = Math.max(0, b.hunger - 18);
        trust += 3;
        a.reputation++;
        a.socialAction = "Compartir alimento";
      } else {
        a.socialAction = "Comunicar";
        const resource = b.memory.find((i) => w.land[i].water);
        if (resource !== undefined && !a.memory.includes(resource))
          a.memory.unshift(resource);
        if (b.knowledge > a.knowledge) a.knowledge++;
        if (b.reputation > a.reputation || (b.id < a.id && trust > 3))
          a.word = b.word;
      }
    }
    a.links[b.id] = trust;
    if (trust > 2 && a.town < 0) {
      if (b.town < 0) {
        const t = settlement(w.towns.length, a.p);
        w.towns.push(t);
        b.town = t.id;
        event(w, "Se formó " + t.name);
      }
      a.town = b.town;
    }
    if (a.town >= 0 && b.town >= 0 && a.town !== b.town) {
      const t = w.towns[a.town],
        u = w.towns[b.town],
        old = t.ties[u.id] ?? 0;
      const n = old + (clash ? -12 : 1);
      t.ties[u.id] = u.ties[t.id] = n;
      if ((old < 5 && n >= 5) || (old >= 0 && n < 0))
        event(
          w,
          (n < 0 ? "Conflicto" : "Alianza") + " · " + t.name + " / " + u.name,
        );
    }
  }
  for (const t of w.towns) t.members = [];
  for (const a of pop) if (a.town >= 0) w.towns[a.town].members.push(a.id);
  for (const t of w.towns) {
    const people = t.members.map((i) => w.agents[i]);
    if (!people.length) {
      t.rank = "Ruinas";
      continue;
    }
    const prestige = (a: Person) => a.reputation + a.knowledge + a.genes.social;
    const leader = people.sort((a, b) => prestige(b) - prestige(a))[0];
    t.leader = leader.id;
    const nearby = people.filter((a) => distance(a.p, t.p) < 9);
    for (const a of nearby)
      if (a.energy > 50 && a.pack >= 1 && t.homes < people.length) {
        a.pack--;
        a.energy -= 5;
        t.homes++;
        a.socialAction = "Construir";
      }
    const n = people.length;
    const rank =
      n >= 18 && t.level >= 4
        ? "Civilización"
        : n >= 10 && t.homes >= 5
          ? "Ciudad"
          : t.homes >= 2 && n >= 4
            ? "Aldea"
            : n >= 3
              ? "Tribu"
              : "Grupo";
    if (t.rank !== rank) {
      event(w, t.name + " · " + rank);
      t.rank = rank;
    }
    const votes = new Map<string, number>();
    for (const a of people) votes.set(a.word, (votes.get(a.word) ?? 0) + 1);
    const word = [...votes].sort((a, b) => b[1] - a[1])[0][0];
    if (t.custom !== word) {
      t.custom = word;
      t.culture.unshift(w.time + " · agua = " + word);
      t.culture.length = Math.min(20, t.culture.length);
    }
  }
}
