# Owner's manual

Written for Sam-the-modifier. Everything you'd want to change lives in two files: `packages/engine-core/src/params.ts` (the engine) and `packages/driveline/src/params.ts` (the car). Nothing physical is hard-coded anywhere else.

## Run / test / deploy

```bash
pnpm install          # once
pnpm dev              # app on http://localhost:5173
pnpm -r test          # every package's vitest suite (46 tests incl. validation gates)
pnpm build            # production build (what Vercel runs)
```

Deploys: push to `main` → Vercel builds `app/`. CI (`.github/workflows/ci.yml`) runs all tests on every push; the validation and cross-validation tests are the merge gates.

## The parameter map

`packages/engine-core/src/params.ts` → `ENGINE`:

| Knob | Physical meaning | Sane range | Starred? |
|---|---|---|---|
| `bore, stroke, rod` | geometry (m) | don't — it's the 2JZ | |
| `compressionRatio` | CR | 8–12 for pump gas | |
| `inertia` | crank+flywheel J (kg·m²) | 0.2–0.4; lighter flywheel = smaller | |
| `redlineRpm` | fuel cut | 6000–7500 | |
| `afrWot` | WOT air-fuel ratio | 12.0–13.2 | * |
| `combustionEfficiency` | fraction of fuel energy released | 0.90–0.99 | * |
| `wallLossCoeff` | heat-loss scaling in the closed cycle | 0.3–1.5 | * |
| `gammaCompression/Combustion` | effective specific-heat ratios | 1.25–1.38 | |
| `sparkAdvanceDeg` | spark table [rpm, °BTDC] | 5–40 | |
| `burnDurationDeg` | Wiebe burn duration [rpm, °CA] | 20–80 | |
| `veTable` | volumetric efficiency [rpm, VE] | 0.6–1.0 | fitted |
| `mapWotKpa` | WOT manifold pressure | 95–101 NA | |
| `chenFlynn` | friction coefficients (Pa, –, Pa·s/m, Pa·s²/m²) | see PHYSICS.md | * |

Starred values came from calibration (`pnpm --filter @living-engine/engine-core calibrate`), the `veTable` was identified from the stock curve. Change anything → run `pnpm -r test`; the validation gate tells you if you've broken the stock claim (which is fine if you *meant* to model a non-stock engine — then update the fixture too).

`packages/driveline/src/params.ts` → `DRIVELINE`: gear ratios, final drive, tire radius, mass, Cd·A, μ, shift time, launch rpm. All self-explanatory; quarter-mile tests pin the stock result.

## Worked modifications

**1. Cams.** Bigger cams shift VE up top and cost it down low, and usually burn slower at high rpm. Edit `veTable` (raise 5800–6500 points, drop 1500–2500), extend `burnDurationDeg` high-rpm entries. The redline test and validation gate will fail — expected; you're no longer stock. Re-anchor the fixture CSV if you have a target dyno plot.

**2. Compression.** Raise `compressionRatio` to 11.0: torque rises everywhere (Otto), knock would demand less spark advance — drop `sparkAdvanceDeg` top entries a few degrees to be honest.

**3. Different diff.** `finalDrive: 4.30` — quarter-mile ET/trap and shift rpm interact; the `/drag` slider shows it immediately.

## Adding a Snapshot channel (end-to-end)

Example: exhaust gas temperature.
1. `engine-core/src/source.ts` — add `egtC: number` to `Snapshot`.
2. Model it — e.g. in `transient.ts`, a lumped EGT tracking exhaust enthalpy.
3. `app/src/sim/worker.ts` — include it in the posted snapshot object.
4. Consume it — a `<Gauge label="egt" …/>` in `Dyno.tsx`.
The `LiveSource` (M4 hardware) must then also supply it — the interface is the contract.

## The mirror rule (MATLAB)

`matlab/params.m` is a hand-mirrored copy of `params.ts`. Any change to one must be made in the other, then:

```bash
cd matlab && /Applications/MATLAB_R2025b.app/bin/matlab -batch "run_sweep"
```

commits a fresh `matlab/output/matlab-sweep.csv`, and `pnpm -r test` re-checks TS-vs-MATLAB agreement (≤2%). The cross-validation test failing = the implementations diverged.

## Re-running calibration

If you change the thermodynamics (γ, wall loss, friction form), the fitted VE table is stale:

```bash
pnpm --filter @living-engine/engine-core calibrate
```

Paste the printed `veTable` into `params.ts` (and `params.m`), re-run tests, re-run the MATLAB sweep. The script warns if any VE lands outside the physical 0.68–0.98 band — that means your scalar constants are absorbing error they shouldn't; fix them first.

## Known v1 limitations

- 3D rig: the source GLB (scripted Fusion model) bakes geometry at identity transforms; pivots are derived from bounding boxes, so the conrod articulation is approximate and the model layout is the simplified scripted one, not the full engine.
- Pumping loop uses fixed plenum pressures per operating point; no wave dynamics (ACIS is only in the VE table).
- Single-zone Wiebe combustion — no knock model, no emissions.
- `EngineDataSource.getTrace()` returns the representative cylinder; all six are assumed identical.
