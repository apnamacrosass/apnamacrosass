// The physics behind the Robot Design Studio. No page code here, so it can be tested on its own.
export const g = 9.81; const rad = d => d * Math.PI / 180, f = (n, d = 1) => Number.isFinite(n) ? n.toLocaleString('en', { maximumFractionDigits: d }) : '–';
// Generic teaching parts, not real products. T: rated torque N·m, n: no-load rpm, W: rated power, m: kg
export const MOTORS = [
  { id: 's', n: 'Small, 50 W', T: 0.16, rpm: 3000, W: 50, m: 0.35 }, { id: 'm', n: 'Medium, 150 W', T: 0.48, rpm: 3000, W: 150, m: 0.9 },
  { id: 'l', n: 'Large, 400 W', T: 1.27, rpm: 3000, W: 400, m: 1.9 }, { id: 'x', n: 'Extra large, 1,000 W', T: 3.18, rpm: 3000, W: 1000, m: 4.2 },
];
export const MATS = [{ id: 'al', n: 'Aluminium', rho: 2700, E: 69e9, y: 240e6 }, { id: 'st', n: 'Steel', rho: 7850, E: 200e9, y: 250e6 }, { id: 'cf', n: 'Carbon fibre', rho: 1600, E: 70e9, y: 400e6 }];
const M = id => MOTORS.find(x => x.id === id), A = id => MATS.find(x => x.id === id), WHKG = 180, gearMass = G => 0.25 + G * 0.008;
// Fields: [key, label, unit, min, max, step] or [key, label, options]
export const TYPES = {
  rover: { n: 'Mobile robot', i: '🚙', start: { motor: 's', G: 20, wheels: 2, r: 0.1, w: 0.35, h: 0.45, wh: 100 },
    fields: [['motor', 'Motor for each driven wheel', MOTORS], ['G', 'Gear ratio', ': 1', 5, 120, 1], ['wheels', 'Driven wheels', [{ id: 2, n: '2 of 4' }, { id: 4, n: 'All 4' }]], ['r', 'Wheel radius', 'm', 0.04, 0.3, 0.01], ['w', 'Track width', 'm', 0.25, 1.2, 0.05], ['h', 'Height of the load', 'm', 0.15, 1.2, 0.05], ['wh', 'Battery', 'Wh', 50, 3000, 10]],
    calc(p, q) {
      const mt = M(p.motor), n = Number(p.wheels), mb = p.wh / WHKG, frame = 6 + 14 * p.w * p.w + 60 * p.r * p.r * 4, mm = n * (mt.m + gearMass(p.G)), total = frame + mb + mm + q.load, own = total - q.load, th = rad(q.slope);
      const cog = (own * (p.r + 0.05) + q.load * p.h) / total, pull = total * g * (Math.sin(th) + q.crr * Math.cos(th)), need = pull * p.r / n, have = mt.T * p.G * 0.8, grip = q.mu * total * g * Math.cos(th) * (n / 4);
      const v = mt.rpm * 2 * Math.PI / 60 / p.G * p.r * 0.85, flat = total * g * q.crr * v / 0.65 + 25, run = p.wh * 0.8 / flat, tip = Math.atan(p.w / 2 / cog) * 180 / Math.PI;
      return { total, cog, v, own, checks: [
        ['Motor strength on the slope', have >= need * 1.25, `Needs ${f(need, 2)} N·m on each wheel, has ${f(have, 2)} N·m (25% spare wanted)`, 'τ = m·g·(sin θ + Crr·cos θ)·r ÷ wheels', 'Raise the gear ratio, use a bigger motor or smaller wheels.'],
        ['Wheel grip', grip >= pull, `Needs ${f(pull, 0)} N, grip is ${f(grip, 0)} N`, 'grip = μ·m·g·cos θ × driven share', 'Drive all four wheels.'],
        ['Speed', v >= q.speed, `${f(v, 2)} m/s, needs ${q.speed} m/s`, 'v = 2π·rpm ÷ 60 ÷ gear × r', 'Lower the gear ratio or use larger wheels.'],
        ['Running time', run >= q.hours, `${f(run, 1)} h, needs ${q.hours} h`, 'hours = Wh × 0.8 ÷ average power', 'Use a larger battery, or drive slower.'],
        ['Does not tip sideways', tip >= q.tip, `Tips at ${f(tip, 0)}°, must pass ${q.tip}°`, 'angle = arctan(half width ÷ centre height)', 'Make it wider or put the load lower.'],
        ['Robot weight without load', own <= q.maxOwn, `${f(own, 1)} kg, limit ${q.maxOwn} kg`, 'sum of all parts', 'Use smaller motors, battery or frame.'],
        ['Fits the path', p.w + 0.1 <= q.gap, `${f(p.w + 0.1, 2)} m wide, path ${q.gap} m`, 'width + 0.1 m safety', 'Make it narrower.']] };
    } },
  arm: { n: 'Robot arm', i: '🦾', start: { L1: 0.4, L2: 0.35, mat: 'al', d: 0.04, t: 0.002, m1: 'm', G1: 50, m2: 's', G2: 50 },
    fields: [['L1', 'Upper arm length', 'm', 0.1, 1.5, 0.01], ['L2', 'Forearm length', 'm', 0.1, 1.5, 0.01], ['mat', 'Tube material', MATS], ['d', 'Tube diameter', 'm', 0.02, 0.2, 0.005], ['t', 'Wall thickness', 'm', 0.001, 0.01, 0.0005], ['m1', 'Shoulder motor', MOTORS], ['G1', 'Shoulder gear ratio', ': 1', 10, 200, 1], ['m2', 'Elbow motor', MOTORS], ['G2', 'Elbow gear ratio', ': 1', 10, 200, 1]],
    calc(p, q) {
      const m = A(p.mat), a = M(p.m1), b = M(p.m2), di = p.d - 2 * p.t, area = Math.PI / 4 * (p.d ** 2 - di ** 2), I = Math.PI / 64 * (p.d ** 4 - di ** 4), ml1 = area * p.L1 * m.rho, ml2 = area * p.L2 * m.rho, me = b.m + gearMass(p.G2), mh = 0.4, P = q.load + mh, L = p.L1 + p.L2;
      const t2 = g * (ml2 * p.L2 / 2 + P * p.L2), t1 = g * (ml1 * p.L1 / 2 + me * p.L1 + ml2 * (p.L1 + p.L2 / 2) + P * L), h1 = a.T * p.G1 * 0.75, h2 = b.T * p.G2 * 0.75;
      const sag = (P * g * L ** 3 / 3 + me * g * p.L1 ** 2 * (3 * L - p.L1) / 6 + (ml1 + ml2) * g * L ** 3 / 8) / (m.E * I) * 1000, stress = t1 * p.d / 2 / I, sf = m.y / stress, w1 = a.rpm / p.G1 * 6 * 0.85, own = ml1 + ml2 + me + mh + a.m + gearMass(p.G1);
      return { L, sag, own, checks: [
        ['Reach', L >= q.reach, `${f(L, 2)} m, needs ${q.reach} m`, 'reach = L₁ + L₂', 'Make a link longer.'],
        ['Shoulder torque', h1 >= t1 * 1.5, `Needs ${f(t1)} N·m, has ${f(h1)} N·m (1.5 times wanted)`, 'τ₁ = sum of every weight × its distance', 'Raise the gear ratio, use a bigger motor, or make the arm lighter.'],
        ['Elbow torque', h2 >= t2 * 1.5, `Needs ${f(t2)} N·m, has ${f(h2)} N·m (1.5 times wanted)`, 'τ₂ = (½·m·L₂ + load·L₂)·g', 'Raise the elbow gear ratio. A bigger elbow motor also loads the shoulder.'],
        ['Tip does not sag', sag <= q.sag, `${f(sag, 2)} mm, limit ${q.sag} mm`, 'δ = F·L³ ÷ (3·E·I)', 'A wider tube helps most, because I grows with diameter⁴.'],
        ['Tube is strong enough', sf >= 3, `Safety factor ${f(sf)}, needs 3`, 'σ = M·c ÷ I', 'Use a wider or thicker tube.'],
        ['Shoulder speed', w1 >= q.speed, `${f(w1, 0)}° per second, needs ${q.speed}°`, 'speed = rpm ÷ gear × 6', 'Lower the gear ratio, then check the torque again.'],
        ['Arm weight', own <= q.maxOwn, `${f(own, 1)} kg, limit ${q.maxOwn} kg`, 'sum of all parts', 'Use thinner tubes, lighter material or smaller motors.']] };
    } },
  drone: { n: 'Drone', i: '🚁', start: { D: 0.25, W: 200, arm: 0.2, wh: 60, mat: 'al' },
    fields: [['D', 'Propeller diameter', 'm', 0.1, 1, 0.01], ['W', 'Power of each motor', 'W', 50, 3000, 10], ['arm', 'Centre to motor', 'm', 0.1, 1.2, 0.01], ['wh', 'Battery', 'Wh', 20, 2000, 10], ['mat', 'Frame material', MATS]],
    calc(p, q) {
      const m = A(p.mat), frame = 0.15 + 4 * p.arm * m.rho * (0.00006 + 0.00025 * p.arm), mm = 4 * (0.02 + p.W * 0.00028 + 0.12 * p.D * p.D), mb = p.wh / WHKG, total = frame + mm + mb + q.load, own = total - q.load, rho = 1.225, disk = Math.PI * p.D ** 2 / 4, T = total * g / 4;
      const hover = 4 * T ** 1.5 / Math.sqrt(2 * rho * disk) / 0.55, max = 4 * (p.W * 0.55 * Math.sqrt(2 * rho * disk)) ** (2 / 3), tw = max / (total * g), min = p.wh * 0.8 / (hover + 10) * 60, gap = p.arm * Math.SQRT2 - p.D, span = 2 * p.arm + p.D;
      return { total, own, tw, checks: [
        ['Thrust to weight', tw >= q.tw, `${f(tw, 2)}, needs ${q.tw}`, 'T = (P·η·√(2ρA))^⅔ ÷ weight', 'Use more motor power or larger propellers.'],
        ['Flight time', min >= q.min, `${f(min, 0)} min, needs ${q.min} min`, 'P = T^1.5 ÷ √(2ρA) ÷ η', 'Larger propellers save the most power. A bigger battery also adds weight.'],
        ['Propellers do not touch', gap >= 0.02, `${f(gap * 100, 0)} cm between tips, needs 2 cm`, 'gap = arm × √2 − D', 'Make the arms longer or the propellers smaller.'],
        ['Size', span <= q.span, `${f(span, 2)} m across, limit ${q.span} m`, 'span = 2 × arm + D', 'Shorten the arms or propellers.'],
        ['Drone weight without load', own <= q.maxOwn, `${f(own, 2)} kg, limit ${q.maxOwn} kg`, 'sum of all parts', 'Use a smaller battery or a lighter frame.']] };
    } },
};
// Missions. The numbers are the customer's needs; every one can be solved, and none passes with the start values.
export const MISSIONS = [
  { id: 'r1', type: 'rover', lv: 'Easy', t: 'School helper', d: 'Carry 5 kg of books along flat corridors and up a small ramp.', q: { load: 5, slope: 6, crr: 0.015, mu: 0.6, speed: 0.9, hours: 3, tip: 25, maxOwn: 20, gap: 0.8 } },
  { id: 'r2', type: 'rover', lv: 'Medium', t: 'Hospital cart', d: 'Move 40 kg of supplies all day through narrow doors.', q: { load: 40, slope: 8, crr: 0.02, mu: 0.6, speed: 1.2, hours: 8, tip: 25, maxOwn: 32, gap: 0.7 } },
  { id: 'r3', type: 'rover', lv: 'Hard', t: 'Farm carrier', d: 'Carry 100 kg over soft soil and climb a 20° slope.', q: { load: 100, slope: 20, crr: 0.08, mu: 0.6, speed: 1, hours: 3, tip: 32, maxOwn: 65, gap: 1.2 } },
  { id: 'a1', type: 'arm', lv: 'Easy', t: 'Tea-serving arm', d: 'Lift a 0.5 kg cup across a table without shaking.', q: { load: 0.5, reach: 0.7, sag: 1, speed: 60, maxOwn: 7 } },
  { id: 'a2', type: 'arm', lv: 'Medium', t: 'Packing arm', d: 'Put 3 kg boxes on a belt, quickly and exactly.', q: { load: 3, reach: 0.95, sag: 0.8, speed: 90, maxOwn: 14 } },
  { id: 'a3', type: 'arm', lv: 'Hard', t: 'Machine loader', d: 'Load 10 kg metal parts into a machine from 1.3 m away.', q: { load: 10, reach: 1.3, sag: 0.7, speed: 75, maxOwn: 24 } },
  { id: 'd1', type: 'drone', lv: 'Easy', t: 'Camera drone', d: 'Fly a 0.3 kg camera for 25 minutes.', q: { load: 0.3, tw: 2, min: 25, span: 0.8, maxOwn: 1.2 } },
  { id: 'd2', type: 'drone', lv: 'Medium', t: 'Medicine delivery', d: 'Carry a 1 kg medicine box to a village and come back.', q: { load: 1, tw: 2, min: 35, span: 1.2, maxOwn: 3 } },
  { id: 'd3', type: 'drone', lv: 'Hard', t: 'Rescue drone', d: 'Carry 5 kg of food and water to people cut off by a flood.', q: { load: 5, tw: 2, min: 25, span: 2, maxOwn: 9 } },
];
