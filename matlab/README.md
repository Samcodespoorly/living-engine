# MATLAB twin

Independent implementation of the engine-core cycle model — same equations, same constants (`params.m` hand-mirrors `params.ts`; see docs/MANUAL.md "The mirror rule").

```bash
/Applications/MATLAB_R2025b.app/bin/matlab -batch "run_sweep"
```

writes `output/matlab-sweep.csv` (committed). CI's `cross-validation.test.ts` asserts TS agrees within 2% at every rpm. Use this side for coursework-grade analysis: P-V figures, sensitivity sweeps (`run_cycle.m` takes any operating point), case-study plots.
