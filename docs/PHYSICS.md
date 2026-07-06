# Physics reference

Every equation in `engine-core`, with symbols, units, assumptions, and the test that pins it. SI throughout; crank angle θ in radians over one 720° cycle (0 = TDC intake).

## Geometry & kinematics (`kinematics.ts`)

Crank radius r = S/2, rod length l, piston area A = πB²/4.

Piston position from TDC:
x(θ) = r(1 − cos θ) + l(1 − √(1 − (r sin θ / l)²))

Cylinder volume: V(θ) = V_c + A·x(θ), where V_c = V_d/(CR − 1).

Analytic derivative: dV/dθ = A·r·sin θ·(1 + r cos θ / (l·√(1 − (r sin θ/l)²)))

*Pinned by:* `kinematics.test.ts` — TDC/BDC volumes, symmetry, numeric-vs-analytic derivative, stroke recovery.

## Air path (`airpath.ts`)

- Manifold pressure: MAP(rpm, t) = p_idle + (p_WOT(rpm) − p_idle)·√t, with p_WOT = 98 kPa minus a small rpm droop. √t approximates the nonlinear butterfly-plate flow characteristic.
- Trapped air per cylinder: m_a = VE(rpm)·ρ_man·V_d, ρ_man = MAP/(R·310 K).
- VE table: **identified from the stock dyno fixture** (see Calibration provenance), linearly interpolated, clamped at the ends.
- Exhaust back-pressure: p_exh = 101.325 kPa + 1.2 kPa per 1000 rpm.

## Combustion (`wiebe.ts`)

Wiebe mass fraction burned: x_b(θ) = 1 − exp(−a·((θ − θ_s)/Δθ_b)^(m+1)), a = 6.9, m = 2.

a = 6.9 ⇒ 99.9% burned at θ_s + Δθ_b. Burn duration Δθ_b grows with rpm (turbulence doesn't fully compensate the shrinking time window); spark advance θ_s from an rpm table approximating MBT with low-rpm knock retard.

Heat release: δQ_c = m_f·LHV·η_comb·dx_b, with m_f = m_a/AFR.

## Closed cycle (`cycle.ts`)

Single-zone first law between IVC (θ = π) and EVO (θ = 3π):

m·c_v·dT = δQ_c − δQ_w − p·dV,  p = mRT/V (ideal gas)

- c_v blends from R/(γ_comp − 1) to R/(γ_comb − 1) with x_b — unburned charge behaves closer to air (γ 1.33), burned gas has lower γ (1.28).
- Wall loss: δQ_w = k_w·m·c_v·(T − T_wall)·(dθ/ω)·100 — a simple convective surrogate; k_w is a calibration scalar. Woschni would replace this term without touching anything else.
- Integration: Δθ = 0.5°, predictor-corrector (pressure evaluated at both ends of the step, averaged) — required for the motored cycle to close (net work ≈ 0), which `cycle.test.ts` checks.
- Gas exchange strokes are isobaric at MAP / p_exh — the pumping loop is real but wave-free.

Indicated torque: T_ind = IMEP_net·V_d,total/(4π) — the 4π is one power stroke per cylinder per two revolutions.

*Pinned by:* `cycle.test.ts` — Otto-efficiency limit (instant burn, no losses, monotonic in CR), motored closure, peak-pressure phasing (5–25° ATDC), sane IMEP.

## Friction (`friction.ts`)

Chen-Flynn: FMEP = a + b·p_max + c·c̄_p + d·c̄_p², c̄_p = 2·S·N/60 (mean piston speed).

Terms: boundary (a), pressure-loading (b·p_max), hydrodynamic (c·c̄_p), turbulent/windage (d·c̄_p²). Friction torque = FMEP·V_d/(4π) + accessories (6 N·m).

## Transient (`transient.ts`)

ω̇ = (T_brake − T_load)/J. Quasi-steady: the cycle model supplies T_brake(rpm, throttle) via a cached lookup — valid because crank speed changes slowly relative to a single cycle. Fuel cut at redline; idle floor stands in for the ISCV. Coolant/oil are first-order lags toward targets; oil pressure is an affine map of rpm and temperature.

*Pinned by:* `transient.test.ts` — limiter behaviour, stability of equilibria past the torque peak (dT/drpm < 0 — a governor-free engine can't hold a constant-torque load below it), warmup convergence.

## Driveline (`driveline/`)

Wheel force F = min(T_e·i_g·i_f·η/r_w, μ·m·g·w_r), then m·v̇ = F − ½ρC_dAv² − C_rr·m·g. Launch holds the engine at 3500 (slipping clutch); shifts cut drive for 250 ms.

*Pinned by:* `longitudinal.test.ts` — stock SC300 ET/trap plausibility band, launch traction limit, shift-point monotonicity.

## Calibration provenance

First-principles / literature: geometry, kinematics, Wiebe form (a=6.9, m=2), Chen-Flynn form, ideal-gas single zone, gear ratios, mass, aero.

Calibration outputs (starred in `params.ts`, produced by `scripts/calibrate.ts`):
- Scalars: η_comb 0.96, k_w 0.8, AFR_WOT 12.8, Chen-Flynn a.
- **VE table: fully identified from the fixture** — for each fixture rpm, VE is solved so brake torque matches the published curve. The thermo/friction model then *predicts* everything else: pressure traces, part-throttle behaviour, transients, the power curve's shape between anchors.

Validation targets: 164 kW @ 5800, 285 N·m @ 4800 (US-spec SAE net), ±5%, RMS ≤ 6% — enforced by `validation.test.ts` in CI. The fixture between the two published anchors is a typical-shape digitization, not a measured trace; treat curve *shape* claims accordingly.

Cross-check: the independent MATLAB implementation must agree with TS within 2% everywhere (`cross-validation.test.ts`).
