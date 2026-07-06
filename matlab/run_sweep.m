% WOT dyno sweep — writes output/matlab-sweep.csv for the TS/MATLAB
% cross-validation gate (packages/engine-core/test/cross-validation.test.ts).
p = params();
rpms = 1500:50:6500;
n = numel(rpms);
torque = zeros(n, 1);
power = zeros(n, 1);

for i = 1:n
    rpm = rpms(i);
    map = (p.mapWotKpa - rpm * 0.0004) * 1e3;
    ve = interp1(p.veTable(:,1), p.veTable(:,2), ...
                 min(max(rpm, p.veTable(1,1)), p.veTable(end,1))) * p.veScale;
    rho = map / (p.rAir * 310);
    airMass = ve * rho * p.dispPerCyl;

    op.rpm = rpm;
    op.map = map;
    op.exhaustKpa = (101.325 + p.exhaustBackKpaPer1000Rpm * rpm / 1000) * 1e3;
    op.airMassPerCyl = airMass;
    op.fuelMass = airMass / p.afrWot;
    op.sparkAdvanceDeg = interp1(p.sparkAdvanceDeg(:,1), p.sparkAdvanceDeg(:,2), ...
                                 min(max(rpm, 1000), 6500));
    op.burnDurationDeg = interp1(p.burnDurationDeg(:,1), p.burnDurationDeg(:,2), ...
                                 min(max(rpm, 1000), 6500));
    op.wallLossCoeff = p.wallLossCoeff;

    cyc = run_cycle(op, p);
    indicated = cyc.imepNet * p.displacement / (4 * pi);
    cp = 2 * p.stroke * rpm / 60;
    fmep = p.chenFlynn.a + p.chenFlynn.b * cyc.peakPressure + ...
           p.chenFlynn.c * cp + p.chenFlynn.d * cp^2;
    friction = fmep * p.displacement / (4 * pi) + p.accessoryTorque;
    torque(i) = indicated - friction;
    power(i) = torque(i) * rpm * 2 * pi / 60;
end

t = table(rpms', torque, power / 1000, 'VariableNames', {'rpm', 'torque_Nm', 'power_kW'});
if ~exist('output', 'dir'), mkdir('output'); end
writetable(t, 'output/matlab-sweep.csv');

[pt, it] = max(torque);
[pp, ip] = max(power);
fprintf('peak torque %.1f Nm @ %d rpm\n', pt, rpms(it));
fprintf('peak power %.1f kW @ %d rpm\n', pp / 1000, rpms(ip));
