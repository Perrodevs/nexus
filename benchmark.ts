import { create, defaults, step } from "./engine";
import { measure } from "./metrics";
const steps = Number(process.argv[2] || 300);
for (const seed of ["Aurelia", "Delta"])
  for (const learning of [true, false]) {
    const w = create({ ...defaults, learning, seed, pace: 3 });
    const t = performance.now();
    for (let i = 0; i < steps; i++) step(w);
    console.log(
      JSON.stringify({
        seed,
        learning,
        ms: (performance.now() - t) / steps,
        ...measure(w),
      }),
    );
  }
