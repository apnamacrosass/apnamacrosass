// 3D Design Lab: the five experiments. Pure data and maths, no DOM and no 3D, so every
// formula can be tested on its own. Each compute() returns the checks a real engineer
// would make, with the numbers, plus a "state" the 3D room uses to show what happens.
// Values are typical datasheet figures, rounded; each one is named in the Learn text.

const f = (n, d = 1) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
const f0 = n => f(n, 0);

// ---------- 1. LED and resistor ----------
export const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82, 100, 120, 150, 180, 220, 270, 330, 390, 470, 560, 680, 820,
  1000, 1200, 1500, 1800, 2200, 2700, 3300, 3900, 4700, 5600, 6800, 8200, 10000];
export const LEDS = {
  red: { n: 'Red', vf: 2.0, col: '#ff3b3b' }, yellow: { n: 'Yellow', vf: 2.1, col: '#ffd21f' },
  blue: { n: 'Blue', vf: 3.0, col: '#3b82ff' }, white: { n: 'White', vf: 3.1, col: '#f4f7ff' }
};
export const ohms = r => r >= 1000 ? `${f(r / 1000, r % 1000 ? 1 : 0)} kΩ` : `${r} Ω`;
// Colour bands for a two-digit E12 value: digit, digit, multiplier, then gold (±5%).
export const BAND = ['#111111', '#7a4a1f', '#e02424', '#f97316', '#facc15', '#16a34a', '#2563eb', '#7c3aed', '#8a8f98', '#f5f5f5'];
export function bands(r) {
  let m = 0, v = r; while (v >= 100) { v /= 10; m++; }
  v = Math.round(v); return [Math.floor(v / 10), v % 10, m];
}
const nextE12 = x => E12.find(r => r >= x) || null;

// ---------- 2. Solar string ----------
export const PANEL = { w: 550, voc: 49.6, vmp: 41.7, isc: 14.0, imp: 13.2, bVoc: -0.0027, bVmp: -0.0035 };
export const INV = { vmax: 1000, mpptMin: 200, mpptMax: 850, imax: 30, kwMin: 9, kwMax: 13, rated: 10 };

// ---------- 3. Battery pack ----------
export const CELL = { v: 3.2, vmin: 2.5, vmax: 3.65, ah: 100, imax: 100 };
export const BINV = { vmin: 40, vmax: 60, needKwh: 15 };

// ---------- 4. Cable sizing ----------
export const RHO = 0.0175; // copper, ohm·mm²/m at 20 °C
// Approximate current a PVC copper cable can carry, two loaded conductors, clipped/in conduit on a wall
// (IEC 60364-5-52, method B2, 30 °C). Real installations apply further correction factors.
export const AMPACITY = { 1.5: 16.5, 2.5: 23, 4: 30, 6: 38, 10: 52, 16: 69, 25: 90, 35: 111 };
export const BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63];

// ---------- 5. Server cooling ----------
export const FANS = {
  f80: { n: '80 mm fan', q: 60, max: 12, d: 0.2 },
  f120: { n: '120 mm fan', q: 140, max: 8, d: 0.3 },
  f80hs: { n: '80 mm high-speed fan', q: 200, max: 12, d: 0.2 }
};
// Air: density 1.2 kg/m³, specific heat 1,005 J/(kg·K). ΔT = P / (ρ·cp·Q) with Q in m³/s.
export const dT = (watts, m3h) => watts / (1.2 * 1005 * (m3h / 3600));

const chk = (ok, name, calc, why = '') => ({ ok, name, calc, why });

export const EXPERIMENTS = [
  {
    id: 'led', name: 'LED and resistor', short: 'LED', col: '#ff5d5d', icon: '💡',
    learn: {
      intro: 'An LED is a diode that gives light. It needs a fixed voltage across it (the forward voltage, Vf) and it must be protected from too much current, or it burns out in a fraction of a second. A resistor in series sets the current.',
      points: [
        'The supply voltage is shared: Vf across the LED, the rest across the resistor.',
        "Ohm's law gives the current: I = (Vsupply − Vf) ÷ R.",
        'Most small indicator LEDs are rated about 20 mA continuous. 5 to 20 mA is a safe, visible range.',
        'The resistor turns its share into heat: P = I² × R. Use a resistor rated at least twice that power.',
        'Typical forward voltages: red 2.0 V, yellow 2.1 V, blue 3.0 V, white 3.1 V.'
      ],
      formulas: ['I = (Vs − Vf) ÷ R', 'P = I² × R', 'R for a target current = (Vs − Vf) ÷ I']
    },
    quiz: {
      q: 'You have a 9 V supply and a white LED (Vf 3.1 V). You want 20 mA. Which resistor is closest?',
      opts: ['About 30 Ω', 'About 300 Ω', 'About 3,000 Ω'], ok: 1,
      why: [
        '30 Ω would give (9 − 3.1) ÷ 30 = 197 mA, almost ten times too much. The LED would burn out.',
        'Right: (9 − 3.1) ÷ 0.020 = 295 Ω. The nearest standard value above it is 330 Ω, giving 17.9 mA.',
        '3,000 Ω would give only 2 mA, so the LED would be very dim. The current is too low.'
      ]
    },
    params: [
      { id: 'vs', label: 'Supply voltage', type: 'select', opts: [[3.3, '3.3 V'], [5, '5 V'], [9, '9 V'], [12, '12 V']] },
      { id: 'led', label: 'LED colour', type: 'select', opts: Object.entries(LEDS).map(([k, v]) => [k, `${v.n} (Vf ${v.vf} V)`]) },
      { id: 'r', label: 'Resistor (standard E12 values)', type: 'select', opts: E12.map(r => [r, ohms(r)]) },
      { id: 'w', label: 'Resistor power rating', type: 'select', opts: [[0.125, '⅛ W (0.125 W)'], [0.25, '¼ W (0.25 W)'], [0.5, '½ W (0.5 W)'], [1, '1 W']] }
    ],
    defaults: { vs: 5, led: 'red', r: 47, w: 0.25 },
    summary: p => `${p.vs} V supply → ${ohms(+p.r)} (${p.w} W) → ${LEDS[p.led].n.toLowerCase()} LED`,
    compute(p) {
      const vs = +p.vs, vf = LEDS[p.led].vf, R = +p.r, W = +p.w;
      const I = Math.max(0, (vs - vf) / R), mA = I * 1000, P = I * I * R;
      const checks = [chk(vs > vf, 'Supply is higher than the LED voltage', `${vs} V ${vs > vf ? '>' : '≤'} ${vf} V`,
        vs > vf ? '' : 'Below its forward voltage an LED conducts almost no current, so it stays dark.')];
      let hint = '';
      if (vs > vf) {
        const cur = `I = (${vs} − ${vf}) ÷ ${R} = ${f(mA)} mA`;
        checks.push(chk(mA >= 5, 'Bright enough: at least 5 mA', cur, mA >= 5 ? '' : 'Too little current: the LED would be very dim. Use a smaller resistor.'));
        checks.push(chk(mA <= 20 + 1e-9, 'LED current at most 20 mA', cur, mA <= 20 + 1e-9 ? '' : mA > 30 ? `${f(mA / 20)} times the rating: the LED overheats and burns out.` : 'Over the rating: very bright now, but the LED will fail early.'));
        checks.push(chk(P <= W / 2, `Resistor heat at most half its ${W} W rating`, `P = (${f(I, 4)} A)² × ${R} Ω = ${f(P, 3)} W`,
          P <= W / 2 ? '' : P > W ? 'More than its full rating: the resistor gets too hot and burns.' : 'Within the rating but with no safety margin: it runs very hot.'));
        const rIdeal = (vs - vf) / 0.015, rMin = (vs - vf) / 0.020;
        const pick = nextE12(rMin);
        if (pick) {
          const pI = (vs - vf) / pick, pP = pI * pI * pick;
          hint = `For about 15 mA you need R = (${vs} − ${vf}) ÷ 0.015 = ${f0(rIdeal)} Ω. The smallest standard value that keeps the current at or under 20 mA is ${ohms(pick)} (${f((pI) * 1000)} mA, ${f(pP, 3)} W, so a ${pP * 2 <= 0.125 ? '⅛' : pP * 2 <= 0.25 ? '¼' : pP * 2 <= 0.5 ? '½' : '1'} W resistor is enough).`;
        }
      } else hint = `Pick a supply above ${vf} V, or a red or yellow LED, which need less voltage.`;
      const pass = checks.every(c => c.ok);
      const led = vs <= vf ? 'off' : mA > 30 ? 'burn' : mA > 20 + 1e-9 ? 'over' : mA < 5 ? 'dim' : 'glow';
      return {
        pass, checks, hint,
        state: { led, bright: Math.min(1.4, mA / 15), resHeat: Math.min(1, P / W), resBurn: P > W, col: LEDS[p.led].col },
        meter: vs > vf ? `${f(mA)} mA` : '0.0 mA',
        board: [`Vs = ${vs} V   Vf = ${vf} V   R = ${ohms(R)}`, `I = (${vs} − ${vf}) ÷ ${R} = ${f(mA)} mA`, `P = I² × R = ${f(P, 3)} W  (rated ${W} W)`]
      };
    }
  },
  {
    id: 'solar', name: 'Solar string for an inverter', short: 'Solar', col: '#fbbf24', icon: '☀️',
    learn: {
      intro: 'Solar panels are joined in series (a string) to raise the voltage, and strings are joined in parallel to add current. The inverter only works inside a voltage and current window, and the panel voltage changes with temperature.',
      points: [
        `One 550 W panel: open-circuit voltage Voc ${PANEL.voc} V, working voltage Vmp ${PANEL.vmp} V, Isc ${PANEL.isc} A, Imp ${PANEL.imp} A (at 25 °C).`,
        'Series adds voltage, parallel adds current: S panels in series × P strings.',
        'Cold raises the voltage: Voc grows about 0.27 % for every °C below 25 °C. The highest voltage happens on a cold, sunny morning.',
        'Heat lowers the voltage: on a hot day the cells reach about 70 °C and Vmp drops about 0.35 % per °C above 25 °C.',
        `This 10 kW inverter: absolute maximum ${INV.vmax} V, tracking (MPPT) window ${INV.mpptMin} to ${INV.mpptMax} V, ${INV.imax} A maximum input, best with ${INV.kwMin} to ${INV.kwMax} kW of panels.`
      ],
      formulas: ['Voc(cold) = S × 49.6 × (1 + 0.0027 × (25 − Tmin))', 'Vmp(hot) = S × 41.7 × (1 − 0.0035 × 45)', 'I = P × 13.2 A,  kW = S × P × 0.55']
    },
    quiz: {
      q: 'When does a solar string reach its highest voltage?',
      opts: ['A hot summer noon', 'A cold, sunny morning', 'A cloudy evening'], ok: 1,
      why: [
        'Heat lowers panel voltage, so a hot noon gives a lower voltage, not the highest.',
        'Right: cold cells give a higher voltage, and full sun on a cold morning gives the peak. That is the case to design for.',
        'With little light the voltage and current are low, so an evening is not the worst case.'
      ]
    },
    params: [
      { id: 's', label: 'Panels in series per string (S)', type: 'range', min: 1, max: 25, step: 1, unit: '' },
      { id: 'p', label: 'Strings in parallel (P)', type: 'range', min: 1, max: 4, step: 1, unit: '' },
      { id: 't', label: 'Coldest morning at the site', type: 'range', min: -10, max: 25, step: 1, unit: ' °C' }
    ],
    defaults: { s: 25, p: 1, t: 5 },
    summary: p => `${p.s} in series × ${p.p} in parallel = ${p.s * p.p} panels, coldest ${p.t} °C`,
    compute(p) {
      const S = +p.s, P = +p.p, t = +p.t;
      const vocC = S * PANEL.voc * (1 - PANEL.bVoc * (25 - t)) , vmpH = S * PANEL.vmp * (1 + PANEL.bVmp * 45), vmp = S * PANEL.vmp;
      const amps = P * PANEL.imp, kw = S * P * PANEL.w / 1000;
      const checks = [
        chk(vocC <= INV.vmax, `Cold-morning voltage at most ${INV.vmax} V`, `${S} × 49.6 × (1 + 0.0027 × ${25 - t}) = ${f0(vocC)} V`,
          vocC <= INV.vmax ? '' : 'Over the absolute limit: the inverter input would be damaged on the first cold morning. Use fewer panels in series.'),
        chk(vmpH >= INV.mpptMin, `Hot-day voltage at least ${INV.mpptMin} V`, `${S} × 41.7 × (1 − 0.0035 × 45) = ${f0(vmpH)} V`,
          vmpH >= INV.mpptMin ? '' : 'Too low on a hot day: the inverter cannot track and stops producing. Add panels in series.'),
        chk(vmp <= INV.mpptMax, `Working voltage at most ${INV.mpptMax} V`, `${S} × 41.7 = ${f0(vmp)} V`,
          vmp <= INV.mpptMax ? '' : 'Above the tracking window: the inverter clips and wastes energy.'),
        chk(amps <= INV.imax, `Input current at most ${INV.imax} A`, `${P} × 13.2 = ${f(amps)} A`,
          amps <= INV.imax ? '' : 'Too many strings in parallel for this input. The extra current is wasted or trips the input.'),
        chk(kw >= INV.kwMin && kw <= INV.kwMax, `Panel power ${INV.kwMin} to ${INV.kwMax} kW`, `${S} × ${P} × 0.55 = ${f(kw, 2)} kW`,
          kw < INV.kwMin ? 'Too few panels: the 10 kW inverter is mostly idle.' : kw > INV.kwMax ? 'Too many panels for a 10 kW inverter: energy is clipped away every sunny day.' : '')
      ];
      const pass = checks.every(c => c.ok);
      return {
        pass, checks,
        hint: `Series sets the voltage: between ${Math.ceil(INV.mpptMin / (PANEL.vmp * (1 + PANEL.bVmp * 45)))} and ${Math.min(Math.floor(INV.vmax / (PANEL.voc * (1 - PANEL.bVoc * (25 - t)))), Math.floor(INV.mpptMax / PANEL.vmp))} panels per string work at ${t} °C. Then pick strings so S × P × 0.55 is between 9 and 13 kW.`,
        state: { over: vocC > INV.vmax, low: vmpH < INV.mpptMin, kw, out: pass ? Math.min(INV.rated, kw * 0.8) : 0 },
        meter: `${f0(vocC)} V`,
        board: [`Voc cold = ${f0(vocC)} V   (limit ${INV.vmax} V)`, `Vmp hot = ${f0(vmpH)} V   Vmp = ${f0(vmp)} V`, `I = ${f(amps)} A   Power = ${f(kw, 2)} kW`]
      };
    }
  },
  {
    id: 'battery', name: 'Battery pack for backup', short: 'Battery', col: '#22c55e', icon: '🔋',
    learn: {
      intro: 'A battery pack is many cells joined together. Series raises the voltage to what the inverter needs; parallel adds capacity and current. A battery management system (BMS) protects every cell.',
      points: [
        `One LiFePO4 cell: ${CELL.v} V nominal, empty at ${CELL.vmin} V, full at ${CELL.vmax} V, ${CELL.ah} Ah, ${CELL.imax} A maximum continuous current.`,
        'S cells in series: voltages add. P groups in parallel: amp-hours and current add.',
        `This "48 V" inverter accepts ${BINV.vmin} to ${BINV.vmax} V. The pack must stay inside that window from empty to full.`,
        'Energy (kWh) = nominal voltage × amp-hours ÷ 1,000.',
        'Current from the pack = load power ÷ pack voltage. It must not exceed what the cells can give.'
      ],
      formulas: ['V = S × 3.2 (from S × 2.5 to S × 3.65)', 'kWh = S × 3.2 × P × 100 ÷ 1000', 'I = load W ÷ (S × 3.2) ≤ P × 100 A']
    },
    quiz: {
      q: 'Two 3.2 V, 100 Ah cells are connected in parallel. What do you get?',
      opts: ['6.4 V, 100 Ah', '3.2 V, 200 Ah', '6.4 V, 200 Ah'], ok: 1,
      why: [
        'That is what two cells in series give: series adds voltage, not capacity.',
        'Right: parallel keeps the voltage and adds the capacity, so 3.2 V and 200 Ah.',
        'Joining two cells cannot double both. That would create energy from nothing.'
      ]
    },
    params: [
      { id: 's', label: 'Cells in series (S)', type: 'range', min: 1, max: 20, step: 1, unit: '' },
      { id: 'p', label: 'Groups in parallel (P)', type: 'range', min: 1, max: 6, step: 1, unit: '' },
      { id: 'load', label: 'Backup load to run', type: 'range', min: 2, max: 15, step: 1, unit: ' kW' }
    ],
    defaults: { s: 15, p: 1, load: 6 },
    summary: p => `${p.s}S${p.p}P = ${p.s * p.p} cells, load ${p.load} kW`,
    compute(p) {
      const S = +p.s, P = +p.p, L = +p.load * 1000;
      const vmax = S * CELL.vmax, vmin = S * CELL.vmin, vnom = S * CELL.v, kwh = vnom * P * CELL.ah / 1000;
      const I = L / vnom, imax = P * CELL.imax, hrs = kwh * 1000 / L;
      const checks = [
        chk(vmax <= BINV.vmax, `Full pack at most ${BINV.vmax} V`, `${S} × 3.65 = ${f(vmax, 2)} V`, vmax <= BINV.vmax ? '' : 'Too many cells in series: when full, the pack is above the inverter limit and it shuts down or is damaged.'),
        chk(vmin >= BINV.vmin, `Empty pack at least ${BINV.vmin} V`, `${S} × 2.5 = ${f(vmin, 2)} V`, vmin >= BINV.vmin ? '' : 'Too few cells in series: the inverter cuts off before the cells are empty, so part of the battery is never used.'),
        chk(kwh >= BINV.needKwh, `Stores at least ${BINV.needKwh} kWh`, `${S} × 3.2 × ${P} × 100 ÷ 1000 = ${f(kwh, 2)} kWh`, kwh >= BINV.needKwh ? '' : 'Not enough energy for the backup target. Add parallel groups.'),
        chk(I <= imax, `Current within the cells' limit`, `${f0(L)} W ÷ ${f(vnom, 1)} V = ${f0(I)} A  (limit ${P} × 100 = ${imax} A)`, I <= imax ? '' : 'The load pulls more current than the cells can safely give: they overheat and the BMS trips.')
      ];
      const pass = checks.every(c => c.ok);
      return {
        pass, checks,
        hint: 'A 48 V inverter window (40 to 60 V) fits exactly 16 cells in series: 16 × 2.5 = 40 V empty, 16 × 3.65 = 58.4 V full. Then add parallel groups until the energy and current checks pass.',
        state: { hot: I > imax, heat: Math.min(1.5, I / imax), vbad: vmax > BINV.vmax ? 'HIGH V' : vmin < BINV.vmin ? 'LOW V' : '', on: pass },
        meter: `${f(vnom, 1)} V`,
        board: [`V = ${f(vmin, 1)} to ${f(vmax, 1)} V  (nominal ${f(vnom, 1)} V)`, `Energy = ${f(kwh, 2)} kWh  →  about ${f(hrs, 1)} h at ${p.load} kW`, `I = ${f0(I)} A   limit ${imax} A`]
      };
    }
  },
  {
    id: 'cable', name: 'Cable and breaker sizing', short: 'Cable', col: '#fb923c', icon: '🔌',
    learn: {
      intro: 'A cable heats up as current flows, and a long thin cable also loses voltage on the way. The breaker protects the cable: it must trip before the cable gets dangerously hot, but not trip under the normal load.',
      points: [
        'Single-phase current: I = P ÷ 230 V (for a load like a heater or an EV charger).',
        'Each cable size can carry a limited current. Here (PVC copper on a wall, about 30 °C): 1.5 mm² 16.5 A, 2.5 mm² 23 A, 4 mm² 30 A, 6 mm² 38 A, 10 mm² 52 A, 16 mm² 69 A, 25 mm² 90 A, 35 mm² 111 A.',
        'Rule: load current ≤ breaker rating ≤ what the cable can carry.',
        'Voltage drop: the current goes out and back, so the copper length is 2 × L. Vdrop = 2 × L × I × 0.0175 ÷ A. Keep it within 3 % (6.9 V).',
        'These are simplified textbook figures. A licensed electrician applies the local wiring code for any real installation.'
      ],
      formulas: ['I = P ÷ 230', 'I ≤ breaker ≤ cable rating', 'Vdrop = 2 × L × I × 0.0175 ÷ A  ≤ 3 %']
    },
    quiz: {
      q: 'Why must the breaker be rated lower than the current the cable can carry?',
      opts: ['So the breaker trips before the cable overheats', 'So the lights are brighter', 'So less copper is needed'], ok: 0,
      why: [
        'Right: the breaker is there to protect the cable. If the breaker were bigger, the cable could overheat and start a fire before anything trips.',
        'Brightness depends on voltage at the load, not on the breaker rating.',
        'The breaker does not change how much copper you need; the load current and length do.'
      ]
    },
    params: [
      { id: 'kw', label: 'Load power', type: 'range', min: 1, max: 10, step: 0.5, unit: ' kW' },
      { id: 'len', label: 'Cable length (one way)', type: 'range', min: 5, max: 100, step: 5, unit: ' m' },
      { id: 'a', label: 'Cable size', type: 'select', opts: Object.keys(AMPACITY).map(Number).sort((a, b) => a - b).map(a => [a, `${a} mm²`]) },
      { id: 'b', label: 'Breaker rating', type: 'select', opts: BREAKERS.map(b => [b, `${b} A`]) }
    ],
    defaults: { kw: 7, len: 40, a: 2.5, b: 32 },
    summary: p => `${p.kw} kW, ${p.len} m of ${p.a} mm², ${p.b} A breaker`,
    compute(p) {
      const P = +p.kw * 1000, L = +p.len, A = +p.a, B = +p.b, amp = AMPACITY[A];
      const I = P / 230, vd = 2 * L * I * RHO / A, pct = vd / 230 * 100;
      const checks = [
        chk(I <= B, 'Breaker holds the normal load', `I = ${f0(P)} ÷ 230 = ${f(I)} A ${I <= B ? '≤' : '>'} ${B} A`, I <= B ? '' : 'The breaker trips every time the load runs. Choose a larger breaker (and a cable that can carry it).'),
        chk(B <= amp, 'Breaker protects the cable', `${B} A ${B <= amp ? '≤' : '>'} ${amp} A (${A} mm²)`, B <= amp ? '' : I > amp ? 'The cable carries more than it can take and the breaker does not trip: it overheats. Fire risk.' : 'It works today, but a fault current could overheat the cable before the breaker trips. Use a thicker cable.'),
        chk(pct <= 3, 'Voltage drop at most 3 %', `2 × ${L} × ${f(I)} × 0.0175 ÷ ${A} = ${f(vd, 2)} V = ${f(pct, 2)} %`, pct <= 3 ? '' : 'Too much voltage is lost in the cable: the load gets less power and the cable warms up. Use a thicker cable.')
      ];
      const pass = checks.every(c => c.ok);
      const okA = Object.keys(AMPACITY).map(Number).sort((a, b) => a - b).find(a => AMPACITY[a] >= Math.max(I, BREAKERS.find(b => b >= I) || 63) && 2 * L * I * RHO / a / 230 * 100 <= 3);
      return {
        pass, checks,
        hint: `Pick the breaker first: the smallest at or above ${f(I)} A is ${BREAKERS.find(b => b >= I) || 'above 63'} A. Then the cable must carry at least that and keep the drop within 3 %${okA ? `: the smallest size that does both here is ${okA} mm²` : ': no size in this list does both; shorten the run or reduce the load'}.`,
        state: { trip: I > B, hot: I > amp && B > amp ? 1 : (B > amp ? 0.35 : Math.max(0, I / amp - 0.75)), area: A, vload: 230 - vd, pct, on: I <= B },
        meter: `${f(230 - vd, 1)} V`,
        board: [`I = ${f(I)} A   breaker ${B} A   cable ${amp} A`, `Vdrop = ${f(vd, 2)} V = ${f(pct, 2)} %`, `Voltage at the load = ${f(230 - vd, 1)} V`]
      };
    }
  },
  {
    id: 'cool', name: 'GPU server cooling', short: 'Cooling', col: '#22d3ee', icon: '🌀',
    learn: {
      intro: 'Every watt a server uses ends up as heat, and the fans must carry it out in the air. The more air flows through, the less the air warms up on its way.',
      points: [
        'Heat carried by air: P = ρ × cp × Q × ΔT. With air at 1.2 kg/m³ and 1,005 J/(kg·K): ΔT ≈ 2.99 × P ÷ Q, with P in watts and Q in m³/h.',
        'Typical airflow in a server (after the resistance of the heat sinks): 80 mm fan 60 m³/h, 120 mm fan 140 m³/h, 80 mm high-speed fan 200 m³/h.',
        'The front of this chassis fits at most 8 fans of 120 mm or 12 fans of 80 mm.',
        'ASHRAE recommends inlet air of 18 to 27 °C. Keep the rise through the server within 15 °C and the outlet at most 45 °C.',
        'An 8-GPU AI server draws about 10.2 kW at full load.'
      ],
      formulas: ['ΔT ≈ 2.99 × P ÷ Q', 'Outlet = Inlet + ΔT', 'Q = fans × flow per fan']
    },
    quiz: {
      q: 'You double the airflow through a server that uses the same power. The air temperature rise…',
      opts: ['doubles', 'halves', 'stays the same'], ok: 1,
      why: [
        'More air carrying the same heat warms up less, not more.',
        'Right: ΔT = 2.99 × P ÷ Q, so twice the Q gives half the rise.',
        'The rise depends on the airflow: the same heat in twice the air means each cubic metre warms half as much.'
      ]
    },
    params: [
      { id: 'w', label: 'Server power', type: 'select', opts: [[2000, '2,000 W (CPU server)'], [5000, '5,000 W (4-GPU server)'], [10200, '10,200 W (8-GPU server)']] },
      { id: 'fan', label: 'Fan type', type: 'select', opts: Object.entries(FANS).map(([k, v]) => [k, `${v.n} (${v.q} m³/h)`]) },
      { id: 'n', label: 'Number of fans', type: 'range', min: 1, max: 12, step: 1, unit: '' },
      { id: 'tin', label: 'Inlet air temperature', type: 'range', min: 18, max: 35, step: 1, unit: ' °C' }
    ],
    defaults: { w: 10200, fan: 'f120', n: 4, tin: 25 },
    summary: p => `${f0(+p.w)} W, ${p.n} × ${FANS[p.fan].n}, inlet ${p.tin} °C`,
    compute(p) {
      const W = +p.w, F = FANS[p.fan], n = +p.n, tin = +p.tin;
      const fit = n <= F.max, Q = n * F.q, rise = dT(W, Q), tout = tin + rise;
      const checks = [
        chk(fit, `The fans fit (at most ${F.max} × ${F.n})`, `${n} ${fit ? '≤' : '>'} ${F.max}`, fit ? '' : 'There is no room for that many fans of this size on the front of the chassis.'),
        chk(tin >= 18 && tin <= 27, 'Inlet air 18 to 27 °C', `${tin} °C`, tin <= 27 ? (tin >= 18 ? '' : 'Colder than needed: wastes cooling energy.') : 'The room air is too warm for the recommended range. Fix the room cooling first.'),
        chk(rise <= 15, 'Air warms up at most 15 °C', `ΔT = 2.99 × ${f0(W)} ÷ ${f0(Q)} = ${f(rise)} °C`, rise <= 15 ? '' : 'Not enough air for this much heat: the chips throttle or shut down. Add fans or use stronger ones.'),
        chk(tout <= 45, 'Outlet at most 45 °C', `${tin} + ${f(rise)} = ${f(tout)} °C`, tout <= 45 ? '' : 'Exhaust this hot overheats the parts at the back and the rack behind.')
      ];
      const pass = checks.every(c => c.ok);
      const need = Math.ceil(W * 2.985 / 15);
      return {
        pass, checks,
        hint: `To keep ΔT within 15 °C at ${f0(W)} W you need Q ≥ 2.99 × ${f0(W)} ÷ 15 = ${f0(need)} m³/h. That is ${Math.ceil(need / 60)} × 80 mm, ${Math.ceil(need / 140)} × 120 mm or ${Math.ceil(need / 200)} × high-speed fans, and the fans must fit.`,
        state: { n: Math.min(n, F.max), d: F.d, q: Q, tout, rise, fit, on: true },
        meter: `${f(tout)} °C`,
        board: [`Q = ${n} × ${F.q} = ${f0(Q)} m³/h`, `ΔT = 2.99 × ${f0(W)} ÷ ${f0(Q)} = ${f(rise)} °C`, `Outlet = ${tin} + ${f(rise)} = ${f(tout)} °C`]
      };
    }
  }
];
