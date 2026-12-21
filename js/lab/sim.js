// Simulated operation of the campus. All values are SIMULATED for teaching, not live equipment data.
// Units: MW for power, MWh for energy, % for utilisation and charge, deg C, Tb/s for network.

const CAP = { solar: 30, wind: 12.6, battMWh: 40, battMW: 20, gridMW: 40 };
const GRID_KG_PER_KWH = 0.45; // indicative grid emission factor used for "carbon avoided"

export function createSim() {
  const s = {
    running: false, scenario: 'normal', hour: 9, day: 1,
    solar: 0, wind: 0, batt: 0, grid: 0, soc: 62, it: 0, cooling: 0, facility: 0,
    gpu: 0, cpu: 0, net: 0, inlet: 24, outlet: 38, pue: 1.2, renewShare: 0, co2: 0, renewMWh: 0, shed: 0,
    status: 'Stopped', hist: { ren: [], load: [], soc: [], temp: [] }
  };
  let windState = 0.55, last = 0;
  const listeners = new Set();
  const rnd = () => Math.random();

  function step(hours) {
    const sc = s.scenario;
    s.hour = (s.hour + hours) % 24;
    if (s.hour < hours) s.day++;
    // Generation
    const sunUp = Math.max(0, Math.sin(Math.PI * (s.hour - 6) / 12));
    let solar = CAP.solar * Math.pow(sunUp, 1.25) * (0.92 + rnd() * 0.08);
    windState = Math.min(1, Math.max(0.05, windState + (rnd() - 0.5) * 0.08 + (0.55 - windState) * 0.02));
    let wind = CAP.wind * Math.pow(windState, 1.5);
    if (sc === 'lowren') { solar *= 0.15; wind *= 0.18; }
    // Demand
    const gpuT = sc === 'highai' ? 97 : sc === 'coolopt' ? 72 : 68;
    s.gpu += (gpuT + (rnd() - 0.5) * 6 - s.gpu) * 0.25;
    s.cpu += ((sc === 'highai' ? 72 : 42) + (rnd() - 0.5) * 8 - s.cpu) * 0.25;
    const itTarget = 4.5 + 14.5 * s.gpu / 100;            // 16 racks scaled to a 19 MW campus
    s.it += (itTarget - s.it) * 0.4;
    const ambient = 16 + 12 * Math.max(0, Math.sin(Math.PI * (s.hour - 8) / 14));
    const pueBase = sc === 'coolopt' ? 1.09 : 1.17;
    s.pue = pueBase + Math.max(0, ambient - 22) * (sc === 'coolopt' ? 0.003 : 0.008) + (sc === 'highai' ? 0.02 : 0);
    s.cooling = s.it * (s.pue - 1) * 0.8;
    s.facility = s.it * s.pue;
    // Balance: renewables first, then battery, then grid
    let need = s.facility - solar - wind;
    let batt = 0, grid = 0;
    const gridOK = sc !== 'battery';
    if (need > 0) {
      const can = Math.min(CAP.battMW, (s.soc - 10) / 100 * CAP.battMWh / hours);
      batt = Math.max(0, Math.min(need, can)); need -= batt;
      if (gridOK) { grid = need; need = 0; }
    } else {
      const room = Math.min(CAP.battMW, (95 - s.soc) / 100 * CAP.battMWh / hours);
      batt = -Math.max(0, Math.min(-need, room)); need -= batt;   // negative = charging
      if (gridOK) grid = need;                                      // negative = export
      need = 0;
    }
    s.shed = Math.max(0, need);
    if (s.shed > 0) { s.it = Math.max(0, s.it - s.shed / s.pue); s.facility = s.it * s.pue; s.gpu *= 0.7; }
    s.soc = Math.min(100, Math.max(0, s.soc - batt * hours / CAP.battMWh * 100 * (batt < 0 ? 0.94 : 1)));
    s.solar = solar; s.wind = wind; s.batt = batt; s.grid = grid;
    const renUsed = Math.min(s.facility, solar + wind + Math.max(0, batt));
    s.renewShare = s.facility ? Math.min(100, renUsed / s.facility * 100) : 0;
    s.renewMWh += renUsed * hours;
    s.co2 = s.renewMWh * 1000 * GRID_KG_PER_KWH / 1000;          // tonnes
    s.net = (sc === 'highai' ? 380 : 160) * (s.gpu / 90) + rnd() * 20;
    s.inlet = (sc === 'coolopt' ? 26 : 23) + (s.gpu / 100) * 2 + (ambient - 20) * 0.05;
    s.outlet = s.inlet + 10 + s.gpu / 100 * 9;
    s.status = s.shed > 0.05 ? 'Load shedding: low-priority jobs paused'
      : sc === 'battery' ? (s.soc < 15 ? 'Island mode: battery low' : 'Island mode: grid lost, running on renewables and battery')
      : grid > 0.5 ? 'Operating: importing from grid' : grid < -0.5 ? 'Operating: exporting surplus clean power' : 'Operating normally';
    const h = s.hist;
    h.ren.push(solar + wind); h.load.push(s.facility); h.soc.push(s.soc); h.temp.push(s.outlet);
    for (const k in h) if (h[k].length > 96) h[k].shift();
  }
  function tick(now) {
    requestAnimationFrame(tick);
    if (!s.running) return;
    if (now - last < 400) return;
    last = now;
    step(0.25);                       // 15 simulated minutes per tick
    listeners.forEach(f => f(s));
  }
  requestAnimationFrame(tick);
  step(0.25);
  return {
    state: s, CAP,
    on(fn) { listeners.add(fn); fn(s); },
    start() { s.running = true; s.status = 'Starting'; listeners.forEach(f => f(s)); },
    stop() { s.running = false; s.status = 'Stopped'; listeners.forEach(f => f(s)); },
    setScenario(id) {
      s.scenario = id;
      if (id === 'battery' && s.soc < 40) s.soc = 70;
      for (let i = 0; i < 4; i++) step(0.25);
      listeners.forEach(f => f(s));
    },
    reset() { Object.assign(s, { hour: 9, day: 1, soc: 62, co2: 0, renewMWh: 0, hist: { ren: [], load: [], soc: [], temp: [] } }); step(0.25); listeners.forEach(f => f(s)); }
  };
}
