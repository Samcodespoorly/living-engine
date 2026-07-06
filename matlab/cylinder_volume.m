function V = cylinder_volume(theta, p)
r = p.stroke / 2;
l = p.rod;
Vc = p.dispPerCyl / (p.compressionRatio - 1);
s = r .* sin(theta) ./ l;
x = r .* (1 - cos(theta)) + l .* (1 - sqrt(1 - s.^2));
V = Vc + p.pistonArea .* x;
end
