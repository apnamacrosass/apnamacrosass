// The home page: tables, quiz, notes and the first 3D views. It was written into index.html before; as a file of its own it is
// kept by the browser and does not hold up the text and the picture at the top. It needs THREE and OrbitControls, loaded before it.
{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- Process data ---------- */
const P = [
  {id:'smartphone', new:true, name:'Inside a smartphone', cat:'Consumer electronics',
   what:'A phone is a tightly packed stack: back glass and a charging coil, a battery that fills about half the inside, a small logic board carrying the system-on-chip, cameras, an aluminium frame and an OLED screen on top.',
   spec:[['Brain','A system-on-chip: CPU, GPU, AI engine and often the modem on one die'],['Battery','Lithium-ion: lithium ions shuttle between graphite and a metal-oxide layer as it charges and drains'],['Screen','OLED: every pixel makes its own light, so black pixels are simply off'],['Frame','Aluminium or titanium, machined from a solid block']],
   steps:['Exploded view of the phone','Back glass and wireless charging coil','Battery: about half the inside','Logic board with the SoC, memory and modem','Camera module','Metal frame','OLED display seals the phone','Power on'], at:[0,.12,.22,.32,.44,.54,.64,.82],
   cam:[3.4,3.6,4.2], tgt:[0,1.3,0], fit:{}, mats:[]},
  {id:'gpu-package', name:'Inside a GPU', cat:'Chip design · packaging',
   what:'An AI GPU is not one chip but a stack: a huge compute die and towers of HBM memory sit on a silicon interposer that wires them together, on a substrate with thousands of solder balls, under a metal lid.',
   spec:[['Compute die','Tens of billions of transistors in thousands of cores'],['HBM memory','DRAM dies stacked 8 to 12 high, linked by through-silicon vias'],['Interposer','A slab of silicon with very fine wiring between the dies'],['Built by','Designed by the chip company, made and packaged by a foundry such as TSMC']],
   steps:['Exploded view of the package','Substrate and solder balls connect to the board','Silicon interposer wires the dies together','GPU die and HBM stacks bond on','Data streams between memory and compute','Lid closes as a heat spreader'], at:[0,.12,.25,.38,.6,.78],
   cam:[3.4,3.2,3.8], tgt:[0,1.3,0], fit:{}, mats:[]},
  {id:'ssd', new:true, name:'Inside an SSD', cat:'Storage',
   what:'An SSD has no moving parts. A controller chip manages packages of NAND flash, where every bit is a tiny cell that traps electric charge. Modern NAND stacks more than 200 layers of cells on top of each other, like a skyscraper.',
   spec:[['Storage','NAND flash cells that keep their charge with the power off'],['Controller','A small processor that spreads writes, fixes errors and talks to the CPU'],['Speed','About 7 GB/s over PCIe 4.0, roughly 50 times a hard disk'],['Wear','Each cell survives a few thousand writes, so the controller spreads them out']],
   steps:['The M.2 circuit board','Controller: the SSD brain','DRAM cache for the address map','NAND flash packages','Inside NAND: layers of cells stacked high','Writing: charge is trapped in cells','Reading: the controller checks charge levels'], at:[0,.1,.2,.3,.44,.6,.8],
   cam:[3.6,3.4,4.4], tgt:[0,.9,0], fit:{}, mats:[]},
  {id:'build-pc', name:'Build a PC', cat:'Computer hardware',
   what:'Every laptop and desktop has the same parts: a CPU that runs instructions, RAM for running apps, an SSD for files, a GPU for graphics and AI, all joined by the motherboard and fed by a power supply.',
   spec:[['CPU','Runs the instructions of every program'],['RAM','Holds running apps; cleared at power-off'],['SSD','Keeps files when the power is off'],['GPU','Thousands of cores for graphics and AI']],
   steps:['Motherboard: everything plugs into it','CPU drops into the socket','Cooler pulls heat off the CPU','RAM: working memory','SSD: storage that survives power-off','GPU: graphics and AI maths','Power supply and case','Power on: firmware, boot loader, operating system'], at:[0,.08,.18,.28,.38,.48,.6,.8],
   cam:[4.2,3.8,4.8], tgt:[0,.9,-.3], fit:{}, mats:[]},
  {id:'quantum-computer', name:'Quantum computer', cat:'Quantum computing',
   what:'Superconducting qubits only work a hair above absolute zero, so the processor hangs at the bottom of a dilution refrigerator: a chandelier of gold plates, each colder than the one above, threaded with microwave cables.',
   spec:[['Qubit types','Superconducting, trapped ion, neutral atom, photonic'],['Coldest stage','About 0.01 K, colder than deep space'],['Strengths','Simulating molecules and materials; some problems like factoring, in theory'],['Limits','Qubits are fragile; useful machines need error correction over many physical qubits']],
   steps:['Room-temperature plate, about 300 K','Pulse-tube stage, about 4 K','Still plate, about 1 K','Cold plate, about 0.1 K','Mixing chamber, about 0.01 K','Microwave pulses drive the qubits','Shields close; the fridge stays cold for weeks'], at:[0,.13,.21,.29,.37,.47,.78],
   cam:[4.2,3.6,6.4], tgt:[0,2.7,0], fit:{}, mats:[]},
  {id:'laser-cutting', name:'Laser cutting', cat:'Thermal · cutting',
   what:'A focused fibre or CO₂ laser beam melts a narrow kerf through sheet stock while assist gas blows the melt out, tracing any 2D outline.',
   tol:'±0.1 mm', mat:'Steel, stainless and aluminium sheet up to ~25 mm, acrylic, wood', vol:'1 to 100,000 parts', cyc:'Seconds to minutes',
   steps:['Load the sheet and nest the parts','Pierce the sheet','Trace the outline with the beam','Lift out the finished part'], at:[0,.05,.08,.9],
   setup:50, unit:3, lead:3, tolmm:.1, cam:[3.4,4.4,4.4], tgt:[0,.6,0],
   fit:{prismatic:0,round:0,sheet:3,hollow:0,organic:0}, mats:['metal','plastic'], tight:false},
  {id:'waterjet-cutting', name:'Waterjet cutting', cat:'Abrasive · cutting',
   what:'Water at up to 6,000 bar, mixed with garnet grit, erodes a narrow kerf through almost any material. The cut is cold, so there is no heat-affected zone.',
   tol:'±0.1 mm', mat:'Steel, titanium, stone, glass, composites, rubber, up to ~200 mm thick', vol:'1 to 5,000 parts', cyc:'Minutes per part',
   steps:['Load the plate over the catcher tank','Pierce at low pressure','Cut the inner holes first','Cut the outer profile','Lift the part out'], at:[0,.04,.08,.5,.9],
   setup:80, unit:8, lead:3, tolmm:.1, cam:[3.4,4.6,4.6], tgt:[0,1,0],
   fit:{prismatic:1,round:0,sheet:3,hollow:0,organic:0}, mats:['metal','plastic'], tight:false},
  {id:'plasma-cutting', name:'Plasma cutting', cat:'Thermal · cutting',
   what:'An electric arc ionises compressed gas into a plasma jet hotter than 20,000 °C, melting through conductive plate fast. Edges are rougher and slightly bevelled.',
   tol:'±0.5 mm', mat:'Mild steel, stainless and aluminium plate, 1 to 50 mm', vol:'1 to 50,000 parts', cyc:'Seconds to minutes',
   steps:['Clamp the work lead to the plate','Strike the pilot arc and pierce','Cut the holes','Cut the outer profile, drop the part'], at:[0,.04,.08,.55],
   setup:40, unit:2, lead:2, tolmm:.5, cam:[3.4,4.4,4.6], tgt:[0,.7,0],
   fit:{prismatic:0,round:0,sheet:2,hollow:0,organic:0}, mats:['metal'], tight:false},
  {id:'wire-edm', name:'Wire EDM', cat:'Electrical · cutting',
   what:'A thin brass wire never touches the work. Thousands of sparks per second erode the metal under deionised water, cutting hardened steel to a few microns.',
   tol:'±0.005 mm', mat:'Any conductive metal: hardened tool steel, carbide, titanium, Inconel', vol:'1 to 500 parts', cyc:'Hours per part',
   steps:['Submerge the block in deionised water','Thread the wire through the guides','Spark-erode along the profile','Drop out the slug'], at:[0,.02,.04,.9],
   setup:200, unit:60, lead:10, tolmm:.005, cam:[2.6,3.2,4.4], tgt:[0,1,0],
   fit:{prismatic:2,round:0,sheet:1,hollow:0,organic:0}, mats:['metal'], tight:true},
  {id:'sand-casting', name:'Sand casting', cat:'Casting · metal',
   what:'Molten metal is poured into a cavity packed in sand around a pattern. Once it solidifies the sand is broken away, so every mold is used once.',
   tol:'±0.5 to 1.5 mm', mat:'Grey and ductile iron, steel, aluminium, bronze', vol:'1 to 10,000 parts', cyc:'Hours, including cooling',
   steps:['Ram sand around the pattern','Close the cope over the drag','Pour the molten metal','Let it solidify','Shake out the casting'], at:[0,.12,.25,.5,.72],
   setup:1500, unit:20, lead:20, tolmm:1, cam:[3.6,3.4,5.2], tgt:[.2,1.1,0],
   fit:{prismatic:2,round:1,sheet:0,hollow:3,organic:2}, mats:['metal'], tight:false},
  {id:'closed-die-forging', name:'Closed-die forging', cat:'Forming · metal',
   what:'A white-hot billet is hammered between shaped steel dies. The metal grain follows the outline of the part, so forgings are tougher than cast or machined parts.',
   tol:'±0.5 mm', mat:'Carbon and alloy steel, titanium, aluminium, copper', vol:'500 to millions', cyc:'Seconds per blow',
   steps:['Heat the billet to about 1,200 °C','Place it on the lower die','Hammer it into the die cavity','Trim off the flash','Cool and inspect'], at:[0,.15,.27,.74,.86],
   setup:12000, unit:6, lead:45, tolmm:.5, cam:[3.8,3,5.4], tgt:[-.4,1.3,0],
   fit:{prismatic:1,round:2,sheet:0,hollow:1,organic:1}, mats:['metal'], tight:false},
  {id:'chip-fab', name:'Chip fabrication (CPU / GPU)', cat:'Semiconductor',
   what:'CPUs and GPUs start as polished silicon wafers. Light projects circuit patterns onto every die, layer after layer, building billions of transistors. Then the wafer is cut into chips and packaged.',
   tol:'Features a few nanometres wide', mat:'Silicon, copper, cobalt, tungsten, hafnium oxide', vol:'Millions of chips', cyc:'About 3 months from wafer start to chip',
   steps:['Coat the wafer with photoresist','Expose each die with EUV light','Etch, deposit and repeat for ~80 layers','Dice the wafer into chips','Package: bond the die, fit the lid'], at:[0,.08,.45,.6,.74],
   cam:[2.6,3.4,4.2], tgt:[.7,.6,0], fit:{}, mats:[], tight:true,
   spec:[['Feature size','A few nanometres, thousands of times thinner than a hair'],['Materials','Silicon, copper, cobalt, tungsten, hafnium oxide'],['Process steps','About 1,000 per wafer'],['Time','About 3 months from wafer start to chip']]},
  {id:'gpu-server', name:'GPU server assembly', cat:'Electronics assembly',
   what:'AI servers are built by hand on ESD-safe benches: CPUs and memory go on the motherboard, eight GPU modules seat on a baseboard, cooling goes in, then every unit runs a burn-in test before it is racked.',
   tol:'Screws torqued to spec, ESD protected', mat:'Steel chassis, PCBs, copper heat sinks, thermal paste', vol:'1 to thousands of servers', cyc:'Hours per server, plus 24 to 72 h burn-in',
   steps:['Fit the motherboard and CPUs','Seat the 8 GPU modules','Add memory and cooling fans','Close the lid and run burn-in','Rack it and connect the network'], at:[0,.14,.46,.6,.8],
   cam:[5.6,5.4,5.8], tgt:[0,1.8,-1.5], fit:{}, mats:[], tight:false},
  {id:'injection-molding', name:'Injection molding', cat:'Forming · plastic',
   what:'Plastic pellets are melted in a heated barrel and forced by a screw into a steel mold, cooled and ejected, often in under a minute.',
   tol:'±0.1 mm', mat:'ABS, PP, PC, nylon, TPE, POM', vol:'1,000 to millions', cyc:'15 to 60 s',
   steps:['Clamp the mold shut','Inject the melt','Hold and cool','Open the mold','Eject the part'], at:[0,.15,.45,.7,.85],
   setup:8000, unit:.8, lead:35, tolmm:.1, cam:[1.4,4.6,7.6], tgt:[.3,1.2,0],
   fit:{prismatic:2,round:1,sheet:0,hollow:3,organic:2}, mats:['plastic'], tight:false},
  {id:'fdm-printing', name:'FDM 3D printing', cat:'Additive',
   what:'A heated nozzle extrudes thermoplastic filament and builds the part one thin layer at a time, straight from a sliced 3D model.',
   tol:'±0.2 mm', mat:'PLA, PETG, ABS, nylon, TPU, carbon-filled', vol:'1 to 100 parts', cyc:'Hours per part',
   steps:['Slice the model into layers','Heat the nozzle and bed','Extrude layer by layer','Cool and remove'], at:[0,.015,.03,.93],
   setup:0, unit:15, lead:2, tolmm:.2, cam:[3.8,3.8,5.8], tgt:[0,1.4,0],
   fit:{prismatic:2,round:1,sheet:0,hollow:2,organic:3}, mats:['plastic'], tight:false},
  {id:'press-brake', name:'Press brake bending', cat:'Forming · sheet metal',
   what:'A punch presses the sheet into a V-die. Bend angle is set by how deep the punch goes, then the metal springs back a few degrees.',
   tol:'±0.25 mm, ±0.5°', mat:'Steel, stainless, aluminium sheet', vol:'1 to 50,000 parts', cyc:'5 to 30 s per bend',
   steps:['Load the sheet against the back gauge','Bring the punch down','Air bend to depth','Retract, the metal springs back','Unload the part'], at:[0,.15,.3,.68,.82],
   setup:150, unit:4, lead:5, tolmm:.25, cam:[1.4,2.6,6.4], tgt:[0,1,0],
   fit:{prismatic:0,round:0,sheet:3,hollow:1,organic:0}, mats:['metal'], tight:false}
];

const ORDER = ['gpu-package','smartphone','chip-fab','build-pc','ssd','gpu-server','quantum-computer','laser-cutting','waterjet-cutting','plasma-cutting','wire-edm','sand-casting','closed-die-forging','injection-molding','fdm-printing','press-brake'];
P.sort((a,b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

const GLOSS = [
  ['Clock speed','How many cycles a CPU core runs per second. 4 GHz means four billion cycles a second.'],
  ['Cache','Small, very fast memory on the CPU that keeps recently used data close to the cores.'],
  ['IP address','The number that identifies a device on the internet, like a postal address for packets.'],
  ['DNS','The internet phone book that turns a name like example.com into an IP address.'],
  ['Packet','A small chunk of data, usually up to about 1,500 bytes, sent across the network on its own.'],
  ['NAND flash','Memory made of cells that trap electric charge, keeping data with the power off. Used in SSDs and phones.'],
  ['SSD controller','The processor inside an SSD that maps data to flash cells, corrects errors and spreads out wear.'],
  ['Hash','A fixed-size fingerprint of data. The same input always gives the same hash; it cannot be turned back into the input.'],
  ['Public key','The half of a key pair you can share. Others use it to encrypt for you or check your signature.'],
  ['End-to-end encryption','Only the sender and recipients hold the keys, so the service in the middle cannot read messages.'],
  ['AES','The standard cipher for scrambling data with a secret key, built into almost every CPU and phone chip.'],
  ['Trilateration','Finding a position from distances to known points, as GPS does with satellites.'],
  ['Atomic clock','A clock that counts the vibrations of atoms. GPS satellites carry several, accurate to billionths of a second.'],
  ['OLED','A screen where each pixel is a tiny light-emitting diode, so it needs no backlight.'],
  ['Transistor','A tiny electrical switch. Modern chips pack tens of billions of them; they are the 0s and 1s of computing.'],
  ['SoC','System-on-chip: CPU, GPU, AI engine, modem and more on one piece of silicon, as in every phone.'],
  ['Instruction set','The vocabulary of commands a CPU understands, such as x86-64, Arm or RISC-V.'],
  ['Process node','A foundry generation name such as 3 nm. It no longer measures one real feature, but smaller means denser.'],
  ['Tape-out','The moment a finished chip design is sent to the foundry to make masks.'],
  ['HBM','High-bandwidth memory: DRAM dies stacked vertically beside a GPU for very fast data access.'],
  ['Token','A piece of text, roughly 4 characters, that an LLM reads and writes one at a time.'],
  ['Inference','Running a trained AI model to get answers, as opposed to training it.'],
  ['Qubit','A quantum bit that can hold a blend of 0 and 1 until measured.'],
  ['Decoherence','When noise from the environment destroys the quantum state, the main enemy of quantum computers.'],
  ['Kernel','The core of an operating system that controls the CPU, memory and devices.'],
  ['System call','How an app asks the kernel to do something it cannot do itself, such as open a file.'],
  ['Kerf','The width of material a cutting process removes, about 0.1 to 0.3 mm for a laser.'],
  ['Draft angle','A slight taper on molded walls, usually 1 to 2°, so the part slides out of the mold.'],
  ['Gate','The opening where molten plastic enters the mold cavity. It leaves a small mark on the part.'],
  ['Springback','The elastic recovery of bent metal after the punch lifts. Operators overbend to compensate.'],
  ['Layer height','Thickness of each printed layer, typically 0.1 to 0.3 mm. Thinner looks better and prints slower.'],
  ['Tolerance','The allowed deviation from a nominal size, such as 20 ±0.05 mm.'],
  ['Deburring','Removing the sharp edges and small ridges that cutting leaves behind.'],
  ['Heat-affected zone','The band next to a thermal cut whose hardness and structure changed. Waterjet and wire EDM leave none.'],
  ['Dross','Re-solidified metal that clings to the bottom edge of a plasma or laser cut.'],
  ['Abrasive','Garnet grit fed into a waterjet so it can cut metal and stone, not only soft materials.'],
  ['Dielectric','The deionised water that insulates the wire EDM gap until a spark jumps it, then flushes the debris away.'],
  ['Pierce','The first hole a beam, jet or arc makes before it starts moving along the path.'],
  ['Pattern','A full-size model of the part, slightly oversize for shrinkage, that sand is packed around to form the mold.'],
  ['Cope and drag','The top and bottom halves of a sand mold flask.'],
  ['Riser','An extra reservoir of molten metal that feeds the casting as it shrinks, so no voids form.'],
  ['Flash','The thin fin of metal squeezed out between forging dies, trimmed off afterwards.'],
  ['Grain flow','The direction of the metal grain. Forging bends it along the part, which makes it stronger.'],
  ['Wafer','A thin polished disc of pure silicon, usually 300 mm across, that hundreds of chips are built on at once.'],
  ['Photolithography','Projecting a circuit pattern with light onto a light-sensitive coating, the way chips get their features.'],
  ['Die','One chip on the wafer before it is cut out and packaged.'],
  ['Parameters','The learned numbers, or weights, inside a neural network. LLMs have billions of them.'],
  ['Burn-in','Running a new server at full load for a day or more so weak parts fail at the factory, not in the data centre.'],
  ['ESD','Electrostatic discharge. A static spark you cannot feel can kill a GPU, so assemblers wear grounded wrist straps.'],
  ['Nesting','Arranging many flat parts on one sheet to waste as little material as possible.']
];

/* ---------- Static UI that does not need 3D ---------- */
$('#gloss').innerHTML = GLOSS.map(([t,d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('');

// Indicative US dollar figures.
function money(v, d = 0, approx = false) {
  return (approx ? '≈ ' : '') + '$' + v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}
const METRICS = [
  {k:'tolmm', label:'Tolerance', fmt:v=>'±'+v+' mm', low:true, note:'Tightest achievable tolerance on a typical feature. Shorter bar is more precise.'},
  {k:'setup', label:'Tooling and setup', fmt:v=>money(v,0), low:true, note:'One-off cost before the first good part: programming, fixtures, molds and dies.'},
  {k:'unit', label:'Cost per part at 1,000', fmt:v=>money(v,2), low:true, note:'Machine time and material per small part once the run is set up, excluding tooling.'},
  {k:'lead', label:'Lead time', fmt:v=>v+' days', low:true, note:'Typical working days from approved drawing to the first parts.'}
];
let metric = 0;
function drawBars(){
  const m = METRICS[metric];
  const Q = P.filter(p => p.setup != null);
  const vals = Q.map(p => p[m.k]);
  const max = Math.max(...vals), min = Math.min(...vals);
  const rows = Q.map(p => ({p, v:p[m.k]})).sort((a,b) => a.v - b.v);
  $('#bars').innerHTML = rows.map(({p,v}) => {
    const w = Math.max(2, v / max * 100);
    const out = w < 30;
    return `<div class="bar"><span class="n">${esc(p.name)}</span><div class="t"><div class="f${v===min?' best':''}" style="width:${w}%"></div><span class="v${out?' out':''}" style="${out?`left:calc(${w}% + 10px)`:''}">${esc(m.fmt(v))}</span></div></div>`;
  }).join('');
  $('#mnote').textContent = m.note + ' Red marks the best. Indicative figures for a small part.';
  document.querySelectorAll('#metrics button').forEach((b,i) => b.setAttribute('aria-pressed', i===metric));
}
$('#metrics').innerHTML = METRICS.map((m,i) => `<button type="button" data-i="${i}">${esc(m.label)}</button>`).join('');
$('#metrics').addEventListener('click', e => { const b = e.target.closest('button'); if (b){ metric = +b.dataset.i; drawBars(); } });
drawBars();

function rank(){
  const qty = Math.max(1, Math.min(1e6, parseInt($('#qty').value,10) || 1));
  const shape = $('#shape').value, mat = $('#mat').value, tight = $('#tol').value === 'tight';
  const cost = p => p.setup / qty + p.unit;
  const ok = P.filter(p => p.mats.includes(mat) && p.fit[shape] > 0);
  const minC = Math.min(...ok.map(cost));
  const scored = ok.map(p => {
    let s = p.fit[shape] * 2 + 4 * (minC / cost(p));
    const why = [];
    why.push(['', 'Possible shape', 'Good shape', 'Ideal shape'][p.fit[shape]] + ' fit');
    if (tight && !p.tight){ s -= 3; why.push('struggles to hold ±0.025 mm'); }
    else if (tight) why.push('holds tight tolerances');
    if (p.setup > 1000 && qty < 1000) why.push('tooling outweighs a small run');
    return {p, s, c:cost(p), why};
  }).sort((a,b) => b.s - a.s).slice(0,3);
  $('#rank').innerHTML = scored.length ? scored.map((r,i) =>
    `<li><span class="pos">${i+1}</span><div><b>${esc(r.p.name)}</b><small>${esc(r.why.join(' · '))}</small><button type="button" data-id="${r.p.id}">View in 3D</button></div><span class="cost">${money(r.c, r.c < 10 ? 2 : 0, true)}<small>per part</small></span></li>`
  ).join('') : '<li><span class="pos">–</span><div><b>No single process fits</b><small>Try another material or shape. Mixed routes, like a laser blank then a bend, are common.</small></div><span></span></li>';
}
$('#pform').addEventListener('input', rank);
$('#pform').addEventListener('submit', e => e.preventDefault());
$('#rank').addEventListener('click', e => {
  const b = e.target.closest('button[data-id]');
  if (b){ location.hash = b.dataset.id; $('#explorer').scrollIntoView(); }
});
rank();


const CUT = [
  ['laser-cutting','Melt and gas','25 mm','0.1 to 0.3 mm','Small','4','5','Thin sheet, fine detail'],
  ['waterjet-cutting','Abrasive erosion','200 mm','0.8 to 1.2 mm','None','3','2','Thick, heat-sensitive or non-metal'],
  ['plasma-cutting','Arc melt','50 mm','1.5 to 4 mm','Large','2','5','Thick mild steel, low cost'],
  ['wire-edm','Spark erosion','400 mm','0.2 to 0.35 mm','Very small','5','1','Hardened steel, dies, micron fits']
];
const dots = n => '<span class="dots" aria-label="'+n+' of 5">'+'●'.repeat(+n)+'<span>'+'●'.repeat(5-n)+'</span></span>';
$('#ctab').innerHTML = '<thead><tr><th>Process</th><th>How it cuts</th><th>Max thickness</th><th>Kerf width</th><th>Heat-affected zone</th><th>Precision</th><th>Speed</th><th>Best for</th></tr></thead><tbody>' +
  CUT.map(r => { const p = P.find(q => q.id === r[0]); return `<tr><th><button type="button" data-id="${r[0]}">${esc(p.name)}</button></th><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td>${esc(r[4])}</td><td>${dots(r[5])}</td><td>${dots(r[6])}</td><td>${esc(r[7])}</td></tr>`; }).join('') + '</tbody>';
$('#ctab').addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b){ location.hash = b.dataset.id; $('#explorer').scrollIntoView(); } });


/* AI chips section */
$('.die.cpu').innerHTML = '<i>core</i>'.repeat(16);
$('.die.gpu').innerHTML = Array.from({length:48*28}, (_,i) => (i % 48 < 2 || i % 48 > 45) ? '<i class="h"></i>' : '<i></i>').join('');
{
  const cc = $('#rc').getContext('2d'), gc = $('#rg').getContext('2d');
  let cd = 0, gd = 0, raf = 0;
  const ink = () => getComputedStyle(document.body).color;
  const paint = (ctx, from, to, c) => { ctx.fillStyle = c; for (let i=from;i<to;i++) ctx.fillRect(i%64, (i/64)|0, 1, 1); };
  const reset = () => { cancelAnimationFrame(raf); raf = 0; cd = gd = 0; cc.clearRect(0,0,64,64); gc.clearRect(0,0,64,64); $('#rcn').textContent = $('#rgn').textContent = '0'; $('#rrun').setAttribute('aria-pressed', false); };
  const step = () => {
    const nc = Math.min(4096, cd + 6), ng = Math.min(4096, gd + 192);
    paint(cc, cd, nc, '#ffc400'); paint(gc, gd, ng, '#3fd0c9'); cd = nc; gd = ng;
    $('#rcn').textContent = cd.toLocaleString('en-US'); $('#rgn').textContent = gd.toLocaleString('en-US');
    if (cd < 4096) raf = requestAnimationFrame(step); else { raf = 0; $('#rrun').setAttribute('aria-pressed', false); }
  };
  $('#rrun').addEventListener('click', () => { if (raf) return; if (cd >= 4096) reset(); $('#rrun').setAttribute('aria-pressed', true); raf = requestAnimationFrame(step); });
  $('#rreset').addEventListener('click', reset);
}
$('#flow').innerHTML = [
  ['Tokenise','Your text is split into tokens, word pieces of about 4 characters each.'],
  ['Embed','Each token becomes a vector of thousands of numbers.'],
  ['Attention','Each token looks back at earlier tokens to gather context.'],
  ['Matrix multiply','Dozens of layers multiply the vectors by weight matrices. This is the GPU work.'],
  ['Predict','The last layer scores every token in the vocabulary as a probability.'],
  ['Pick and repeat','One token is chosen, appended, and the loop runs again for the next one.']
].map(([t,d]) => `<li><b>${esc(t)}</b>${esc(d)}</li>`).join('');
function llm(){
  const pB = Math.max(.1, +$('#lp').value || .1), q = +$('#lq').value, bw = Math.max(1, +$('#lb').value || 1);
  const gb = pB * q, gflop = 2 * pB, tps = bw / gb, gpus = Math.ceil(gb * 1.2 / 80);
  const f = (v,d=0) => v.toLocaleString('en-US', {maximumFractionDigits:d});
  $('#kpis').innerHTML = [
    [f(gb, gb < 10 ? 1 : 0) + ' GB', 'memory for the weights alone'],
    ['≈ ' + f(tps, tps < 10 ? 1 : 0) + ' tok/s', 'best case for one request, limited by bandwidth'],
    [f(gflop, gflop < 10 ? 1 : 0) + ' GFLOP', 'compute per generated token, about 2 per parameter'],
    [gpus + (gpus === 1 ? ' GPU' : ' GPUs'), 'of 80 GB, allowing 20% for the KV cache and activations']
  ].map(([b,s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('');
}
$('#llm').addEventListener('input', llm);
$('#llm').addEventListener('submit', e => e.preventDefault());
llm();


/* Chips section */
const DFLOW = [
  ['Architecture','Pick the cores, caches, memory and power budget, and simulate them in software for months.'],
  ['RTL design','Engineers write the logic in Verilog or VHDL, the programming languages of hardware.'],
  ['Verification','Billions of simulated cycles hunt for bugs. Often more engineers verify a chip than design it.'],
  ['Synthesis','Tools turn the code into a netlist of logic gates from the foundry cell library.'],
  ['Place and route','Billions of transistors are placed and wired across more than a dozen metal layers.'],
  ['Signoff','Timing, power and manufacturability checks. Every path must finish within one clock tick.'],
  ['Tape-out','The final layout goes to the foundry. A leading-edge mask set costs many millions of dollars.'],
  ['Fabrication','Wafers go through about 1,000 steps of lithography, etching and deposition over roughly three months.','chip-fab'],
  ['Packaging','Dies are cut, tested and bonded into packages, sometimes beside stacked HBM memory.','gpu-package'],
  ['Into devices','Chips are soldered onto phone boards, laptop boards and AI servers.','build-pc']
];
const go3d = id => { location.hash = id; $('#explorer').scrollIntoView(); };
const flowHTML = rows => rows.map(([t,d,id]) => `<li><b>${esc(t)}</b>${esc(d)}${id ? `<br><button type="button" data-id="${id}">Watch in 3D</button>` : ''}</li>`).join('');
$('#dflow').innerHTML = flowHTML(DFLOW);
document.addEventListener('click', e => { const b = e.target.closest('.flow button[data-id], .qlink'); if (b) go3d(b.dataset.id); });

const SOC = [
  ['big','Performance cores','#ffc400','2 to 4 large CPU cores that run at high clock speed for bursts like opening an app or loading a web page.'],
  ['eff','Efficiency cores','#ffe07a','Small, low-power CPU cores that handle background work such as messages and music, saving battery.'],
  ['gpu','GPU','#3fd0c9','Draws the interface and games at 60 to 120 frames a second, and helps with some AI maths.'],
  ['npu','NPU','#b49cff','A matrix-maths engine for on-device AI: photo processing, voice typing, face unlock and small language models.'],
  ['isp','Image processor','#ff8f7a','Turns raw camera sensor data into a photo in real time: noise reduction, HDR merging and colour.'],
  ['modem','5G modem','#9fd8ff','Talks to cell towers over 4G and 5G. Some phones use a separate modem chip instead.'],
  ['mem','Memory controller','#c9ced3','Moves data between the chip and the LPDDR memory packaged right beside it.'],
  ['sec','Secure enclave','#e0352b','An isolated area that guards fingerprint and face data and encryption keys, out of reach of apps.'],
  ['vid','Video engine','#7fe0a0','Dedicated hardware that records and plays 4K video without draining the battery.']
];
$('#soc').innerHTML = SOC.map(([k,n,c]) => `<button type="button" data-k="${k}" style="grid-area:${k};background:${c}" aria-pressed="false">${esc(n)}</button>`).join('');
const socPick = k => { const r = SOC.find(x => x[0] === k); $('#socinfo').innerHTML = `<h3>${esc(r[1])}</h3><p>${esc(r[3])}</p>`; document.querySelectorAll('#soc button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); };
$('#soc').addEventListener('click', e => { const b = e.target.closest('button'); if (b) socPick(b.dataset.k); });
socPick('npu');

const MAKERS = [
  ['NVIDIA','GeForce and data-centre GPUs, Grace CPUs','Own GPU architecture; Arm for CPUs','Gaming PCs and laptops, AI data centres','TSMC',['pc','dc']],
  ['AMD','Ryzen and EPYC CPUs, Radeon and Instinct GPUs','x86-64','Laptops, desktops, servers, game consoles','TSMC',['pc','dc']],
  ['Intel','Core and Xeon CPUs','x86-64','Laptops, desktops, servers','Mostly its own fabs, some TSMC',['pc','dc']],
  ['Apple','A-series for iPhone and iPad, M-series for Mac','Arm','iPhone, iPad, Mac','TSMC',['phone','pc']],
  ['Qualcomm','Snapdragon','Arm','Android phones, Windows laptops','TSMC and Samsung',['phone','pc']],
  ['MediaTek','Dimensity and Helio','Arm','Android phones, tablets, Chromebooks, TVs','TSMC',['phone']],
  ['Samsung','Exynos','Arm','Galaxy phones and tablets','Samsung Foundry',['phone']],
  ['Arm','CPU core designs and the Arm instruction set, licensed to others','Arm','Inside nearly every phone','Makes no chips itself',['phone','pc','dc']],
  ['TSMC','Designs nothing: it manufactures chips others design','n/a','Chips for Apple, NVIDIA, AMD, Qualcomm and more','Its own fabs in Taiwan, the US and Japan',['phone','pc','dc']]
];
const drawMakers = f => {
  $('#ftab').innerHTML = '<thead><tr><th>Company</th><th>What it designs</th><th>Instruction set</th><th>Found in</th><th>Made by</th></tr></thead><tbody>' +
    MAKERS.filter(r => f === 'all' || r[5].includes(f)).map(r => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td>${esc(r[4])}</td></tr>`).join('') + '</tbody>';
  document.querySelectorAll('#cfilter button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
};
$('#cfilter').addEventListener('click', e => { const b = e.target.closest('button'); if (b) drawMakers(b.dataset.f); });
drawMakers('all');

/* AI: tokenizer and training */
function tokenize(){
  const t = $('#tk').value.slice(0, 600);
  const raw = t.match(/ ?[A-Za-z]+| ?\d{1,3}| ?[^\sA-Za-z\d]+|\s+/g) || [];
  const toks = [];
  raw.forEach(w => { if (w.trim().length > 6){ const lead = w[0] === ' ' ? ' ' : ''; const core = w.trim(); for (let i=0;i<core.length;i+=4) toks.push((i ? '' : lead) + core.slice(i, i+4)); } else toks.push(w); });
  const col = ['#ffc400','#3fd0c9','#b49cff','#ff8f7a','#9fd8ff','#7fe0a0'];
  const id = w => { let h = 7; for (const c of w) h = (h*31 + c.charCodeAt(0)) % 50000; return h; };
  $('#toks').innerHTML = toks.map((w,i) => `<span style="background:${col[i % col.length]}">${esc(w)}<small>${id(w)}</small></span>`).join('');
  $('#tkn').textContent = `${toks.length} tokens from ${t.length} characters. The numbers are token IDs, the only thing the model actually sees.`;
}
$('#tk').addEventListener('input', tokenize); tokenize();
$('#tflow').innerHTML = flowHTML([
  ['Collect data','Trillions of words of text and code are gathered, filtered and de-duplicated.'],
  ['Pretrain','The model learns to predict the next token, on thousands of GPUs for weeks to months.','gpu-server'],
  ['Fine-tune','Curated examples of questions and good answers teach it to follow instructions.'],
  ['Align','People rate answers and reinforcement learning nudges the model toward helpful, safe replies.'],
  ['Deploy','The finished weights run on GPU servers and answer requests token by token.']
]);

/* Quantum demo */
{
  let shots = [];
  const draw = () => {
    $('#qdots').innerHTML = shots.map(v => `<i style="background:${v ? '#b49cff' : '#3fd0c9'}">${v}</i>`).join('');
    const ones = shots.filter(Boolean).length, n = shots.length || 1;
    $('#qbars').innerHTML = [['Read 0', shots.length - ones],['Read 1', ones]].map(([l,v]) => `<div class="bar"><span class="n">${l}</span><div class="t"><div class="f" style="width:${Math.max(1, v/n*100)}%"></div><span class="v${v/n < .3 ? ' out' : ''}" style="${v/n < .3 ? `left:calc(${Math.max(1, v/n*100)}% + 10px)` : ''}">${v}</span></div></div>`).join('');
  };
  const qv = () => $('#qpv').textContent = $('#qp').value + '%';
  $('#qp').addEventListener('input', qv); qv();
  $('#qm').addEventListener('click', () => { const pr = +$('#qp').value/100; shots = Array.from({length:100}, () => Math.random() < pr ? 1 : 0); draw(); });
  $('#qc').addEventListener('click', () => { shots = []; draw(); });
  draw();
}

/* OS section */
const LAYERS = [
  ['Apps','#ffc400','Your browser, games and chat apps. They never touch hardware directly; they ask the operating system through system calls.'],
  ['Libraries and services','#ffe07a','Shared code and background services: windows and graphics, audio, networking, and app frameworks such as Cocoa, Win32 or the Android framework.'],
  ['Kernel','#3fd0c9','The core, running with full privileges. Its scheduler switches CPU cores between threads thousands of times a second, its memory manager gives every process a private address space, and its drivers speak to devices.'],
  ['Firmware','#b49cff','UEFI on PCs; Boot ROM and iBoot on Apple devices. It checks the hardware and starts the boot loader, often verifying signatures so only trusted code runs.'],
  ['Hardware','#c9ced3','CPU, memory, storage, screen and radios. Only the kernel and its drivers talk to them directly.']
];
$('#layers').innerHTML = LAYERS.map(([n,c],i) => `<button type="button" data-i="${i}" style="background:${c}" aria-pressed="false">${esc(n)}</button>`).join('');
const layPick = i => { const r = LAYERS[i]; $('#layinfo').innerHTML = `<h3>${esc(r[0])}</h3><p>${esc(r[2])}</p>`; document.querySelectorAll('#layers button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i)); };
$('#layers').addEventListener('click', e => { const b = e.target.closest('button'); if (b) layPick(+b.dataset.i); });
layPick(2);

const OS = [
  {n:'Linux', boot:[['UEFI firmware','Checks hardware, finds the boot disk.'],['GRUB','Boot loader that picks and loads the kernel.'],['Linux kernel','Starts with an initramfs, loads drivers, mounts the root file system.'],['systemd','Process 1: starts services in parallel.'],['Login','A display manager such as GDM shows the login screen.'],['Desktop','GNOME, KDE or another desktop starts.']],
   f:[['Kernel','Linux, monolithic with loadable modules'],['Made by','Linus Torvalds and thousands of contributors; distributions such as Ubuntu and Fedora'],['Source','Open source (GPL)'],['File system','ext4, Btrfs, XFS'],['Apps','.deb, .rpm, Flatpak, Snap'],['Runs on','Most servers, supercomputers, desktops, and inside Android']]},
  {n:'macOS', boot:[['Boot ROM','Built into Apple silicon; verifies the next stage.'],['iBoot','Apple boot loader; checks the signed system.'],['XNU kernel','Hybrid kernel: Mach plus BSD.'],['launchd','Process 1: starts system services.'],['loginwindow','Shows the login screen.'],['Finder and Dock','Your desktop appears.']],
   f:[['Kernel','XNU, a hybrid of Mach and BSD, in the Darwin core'],['Made by','Apple'],['Source','Darwin core is open source; the rest is proprietary'],['File system','APFS'],['Apps','.app bundles from the App Store or the web'],['Runs on','Mac only']]},
  {n:'Windows', boot:[['UEFI firmware','Secure Boot checks signatures.'],['Boot Manager','Windows Boot Manager picks the installation.'],['winload.efi','Loads the kernel and boot drivers.'],['ntoskrnl.exe','The NT kernel starts and loads drivers.'],['smss and winlogon','Session manager, then the login screen.'],['explorer.exe','Taskbar and desktop appear.']],
   f:[['Kernel','Windows NT, a hybrid kernel'],['Made by','Microsoft'],['Source','Proprietary'],['File system','NTFS'],['Apps','.exe, .msi, MSIX'],['Runs on','Most desktops and laptops, many servers']]},
  {n:'iOS', boot:[['Boot ROM','Unchangeable code in the chip; trusts only Apple signatures.'],['iBoot','Verifies and loads the kernel.'],['XNU kernel','The same kernel family as macOS.'],['launchd','Process 1: starts services.'],['SpringBoard','Draws the home screen.'],['Apps','Each app runs in its own sandbox.']],
   f:[['Kernel','XNU (Darwin), shared with macOS'],['Made by','Apple'],['Source','Proprietary'],['File system','APFS'],['Apps','Signed apps from the App Store, written in Swift'],['Runs on','iPhone (iPadOS on iPad)']]},
  {n:'Android', boot:[['Boot ROM','Chip vendor code that loads the boot loader.'],['Boot loader','Verified Boot checks the system images.'],['Linux kernel','Android uses the Linux kernel with its own additions.'],['init','Process 1: reads init.rc and starts daemons.'],['Zygote','Preloads the ART runtime; every app process is forked from it.'],['system_server and Launcher','System services start, then your home screen.']],
   f:[['Kernel','Linux'],['Made by','Google with the Android Open Source Project; phone makers add their own layers'],['Source','AOSP is open source (Apache); Google apps are proprietary'],['File system','ext4, F2FS'],['Apps','.apk and .aab, written in Kotlin or Java'],['Runs on','About seven in ten phones worldwide, tablets, TVs, cars']]}
];
$('#ostabs').innerHTML = OS.map((o,i) => `<button type="button" data-i="${i}" aria-pressed="false">${esc(o.n)}</button>`).join('');
const osPick = i => { const o = OS[i]; $('#osboot').innerHTML = flowHTML(o.boot); $('#osfacts').innerHTML = o.f.map(([a,b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join(''); document.querySelectorAll('#ostabs button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i)); };
$('#ostabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) osPick(+b.dataset.i); });
osPick(0);
$('#tapflow').innerHTML = flowHTML([
  ['Touch','The touchscreen controller reports a finger position to its driver.'],
  ['Event','The kernel passes the input event up to the system UI, which sees a tap on an icon.'],
  ['Launch','The OS creates a process. Android forks it from Zygote; iOS and macOS go through launchd; Windows calls CreateProcess; Linux forks and execs.'],
  ['Memory','The app code is mapped into a private address space; pages load from storage only when first touched.'],
  ['Schedule','The scheduler gives the app threads time on CPU cores, alongside hundreds of others.'],
  ['Draw','The app sends drawing commands to the GPU, and a new frame reaches the screen every 8 to 16 ms.']
]);
$('#ostab').innerHTML = '<thead><tr><th>System</th>' + OS[0].f.map(r => `<th>${esc(r[0])}</th>`).join('') + '</tr></thead><tbody>' + OS.map(o => `<tr><th>${esc(o.n)}</th>${o.f.map(r => `<td>${esc(r[1])}</td>`).join('')}</tr>`).join('') + '</tbody>';


/* CPU simulator */
{
  const PROG = [
    {t:'LOAD R1, 3', c:'counter = 3', x:s => { s.r[1] = 3; return ['R1']; }},
    {t:'LOAD R2, 0', c:'total = 0', x:s => { s.r[2] = 0; return ['R2']; }},
    {t:'ADD R2, R2, R1', c:'total += counter', x:s => { s.r[2] += s.r[1]; return ['R2']; }},
    {t:'SUB R1, R1, 1', c:'counter -= 1', x:s => { s.r[1] -= 1; return ['R1']; }},
    {t:'JNZ R1, 2', c:'loop if counter ≠ 0', x:s => { if (s.r[1] !== 0){ s.pc = 2; return ['PC']; } return []; }},
    {t:'STORE R2, [100]', c:'save total to RAM', x:s => { s.mem = s.r[2]; return ['RAM[100]']; }},
    {t:'HALT', c:'done', x:s => { s.halt = true; return []; }}
  ];
  const NOTE = [
    s => `Fetch: the CPU reads the instruction at address ${s.pc} from memory into the instruction register, then moves the program counter on.`,
    s => `Decode: the control unit works out that "${PROG[s.cur].t}" means: ${PROG[s.cur].c}.`,
    s => `Execute: the ALU or memory unit does the work and writes the result.`
  ];
  let S, timer = 0;
  const init = () => { S = {pc:0, cur:0, ph:-1, r:[0,0,0], mem:'—', ir:'—', cyc:0, halt:false, ch:[]}; };
  const draw = () => {
    $('#prog').innerHTML = PROG.map((p,i) => `<li class="${i === S.cur && S.ph >= 0 ? 'on' : ''}"><b>${i}</b>${esc(p.t)}<em>${esc(p.c)}</em></li>`).join('');
    $('#regs').innerHTML = [['PC',S.pc],['IR',S.ir],['R1',S.r[1]],['R2',S.r[2]],['RAM[100]',S.mem],['Cycles',S.cyc]].map(([k,v]) => `<div class="${S.ch.includes(k) ? 'ch' : ''}"><span>${k}</span><b>${esc(v)}</b></div>`).join('');
    document.querySelectorAll('#phases span').forEach((e,i) => e.classList.toggle('on', i === S.ph));
    $('#simnote').textContent = S.halt ? `Halted after ${S.cyc} cycles. RAM[100] holds ${S.mem}: 3 + 2 + 1. A real core does this billions of times a second, several instructions at once.` : S.ph < 0 ? 'Press Step to fetch the first instruction.' : NOTE[S.ph](S);
  };
  const step = () => {
    if (S.halt) return false;
    S.ph = (S.ph + 1) % 3; S.cyc++; S.ch = [];
    if (S.ph === 0){ S.cur = S.pc; S.ir = PROG[S.cur].t.split(' ')[0]; S.pc++; S.ch = ['PC','IR']; }
    else if (S.ph === 2){ S.ch = PROG[S.cur].x(S); }
    draw(); return !S.halt;
  };
  const stop = () => { clearInterval(timer); timer = 0; $('#srun').setAttribute('aria-pressed', false); $('#srun').textContent = 'Run'; };
  $('#sstep').addEventListener('click', () => { stop(); step(); });
  $('#srun').addEventListener('click', () => { if (timer) return stop(); if (S.halt) init(); $('#srun').setAttribute('aria-pressed', true); $('#srun').textContent = 'Pause'; timer = setInterval(() => { if (!step()) stop(); }, 450); });
  $('#sreset').addEventListener('click', () => { stop(); init(); draw(); });
  init(); draw();
}
{
  const LAT = [['CPU register',.3],['L1 cache',1],['L2 cache',4],['L3 cache',15],['RAM',90],['NVMe SSD read',60000],['Hard disk seek',8e6],['Packet across an ocean and back',1.5e8]];
  const fmtT = ns => ns < 1000 ? ns + ' ns' : ns < 1e6 ? ns/1e3 + ' µs' : ns/1e6 + ' ms';
  const human = ns => { const s = ns/.3; return s < 60 ? Math.round(s) + ' s' : s < 3600 ? Math.round(s/60) + ' min' : s < 86400 ? Math.round(s/3600) + ' h' : s < 86400*60 ? Math.round(s/86400) + ' days' : s < 86400*730 ? Math.round(s/86400/30) + ' months' : Math.round(s/86400/365) + ' years'; };
  const lo = Math.log10(.15), hi = Math.log10(2e8);
  $('#lat').innerHTML = LAT.map(([n,ns]) => `<div class="row"><span>${esc(n)}</span><div class="t"><div class="f" style="width:${Math.max(2,(Math.log10(ns)-lo)/(hi-lo)*100)}%"></div></div><span class="h">${fmtT(ns)} · ${human(ns)}</span></div>`).join('');
}
/* Internet */
{
  const HOPS = [['You','Phone or laptop',0],['Wi-Fi','Home router',3],['ISP','Your provider',8],['IX','Internet exchange',12],['Cable','Undersea fibre',55],['CDN','Data centre',8]];
  $('#route').innerHTML = HOPS.map(([a,b],i) => (i ? '<div class="link"></div>' : '') + `<div class="node"><i>${esc(a)}</i>${esc(b)}<small>${i ? '+' + HOPS[i][2] + ' ms' : 'start'}</small></div>`).join('');
  let busy = false;
  $('#nsend').addEventListener('click', () => {
    if (busy) return; busy = true;
    const nodes = [...document.querySelectorAll('#route .node')], links = [...document.querySelectorAll('#route .link')];
    nodes.forEach(n => n.classList.remove('hit')); links.forEach(l => l.classList.remove('hit'));
    let i = 0, ms = 0;
    const tick = () => {
      nodes[i].classList.add('hit'); if (i) links[i-1].classList.add('hit');
      ms += HOPS[i][2]; $('#nms').textContent = `One way: ${ms} ms` + (i === HOPS.length-1 ? ` · round trip about ${ms*2} ms` : '');
      if (++i < HOPS.length) setTimeout(tick, 380); else busy = false;
    };
    tick();
  });
}
$('#webflow').innerHTML = flowHTML([
  ['Type the address','The browser checks its cache first, in case it already has the page.'],
  ['DNS lookup','A DNS resolver turns the name into an IP address, the server number.'],
  ['Handshakes','TCP opens a connection; TLS agrees on encryption keys, giving you HTTPS.'],
  ['Request','The browser sends an HTTP request, split into packets of about 1,500 bytes.'],
  ['Routing','Routers forward each packet hop by hop toward the server, sometimes by different paths.'],
  ['Response','A server, often a nearby CDN copy, sends back HTML, images and code.'],
  ['Render','The browser builds the page from HTML, styles it with CSS and runs the JavaScript.']
]);

const store = {
  get(k, d){ try { const v = localStorage.getItem('it3d-'+k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem('it3d-'+k, JSON.stringify(v)); } catch(e){} }
};
let seen = new Set(store.get('seen', []).filter(id => P.some(p => p.id === id)));
$('#tabs').innerHTML = P.map(p => `<button role="tab" type="button" id="tab-${p.id}" data-id="${p.id}" aria-selected="false" class="${seen.has(p.id) ? 'seen' : ''}">${esc(p.name)}<span class="tk" aria-label=", explored">✓</span>${p.new && !seen.has(p.id) ? '<span class="nw">New</span>' : ''}</button>`).join('');
function renderXP(){
  const last = P.find(p => p.id === store.get('last', ''));
  const q = store.get('quiz', {});
  const done = q.date === dayKey() ? (q.ans || []).filter(a => a != null).length : 0;
  $('#xp').innerHTML = `<span class="meter" aria-hidden="true"><i style="width:${Math.round(seen.size / P.length * 100)}%"></i></span>
    <span>Explored <b>${seen.size}</b> of ${P.length} 3D models</span>
    ${last && last !== curModel() ? `<button type="button" data-go="${last.id}">Continue: ${esc(last.name)}</button>` : ''}
    ${(() => { const nx = P.find(p => !seen.has(p.id) && p !== curModel()); return nx ? `<button type="button" data-go="${nx.id}">Next unexplored: ${esc(nx.name)}</button>` : ''; })()}
    <a href="#quiz">Today's quiz: ${done}/5</a>`;
}
let curModelId = '';
const curModel = () => P.find(p => p.id === curModelId);
function markSeen(id){
  curModelId = id;
  store.set('last', id);
  if (!seen.has(id)){
    seen.add(id); store.set('seen', [...seen]);
    const b = $('#tab-'+id); if (b){ b.classList.add('seen'); const n = b.querySelector('.nw'); if (n) n.remove(); }
  }
  renderXP();
}
$('#xp').addEventListener('click', e => { const b = e.target.closest('button[data-go]'); if (b) location.hash = b.dataset.go; });
const startId = () => { const h = location.hash.slice(1); return P.some(p => p.id === h) ? h : (store.get('last', '') || ''); };

function panel(p){
  $('#panel').innerHTML = `<span class="cat">${esc(p.cat)}</span><h3>${esc(p.name)}</h3><p>${esc(p.what)}</p>
  <dl class="specs">${(p.spec || [['Tolerance',p.tol],['Materials',p.mat],['Best volume',p.vol],['Cycle time',p.cyc]]).map(([a,b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
  <ol class="steps" id="steps">${p.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
  <span class="note">Steps light up as the model runs. Figures are typical, not guaranteed.</span>`;
}


/* ---------- security ---------- */
$('#e2eflow').innerHTML = flowHTML([
  ['Key pairs','Each phone makes a private key that never leaves it, and a public key it can share.'],
  ['Swap public keys','Phones exchange public keys through the server. Public keys are safe to share.'],
  ['Shared secret','Each phone combines its private key with the other public key. Both get the same secret; the server cannot.'],
  ['Encrypt','Your phone encrypts the message with AES using a key made from that secret.'],
  ['Relay','The server stores and forwards only scrambled bytes plus the minimum needed to deliver them.'],
  ['Decrypt','The recipient phone uses the same secret to turn the bytes back into your message.'],
  ['Ratchet','Keys change with every message, so a stolen key cannot unlock older messages.']
]);
const sub = window.crypto && crypto.subtle;
const hexOf = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2,'0')).join('');
async function sha(t){ return hexOf(await sub.digest('SHA-256', new TextEncoder().encode(t))); }
async function hashDemo(){
  if (!sub){ $('#hah').textContent = 'This browser does not allow the crypto API here.'; return; }
  const a = await sha($('#ha').value), b = await sha($('#hb').value);
  let d = 0;
  const bits = (x,y) => { let n = 0; for (let i=0;i<x.length;i+=2){ let v = parseInt(x.substr(i,2),16) ^ parseInt(y.substr(i,2),16); while (v){ n += v & 1; v >>= 1; } } return n; };
  $('#hah').textContent = a;
  $('#hbh').innerHTML = [...b].map((c,i) => c !== a[i] ? (d++, `<span class="d">${c}</span>`) : c).join('');
  const nb = bits(a,b);
  $('#hdiff').textContent = a === b ? 'Same text, same fingerprint.' : `${nb} of 256 bits differ (${Math.round(nb/2.56)}%). Changed characters are marked in B.`;
}
$('#ha').addEventListener('input', hashDemo); $('#hb').addEventListener('input', hashDemo);
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
$('#enc').addEventListener('click', async () => {
  if (!sub){ $('#ect').textContent = 'This browser does not allow the crypto API here.'; return; }
  const key = await sub.generateKey({name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await sub.encrypt({name:'AES-GCM', iv}, key, new TextEncoder().encode($('#em').value));
  $('#ect').textContent = b64(ct);
  const pt = await sub.decrypt({name:'AES-GCM', iv}, key, ct);
  $('#ept').textContent = new TextDecoder().decode(pt);
});
hashDemo();

/* ---------- GPS ---------- */
{
  const clamp = (v,a,b) => Math.min(b, Math.max(a, v));
  const svg = $('#gmap'), NS = 'http://www.w3.org/2000/svg';
  const SAT = [[80,40],[520,60],[300,20]], C = 299792.458;
  let me = [260,250];
  const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  svg.append(el('rect',{x:0,y:300,width:600,height:80,fill:'#2b3a2f'}));
  for (let x=0;x<=600;x+=50) svg.append(el('line',{x1:x,y1:0,x2:x,y2:380,stroke:'#2a2f35','stroke-width':1}));
  for (let y=0;y<=380;y+=50) svg.append(el('line',{x1:0,y1:y,x2:600,y2:y,stroke:'#2a2f35','stroke-width':1}));
  const colors = ['#ffc400','#3fd0c9','#ff7a6e'];
  const rings = SAT.map((_,i) => { const c = el('circle',{fill:'none',stroke:colors[i],'stroke-width':2,'stroke-dasharray':'6 5',opacity:.9}); svg.append(c); return c; });
  SAT.forEach(([x,y],i) => { const g = el('g',{}); g.append(el('rect',{x:x-9,y:y-7,width:18,height:14,rx:2,fill:colors[i]}), el('rect',{x:x-26,y:y-3,width:14,height:6,fill:'#8fa3c0'}), el('rect',{x:x+12,y:y-3,width:14,height:6,fill:'#8fa3c0'})); const t = el('text',{x:x,y:y+26,'text-anchor':'middle',fill:'#e8e6df','font-size':13,'font-weight':700}); t.textContent = 'Sat ' + (i+1); g.append(t); svg.append(g); });
  const dot = el('circle',{r:8,fill:'#fff',stroke:'#e0352b','stroke-width':4}); svg.append(dot);
  const KM = 10; // km per svg unit, added to orbit height
  const H = 20200;
  function draw(){
    const err = $('#gerr').checked ? .0000001 * C : 0; // km
    dot.setAttribute('cx', me[0]); dot.setAttribute('cy', me[1]);
    let rows = '';
    SAT.forEach(([x,y],i) => {
      const d = Math.hypot(me[0]-x, me[1]-y), km = H + d*KM, ms = km / C * 1000;
      rings[i].setAttribute('cx', x); rings[i].setAttribute('cy', y); rings[i].setAttribute('r', d + (err ? (i === 1 ? 26 : 26) : 0));
      rows += `<div><span style="color:${colors[i]};font-weight:700">Sat ${i+1}</span><span>signal took <b>${(ms + (err ? .0001 : 0)).toFixed(4)} ms</b></span><span><b>${Math.round(km + err).toLocaleString('en')} km</b></span></div>`;
    });
    $('#gread').innerHTML = rows;
    $('#gnote').textContent = err
      ? 'A clock error of only 0.1 microseconds adds about 30 m to every distance, so the circles no longer meet at one point. A fourth satellite lets the phone solve for its own clock error.'
      : 'All three circles cross at exactly one point: you. Each microsecond of timing error would move that point by 300 metres.';
  }
  const setFrom = e => { const r = svg.getBoundingClientRect(); me = [clamp((e.clientX - r.left) / r.width * 600, 10, 590), clamp((e.clientY - r.top) / r.height * 380, 110, 370)]; draw(); };
  let drag = false;
  svg.addEventListener('pointerdown', e => { drag = true; svg.setPointerCapture(e.pointerId); setFrom(e); });
  svg.addEventListener('pointermove', e => { if (drag) setFrom(e); });
  svg.addEventListener('pointerup', () => drag = false);
  svg.addEventListener('keydown', e => { const k = {ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,-15],ArrowDown:[0,15]}[e.key]; if (!k) return; e.preventDefault(); me = [clamp(me[0]+k[0],10,590), clamp(me[1]+k[1],110,370)]; draw(); });
  $('#gerr').addEventListener('change', draw);
  draw();
}

/* ---------- daily quiz ---------- */
function dayKey(d = new Date()){ return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
const QB = [
 ["What does a GPU have far more of than a CPU?", ["Simple cores that do math in parallel","A faster clock speed","A bigger instruction set","More cache per core"], "A CPU has a few powerful cores; a GPU has thousands of simple ones working at once.", "ai"],
 ["Which light do the most advanced chip fabs print patterns with?", ["Extreme ultraviolet, 13.5 nm","Infrared","A green visible laser","Microwaves"], "EUV light is short enough to print features only a few nanometres wide.", "chip-fab"],
 ["In an LLM, what is a token?", ["A chunk of text, often part of a word","A password","A single GPU core","A training image"], "Text is split into tokens; the model reads and writes one token at a time.", "ai"],
 ["Which part of an operating system talks directly to the hardware?", ["The kernel","The app store","The file manager","The web browser"], "Apps ask the kernel; the kernel drives the CPU, memory, storage and devices.", "os"],
 ["What makes a qubit different from a normal bit?", ["It can hold a superposition of 0 and 1 until measured","It is always faster","It stores 8 values at once","It only works with light"], "Measuring a qubit gives 0 or 1 with probabilities set by its state.", "quantum"],
 ["Roughly how long does a CPU wait for data from RAM?", ["About 100 nanoseconds","About 1 second","About 1 millisecond","About 1 picosecond"], "That is around 300 times slower than reading a register.", "cpu"],
 ["What does DNS do?", ["Turns a name like example.com into an IP address","Encrypts your traffic","Speeds up Wi-Fi","Stores cookies"], "DNS is the phone book of the internet.", "internet"],
 ["How does most data travel between continents?", ["Undersea fibre cables","Satellites","Radio towers","Copper phone lines"], "Over 95% of traffic between continents goes through fibre on the sea floor.", "internet"],
 ["What is HBM, sitting next to a data-centre GPU?", ["Stacked high-bandwidth memory","A heat sink","A power supply","A network card"], "HBM stacks DRAM dies to feed the GPU terabytes per second.", "gpu-package"],
 ["What is a system-on-chip (SoC)?", ["CPU, GPU, AI engine and more on one die","A cooling system","A phone operating system","A type of battery"], "Phones and many laptops run on one SoC instead of separate chips.", "chips"],
 ["Which instruction set do almost all phones use?", ["Arm","x86","PowerPC","MIPS"], "Arm cores power nearly every smartphone and Apple silicon Macs.", "chips"],
 ["Why can an OLED screen show true black?", ["Each pixel makes its own light, so black pixels are off","It has a black filter","The backlight dims","The glass is tinted"], "No backlight means black pixels simply switch off.", "smartphone"],
 ["In a CPU, what does the program counter hold?", ["The address of the next instruction","How many programs are open","The clock speed","The chip temperature"], "Fetch reads the instruction at the program counter, then moves it on.", "cpu"],
 ["Why do most quantum computers run colder than outer space?", ["To stop qubits losing their state","To save power","To make wires shorter","To stop dust"], "Heat and noise cause decoherence, which wipes out the quantum state.", "quantum-computer"],
 ["What does tape-out mean in chip design?", ["The finished design is sent to the fab","The chip is packaged","A chip failed testing","Old chips are recycled"], "After tape-out, masks are made and wafers start through the fab.", "chips"],
 ["About how much memory do the weights of a 70-billion-parameter model need at 16-bit?", ["About 140 GB","About 14 GB","About 1.4 TB","About 7 GB"], "70 billion parameters x 2 bytes each = 140 GB, before the KV cache.", "ai"],
 ["What does an LLM do at every step?", ["Predicts the next token","Searches the web","Copies an answer from a database","Runs a SQL query"], "It repeats next-token prediction until the answer is done.", "ai"],
 ["Which of these does NOT run on the Linux kernel?", ["iOS","Android","ChromeOS","Most web servers"], "iOS uses Apple's XNU kernel, shared with macOS.", "os"],
 ["What is a system call?", ["An app asking the kernel to do something, like read a file","A phone restarting","A call to another phone","An app update"], "System calls are the doorway between apps and the kernel.", "os"],
 ["What is a silicon wafer?", ["A thin disc of pure silicon holding hundreds of chips","A battery cell","A chip package","A cooling plate"], "A 300 mm wafer is cut into individual dies after the fab.", "chip-fab"],
 ["What does a CPU cache do?", ["Keeps recently used data right next to the cores","Stores your files","Cools the chip","Connects to Wi-Fi"], "Cache hides the long wait for RAM.", "cpu"],
 ["Why are GPUs so good at AI?", ["AI is mostly huge matrix maths that runs in parallel","GPUs have more storage","GPUs run Windows","GPUs are quantum"], "Thousands of cores multiply and add at the same time.", "ai"],
 ["Which cutting process uses electric sparks from a thin wire?", ["Wire EDM","Waterjet","Plasma","Laser"], "Sparks erode the metal; the wire never touches the part.", "wire-edm"],
 ["In sand casting, what is the riser for?", ["Feeding extra metal as the casting shrinks","Venting steam","Lifting the mould","Decoration"], "Metal shrinks as it cools; the riser tops it up.", "sand-casting"],
 ["What does a CDN do?", ["Keeps copies of content close to users","Encrypts passwords","Replaces DNS","Shows adverts"], "A nearby copy cuts the round trip from 150 ms to a few ms.", "internet"],
 ["What is a packet?", ["A small chunk of data with an address","A whole file","A network cable","A router"], "Data is cut into packets that travel and are put back together.", "internet"],
 ["What does a transistor do in a chip?", ["Acts as a tiny on-off switch","Stores electrical power","Gives off light","Cools the chip"], "Billions of switches make up every logic gate and memory cell.", "chips"],
 ["Where does an SSD store your data?", ["In NAND flash cells that trap electric charge","On a spinning magnetic disc","In the CPU cache","In the RAM"], "Trapped charge stays put with the power off, so files survive.", "ssd"],
 ["Why does an SSD controller spread writes across the whole drive?", ["Each flash cell wears out after a few thousand writes","To make the drive louder","To save electricity","To encrypt the data"], "This is called wear levelling; it makes the drive last for years.", "ssd"],
 ["What happens to a SHA-256 hash if you change one letter of the input?", ["About half of it changes","Only one character changes","Nothing changes","It gets longer"], "This avalanche effect makes hashes useful as fingerprints.", "security"],
 ["With end-to-end encryption, who can read your messages?", ["Only the sender and the recipients","The app company","Your internet provider","Anyone on the same Wi-Fi"], "The keys live only on the devices at each end.", "security"],
 ["How does GPS work out how far away a satellite is?", ["By timing how long its signal takes to arrive","By measuring signal brightness","By asking the satellite","By the size of the satellite in the sky"], "Delay x speed of light = distance.", "gps"],
 ["Why does a GPS receiver need at least four satellites?", ["Three for position and one to correct its own clock","One for each direction","Satellites take turns","To save battery"], "A phone clock is not atomic, so a fourth signal solves for the clock error.", "gps"],
 ["What does the clock speed of a CPU measure?", ["Cycles per second, in GHz","The time of day","Battery life","Screen refresh"], "A 4 GHz core ticks 4 billion times a second.", "cpu"]
];
function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(a, r){ a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function todaySet(){
  const k = dayKey(); let h = 2166136261; for (const c of k){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  const r = rng(h);
  return shuffle(QB.map((_, i) => i), r).slice(0, 5).map(i => ({ i, order: shuffle([0,1,2,3], r) }));
}
let QZ = null;
function quizState(){
  const k = dayKey(); let q = store.get('quiz', {});
  if (q.date !== k) q = { date: k, ans: [null,null,null,null,null] };
  return q;
}
function streak(){ return store.get('streak', { n: 0, best: 0, last: '' }); }
function untilMidnight(){ const n = new Date(), m = new Date(n); m.setHours(24,0,0,0); const mins = Math.ceil((m - n) / 60000); return Math.floor(mins/60) + ' h ' + (mins % 60) + ' min'; }
function linkFor(id){
  const p = P.find(x => x.id === id);
  return p ? `<button type="button" data-go3d="${id}">See it in 3D: ${esc(p.name)}</button>` : `<a href="#${id}">Learn how it works</a>`;
}
function renderQuiz(){
  if (!QZ || QZ.date !== dayKey()) QZ = { date: dayKey(), set: todaySet() };
  const q = quizState(), st = streak();
  const answered = q.ans.filter(a => a != null).length, score = q.ans.filter((a, j) => a === 0 && a != null).length;
  const yest = dayKey(new Date(Date.now() - 864e5));
  const live = st.last === dayKey() || st.last === yest ? st.n : 0;
  $('#qhead').innerHTML = `<div class="qstat"><span>Today</span><b>${answered}/5</b></div>
    <div class="qstat"><span>Score</span><b>${score}</b></div>
    <div class="qstat"><span>Day streak</span><b>${live}</b></div>
    <div class="qstat"><span>Best streak</span><b>${st.best}</b></div>`;
  $('#qgrid').innerHTML = QZ.set.map((it, n) => {
    const [qq, opts, ex, link] = QB[it.i], a = q.ans[n];
    return `<div class="qcard"><span class="qn">Question ${n+1}</span><h3>${esc(qq)}</h3>
      <div class="qopts" role="group" aria-label="Answers to question ${n+1}">${it.order.map(o => {
        const cls = a == null ? '' : o === 0 ? 'ok' : o === a ? 'bad' : '';
        return `<button type="button" data-q="${n}" data-o="${o}" class="${cls}" ${a != null ? 'disabled' : ''}>${esc(opts[o])}</button>`;
      }).join('')}</div>
      ${a != null ? `<p class="qexp" role="status"><b>${a === 0 ? 'Correct.' : 'Not quite.'}</b> ${esc(ex)} ${linkFor(link)}</p>` : ''}</div>`;
  }).join('');
  $('#qdone').innerHTML = answered === 5
    ? `<b>Done for today: ${score}/5.</b> <span>New questions in ${untilMidnight()}.</span> <button type="button" class="btnx" id="qshare">Share my score</button> <span id="qshmsg" role="status"></span>`
    : `<span>New questions in ${untilMidnight()}.</span>`;
  renderXP();
}
$('#qgrid').addEventListener('click', e => {
  const g = e.target.closest('button[data-go3d]'); if (g){ go3d(g.dataset.go3d); return; }
  const b = e.target.closest('button[data-q]'); if (!b || b.disabled) return;
  const q = quizState(), n = +b.dataset.q; if (q.ans[n] != null) return;
  q.ans[n] = +b.dataset.o; store.set('quiz', q);
  if (q.ans.every(a => a != null)){
    const st = streak(), k = dayKey(), yest = dayKey(new Date(Date.now() - 864e5));
    if (st.last !== k){ st.n = st.last === yest ? st.n + 1 : 1; st.last = k; st.best = Math.max(st.best || 0, st.n); store.set('streak', st); }
  }
  renderQuiz();
  const card = $('#qgrid').children[n]; if (card) card.querySelector('.qexp a, .qexp button')?.focus({preventScroll:true});
});
$('#qdone').addEventListener('click', async e => {
  if (!e.target.closest('#qshare')) return;
  const q = quizState(), score = q.ans.filter(a => a === 0).length, st = streak();
  const txt = `ApNamaCroSasS daily quiz ${q.date}: ${score}/5. Day streak: ${st.n}. Can you beat it?`;
  const msg = $('#qshmsg');
  try {
    if (navigator.share){ await navigator.share({ text: txt }); msg.textContent = ''; return; }
    await navigator.clipboard.writeText(txt); msg.textContent = 'Copied. Paste it anywhere.';
  } catch(err){ msg.textContent = txt; }
});
setInterval(() => { if (QZ && QZ.date !== dayKey()) renderQuiz(); else { const d = $('#qdone span:not(#qshmsg)'); if (d && /New questions/.test(d.textContent)) d.textContent = 'New questions in ' + untilMidnight() + '.'; } }, 30000);
renderQuiz();

/* ---------- 3D ---------- */
if (!window.THREE || !THREE.OrbitControls){
  $('#load').textContent = 'The 3D engine could not load. The process details still work.';
  let cur = P[0];
  const pick = id => { cur = P.find(p => p.id === id) || P[0]; panel(cur); markSeen(cur.id); document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.id === cur.id)); };
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) location.hash = b.dataset.id; });
  addEventListener('hashchange', () => pick(location.hash.slice(1)));
  pick(startId());
} else {
const T = THREE;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const M = (c, o={}) => new T.MeshStandardMaterial(Object.assign({color:c, metalness:.25, roughness:.6}, o));
const mats = {
  steel:M(0x9aa3ab,{metalness:.7,roughness:.32}), dark:M(0x363c43,{roughness:.8}), yel:M(0xffc400,{roughness:.5}),
  red:M(0xe0352b), alu:M(0xd3d8dc,{metalness:.55,roughness:.35}), aluF:M(0xd3d8dc,{metalness:.55,roughness:.35,flatShading:true}),
  blue:M(0x2a9fd0,{roughness:.45,side:T.DoubleSide}), glass:M(0xaab3bb,{metalness:.5,roughness:.3,transparent:true,opacity:.3,depthWrite:false}),
  bright:M(0xe9edf0,{metalness:.8,roughness:.2})
};
const shadow = o => { o.traverse(c => { if (c.isMesh){ c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w,h,d,m,x=0,y=0,z=0) => { const o = new T.Mesh(new T.BoxGeometry(w,h,d), m); o.position.set(x,y,z); return o; };
const cyl = (rt,rb,h,m,s=24,x=0,y=0,z=0) => { const o = new T.Mesh(new T.CylinderGeometry(rt,rb,h,s), m); o.position.set(x,y,z); return o; };
const clamp = (v,a=0,b=1) => Math.min(b, Math.max(a, v));
const seg = (p,a,b) => clamp((p-a)/(b-a));
const ease = t => t*t*(3-2*t);
const lerp = (a,b,t) => a + (b-a)*t;

/* Path helper: list of [x,z] -> position at s in [0,1] */
function pathOf(pts){
  const L=[0];
  for (let i=1;i<pts.length;i++) L.push(L[i-1] + Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]));
  const tot = L[L.length-1];
  return s => {
    const d = clamp(s)*tot; let i = 1;
    while (i < L.length-1 && L[i] < d) i++;
    const t = (d - L[i-1]) / ((L[i]-L[i-1]) || 1);
    return [lerp(pts[i-1][0], pts[i][0], t), lerp(pts[i-1][1], pts[i][1], t)];
  };
}


/* Generic 2D profile cutter: waterjet, plasma, wire EDM */
function profileCut(o){
  const g = new T.Group();
  o.bed(g);
  const top = o.y0 + o.t;
  g.add(box(o.pw, o.t, o.pd, o.pm, 0, o.y0 + o.t/2, 0));
  const home = [-o.pw/2 + .2, -o.pd/2 - .2];
  const seq = [{x:home[0], z:home[1], cut:false, ci:0, pi:0}];
  o.contours.forEach((c,ci) => c.forEach((pt,pi) => seq.push({x:pt[0], z:pt[1], cut:pi > 0, ci, pi})));
  const L = [0];
  for (let i=1;i<seq.length;i++) L.push(L[i-1] + (seq[i].cut ? 1 : .35) * Math.hypot(seq[i].x-seq[i-1].x, seq[i].z-seq[i-1].z));
  const tot = L[L.length-1];
  const lines = o.contours.map(c => { const l = new T.Line(new T.BufferGeometry().setFromPoints(c.map(([x,z]) => new T.Vector3(x, top+.004, z))), new T.LineBasicMaterial({color:o.kerf})); l.geometry.setDrawRange(0,0); g.add(l); return l; });
  const sh = new T.Shape(), outer = o.contours[o.contours.length-1];
  outer.forEach(([x,z],i) => i ? sh.lineTo(x,-z) : sh.moveTo(x,-z));
  o.contours.slice(0,-1).forEach(c => { const h = new T.Path(); c.forEach(([x,z],i) => i ? h.lineTo(x,-z) : h.moveTo(x,-z)); sh.holes.push(h); });
  const part = new T.Mesh(new T.ExtrudeGeometry(sh, {depth:o.t+.01, bevelEnabled:false}), o.partMat || mats.bright);
  part.rotation.x = -Math.PI/2; part.position.y = o.y0 - .005; g.add(part);
  if (o.gantry !== false){
    const gy = top + 1.1, gx = o.pw/2 + .3, gantry = new T.Group();
    gantry.add(box(.25,gy,.3,mats.dark,-gx,gy/2,0), box(.25,gy,.3,mats.dark,gx,gy/2,0), box(gx*2+.3,.22,.32,mats.yel,0,gy,0));
    g.add(gantry); o.gantryObj = gantry;
  }
  const head = new T.Group(); const beam = o.head(head, top); g.add(head);
  const NP = o.np || 90, sp = new Float32Array(NP*3), vel = new Float32Array(NP*3), life = new Float32Array(NP);
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp,3));
  g.add(new T.Points(sg, new T.PointsMaterial({color:o.pc, size:o.ps || .05, transparent:true, opacity:.9})));
  const last = seq[seq.length-1];
  return {g, dur:o.dur, update(p,dt){
    let x, z, cutting = false, ci = -1, pi = 0, f = 0;
    if (p < .02){ x = home[0]; z = home[1]; }
    else if (p <= .9){
      const d = seg(p,.02,.9)*tot; let i = 1;
      while (i < L.length-1 && L[i] < d) i++;
      f = (d - L[i-1]) / ((L[i]-L[i-1]) || 1);
      x = lerp(seq[i-1].x, seq[i].x, f); z = lerp(seq[i-1].z, seq[i].z, f);
      cutting = seq[i].cut; ci = seq[i].ci; pi = seq[i].pi;
    } else { const t = ease(seg(p,.9,.96)); x = lerp(last.x, home[0], t); z = lerp(last.z, home[1], t); }
    lines.forEach((l,k) => {
      const n = o.contours[k].length;
      l.geometry.setDrawRange(0, p > .9 ? n : k < ci ? n : k === ci ? (cutting ? pi + 1 : 0) : 0);
    });
    if (p > .9) lines.forEach(l => l.geometry.setDrawRange(0, 1e6));
    head.position.set(x, 0, z);
    if (o.gantryObj) o.gantryObj.position.z = z;
    if (o.follow) o.follow(x, z);
    beam.visible = cutting;
    part.visible = p > .9;
    part.position.y = o.y0 - .005 + (o.drop ? -o.t*1.2 : .5) * ease(seg(p,.92,1));
    for (let i=0;i<NP;i++){
      life[i] -= dt;
      if (life[i] <= 0 && cutting && dt > 0 && Math.random() < .5){
        const s0 = o.spawn(x, z, top);
        life[i] = s0[6];
        sp[i*3]=s0[0]; sp[i*3+1]=s0[1]; sp[i*3+2]=s0[2]; vel[i*3]=s0[3]; vel[i*3+1]=s0[4]; vel[i*3+2]=s0[5];
      }
      if (life[i] > 0){ vel[i*3+1] -= (o.grav ?? 7)*dt; sp[i*3]+=vel[i*3]*dt; sp[i*3+1]+=vel[i*3+1]*dt; sp[i*3+2]+=vel[i*3+2]*dt; }
      else sp[i*3+1] = -50;
    }
    sg.attributes.position.needsUpdate = true;
  }};
}
const circ = (cx,cz,r,n=64,a0=0) => Array.from({length:n+1}, (_,i) => { const a = a0 + i/n*Math.PI*2; return [cx + r*Math.cos(a), cz + r*Math.sin(a)]; });
const rrect = (w,h,r,n=8) => { const pts = []; const cs = [[w/2-r,h/2-r,0],[-w/2+r,h/2-r,1],[-w/2+r,-h/2+r,2],[w/2-r,-h/2+r,3]];
  cs.forEach(([cx,cz,q]) => { for (let i=0;i<=n;i++){ const a = (q + i/n)*Math.PI/2; pts.push([cx + r*Math.cos(a), cz + r*Math.sin(a)]); } });
  pts.push(pts[0]); return pts; };
const rnd = (a,b) => a + Math.random()*(b-a);
const water = new T.MeshStandardMaterial({color:0x3a8fc0, transparent:true, opacity:.28, roughness:.15, metalness:.1, depthWrite:false});

const BUILD = {
'smartphone'(){
  const g = new T.Group();
  const W = 1.6, D = 3.3, glassM = M(0x2b3340,{metalness:.3,roughness:.15}), copper = M(0xc98a4a,{metalness:.8,roughness:.3});
  const parts = [];
  const add = (o, yf, a, b) => { g.add(o); parts.push({o, yf, ye: .4 + parts.length*.5, a, b}); return o; };
  add(box(W,.04,D,glassM), .2, .12, .19);
  const coil = new T.Mesh(new T.TorusGeometry(.42,.05,8,40), copper); coil.rotation.x = Math.PI/2; add(coil, .25, .14, .21);
  const bat = new T.Group(); bat.add(box(1.3,.07,1.9,M(0x3a3f45,{roughness:.6})), box(1.31,.005,1.2,M(0xffc400),0,.04,0)); bat.position.z = -.45; add(bat, .27, .22, .29);
  const lb = new T.Group(); lb.add(box(1.3,.03,.9,M(0x1f7a4a,{roughness:.6}),0,0,0), box(.38,.04,.38,M(0x34386a,{metalness:.6,roughness:.3}),.25,.03,.05), box(.25,.035,.3,mats.dark,-.15,.03,-.18), box(.2,.03,.2,mats.steel,-.4,.03,.25));
  lb.position.z = 1.05; add(lb, .26, .32, .39);
  const cam = new T.Group(); cam.add(box(.6,.1,.6,mats.dark));
  for (const [x,z] of [[-.13,-.13],[.13,-.13],[-.13,.13]]){ const l = cyl(.1,.1,.12,M(0x111111,{metalness:.9,roughness:.1}),24,x,-.02,z); cam.add(l); }
  cam.position.set(-.35,0,1.2); add(cam, .26, .44, .5);
  const fr = new T.Group(); const al = M(0xb9c0c7,{metalness:.85,roughness:.3});
  fr.add(box(W+.06,.16,.04,al,0,0,D/2+.02), box(W+.06,.16,.04,al,0,0,-D/2-.02), box(.04,.16,D,al,W/2+.02,0,0), box(.04,.16,D,al,-W/2-.02,0,0));
  add(fr, .28, .54, .61);
  const scrM = new T.MeshBasicMaterial({color:0x07090c}), disp = new T.Group();
  disp.add(box(W,.03,D,M(0x0b0d10,{roughness:.1,metalness:.2})), box(W-.08,.005,D-.1,scrM,0,.018,0));
  add(disp, .36, .64, .72);
  const sc = new T.Color();
  return {g, dur:16, update(p){
    parts.forEach(({o,yf,ye,a,b}) => o.position.y = lerp(ye, yf, ease(seg(p,a,b))));
    const on = seg(p,.82,.9);
    if (on <= 0) scrM.color.setHex(0x07090c); else { sc.setHSL(.58 + .25*Math.sin(p*20), .75, .15 + .4*on); scrM.color.copy(sc); }
  }};
},
'ssd'(){
  const g = new T.Group();
  const pcb = box(3.2,.05,.9,M(0x1b4d3a,{roughness:.6})); g.add(pcb);
  const gold = M(0xd8b24a,{metalness:.9,roughness:.25});
  for (let i=0;i<14;i++) pcb.add(box(.1,.01,.12,gold,1.45,.03,-.38+i*.058));
  const ctl = box(.45,.05,.45,M(0x34386a,{metalness:.6,roughness:.3}),0,0,0);
  const dram = box(.35,.04,.25,mats.dark,0,0,0);
  const nands = [-.15,.6,1.35].slice(0,2).map(() => box(.6,.06,.6,M(0x2a2e33,{roughness:.45}),0,0,0));
  const parts = [[ctl,1.05,0,.1,.17],[dram,.5,0,.2,.27],[nands[0],-.3,0,.3,.36],[nands[1],-1.05,0,.34,.4]];
  parts.forEach(([o,x]) => { o.position.x = x; g.add(o); });
  pcb.position.y = .5;
  // NAND close-up stack
  const L = 8, N = 6, cellG = new T.BoxGeometry(.16,.08,.16), cellM = new T.MeshStandardMaterial({color:0x7a8794, roughness:.5, metalness:.3});
  const cells = new T.InstancedMesh(cellG, cellM, L*N*N), m4 = new T.Matrix4(), col = new T.Color();
  const stack = new T.Group(); stack.add(cells); stack.position.set(0,1.1,-1.6);
  const layerM = M(0x4a5560,{transparent:true,opacity:.35,depthWrite:false});
  const plates = [];
  for (let l=0;l<L;l++){ const pl = box(1.35,.02,1.35,layerM,0,l*.14-.05,0); stack.add(pl); plates.push(pl); }
  g.add(stack);
  const bits = Array.from({length:L*N*N}, (_,i) => (Math.sin(i*12.9898)*43758.5453 % 1 + 1) % 1 > .5);
  for (let i=0;i<L*N*N;i++) cells.setColorAt(i, col.setHex(0x7a8794));
  return {g, dur:18, update(p){
    pcb.position.y = lerp(1.6,.03,ease(seg(p,0,.08)));
    parts.forEach(([o,x,_,a,b]) => o.position.y = lerp(2,.08,ease(seg(p,a,b))));
    const sp = seg(p,.44,.58);
    stack.visible = p >= .44;
    const shown = Math.ceil(sp*L);
    let i = 0;
    for (let l=0;l<L;l++) for (let a=0;a<N;a++) for (let b=0;b<N;b++){
      const vis = l < shown, y = vis ? l*.14 : -50;
      cells.setMatrixAt(i, m4.makeTranslation(-.5+a*.2, y, -.5+b*.2));
      const w = seg(p,.6 + l*.02,.66 + l*.02), on = bits[i] && w > 0;
      let c = 0x7a8794;
      if (on) c = 0xffc400;
      if (p >= .8 && on){ const scan = Math.floor(seg(p,.8,.98)*N); c = a === scan ? 0x3fd0c9 : 0xffc400; }
      cells.setColorAt(i, col.setHex(c));
      i++;
    }
    plates.forEach((pl,l) => pl.visible = l < shown);
    cells.instanceMatrix.needsUpdate = true; if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
  }};
},
'gpu-package'(){
  const g = new T.Group();
  const gold = M(0xd8b24a,{metalness:.9,roughness:.25}), siM = M(0x8f9db3,{metalness:.7,roughness:.25}), dieM = M(0x34386a,{metalness:.6,roughness:.3}), hbmM = M(0x6b7380,{metalness:.6,roughness:.35});
  const n = 12, balls = new T.InstancedMesh(new T.SphereGeometry(.06,10,8), gold, n*n), m4 = new T.Matrix4();
  for (let i=0;i<n;i++) for (let j=0;j<n;j++) balls.setMatrixAt(i*n+j, m4.makeTranslation(-1.1+i*.2, 0, -1.1+j*.2));
  balls.position.y = .36; g.add(balls);
  const sub = box(2.5,.12,2.5,M(0x1f7a4a,{roughness:.6})), inter = box(2,.05,1.6,siM);
  const die = new T.Group(); die.add(box(.95,.07,1.15,dieM));
  const sm = new T.InstancedMesh(new T.BoxGeometry(.085,.012,.085), new T.MeshStandardMaterial({color:0x8a5cff, emissive:0x2a1a66}), 80);
  for (let i=0;i<8;i++) for (let j=0;j<10;j++) sm.setMatrixAt(i*10+j, m4.makeTranslation(-.385+i*.11, .04, -.495+j*.11));
  die.add(sm);
  const stacks = [];
  for (const x of [-.74,.74]) for (const z of [-.52,0,.52]){ const st = []; for (let k=0;k<8;k++){ const l = box(.34,.028,.42,hbmM); l.position.set(x,0,z); g.add(l); st.push(l); } stacks.push({x,z,st}); }
  const lid = new T.Group(); lid.add(box(2.4,.06,2.4,mats.bright,0,.27,0), box(2.4,.24,.08,mats.bright,0,.12,1.16), box(2.4,.24,.08,mats.bright,0,.12,-1.16), box(.08,.24,2.4,mats.bright,1.16,.12,0), box(.08,.24,2.4,mats.bright,-1.16,.12,0));
  g.add(sub, inter, die, lid);
  const pm = new T.MeshBasicMaterial({color:0x3fd0c9}), pulses = Array.from({length:18}, () => { const q = new T.Mesh(new T.SphereGeometry(.035,8,6), pm); g.add(q); return q; });
  const land = (o, ye, yf, a, b) => { o.position.y = lerp(ye, yf, ease(seg(p0,a,b))); };
  let p0 = 0;
  return {g, dur:16, update(p){
    p0 = p;
    land(sub, 1.1, .48, .12, .2); land(inter, 1.7, .565, .25, .32); land(die, 2.3, .625, .38, .45);
    stacks.forEach(({st}) => st.forEach((l,k) => land(l, 2.7 + k*.12, .605 + k*.031, .45 + k*.017, .5 + k*.017)));
    land(lid, 3.4, .54, .78, .88);
    const on = p >= .6 && p < .82;
    pulses.forEach((q,i) => { q.visible = on; if (!on) return; const s = stacks[i % 6], f = ((p - .6)/.22*5 + i/18) % 1; q.position.set(lerp(s.x, (i%3-1)*.25, f), .72, lerp(s.z, s.z*.6, f)); });
    sm.material.emissive.setHex(on ? 0x5a3acc : 0x2a1a66);
  }};
},
'build-pc'(){
  const g = new T.Group();
  g.add(box(4.4,.2,3.4,mats.dark,0,.1,0));
  const mb = box(2.4,.05,2.6,M(0x1b4d3a,{roughness:.6}),-.3,.225,-.2); g.add(mb, box(.55,.03,.55,mats.steel,-.6,.26,-.75));
  for (const z of [.25,.6]) g.add(box(2,.04,.1,mats.dark,-.3,.27,z));
  const cpu = box(.45,.04,.45,mats.bright,-.6,.29,-.75); g.add(cpu);
  const cooler = new T.Group(); cooler.add(box(.5,.08,.5,M(0xc98a4a,{metalness:.8,roughness:.3}),0,0,0), box(.6,.7,.42,mats.alu,0,.42,0));
  const cfan = cyl(.26,.26,.06,mats.dark,24,0,.42,.25); cfan.rotation.x = Math.PI/2; cooler.add(cfan, box(.04,.5,.02,mats.steel,0,.42,.29));
  cooler.position.set(-.6,.35,-.75); g.add(cooler);
  const rgb = new T.MeshBasicMaterial({color:0x444444});
  const rams = [.0,.12].map(x => { const r = new T.Group(); r.add(box(.05,.34,1.1,mats.dark,0,0,0), box(.055,.04,1.1,rgb,0,.18,0)); r.position.set(x,.42,-.6); g.add(r); return r; });
  const ssd = box(.22,.025,.75,mats.dark,-1.1,.26,.0); g.add(ssd);
  const gpu = new T.Group(); gpu.add(box(2.1,.5,.26,mats.dark,0,0,0), box(2.1,.04,.27,rgb,0,.25,0));
  const gfans = [-.55,.55].map(x => { const f = cyl(.2,.2,.04,mats.steel,6,x,0,.14); f.rotation.x = Math.PI/2; gpu.add(f); return f; });
  gpu.position.set(-.3,.55,.45); g.add(gpu);
  const psu = box(.9,.55,.9,mats.dark,1.55,.48,.9); g.add(psu);
  const caseM = new T.MeshStandardMaterial({color:0x9fb4c8, transparent:true, opacity:.16, roughness:.1, metalness:.2, depthWrite:false});
  const shell = box(4,1.6,3,caseM,0,1,0); g.add(shell);
  const mon = new T.Group(); const screenM = new T.MeshBasicMaterial({color:0x111418});
  mon.add(box(2.2,1.3,.08,mats.dark,0,0,0), box(.2,.8,.2,mats.dark,0,-.9,-.1), box(2.06,1.16,.01,screenM,0,0,.045));
  mon.position.set(0,2.3,-2.2); g.add(mon);
  const sc = new T.Color();
  return {g, dur:20, update(p,dt){
    const pl = (o, a, b, y0, y1) => { o.visible = p >= a - .02; o.position.y = lerp(y1, y0, ease(seg(p,a,b))); };
    pl(cpu, .08, .14, .29, 1.6); pl(cooler, .18, .25, .35, 2);
    rams.forEach((r,i) => pl(r, .28+i*.04, .33+i*.04, .42, 1.8));
    ssd.visible = p >= .38; ssd.position.z = lerp(1.6, 0, ease(seg(p,.38,.44)));
    pl(gpu, .48, .56, .55, 2.2);
    psu.visible = p >= .6; psu.position.x = lerp(3.4, 1.55, ease(seg(p,.6,.66)));
    shell.visible = p >= .68; shell.position.y = lerp(3.2, 1, ease(seg(p,.68,.78)));
    const on = p >= .8;
    cfan.rotation.y += on ? dt*30 : 0; gfans.forEach(f => f.rotation.y += on ? dt*25 : 0);
    if (on){ sc.setHSL((p*3) % 1, .9, .55); rgb.color.copy(sc); } else rgb.color.setHex(0x444444);
    const boot = seg(p,.82,.95);
    screenM.color.setHex(!on ? 0x111418 : boot < .3 ? 0x1a1a1a : boot < .6 ? 0x203a6b : 0xffc400);
  }};
},
'quantum-computer'(){
  const g = new T.Group();
  g.add(box(3.2,.14,3.2,mats.dark,0,4.75,0));
  const ys = [4.25,3.55,2.85,2.2,1.6], rs = [1.3,1.15,1,.85,.7], warm = new T.Color(0xd8a84a), icy = new T.Color(0xa8dcff);
  const plates = ys.map((y,k) => { const m = M(0xd8a84a,{metalness:.9,roughness:.25}); g.add(cyl(rs[k],rs[k],.07,m,48,0,y,0)); return m; });
  const rodM = mats.bright;
  for (let k=0;k<ys.length;k++){ const top = k ? ys[k-1] : 4.7, r = rs[k]*.8; for (let a=0;a<4;a++){ const an = a*Math.PI/2 + Math.PI/4; g.add(cyl(.03,.03,top-ys[k],rodM,8,r*Math.cos(an),(top+ys[k])/2,r*Math.sin(an))); } }
  g.add(cyl(.12,.12,.5,M(0xd8a84a,{metalness:.9,roughness:.25}),24,0,1.32,0), box(.42,.28,.42,M(0xd8a84a,{metalness:.9,roughness:.25}),0,.94,0), box(.34,.34,.02,M(0x34386a,{metalness:.5,roughness:.3}),0,.94,.22));
  const qm = new T.MeshStandardMaterial({color:0x3fd0c9, emissive:0x0a3a38});
  for (let i=0;i<4;i++) for (let j=0;j<4;j++) g.add(box(.045,.045,.01,qm,-.105+i*.07,.835+j*.07,.235));
  const curves = [];
  for (let c=0;c<6;c++){
    const a0 = c/6*Math.PI*2, pts = [new T.Vector3(.45*Math.cos(a0),4.75,.45*Math.sin(a0))];
    ys.forEach((y,k) => { const a = a0 + k*.35, r = .45 - k*.05; pts.push(new T.Vector3(r*Math.cos(a), y, r*Math.sin(a))); pts.push(new T.Vector3(r*Math.cos(a+.15)*1.05, y-.3, r*Math.sin(a+.15)*1.05)); });
    pts.push(new T.Vector3(.1*Math.cos(a0), 1.1, .2));
    const cv = new T.CatmullRomCurve3(pts); curves.push(cv);
    g.add(new T.Mesh(new T.TubeGeometry(cv, 120, .018, 6, false), M(0xc98a4a,{metalness:.8,roughness:.35})));
  }
  const pm = new T.MeshBasicMaterial({color:0x8a5cff}), pulses = Array.from({length:12}, () => { const q = new T.Mesh(new T.SphereGeometry(.045,8,6), pm); g.add(q); return q; });
  const shM = new T.MeshStandardMaterial({color:0xc9ced3, metalness:.6, roughness:.3, transparent:true, opacity:.22, side:T.DoubleSide, depthWrite:false});
  const shields = [[1.42,ys[0]-.05,3.9],[1.27,ys[1]-.05,3.15],[1.12,ys[3]-.05,1.6]].map(([r,y,h]) => { const geo = new T.CylinderGeometry(r,r,h,48,1,true); geo.translate(0,-h/2,0); const m = new T.Mesh(geo, shM); m.position.y = y; g.add(m); return m; });
  return {g, dur:20, update(p){
    plates.forEach((m,k) => m.color.copy(warm).lerp(icy, ease(seg(p,.05+k*.08,.13+k*.08))));
    const on = p >= .47 && p < .8;
    pulses.forEach((q,i) => { q.visible = on; if (on) q.position.copy(curves[i % 6].getPointAt(((p-.47)/.33*3 + i/12) % 1)); });
    qm.emissive.setHex(on ? (Math.sin(p*300) > 0 ? 0x3fd0c9 : 0x147a76) : 0x0a3a38);
    shields.forEach((m,i) => { const t = ease(seg(p,.8+i*.04,.88+i*.04)); m.visible = t > 0; m.scale.y = Math.max(.001, t); });
  }};
},
'laser-cutting'(){
  const g = new T.Group();
  g.add(box(5,.5,3.6,mats.dark,0,.25,0));
  for (let i=-4;i<=4;i++) g.add(box(.05,.05,3.4,mats.steel,i*.5,.52,0));
  g.add(box(4.4,.05,3.2,mats.steel,0,.575,0));
  const N=480, pts=[];
  for (let j=0;j<=N;j++){ const t=j/N*Math.PI*2, r=1+.13*Math.tanh(5*Math.sin(10*t)); pts.push([r*Math.cos(t), r*Math.sin(t)]); }
  const line = new T.Line(new T.BufferGeometry().setFromPoints(pts.map(([x,z]) => new T.Vector3(x,.605,z))), new T.LineBasicMaterial({color:0x111111}));
  const glow = new T.Line(line.geometry, new T.LineBasicMaterial({color:0xff7a1a}));
  glow.position.y = .002;
  g.add(line, glow);
  const sh = new T.Shape(); pts.forEach(([x,z],i) => i ? sh.lineTo(x,-z) : sh.moveTo(x,-z));
  const hole = new T.Path(); hole.absarc(0,0,.3,0,Math.PI*2,true); sh.holes.push(hole);
  const part = new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false}), mats.bright);
  part.rotation.x = -Math.PI/2; part.position.y = .55; g.add(part);
  const gantry = new T.Group();
  gantry.add(box(.25,1.3,.3,mats.dark,-2.45,1,0), box(.25,1.3,.3,mats.dark,2.45,1,0), box(5.1,.22,.32,mats.yel,0,1.7,0));
  g.add(gantry);
  const head = new T.Group();
  head.add(box(.34,.5,.34,mats.dark,0,1.4,0), cyl(.04,.13,.4,mats.steel,16,0,.95,0));
  const beam = new T.Mesh(new T.CylinderGeometry(.018,.018,.16,8), new T.MeshBasicMaterial({color:0xff3b1f}));
  beam.position.y = .68; head.add(beam); g.add(head);
  const NP = 90, sp = new Float32Array(NP*3), vel = new Float32Array(NP*3), life = new Float32Array(NP);
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp,3));
  const sparks = new T.Points(sg, new T.PointsMaterial({color:0xffb347, size:.05}));
  g.add(sparks);
  const home = [-2,-1.4], start = pts[0];
  return {g, dur:14, update(p,dt){
    const s = seg(p,.08,.9);
    let x,z;
    if (p < .08){ const t = ease(seg(p,0,.06)); x = lerp(home[0],start[0],t); z = lerp(home[1],start[1],t); }
    else if (p <= .9){ const i = s*N, j = Math.floor(i), f = i-j, a = pts[j], b = pts[Math.min(N,j+1)]; x = lerp(a[0],b[0],f); z = lerp(a[1],b[1],f); }
    else { const t = ease(seg(p,.9,.96)); x = lerp(start[0],home[0],t); z = lerp(start[1],home[1],t); }
    head.position.set(x,0,z); gantry.position.z = z;
    const cutting = p >= .06 && p <= .9;
    beam.visible = cutting;
    const n = p < .08 ? 0 : p <= .9 ? Math.floor(s*N)+1 : N+1;
    line.geometry.setDrawRange(0, n);
    glow.visible = cutting;
    part.visible = p > .9;
    part.position.y = .55 + .45*ease(seg(p,.92,1));
    for (let i=0;i<NP;i++){
      life[i] -= dt;
      if (life[i] <= 0 && cutting && dt > 0 && Math.random() < .5){
        life[i] = .25 + Math.random()*.35;
        sp[i*3]=x; sp[i*3+1]=.62; sp[i*3+2]=z;
        vel[i*3]=(Math.random()-.5)*2.4; vel[i*3+1]=.6+Math.random()*1.6; vel[i*3+2]=(Math.random()-.5)*2.4;
      }
      if (life[i] > 0){ vel[i*3+1] -= 7*dt; sp[i*3]+=vel[i*3]*dt; sp[i*3+1]+=vel[i*3+1]*dt; sp[i*3+2]+=vel[i*3+2]*dt; }
      else sp[i*3+1] = -50;
    }
    sg.attributes.position.needsUpdate = true;
  }};
},
'waterjet-cutting'(){
  return profileCut({dur:16, pw:4.2, pd:3, t:.14, y0:1.02, pm:mats.steel, kerf:0x1a1a1a,
    contours:[circ(0,0,.32,48), circ(.72,0,.1,24), circ(0,.72,.1,24), circ(-.72,0,.1,24), circ(0,-.72,.1,24), circ(0,0,1.05,96)],
    bed(g){ g.add(box(5,.15,3.8,mats.dark,0,.075,0), box(5,.9,.12,mats.dark,0,.5,1.84), box(5,.9,.12,mats.dark,0,.5,-1.84), box(.12,.9,3.8,mats.dark,2.44,.5,0), box(.12,.9,3.8,mats.dark,-2.44,.5,0));
      g.add(box(4.76,.7,3.56,water,0,.5,0)); for (let i=-4;i<=4;i++) g.add(box(.04,.18,3.4,mats.steel,i*.5,.93,0)); },
    head(h,top){ h.add(box(.34,.4,.34,mats.dark,0,top+.95,0), cyl(.05,.05,.55,mats.bright,12,0,top+.5,0), cyl(.06,.03,.12,mats.yel,12,0,top+.18,0));
      const b = new T.Mesh(new T.CylinderGeometry(.02,.03,top-.75+.12,8), new T.MeshBasicMaterial({color:0xcfefff, transparent:true, opacity:.85}));
      b.position.y = (top+.12 + .75)/2; h.add(b); return b; },
    pc:0xe8f6ff, ps:.045, grav:5,
    spawn:(x,z,top) => [x+rnd(-.05,.05), top+.02, z+rnd(-.05,.05), rnd(-.8,.8), rnd(.4,1.4), rnd(-.8,.8), rnd(.15,.35)]});
},
'plasma-cutting'(){
  const glow = new T.MeshBasicMaterial({color:0xb9f0ff});
  return profileCut({dur:12, pw:4.2, pd:3, t:.12, y0:.62, pm:M(0x5d6670,{metalness:.6,roughness:.5}), kerf:0x0d0d0d, partMat:M(0x7b858f,{metalness:.6,roughness:.45}), drop:true,
    contours:[circ(-.85,0,.2,32), circ(.85,0,.2,32), rrect(.5,.5,.08,4), rrect(2.6,1.6,.3,8)],
    bed(g){ g.add(box(5,.5,3.6,mats.dark,0,.25,0)); for (let i=-8;i<=8;i++) g.add(box(.03,.12,3.4,mats.steel,i*.27,.56,0)); g.add(box(.3,.2,.3,mats.red,2.2,.72,1.5)); },
    head(h,top){ h.add(box(.3,.35,.3,mats.dark,0,top+.95,0), cyl(.09,.09,.6,mats.dark,16,0,top+.5,0), cyl(.05,.09,.12,M(0xb87333,{metalness:.8,roughness:.3}),16,0,top+.14,0));
      const b = new T.Mesh(new T.CylinderGeometry(.03,.05,.26,10), glow); b.position.y = top - .02; h.add(b); return b; },
    pc:0xffa53d, ps:.055, grav:6, np:120,
    spawn:(x,z,top) => Math.random() < .75 ? [x, top-.14, z, rnd(-.6,.6), rnd(-2.2,-.6), rnd(-.6,.6), rnd(.2,.4)] : [x, top+.02, z, rnd(-1.4,1.4), rnd(.3,1.4), rnd(-1.4,1.4), rnd(.15,.3)]});
},
'wire-edm'(){
  const brass = new T.MeshBasicMaterial({color:0xd8b24a});
  let arm;
  return profileCut({dur:20, pw:2.6, pd:2, t:.6, y0:.72, pm:M(0x8b939b,{metalness:.65,roughness:.4}), kerf:0x222222, gantry:false, drop:true, partMat:M(0xa9b2ba,{metalness:.7,roughness:.3}),
    contours:[Array.from({length:181}, (_,i) => { const a = i/180*Math.PI*2, r = .58 + .16*Math.cos(6*a); return [r*Math.cos(a), r*Math.sin(a)]; })],
    bed(g){ g.add(box(4,.5,3.4,mats.dark,0,.25,0), box(3.4,.2,.2,mats.steel,0,.62,-.9), box(3.4,.2,.2,mats.steel,0,.62,.9));
      g.add(box(3.6,1.25,2.8,water,0,1.12,0));
      g.add(box(.5,3.4,.6,mats.dark,0,1.7,-2.1), box(.6,.25,1.8,mats.yel,0,3.2,-1.2));
      arm = new T.Group(); arm.add(box(.24,.16,2.2,mats.steel,0,.6,-1.1)); g.add(arm); },
    follow(x,z){ arm.position.set(x,0,z); arm.children[0].scale.z = 1; },
    head(h,top){ h.add(box(.4,.5,.4,mats.yel,0,top+.55,0), cyl(.06,.06,.3,mats.dark,12,0,top+.15,0), cyl(.06,.06,.12,mats.dark,12,0,.62,0));
      const b = new T.Mesh(new T.CylinderGeometry(.028,.028,top-.62+.15,8), brass); b.position.y = (top+.15+.62)/2; h.add(b); return b; },
    pc:0x9fdcff, ps:.04, grav:0, np:70,
    spawn:(x,z,top) => [x+rnd(-.03,.03), rnd(.72,top), z+rnd(-.03,.03), rnd(-.2,.2), rnd(-.2,.2), rnd(-.2,.2), rnd(.05,.12)]});
},
'sand-casting'(){
  const g = new T.Group();
  const sand = c => M(0xc9a46a,{roughness:1, transparent:true, opacity:.42, depthWrite:false});
  const dm = sand(), cm = sand();
  g.add(box(5,.12,3.4,mats.dark,0,.06,0));
  const drag = box(2.4,.9,2,dm,0,.57,0); g.add(drag);
  const frame = (y,h) => { const f = new T.Group(); for (const yy of [y-h/2+.04, y+h/2-.04]) for (const [x,z,w,d] of [[0,1.02,2.5,.06],[0,-1.02,2.5,.06],[1.22,0,.06,2.1],[-1.22,0,.06,2.1]]) f.add(box(w,.08,d,mats.dark,x,yy,z)); return f; };
  const dframe = frame(.57,.9); g.add(dframe);
  const cope = new T.Group(); cope.add(box(2.4,.7,2,cm,0,0,0), frame(0,.7)); g.add(cope);
  const prof = [[0,0],[.7,0],[.7,.1],[.55,.13],[.55,.37],[.7,.4],[.7,.5],[0,.5]].map(([a,b]) => new T.Vector2(a,b));
  const wheelGeo = new T.LatheGeometry(prof, 48);
  const pattern = new T.Mesh(wheelGeo, M(0xb07a3c,{roughness:.8})); g.add(pattern);
  const hm = new T.MeshStandardMaterial({color:0xff6a1a, emissive:0xff4400, roughness:.5, metalness:.3});
  const part = new T.Group(); part.position.y = .3;
  part.add(new T.Mesh(wheelGeo, hm), box(.42,.1,.16,hm,.8,.05,0), cyl(.1,.12,1.3,hm,16,.95,.65,0), cyl(.22,.22,.6,hm,24,0,.8,0));
  g.add(part);
  const ladle = new T.Group(); ladle.position.set(1.75,2.45,0);
  const cup = new T.Mesh(new T.LatheGeometry([[0,-.6],[.32,-.58],[.45,-.1],[.47,0]].map(([a,b]) => new T.Vector2(a,b)), 32), M(0x30353b,{side:T.DoubleSide,roughness:.7}));
  const melt = new T.Mesh(new T.CylinderGeometry(.42,.42,.03,32), new T.MeshBasicMaterial({color:0xff7a1a})); melt.position.y = -.12;
  ladle.add(cup, melt, box(1.4,.08,.08,mats.dark,1,-.05,0)); g.add(ladle);
  const stream = new T.Mesh(new T.CylinderGeometry(.045,.06,1,10), new T.MeshBasicMaterial({color:0xffa040})); g.add(stream);
  const hot = new T.Color(0xff6a1a), cold = new T.Color(0x6e7378);
  return {g, dur:16, update(p){
    pattern.visible = p < .12; pattern.position.y = .3 + 2*ease(seg(p,.05,.11));
    cope.position.y = p < .72 ? lerp(3, 1.37, ease(seg(p,.12,.24))) : lerp(1.37, 3.2, ease(seg(p,.72,.82)));
    cm.opacity = .42*(1 - seg(p,.76,.84)); dm.opacity = .42*(1 - seg(p,.8,.88));
    cope.visible = cm.opacity > .01; drag.visible = dframe.visible = dm.opacity > .01;
    const tilt = ease(seg(p,.25,.31)) * (1 - ease(seg(p,.45,.5)));
    ladle.rotation.z = 1.05*tilt;
    melt.scale.setScalar(Math.max(.05, 1 - .7*seg(p,.29,.46)));
    stream.visible = p > .29 && p < .46;
    stream.position.set(.97, 1.93, 0); stream.scale.y = .66;
    const fill = ease(seg(p,.3,.47));
    part.visible = p >= .3; part.scale.y = Math.max(.02, fill);
    const k = ease(seg(p,.5,.75));
    hm.color.copy(hot).lerp(cold, k); hm.emissive.setHex(0xff4400).multiplyScalar(1-k);
    part.position.y = .3 + .7*ease(seg(p,.86,.97));
    part.rotation.y = p > .86 ? 1.2*ease(seg(p,.86,1)) : 0;
  }};
},
'closed-die-forging'(){
  const g = new T.Group();
  g.add(box(3.2,.5,2.2,mats.dark,0,.25,0), box(1.6,.5,1.6,mats.steel,0,.75,0));
  g.add(box(.3,4.4,.4,mats.dark,1.3,2.2,0), box(.3,4.4,.4,mats.dark,-1.3,2.2,0), box(2.9,.4,.5,mats.dark,0,4.4,0));
  const fur = new T.Group(); fur.add(box(1.3,1.3,1.4,M(0x5a3a2a,{roughness:.9}),0,.65,0), box(.05,.6,.7,new T.MeshBasicMaterial({color:0xff6a1a}),.66,.75,0)); fur.position.x = -3; g.add(fur);
  const ram = new T.Group(); ram.add(box(1.5,.4,1.5,mats.steel,0,.2,0), box(1.3,1.1,1.1,mats.yel,0,.95,0)); g.add(ram);
  const bm = new T.MeshStandardMaterial({color:0x6e7378, emissive:0x000000, roughness:.5, metalness:.4});
  const H0 = .7, billet = new T.Mesh(new T.CylinderGeometry(.42,.42,H0,40), bm); g.add(billet);
  const flash = new T.Mesh(new T.RingGeometry(.6,.86,48), bm); flash.rotation.x = -Math.PI/2; g.add(flash);
  const B = [.36,.5,.64], H = [.7,.5,.38,.3], top = 1;
  const hot = new T.Color(0xff7a1a), cold = new T.Color(0x6e7378);
  return {g, dur:14, update(p){
    let h = H[0], rb = 2.6;
    B.forEach((c,i) => {
      const w = seg(p, c-.06, c+.06);
      if (p >= c+.06) h = H[i+1];
      else if (w > 0){
        if (w < .35){ rb = lerp(2.6, top+H[i+1], ease(w/.35)); h = Math.min(H[i], rb-top); }
        else { rb = lerp(top+H[i+1], 2.6, ease((w-.35)/.65)); h = H[i+1]; }
      }
    });
    ram.position.y = rb;
    const sy = h/H0, sx = Math.sqrt(H0/h);
    billet.scale.set(sx, sy, sx);
    let bx = 0, by = top + h/2;
    if (p < .15){ bx = -2.35; by = .75; }
    else if (p < .26){ const t = ease(seg(p,.15,.26)); bx = lerp(-2.35, 0, t); by = lerp(.75, top+h/2, t) + Math.sin(t*Math.PI)*.8; }
    if (p > .88){ by += .9*ease(seg(p,.88,1)); }
    billet.position.set(bx, by, 0);
    const fl = seg(p,.62,.7);
    flash.visible = fl > 0 && p < .86;
    flash.scale.setScalar(.85 + .15*fl);
    flash.position.set(0, p < .76 ? top + .03 : top + .03 - 1.2*ease(seg(p,.76,.86)), 0);
    const heat = ease(seg(p,0,.13)) * (1 - ease(seg(p,.8,1)));
    bm.color.copy(cold).lerp(hot, heat); bm.emissive.setHex(0xff3c00).multiplyScalar(heat*.9);
  }};
},
'chip-fab'(){
  const g = new T.Group();
  g.add(box(4.6,.4,2.8,M(0xe8eaec,{roughness:.6}),.6,.2,0), cyl(1.3,1.3,.15,mats.steel,48,0,.47,0));
  const wm = M(0x4b5878,{metalness:.8,roughness:.25});
  const wafer = cyl(1.2,1.2,.03,wm,64,0,.56,0); g.add(wafer);
  const S = .22, dies = [];
  for (let j=-5;j<=5;j++){ const row = []; for (let i=-5;i<=5;i++){ const x = i*S, z = j*S; if (Math.hypot(Math.abs(x)+S/2, Math.abs(z)+S/2) < 1.17) row.push([x,z]); } if (j%2) row.reverse(); dies.push(...row); }
  const im = new T.InstancedMesh(new T.BoxGeometry(S*.9,.014,S*.9), new T.MeshStandardMaterial({color:0xffffff, metalness:.5, roughness:.35}), dies.length);
  g.add(im);
  const mtx = new T.Matrix4(), col = new T.Color(), zero = new T.Matrix4().makeScale(0,0,0);
  const C0 = new T.Color(0x6b7aa0), C1 = new T.Color(0x8a5cff), C2 = new T.Color(0xc98a4a);
  dies.forEach((d,i) => { im.setMatrixAt(i, mtx.makeTranslation(d[0],.585,d[1])); im.setColorAt(i, C0); });
  const ci = dies.reduce((b,d,i) => Math.hypot(d[0],d[1]) < Math.hypot(dies[b][0],dies[b][1]) ? i : b, 0);
  const lens = new T.Group(); lens.add(cyl(.32,.22,1,mats.dark,32,0,2.1,0), cyl(.18,.18,.25,mats.steel,32,0,1.48,0), box(.9,.3,.9,mats.yel,0,2.7,0));
  const light = new T.Mesh(new T.CylinderGeometry(.03,.13,.78,24,1,true), new T.MeshBasicMaterial({color:0xb48cff, transparent:true, opacity:.55, side:T.DoubleSide, depthWrite:false}));
  light.position.y = .98; lens.add(light); g.add(lens);
  g.add(box(1.4,.5,1.4,mats.dark,2.5,.25,0));
  const sub = box(.9,.06,.9,M(0x1f7a4a,{roughness:.6}),2.5,.53,0); g.add(sub);
  const lid = box(.72,.07,.72,mats.bright,2.5,1.6,0); g.add(lid);
  const pick = box(S*.9*1.3,.03,S*.9*1.3,new T.MeshStandardMaterial({color:C2, metalness:.6, roughness:.3})); g.add(pick);
  return {g, dur:18, update(p,dt){
    wafer.rotation.y += p < .08 ? dt*12 : 0;
    wm.color.setHex(0x4b5878).lerp(new T.Color(0x9a4fd0), .35*ease(seg(p,0,.07)));
    const e = seg(p,.08,.45), n = e*dies.length, k = Math.min(dies.length-1, Math.floor(n));
    const exposing = p >= .08 && p < .45;
    const tgt = exposing ? dies[k] : [0,-1.6];
    if (exposing) lens.position.set(tgt[0], 0, tgt[1]);
    else { const t = p < .08 ? 0 : ease(seg(p,.45,.5)); lens.position.set(lerp(dies[dies.length-1][0], -1.8, t), 0, lerp(dies[dies.length-1][1], -1.2, t)); if (p < .08) lens.position.set(-1.8,0,-1.2); }
    light.visible = exposing;
    const etch = seg(p,.45,.6), gap = 1 + .25*ease(seg(p,.6,.72));
    dies.forEach((d,i) => {
      if (i < n || p >= .45){ const r = Math.hypot(d[0],d[1])/1.2; col.copy(C1).lerp(C2, clamp(etch*2 - r)); } else col.copy(C0);
      if (p < .45 && i < n) col.copy(C1);
      im.setColorAt(i, col);
      im.setMatrixAt(i, (i === ci && p >= .74) ? zero : mtx.makeTranslation(d[0]*gap, .585, d[1]*gap));
    });
    im.instanceColor.needsUpdate = true; im.instanceMatrix.needsUpdate = true;
    wafer.visible = p < .62;
    const t = ease(seg(p,.74,.86));
    pick.visible = p >= .74;
    pick.position.set(lerp(dies[ci][0]*gap, 2.5, t), lerp(.585, .575, t) + Math.sin(t*Math.PI)*.9, lerp(dies[ci][1]*gap, 0, t));
    lid.position.y = lerp(1.6, .62, ease(seg(p,.88,.95)));
    lid.visible = p >= .86;
  }};
},
'gpu-server'(){
  const g = new T.Group();
  g.add(box(3.8,.8,2.8,mats.dark,0,.4,0));
  const rz = -3.4;
  for (const [x,z] of [[-1.75,rz-1.25],[1.75,rz-1.25],[-1.75,rz+1.25],[1.75,rz+1.25]]) g.add(box(.12,4.6,.12,mats.dark,x,2.3,z));
  const led = new T.MeshBasicMaterial({color:0x3fd0c9});
  for (const y of [.3,.8,2.5,3,3.5,4]){ g.add(box(3.2,.42,2.4,mats.steel,0,y+.21,rz)); for (let i=0;i<4;i++) g.add(box(.05,.05,.02,led,-1.3+i*.12,y+.21,rz+1.21)); }
  const ch = new T.Group(); g.add(ch);
  ch.add(box(3.1,.05,2.3,mats.steel,0,.025,0), box(3.1,.4,.05,mats.steel,0,.2,-1.13), box(.05,.4,2.3,mats.steel,-1.53,.2,0), box(.05,.4,2.3,mats.steel,1.53,.2,0));
  const front = box(3.1,.4,.05,mats.dark,0,.2,1.13); ch.add(front);
  const fled = new T.MeshBasicMaterial({color:0x333333}); const fl = box(.1,.06,.02,fled,1.3,.25,1.16); ch.add(fl);
  const mb = box(2.9,.03,2.1,M(0x1f7a4a,{roughness:.6}),0,.065,0); ch.add(mb);
  const cpus = [-.6,.6].map(x => { const c = new T.Group(); c.add(box(.4,.04,.4,mats.bright,0,0,0)); for (let i=0;i<7;i++) c.add(box(.42,.2,.02,M(0xc98a4a,{metalness:.8,roughness:.3}),0,.12,-.18+i*.06)); c.position.set(x,.1,-.6); ch.add(c); return c; });
  const dimms = []; for (const cx of [-.6,.6]) for (const d of [-.36,-.3,-.24,.24,.3,.36]){ const m = box(.03,.14,.5,M(0x2b6e3a),cx+d,.15,-.6); ch.add(m); dimms.push(m); }
  const gpus = []; for (let i=0;i<8;i++){ const gp = new T.Group(); gp.add(box(.3,.3,.95,mats.dark,0,.15,0), box(.31,.03,.95,mats.yel,0,.31,0)); gp.position.set(-1.1+i*.314, .08, .45); ch.add(gp); gpus.push(gp); }
  const fans = []; for (let i=0;i<6;i++){ const fb = new T.Group(); fb.add(box(.42,.34,.08,mats.dark,0,0,0)); const blade = cyl(.14,.14,.09,mats.steel,5,0,0,0); blade.rotation.x = Math.PI/2; fb.add(blade); fb.position.set(-1.25+i*.5, .22, -.1); ch.add(fb); fans.push([fb,blade]); }
  const lid = box(3.1,.04,2.3,mats.steel,0,.42,0); ch.add(lid);
  return {g, dur:20, update(p,dt){
    const pl = (o, a, b, y0, y1) => { const t = ease(seg(p,a,b)); o.visible = p >= a; o.position.y = lerp(y1, y0, t); };
    mb.visible = true;
    cpus.forEach((c,i) => pl(c, .02+i*.05, .08+i*.05, .1, 1.6));
    gpus.forEach((gp,i) => pl(gp, .14+i*.038, .18+i*.038, .08, 1.9));
    dimms.forEach((d,i) => pl(d, .46+i*.005, .5+i*.005, .15, 1.2));
    fans.forEach(([fb,bl],i) => { pl(fb, .5+i*.012, .55+i*.012, .22, 1.4); bl.rotation.z += dt*(p > .66 ? 40 : 0); });
    pl(lid, .6, .66, .42, 1.8);
    const burn = p >= .66 && p < .8;
    fled.color.setHex(burn ? (Math.floor(p*400) % 2 ? 0x3fd0c9 : 0x0f3a38) : p >= .8 ? 0x3fd0c9 : 0x333333);
    const t1 = ease(seg(p,.8,.87)), t2 = ease(seg(p,.87,.97));
    ch.position.set(0, .8 + (1.55-.8)*t1, rz*t2);
  }};
},
'injection-molding'(){
  const g = new T.Group();
  g.add(box(7.4,.4,2.4,mats.dark,0,.2,0));
  g.add(box(.3,2.2,2.2,mats.steel,.75,1.5,0), box(.5,2.4,2.2,mats.dark,-3.1,1.5,0));
  for (const [y,z] of [[.65,.85],[.65,-.85],[2.35,.85],[2.35,-.85]]){ const t = cyl(.07,.07,3.9,mats.bright,12,-1.15,y,z); t.rotation.z = Math.PI/2; g.add(t); }
  const fixed = box(.6,1.5,1.5,mats.glass,.3,1.5,0); g.add(fixed);
  const mov = new T.Group(); mov.add(box(.6,1.5,1.5,mats.glass,-.3,0,0), box(.3,2.2,2.2,mats.steel,-.75,0,0));
  const ram = cyl(.22,.22,1.6,mats.steel,16,-1.7,0,0); ram.rotation.z = Math.PI/2; mov.add(ram);
  mov.position.y = 1.5; g.add(mov);
  const barrel = cyl(.3,.3,2.8,mats.steel,24,2.35,1.5,0); barrel.rotation.z = Math.PI/2; g.add(barrel);
  const noz = cyl(.06,.28,.3,mats.steel,16,.8+.15,1.5,0); noz.rotation.z = Math.PI/2; g.add(noz);
  for (const x of [1.4,1.9,2.4,2.9]){ const h = cyl(.33,.33,.16,mats.red,24,x,1.5,0); h.rotation.z = Math.PI/2; g.add(h); }
  g.add(cyl(.55,.16,.8,mats.yel,24,3.2,2.2,0));
  const drive = box(.7,.9,.9,mats.yel,4.1,1.5,0); g.add(drive);
  const prof = [[0,-.42],[.42,-.42],[.48,.42],[.4,.42],[.35,-.33],[0,-.33]].map(([a,b]) => new T.Vector2(a,b));
  const pm = new T.MeshStandardMaterial({color:0x2a9fd0, roughness:.45, side:T.DoubleSide, emissive:0x000000});
  const part = new T.Mesh(new T.LatheGeometry(prof,40), pm);
  part.rotation.z = Math.PI/2; g.add(part);
  const hot = new T.Color(0xff6a1a), cool = new T.Color(0x2a9fd0);
  return {g, dur:12, update(p){
    let mx = -1.4;
    if (p < .15) mx = lerp(-1.4, 0, ease(seg(p,.02,.15)));
    else if (p < .7) mx = 0;
    else mx = lerp(0, -1.4, ease(seg(p,.7,.84)));
    mov.position.x = mx;
    const fill = ease(seg(p,.15,.43));
    drive.position.x = 4.1 - .45*fill + (p > .7 ? .45*ease(seg(p,.7,1)) : 0);
    part.visible = p >= .15;
    part.scale.setScalar(Math.max(.02, fill));
    const k = ease(seg(p,.45,.7));
    pm.color.copy(hot).lerp(cool, k);
    pm.emissive.copy(hot).multiplyScalar(.5*(1-k));
    let px = 0, py = 1.5, rz = Math.PI/2;
    if (p >= .7){ px = mx - .05; }
    if (p >= .85){ const t = seg(p,.85,.97); py = 1.5 - 1.06*t*t; px = mx - .05 - .3*t; rz = Math.PI/2 + 1.2*t; }
    part.position.set(px, py, 0); part.rotation.z = rz;
  }};
},
'fdm-printing'(){
  const g = new T.Group();
  g.add(box(4,.3,4,mats.dark,0,.15,0), box(3.2,.06,3.2,mats.steel,0,.33,0));
  for (const x of [-1.9,1.9]) g.add(box(.15,3.7,.15,mats.dark,x,2,-1.7), box(.15,3.7,.15,mats.dark,x,2,1.7));
  g.add(box(4,.15,.15,mats.dark,0,3.8,-1.7), box(4,.15,.15,mats.dark,0,3.8,1.7));
  const L=48, h=.045, base=.36;
  const rad = l => .55 + .28*Math.sin(l/L*Math.PI*1.25 + .25);
  const layers = [];
  for (let l=0;l<L;l++){ const r = rad(l); const m = new T.Mesh(new T.CylinderGeometry(r,r,h,48,1,true), mats.blue); m.position.y = base + h/2 + l*h; g.add(m); layers.push(m); }
  const cur = new T.Mesh(new T.CylinderGeometry(1,1,h,48,1,true,0,.01), mats.blue); g.add(cur);
  const xbar = box(3.8,.12,.12,mats.yel); g.add(xbar);
  const head = new T.Group(); head.add(box(.38,.42,.38,mats.yel,0,.42,0), cyl(.02,.08,.2,mats.bright,12,0,.1,0)); g.add(head);
  let lastL = -1, lastF = -1;
  return {g, dur:20, update(p){
    const s = seg(p,.03,.93), lf = s*L, l = Math.min(L-1, Math.floor(lf)), f = p >= .93 ? 1 : lf - l;
    const printing = p >= .03 && p < .93;
    layers.forEach((m,i) => m.visible = p >= .93 ? true : printing && i < l);
    if (printing && (l !== lastL || Math.abs(f-lastF) > .004)){
      cur.geometry.dispose(); const r = rad(l);
      cur.geometry = new T.CylinderGeometry(r,r,h,48,1,true,0,Math.max(.01,f*Math.PI*2));
      cur.position.y = base + h/2 + l*h; lastL = l; lastF = f;
    }
    cur.visible = printing;
    let x, y, z;
    if (printing){ const th = f*Math.PI*2, r = rad(l); x = r*Math.sin(th); z = r*Math.cos(th); y = base + (l+1)*h; }
    else if (p < .03){ const t = ease(seg(p,0,.03)); x = 0; z = lerp(-1.2, rad(0), t); y = lerp(1.6, base+h, t); }
    else { const t = ease(seg(p,.93,1)); x = 0; z = lerp(rad(L-1), -1.2, t); y = lerp(base + L*h, 3, t); }
    head.position.set(x,y,z); xbar.position.set(0, y+.42, z);
  }};
},
'press-brake'(){
  const g = new T.Group();
  g.add(box(3.2,3.6,.4,mats.dark,0,1.8,-2.4));
  g.add(box(1.6,.3,4.4,mats.dark,0,.15,0));
  const ext = (pts, m) => { const s = new T.Shape(); pts.forEach(([x,y],i) => i ? s.lineTo(x,y) : s.moveTo(x,y)); const geo = new T.ExtrudeGeometry(s,{depth:3.4,bevelEnabled:false}); geo.translate(0,0,-1.7); return new T.Mesh(geo,m); };
  const die = ext([[-.6,0],[.6,0],[.6,.5],[.2,.5],[0,.22],[-.2,.5],[-.6,.5]], mats.steel); die.position.y = .3; g.add(die);
  const punch = new T.Group();
  punch.add(ext([[0,0],[.13,.32],[.13,.9],[-.13,.9],[-.13,.32]], mats.bright));
  punch.add(box(1.3,.6,4.2,mats.yel,0,1.2,0));
  g.add(punch);
  const sheet = new T.Group(); g.add(sheet);
  const pivot = new T.Group(); sheet.add(pivot);
  const R = new T.Group(), Lh = new T.Group();
  R.add(box(1.5,.04,2.6,mats.alu,.75,0,0)); Lh.add(box(1.5,.04,2.6,mats.alu,-.75,0,0));
  pivot.add(R, Lh);
  g.add(box(.2,.4,.2,mats.red,-2,1,-.9), box(.2,.4,.2,mats.red,-2,1,.9));
  const top = .82, deg = Math.PI/180;
  return {g, dur:10, update(p){
    sheet.position.z = p < .15 ? lerp(3.4, 0, ease(seg(p,0,.14))) : p > .82 ? lerp(0, -3.6, ease(seg(p,.84,1))) : 0;
    const d = .24*ease(seg(p,.3,.6));
    let a = 45*ease(seg(p,.3,.6));
    if (p > .68) a = 45 - 3*ease(seg(p,.68,.78));
    let tip;
    if (p < .3) tip = lerp(2.3, top+.02, ease(seg(p,.15,.3)));
    else if (p < .68) tip = top + .02 - d;
    else tip = lerp(top+.02-.24, 2.3, ease(seg(p,.68,.82)));
    punch.position.y = tip;
    pivot.position.y = p > .3 ? top - d : top;
    if (p > .68) pivot.position.y = top - .24;
    R.rotation.z = a*deg; Lh.rotation.z = -a*deg;
  }};
}
};

/* Scene setup */
const cv = $('#cv'), stage = $('#stage');
let renderer;
try { renderer = new T.WebGLRenderer({canvas:cv, antialias:true, alpha:true}); }
catch (e) { $('#load').textContent = 'WebGL is not available in this browser, so the 3D view is off. The process details still work.'; }
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(42, 1, .1, 100);
const ctl = renderer ? new T.OrbitControls(cam, cv) : null;
if (renderer){
  $('#load').remove();
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputEncoding = T.sRGBEncoding;
  ctl.enableDamping = true; ctl.minDistance = 2.5; ctl.maxDistance = 16; ctl.maxPolarAngle = Math.PI*.49; ctl.autoRotateSpeed = 1.2;
}
scene.add(new T.HemisphereLight(0xffffff, 0x3a3f45, .85));
const sun = new T.DirectionalLight(0xffffff, 1.1); sun.position.set(4,9,6); sun.castShadow = true;
sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera, {left:-6,right:6,top:6,bottom:-6}); scene.add(sun);
const fill = new T.DirectionalLight(0xffd27a, .35); fill.position.set(-5,3,-4); scene.add(fill);
const floor = new T.Mesh(new T.PlaneGeometry(40,40), new T.ShadowMaterial({opacity:.35})); floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; scene.add(floor);
const grid = new T.GridHelper(20, 40, 0x4a5058, 0x30353b); grid.position.y = .001; scene.add(grid);

const built = {};
let cur = null, curP = null, t = 0, playing = !reduce, speed = 1, visible = true;
const clock = new T.Clock();

function setPlay(v){ playing = v; const b = $('#play'); b.textContent = v ? 'Pause' : 'Play'; b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', v ? 'Pause' : 'Play'); }
function resetView(){ if (!curP) return; cam.position.set(...curP.cam); if (ctl){ ctl.target.set(...curP.tgt); ctl.update(); } }

function select(id){
  const p = P.find(q => q.id === id) || P[0];
  if (curP === p) return;
  curP = p;
  if (cur) scene.remove(cur.g);
  cur = built[p.id] || (built[p.id] = BUILD[p.id]());
  shadow(cur.g); scene.add(cur.g);
  t = 0; resetView(); panel(p); markSeen(p.id);
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.id === p.id));
  { const t=$('#tab-'+p.id), c=$('#tabs'); if (t && c){ const d=t.getBoundingClientRect().left-c.getBoundingClientRect().left; if (d<0 || d+t.offsetWidth>c.clientWidth) c.scrollLeft+=d-(c.clientWidth-t.offsetWidth)/2; } }
}

$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) location.hash = b.dataset.id; });
$('#tabs').addEventListener('keydown', e => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const i = P.indexOf(curP), n = P[(i + (e.key === 'ArrowRight' ? 1 : P.length-1)) % P.length];
  location.hash = n.id; $('#tab-'+n.id).focus();
});
addEventListener('hashchange', () => { if (P.some(p => p.id === location.hash.slice(1))) select(location.hash.slice(1)); });
$('#play').addEventListener('click', () => setPlay(!playing));
$('#speed').addEventListener('input', e => speed = +e.target.value);
$('#scrub').addEventListener('input', e => { setPlay(false); t = +e.target.value/1000 * cur.dur; });
$('#rot').addEventListener('click', e => { if (!ctl) return; ctl.autoRotate = !ctl.autoRotate; e.currentTarget.setAttribute('aria-pressed', ctl.autoRotate); });
$('#wire').addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); Object.values(mats).forEach(m => m.wireframe = on); });
$('#reset').addEventListener('click', resetView);

const ro = new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!renderer || !w || !h) return; renderer.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); });
ro.observe(stage);
const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); io.observe(stage);

let lastStep = -1;
function frame(){
  requestAnimationFrame(frame);
  const dt = Math.min(.05, clock.getDelta());
  if (!cur || !visible) return;
  if (playing) t += dt*speed;
  const p = (t % cur.dur) / cur.dur;
  cur.update(p, playing ? dt*speed : 0);
  if (playing) $('#scrub').value = Math.round(p*1000);
  let step = 0; curP.at.forEach((a,i) => { if (p >= a) step = i; });
  if (step !== lastStep || !$('#steps .on')){
    lastStep = step;
    document.querySelectorAll('#steps li').forEach((li,i) => li.classList.toggle('on', i === step));
    $('#phase').textContent = (step+1) + ' · ' + curP.steps[step];
  }
  if (ctl) ctl.update();
  if (renderer) renderer.render(scene, cam);
}
setPlay(playing);
select(startId());
frame();
}
}

// menu at the side: opens and closes, and marks the part that is on the screen
for(const f of document.querySelectorAll('#gForm,#hform,#eform'))f.addEventListener('submit',e=>e.preventDefault());
(()=>{const side=document.getElementById('side'),tog=document.getElementById('sideTog'),bg=document.getElementById('sideBg'),mq=matchMedia('(min-width:1100px)');
const set=o=>{side.classList.toggle('open',o);bg.hidden=!o;tog.setAttribute('aria-expanded',o);if(o)side.querySelector('a').focus()};
tog.addEventListener('click',()=>set(!side.classList.contains('open')));
document.getElementById('sideClose').addEventListener('click',()=>{set(false);tog.focus()});
bg.addEventListener('click',()=>set(false));
addEventListener('keydown',e=>{if(e.key==='Escape'&&side.classList.contains('open')){set(false);tog.focus()}});
side.addEventListener('click',e=>{if(e.target.closest('a')&&!mq.matches)set(false)});
mq.addEventListener('change',()=>set(false));
const links=[...side.querySelectorAll('a')],by=new Map(links.map(a=>[a.getAttribute('href').slice(1),a]));
const secs=[...by.keys()].map(id=>document.getElementById(id)).filter(Boolean);let cur=null,tick=0;
const mark=()=>{tick=0;let best=secs.find(e=>e.getClientRects().length)??secs[0];for(const el of secs){if(!el.getClientRects().length)continue;const t=el.getBoundingClientRect().top;if(t<=110&&(best.getBoundingClientRect().top>110||t>best.getBoundingClientRect().top))best=el}
if(best!==cur){cur=best;links.forEach(a=>a.removeAttribute('aria-current'));const a=by.get(best.id);a.setAttribute('aria-current','true');if(mq.matches){const r=a.getBoundingClientRect();if(r.top<60||r.bottom>innerHeight-20)a.scrollIntoView({block:'nearest'})}}};
addEventListener('scroll',()=>{if(!tick)tick=requestAnimationFrame(mark)},{passive:true});addEventListener('load',mark);mark()})();
