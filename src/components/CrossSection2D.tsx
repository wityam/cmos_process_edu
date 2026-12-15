import React, { useState } from 'react';
import { CMOS_STEPS, MATERIALS, MaterialId, WaferState } from '../data/cmosProcess';

interface CrossSection2DProps {
  waferState: WaferState;
  explodeAmount: number;
  selectedMaterial: MaterialId | null;
  hoveredMaterial: MaterialId | null;
  onSelectMaterial: (id: MaterialId | null) => void;
  onHoverMaterial: (id: MaterialId | null) => void;
}

// Map physical wafer X (-6 .. +6) to SVG X (40 .. 860)
const toX = (wx: number) => 450 + wx * 68;
// Silicon surface is Y = 270; 1 physical unit Y = 58 SVG px
const SURF_Y = 270;
const toY = (wy: number) => SURF_Y - wy * 58;

export const CrossSection2D: React.FC<CrossSection2DProps> = ({
  waferState,
  explodeAmount,
  selectedMaterial,
  hoveredMaterial,
  onSelectMaterial,
  onHoverMaterial,
}) => {
  const [showTopLayout, setShowTopLayout] = useState(false);
  const step = CMOS_STEPS[waferState.stepIndex];
  const activeMat = hoveredMaterial || selectedMaterial;

  const exp = (weight: number) => explodeAmount * weight * 48;

  const interactProps = (id: MaterialId) => ({
    onMouseEnter: () => onHoverMaterial(id),
    onMouseLeave: () => onHoverMaterial(null),
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      onSelectMaterial(selectedMaterial === id ? null : id);
    },
    className: 'cursor-pointer transition-opacity duration-150',
    style: {
      filter: activeMat === id ? 'brightness(1.18) drop-shadow(0 0 6px rgba(56,189,248,0.65))' : undefined,
      opacity: activeMat && activeMat !== id ? 0.82 : 1,
    },
  });

  // Helper to build Bird's Beak LOCOS path in 2D SVG
  const makeFoxPath = (x1: number, x2: number, leftBeak: boolean, rightBeak: boolean) => {
    const g = Math.max(0.05, waferState.fieldOxideGrowth);
    const beakW = 0.56;
    const topY = toY(0.24 * g) - exp(0.42);
    const botY = toY(-0.22 * g) - exp(0.42);
    const midY = toY(0) - exp(0.42);

    const sx1 = toX(x1);
    const sx2 = toX(x2);
    const ix1 = toX(leftBeak ? x1 + beakW : x1);
    const ix2 = toX(rightBeak ? x2 - beakW : x2);

    let d = '';
    if (leftBeak) {
      d += `M ${sx1} ${midY} Q ${toX(x1 + beakW * 0.45)} ${midY - 2}, ${ix1} ${topY}`;
    } else {
      d += `M ${sx1} ${topY}`;
    }
    d += ` L ${ix2} ${topY}`;
    if (rightBeak) {
      d += ` Q ${toX(x2 - beakW * 0.45)} ${midY - 2}, ${sx2} ${midY}`;
      d += ` Q ${toX(x2 - beakW * 0.45)} ${midY + 2}, ${ix2} ${botY}`;
    } else {
      d += ` L ${sx2} ${botY}`;
    }
    d += ` L ${ix1} ${botY}`;
    if (leftBeak) {
      d += ` Q ${toX(x1 + beakW * 0.45)} ${midY + 2}, ${sx1} ${midY}`;
    } else {
      d += ` Z`;
    }
    return d;
  };

  // Poly gate polygon with sidewall slope
  const makePolyGatePath = (cx: number) => {
    const halfW = 0.43;
    const taper = waferState.polySidewallSlope * 0.14;
    const botY = toY(0.05) - exp(0.9);
    const topY = toY(0.67) - exp(0.9);
    return `M ${toX(cx - halfW - taper)} ${botY} L ${toX(cx - halfW + taper * 0.4)} ${topY} L ${toX(
      cx + halfW - taper * 0.4
    )} ${topY} L ${toX(cx + halfW + taper)} ${botY} Z`;
  };

  // Curved LDD sidewall spacer
  const makeSpacerPath = (edgeX: number, dir: -1 | 1) => {
    const s = Math.min(1, waferState.spacerEtchProgress * 1.15);
    const w = 0.28 * s;
    const h = 0.58 * s;
    const y0 = toY(0.05) - exp(1.1);
    const y1 = toY(0.05 + h) - exp(1.1);
    const x0 = toX(edgeX);
    const x1 = toX(edgeX + dir * w);
    const cx = toX(edgeX + dir * w * 0.28);
    const cy = toY(0.05 + h * 0.45) - exp(1.1);
    return `M ${x0} ${y0} L ${x1} ${y0} Q ${cx} ${cy}, ${x0} ${y1} Z`;
  };

  const wellScaleY = (depth: number) => Math.max(0.05, depth);
  const rtaGlow = waferState.rtaFlash;

  return (
    <div className="relative w-full h-full bg-white flex flex-col overflow-hidden">
      {/* Header strip inside 2D panel */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 shrink-0">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">2D Cross-Section (A–A&apos;)</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-slate-500">
            t_ox {waferState.metrics.gateOxideNm} · x_j {waferState.metrics.junctionDepthNm}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowTopLayout((v) => !v)}
          className="px-2.5 py-1 rounded text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showTopLayout ? 'Show Cross-Section' : 'Show Mask Cut Line'}
        </button>
      </div>

      {/* Main SVG Cross-Section Stage */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center p-2 bg-slate-50/40">
        {showTopLayout ? (
          <svg
            viewBox="0 0 900 440"
            className="w-full h-full max-h-full"
            role="img"
            aria-label="Top-down CMOS inverter mask layout with cross-section cut line A-A'"
          >
            <rect x="20" y="20" width="860" height="400" rx="8" fill="#0f172a" />
            {/* N-Well & P-Well regions */}
            <rect
              x="40"
              y="40"
              width="405"
              height="360"
              rx="4"
              fill="#f59e0b"
              fillOpacity="0.16"
              stroke="#f59e0b"
              strokeDasharray="6 4"
            />
            <text x="58" y="68" fill="#fbbf24" fontSize="13" fontFamily="IBM Plex Mono">
              P-Well (NMOS)
            </text>

            <rect
              x="455"
              y="40"
              width="405"
              height="360"
              rx="4"
              fill="#0ea5e9"
              fillOpacity="0.16"
              stroke="#0ea5e9"
              strokeDasharray="6 4"
            />
            <text x="720" y="68" fill="#38bdf8" fontSize="13" fontFamily="IBM Plex Mono">
              N-Well (PMOS)
            </text>

            {/* Active Windows */}
            <rect
              x="120"
              y="130"
              width="250"
              height="180"
              rx="4"
              fill="#10b981"
              fillOpacity="0.22"
              stroke="#10b981"
              strokeWidth="2"
            />
            <text x="135" y="154" fill="#6ee7b7" fontSize="12" fontFamily="IBM Plex Mono">
              NMOS Active
            </text>

            <rect
              x="530"
              y="130"
              width="250"
              height="180"
              rx="4"
              fill="#10b981"
              fillOpacity="0.22"
              stroke="#10b981"
              strokeWidth="2"
            />
            <text x="545" y="154" fill="#6ee7b7" fontSize="12" fontFamily="IBM Plex Mono">
              PMOS Active
            </text>

            {/* Polysilicon U-shaped inverter gate bus */}
            <path
              d="M 225 340 L 225 78 L 675 78 L 675 340 L 635 340 L 635 112 L 265 112 L 265 340 Z"
              fill="#dc2626"
              fillOpacity="0.78"
              stroke="#fca5a5"
              strokeWidth="1.5"
            />
            <text x="415" y="100" fill="#ffffff" fontSize="12" fontFamily="IBM Plex Mono" fontWeight="600">
              Poly Gate (Vin)
            </text>

            {/* Metal 1 Rails */}
            <rect x="135" y="185" width="60" height="100" fill="#cbd5e1" fillOpacity="0.82" stroke="#94a3b8" />
            <text x="148" y="240" fill="#0f172a" fontSize="12" fontFamily="IBM Plex Mono" fontWeight="600">
              VSS
            </text>

            <rect x="295" y="195" width="310" height="65" fill="#cbd5e1" fillOpacity="0.82" stroke="#94a3b8" />
            <text x="430" y="233" fill="#0f172a" fontSize="13" fontFamily="IBM Plex Mono" fontWeight="600">
              Vout
            </text>

            <rect x="705" y="185" width="60" height="100" fill="#cbd5e1" fillOpacity="0.82" stroke="#94a3b8" />
            <text x="718" y="240" fill="#0f172a" fontSize="12" fontFamily="IBM Plex Mono" fontWeight="600">
              VDD
            </text>

            {/* Contact Vias */}
            {[
              [160, 222],
              [320, 222],
              [570, 222],
              [730, 222],
              [445, 90],
            ].map(([vx, vy], i) => (
              <rect key={i} x={vx} y={vy} width="14" height="14" fill="#0f172a" stroke="#f8fafc" strokeWidth="1.5" />
            ))}

            {/* Cross-Section Cut Line A-A' */}
            <line x1="35" y1="228" x2="865" y2="228" stroke="#f43f5e" strokeWidth="2.5" strokeDasharray="10 6" />
            <text x="42" y="218" fill="#fb7185" fontSize="14" fontFamily="IBM Plex Mono" fontWeight="700">
              A
            </text>
            <text x="846" y="218" fill="#fb7185" fontSize="14" fontFamily="IBM Plex Mono" fontWeight="700">
              A&apos;
            </text>
          </svg>
        ) : (
          <svg
            viewBox="0 0 900 440"
            className="w-full h-full max-h-full"
            onClick={() => onSelectMaterial(null)}
            role="img"
            aria-label={`2D planar CMOS cross-section at ${step.title}`}
          >
            <defs>
              {/* Crystallographic <100> Silicon stipple */}
              <pattern id="si-hatch" width="14" height="14" patternUnits="userSpaceOnUse">
                <circle cx="3" cy="3" r="0.8" fill="#94a3b8" opacity="0.4" />
                <circle cx="10" cy="10" r="0.8" fill="#94a3b8" opacity="0.4" />
              </pattern>

              {/* Polysilicon grain pattern */}
              <pattern id="poly-grain" width="12" height="12" patternUnits="userSpaceOnUse">
                <path d="M 0 6 L 6 0 L 12 6 M 3 12 L 9 6" stroke="#fca5a5" strokeWidth="0.7" fill="none" opacity="0.35" />
              </pattern>

              {/* Oxide diagonal hatch */}
              <pattern id="oxide-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="8" stroke="#ffffff" strokeWidth="1.2" opacity="0.32" />
              </pattern>

              {/* Thermal / RTA furnace gradient */}
              <linearGradient id="thermal-glow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fb923c" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
              </linearGradient>

              {/* UV ray gradient */}
              <linearGradient id="uv-beam" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#818cf8" stopOpacity="0.14" />
              </linearGradient>

              {/* Plasma glow */}
              <linearGradient id="plasma-glow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a855f7" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#c084fc" stopOpacity="0.05" />
              </linearGradient>
            </defs>

            {/* Cleanroom blueprint grid backdrop */}
            <rect x="0" y="0" width="900" height="440" fill="#ffffff" />
            <g stroke="#f1f5f9" strokeWidth="1">
              {[80, 140, 200, 260, 320, 380].map((gy) => (
                <line key={gy} x1="20" y1={gy} x2="880" y2={gy} />
              ))}
              {[150, 300, 450, 600, 750].map((gx) => (
                <line key={gx} x1={gx} y1="20" x2={gx} y2="420" />
              ))}
            </g>

            {/* Furnace / Plasma / UV Ambient Field */}
            {(waferState.oxidationActive || waferState.annealActive) && (
              <rect
                x="35"
                y="45"
                width="830"
                height="230"
                fill="url(#thermal-glow)"
                opacity={rtaGlow > 0.1 ? 0.35 + rtaGlow * 0.65 : 0.7}
              />
            )}
            {waferState.plasmaEtchActive && (
              <rect x="35" y="45" width="830" height="225" fill="url(#plasma-glow)" />
            )}

            {/* 1. P-TYPE SILICON SUBSTRATE */}
            <g {...interactProps('p_sub')}>
              <rect
                x={toX(-6)}
                y={SURF_Y}
                width={toX(6) - toX(-6)}
                height="136"
                rx="3"
                fill={MATERIALS.p_sub.color}
                stroke={MATERIALS.p_sub.stroke}
                strokeWidth="1.5"
              />
              <rect x={toX(-6)} y={SURF_Y} width={toX(6) - toX(-6)} height="136" fill="url(#si-hatch)" />
              <text x={toX(-5.75)} y={SURF_Y + 122} fill="#e2e8f0" fontSize="11" fontFamily="IBM Plex Mono">
                P-Type &lt;100&gt; Si Substrate
              </text>
            </g>

            {/* 2. P-WELL (Left) & N-WELL (Right) */}
            {waferState.pWellDepth > 0.02 && (
              <g {...interactProps('p_well')}>
                <path
                  d={`M ${toX(-5.88)} ${SURF_Y} L ${toX(-0.08)} ${SURF_Y} L ${toX(-0.08)} ${
                    SURF_Y + 66 * wellScaleY(waferState.pWellDepth)
                  } Q ${toX(-0.25)} ${SURF_Y + 96 * wellScaleY(waferState.pWellDepth)}, ${toX(-1.1)} ${
                    SURF_Y + 96 * wellScaleY(waferState.pWellDepth)
                  } L ${toX(-5.1)} ${SURF_Y + 96 * wellScaleY(waferState.pWellDepth)} Q ${toX(-5.8)} ${
                    SURF_Y + 96 * wellScaleY(waferState.pWellDepth)
                  }, ${toX(-5.88)} ${SURF_Y + 66 * wellScaleY(waferState.pWellDepth)} Z`}
                  fill={MATERIALS.p_well.color}
                  fillOpacity="0.48"
                  stroke={MATERIALS.p_well.stroke}
                  strokeWidth="1.6"
                  strokeDasharray="5 3"
                />
                <text x={toX(-5.4)} y={SURF_Y + 76 * wellScaleY(waferState.pWellDepth)} fill="#fffbeb" fontSize="11" fontFamily="IBM Plex Mono" fontWeight="600">
                  P-Well (B⁺)
                </text>
              </g>
            )}

            {waferState.nWellDepth > 0.02 && (
              <g {...interactProps('n_well')}>
                <path
                  d={`M ${toX(0.08)} ${SURF_Y} L ${toX(5.88)} ${SURF_Y} L ${toX(5.88)} ${
                    SURF_Y + 66 * wellScaleY(waferState.nWellDepth)
                  } Q ${toX(5.8)} ${SURF_Y + 96 * wellScaleY(waferState.nWellDepth)}, ${toX(5.1)} ${
                    SURF_Y + 96 * wellScaleY(waferState.nWellDepth)
                  } L ${toX(1.1)} ${SURF_Y + 96 * wellScaleY(waferState.nWellDepth)} Q ${toX(0.25)} ${
                    SURF_Y + 96 * wellScaleY(waferState.nWellDepth)
                  }, ${toX(0.08)} ${SURF_Y + 66 * wellScaleY(waferState.nWellDepth)} Z`}
                  fill={MATERIALS.n_well.color}
                  fillOpacity="0.45"
                  stroke={MATERIALS.n_well.stroke}
                  strokeWidth="1.6"
                  strokeDasharray="5 3"
                />
                <text x={toX(4.15)} y={SURF_Y + 76 * wellScaleY(waferState.nWellDepth)} fill="#f0f9ff" fontSize="11" fontFamily="IBM Plex Mono" fontWeight="600">
                  N-Well (P⁺)
                </text>
              </g>
            )}

            {/* 3. LDD SHALLOW EXTENSIONS */}
            {waferState.lddGrowth > 0.02 && (
              <>
                <g {...interactProps('n_ldd')}>
                  {[
                    [-4.2, -3.15],
                    [-2.45, -1.4],
                  ].map(([x1, x2], i) => (
                    <rect
                      key={i}
                      x={toX(x1)}
                      y={SURF_Y}
                      width={toX(x2) - toX(x1)}
                      height={14 * waferState.lddGrowth}
                      rx="4"
                      fill={MATERIALS.n_ldd.color}
                      stroke={MATERIALS.n_ldd.stroke}
                      strokeWidth="1"
                    />
                  ))}
                </g>
                <g {...interactProps('p_ldd')}>
                  {[
                    [1.4, 2.45],
                    [3.15, 4.2],
                  ].map(([x1, x2], i) => (
                    <rect
                      key={i}
                      x={toX(x1)}
                      y={SURF_Y}
                      width={toX(x2) - toX(x1)}
                      height={14 * waferState.lddGrowth}
                      rx="4"
                      fill={MATERIALS.p_ldd.color}
                      stroke={MATERIALS.p_ldd.stroke}
                      strokeWidth="1"
                    />
                  ))}
                </g>
              </>
            )}

            {/* 4. N+ & P+ HEAVY SOURCE/DRAIN JUNCTIONS */}
            {waferState.nPlusDepth > 0.02 && (
              <g {...interactProps('n_plus')}>
                {[
                  [-4.32, -3.45, 'N+ S'],
                  [-2.15, -1.28, 'N+ D'],
                ].map(([x1, x2, lbl], i) => (
                  <g key={i}>
                    <rect
                      x={toX(x1 as number)}
                      y={SURF_Y}
                      width={toX(x2 as number) - toX(x1 as number)}
                      height={28 * waferState.nPlusDepth}
                      rx="6"
                      fill={MATERIALS.n_plus.color}
                      stroke="#93c5fd"
                      strokeWidth="1.2"
                    />
                    <text
                      x={(toX(x1 as number) + toX(x2 as number)) / 2}
                      y={SURF_Y + 18 * waferState.nPlusDepth}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="10"
                      fontFamily="IBM Plex Mono"
                      fontWeight="600"
                    >
                      {lbl}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {waferState.pPlusDepth > 0.02 && (
              <g {...interactProps('p_plus')}>
                {[
                  [1.28, 2.15, 'P+ D'],
                  [3.45, 4.32, 'P+ S'],
                ].map(([x1, x2, lbl], i) => (
                  <g key={i}>
                    <rect
                      x={toX(x1 as number)}
                      y={SURF_Y}
                      width={toX(x2 as number) - toX(x1 as number)}
                      height={28 * waferState.pPlusDepth}
                      rx="6"
                      fill={MATERIALS.p_plus.color}
                      stroke="#fed7aa"
                      strokeWidth="1.2"
                    />
                    <text
                      x={(toX(x1 as number) + toX(x2 as number)) / 2}
                      y={SURF_Y + 18 * waferState.pPlusDepth}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="10"
                      fontFamily="IBM Plex Mono"
                      fontWeight="600"
                    >
                      {lbl}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {/* 5. PAD OXIDE & NITRIDE MASK */}
            {waferState.hasPadOxide && (
              <g {...interactProps('pad_oxide')}>
                {(waferState.nitridePatterned
                  ? [
                      [-4.4, -1.2],
                      [1.2, 4.4],
                    ]
                  : [[-6, 6]]
                ).map(([x1, x2], i) => (
                  <rect
                    key={i}
                    x={toX(x1)}
                    y={SURF_Y - 5 * waferState.padOxideThickness - exp(0.3)}
                    width={toX(x2) - toX(x1)}
                    height={5 * waferState.padOxideThickness}
                    fill={MATERIALS.pad_oxide.color}
                    stroke={MATERIALS.pad_oxide.stroke}
                    strokeWidth="0.8"
                  />
                ))}
              </g>
            )}

            {waferState.hasNitrideMask && (
              <g {...interactProps('nitride')}>
                {(waferState.nitridePatterned
                  ? [
                      [-4.4, -1.2],
                      [1.2, 4.4],
                    ]
                  : [[-6, 6]]
                ).map(([x1, x2], i) => (
                  <rect
                    key={i}
                    x={toX(x1)}
                    y={SURF_Y - 5 - 12 * waferState.nitrideThickness - exp(0.55)}
                    width={toX(x2) - toX(x1)}
                    height={12 * waferState.nitrideThickness}
                    fill={MATERIALS.nitride.color}
                    stroke={MATERIALS.nitride.stroke}
                    strokeWidth="1"
                  />
                ))}
              </g>
            )}

            {/* 6. LOCOS FIELD OXIDE (BIRD'S BEAK) */}
            {waferState.fieldOxideGrowth > 0.02 && (
              <g {...interactProps('field_oxide')}>
                {[
                  makeFoxPath(-6.0, -4.25, false, true),
                  makeFoxPath(-1.35, 1.35, true, true),
                  makeFoxPath(4.25, 6.0, true, false),
                ].map((d, i) => (
                  <g key={i}>
                    <path d={d} fill={MATERIALS.field_oxide.color} stroke={MATERIALS.field_oxide.stroke} strokeWidth="1.2" />
                    <path d={d} fill="url(#oxide-hatch)" />
                  </g>
                ))}
                <text x={toX(0)} y={toY(0.02) - exp(0.42)} textAnchor="middle" fill="#0c4a6e" fontSize="10" fontFamily="IBM Plex Mono" fontWeight="600">
                  LOCOS FOX
                </text>
              </g>
            )}

            {/* 7. DRY THERMAL GATE OXIDE */}
            {waferState.gateOxideGrowth > 0.02 && (
              <g {...interactProps('gate_oxide')}>
                {[
                  [-4.35, -1.25],
                  [1.25, 4.35],
                ].map(([x1, x2], i) => (
                  <rect
                    key={i}
                    x={toX(x1)}
                    y={SURF_Y - 4.5 * waferState.gateOxideGrowth - exp(0.65)}
                    width={toX(x2) - toX(x1)}
                    height={4.5 * waferState.gateOxideGrowth}
                    fill={MATERIALS.gate_oxide.color}
                    stroke={MATERIALS.gate_oxide.stroke}
                    strokeWidth="0.8"
                  />
                ))}
              </g>
            )}

            {/* 8. POLYSILICON GATE */}
            {waferState.polyBlanket > 0.02 && waferState.polyEtchProgress < 0.5 && (
              <g {...interactProps('poly_gate')}>
                <rect
                  x={toX(-6)}
                  y={toY(0.05 + 0.62 * waferState.polyBlanket * (1 - waferState.polyEtchProgress * 0.9)) - exp(0.9)}
                  width={toX(6) - toX(-6)}
                  height={58 * 0.62 * waferState.polyBlanket * (1 - waferState.polyEtchProgress * 0.9)}
                  fill={MATERIALS.poly_gate.color}
                  stroke={MATERIALS.poly_gate.stroke}
                  strokeWidth="1.2"
                />
              </g>
            )}
            {waferState.polyEtchProgress >= 0.35 && (
              <g {...interactProps('poly_gate')}>
                {[-2.8, 2.8].map((cx, i) => {
                  const d = makePolyGatePath(cx);
                  return (
                    <g key={i}>
                      <path d={d} fill={MATERIALS.poly_gate.color} stroke={MATERIALS.poly_gate.stroke} strokeWidth="1.3" />
                      <path d={d} fill="url(#poly-grain)" />
                      <text
                        x={toX(cx)}
                        y={toY(0.36) - exp(0.9)}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="10"
                        fontFamily="IBM Plex Mono"
                        fontWeight="600"
                      >
                        Poly
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            {/* 9. SIDEWALL NITRIDE SPACERS */}
            {waferState.spacerBlanket > 0.02 && waferState.spacerEtchProgress < 0.65 && (
              <g {...interactProps('spacer')}>
                <rect
                  x={toX(-6)}
                  y={toY(0.05 + 0.24 * waferState.spacerBlanket * (1 - waferState.spacerEtchProgress)) - exp(1.1)}
                  width={toX(6) - toX(-6)}
                  height={58 * 0.24 * waferState.spacerBlanket * (1 - waferState.spacerEtchProgress)}
                  fill={MATERIALS.spacer.color}
                  fillOpacity="0.7"
                />
              </g>
            )}
            {waferState.spacerEtchProgress > 0.25 && (
              <g {...interactProps('spacer')}>
                <path d={makeSpacerPath(-3.23, -1)} fill={MATERIALS.spacer.color} stroke={MATERIALS.spacer.stroke} strokeWidth="1" />
                <path d={makeSpacerPath(-2.37, 1)} fill={MATERIALS.spacer.color} stroke={MATERIALS.spacer.stroke} strokeWidth="1" />
                <path d={makeSpacerPath(2.37, -1)} fill={MATERIALS.spacer.color} stroke={MATERIALS.spacer.stroke} strokeWidth="1" />
                <path d={makeSpacerPath(3.23, 1)} fill={MATERIALS.spacer.color} stroke={MATERIALS.spacer.stroke} strokeWidth="1" />
              </g>
            )}

            {/* 10. ILD OXIDE & CONTACT VIAS */}
            {waferState.ildGrowth > 0.02 && (
              <g {...interactProps('ild')}>
                {(waferState.ildViaEtch < 0.45
                  ? [[-6, 6]]
                  : [
                      [-6.0, -4.2],
                      [-3.66, -1.94],
                      [-1.46, 1.46],
                      [1.94, 3.66],
                      [4.2, 6.0],
                    ]
                ).map(([x1, x2], i) => {
                  const h = 58 * 1.38 * waferState.ildGrowth;
                  const yTop = toY(0.03) - h - exp(1.42);
                  return (
                    <g key={i}>
                      <rect
                        x={toX(x1)}
                        y={yTop}
                        width={toX(x2) - toX(x1)}
                        height={h}
                        fill={MATERIALS.ild.color}
                        fillOpacity="0.48"
                        stroke={MATERIALS.ild.stroke}
                        strokeWidth="1"
                      />
                      <rect x={toX(x1)} y={yTop} width={toX(x2) - toX(x1)} height={h} fill="url(#oxide-hatch)" />
                    </g>
                  );
                })}
              </g>
            )}

            {/* 11. METAL 1 INTERCONNECTS & CONTACT PLUGS */}
            {waferState.metalBlanket > 0.02 && waferState.metalPatternEtch < 0.5 && (
              <g {...interactProps('metal1')}>
                <rect
                  x={toX(-6)}
                  y={toY(1.85) - exp(1.88)}
                  width={toX(6) - toX(-6)}
                  height={25 * waferState.metalBlanket}
                  fill={MATERIALS.metal1.color}
                  stroke={MATERIALS.metal1.stroke}
                  strokeWidth="1.2"
                />
              </g>
            )}
            {waferState.metalPatternEtch >= 0.5 && (
              <g {...interactProps('metal1')}>
                {/* Contact via plugs */}
                {[-3.94, -1.7, 1.7, 3.94].map((vx, i) => (
                  <rect
                    key={i}
                    x={toX(vx - 0.24)}
                    y={toY(1.42) - exp(1.82)}
                    width={toX(vx + 0.24) - toX(vx - 0.24)}
                    height={toY(0) - toY(1.42)}
                    fill={MATERIALS.metal1.color}
                    stroke={MATERIALS.metal1.stroke}
                    strokeWidth="1.2"
                  />
                ))}
                {/* Top Metal 1 Rails */}
                {[
                  [-5.2, -3.5, 'VSS (0V)'],
                  [-2.02, 2.02, 'Vout'],
                  [3.5, 5.2, 'VDD (5V)'],
                ].map(([x1, x2, lbl], i) => (
                  <g key={i}>
                    <rect
                      x={toX(x1 as number)}
                      y={toY(1.78) - exp(1.9)}
                      width={toX(x2 as number) - toX(x1 as number)}
                      height={22}
                      rx="2"
                      fill={MATERIALS.metal1.color}
                      stroke={MATERIALS.metal1.stroke}
                      strokeWidth="1.3"
                    />
                    <text
                      x={(toX(x1 as number) + toX(x2 as number)) / 2}
                      y={toY(1.56) - exp(1.9)}
                      textAnchor="middle"
                      fill="#0f172a"
                      fontSize="11"
                      fontFamily="IBM Plex Mono"
                      fontWeight="600"
                    >
                      {lbl}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {/* 12. FINAL PASSIVATION */}
            {waferState.passivationGrowth > 0.02 && (
              <g {...interactProps('passivation')}>
                <rect
                  x={toX(-6)}
                  y={toY(1.8 + 0.34 * waferState.passivationGrowth) - exp(2.3)}
                  width={toX(6) - toX(-6)}
                  height={20 * waferState.passivationGrowth}
                  fill={MATERIALS.passivation.color}
                  fillOpacity="0.45"
                  stroke={MATERIALS.passivation.stroke}
                  strokeWidth="1.2"
                />
              </g>
            )}

            {/* 13. ACTIVE PHOTORESIST MASKS */}
            {waferState.resistMode !== 'none' && (
              <g {...interactProps('photoresist')}>
                {(() => {
                  const prY = toY(0.45) - exp(1.25);
                  const prH = 26;
                  if (waferState.resistMode === 'nwell_open' || waferState.resistMode === 'nmos_open') {
                    return waferState.resistProgress < 0.22 ? (
                      <rect x={toX(-6)} y={prY} width={toX(6) - toX(-6)} height={prH} fill={MATERIALS.photoresist.color} fillOpacity="0.86" />
                    ) : (
                      <rect x={toX(-6)} y={prY} width={toX(0) - toX(-6)} height={prH} fill={MATERIALS.photoresist.color} fillOpacity="0.86" stroke={MATERIALS.photoresist.stroke} />
                    );
                  }
                  if (waferState.resistMode === 'pwell_open' || waferState.resistMode === 'pmos_open') {
                    return waferState.resistProgress < 0.22 ? (
                      <rect x={toX(-6)} y={prY} width={toX(6) - toX(-6)} height={prH} fill={MATERIALS.photoresist.color} fillOpacity="0.86" />
                    ) : (
                      <rect x={toX(0)} y={prY} width={toX(6) - toX(0)} height={prH} fill={MATERIALS.photoresist.color} fillOpacity="0.86" stroke={MATERIALS.photoresist.stroke} />
                    );
                  }
                  if (waferState.resistMode === 'poly_gates') {
                    const polyTop = toY(1.06) - exp(1.3);
                    return waferState.resistProgress < 0.25 ? (
                      <rect x={toX(-6)} y={polyTop} width={toX(6) - toX(-6)} height={22} fill={MATERIALS.photoresist.color} fillOpacity="0.86" />
                    ) : (
                      <>
                        <rect x={toX(-3.25)} y={polyTop} width={toX(-2.35) - toX(-3.25)} height={22} fill={MATERIALS.photoresist.color} fillOpacity="0.88" />
                        <rect x={toX(2.35)} y={polyTop} width={toX(3.25) - toX(2.35)} height={22} fill={MATERIALS.photoresist.color} fillOpacity="0.88" />
                      </>
                    );
                  }
                  return waferState.resistProgress < 0.35 ? (
                    <rect x={toX(-6)} y={toY(1.85) - exp(1.5)} width={toX(6) - toX(-6)} height={20} fill={MATERIALS.photoresist.color} fillOpacity="0.8" />
                  ) : null;
                })()}
              </g>
            )}

            {/* 14. REAL-TIME PROCESS OVERLAYS (UV Mask / Ions / Plasma / Oxidation / CMOS Test) */}
            {waferState.uvExposeActive && (
              <g pointerEvents="none">
                {/* Quartz Plate */}
                <rect x={toX(-6.2)} y="36" width={toX(6.2) - toX(-6.2)} height="10" fill="#bae6fd" fillOpacity="0.55" stroke="#0284c7" />
                {/* Chrome Mask Blocks */}
                {(waferState.resistMode === 'nwell_open' || waferState.resistMode === 'nmos_open') && (
                  <>
                    <rect x={toX(-6)} y="43" width={toX(0) - toX(-6)} height="6" fill="#0f172a" />
                    <rect x={toX(0)} y="49" width={toX(6) - toX(0)} height="185" fill="url(#uv-beam)" />
                  </>
                )}
                {(waferState.resistMode === 'pwell_open' || waferState.resistMode === 'pmos_open') && (
                  <>
                    <rect x={toX(0)} y="43" width={toX(6) - toX(0)} height="6" fill="#0f172a" />
                    <rect x={toX(-6)} y="49" width={toX(0) - toX(-6)} height="185" fill="url(#uv-beam)" />
                  </>
                )}
                <text x="450" y="28" textAnchor="middle" fill="#4f46e5" fontSize="11" fontFamily="IBM Plex Mono" fontWeight="600">
                  UV 365 nm Photomask Projection
                </text>
              </g>
            )}

            {waferState.ionBeamTarget !== 'none' && (
              <g pointerEvents="none">
                {[-5.1, -4.1, -3.5, -2.8, -2.1, -1.5, -0.6, 0.6, 1.5, 2.1, 2.8, 3.5, 4.1, 5.1].map((ix, i) => {
                  const blockedLeft =
                    (waferState.ionBeamTarget === 'nwell' || waferState.ionBeamTarget === 'nplus') && ix < 0;
                  const blockedRight =
                    (waferState.ionBeamTarget === 'pwell' || waferState.ionBeamTarget === 'pplus') && ix > 0;
                  const blockedGate =
                    (waferState.ionBeamTarget === 'nplus' ||
                      waferState.ionBeamTarget === 'pplus' ||
                      waferState.ionBeamTarget === 'ldd') &&
                    (Math.abs(ix + 2.8) < 0.45 || Math.abs(ix - 2.8) < 0.45);
                  const stopY = blockedLeft || blockedRight || blockedGate ? SURF_Y - 46 : SURF_Y + 8;
                  const col =
                    waferState.ionBeamTarget === 'pwell' || waferState.ionBeamTarget === 'pplus'
                      ? '#d97706'
                      : '#0284c7';
                  return (
                    <g key={i} stroke={col} strokeWidth="2" opacity="0.82">
                      <line x1={toX(ix)} y1="54" x2={toX(ix)} y2={stopY} strokeDasharray="6 4" />
                      <path d={`M ${toX(ix) - 4} ${stopY - 6} L ${toX(ix)} ${stopY} L ${toX(ix) + 4} ${stopY - 6}`} fill="none" />
                    </g>
                  );
                })}
                <text x="450" y="38" textAnchor="middle" fill="#0369a1" fontSize="11" fontFamily="IBM Plex Mono" fontWeight="600">
                  Collimated Ion Beam Implantation
                </text>
              </g>
            )}

            {waferState.plasmaEtchActive && (
              <g pointerEvents="none">
                {[-4.8, -3.5, -2.1, -0.8, 0.8, 2.1, 3.5, 4.8].map((px, i) => (
                  <g key={i} stroke="#9333ea" strokeWidth="1.8" opacity="0.8">
                    <line x1={toX(px)} y1="62" x2={toX(px)} y2={SURF_Y - 48} strokeDasharray="4 4" />
                    <circle cx={toX(px)} cy={SURF_Y - 52} r="3" fill="#a855f7" />
                  </g>
                ))}
                <text x="450" y="38" textAnchor="middle" fill="#7e22ce" fontSize="11" fontFamily="IBM Plex Mono" fontWeight="600">
                  Anisotropic RIE Plasma Bombardment
                </text>
              </g>
            )}

            {/* CMOS Inverter Operation Channel Indicators (Step 14) */}
            {waferState.cmosTestActive && (
              <g pointerEvents="none">
                {waferState.vinHigh ? (
                  <>
                    <rect x={toX(-3.35)} y={SURF_Y} width={toX(-2.25) - toX(-3.35)} height="7" fill="#38bdf8" />
                    <text x={toX(-2.8)} y={SURF_Y + 46} textAnchor="middle" fill="#0284c7" fontSize="11" fontFamily="IBM Plex Mono" fontWeight="700">
                      NMOS ON (Channel Inverted) → Vout = 0 V
                    </text>
                  </>
                ) : (
                  <>
                    <rect x={toX(2.25)} y={SURF_Y} width={toX(3.35) - toX(2.25)} height="7" fill="#fbbf24" />
                    <text x={toX(2.8)} y={SURF_Y + 46} textAnchor="middle" fill="#b45309" fontSize="11" fontFamily="IBM Plex Mono" fontWeight="700">
                      PMOS ON (Channel Inverted) → Vout = 5 V
                    </text>
                  </>
                )}
              </g>
            )}

            {/* Device Region Headers & Scale Bar */}
            <text x={toX(-2.8)} y="426" textAnchor="middle" fill="#475569" fontSize="11" fontFamily="Plus Jakarta Sans" fontWeight="600">
              NMOS Transistor
            </text>
            <text x={toX(2.8)} y="426" textAnchor="middle" fill="#475569" fontSize="11" fontFamily="Plus Jakarta Sans" fontWeight="600">
              PMOS Transistor
            </text>
            <g>
              <line x1="740" y1="422" x2="840" y2="422" stroke="#334155" strokeWidth="2" />
              <line x1="740" y1="417" x2="740" y2="427" stroke="#334155" strokeWidth="2" />
              <line x1="840" y1="417" x2="840" y2="427" stroke="#334155" strokeWidth="2" />
              <text x="790" y="415" textAnchor="middle" fill="#334155" fontSize="10" fontFamily="IBM Plex Mono">
                1.0 µm
              </text>
            </g>
          </svg>
        )}
      </div>
    </div>
  );
};
