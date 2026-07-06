function xb = wiebe(theta, thetaSpark, burnDuration)
% Mass fraction burned, a = 6.9, m = 2 (same constants as src/wiebe.ts).
x = (theta - thetaSpark) ./ burnDuration;
xb = 1 - exp(-6.9 .* max(x, 0).^3);
xb(x <= 0) = 0;
xb(x >= 1) = 1;
end
