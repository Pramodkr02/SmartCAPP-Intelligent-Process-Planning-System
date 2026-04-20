/**
 * SmartCAPP – Intelligent Process Planning System
 * script.js — Generative CAPP Decision Engine v3.0
 *
 * Architecture:
 *  1. INPUT LAYER      — UI data capture & validation
 *  2. FEATURE RECOGNITION — part feature identification & classification
 *  3. DECISION ENGINE  — rule-based generative CAPP logic
 *  4. OPTIMIZATION     — operation sequence optimization, deduplication
 *  5. OUTPUT GENERATOR — formatted process plan generation
 *  6. UI INTERACTION   — animations, panels, export
 */

'use strict';

/* ============================================================
   CLOCK
   ============================================================ */
function updateClock() {
  const el = document.getElementById('clock');
  if (!el) return;
  const now = new Date();
  const h = String(now.getHours()).padStart(2,'0');
  const m = String(now.getMinutes()).padStart(2,'0');
  const s = String(now.getSeconds()).padStart(2,'0');
  el.textContent = `${h}:${m}:${s}`;
}
setInterval(updateClock, 1000);
updateClock();

/* ============================================================
   PARTICLE CANVAS
   ============================================================ */
(function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let particles = [];
  let W, H;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  function Particle() {
    this.x = Math.random() * W;
    this.y = Math.random() * H;
    this.vx = (Math.random() - 0.5) * 0.3;
    this.vy = (Math.random() - 0.5) * 0.3;
    this.r = Math.random() * 1.5 + 0.3;
    this.a = Math.random() * 0.4 + 0.1;
  }

  Particle.prototype.update = function() {
    this.x += this.vx; this.y += this.vy;
    if (this.x < 0) this.x = W;
    if (this.x > W) this.x = 0;
    if (this.y < 0) this.y = H;
    if (this.y > H) this.y = 0;
  };

  for (let i = 0; i < 60; i++) particles.push(new Particle());

  function draw() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => {
      p.update();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,255,231,${p.a})`;
      ctx.fill();
    });
    // Draw connecting lines
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < 80) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(0,255,231,${0.06 * (1 - dist/80)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

/* ============================================================
   KNOWLEDGE BASE — Material Properties
   ============================================================ */
const MATERIAL_DB = {
  mild_steel: {
    label: 'Mild Steel (EN8)',
    hardness: 'HB 120–180',
    machinability: 0.75,
    speedFactor: 1.0,
    feedFactor: 1.0,
    coolant: 'Soluble oil / Flood coolant',
    toolCoating: 'TiN / Uncoated HSS',
    notes: 'Good machinability. Standard cutting parameters apply.',
    heatTreatment: ['Annealing', 'Normalizing', 'Case hardening'],
    allowsGrinding: true,
  },
  alloy_steel: {
    label: 'Alloy Steel (EN19 / 4140)',
    hardness: 'HB 200–280',
    machinability: 0.55,
    speedFactor: 0.8,
    feedFactor: 0.85,
    coolant: 'Flood coolant (high pressure)',
    toolCoating: 'TiAlN / TiCN coated carbide',
    notes: 'Pre-hardened or HT condition. Reduce speed by 20%.',
    heatTreatment: ['Through hardening', 'Tempering', 'Induction hardening'],
    allowsGrinding: true,
  },
  stainless_steel: {
    label: 'Stainless Steel (SS304)',
    hardness: 'HB 150–200',
    machinability: 0.45,
    speedFactor: 0.6,
    feedFactor: 0.7,
    coolant: 'High-pressure coolant (minimum 70 bar)',
    toolCoating: 'PVD TiAlN / Cermet',
    notes: 'Work-hardens rapidly. Keep tool sharp, avoid dwelling.',
    heatTreatment: ['Solution annealing', 'Stress relieving'],
    allowsGrinding: true,
  },
  aluminum: {
    label: 'Aluminum Alloy (6061/7075)',
    hardness: 'HB 60–150',
    machinability: 1.3,
    speedFactor: 2.5,
    feedFactor: 1.5,
    coolant: 'MQL (minimum quantity lubrication) / Dry',
    toolCoating: 'DLC / ZrN / Uncoated polished carbide',
    notes: 'High speed recommended. Use sharp, polished tools to avoid BUE.',
    heatTreatment: ['T6 artificial aging', 'Annealing'],
    allowsGrinding: false,
  },
  cast_iron: {
    label: 'Cast Iron (Grey)',
    hardness: 'HB 170–250',
    machinability: 0.65,
    speedFactor: 0.9,
    feedFactor: 1.1,
    coolant: 'Dry / Air blast (avoid thermal shock)',
    toolCoating: 'Uncoated carbide / CBN',
    notes: 'Dry machining preferred. Graphite flakes act as lubricant.',
    heatTreatment: ['Stress relieving', 'Flame hardening'],
    allowsGrinding: true,
  },
  brass: {
    label: 'Brass / Copper Alloy',
    hardness: 'HB 60–120',
    machinability: 1.5,
    speedFactor: 2.0,
    feedFactor: 1.4,
    coolant: 'MQL or dry',
    toolCoating: 'Uncoated HSS / Carbide',
    notes: 'Excellent machinability. Avoid BUE with sharp tools.',
    heatTreatment: ['Annealing', 'Stress relieving'],
    allowsGrinding: false,
  },
  titanium: {
    label: 'Titanium (Ti-6Al-4V)',
    hardness: 'HB 300–370',
    machinability: 0.25,
    speedFactor: 0.3,
    feedFactor: 0.6,
    coolant: 'High-pressure flood coolant (essential)',
    toolCoating: 'AlTiN / TiAlN',
    notes: 'Extreme heat generation. Low thermal conductivity. Use sharp carbide tools.',
    heatTreatment: ['Annealing', 'STA (Solution + Aging)'],
    allowsGrinding: true,
  },
  tool_steel: {
    label: 'Tool Steel (D2 / H13)',
    hardness: 'HRC 54–65',
    machinability: 0.30,
    speedFactor: 0.5,
    feedFactor: 0.7,
    coolant: 'High-pressure flood coolant',
    toolCoating: 'CBN / PCD for hardened; TiAlN for annealed',
    notes: 'Often machined in annealed state; hardened after.',
    heatTreatment: ['Hardening', 'Tempering', 'Cryogenic treatment'],
    allowsGrinding: true,
  },
};

/* ============================================================
   KNOWLEDGE BASE — Machine Tools
   ============================================================ */
const MACHINE_DB = {
  centre_lathe: {
    label: 'Centre Lathe',
    type: 'Turning',
    spindleRange: '40–3000 RPM',
    suitable: ['single','batch'],
    operations: ['turning','facing','boring','parting','knurling','threading'],
  },
  cnc_turning: {
    label: 'CNC Turning Centre',
    type: 'CNC Turning',
    spindleRange: '50–6000 RPM',
    suitable: ['batch','mass','continuous'],
    operations: ['turning','facing','boring','parting','knurling','threading','grooving','taper_turning'],
  },
  swiss_type: {
    label: 'Swiss-type CNC (Sliding Headstock)',
    type: 'Precision Turning',
    spindleRange: '100–10000 RPM',
    suitable: ['batch','mass'],
    operations: ['turning','drilling','threading','grooving'],
    note: 'Best for small precision components Ø<32mm',
  },
  vmcc: {
    label: 'Vertical Milling Machine (VMC)',
    type: 'Milling',
    spindleRange: '80–6000 RPM',
    suitable: ['single','batch'],
    operations: ['face_milling','slot_milling','profile_milling','pocket_milling','drilling'],
  },
  cnc_machining_centre: {
    label: 'CNC Machining Centre (4/5-Axis)',
    type: 'CNC Milling',
    spindleRange: '500–20000 RPM',
    suitable: ['batch','mass','continuous'],
    operations: ['face_milling','slot_milling','profile_milling','pocket_milling','drilling','boring','tapping','contouring'],
  },
  radial_drill: {
    label: 'Radial Drilling Machine',
    type: 'Drilling',
    spindleRange: '56–2000 RPM',
    suitable: ['single','batch'],
    operations: ['drilling','reaming','tapping','counterboring'],
  },
  cnc_drill_tap: {
    label: 'CNC Drill-Tap Centre',
    type: 'CNC Drilling',
    spindleRange: '500–12000 RPM',
    suitable: ['batch','mass'],
    operations: ['drilling','tapping','reaming'],
  },
  surface_grinder: {
    label: 'Surface Grinding Machine',
    type: 'Grinding',
    suitable: ['single','batch','mass'],
    operations: ['surface_grinding'],
  },
  cylindrical_grinder: {
    label: 'Cylindrical Grinding Machine (OD/ID)',
    type: 'Grinding',
    suitable: ['single','batch','mass'],
    operations: ['od_grinding','id_grinding'],
  },
  cnc_grinder: {
    label: 'CNC Cylindrical Grinder (CNC-OD)',
    type: 'CNC Grinding',
    suitable: ['batch','mass'],
    operations: ['od_grinding','id_grinding','profile_grinding'],
  },
  thread_grinder: {
    label: 'Thread Grinding Machine',
    type: 'Thread Grinding',
    suitable: ['batch','mass'],
    operations: ['thread_grinding'],
  },
  gear_hobber: {
    label: 'Gear Hobbing Machine',
    type: 'Gear Cutting',
    suitable: ['batch','mass'],
    operations: ['gear_hobbing'],
  },
  milling_dividing: {
    label: 'Universal Milling (Dividing Head)',
    type: 'Gear/Spline Cutting',
    suitable: ['single','batch'],
    operations: ['spline_milling','gear_milling'],
  },
  heat_treatment_furnace: {
    label: 'Heat Treatment Furnace',
    type: 'Heat Treatment',
    suitable: ['single','batch','mass','continuous'],
    operations: ['annealing','hardening','tempering','carburizing'],
  },
  shot_blast: {
    label: 'Shot Blasting / Peening Machine',
    type: 'Surface Preparation',
    suitable: ['single','batch','mass'],
    operations: ['shot_blasting'],
  },
  cmm: {
    label: 'CMM (Coordinate Measuring Machine)',
    type: 'Inspection',
    suitable: ['single','batch','mass'],
    operations: ['dimensional_inspection'],
  },
  surface_roughness_tester: {
    label: 'Surface Roughness Tester (Profilometer)',
    type: 'Inspection',
    suitable: ['single','batch','mass'],
    operations: ['surface_inspection'],
  },
};

/* ============================================================
   KNOWLEDGE BASE — Tool Database
   ============================================================ */
const TOOL_DB = {
  turning_roughing: { label: 'WNMG 080408 Carbide Insert (Rough)', material: 'P30 Grade Carbide', iso: 'WNMG 080408-HM' },
  turning_finishing: { label: 'DNMG 110404 Carbide Insert (Finish)', material: 'P10 Grade Carbide', iso: 'DNMG 110404-PF' },
  turning_cbn: { label: 'CNGA 120408 CBN Insert', material: 'CBN Grade BN200', iso: 'CNGA 120408' },
  facing_tool: { label: 'Face Milling Cutter Ø80mm, 6 inserts', material: 'PVD-coated Carbide', iso: 'R245-080Q27-12M' },
  drill_hss: { label: 'HSS Twist Drill (jobber)', material: 'M2 High Speed Steel', note: 'Bright finish' },
  drill_carbide: { label: 'Solid Carbide Drill (3×D)', material: 'Micro-grain carbide', iso: 'CoroDrill 870' },
  drill_indexable: { label: 'Indexable Insert Drill', material: 'Carbide insert, Steel shank', note: 'D/2 step drilling' },
  reamer: { label: 'Machine Reamer (H7 tolerance)', material: 'HSS-E / Carbide tipped', note: 'Stock removal 0.1–0.3mm' },
  boring_bar: { label: 'Single Point Boring Bar', material: 'Solid Carbide with Tungsten body', note: 'L/D < 6 preferred' },
  thread_tap: { label: 'Machine Tap (M-series)', material: 'HSS-E TiCN coated', note: 'ISO 1 / 2 chamfer' },
  thread_die: { label: 'Circular Thread Die', material: 'HSS', note: 'Adjustable die set' },
  thread_insert_tool: { label: 'Laydown Thread Turning Insert', material: '60° carbide insert', iso: '16ER AG60 TiN' },
  endmill_2f: { label: 'Ø12mm End Mill 2-flute', material: 'Solid Carbide', iso: 'CoroMill Plura' },
  endmill_4f: { label: 'Ø10–16mm End Mill 4-flute (slotting)', material: 'TiAlN coated Carbide', note: 'Climb milling' },
  ball_endmill: { label: 'Ø8mm Ball End Mill', material: 'Carbide', note: 'Profile / fillet ops' },
  side_mill: { label: 'Side & Face Cutter Ø100mm', material: 'HSS or Carbide tipped', note: 'Slot milling' },
  grinding_wheel_alumina: { label: 'Aluminum Oxide Grinding Wheel (WA 60 K)', material: 'White Alumina', grit: 'WA60–120 K5V' },
  grinding_wheel_cbn: { label: 'CBN Grinding Wheel', material: 'Cubic Boron Nitride', note: 'For hardened steels > HRC 40' },
  diamond_wheel: { label: 'Diamond Grinding Wheel', material: 'Synthetic Diamond', note: 'For carbide & ceramics' },
  knurl_tool: { label: 'Diamond Knurling Tool', material: 'HSS / Carbide tips', note: 'Straight / diamond pattern' },
  parting_tool: { label: 'Parting / Grooving Insert', material: 'Carbide N-Grade', iso: 'CoroCut QD' },
  hob_cutter: { label: 'Involute Gear Hob', material: 'PM-HSS TiN coated', note: 'Module specific' },
  spline_cutter: { label: 'Involute Spline Hob / Cutter', material: 'PM-HSS', note: 'DIN 5480 standard' },
  chamfer_tool: { label: 'Chamfering Cutter / Deburring Tool', material: 'Carbide', note: '45° standard' },
  lapping_compound: { label: 'Diamond Lapping Compound', material: 'Diamond abrasive', grit: '1–15 μm' },
  superfinish_stone: { label: 'Superfinishing Stone', material: 'Aluminum oxide / CBN stone', note: 'Ra < 0.1 μm achievable' },
};

/* ============================================================
   DECISION ENGINE — Cutting Speed Reference (m/min)
   ============================================================ */
const CUTTING_SPEED = {
  turning: {
    mild_steel:      { rough: 80,  finish: 140 },
    alloy_steel:     { rough: 55,  finish: 90  },
    stainless_steel: { rough: 40,  finish: 70  },
    aluminum:        { rough: 200, finish: 400 },
    cast_iron:       { rough: 60,  finish: 100 },
    brass:           { rough: 150, finish: 300 },
    titanium:        { rough: 20,  finish: 40  },
    tool_steel:      { rough: 30,  finish: 55  },
  },
  milling: {
    mild_steel:      { rough: 60,  finish: 100 },
    alloy_steel:     { rough: 45,  finish: 80  },
    stainless_steel: { rough: 30,  finish: 55  },
    aluminum:        { rough: 300, finish: 600 },
    cast_iron:       { rough: 50,  finish: 90  },
    brass:           { rough: 120, finish: 250 },
    titanium:        { rough: 15,  finish: 30  },
    tool_steel:      { rough: 25,  finish: 45  },
  },
  drilling: {
    mild_steel:      20,
    alloy_steel:     14,
    stainless_steel: 10,
    aluminum:        60,
    cast_iron:       18,
    brass:           45,
    titanium:        8,
    tool_steel:      10,
  },
  grinding: {
    mild_steel:      28, alloy_steel: 25, stainless_steel: 20,
    aluminum:        null, cast_iron: 22, brass: null,
    titanium:        18, tool_steel: 22,
  },
};

/* ============================================================
   DECISION ENGINE — Feature-to-Operation Rules
   ============================================================ */
const FEATURE_RULES = {
  cylindrical: {
    priority: 10,
    operations: [
      { id:'op_face',    name:'Facing',           type:'primary',   seq:10 },
      { id:'op_rough_t', name:'Rough Turning',    type:'primary',   seq:20 },
      { id:'op_semi_t',  name:'Semi-Finish Turning',type:'primary', seq:30 },
    ],
  },
  stepped: {
    priority: 11,
    operations: [
      { id:'op_face',    name:'Facing',           type:'primary',   seq:10 },
      { id:'op_rough_t', name:'Rough Turning',    type:'primary',   seq:20 },
      { id:'op_step_t',  name:'Step Turning',     type:'primary',   seq:35 },
    ],
  },
  taper: {
    priority: 12,
    operations: [
      { id:'op_rough_t', name:'Rough Turning',    type:'primary',   seq:20 },
      { id:'op_taper_t', name:'Taper Turning',    type:'primary',   seq:38 },
    ],
  },
  contour: {
    priority: 13,
    operations: [
      { id:'op_contour', name:'Profile / Contour Milling', type:'primary', seq:40 },
    ],
  },
  flat_surface: {
    priority: 20,
    operations: [
      { id:'op_face_m',  name:'Face Milling',     type:'primary',   seq:15 },
      { id:'op_plan_m',  name:'Slab Milling / Planning', type:'primary', seq:22 },
    ],
  },
  hole: {
    priority: 30,
    operations: [
      { id:'op_center',  name:'Centre Drilling',  type:'secondary', seq:50 },
      { id:'op_drill',   name:'Drilling',         type:'secondary', seq:55 },
    ],
  },
  thread_ext: {
    priority: 40,
    operations: [
      { id:'op_rough_t', name:'Rough Turning',    type:'primary',   seq:20 },
      { id:'op_thread_t',name:'Thread Turning (External)', type:'secondary', seq:65 },
    ],
  },
  thread_int: {
    priority: 41,
    operations: [
      { id:'op_center',  name:'Centre Drilling',  type:'secondary', seq:50 },
      { id:'op_drill',   name:'Drilling (Pre-tap)', type:'secondary', seq:55 },
      { id:'op_tap',     name:'Tapping (Internal Thread)', type:'secondary', seq:70 },
    ],
  },
  slot: {
    priority: 45,
    operations: [
      { id:'op_slot_m',  name:'Slot Milling / Keyway Milling', type:'secondary', seq:60 },
    ],
  },
  groove: {
    priority: 46,
    operations: [
      { id:'op_groove',  name:'Grooving / Undercutting', type:'secondary', seq:62 },
    ],
  },
  knurl: {
    priority: 48,
    operations: [
      { id:'op_knurl',   name:'Knurling',         type:'secondary', seq:68 },
    ],
  },
  chamfer: {
    priority: 50,
    operations: [
      { id:'op_chamfer', name:'Chamfering & Deburring', type:'finishing', seq:80 },
    ],
  },
  fillet: {
    priority: 51,
    operations: [
      { id:'op_fillet',  name:'Fillet / Radius Milling', type:'finishing', seq:82 },
    ],
  },
  heat_treat: {
    priority: 60,
    operations: [
      { id:'op_ht',      name:'Heat Treatment (Hardening + Tempering)', type:'heat', seq:85 },
      { id:'op_clean',   name:'Post-HT Cleaning / Shot Blasting', type:'heat', seq:87 },
    ],
  },
  surface_coat: {
    priority: 65,
    operations: [
      { id:'op_coat',    name:'Surface Coating / Plating', type:'special', seq:95 },
    ],
  },
  gear_teeth: {
    priority: 70,
    operations: [
      { id:'op_hob',     name:'Gear Hobbing',     type:'secondary', seq:58 },
      { id:'op_gear_fin',name:'Gear Shaving / Grinding', type:'finishing', seq:84 },
    ],
  },
  spline: {
    priority: 72,
    operations: [
      { id:'op_spline',  name:'Spline / Serration Milling', type:'secondary', seq:59 },
    ],
  },
};

/* ============================================================
   DECISION ENGINE — Finishing Rules
   ============================================================ */
const FINISHING_RULES = {
  // Surface finish requirement
  fine: (ctx) => {
    const ops = [];
    if (ctx.features.includes('cylindrical') || ctx.features.includes('stepped')) {
      ops.push({ id:'op_fin_t', name:'Finish Turning', type:'finishing', seq:75,
        machine: ctx.production==='mass' ? 'cnc_turning' : 'centre_lathe',
        tool: 'turning_finishing', params:`Ra target: 1.6 μm, DOC: 0.2mm, Feed: 0.08 mm/rev` });
    }
    if (ctx.features.includes('flat_surface')) {
      ops.push({ id:'op_fin_m', name:'Finish Milling', type:'finishing', seq:76,
        machine: ctx.production==='mass' ? 'cnc_machining_centre' : 'vmcc',
        tool: 'endmill_4f', params:`Ra target: 1.6 μm, DOC: 0.3mm, AE: 40%Ø` });
    }
    return ops;
  },
  mirror: (ctx) => {
    const ops = [
      { id:'op_lap', name:'Lapping / Superfinishing', type:'finishing', seq:92,
        machine:'cylindrical_grinder', tool:'superfinish_stone',
        params:`Ra < 0.1 μm, Oscillation: 800–1200 cpm, Pressure: 0.5–2 bar` },
    ];
    return ops;
  },
};

/* ============================================================
   DECISION ENGINE — Tolerance-Based Rules
   ============================================================ */
const TOLERANCE_RULES = {
  fine: (ctx) => {
    const ops = [];
    if (ctx.material && MATERIAL_DB[ctx.material]?.allowsGrinding) {
      if (ctx.features.includes('cylindrical') || ctx.features.includes('stepped')) {
        ops.push({
          id:'op_grind_od', name:'OD Cylindrical Grinding', type:'finishing', seq:88,
          machine: ctx.production==='mass' ? 'cnc_grinder' : 'cylindrical_grinder',
          tool: 'grinding_wheel_alumina',
          params:`IT7 target, Wheel: WA60KV, Sparks-out: 3 passes, Coolant: Water-based`,
        });
      }
      if (ctx.features.includes('hole')) {
        ops.push({
          id:'op_bore_fin', name:'Fine Boring / Reaming', type:'finishing', seq:74,
          machine: ctx.production==='mass' ? 'cnc_machining_centre' : 'radial_drill',
          tool: 'reamer', params:`H7 tolerance, Stock: 0.1–0.15mm, Feed: 0.05 mm/rev`,
        });
      }
    } else if (ctx.material === 'aluminum') {
      ops.push({
        id:'op_fin_t', name:'Diamond Turning (SPDT)', type:'finishing', seq:88,
        machine:'cnc_turning',
        tool:'turning_finishing',
        params:`PCD or CVD insert, DOC: 0.05mm, Feed: 0.02 mm/rev, Ra: 0.4 μm target`,
      });
    }
    return ops;
  },
  ultra: (ctx) => {
    const base = TOLERANCE_RULES.fine(ctx);
    const extra = [];
    if (ctx.features.includes('hole')) {
      extra.push({
        id:'op_hone', name:'Honing (Bore IT5 finish)', type:'finishing', seq:90,
        machine:'cylindrical_grinder',
        tool:'grinding_wheel_cbn',
        params:`IT5 H5 tolerance, Honing stone 150 grit, Crosshatch: 30°–45°, Stock: 0.015mm`,
      });
    }
    if (ctx.features.includes('thread_ext') || ctx.features.includes('thread_int')) {
      extra.push({
        id:'op_thread_grind', name:'Precision Thread Grinding', type:'finishing', seq:89,
        machine:'thread_grinder',
        tool:'grinding_wheel_alumina',
        params:`DIN tolerance 4h/4H, Lead error < 2 μm/300mm`,
      });
    }
    return [...base, ...extra];
  },
  medium: () => [],
  coarse: () => [],
};

/* ============================================================
   DECISION ENGINE — Production Type Rules
   ============================================================ */
function applyProductionRules(ctx, ops) {
  const prod = ctx.production;
  return ops.map(op => {
    const o = { ...op };
    // Upgrade machines for mass/continuous
    if (prod === 'mass' || prod === 'continuous') {
      if (o.machine === 'centre_lathe') o.machine = 'cnc_turning';
      if (o.machine === 'vmcc') o.machine = 'cnc_machining_centre';
      if (o.machine === 'radial_drill') o.machine = 'cnc_drill_tap';
      if (o.machine === 'cylindrical_grinder') o.machine = 'cnc_grinder';
    }
    return o;
  });
}

/* ============================================================
   DECISION ENGINE — Machine Selection Logic
   ============================================================ */
function selectMachine(opId, ctx) {
  const prod = ctx.production;
  const mass = prod === 'mass' || prod === 'continuous';
  const map = {
    op_face:     mass ? 'cnc_turning'           : 'centre_lathe',
    op_rough_t:  mass ? 'cnc_turning'           : 'centre_lathe',
    op_semi_t:   mass ? 'cnc_turning'           : 'centre_lathe',
    op_step_t:   mass ? 'cnc_turning'           : 'centre_lathe',
    op_taper_t:  mass ? 'cnc_turning'           : 'centre_lathe',
    op_fin_t:    mass ? 'cnc_turning'           : 'centre_lathe',
    op_face_m:   mass ? 'cnc_machining_centre'  : 'vmcc',
    op_plan_m:   mass ? 'cnc_machining_centre'  : 'vmcc',
    op_contour:  'cnc_machining_centre',
    op_center:   mass ? 'cnc_machining_centre'  : 'radial_drill',
    op_drill:    mass ? 'cnc_drill_tap'         : 'radial_drill',
    op_tap:      mass ? 'cnc_drill_tap'         : 'radial_drill',
    op_bore_fin: mass ? 'cnc_machining_centre'  : 'radial_drill',
    op_thread_t: mass ? 'cnc_turning'           : 'centre_lathe',
    op_slot_m:   mass ? 'cnc_machining_centre'  : 'vmcc',
    op_groove:   mass ? 'cnc_turning'           : 'centre_lathe',
    op_knurl:    mass ? 'cnc_turning'           : 'centre_lathe',
    op_chamfer:  mass ? 'cnc_machining_centre'  : 'vmcc',
    op_fillet:   mass ? 'cnc_machining_centre'  : 'vmcc',
    op_grind_od: mass ? 'cnc_grinder'           : 'cylindrical_grinder',
    op_thread_grind: 'thread_grinder',
    op_lap:      'cylindrical_grinder',
    op_hob:      'gear_hobber',
    op_gear_fin: 'cnc_grinder',
    op_spline:   mass ? 'cnc_machining_centre'  : 'milling_dividing',
    op_ht:       'heat_treatment_furnace',
    op_clean:    'shot_blast',
    op_coat:     null,
    op_inspect:  'cmm',
    op_surface_inspect: 'surface_roughness_tester',
    op_fin_m:    mass ? 'cnc_machining_centre'  : 'vmcc',
  };
  return map[opId] || null;
}

/* ============================================================
   DECISION ENGINE — Tool Selection Logic
   ============================================================ */
function selectTool(opId, ctx) {
  const mat = ctx.material;
  const isHard = mat === 'tool_steel' || mat === 'alloy_steel';
  const isSoft = mat === 'aluminum' || mat === 'brass';

  const map = {
    op_face:         isHard ? 'turning_cbn' : 'turning_roughing',
    op_rough_t:      isHard ? 'turning_cbn' : 'turning_roughing',
    op_semi_t:       'turning_roughing',
    op_step_t:       'turning_roughing',
    op_taper_t:      'turning_roughing',
    op_fin_t:        isHard ? 'turning_cbn' : 'turning_finishing',
    op_face_m:       'facing_tool',
    op_plan_m:       'facing_tool',
    op_contour:      'ball_endmill',
    op_center:       'drill_hss',
    op_drill:        isSoft ? 'drill_carbide' : 'drill_indexable',
    op_tap:          'thread_tap',
    op_bore_fin:     'boring_bar',
    op_thread_t:     'thread_insert_tool',
    op_slot_m:       'endmill_4f',
    op_groove:       'parting_tool',
    op_knurl:        'knurl_tool',
    op_chamfer:      'chamfer_tool',
    op_fillet:       'ball_endmill',
    op_grind_od:     isHard ? 'grinding_wheel_cbn' : 'grinding_wheel_alumina',
    op_thread_grind: 'grinding_wheel_alumina',
    op_lap:          'superfinish_stone',
    op_hob:          'hob_cutter',
    op_gear_fin:     'grinding_wheel_cbn',
    op_spline:       'spline_cutter',
    op_fin_m:        'endmill_4f',
  };
  return map[opId] || null;
}

/* ============================================================
   DECISION ENGINE — Cutting Parameter Calculator
   ============================================================ */
function calcCuttingParams(opId, ctx) {
  const mat = ctx.material || 'mild_steel';
  const dia = parseFloat(ctx.diameter) || 50;
  const speed_db = CUTTING_SPEED;

  let vc = 100, feed = 0.25, doc = 2.0, n = 0;

  if (['op_face','op_rough_t','op_semi_t','op_step_t','op_taper_t'].includes(opId)) {
    vc = speed_db.turning[mat]?.rough || 80;
    feed = 0.25; doc = 2.0;
    n = Math.round((1000 * vc) / (Math.PI * dia));
    return `Vc: ${vc} m/min | n: ${n} RPM | f: ${feed} mm/rev | DOC: ${doc} mm`;
  }
  if (opId === 'op_fin_t') {
    vc = speed_db.turning[mat]?.finish || 140;
    feed = 0.08; doc = 0.3;
    n = Math.round((1000 * vc) / (Math.PI * dia));
    return `Vc: ${vc} m/min | n: ${n} RPM | f: ${feed} mm/rev | DOC: ${doc} mm`;
  }
  if (['op_face_m','op_plan_m','op_contour','op_slot_m','op_fin_m'].includes(opId)) {
    vc = speed_db.milling[mat]?.rough || 60;
    feed = 0.12; doc = 1.5;
    return `Vc: ${vc} m/min | fz: ${feed} mm/tooth | DOC: ${doc} mm | ae: 60%D`;
  }
  if (['op_center','op_drill'].includes(opId)) {
    vc = speed_db.drilling[mat] || 20;
    const holeDia = parseFloat(ctx.holeDia) || 12;
    n = Math.round((1000 * vc) / (Math.PI * holeDia));
    return `Vc: ${vc} m/min | n: ${n} RPM | f: 0.15–0.25 mm/rev | Peck: ${(holeDia*0.5).toFixed(1)} mm`;
  }
  if (opId === 'op_grind_od') {
    return `Vw: 25 m/min | Vs: 28 m/s | In-feed: 0.005 mm/pass | Spark-out: 3 passes`;
  }
  if (opId === 'op_thread_t') {
    const pitch = ctx.threadPitch || 1.5;
    return `Feed = Pitch = ${pitch} mm/rev | Passes: 8–12 | Depth/pass: 0.05–0.15 mm`;
  }
  return `Refer to tool manufacturer data sheet`;
}

/* ============================================================
   DECISION ENGINE — Main Generative Engine
   ============================================================ */
function runDecisionEngine(input) {
  const ctx = {
    material:    input.material,
    production:  input.production,
    tolerance:   input.tolerance,
    surfFinish:  input.surfFinish,
    features:    input.features,
    diameter:    input.diameter,
    length:      input.length,
    width:       input.width,
    thickness:   input.thickness,
    holeDia:     input.holeDia,
    holeDepth:   input.holeDepth,
    threadPitch: input.threadPitch,
    taperAngle:  input.taperAngle,
    quantity:    input.quantity,
    complexity:  input.complexity,
  };

  const opsMap = new Map(); // deduplicated by op id

  // ── 1. Collect feature operations ──
  for (const feat of ctx.features) {
    const rule = FEATURE_RULES[feat];
    if (!rule) continue;
    for (const op of rule.operations) {
      if (!opsMap.has(op.id)) {
        opsMap.set(op.id, { ...op });
      }
    }
  }

  // ── 2. Apply tolerance-based finishing rules ──
  if (ctx.tolerance && TOLERANCE_RULES[ctx.tolerance]) {
    const tolOps = TOLERANCE_RULES[ctx.tolerance](ctx);
    for (const op of tolOps) {
      if (!opsMap.has(op.id)) opsMap.set(op.id, { ...op });
    }
  }

  // ── 3. Apply surface finish rules ──
  if (ctx.surfFinish === 'fine' || ctx.surfFinish === 'mirror') {
    const finOps = FINISHING_RULES[ctx.surfFinish] ? FINISHING_RULES[ctx.surfFinish](ctx) : [];
    for (const op of finOps) {
      if (!opsMap.has(op.id)) opsMap.set(op.id, { ...op });
    }
  }
  if (ctx.surfFinish === 'mirror') {
    const lapOps = FINISHING_RULES.mirror(ctx);
    for (const op of lapOps) {
      if (!opsMap.has(op.id)) opsMap.set(op.id, { ...op });
    }
  }

  // ── 4. Add mandatory inspection ──
  opsMap.set('op_inspect', {
    id: 'op_inspect', name: 'Dimensional & Geometric Inspection (CMM)',
    type: 'inspect', seq: 97,
  });
  if (ctx.surfFinish === 'fine' || ctx.surfFinish === 'mirror') {
    opsMap.set('op_surface_inspect', {
      id: 'op_surface_inspect', name: 'Surface Roughness Verification',
      type: 'inspect', seq: 98,
    });
  }
  opsMap.set('op_final', {
    id: 'op_final', name: 'Final Quality Release & Documentation',
    type: 'inspect', seq: 100,
  });

  // ── 5. Assign machines & tools ──
  let ops = Array.from(opsMap.values()).map(op => {
    const machineId = op.machine || selectMachine(op.id, ctx);
    const toolId    = op.tool    || selectTool(op.id, ctx);
    const params    = op.params  || calcCuttingParams(op.id, ctx);
    return {
      ...op,
      machine:    machineId,
      machineObj: machineId ? MACHINE_DB[machineId] : null,
      toolId,
      toolObj:    toolId ? TOOL_DB[toolId] : null,
      params,
    };
  });

  // ── 6. Apply production rules (machine upgrades) ──
  ops = applyProductionRules(ctx, ops);

  // ── 7. Sort by sequence ──
  ops.sort((a, b) => a.seq - b.seq);

  // ── 8. Renumber sequentially ──
  ops = ops.map((op, i) => ({ ...op, opNo: (i + 1) * 10 }));

  return { ops, ctx };
}

/* ============================================================
   INPUT LAYER — Read & Validate
   ============================================================ */
function readInputs() {
  const features = Array.from(document.querySelectorAll('.feat-cb:checked')).map(cb => cb.value);
  return {
    material:    document.getElementById('material').value,
    production:  document.getElementById('production').value,
    tolerance:   document.getElementById('tolerance').value,
    surfFinish:  document.getElementById('surfFinish').value,
    diameter:    document.getElementById('diameter').value,
    length:      document.getElementById('length').value,
    width:       document.getElementById('width').value,
    thickness:   document.getElementById('thickness').value,
    holeDia:     document.getElementById('holeDia').value,
    holeDepth:   document.getElementById('holeDepth').value,
    threadPitch: document.getElementById('threadPitch').value,
    taperAngle:  document.getElementById('taperAngle').value,
    quantity:    document.getElementById('quantity').value,
    complexity:  document.getElementById('complexity').value,
    features,
  };
}

function validateInputs(inp) {
  if (!inp.material) return 'Please select a material.';
  if (!inp.production) return 'Please select a production type.';
  if (inp.features.length === 0) return 'Please select at least one part feature.';
  if (inp.features.includes('hole') && !inp.holeDia)
    return 'Hole feature selected — please enter hole diameter.';
  if (inp.features.includes('thread_ext') || inp.features.includes('thread_int'))
    if (!inp.threadPitch) return 'Thread feature selected — please enter thread pitch.';
  if (inp.features.includes('taper') && !inp.taperAngle)
    return 'Taper feature selected — please enter taper angle.';
  return null;
}

/* ============================================================
   OUTPUT GENERATOR — Build HTML
   ============================================================ */
function buildOutputHTML(result) {
  const { ops, ctx } = result;
  const mat = MATERIAL_DB[ctx.material] || {};
  const materialLabel = mat.label || ctx.material;
  const qty = ctx.quantity || '1';
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
  const planId = 'SC-' + now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(Math.floor(Math.random()*9000)+1000);

  // Collect unique machines & tools
  const usedMachines = [...new Set(ops.filter(o=>o.machineObj).map(o=>o.machine))];
  const usedTools    = [...new Set(ops.filter(o=>o.toolObj).map(o=>o.toolId))];

  // Cutting speeds for table
  const speedData = [];
  const turning_ops = ops.filter(o=>['op_rough_t','op_fin_t','op_semi_t'].includes(o.id));
  const milling_ops = ops.filter(o=>['op_face_m','op_slot_m','op_fin_m'].includes(o.id));
  const drill_ops   = ops.filter(o=>o.id==='op_drill');
  if (turning_ops.length) {
    const vcs = CUTTING_SPEED.turning[ctx.material] || {rough:80,finish:140};
    speedData.push({ process:'Turning (Rough)',   vc:`${vcs.rough} m/min`,  feed:'0.25 mm/rev', doc:'2.0 mm'  });
    speedData.push({ process:'Turning (Finish)',  vc:`${vcs.finish} m/min`, feed:'0.08 mm/rev', doc:'0.3 mm'  });
  }
  if (milling_ops.length) {
    const vcm = CUTTING_SPEED.milling[ctx.material] || {rough:60,finish:100};
    speedData.push({ process:'Milling (Rough)',   vc:`${vcm.rough} m/min`,  feed:'0.12 mm/tooth', doc:'1.5 mm' });
    speedData.push({ process:'Milling (Finish)',  vc:`${vcm.finish} m/min`, feed:'0.06 mm/tooth', doc:'0.5 mm' });
  }
  if (drill_ops.length) {
    const vcd = CUTTING_SPEED.drilling[ctx.material] || 20;
    speedData.push({ process:'Drilling',          vc:`${vcd} m/min`,        feed:'0.18 mm/rev',   doc:'Full'   });
  }

  // Priority class
  function getPriClass(type) {
    if (type==='primary')   return 'priority-high';
    if (type==='finishing') return 'priority-finish';
    if (type==='inspect')   return 'priority-inspect';
    if (type==='heat')      return 'priority-critical';
    if (type==='special')   return 'priority-critical';
    return 'priority-normal';
  }

  function getBadge(type) {
    if (type==='primary')   return '<span class="op-badge badge-primary">PRIMARY</span>';
    if (type==='secondary') return '<span class="op-badge badge-secondary">SECONDARY</span>';
    if (type==='finishing') return '<span class="op-badge badge-finish">FINISHING</span>';
    if (type==='inspect')   return '<span class="op-badge badge-inspect">INSPECTION</span>';
    if (type==='heat')      return '<span class="op-badge badge-heat">HEAT TREAT</span>';
    if (type==='special')   return '<span class="op-badge badge-special">SPECIAL</span>';
    return '';
  }

  // Group ops by section
  const sections = [
    { label:'PRIMARY SHAPING OPERATIONS',   types:['primary']              },
    { label:'SECONDARY FEATURE OPERATIONS', types:['secondary']            },
    { label:'FINISHING OPERATIONS',         types:['finishing']            },
    { label:'HEAT TREATMENT & COATING',     types:['heat','special']       },
    { label:'INSPECTION & QUALITY',         types:['inspect']              },
  ];

  let opHtml = '';
  sections.forEach(sec => {
    const secOps = ops.filter(o => sec.types.includes(o.type));
    if (!secOps.length) return;
    opHtml += `<div class="op-section-title">${sec.label}</div>`;
    secOps.forEach(op => {
      const machLabel = op.machineObj ? op.machineObj.label : (op.machine ? op.machine.replace(/_/g,' ').toUpperCase() : '—');
      const toolLabel = op.toolObj    ? op.toolObj.label    : (op.toolId  ? op.toolId.replace(/_/g,' ')               : '—');
      const toolMat   = op.toolObj    ? op.toolObj.material : '';
      opHtml += `
        <div class="op-card ${getPriClass(op.type)}" style="animation-delay:${secOps.indexOf(op)*0.06}s">
          <div class="op-number">${String(op.opNo).padStart(2,'0')}</div>
          <div class="op-body">
            <div class="op-title">
              ${op.name}
              ${getBadge(op.type)}
            </div>
            <div class="op-details">
              <div class="op-detail-item">
                <span class="op-detail-label">MACHINE</span>
                <span class="op-detail-value">${machLabel}</span>
              </div>
              <div class="op-detail-item">
                <span class="op-detail-label">CUTTING TOOL</span>
                <span class="op-detail-value">${toolLabel}</span>
              </div>
              <div class="op-detail-item">
                <span class="op-detail-label">TOOL MATERIAL</span>
                <span class="op-detail-value">${toolMat || '—'}</span>
              </div>
            </div>
            ${op.params ? `<div class="op-params"><span>⚙</span>${op.params}</div>` : ''}
          </div>
        </div>`;
    });
  });

  // Flow diagram
  let flowHtml = '<div class="process-flow"><div class="flow-row">';
  const flowOps = ops.filter(o => o.type !== 'inspect').slice(0, 10);
  flowOps.forEach((op, i) => {
    flowHtml += `
      <div class="flow-node">
        <span class="flow-num">${op.opNo}</span>
        <div class="flow-box">${op.name.split('/')[0].trim()}</div>
      </div>`;
    if (i < flowOps.length - 1) flowHtml += `<div class="flow-arrow">→</div>`;
  });
  if (ops.length > 10) flowHtml += `<div class="flow-arrow">→</div><div class="flow-node"><div class="flow-box">+${ops.length-10} more</div></div>`;
  flowHtml += '</div></div>';

  // Machines list
  const machListHtml = usedMachines.map(m => {
    const md = MACHINE_DB[m];
    return `<div class="summary-list-item">${md ? md.label : m}</div>`;
  }).join('');

  // Tools list
  const toolListHtml = usedTools.slice(0,8).map(t => {
    const td = TOOL_DB[t];
    return `<div class="summary-list-item">${td ? td.label : t}</div>`;
  }).join('');

  // Speed table
  let speedTableHtml = '';
  if (speedData.length) {
    speedTableHtml = `
      <div class="op-section-title">RECOMMENDED CUTTING PARAMETERS</div>
      <table class="params-table">
        <thead><tr>
          <th>OPERATION</th><th>CUTTING SPEED (Vc)</th><th>FEED RATE</th><th>DEPTH OF CUT</th>
        </tr></thead>
        <tbody>
          ${speedData.map(r=>`<tr>
            <td>${r.process}</td>
            <td class="val-highlight">${r.vc}</td>
            <td class="val-highlight">${r.feed}</td>
            <td>${r.doc}</td>
          </tr>`).join('')}
        </tbody>
      </table>`;
  }

  // Material notes
  const matNotes = mat.notes ? `
    <div class="op-section-title">MATERIAL NOTES</div>
    <div style="background:rgba(0,0,0,0.4);border:1px solid var(--border);border-left:3px solid var(--warn);padding:12px 16px;border-radius:3px;font-family:var(--font-mono);font-size:11px;color:var(--text-dim);line-height:1.8;">
      <strong style="color:var(--warn)">⚠ ${mat.label}</strong><br>
      Machinability Index: <strong style="color:var(--accent)">${(mat.machinability*100).toFixed(0)}%</strong> &nbsp;|&nbsp;
      Hardness: <strong style="color:var(--accent)">${mat.hardness}</strong> &nbsp;|&nbsp;
      Coolant: <strong style="color:var(--accent)">${mat.coolant}</strong><br>
      ${mat.notes}
    </div>` : '';

  const prodMap = { single:'Single / Prototype', batch:'Batch Production', mass:'Mass Production', continuous:'Continuous Production' };
  const tolMap  = { coarse:'Coarse (IT14–IT16)', medium:'Medium (IT9–IT11)', fine:'Fine (IT6–IT8)', ultra:'Ultra-Fine (IT4–IT5)' };
  const sfMap   = { rough:'Rough (Ra 12.5–25μm)', medium:'Medium (Ra 3.2–6.3μm)', fine:'Fine (Ra 0.8–1.6μm)', mirror:'Mirror (Ra<0.1μm)' };

  return `
    <!-- Route Sheet Header -->
    <div class="route-header">
      <div class="route-header-grid">
        <div class="route-meta-item">
          <span class="route-meta-label">PLAN ID</span>
          <span class="route-meta-value highlight">${planId}</span>
        </div>
        <div class="route-meta-item">
          <span class="route-meta-label">DATE</span>
          <span class="route-meta-value">${dateStr}</span>
        </div>
        <div class="route-meta-item">
          <span class="route-meta-label">OPERATIONS</span>
          <span class="route-meta-value highlight">${ops.length}</span>
        </div>
        <div class="route-meta-item">
          <span class="route-meta-label">QUANTITY</span>
          <span class="route-meta-value">${qty} pcs</span>
        </div>
      </div>
    </div>

    <!-- Summary tags -->
    <div class="summary-tags">
      <span class="summary-tag tag-material">▶ ${materialLabel}</span>
      <span class="summary-tag tag-production">${prodMap[ctx.production] || ctx.production}</span>
      ${ctx.tolerance ? `<span class="summary-tag tag-tolerance">${tolMap[ctx.tolerance]}</span>` : ''}
      ${ctx.surfFinish ? `<span class="summary-tag tag-finish">${sfMap[ctx.surfFinish]}</span>` : ''}
    </div>

    <!-- Metrics strip -->
    <div class="metrics-strip">
      <div class="metric-cell">
        <div class="metric-val">${ops.length}</div>
        <div class="metric-label">TOTAL OPS</div>
      </div>
      <div class="metric-cell">
        <div class="metric-val">${usedMachines.length}</div>
        <div class="metric-label">MACHINES</div>
      </div>
      <div class="metric-cell">
        <div class="metric-val">${usedTools.length}</div>
        <div class="metric-label">TOOLS</div>
      </div>
      <div class="metric-cell">
        <div class="metric-val">${ctx.features.length}</div>
        <div class="metric-label">FEATURES</div>
      </div>
    </div>

    <!-- Process Flow -->
    <div class="op-section-title">OPERATION SEQUENCE FLOW</div>
    ${flowHtml}

    <!-- Operations -->
    ${opHtml}

    <!-- Cutting Parameters -->
    ${speedTableHtml}

    <!-- Machines & Tools Summary -->
    <div class="op-section-title">RESOURCES SUMMARY</div>
    <div class="summary-section">
      <div class="summary-card">
        <div class="summary-card-title">MACHINE TOOLS REQUIRED</div>
        ${machListHtml || '<div class="summary-list-item" style="color:var(--text-mute)">None specified</div>'}
      </div>
      <div class="summary-card">
        <div class="summary-card-title">CUTTING TOOLS REQUIRED</div>
        ${toolListHtml || '<div class="summary-list-item" style="color:var(--text-mute)">None specified</div>'}
      </div>
    </div>

    <!-- Material Notes -->
    ${matNotes}
  `;
}

/* ============================================================
   MAIN — Generate Process Plan
   ============================================================ */
let currentPlan = null;

function generateProcessPlan() {
  const inp = readInputs();
  const validationErr = validateInputs(inp);
  const msgEl = document.getElementById('validationMsg');

  if (validationErr) {
    msgEl.textContent = '⚠ ' + validationErr;
    msgEl.style.color = 'var(--danger)';
    shake(document.getElementById('generateBtn'));
    return;
  }
  msgEl.textContent = '';

  // Loading state
  const btn = document.getElementById('generateBtn');
  btn.classList.add('loading');
  btn.querySelector('.btn-text').textContent = 'GENERATING';

  setTimeout(() => {
    try {
      const result = runDecisionEngine(inp);
      currentPlan = result;
      const html = buildOutputHTML(result);

      const placeholder = document.getElementById('outputPlaceholder');
      const content     = document.getElementById('outputContent');
      const actions     = document.getElementById('outputActions');

      placeholder.style.display = 'none';
      content.style.display = 'block';
      content.innerHTML = html;
      actions.style.display = 'flex';

      // Scroll output into view on mobile
      document.getElementById('outputPanel').scrollIntoView({ behavior:'smooth', block:'start' });
      showToast(`✓ Process plan generated — ${result.ops.length} operations`);

    } catch(e) {
      console.error(e);
      showToast('Error generating plan. Check console.');
    }

    btn.classList.remove('loading');
    btn.querySelector('.btn-text').textContent = 'GENERATE PROCESS PLAN';
  }, 800);
}

/* ============================================================
   LOGIC PANEL — Architecture Documentation
   ============================================================ */
document.getElementById('openLogicPanel').addEventListener('click', openLogicPanel);

function openLogicPanel() {
  const panel   = document.getElementById('logicPanel');
  const overlay = document.getElementById('overlay');
  const body    = document.getElementById('logicPanelBody');
  body.innerHTML = buildArchitectureHTML();
  panel.classList.add('open');
  overlay.classList.add('active');
}

function closeLogicPanel() {
  document.getElementById('logicPanel').classList.remove('open');
  document.getElementById('overlay').classList.remove('active');
}

function buildArchitectureHTML() {
  return `
    <!-- Tab navigation -->
    <div class="logic-tabs">
      <button class="logic-tab active" onclick="switchTab(this,'tab-arch')">Architecture</button>
      <button class="logic-tab" onclick="switchTab(this,'tab-engine')">Decision Engine</button>
      <button class="logic-tab" onclick="switchTab(this,'tab-pseudo')">Pseudocode</button>
      <button class="logic-tab" onclick="switchTab(this,'tab-rules')">Rule Base</button>
      <button class="logic-tab" onclick="switchTab(this,'tab-standards')">Standards</button>
    </div>

    <!-- Architecture Tab -->
    <div class="logic-section active" id="tab-arch">
      <div class="arch-section">
        <div class="arch-section-title">System Architecture — SmartCAPP v3.0</div>
        <p class="arch-text">SmartCAPP implements a <strong>Generative CAPP</strong> architecture where process plans are automatically derived from part descriptions using a hierarchical rule-based inference engine — no human intervention required after initial input.</p>
      </div>

      <div class="arch-section">
        <div class="arch-section-title">5-Layer Architecture</div>
        <div class="layer-diagram">
          <div class="layer-box layer-1">▶ LAYER 1 — INPUT LAYER<br><span style="font-size:10px;opacity:0.7">Feature selection · Geometry · Material · Tolerance · Production type</span></div>
          <div class="layer-arrow">↓</div>
          <div class="layer-box layer-2">▶ LAYER 2 — FEATURE RECOGNITION<br><span style="font-size:10px;opacity:0.7">Part classification · Feature decomposition · Complexity assessment</span></div>
          <div class="layer-arrow">↓</div>
          <div class="layer-box layer-3">▶ LAYER 3 — DECISION ENGINE<br><span style="font-size:10px;opacity:0.7">Rule-based inference · Machine/tool selection · Parameter calculation</span></div>
          <div class="layer-arrow">↓</div>
          <div class="layer-box layer-4">▶ LAYER 4 — OPTIMIZATION ENGINE<br><span style="font-size:10px;opacity:0.7">Sequence optimization · Deduplication · Production-type adjustment</span></div>
          <div class="layer-arrow">↓</div>
          <div class="layer-box layer-5">▶ LAYER 5 — OUTPUT GENERATOR<br><span style="font-size:10px;opacity:0.7">Route sheet · Operation cards · Cutting parameters · Quality plan</span></div>
        </div>
      </div>

      <div class="arch-section">
        <div class="arch-section-title">Knowledge Base Structure</div>
        <p class="arch-text">The system embeds 4 knowledge databases in memory:
        <br><strong>• MATERIAL_DB</strong> — 8 materials with machinability, hardness, speed factors, coolant, coating recommendations
        <br><strong>• MACHINE_DB</strong> — 18 machine types with capabilities and production suitability
        <br><strong>• TOOL_DB</strong> — 25+ tools with ISO designations and substrate grades
        <br><strong>• CUTTING_SPEED</strong> — Vc/feed/DOC tables per material × process combination
        </p>
      </div>

      <div class="arch-section">
        <div class="arch-section-title">Generative vs Variant CAPP</div>
        <p class="arch-text">SmartCAPP uses <strong>Generative CAPP</strong>: each plan is synthesized from scratch using inference rules applied to the input part description. This is in contrast to Variant CAPP which retrieves pre-existing plans for similar parts. Generative systems are more flexible and are the industry direction for CIM integration.</p>
      </div>
    </div>

    <!-- Decision Engine Tab -->
    <div class="logic-section" id="tab-engine">
      <div class="arch-section">
        <div class="arch-section-title">Decision Engine Flow</div>
        <p class="arch-text">The engine processes inputs in 8 ordered steps to ensure a correct, deduplicated, optimally-sequenced process plan:</p>
        <div class="pseudo-block"><span class="kw">STEP 1:</span> <span class="var">collectFeatureOperations</span>()
  For each selected feature → lookup FEATURE_RULES[]
  Add to opsMap with deduplication (Map by opId)
  Merge overlapping ops (e.g. centre drill is shared)

<span class="kw">STEP 2:</span> <span class="var">applyToleranceRules</span>()
  IF tolerance = fine   → add grinding, reaming ops
  IF tolerance = ultra  → add grinding + honing + thread grinding
  Dedup against opsMap

<span class="kw">STEP 3:</span> <span class="var">applySurfaceFinishRules</span>()
  IF surfFinish = fine   → add finish turning/milling
  IF surfFinish = mirror → add lapping / superfinishing

<span class="kw">STEP 4:</span> <span class="var">addMandatoryInspection</span>()
  Always append: CMM inspection
  If fine/mirror finish: add surface roughness test
  Always append: Final QC release

<span class="kw">STEP 5:</span> <span class="var">selectMachines</span>()
  For each op → apply machine selection rules
  mass/continuous → upgrade to CNC variants

<span class="kw">STEP 6:</span> <span class="var">selectTools</span>()
  material context → choose substrate (HSS/carbide/CBN/PCD)
  operation type → choose geometry (insert/endmill/drill)

<span class="kw">STEP 7:</span> <span class="var">calculateCuttingParameters</span>()
  Vc from CUTTING_SPEED[process][material]
  n = 1000×Vc / (π×D)  (RPM)
  Feed and DOC from empirical tables

<span class="kw">STEP 8:</span> <span class="var">sortAndRenumber</span>()
  Sort by seq value (primary → secondary → finish → inspect)
  Renumber opNo in increments of 10
</div>
      </div>

      <div class="arch-section">
        <div class="arch-section-title">Machine Selection Logic</div>
        <p class="arch-text">Machine selection follows a priority hierarchy:</p>
        <div class="code-block"><span class="cm">// Machine upgrade rule (production-sensitive)</span>
<span class="kw">IF</span> production === <span class="str">'mass'</span> || production === <span class="str">'continuous'</span>:
  centre_lathe         → cnc_turning
  vmcc                 → cnc_machining_centre
  radial_drill         → cnc_drill_tap
  cylindrical_grinder  → cnc_grinder

<span class="cm">// Feature-driven primary machine selection</span>
<span class="kw">IF</span> feature.cylindrical || .stepped || .taper:
  → Lathe (centre or CNC turning)
<span class="kw">IF</span> feature.flat_surface || .slot || .contour:
  → Milling machine (VMC or CNC MC)
<span class="kw">IF</span> tolerance.fine && material.allowsGrinding:
  → Cylindrical/surface grinder
<span class="kw">IF</span> tolerance.ultra && feature.hole:
  → Honing machine
<span class="kw">IF</span> feature.gear_teeth:
  → Gear hobbing machine
</div>
      </div>

      <div class="arch-section">
        <div class="arch-section-title">Tool Substrate Selection Logic</div>
        <p class="arch-text">Tool material is auto-selected based on workpiece material:</p>
        <div class="code-block"><span class="cm">// Tool substrate decision tree</span>
<span class="kw">IF</span> material === <span class="str">'tool_steel'</span> || <span class="str">'alloy_steel'</span>:
  turning ops  → CBN inserts (CNGA grade)
  milling ops  → TiAlN-coated carbide
<span class="kw">ELSE IF</span> material === <span class="str">'stainless_steel'</span>:
  → Cermet / PVD-TiAlN coated carbide
  → High-pressure coolant mandatory
<span class="kw">ELSE IF</span> material === <span class="str">'aluminum'</span>:
  → DLC / ZrN coated or uncoated polished carbide
  → High Vc (200–400 m/min turning)
<span class="kw">ELSE IF</span> material === <span class="str">'titanium'</span>:
  → AlTiN coated carbide
  → Low Vc (20–40 m/min), flood coolant mandatory
<span class="kw">ELSE</span>:
  → Standard TiN-coated carbide
</div>
      </div>
    </div>

    <!-- Pseudocode Tab -->
    <div class="logic-section" id="tab-pseudo">
      <div class="arch-section">
        <div class="arch-section-title">Full System Pseudocode</div>
        <div class="pseudo-block"><span class="cm">// SmartCAPP — Generative CAPP System</span>
<span class="cm">// Pseudocode — Industry-Level Logic</span>

<span class="kw">FUNCTION</span> <span class="var">SMARTCAPP_MAIN</span>(userInput):
  INPUT:
    material, production, tolerance, surfFinish
    features[], diameter, length, holeDia, threadPitch
    taperAngle, quantity, complexity

  <span class="cm">// Phase 1: Validate</span>
  IF material = NULL OR production = NULL:
    RETURN error("Material and production required")
  IF features[] is EMPTY:
    RETURN error("At least one feature required")

  <span class="cm">// Phase 2: Build context object</span>
  ctx ← BUILD_CONTEXT(userInput)

  <span class="cm">// Phase 3: Collect operations (deduplicated)</span>
  opsMap ← NEW HashMap()
  FOR EACH feature IN ctx.features:
    rule ← FEATURE_RULES[feature]
    FOR EACH op IN rule.operations:
      IF NOT opsMap.contains(op.id):
        opsMap.add(op.id, op)

  <span class="cm">// Phase 4: Tolerance overlay</span>
  tolOps ← TOLERANCE_RULES[ctx.tolerance](ctx)
  FOR EACH op IN tolOps:
    IF NOT opsMap.contains(op.id):
      opsMap.add(op.id, op)

  <span class="cm">// Phase 5: Surface finish overlay</span>
  IF ctx.surfFinish IN ['fine', 'mirror']:
    finOps ← FINISH_RULES[ctx.surfFinish](ctx)
    MERGE finOps INTO opsMap (dedup)

  <span class="cm">// Phase 6: Mandatory inspection</span>
  opsMap.add('op_inspect', CMM_INSPECTION)
  IF ctx.surfFinish IN ['fine','mirror']:
    opsMap.add('op_surface_inspect', SURFACE_TEST)
  opsMap.add('op_final', FINAL_QC)

  <span class="cm">// Phase 7: Machine & tool assignment</span>
  FOR EACH op IN opsMap:
    op.machine ← SELECT_MACHINE(op.id, ctx)
    op.tool    ← SELECT_TOOL(op.id, ctx)
    op.params  ← CALC_CUTTING_PARAMS(op.id, ctx)

  <span class="cm">// Phase 8: Production-type upgrade</span>
  IF ctx.production IN ['mass','continuous']:
    UPGRADE_MACHINES(opsMap)

  <span class="cm">// Phase 9: Sequence optimization</span>
  ops ← SORT(opsMap, by=op.seq)
  ops ← RENUMBER(ops, step=10)

  <span class="cm">// Phase 10: Output generation</span>
  routeSheet ← BUILD_ROUTE_SHEET(ops, ctx)
  RETURN routeSheet
</div>
      </div>

      <div class="arch-section">
        <div class="arch-section-title">Cutting Speed Calculation</div>
        <div class="pseudo-block"><span class="cm">// Spindle speed from cutting speed</span>
<span class="kw">FUNCTION</span> <span class="var">CALC_RPM</span>(Vc, diameter):
  <span class="cm">// n = 1000 × Vc / (π × D)</span>
  <span class="kw">RETURN</span> ROUND((1000 × Vc) / (π × diameter))

<span class="cm">// Material-specific speed lookup</span>
<span class="kw">FUNCTION</span> <span class="var">GET_SPEED</span>(process, material, condition):
  table ← CUTTING_SPEED[process][material]
  IF condition = 'rough' : RETURN table.rough
  IF condition = 'finish': RETURN table.finish
  RETURN table.rough  <span class="cm">// default</span>

<span class="cm">// Example: Mild steel turning rough</span>
Vc ← GET_SPEED('turning', 'mild_steel', 'rough')  <span class="cm">// = 80 m/min</span>
n  ← CALC_RPM(80, 50)  <span class="cm">// = 509 RPM for Ø50mm</span>
</div>
      </div>
    </div>

    <!-- Rule Base Tab -->
    <div class="logic-section" id="tab-rules">
      <div class="arch-section">
        <div class="arch-section-title">Feature → Operation Mapping</div>
        <div class="code-block"><span class="cm">// Cylindrical / Shaft</span>
cylindrical  → [Facing, Rough Turning, Semi-Finish Turning]
stepped      → [Facing, Rough Turning, Step Turning]
taper        → [Rough Turning, Taper Turning]
contour      → [Profile/Contour Milling] (CNC MC required)

<span class="cm">// Flat / Prismatic</span>
flat_surface → [Face Milling, Slab Milling]

<span class="cm">// Secondary Features</span>
hole         → [Centre Drilling, Drilling]
thread_ext   → [Rough Turning, Thread Turning (External)]
thread_int   → [Centre Drilling, Drilling, Tapping]
slot         → [Slot/Keyway Milling]
groove       → [Grooving/Undercutting]
knurl        → [Knurling]
gear_teeth   → [Gear Hobbing, Gear Shaving/Grinding]
spline       → [Spline Milling]

<span class="cm">// Finishing</span>
chamfer      → [Chamfering & Deburring]
fillet       → [Fillet/Radius Milling]

<span class="cm">// Special</span>
heat_treat   → [HT: Hardening + Tempering, Shot Blasting]
surface_coat → [Surface Coating/Plating]

<span class="cm">// Tolerance overlays (applied on top)</span>
tolerance=fine  + grindable material → [OD Grinding, Fine Boring]
tolerance=ultra + hole → [OD Grinding, Fine Boring, Honing]
tolerance=ultra + thread → [Thread Grinding]

<span class="cm">// Surface finish overlays</span>
surfFinish=fine   → [Finish Turning, Finish Milling]
surfFinish=mirror → [Lapping/Superfinishing]
</div>
      </div>

      <div class="arch-section">
        <div class="arch-section-title">Interaction Rules</div>
        <div class="code-block"><span class="cm">// Key cross-feature interaction rules</span>

<span class="cm">// Aluminum → high speed, DLC tools, MQL coolant</span>
<span class="kw">IF</span> material=aluminum:
  speedFactor = 2.5×   <span class="cm">// Vc 200–600 m/min</span>
  toolCoating = DLC/ZrN
  coolant     = MQL or dry
  grinding    = NOT recommended

<span class="cm">// Stainless steel → work hardening mitigation</span>
<span class="kw">IF</span> material=stainless_steel:
  avoid dwelling (rubbing causes work hardening)
  coolant = high-pressure (≥70 bar)
  toolCoating = Cermet / PVD-TiAlN

<span class="cm">// Mass production → CNC machines mandatory</span>
<span class="kw">IF</span> production IN [mass, continuous]:
  ALL conventional machines → CNC equivalents
  recommend: multi-turret CNC, live tooling

<span class="cm">// High tolerance + heat treatment interaction</span>
<span class="kw">IF</span> heat_treat AND tolerance=fine:
  grinding MUST come AFTER heat treatment
  leave 0.3–0.5mm grinding allowance before HT

<span class="cm">// Thread + high tolerance</span>
<span class="kw">IF</span> (thread_ext OR thread_int) AND tolerance=ultra:
  replace thread turning/tapping → thread grinding
  machine = thread_grinder
</div>
      </div>
    </div>

    <!-- Standards Tab -->
    <div class="logic-section" id="tab-standards">
      <div class="arch-section">
        <div class="arch-section-title">Industry Standards Referenced</div>
        <div class="arch-text">
          <strong>ISO Standards:</strong><br>
          • ISO 1302 — Surface texture indication<br>
          • ISO 286 — Tolerances and fits (IT grades)<br>
          • ISO 6983 — G-code / NC programming<br>
          • ISO 13399 — Tool representation data<br>
          • ISO 6336 — Gear calculation (spur/helical)<br>
          • ISO 965  — Metric thread tolerances<br><br>
          <strong>Tool Standards:</strong><br>
          • ISO 1832 — Insert designation (WNMG, DNMG, etc.)<br>
          • ISO 5608 — Turning tool holders<br>
          • DIN 844  — End mills<br>
          • DIN 1412 — Twist drills<br><br>
          <strong>Machining Standards:</strong><br>
          • ASME B94.11 — Twist drills<br>
          • AGMA 2001  — Gear tooth tolerances<br>
          • DIN 5480   — Involute splines<br>
          • DIN 8580   — Manufacturing processes classification<br><br>
          <strong>Quality Standards:</strong><br>
          • ISO 9001:2015 — Quality management<br>
          • IATF 16949   — Automotive quality<br>
          • AS9100       — Aerospace quality<br>
          • GD&T per ASME Y14.5-2018
        </div>
      </div>

      <div class="arch-section">
        <div class="arch-section-title">CIM Integration Points</div>
        <div class="arch-text">
          SmartCAPP is designed to be a CAPP module within a larger CIM (Computer Integrated Manufacturing) ecosystem:
          <br><br>
          <strong>Upstream integrations:</strong><br>
          • CAD system → DXF/STEP file → automated feature recognition<br>
          • PDM/PLM system → BOM, material specification<br>
          • ERP system → production orders, quantity<br><br>
          <strong>Downstream integrations:</strong><br>
          • CAM system → toolpaths from CAPP route sheet<br>
          • CNC machines → G-code programs<br>
          • MES (Manufacturing Execution System) → shop floor orders<br>
          • ERP → costing, scheduling<br>
          • QMS → inspection plans, FAI reports
        </div>
      </div>
    </div>
  `;
}

function switchTab(btn, tabId) {
  document.querySelectorAll('.logic-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.logic-section').forEach(s => s.classList.remove('active'));
  btn.classList.add('active');
  const sec = document.getElementById(tabId);
  if (sec) sec.classList.add('active');
}

/* ============================================================
   EXPORT & PRINT
   ============================================================ */
function exportPlan() {
  if (!currentPlan) return;
  const { ops, ctx } = currentPlan;
  const mat = MATERIAL_DB[ctx.material] || {};
  const now = new Date().toISOString().slice(0,16).replace('T',' ');

  let csv = 'SmartCAPP Process Plan\n';
  csv += `Generated:,${now}\n`;
  csv += `Material:,${mat.label || ctx.material}\n`;
  csv += `Production:,${ctx.production}\n`;
  csv += `Tolerance:,${ctx.tolerance||'—'}\n`;
  csv += `Surface Finish:,${ctx.surfFinish||'—'}\n\n`;
  csv += 'Op No,Operation Name,Type,Machine,Tool,Parameters\n';
  ops.forEach(op => {
    const m = op.machineObj ? op.machineObj.label : (op.machine||'—');
    const t = op.toolObj    ? op.toolObj.label    : (op.toolId ||'—');
    csv += `${op.opNo},"${op.name}",${op.type},"${m}","${t}","${(op.params||'').replace(/,/g,';')}"\n`;
  });

  const blob = new Blob([csv], { type:'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url;
  a.download = `SmartCAPP_Plan_${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Process plan exported as CSV');
}

function printPlan() {
  window.print();
}

/* ============================================================
   UI UTILITIES
   ============================================================ */
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

function shake(el) {
  el.style.animation = 'none';
  el.offsetHeight; // reflow
  el.style.animation = 'shakeBtn 0.4s ease';
  setTimeout(() => el.style.animation = '', 500);
}

// Inject shake keyframe
const style = document.createElement('style');
style.textContent = `
  @keyframes shakeBtn {
    0%,100% { transform: translateX(0); }
    20%     { transform: translateX(-6px); }
    40%     { transform: translateX(6px); }
    60%     { transform: translateX(-4px); }
    80%     { transform: translateX(4px); }
  }
`;
document.head.appendChild(style);

/* ============================================================
   FEATURE CHECKBOX — Dynamic hints
   ============================================================ */
document.querySelectorAll('.feat-cb').forEach(cb => {
  cb.addEventListener('change', function() {
    // Auto-suggest: if cylindrical is checked and no diameter, highlight field
    if (this.value === 'cylindrical' && this.checked) {
      const diaEl = document.getElementById('diameter');
      if (!diaEl.value) {
        diaEl.style.borderColor = 'var(--warn)';
        setTimeout(() => diaEl.style.borderColor = '', 2000);
      }
    }
    if (this.value === 'hole' && this.checked) {
      document.getElementById('holeDia').style.borderColor = 'var(--warn)';
      setTimeout(() => document.getElementById('holeDia').style.borderColor = '', 3000);
    }
    if ((this.value === 'thread_ext' || this.value === 'thread_int') && this.checked) {
      document.getElementById('threadPitch').style.borderColor = 'var(--warn)';
      setTimeout(() => document.getElementById('threadPitch').style.borderColor = '', 3000);
    }
  });
});

/* ============================================================
   KEYBOARD SHORTCUT: Ctrl+Enter = Generate
   ============================================================ */
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    generateProcessPlan();
  }
});

/* ============================================================
   INIT
   ============================================================ */
console.log('%cSmartCAPP v3.0 — Intelligent CAPP System', 'color:#00ffe7;font-size:14px;font-family:monospace;');
console.log('%cRule-based Generative CAPP | Pure JS | No DB', 'color:#4a6a80;font-size:11px;');
