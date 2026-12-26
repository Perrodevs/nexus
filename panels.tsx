import { useState } from "react";
import type { World } from "./engine";
import type { Person } from "./mind";
import { goals } from "./cognition";
import { tech } from "./economy";
import { measure, type Sample } from "./metrics";
export type Frame = World & {
  ok: boolean;
  food: Float32Array;
  slots: Record<
    string,
    { seed: string; stats: Sample; config: World["config"] }
  >;
};
type Props = { w: Frame; select: (i: number) => void };
const fmt = (n: number) => Number(n.toFixed(3));
export function Bio({ w, a, select }: Props & { a: Person }) {
  const b = a.brain;
  const link = (id: number) => (
    <button className="link" key={id} onClick={() => select(id)}>
      {w.agents[id].name}
    </button>
  );
  return (
    <>
      <details>
        <summary>Red neuronal · 5 → 3 → 4</summary>
        <p>
          {w.config.learning
            ? "Refuerzo activado"
            : "Control sin aporte neuronal"}{" "}
          · recompensa {fmt(b.reward)}
        </p>
        <svg className="graph" viewBox="0 0 280 146">
          {b.used.map((row, i) =>
            row.map((weight, j) => {
              const first = i < 3;
              return (
                <line
                  key={i + "-" + j}
                  x1={first ? 16 : 120}
                  y1={first ? 15 + j * 28 : 30 + j * 42}
                  x2={first ? 120 : 202}
                  y2={first ? 30 + i * 42 : 19 + (i - 3) * 35}
                  stroke={weight > 0 ? "#59e7c2" : "#f68490"}
                  strokeWidth={0.6 + Math.abs(weight) * 3}
                >
                  <title>{weight}</title>
                </line>
              );
            }),
          )}
          {[b.inputs, b.hidden, b.outputs].map((list, k) =>
            list.map((value, i) => (
              <g
                key={k + "-" + i}
                transform={
                  "translate(" +
                  [16, 120, 202][k] +
                  "," +
                  [15 + i * 28, 30 + i * 42, 19 + i * 35][k] +
                  ")"
                }
              >
                <circle r="7" fill="#142431" stroke="#d1f4eb" />
                <title>{value}</title>
                {k === 2 && (
                  <text x="12" y="4" fontSize="11" fill="white">
                    {goals[i]}
                  </text>
                )}
              </g>
            )),
          )}
        </svg>
        Sed, hambre, energía y proximidad a agua y comida. Verde indica peso
        positivo y rosa negativo. Los pesos corresponden a la última decisión.
        {b.used.map((row, i) => (
          <p key={i}>
            {i < 3 ? "H" + (i + 1) : goals[i - 3]} · {row.map(fmt).join(" / ")}
          </p>
        ))}
        <p>
          Ruta prevista ·{" "}
          {a.route.join(" → ") || "sin desplazamiento planificado"}
        </p>
      </details>
      <details>
        <summary>ADN y genealogía · G{a.generation}</summary>
        <p>
          Edad biológica {Math.floor(a.age)} · {a.mutations} mutaciones
          intentadas
        </p>
        {Object.entries(a.genes).map(([k, n], i) => (
          <div className="row score" key={k}>
            {
              [
                "Sociabilidad",
                "Resistencia",
                "Agresividad",
                "Aprendizaje",
                "Visión",
                "Curiosidad",
                "Metabolismo",
              ][i]
            }
            <span className="grow" />
            {fmt(n)}
          </div>
        ))}
        <p>Progenitores</p>
        {a.parents.length ? a.parents.map(link) : "Fundador"}
        <p>Descendencia</p>
        {a.children.length ? a.children.map(link) : "Sin descendencia"}
      </details>
      <details>
        <summary>Vínculos e inventario</summary>
        <p>
          {w.towns[a.town]?.name ?? "Independiente"} · {a.job} · habilidad{" "}
          {fmt(a.skill)}
        </p>
        <p>
          {a.socialAction || "Sin interacción"} ·{" "}
          {tech[a.knowledge - 1] ?? "Sin tecnología"}
        </p>
        <p>
          Alimento {fmt(a.pack)} · saldo {fmt(a.wealth)} · reputación{" "}
          {a.reputation}
        </p>
        Confianza
        {Object.entries(a.links).map(([id, n]) => (
          <div key={id}>
            {link(+id)} {fmt(n)}
          </div>
        ))}
      </details>
    </>
  );
}
export function Towns({
  w,
  select,
  locate,
}: Props & { locate: (p: number) => void }) {
  const towns = w.towns
    .filter((t) => t.members.length)
    .sort((a, b) => b.members.length - a.members.length);
  return (
    <article>
      <h3>Comunidades · {towns.length}</h3>
      {!towns.length && (
        <p>Los grupos se forman tras encuentros de confianza.</p>
      )}
      {towns.map((t) => (
        <details key={t.id}>
          <summary>
            {t.name} · {t.rank} · {t.members.length} hab.
          </summary>
          <button className="wide" onClick={() => locate(t.p)}>
            Localizar en el mapa
          </button>
          <p>
            Liderazgo{" "}
            <button className="link" onClick={() => select(t.leader)}>
              {w.agents[t.leader].name}
            </button>
          </p>
          <p>
            {t.homes} viviendas ·{" "}
            {t.homes >= 3 ? "Granero comunitario" : "Mercado"} ·{" "}
            {t.crisis ? "Escasez" : "Sin crisis"}
          </p>
          <p>
            Alimento {fmt(t.grain)} · mineral {fmt(t.ore)} · precio{" "}
            {fmt(t.price)} · tesoro {fmt(t.funds)} · {t.trade} intercambios
            externos
          </p>
          <p>
            {tech[t.level - 1] ?? "Sin descubrimientos"} ·{" "}
            {tech[t.level]
              ? tech[t.level] +
                " al " +
                Math.floor((100 * t.progress) / (6 * (1 + t.level))) +
                "%"
              : "Árbol completo"}
          </p>
          {Object.entries(t.ties).map(([id, n]) => (
            <p key={id}>
              {w.towns[+id].name} ·{" "}
              {n < 0 ? "Conflicto" : n >= 5 ? "Alianza" : "Contacto"} ({n})
            </p>
          ))}
          <p>Convenciones · paso y símbolo</p>
          {t.culture.map((s) => (
            <p key={s}>{s}</p>
          ))}
          {t.members.map((id) => (
            <button key={id} className="link" onClick={() => select(id)}>
              {w.agents[id].name}
            </button>
          ))}
        </details>
      ))}
    </article>
  );
}
export function Lab({ w, send }: { w: Frame; send: (data: object) => void }) {
  const now = measure(w),
    [key, setKey] = useState<keyof Sample>("vivos");
  const rows = [...w.samples, now],
    limit = Math.max(1, ...rows.map((s) => Math.abs(s[key])));
  function download() {
    const csv = [
      Object.keys(now),
      ...rows
        .filter((s, i) => !i || s.paso !== rows[i - 1].paso)
        .map((s) => Object.values(s)),
    ]
      .map((r) => r.join(","))
      .join("\n");
    const el = document.createElement("a");
    el.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    el.download = "nexus-" + w.time + ".csv";
    el.click();
    setTimeout(() => URL.revokeObjectURL(el.href), 1000);
  }
  return (
    <article>
      <h3>Experimentos · paso {w.time}</h3>
      <select
        value={key}
        onChange={(e) => setKey(e.target.value as keyof Sample)}
      >
        {Object.keys(now).map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>{" "}
      {fmt(now[key])}
      <svg className="graph" viewBox="0 0 300 112">
        <path d="M0 56H300" stroke="#345" />
        <polyline
          points={rows
            .map((s, i) =>
              [
                (300 * i) / Math.max(1, rows.length - 1),
                56 - (53 * s[key]) / limit,
              ].join(","),
            )
            .join(" ")}
          stroke="#5debc6"
          fill="none"
          strokeWidth={2}
        />
      </svg>
      <small>
        Pasos {rows[0].paso} – {w.time} · escala ±{fmt(limit)}
      </small>
      <div className="row">
        <button onClick={() => send({ advance: 1 })}>+1 paso</button>
        <button onClick={() => send({ advance: 24 })}>+24 pasos</button>
      </div>
      <p>Avance exacto con pausa al terminar.</p>
      <button className="wide" onClick={download}>
        Exportar estadísticas CSV
      </button>
      <button className="wide mint" onClick={() => send({ snapshot: true })}>
        Guardar instantánea
      </button>
      <h4>Comparar mundos · {Object.keys(w.slots).length}</h4>
      {Object.entries(w.slots)
        .reverse()
        .map(([id, s]) => (
          <details key={id}>
            <summary>
              {s.seed} · paso {s.stats.paso} · {fmt(s.stats[key])}
            </summary>
            <p>
              {new Date(+id).toLocaleString()} · {s.config.heat} °C de ajuste ·
              ritmo ×{s.config.pace}
            </p>
            {Object.entries(s.stats).map(([k, n]) => (
              <p key={k}>
                {k} · {fmt(n)} / actual {fmt(now[k as keyof Sample])}
              </p>
            ))}
            <button className="wide" onClick={() => send({ load: id })}>
              Restaurar copia
            </button>
            <button
              className="wide"
              onClick={() =>
                confirm("¿Eliminar esta instantánea?") && send({ remove: id })
              }
            >
              Eliminar copia
            </button>
          </details>
        ))}
      <h4>Registro de eventos</h4>
      {w.events.map((s, i) => (
        <p key={i}>{s}</p>
      ))}
    </article>
  );
}
