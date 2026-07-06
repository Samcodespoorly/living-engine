function out = run_cycle(op, p)
% Port of packages/engine-core/src/cycle.ts — same dtheta, same
% predictor-corrector, same phase boundaries (IVC pi, EVO 3*pi).
DEG = pi / 180;
STEP = 0.5 * DEG;
STEPS = round(4 * pi / STEP);

cvU = p.rAir / (p.gammaCompression - 1);
cvB = p.rAir / (p.gammaCombustion - 1);

omega = op.rpm * 2 * pi / 60;
m = op.airMassPerCyl + op.fuelMass;
thetaSpark = 2 * pi - op.sparkAdvanceDeg * DEG;
burnDur = op.burnDurationDeg * DEG;
qTotal = op.fuelMass * p.lhv * p.combustionEfficiency;

ivc = pi;
evo = 3 * pi;
T = 0;
pr = 0;
workNet = 0;
peak = 0;

for i = 0:STEPS-1
    th = i * STEP;
    V = cylinder_volume(th, p);
    Vnext = cylinder_volume(th + STEP, p);
    dV = Vnext - V;

    if th < ivc
        pr = op.map;
        workNet = workNet + pr * dV;
    elseif th < evo
        if th - STEP < ivc
            T = op.map * V / (m * p.rAir);
            pr = op.map;
        end
        if qTotal > 0
            xb = wiebe(th, thetaSpark, burnDur);
            xbNext = wiebe(th + STEP, thetaSpark, burnDur);
        else
            xb = 0; xbNext = 0;
        end
        cv = cvU + (cvB - cvU) * xb;
        dQc = qTotal * (xbNext - xb);
        dQw = op.wallLossCoeff * m * cv * (T - p.wallTempK) * (STEP / omega) * 100;
        p0 = pr;
        dT1 = (dQc - dQw - p0 * dV) / (m * cv);
        p1 = m * p.rAir * (T + dT1) / Vnext;
        dT = (dQc - dQw - (p0 + p1) / 2 * dV) / (m * cv);
        T = T + dT;
        pr = m * p.rAir * T / Vnext;
        workNet = workNet + (p0 + pr) / 2 * dV;
    else
        pr = op.exhaustKpa;
        workNet = workNet + pr * dV;
    end
    if pr > peak, peak = pr; end
end

out.imepNet = workNet / p.dispPerCyl;
out.peakPressure = peak;
end
