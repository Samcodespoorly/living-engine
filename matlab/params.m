function p = params()
% Hand-mirrored from packages/engine-core/src/params.ts — keep in sync
% (docs/MANUAL.md "The mirror rule"). Starred values are calibration
% outputs; the VE table is identified from the stock dyno fixture.
p.bore = 0.086;
p.stroke = 0.086;
p.rod = 0.142;
p.compressionRatio = 10.0;
p.cylinders = 6;
p.lhv = 44.0e6;
p.afrWot = 12.8;
p.afrCruise = 14.7;
p.combustionEfficiency = 0.96;
p.wallLossCoeff = 0.8;
p.wallTempK = 450;
p.gammaCompression = 1.33;
p.gammaCombustion = 1.28;
p.sparkAdvanceDeg = [1000 12; 2000 20; 3000 26; 4000 30; 5000 32; 6500 34];
p.burnDurationDeg = [1000 32; 2000 38; 3000 44; 4000 50; 5000 56; 6500 66];
p.veTable = [1500 0.9162; 2000 0.8909; 2500 0.8813; 3000 0.8841; ...
             3500 0.8850; 4000 0.8890; 4400 0.8879; 4800 0.8814; ...
             5200 0.8600; 5800 0.8179; 6200 0.7638; 6500 0.7153];
p.veScale = 1.0;
p.mapWotKpa = 98;
p.exhaustBackKpaPer1000Rpm = 1.2;
p.chenFlynn = struct('a', 0.35e5, 'b', 0.004, 'c', 900, 'd', 9);
p.accessoryTorque = 6;
p.rAir = 287.05;
p.pistonArea = pi * p.bore^2 / 4;
p.dispPerCyl = p.pistonArea * p.stroke;
p.displacement = p.dispPerCyl * p.cylinders;
end
