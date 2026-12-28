# The Art of Mechanical Time

A scroll-driven 3D film about a mechanical watch, built with Next.js, React Three Fiber and GSAP.

## Run it

Needs Node 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run build` then `npm start` | Production build |
| `npm test` | Checks gear ratios, meshing, the escapement and winding |
| `npm run typecheck` | TypeScript |
| `npm run model:build` | Rebuilds `public/models/watch.glb` |
| `npm run export` | Static site in `out/`, works from any folder or host |

Judge smoothness on the production build. `npm run dev` is slower.

## How it fits together

```
lib/chapters.ts            Section lengths. Page and timeline both read this.
lib/timeline.ts            The film: one GSAP timeline, 1 unit = 1 viewport of scroll
lib/rig.ts                 Plain object the timeline writes and the render loop reads
lib/mechanics/             Tooth counts, positions, and the solver that turns them
lib/materials/             PBR materials and the GLSL surface finishes
components/watch/          Loads the GLB, moves parts, bends the two springs
components/environment/    Hall, floor, sun, mountains, light shafts, dust
components/experience/     Canvas, camera, lights, post-processing, scroll binding
components/sections/       The seven page sections
components/ui/             Callouts, chapter dial, power reserve, explore mode, loader
scripts/model/             Builds the watch model from the same tooth counts
```

**Scrolling.** `useScrollFilm.ts` has ScrollTrigger scrub the timeline. A scroll position always gives the same frame, in either direction. Only the running movement, the dust and the slow drift continue between scrolls.

**Real time.** Once the hands are set, the watch shows the visitor's local time, read from their device (`lib/mechanics/wallClock.ts`). The movement still turns the hands; only where they are mounted changes.

**Mechanics.** `solveMovement()` takes a time, crown turns and rotor swing, and returns every angle. The balance releases the lever, the lever releases the escape wheel, and everything else follows from tooth counts. The power reserve dial reads the simulated spring.

## Change things

- **Move or retime a scene:** edit `lib/timeline.ts`. `cam`, `watch`, `fit`, `clear`, `light` and `run` take a start time and a duration in viewports.
- **Make a section longer:** change `length` in `lib/chapters.ts`. Later scenes shift by themselves; the scenes inside that section do not stretch.
- **Change copy:** `components/sections/`. `at` on each `Beat` is on the same scale as the timeline.
- **Rename the watch:** `lib/brand.ts`. It updates the dial and the footer. The GitHub link is there too.
- **Use another watch:** see `docs/MODEL_WORKFLOW.md`.

## Quality levels

The site picks a level from the GPU's name, then adjusts to measured frame rate: resolution first, effects second. Force one with `?quality=high`, `medium` or `low`.

| | High | Medium | Low |
| --- | --- | --- | --- |
| Meant for | RTX 4050 class | Integrated graphics, tablets | Phones |
| Floor reflection | 768 px | 384 px | Plain stone |
| Ambient occlusion, motion blur | Yes | No | No |
| Depth of field | Yes | Yes | No |

With "reduce motion" on in the system settings, the film becomes a series of still frames that cross-fade.
