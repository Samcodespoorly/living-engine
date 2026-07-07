# The Living Engine

A first-principles digital twin of my 1995 Toyota Soarer's stock 2JZ-GE, in the browser.

Not an animation — a crank-angle-resolved cycle simulation (Wiebe heat release, single-zone first law, Chen-Flynn friction, identified VE map) that reproduces the published stock dyno curve within ±5%, drives a 3D model of the engine, and races the actual car down a quarter mile through its real R154 gearing. The same model is implemented independently in MATLAB and both must agree within 2% — in CI.

**Live:** https://living-engine.vercel.app · **Docs:** [docs/PHYSICS.md](docs/PHYSICS.md) (every equation, with the test that pins it) · [docs/MANUAL.md](docs/MANUAL.md) (how to modify it)

## The claims, and where they're enforced

| Claim | Gate |
|---|---|
| Peak power 164 kW @ 5800 ±5% | `validation.test.ts` (CI) |
| Peak torque 285 N·m @ 4800 ±5% | `validation.test.ts` (CI) |
| RMS torque error ≤ 6% vs stock curve | `validation.test.ts` (CI) |
| TS and MATLAB implementations agree ≤ 2% | `cross-validation.test.ts` (CI) |
| Motored cycle closes, Otto limit recovered, equilibria stable only past torque peak | `cycle.test.ts` / `transient.test.ts` |
| Stock quarter mile 15.5 s @ 151 km/h, traction-limited launch | `longitudinal.test.ts` |

## Architecture

```
packages/engine-core   pure TS physics — zero DOM, 46 tests
packages/driveline     R154 + longitudinal dynamics
app                    React 19 + r3f — consumes only the EngineDataSource interface
matlab                 independent implementation, cross-validated in CI
```

The `EngineDataSource` seam is the point: the UI can't tell the simulation from a real engine. M4 replaces `SimSource` with an ESP32 DAQ on the actual car, streaming the same snapshot shape over WebSocket.

## Run it

```bash
pnpm install && pnpm dev
```

Built by Sam Donovan with Claude (Fable 5). Part of the [ENVEME](https://github.com/Samcodespoorly/project-enveme) / [GarageOS](https://github.com/Samcodespoorly/GarageOS) SC300 ecosystem.
