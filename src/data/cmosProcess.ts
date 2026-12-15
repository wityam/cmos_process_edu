export type ProcessCategory =
  | 'Substrate'
  | 'Oxidation'
  | 'Lithography'
  | 'Ion Implant'
  | 'Deposition'
  | 'Etch'
  | 'Metallization'
  | 'Device Test';

export type ActiveMechanism =
  | 'substrate'
  | 'oxidation'
  | 'cvd_nitride'
  | 'litho_implant'
  | 'locos_oxidation'
  | 'vt_implant'
  | 'gate_oxidation'
  | 'poly_gate_etch'
  | 'ldd_spacers'
  | 'nplus_implant'
  | 'pplus_rta'
  | 'ild_via_etch'
  | 'metal_sputter'
  | 'passivation_test';

export type MaterialId =
  | 'p_sub'
  | 'n_well'
  | 'p_well'
  | 'pad_oxide'
  | 'nitride'
  | 'field_oxide'
  | 'gate_oxide'
  | 'poly_gate'
  | 'spacer'
  | 'n_ldd'
  | 'p_ldd'
  | 'n_plus'
  | 'p_plus'
  | 'photoresist'
  | 'ild'
  | 'metal1'
  | 'passivation';

export interface MaterialSpec {
  id: MaterialId;
  name: string;
  formula: string;
  color: string;
  stroke: string;
  roughness: number;
  metalness: number;
  opacity: number;
  role: string;
  electricalType: string;
  typicalThickness: string;
}

export const MATERIALS: Record<MaterialId, MaterialSpec> = {
  p_sub: {
    id: 'p_sub',
    name: 'P-Type Silicon Substrate',
    formula: 'Si <100> (B-doped)',
    color: '#475569',
    stroke: '#334155',
    roughness: 0.25,
    metalness: 0.55,
    opacity: 1,
    role: 'Mechanical crystal wafer foundation lightly doped with Boron (~10¹⁵ cm⁻³).',
    electricalType: 'Semiconductor (P-type)',
    typicalThickness: '500–725 µm wafer',
  },
  n_well: {
    id: 'n_well',
    name: 'N-Well (PMOS Body)',
    formula: 'Si : P⁺ (~10¹⁷ cm⁻³)',
    color: '#0ea5e9',
    stroke: '#0369a1',
    roughness: 0.35,
    metalness: 0.25,
    opacity: 0.92,
    role: 'Phosphorus-doped N-type tub hosting the PMOS transistor and isolating it from the P-substrate.',
    electricalType: 'Semiconductor (N-type)',
    typicalThickness: '1.5–2.5 µm depth',
  },
  p_well: {
    id: 'p_well',
    name: 'P-Well (NMOS Body)',
    formula: 'Si : B⁺ (~10¹⁷ cm⁻³)',
    color: '#f59e0b',
    stroke: '#b45309',
    roughness: 0.35,
    metalness: 0.25,
    opacity: 0.92,
    role: 'Boron-doped twin-well optimizing NMOS threshold voltage and latch-up immunity.',
    electricalType: 'Semiconductor (P-type)',
    typicalThickness: '1.5–2.5 µm depth',
  },
  pad_oxide: {
    id: 'pad_oxide',
    name: 'Pad Oxide',
    formula: 'Thermal SiO₂',
    color: '#7dd3fc',
    stroke: '#0284c7',
    roughness: 0.15,
    metalness: 0.05,
    opacity: 0.85,
    role: 'Stress-relief buffer oxide grown between crystalline silicon and rigid silicon nitride.',
    electricalType: 'Dielectric (εr = 3.9)',
    typicalThickness: '15–30 nm',
  },
  nitride: {
    id: 'nitride',
    name: 'Silicon Nitride Mask',
    formula: 'LPCVD Si₃N₄',
    color: '#10b981',
    stroke: '#047857',
    roughness: 0.28,
    metalness: 0.12,
    opacity: 0.95,
    role: 'Impermeable diffusion barrier blocking oxygen/steam during LOCOS field oxidation.',
    electricalType: 'Dielectric (εr = 7.5)',
    typicalThickness: '100–150 nm',
  },
  field_oxide: {
    id: 'field_oxide',
    name: 'Field Oxide (LOCOS)',
    formula: 'Wet Thermal SiO₂',
    color: '#38bdf8',
    stroke: '#0284c7',
    roughness: 0.18,
    metalness: 0.05,
    opacity: 0.82,
    role: 'Thick isolation oxide with characteristic bird’s-beak taper separating adjacent NMOS and PMOS devices.',
    electricalType: 'Insulator (Bandgap 9 eV)',
    typicalThickness: '350–500 nm',
  },
  gate_oxide: {
    id: 'gate_oxide',
    name: 'Gate Oxide',
    formula: 'Dry Thermal SiO₂',
    color: '#22d3ee',
    stroke: '#0891b2',
    roughness: 0.1,
    metalness: 0.05,
    opacity: 0.9,
    role: 'Ultra-pure, defect-free dielectric coupling the gate electric field to the inversion channel.',
    electricalType: 'Gate Dielectric (εr = 3.9)',
    typicalThickness: '6–12 nm',
  },
  poly_gate: {
    id: 'poly_gate',
    name: 'Polysilicon Gate',
    formula: 'n⁺ Doped Poly-Si',
    color: '#dc2626',
    stroke: '#991b1b',
    roughness: 0.42,
    metalness: 0.35,
    opacity: 1,
    role: 'Refractory gate electrode that also acts as a self-aligned implant mask for Source/Drain junctions.',
    electricalType: 'Degenerate Conductor',
    typicalThickness: '200–300 nm',
  },
  spacer: {
    id: 'spacer',
    name: 'Nitride Sidewall Spacer',
    formula: 'CVD Si₃N₄ / TEOS',
    color: '#14b8a6',
    stroke: '#0f766e',
    roughness: 0.26,
    metalness: 0.1,
    opacity: 0.92,
    role: 'Offsets heavy S/D implants from the gate edge, protecting the lightly doped drain (LDD) extension.',
    electricalType: 'Dielectric Spacer',
    typicalThickness: '60–100 nm width',
  },
  n_ldd: {
    id: 'n_ldd',
    name: 'NMOS LDD Extension',
    formula: 'Si : P⁺ (~10¹⁸ cm⁻³)',
    color: '#60a5fa',
    stroke: '#2563eb',
    roughness: 0.35,
    metalness: 0.2,
    opacity: 0.95,
    role: 'Shallow moderately doped drain extension reducing peak electric field and hot-carrier degradation.',
    electricalType: 'Semiconductor (N-)',
    typicalThickness: '40–70 nm depth',
  },
  p_ldd: {
    id: 'p_ldd',
    name: 'PMOS LDD Extension',
    formula: 'Si : B⁺ (~10¹⁸ cm⁻³)',
    color: '#fbbf24',
    stroke: '#d97706',
    roughness: 0.35,
    metalness: 0.2,
    opacity: 0.95,
    role: 'Shallow boron drain extension smoothing the lateral electric field near the PMOS gate edge.',
    electricalType: 'Semiconductor (P-)',
    typicalThickness: '50–80 nm depth',
  },
  n_plus: {
    id: 'n_plus',
    name: 'N+ Source / Drain',
    formula: 'Si : As⁺ (~10²⁰ cm⁻³)',
    color: '#2563eb',
    stroke: '#1d4ed8',
    roughness: 0.3,
    metalness: 0.3,
    opacity: 1,
    role: 'Heavy Arsenic-doped low-resistance Source and Drain junctions for the NMOS transistor.',
    electricalType: 'Heavily Doped N+',
    typicalThickness: '150–220 nm depth',
  },
  p_plus: {
    id: 'p_plus',
    name: 'P+ Source / Drain',
    formula: 'Si : BF₂⁺ (~10²⁰ cm⁻³)',
    color: '#ea580c',
    stroke: '#c2410c',
    roughness: 0.3,
    metalness: 0.3,
    opacity: 1,
    role: 'Heavy Boron-doped low-resistance Source and Drain junctions for the PMOS transistor.',
    electricalType: 'Heavily Doped P+',
    typicalThickness: '160–240 nm depth',
  },
  photoresist: {
    id: 'photoresist',
    name: 'Positive Photoresist',
    formula: 'DNQ-Novolac Polymer',
    color: '#e11d48',
    stroke: '#9f1239',
    roughness: 0.22,
    metalness: 0.04,
    opacity: 0.88,
    role: 'Light-sensitive polymer patterned via UV lithography to mask etching or ion implantation.',
    electricalType: 'Sacrificial Mask',
    typicalThickness: '0.8–1.2 µm',
  },
  ild: {
    id: 'ild',
    name: 'Interlayer Dielectric (ILD)',
    formula: 'BPSG / PECVD SiO₂',
    color: '#bae6fd',
    stroke: '#0284c7',
    roughness: 0.14,
    metalness: 0.05,
    opacity: 0.42,
    role: 'Planarized glass insulator separating polysilicon/silicon devices from Metal 1 routing.',
    electricalType: 'Insulator (εr = 3.9)',
    typicalThickness: '600–800 nm',
  },
  metal1: {
    id: 'metal1',
    name: 'Metal 1 Interconnect',
    formula: 'TiN / Al–0.5%Cu',
    color: '#cbd5e1',
    stroke: '#475569',
    roughness: 0.18,
    metalness: 0.92,
    opacity: 1,
    role: 'Low-resistivity metallic wiring connecting VSS, Vin, Vout, and VDD to form a CMOS inverter.',
    electricalType: 'Conductor (Al-Cu)',
    typicalThickness: '450–600 nm',
  },
  passivation: {
    id: 'passivation',
    name: 'Final Passivation',
    formula: 'PECVD Si₃N₄ / SiO₂',
    color: '#99f6e4',
    stroke: '#0d9488',
    roughness: 0.16,
    metalness: 0.06,
    opacity: 0.36,
    role: 'Moisture, scratch, and mobile-ion barrier sealing the finished integrated circuit.',
    electricalType: 'Protective Overcoat',
    typicalThickness: '500–800 nm',
  },
};

export interface ProcessStep {
  id: string;
  stepNumber: number;
  title: string;
  shortName: string;
  category: ProcessCategory;
  mechanism: ActiveMechanism;
  equipment: string;
  temperatureC: number;
  durationLabel: string;
  equation: string;
  summary: string;
  keyInsight: string;
  targetMaterials: MaterialId[];
}

export const CMOS_STEPS: ProcessStep[] = [
  {
    id: 'substrate',
    stepNumber: 1,
    title: 'P-Type <100> Silicon Substrate',
    shortName: 'Wafer Prep',
    category: 'Substrate',
    mechanism: 'substrate',
    equipment: 'Czochralski Crystal Puller & CMP Polisher',
    temperatureC: 25,
    durationLabel: 'RCA Clean · 15 min',
    equation: 'Si(s) + B(trace) → P-type <100> Substrate',
    summary:
      'Fabrication begins with an atomically flat, Boron-doped <100> single-crystal silicon wafer cleaned via RCA chemical baths to strip organics and native oxide.',
    keyInsight:
      '<100> crystal orientation minimizes surface dangling bonds at the Si/SiO₂ interface, lowering interface trap density.',
    targetMaterials: ['p_sub'],
  },
  {
    id: 'pad_nitride',
    stepNumber: 2,
    title: 'Pad Oxide & Silicon Nitride Mask',
    shortName: 'Pad + Nitride',
    category: 'Deposition',
    mechanism: 'cvd_nitride',
    equipment: 'Horizontal Furnace + LPCVD Tube',
    temperatureC: 800,
    durationLabel: '45 min',
    equation: '3SiH₂Cl₂ + 4NH₃ → Si₃N₄ + 6HCl + 6H₂',
    summary:
      'A thin thermal Pad Oxide buffers mechanical stress before depositing a dense LPCVD Silicon Nitride barrier film across the wafer.',
    keyInsight:
      'Direct Si₃N₄ on Si would crack the silicon lattice during high-temperature oxidation; the soft Pad Oxide absorbs thermal expansion mismatch.',
    targetMaterials: ['pad_oxide', 'nitride'],
  },
  {
    id: 'nwell_implant',
    stepNumber: 3,
    title: 'N-Well Lithography & Phosphorus Implant',
    shortName: 'N-Well Implant',
    category: 'Ion Implant',
    mechanism: 'litho_implant',
    equipment: 'i-Line Stepper + Medium-Current Implanter',
    temperatureC: 1100,
    durationLabel: 'Implant + 4 hr Drive-In',
    equation: 'P⁺ (120 keV, 2×10¹³ cm⁻²) → N-Well',
    summary:
      'Photoresist masks the left (NMOS) side while UV-opened windows on the right allow Phosphorus ions to penetrate into silicon, forming the deep N-Well for PMOS.',
    keyInsight:
      'Because Phosphorus diffuses faster than Arsenic, high-temperature drive-in spreads the N-Well ~2 µm deep with uniform doping.',
    targetMaterials: ['photoresist', 'n_well'],
  },
  {
    id: 'pwell_implant',
    stepNumber: 4,
    title: 'P-Well Lithography & Boron Implant',
    shortName: 'P-Well Implant',
    category: 'Ion Implant',
    mechanism: 'litho_implant',
    equipment: 'i-Line Stepper + Twin-Well Drive Furnace',
    temperatureC: 1100,
    durationLabel: 'Implant + 3 hr Drive-In',
    equation: 'B⁺ (80 keV, 2×10¹³ cm⁻²) → P-Well',
    summary:
      'A complementary mask covers the N-Well while Boron ions are implanted into the left region, creating a balanced twin-well CMOS profile.',
    keyInsight:
      'Twin-well engineering lets process engineers tune NMOS and PMOS body doping independently for symmetric threshold voltages.',
    targetMaterials: ['photoresist', 'p_well'],
  },
  {
    id: 'locos_isolation',
    stepNumber: 5,
    title: 'LOCOS Field Oxide Isolation',
    shortName: 'Field Oxide',
    category: 'Oxidation',
    mechanism: 'locos_oxidation',
    equipment: 'RIE Nitride Etcher + Wet Oxidation Furnace',
    temperatureC: 1000,
    durationLabel: '120 min Steam',
    equation: 'Si + 2H₂O(g) → SiO₂(s) + 2H₂(g)',
    summary:
      'Active-area nitride pads protect the NMOS and PMOS channels while exposed field silicon oxidizes into thick Field Oxide (~400 nm), electrically isolating the transistors.',
    keyInsight:
      'Oxygen diffuses laterally under the nitride pad edges, consuming ~45% into the silicon and swelling ~55% upward into the signature "bird’s beak" contour.',
    targetMaterials: ['nitride', 'field_oxide'],
  },
  {
    id: 'vt_adjust',
    stepNumber: 6,
    title: 'Nitride Strip & Channel Vt Implant',
    shortName: 'Vt Adjust',
    category: 'Ion Implant',
    mechanism: 'vt_implant',
    equipment: 'Hot H₃PO₄ Wet Bench + Low-Energy Implanter',
    temperatureC: 160,
    durationLabel: 'Strip + 15 min Implant',
    equation: 'BF₂⁺ / As⁺ (25 keV, ~10¹² cm⁻²) → Vt Tuning',
    summary:
      'Hot phosphoric acid strips the oxidation nitride mask, and a low-dose shallow channel implant adjusts both NMOS and PMOS threshold voltages (|Vt| ≈ 0.7 V).',
    keyInsight:
      'A thin sacrificial oxide protects the silicon surface from metallic contamination during the threshold-adjust ion beam.',
    targetMaterials: ['pad_oxide', 'p_well', 'n_well'],
  },
  {
    id: 'gate_oxide',
    stepNumber: 7,
    title: 'Dry Thermal Gate Oxide Growth',
    shortName: 'Gate Oxide',
    category: 'Oxidation',
    mechanism: 'gate_oxidation',
    equipment: 'Ultra-Clean Vertical Dry Oxidation Furnace',
    temperatureC: 900,
    durationLabel: '22 min Dry O₂',
    equation: 'Si(s) + O₂(g) → SiO₂(gate, ~10 nm)',
    summary:
      'After stripping the sacrificial oxide in dilute HF, ultra-pure dry oxygen grows a uniform ~10 nm Gate Oxide over the exposed NMOS and PMOS active channels.',
    keyInsight:
      'Dry oxidation is much slower than wet steam oxidation, giving atomic-scale control over gate dielectric thickness and breakdown reliability.',
    targetMaterials: ['gate_oxide'],
  },
  {
    id: 'poly_gate',
    stepNumber: 8,
    title: 'Polysilicon Gate Deposition & RIE Etch',
    shortName: 'Poly Gate',
    category: 'Etch',
    mechanism: 'poly_gate_etch',
    equipment: 'LPCVD Poly Furnace + Anisotropic RIE Chamber',
    temperatureC: 620,
    durationLabel: 'Dep + Litho + RIE',
    equation: 'SiH₄(g) → Si(poly) + 2H₂(g)  |  Cl₂/HBr Plasma',
    summary:
      'Doped polysilicon is deposited blanket-wide, patterned by high-resolution lithography, and etched vertically via anisotropic plasma RIE down to the Gate Oxide stop.',
    keyInsight:
      'Vertical RIE ion bombardment produces crisp vertical gate sidewalls; high selectivity to SiO₂ prevents punching through the delicate 10 nm gate oxide.',
    targetMaterials: ['poly_gate', 'photoresist'],
  },
  {
    id: 'ldd_spacers',
    stepNumber: 9,
    title: 'LDD Shallow Implants & Sidewall Spacers',
    shortName: 'LDD + Spacers',
    category: 'Deposition',
    mechanism: 'ldd_spacers',
    equipment: 'Implanter + Conformal CVD + Spacer Etchback',
    temperatureC: 750,
    durationLabel: 'LDD + 40 min Spacer',
    equation: 'Conformal Si₃N₄ + Blanket Anisotropic Etchback',
    summary:
      'Shallow Lightly Doped Drain (LDD) implants self-align to the poly gates. Conformal nitride is then deposited and etched straight down, leaving curved sidewall spacers.',
    keyInsight:
      'Because blanket etchback removes horizontal film uniformly, vertical film along the tall polysilicon step survives as a self-aligned dielectric spacer.',
    targetMaterials: ['n_ldd', 'p_ldd', 'spacer'],
  },
  {
    id: 'nplus_sd',
    stepNumber: 10,
    title: 'NMOS N+ Source / Drain Implant',
    shortName: 'N+ S/D Implant',
    category: 'Ion Implant',
    mechanism: 'nplus_implant',
    equipment: 'High-Current Arsenic Ion Implanter',
    temperatureC: 25,
    durationLabel: 'As⁺ · 12 min',
    equation: 'As⁺ (50 keV, 5×10¹⁵ cm⁻²) → NMOS N+ S/D',
    summary:
      'Photoresist covers the PMOS N-Well while heavy Arsenic ions implant the NMOS active windows. The polysilicon gate and spacers block ions from reaching the channel.',
    keyInsight:
      'This self-aligned gate architecture guarantees zero misalignment capacitance between Source/Drain junctions and the Gate edge.',
    targetMaterials: ['photoresist', 'n_plus'],
  },
  {
    id: 'pplus_sd_rta',
    stepNumber: 11,
    title: 'PMOS P+ Source / Drain & Rapid Thermal Anneal',
    shortName: 'P+ S/D + RTA',
    category: 'Ion Implant',
    mechanism: 'pplus_rta',
    equipment: 'High-Current Implanter + Lamp RTA Chamber',
    temperatureC: 1050,
    durationLabel: 'BF₂⁺ + 10 s RTA',
    equation: 'BF₂⁺ (40 keV, 4×10¹⁵ cm⁻²) + 1050 °C RTA',
    summary:
      'Photoresist protects the NMOS side during Boron/BF₂⁺ implantation into PMOS S/D. After resist strip, a 10-second optical RTA flash heals crystal damage and activates dopants.',
    keyInsight:
      'Rapid Thermal Annealing activates >95% of implanted dopants while keeping thermal budget short enough to prevent lateral junction diffusion.',
    targetMaterials: ['photoresist', 'p_plus'],
  },
  {
    id: 'ild_via',
    stepNumber: 12,
    title: 'ILD Deposition, CMP & Contact Via Etch',
    shortName: 'ILD + Contacts',
    category: 'Etch',
    mechanism: 'ild_via_etch',
    equipment: 'PECVD + CMP Polisher + Oxide RIE',
    temperatureC: 400,
    durationLabel: 'Dep + CMP + Via Etch',
    equation: 'TEOS + O₃ → SiO₂ (ILD)  |  CF₄/CHF₃ Plasma Etch',
    summary:
      'Thick BPSG/TEOS oxide encapsulates the transistors and is polished flat by CMP. Contact lithography and fluorocarbon plasma etch open deep vias to S/D and Gate.',
    keyInsight:
      'Chemical-Mechanical Planarization (CMP) eliminates topography steps so subsequent sub-micron metal lithography stays within tight depth-of-focus.',
    targetMaterials: ['ild', 'photoresist'],
  },
  {
    id: 'metal1',
    stepNumber: 13,
    title: 'Metal 1 Sputtering & Interconnect Patterning',
    shortName: 'Metal 1 Al-Cu',
    category: 'Metallization',
    mechanism: 'metal_sputter',
    equipment: 'PVD Magnetron Sputter + Metal RIE',
    temperatureC: 350,
    durationLabel: 'PVD + Litho + Etch',
    equation: 'Ar⁺ Sputter (TiN / Al–0.5%Cu) → VSS, Vin, Vout, VDD',
    summary:
      'A TiN diffusion barrier and Al-Cu metal layer are sputtered into the contact vias and patterned into Source (VSS/VDD), shared Gate (Vin), and shared Drain (Vout) CMOS inverter lines.',
    keyInsight:
      '0.5% Copper in Aluminum suppresses electromigration void formation under high DC current density.',
    targetMaterials: ['metal1'],
  },
  {
    id: 'passivation',
    stepNumber: 14,
    title: 'Final Passivation & CMOS Inverter Verification',
    shortName: 'Passivation + Test',
    category: 'Device Test',
    mechanism: 'passivation_test',
    equipment: 'PECVD Nitride Passivation + Wafer Probe Station',
    temperatureC: 380,
    durationLabel: 'Passivate + Electrical Probe',
    equation: 'Vin = 0 V → Vout = VDD (PMOS ON) | Vin = VDD → Vout = 0 V (NMOS ON)',
    summary:
      'A protective PECVD Nitride/Oxide passivation overcoat seals the chip. Toggle the Gate input Vin below to observe live inversion channels and CMOS inverter logic!',
    keyInsight:
      'Static power consumption is near zero because one transistor is always OFF in steady state—the defining advantage of Planar CMOS.',
    targetMaterials: ['passivation', 'metal1', 'gate_oxide'],
  },
];

export interface SimulationParams {
  temperatureOffset: number; // -100 to +100 C relative
  energyKeV: number; // 20 to 160 keV
  anisotropyPct: number; // 55 to 100 %
  explodeAmount: number; // 0 to 1
  vinHigh: boolean; // For step 14 interactive test
}

export interface WaferState {
  stepIndex: number; // 0..13
  subProgress: number; // 0..1 within step
  // Physical layer thicknesses / presence (normalized cross-section units)
  hasPadOxide: boolean;
  padOxideThickness: number;
  hasNitrideMask: boolean;
  nitridePatterned: boolean;
  nitrideThickness: number;
  nWellDepth: number; // 0..1
  pWellDepth: number; // 0..1
  fieldOxideGrowth: number; // 0..1
  birdsBeakEncroach: number; // 0..1
  gateOxideGrowth: number; // 0..1
  polyBlanket: number; // 0..1
  polyEtchProgress: number; // 0..1 (0 = blanket, 1 = patterned gates)
  polySidewallSlope: number; // 0 = vertical, 1 = tapered
  lddGrowth: number; // 0..1
  spacerBlanket: number; // 0..1
  spacerEtchProgress: number; // 0..1 (1 = sidewall spacers only)
  nPlusDepth: number; // 0..1
  pPlusDepth: number; // 0..1
  rtaFlash: number; // 0..1 intensity
  ildGrowth: number; // 0..1
  ildViaEtch: number; // 0..1
  metalBlanket: number; // 0..1
  metalPatternEtch: number; // 0..1
  passivationGrowth: number; // 0..1
  // Active resist mask configuration for current step
  resistMode:
    | 'none'
    | 'nwell_open'
    | 'pwell_open'
    | 'active_pads'
    | 'poly_gates'
    | 'nmos_open'
    | 'pmos_open'
    | 'contact_vias'
    | 'metal_lines';
  resistProgress: number; // 0 = spin/coat, 0.35 = UV expose, 0.65 = developed, 1 = stripped/done
  uvExposeActive: boolean;
  ionBeamTarget: 'none' | 'nwell' | 'pwell' | 'vt' | 'ldd' | 'nplus' | 'pplus';
  plasmaEtchActive: boolean;
  oxidationActive: boolean;
  depositionActive: boolean;
  annealActive: boolean;
  spinCoatActive: boolean;
  cmosTestActive: boolean;
  vinHigh: boolean;
  // Quantitative physical readouts
  metrics: {
    gateOxideNm: string;
    fieldOxideNm: string;
    wellDepthUm: string;
    junctionDepthNm: string;
    gateLengthNm: string;
  };
}

export function computeWaferState(
  stepIndex: number,
  subProgress: number,
  params: SimulationParams
): WaferState {
  const s = Math.max(0, Math.min(CMOS_STEPS.length - 1, stepIndex));
  const p = Math.max(0, Math.min(1, subProgress));
  const tempFactor = 1 + params.temperatureOffset * 0.0018; // ~0.82 to 1.18
  const energyFactor = 0.72 + (params.energyKeV / 120) * 0.35;
  const anisotropy = params.anisotropyPct / 100;

  // Helpers for cumulative state
  const past = (idx: number) => s > idx;
  const at = (idx: number) => s === idx;

  // Step 2: Pad oxide + nitride
  let hasPadOxide = past(1) && s < 6;
  let padOxideThickness = s >= 2 && s < 6 ? 1 : 0;
  if (at(1)) {
    hasPadOxide = p > 0.05;
    padOxideThickness = Math.min(1, p / 0.45);
  }
  if (at(6) && p < 0.25) {
    // Sacrificial pad oxide stripped early in step 7
    hasPadOxide = true;
    padOxideThickness = 1 - p / 0.25;
  }

  let hasNitrideMask = (past(1) && s < 5) || (at(5) && p < 0.35);
  let nitrideThickness = s >= 2 && s < 5 ? 1 : 0;
  if (at(1)) {
    hasNitrideMask = p > 0.4;
    nitrideThickness = p > 0.4 ? (p - 0.4) / 0.6 : 0;
  }
  if (at(5)) {
    nitrideThickness = p < 0.35 ? 1 - p / 0.35 : 0;
  }

  // LOCOS nitride mask is patterned at start of step 5 (idx 4)
  const nitridePatterned = s >= 4 && s <= 5;

  // Step 3: N-Well
  let nWellDepth = past(2) ? 1 * tempFactor * energyFactor : 0;
  if (at(2)) {
    nWellDepth = p > 0.45 ? ((p - 0.45) / 0.55) * tempFactor * energyFactor : 0;
  }

  // Step 4: P-Well
  let pWellDepth = past(3) ? 1 * tempFactor * energyFactor : 0;
  if (at(3)) {
    pWellDepth = p > 0.45 ? ((p - 0.45) / 0.55) * tempFactor * energyFactor : 0;
  }

  // Step 5: LOCOS Field Oxide
  let fieldOxideGrowth = past(4) ? 1 * tempFactor : 0;
  if (at(4)) {
    fieldOxideGrowth = p > 0.25 ? ((p - 0.25) / 0.75) * tempFactor : 0;
  }
  const birdsBeakEncroach = fieldOxideGrowth;

  // Step 7: Gate Oxide
  let gateOxideGrowth = past(6) ? 1 * tempFactor : 0;
  if (at(6)) {
    gateOxideGrowth = p > 0.25 ? ((p - 0.25) / 0.75) * tempFactor : 0;
  }

  // Step 8: Polysilicon Gate
  let polyBlanket = 0;
  let polyEtchProgress = past(7) ? 1 : 0;
  if (at(7)) {
    if (p < 0.35) {
      polyBlanket = p / 0.35;
      polyEtchProgress = 0;
    } else if (p < 0.6) {
      polyBlanket = 1;
      polyEtchProgress = 0;
    } else {
      polyBlanket = 1;
      polyEtchProgress = (p - 0.6) / 0.4;
    }
  } else if (past(7)) {
    polyBlanket = 1;
  }

  // Step 9: LDD + Spacers
  let lddGrowth = past(8) ? 1 * energyFactor : 0;
  let spacerBlanket = past(8) ? 1 : 0;
  let spacerEtchProgress = past(8) ? 1 : 0;
  if (at(8)) {
    lddGrowth = Math.min(1, p / 0.32) * energyFactor;
    if (p > 0.3) {
      spacerBlanket = Math.min(1, (p - 0.3) / 0.32);
    }
    if (p > 0.62) {
      spacerEtchProgress = (p - 0.62) / 0.38;
    }
  }

  // Step 10: N+ S/D
  let nPlusDepth = past(9) ? 1 * energyFactor : 0;
  if (at(9)) {
    nPlusDepth = p > 0.4 ? ((p - 0.4) / 0.5) * energyFactor : 0;
    nPlusDepth = Math.min(1 * energyFactor, nPlusDepth);
  }

  // Step 11: P+ S/D & RTA
  let pPlusDepth = past(10) ? 1 * energyFactor : 0;
  let rtaFlash = 0;
  if (at(10)) {
    if (p > 0.35 && p < 0.8) {
      pPlusDepth = ((p - 0.35) / 0.45) * energyFactor;
    } else if (p >= 0.8) {
      pPlusDepth = 1 * energyFactor;
      rtaFlash = Math.sin(((p - 0.8) / 0.2) * Math.PI);
    }
  }

  // Step 12: ILD + Contact Via
  let ildGrowth = past(11) ? 1 : 0;
  let ildViaEtch = past(11) ? 1 : 0;
  if (at(11)) {
    ildGrowth = Math.min(1, p / 0.4);
    if (p > 0.55) {
      ildViaEtch = Math.min(1, (p - 0.55) / 0.38);
    }
  }

  // Step 13: Metal 1
  let metalBlanket = past(12) ? 1 : 0;
  let metalPatternEtch = past(12) ? 1 : 0;
  if (at(12)) {
    metalBlanket = Math.min(1, p / 0.4);
    if (p > 0.55) {
      metalPatternEtch = Math.min(1, (p - 0.55) / 0.38);
    }
  }

  // Step 14: Passivation
  let passivationGrowth = 0;
  if (at(13)) {
    passivationGrowth = Math.min(1, p / 0.45);
  }

  // Resist & Active Mechanisms
  let resistMode: WaferState['resistMode'] = 'none';
  let resistProgress = 0;
  let uvExposeActive = false;
  let ionBeamTarget: WaferState['ionBeamTarget'] = 'none';
  let plasmaEtchActive = false;
  let oxidationActive = false;
  let depositionActive = false;
  let annealActive = false;
  let spinCoatActive = false;

  if (at(1)) {
    oxidationActive = p < 0.42;
    depositionActive = p >= 0.42;
  } else if (at(2)) {
    resistMode = p < 0.92 ? 'nwell_open' : 'none';
    spinCoatActive = p < 0.2;
    uvExposeActive = p >= 0.2 && p < 0.42;
    resistProgress = p;
    ionBeamTarget = p >= 0.45 && p < 0.85 ? 'nwell' : 'none';
    annealActive = p >= 0.85;
  } else if (at(3)) {
    resistMode = p < 0.92 ? 'pwell_open' : 'none';
    spinCoatActive = p < 0.2;
    uvExposeActive = p >= 0.2 && p < 0.42;
    resistProgress = p;
    ionBeamTarget = p >= 0.45 && p < 0.85 ? 'pwell' : 'none';
    annealActive = p >= 0.85;
  } else if (at(4)) {
    plasmaEtchActive = p < 0.25;
    oxidationActive = p >= 0.25;
  } else if (at(5)) {
    ionBeamTarget = p >= 0.4 ? 'vt' : 'none';
  } else if (at(6)) {
    oxidationActive = p >= 0.25;
  } else if (at(7)) {
    depositionActive = p < 0.35;
    resistMode = p >= 0.35 && p < 0.92 ? 'poly_gates' : 'none';
    spinCoatActive = p >= 0.35 && p < 0.46;
    uvExposeActive = p >= 0.46 && p < 0.58;
    plasmaEtchActive = p >= 0.6 && p < 0.92;
    resistProgress = Math.max(0, (p - 0.35) / 0.57);
  } else if (at(8)) {
    ionBeamTarget = p < 0.32 ? 'ldd' : 'none';
    depositionActive = p >= 0.32 && p < 0.62;
    plasmaEtchActive = p >= 0.62;
  } else if (at(9)) {
    resistMode = p < 0.9 ? 'nmos_open' : 'none';
    spinCoatActive = p < 0.18;
    uvExposeActive = p >= 0.18 && p < 0.38;
    ionBeamTarget = p >= 0.4 && p < 0.88 ? 'nplus' : 'none';
    resistProgress = p;
  } else if (at(10)) {
    resistMode = p < 0.78 ? 'pmos_open' : 'none';
    spinCoatActive = p < 0.16;
    uvExposeActive = p >= 0.16 && p < 0.34;
    ionBeamTarget = p >= 0.35 && p < 0.76 ? 'pplus' : 'none';
    annealActive = p >= 0.8;
    resistProgress = p;
  } else if (at(11)) {
    depositionActive = p < 0.4;
    resistMode = p >= 0.4 && p < 0.94 ? 'contact_vias' : 'none';
    uvExposeActive = p >= 0.42 && p < 0.54;
    plasmaEtchActive = p >= 0.55 && p < 0.93;
    resistProgress = Math.max(0, (p - 0.4) / 0.54);
  } else if (at(12)) {
    depositionActive = p < 0.4;
    resistMode = p >= 0.4 && p < 0.94 ? 'metal_lines' : 'none';
    uvExposeActive = p >= 0.42 && p < 0.54;
    plasmaEtchActive = p >= 0.55 && p < 0.93;
    resistProgress = Math.max(0, (p - 0.4) / 0.54);
  } else if (at(13)) {
    depositionActive = p < 0.45;
  }

  const cmosTestActive = at(13) && p >= 0.45;

  const gateOxideNm =
    gateOxideGrowth > 0.01 ? `${(gateOxideGrowth * 10.2).toFixed(1)} nm` : '0.0 nm';
  const fieldOxideNm =
    fieldOxideGrowth > 0.01 ? `${Math.round(fieldOxideGrowth * 410)} nm` : '0 nm';
  const wellDepthUm =
    Math.max(nWellDepth, pWellDepth) > 0.01
      ? `${(Math.max(nWellDepth, pWellDepth) * 2.1).toFixed(2)} µm`
      : '0.00 µm';
  const junctionDepthNm =
    Math.max(nPlusDepth, pPlusDepth) > 0.01
      ? `${Math.round(Math.max(nPlusDepth, pPlusDepth) * 195)} nm`
      : lddGrowth > 0.01
      ? `${Math.round(lddGrowth * 62)} nm`
      : '0 nm';
  const gateLengthNm =
    polyEtchProgress > 0.5
      ? `${Math.round(350 + (1 - anisotropy) * 70)} nm`
      : polyBlanket > 0.1
      ? 'Blanket Film'
      : '—';

  return {
    stepIndex: s,
    subProgress: p,
    hasPadOxide,
    padOxideThickness,
    hasNitrideMask,
    nitridePatterned,
    nitrideThickness,
    nWellDepth,
    pWellDepth,
    fieldOxideGrowth,
    birdsBeakEncroach,
    gateOxideGrowth,
    polyBlanket,
    polyEtchProgress,
    polySidewallSlope: 1 - anisotropy,
    lddGrowth,
    spacerBlanket,
    spacerEtchProgress,
    nPlusDepth,
    pPlusDepth,
    rtaFlash,
    ildGrowth,
    ildViaEtch,
    metalBlanket,
    metalPatternEtch,
    passivationGrowth,
    resistMode,
    resistProgress,
    uvExposeActive,
    ionBeamTarget,
    plasmaEtchActive,
    oxidationActive,
    depositionActive,
    annealActive,
    spinCoatActive,
    cmosTestActive,
    vinHigh: params.vinHigh,
    metrics: {
      gateOxideNm,
      fieldOxideNm,
      wellDepthUm,
      junctionDepthNm,
      gateLengthNm,
    },
  };
}
