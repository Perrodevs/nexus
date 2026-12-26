import { get, set, setMany, del, keys } from "idb-keyval";
import { create, step, type World } from "./engine";
import { measure, type Sample } from "./metrics";
let w: World,
  speed = 1,
  ok = true,
  slots: Record<
    string,
    { seed: string; stats: Sample; config: World["config"] }
  > = {};
let busy = false;
async function save() {
  try {
    await set("nexus-v2", w);
    ok = true;
  } catch {
    ok = false;
  }
}
let last = -1;
function send(full = false) {
  const { land, ...state } = w;
  postMessage({
    ...state,
    agents: full
      ? w.agents
      : w.agents.filter((a) => a.health > 0 || a.death > last),
    slots,
    ok,
    land: full ? land : null,
    food: Float32Array.from(land, (c) => c.food),
  });
  last = w.time;
}
async function snapshot() {
  const id = Date.now().toString();
  const meta = { seed: w.config.seed, stats: measure(w), config: w.config };
  await setMany([
    ["world" + id, w],
    ["meta" + id, meta],
  ]);
  slots[id] = meta;
}
async function handle(data: any) {
  if (data.speed !== undefined) speed = data.speed;
  if (data.advance) {
    speed = 0;
    for (let i = 0; i < data.advance; i++) step(w);
    await save();
  }
  if (data.save) await save();
  if (data.snapshot) await snapshot();
  if (data.remove) {
    await del("world" + data.remove);
    await del("meta" + data.remove);
    delete slots[data.remove];
  }
  if (data.config || data.load) {
    const next = data.load
      ? await get<World>("world" + data.load)
      : create(data.config);
    if (!next) throw Error();
    await snapshot();
    w = next;
    if (data.config) step(w);
    await save();
  }
  send(Boolean(data.config || data.load));
}
let chain = Promise.resolve();
onmessage = ({ data }) => {
  chain = chain.then(async () => {
    busy = true;
    try {
      await handle(data);
    } catch {
      ok = false;
      send();
    } finally {
      busy = false;
    }
  });
};
async function start() {
  try {
    const stored = await get<World>("nexus-v2");
    if (stored) w = stored;
    for (const key of await keys())
      if (typeof key === "string" && key.startsWith("meta"))
        slots[key.slice(4)] = (await get(key))!;
  } catch {
    ok = false;
  }
  if (!w) {
    w = create();
    step(w);
  }
  send(true);
  setInterval(() => {
    if (speed && !busy) {
      for (let i = 0; i < speed; i++) step(w);
      send();
    }
  }, 480);
  setInterval(() => {
    if (!busy) save();
  }, 8000);
}
start();
