import { Bio, Towns, Lab, type Frame } from "./panels";
import { useState, useRef, useEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Plus,
  Minus,
  Scan,
  Pause,
  Play,
  Globe,
  Users,
  Sun,
  Moon,
  Leaf,
  Focus,
  ChevronRight,
  ChevronLeft,
  Database,
  Activity,
  Brain,
  Heart,
  Apple,
  Droplet,
  Zap,
  Compass,
  MapPin,
  X,
} from "lucide-react";
import { type World, climate, defaults } from "./engine";
import { W, H } from "./world";
import { paint } from "./map";
import "./style.css";
const worker = new Worker(new URL("./worker.ts", import.meta.url), {
  type: "module",
});

let previous: Frame;
const save = () => worker.postMessage({ save: true });
document.addEventListener("visibilitychange", save);
function App({ w }: { w: Frame }) {
  const [index, pick] = useState(0),
    [speed, rate] = useState(1),
    [layer, setLayer] = useState("Relieve"),
    [tab, setTab] = useState(0),
    [zoom, Z] = useState(1),
    [pan, P] = useState([0, 0]),
    [follow, F] = useState(false);
  const drag = useRef<number[]>([]),
    canvas = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const map = useMemo(() => paint(w.land, layer), [w.land, layer]);
  const a = w.agents[index] ?? w.agents[0],
    tile = w.land[a.p],
    c = climate(w),
    alive = w.agents.filter((b) => b.health > 0);
  const pos = (p: number) => [
    ((p % W) + 0.5) / W,
    (Math.floor(p / W) + 0.5) / H,
  ];
  const center = follow ? pos(a.p) : [0.5 - pan[0], 0.5 - pan[1]];
  const view = (p: number) =>
    pos(p).map((v, i) => 0.5 + (v - center[i]) * zoom);
  function reset() {
    Z(1);
    P([0, 0]);
    F(false);
  }
  function select(i: number) {
    pick((i + w.agents.length) % w.agents.length);
    setTab(0);
  }
  function draw() {
    const el = canvas.current!,
      ctx = el.getContext("2d")!,
      x = el.clientWidth,
      y = el.clientHeight;
    el.width = x * 2;
    el.height = y * 2;
    ctx.scale(2, 2);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      map,
      x * (0.5 - center[0] * zoom),
      y * (0.5 - center[1] * zoom),
      x * zoom,
      y * zoom,
    );
    if (c.night) {
      ctx.fillStyle = "#06113955";
      ctx.fillRect(0, 0, x, y);
    }
    for (const t of w.towns) {
      if (!t.members.length) continue;
      const [u, v] = view(t.p),
        i = u * x,
        j = v * y;
      if (layer === "Territorios") {
        ctx.fillStyle = "hsla(" + t.id * 137 + ",80%,62%,.32)";
        ctx.beginPath();
        ctx.arc(
          i,
          j,
          zoom * (12 + Math.sqrt(t.members.length) * 8),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.fillStyle = "#f7b44c";
      ctx.strokeStyle = "#362521";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(i - 6, j + 5);
      ctx.lineTo(i - 6, j - 2);
      ctx.lineTo(i, j - 8);
      ctx.lineTo(i + 6, j - 2);
      ctx.lineTo(i + 6, j + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (zoom >= 2 || layer === "Territorios") {
        ctx.fillStyle = "#fff";
        ctx.font = "bold 12px Arial";
        ctx.textAlign = "center";
        ctx.strokeText(t.name, i, j - 11);
        ctx.fillText(t.name, i, j - 11);
      }
    }
    for (const b of [...alive, a]) {
      const [u, v] = view(b.p),
        i = u * x,
        j = v * y,
        active = b === a;
      ctx.beginPath();
      ctx.arc(i, j, active ? 6 : 3.4, 0, 7);
      ctx.fillStyle = !b.health ? "#ee7880" : active ? "#5fffd1" : "#fffada";
      ctx.fill();
      ctx.strokeStyle = "#092532";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (active) {
        ctx.beginPath();
        ctx.arc(i, j, 14, 0, 7);
        ctx.strokeStyle = "#71ffda";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#0c232b";
        ctx.fillRect(i - 28, j - 40, 56, 20);
        ctx.fillStyle = "#77ffdc";
        ctx.font = "bold 12px system-ui";
        ctx.textAlign = "center";
        ctx.fillText(a.name.split(" ")[0], i, j - 26);
      }
    }
  }
  useEffect(() => {
    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  });
  const control = (speed: number) => {
    rate(speed);
    worker.postMessage({ speed });
    if (!speed) save();
  };
  return (
    <>
      <header>
        <div className="logo">
          <Layers size={28} />
          NEXUS
        </div>
        <span className="tag">Laboratorio de vida artificial</span>
        <span className="grow" />
        <small>
          <Database />
          {w.ok ? "Autoguardado local" : "Sin guardado"}
        </small>
        <button className="mint" onClick={() => dialog.current!.showModal()}>
          <Plus /> Nuevo mundo
        </button>
      </header>
      <main>
        <section>
          <div className="row heading">
            <h1>
              <Globe />
              {w.config.seed}
            </h1>
            <small className="live">● {speed ? "En curso" : "En pausa"}</small>
            <span className="grow" />
            <Users />
            {alive.length}
            <span className="label">habitantes</span>
          </div>
          <div className="map">
            <canvas
              ref={canvas}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = [e.clientX, e.clientY, ...pan];
              }}
              onPointerMove={(e) => {
                if (!drag.current.length || follow) return;
                const [x, y, u, v] = drag.current;
                P(
                  [
                    u + (e.clientX - x) / e.currentTarget.clientWidth / zoom,
                    v + (e.clientY - y) / e.currentTarget.clientHeight / zoom,
                  ].map((n) => Math.max(-0.5, Math.min(0.5, n))),
                );
              }}
              onPointerUp={(e) => {
                const [x, y] = drag.current;
                drag.current = [];
                if (Math.hypot(e.clientX - x, e.clientY - y) > 5) return;
                const r = e.currentTarget.getBoundingClientRect();
                let best = 22;
                for (const b of alive) {
                  const [u, v] = view(b.p),
                    d = Math.hypot(
                      u * r.width - e.clientX + r.left,
                      v * r.height - e.clientY + r.top,
                    );
                  if (d < best) {
                    select(b.id);
                    best = d;
                  }
                }
              }}
              onPointerCancel={() => (drag.current = [])}
              onWheel={(e) =>
                Z(Math.max(1, Math.min(6, zoom - e.deltaY * 0.003)))
              }
            />
            <label className="layers">
              <Layers />
              <select value={layer} onChange={(e) => setLayer(e.target.value)}>
                {["Relieve", "Fertilidad", "Temperatura", "Territorios"].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
            </label>
            <div className="zoom">
              <button
                title="Acercar"
                onClick={() => Z(Math.min(6, zoom + 0.5))}
              >
                <Plus />
              </button>
              <button title="Alejar" onClick={() => Z(Math.max(1, zoom - 0.5))}>
                <Minus />
              </button>
              <button title="Centrar mapa" onClick={reset}>
                <Scan />
              </button>
            </div>
            <div className="legend">
              <i /> Habitante <i /> Selección
            </div>
          </div>
          <footer>
            <button
              className="mint"
              title={speed ? "Pausar" : "Reanudar"}
              onClick={() => control(speed ? 0 : 1)}
            >
              {speed ? <Pause /> : <Play />}
            </button>
            {[1, 2, 5, 10].map((n) => (
              <button
                key={n}
                onClick={() => control(n)}
                className={speed === n ? "active" : ""}
              >
                {n}×
              </button>
            ))}
            <span className="grow" />
            <b>Día {c.day}</b>
            {c.night ? <Moon /> : <Sun />}
            {String(c.hour).padStart(2, "0")}:00{" "}
            <small>
              <Leaf />
              {c.season}
            </small>
          </footer>
        </section>
        <aside>
          <nav>
            {["Individuo", "Mundo", "Sociedad", "Datos"].map((s, i) => (
              <button
                className={tab === i ? "current" : ""}
                key={s}
                onClick={() => {
                  setTab(i);
                  document.querySelector("aside")!.scrollTop = 0;
                }}
              >
                {s}
              </button>
            ))}
          </nav>
          {tab === 0 ? (
            <>
              <article>
                <div className="row">
                  <div className="avatar">
                    <svg
                      width="40"
                      viewBox="0 0 12 12"
                      shapeRendering="crispEdges"
                    >
                      <path fill="#55dfbb" d="M1 12V9H3V8H9V9H11V12Z" />
                      <path fill="#f7bd88" d="M2 3H10V7H8V8H4V7H2Z" />
                      <path
                        fill={index % 2 ? "#ab573b" : "#503634"}
                        d="M1 5V2H3V1H9V2H11V5H9V3H7V4H3V5Z"
                      />
                      <path stroke="#20212c" d="M4 5v1M8 5v1" />
                    </svg>
                  </div>
                  <div className="grow">
                    <strong>{a.name}</strong>
                    <small>
                      <MapPin />
                      {tile.biome} · {Math.round(tile.temp + c.delta)} °C
                    </small>
                  </div>
                  <button title="Anterior" onClick={() => select(index - 1)}>
                    <ChevronLeft />
                  </button>
                  <button title="Siguiente" onClick={() => select(index + 1)}>
                    <ChevronRight />
                  </button>
                </div>
                <button
                  className="wide"
                  onClick={() => {
                    if (follow) reset();
                    else {
                      F(true);
                      Z(2.5);
                    }
                  }}
                >
                  <Focus />
                  {follow ? "Dejar de seguir" : "Seguir individuo"}
                </button>
              </article>
              <article>
                <h3>
                  <Activity />
                  Estado vital
                </h3>
                {[a.health, a.hunger, a.thirst, a.energy].map((n, i) => {
                  const Icon = [Heart, Apple, Droplet, Zap][i],
                    color = ["#f7818c", "#ffb469", "#61baff", "#f3db72"][i];
                  return (
                    <div key={i} className="row stat">
                      <Icon color={color} />
                      {["Salud", "Hambre", "Sed", "Energía"][i]}
                      <div className="bar">
                        <div
                          style={{
                            width: Math.min(n, 100) + "%",
                            background: color,
                          }}
                        />
                      </div>
                      <code>{Math.round(n)}%</code>
                    </div>
                  );
                })}
              </article>
              <article>
                <h3>
                  <Brain />
                  Decisión actual
                </h3>
                <div className="decision">
                  <Compass />
                  <div>
                    <b>{a.health ? a.action : "Falleció"}</b>
                    <small>{a.health ? a.result : "Sin actividad"}</small>
                  </div>
                </div>
                <details open>
                  <summary>Utilidad por objetivo</summary>
                  {Object.entries(a.scores)
                    .sort((a, b) => b[1] - a[1])
                    .map(([s, n]) => (
                      <div
                        key={s}
                        className={"row score " + (s === a.action ? "win" : "")}
                      >
                        {s}
                        <span className="grow" />
                        <code>{n.toFixed(1)}</code>
                      </div>
                    ))}
                </details>
                <details>
                  <summary>Memoria y percepción</summary>Radio diurno{" "}
                  {a.genes.vision} · {a.memory.length} recursos recordados.
                  Alimento local {w.food[a.p].toFixed(2)}.
                  {a.log.map((s) => (
                    <p key={s}>{s}</p>
                  ))}
                </details>
                <Bio w={w} a={a} select={select} />
              </article>
            </>
          ) : tab === 2 ? (
            <Towns
              w={w}
              select={select}
              locate={(p) => {
                F(false);
                Z(3);
                P(pos(p).map((n) => 0.5 - n));
                setLayer("Territorios");
              }}
            />
          ) : tab === 3 ? (
            <Lab
              w={w}
              send={(data) => {
                if ("advance" in data) rate(0);
                if ("load" in data) {
                  reset();
                  pick(0);
                }
                worker.postMessage(data);
              }}
            />
          ) : (
            <article>
              <h3>Entorno · paso {w.time}</h3>
              <p>
                {c.weather} · {c.season}
              </p>
              <p>Población inicial {w.config.count}</p>
              <p>
                Nacimientos {w.agents.length - w.config.count} · Muertes{" "}
                {w.agents.length - alive.length}
              </p>
              <p>Ajuste térmico {w.config.heat} °C</p>
              <p>Regeneración ×{w.config.growth}</p>
              <h3>Población por día completo</h3>
              <svg className="graph" viewBox="0 0 300 110">
                <polyline
                  fill="none"
                  stroke="#54eaca"
                  strokeWidth="3"
                  points={w.history
                    .map((n, i) =>
                      [
                        (i * 300) / Math.max(1, w.history.length - 1),
                        105 - (n * 100) / Math.max(...w.history),
                      ].join(","),
                    )
                    .join(" ")}
                />
              </svg>
              {w.history.length === 1
                ? "Esperando el primer día…"
                : "Últimos " + w.history.length + " registros"}
              <button
                className="wide"
                onClick={() => {
                  reset();
                  pick(0);
                  worker.postMessage({ config: w.config });
                }}
              >
                Repetir desde la semilla
              </button>
            </article>
          )}
        </aside>
      </main>
      <dialog ref={dialog}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            worker.postMessage({
              config: {
                seed: String(d.get("seed")).trim() || defaults.seed,
                count: Number(d.get("count")),
                growth: Number(d.get("growth")),
                heat: Number(d.get("heat")),
                pace: Number(d.get("pace")),
                mutation: Number(d.get("mutation")) / 100,
                resources: Number(d.get("resources")),
                fertility: Number(d.get("fertility")),
                limit: Math.max(Number(d.get("count")), Number(d.get("limit"))),
                learning: d.has("learning"),
              },
            });
            reset();
            select(0);
            dialog.current!.close();
          }}
        >
          <h1>
            Nuevo mundo
            <span className="grow" />
            <button
              type="button"
              title="Cerrar"
              onClick={() => dialog.current!.close()}
            >
              <X />
            </button>
          </h1>
          Semilla
          <input name="seed" required maxLength={24} defaultValue="Orion" />
          Habitantes
          <input
            name="count"
            type="number"
            required
            min="1"
            max="250"
            defaultValue="96"
          />
          Ajuste térmico (°C)
          <input
            name="heat"
            required
            type="number"
            min="-30"
            max="30"
            defaultValue="0"
          />
          Regeneración de alimento
          <input
            name="growth"
            required
            type="number"
            step=".1"
            min="0"
            max="5"
            defaultValue="1"
          />
          {(
            [
              ["pace", "Ritmo biológico", 1, 0.1, 10],
              ["mutation", "Mutación (%)", 4, 0, 100],
              ["resources", "Recursos", 1, 0, 5],
              ["fertility", "Fertilidad", 1, 0, 3],
              ["limit", "Límite de habitantes", 300, 1, 500],
            ] as const
          ).map(([name, title, value, min, max]) => (
            <label key={name}>
              {title}
              <input
                name={name}
                required
                type="number"
                step={name === "limit" ? 1 : 0.1}
                min={min}
                max={max}
                defaultValue={value}
              />
            </label>
          ))}
          <label>
            <input type="checkbox" name="learning" defaultChecked /> Activar red
            y refuerzo
          </label>
          <p>El mundo anterior quedará guardado en Datos.</p>
          <button className="mint">Crear mundo</button>
        </form>
      </dialog>
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
worker.onmessage = ({ data }) => {
  if (!data.land) {
    const agents = previous.agents.slice();
    for (const a of data.agents) agents[a.id] = a;
    data.agents = agents;
  }
  previous = { ...data, land: data.land ?? previous.land };
  root.render(<App w={previous} />);
};
