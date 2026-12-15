import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CMOS_STEPS,
  MATERIALS,
  MaterialId,
  SimulationParams,
  computeWaferState,
} from '../data/cmosProcess';
import { WaferScene3D } from './WaferScene3D';
import { CrossSection2D } from './CrossSection2D';

type NavTab = 'simulator' | 'matrix' | 'materials' | 'physics';
type ViewMode = 'split' | '3d' | '2d';

const DEFAULT_PARAMS: SimulationParams = {
  temperatureOffset: 0,
  energyKeV: 80,
  anisotropyPct: 92,
  explodeAmount: 0,
  vinHigh: false,
};

export const ProcessWorkbench: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('simulator');
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [subProgress, setSubProgress] = useState<number>(0.85);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [params, setParams] = useState<SimulationParams>(DEFAULT_PARAMS);

  const [selectedMaterial, setSelectedMaterial] = useState<MaterialId | null>(null);
  const [hoveredMaterial, setHoveredMaterial] = useState<MaterialId | null>(null);

  const stepRef = useRef(stepIndex);
  stepRef.current = stepIndex;
  const subRef = useRef(subProgress);
  subRef.current = subProgress;

  const currentStep = CMOS_STEPS[stepIndex];

  const waferState = useMemo(
    () => computeWaferState(stepIndex, subProgress, params),
    [stepIndex, subProgress, params]
  );

  // Real-time continuous animation loop while playing
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let nextSub = subRef.current + dt * 0.24 * playbackSpeed;
      let nextStep = stepRef.current;

      if (nextSub >= 1) {
        if (nextStep < CMOS_STEPS.length - 1) {
          nextStep += 1;
          nextSub = 0;
          setStepIndex(nextStep);
          setSubProgress(nextSub);
        } else {
          nextSub = 1;
          setSubProgress(1);
          setIsPlaying(false);
          return;
        }
      } else {
        setSubProgress(nextSub);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, playbackSpeed]);

  // Keyboard shortcuts (Space = Play/Pause, ArrowLeft/Right = Step)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => {
          if (!p && stepRef.current === CMOS_STEPS.length - 1 && subRef.current >= 0.99) {
            setStepIndex(0);
            setSubProgress(0);
          }
          return !p;
        });
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setStepIndex((s) => Math.min(CMOS_STEPS.length - 1, s + 1));
        setSubProgress(0.85);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setStepIndex((s) => Math.max(0, s - 1));
        setSubProgress(0.85);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleResetFlow = () => {
    setIsPlaying(false);
    setStepIndex(0);
    setSubProgress(0.85);
    setParams(DEFAULT_PARAMS);
    setSelectedMaterial(null);
    setActiveTab('simulator');
  };

  const handleJumpStep = (idx: number) => {
    setStepIndex(idx);
    setSubProgress(isPlaying ? 0 : 0.85);
    setSelectedMaterial(null);
    setActiveTab('simulator');
  };

  const handleTogglePlay = () => {
    if (!isPlaying && stepIndex === CMOS_STEPS.length - 1 && subProgress >= 0.99) {
      setStepIndex(0);
      setSubProgress(0);
    }
    setIsPlaying((p) => !p);
  };

  const inspectedMatId: MaterialId =
    hoveredMaterial || selectedMaterial || currentStep.targetMaterials[0] || 'p_sub';
  const inspectedMaterial = MATERIALS[inspectedMatId];

  const effectiveTemp = Math.max(25, currentStep.temperatureC + params.temperatureOffset);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: Exact 3 Zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 px-6 h-14 flex items-center justify-between gap-8 shrink-0">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('simulator')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          SiliconFab
        </button>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {(
            [
              ['simulator', 'Process Simulator'],
              ['matrix', 'Step Flow'],
              ['materials', 'Material Legend'],
              ['physics', 'CMOS Physics'],
            ] as Array<[NavTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === id
                  ? 'text-sky-700 border-sky-600'
                  : 'text-slate-600 border-transparent hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleResetFlow}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Flow</span>
          </button>
        </div>
      </header>

      {/* Mobile secondary nav strip */}
      <div className="md:hidden flex items-center gap-4 px-4 py-2 bg-white border-b border-slate-200 overflow-x-auto text-xs font-medium">
        {(
          [
            ['simulator', 'Simulator'],
            ['matrix', 'Step Flow'],
            ['materials', 'Materials'],
            ['physics', 'Physics'],
          ] as Array<[NavTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`whitespace-nowrap shrink-0 py-1 ${
              activeTab === id ? 'text-sky-700 font-semibold' : 'text-slate-600'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* MAIN CONTENT */}
      {activeTab === 'simulator' && (
        <main className="flex-1 flex flex-col max-w-[1600px] w-full mx-auto px-4 lg:px-6 py-4 gap-4">
          {/* Stage Toolbar: Step Header + Playback + View Switcher */}
          <section className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                <span className="font-semibold text-sky-700">
                  Step {String(currentStep.stepNumber).padStart(2, '0')} of {CMOS_STEPS.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentStep.category}</span>
                <span aria-hidden="true">·</span>
                <span>{effectiveTemp} °C</span>
                <span aria-hidden="true">·</span>
                <span>{currentStep.durationLabel}</span>
              </div>
              <h1 className="text-lg lg:text-xl font-bold text-slate-900 mt-0.5 truncate">
                {currentStep.title}
              </h1>
            </div>

            {/* Playback & View Controls */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Step & Play Controls */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex((s) => Math.max(0, s - 1));
                    setSubProgress(0.85);
                  }}
                  disabled={stepIndex === 0}
                  className="p-1.5 rounded text-slate-700 hover:bg-white disabled:opacity-40 transition-colors cursor-pointer"
                  title="Previous step"
                  aria-label="Previous step"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="px-3 py-1.5 rounded bg-sky-600 text-white hover:bg-sky-700 transition-colors text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Animate'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex((s) => Math.min(CMOS_STEPS.length - 1, s + 1));
                    setSubProgress(0.85);
                  }}
                  disabled={stepIndex === CMOS_STEPS.length - 1}
                  className="p-1.5 rounded text-slate-700 hover:bg-white disabled:opacity-40 transition-colors cursor-pointer"
                  title="Next step"
                  aria-label="Next step"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              {/* Speed Multiplier */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-mono">
                {[0.5, 1, 2].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setPlaybackSpeed(spd)}
                    className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                      playbackSpeed === spd
                        ? 'bg-white text-slate-900 font-semibold shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {spd}×
                  </button>
                ))}
              </div>

              {/* 3D / Split / 2D Segmented View Switch */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-medium">
                {(
                  [
                    ['split', 'Split 3D + 2D'],
                    ['3d', '3D Viewport'],
                    ['2d', '2D Cross-Section'],
                  ] as Array<[ViewMode, string]>
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      viewMode === mode
                        ? 'bg-white text-slate-900 font-semibold shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Interactive Dual Viewport Stage (3D + 2D) */}
          <section
            className={`grid gap-4 ${
              viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
            } h-[480px] lg:h-[520px]`}
          >
            {(viewMode === 'split' || viewMode === '3d') && (
              <div
                className={`${
                  viewMode === 'split' ? 'lg:col-span-7' : 'col-span-1'
                } h-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900`}
              >
                <WaferScene3D
                  waferState={waferState}
                  explodeAmount={params.explodeAmount}
                  selectedMaterial={selectedMaterial}
                  hoveredMaterial={hoveredMaterial}
                  onSelectMaterial={setSelectedMaterial}
                  onHoverMaterial={setHoveredMaterial}
                />
              </div>
            )}

            {(viewMode === 'split' || viewMode === '2d') && (
              <div
                className={`${
                  viewMode === 'split' ? 'lg:col-span-5' : 'col-span-1'
                } h-full rounded-xl overflow-hidden border border-slate-200 bg-white`}
              >
                <CrossSection2D
                  waferState={waferState}
                  explodeAmount={params.explodeAmount}
                  selectedMaterial={selectedMaterial}
                  hoveredMaterial={hoveredMaterial}
                  onSelectMaterial={setSelectedMaterial}
                  onHoverMaterial={setHoveredMaterial}
                />
              </div>
            )}
          </section>

          {/* 14-Step Planar CMOS Flow Strip */}
          <section className="bg-white border border-slate-200 rounded-xl p-3">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-semibold text-slate-700">
                Planar CMOS Fabrication Sequence
              </span>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                Use ← / → keys or click any step
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 lg:grid-cols-14 gap-1.5">
              {CMOS_STEPS.map((s, idx) => {
                const isActive = idx === stepIndex;
                const isDone = idx < stepIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleJumpStep(idx)}
                    className={`text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : isDone
                        ? 'bg-slate-50 border-slate-200 text-slate-800 hover:border-sky-400'
                        : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-800'
                    }`}
                  >
                    <div
                      className={`text-[10px] font-mono tabular-nums ${
                        isActive ? 'text-sky-100' : 'text-slate-400'
                      }`}
                    >
                      {String(s.stepNumber).padStart(2, '0')}
                    </div>
                    <div className="text-[11px] font-medium leading-tight mt-0.5 truncate">
                      {s.shortName}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Bottom Educational Deck: Parameters + Step Physics + Layer Inspector */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Real-Time Process Parameters */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3.5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-sky-600" />
                  <h2 className="text-sm font-semibold text-slate-900">Process Controls</h2>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums">Real-time</span>
              </div>

              {/* Sub-step scrubber */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="sub-progress" className="font-medium text-slate-700">
                    Step Progression
                  </label>
                  <span className="font-mono tabular-nums text-slate-900 font-medium">
                    {Math.round(subProgress * 100)}%
                  </span>
                </div>
                <input
                  id="sub-progress"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(subProgress * 100)}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setSubProgress(Number(e.target.value) / 100);
                  }}
                  className="w-full fab-slider"
                />
              </div>

              {/* Layer Explode Slider */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="explode-slider" className="font-medium text-slate-700">
                    Exploded Layer Separation
                  </label>
                  <span className="font-mono tabular-nums text-slate-900 font-medium">
                    {Math.round(params.explodeAmount * 100)}%
                  </span>
                </div>
                <input
                  id="explode-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(params.explodeAmount * 100)}
                  onChange={(e) =>
                    setParams((prev) => ({ ...prev, explodeAmount: Number(e.target.value) / 100 }))
                  }
                  className="w-full fab-slider"
                />
              </div>

              {/* Thermal Budget / Temperature Offset */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="temp-slider" className="font-medium text-slate-700">
                    Thermal Budget Offset
                  </label>
                  <span className="font-mono tabular-nums text-slate-900 font-medium">
                    {params.temperatureOffset >= 0 ? `+${params.temperatureOffset}` : params.temperatureOffset} °C
                  </span>
                </div>
                <input
                  id="temp-slider"
                  type="range"
                  min={-100}
                  max={100}
                  step={10}
                  value={params.temperatureOffset}
                  onChange={(e) =>
                    setParams((prev) => ({ ...prev, temperatureOffset: Number(e.target.value) }))
                  }
                  className="w-full fab-slider"
                />
              </div>

              {/* Implant Energy & Etch Anisotropy */}
              <div className="grid grid-cols-2 gap-3 pt-0.5">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="energy-slider" className="font-medium text-slate-700">
                      Implant Energy
                    </label>
                    <span className="font-mono tabular-nums text-slate-900">
                      {params.energyKeV} keV
                    </span>
                  </div>
                  <input
                    id="energy-slider"
                    type="range"
                    min={30}
                    max={140}
                    step={5}
                    value={params.energyKeV}
                    onChange={(e) =>
                      setParams((prev) => ({ ...prev, energyKeV: Number(e.target.value) }))
                    }
                    className="w-full fab-slider"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="aniso-slider" className="font-medium text-slate-700">
                      RIE Anisotropy
                    </label>
                    <span className="font-mono tabular-nums text-slate-900">
                      {params.anisotropyPct}%
                    </span>
                  </div>
                  <input
                    id="aniso-slider"
                    type="range"
                    min={60}
                    max={100}
                    value={params.anisotropyPct}
                    onChange={(e) =>
                      setParams((prev) => ({ ...prev, anisotropyPct: Number(e.target.value) }))
                    }
                    className="w-full fab-slider"
                  />
                </div>
              </div>

              {/* Interactive CMOS Inverter Test Switch on Step 14 */}
              {stepIndex === CMOS_STEPS.length - 1 && (
                <div className="mt-1 pt-3 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-900">
                      CMOS Inverter Gate Probe (Vin)
                    </span>
                    <span className="text-xs font-mono tabular-nums text-sky-700 font-semibold">
                      Vout = {params.vinHigh ? '0.0 V (LOW)' : '5.0 V (HIGH)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setParams((p) => ({ ...p, vinHigh: false }))}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        !params.vinHigh
                          ? 'bg-amber-500 border-amber-600 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Vin = 0 V (PMOS ON)
                    </button>
                    <button
                      type="button"
                      onClick={() => setParams((p) => ({ ...p, vinHigh: true }))}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        params.vinHigh
                          ? 'bg-sky-600 border-sky-700 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      Vin = 5 V (NMOS ON)
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Middle: Educational Concept & Physics Reaction */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
                  <h2 className="text-sm font-semibold text-slate-900">Process Physics & Goal</h2>
                  <span className="text-xs text-slate-500 truncate max-w-[220px]">
                    {currentStep.equipment}
                  </span>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{currentStep.summary}</p>

                <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs text-slate-800">
                  {currentStep.equation}
                </div>

                <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                  <strong className="font-semibold text-slate-900">Key Engineering Insight: </strong>
                  {currentStep.keyInsight}
                </p>
              </div>

              {/* Quantitative Metrics Strip */}
              <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100 text-xs">
                <div>
                  <div className="text-slate-500">Gate Oxide</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {waferState.metrics.gateOxideNm}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Field Oxide</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {waferState.metrics.fieldOxideNm}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Well Depth</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {waferState.metrics.wellDepthUm}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Junction xj</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {waferState.metrics.junctionDepthNm}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Synchronized 3D/2D Layer Inspector */}
            <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
                  <h2 className="text-sm font-semibold text-slate-900">Layer Inspector</h2>
                  <span className="text-xs text-slate-500">Click 3D or 2D</span>
                </div>

                <div className="flex items-start gap-3">
                  <span
                    className="w-5 h-5 rounded border border-slate-300 shrink-0 mt-0.5"
                    style={{ backgroundColor: inspectedMaterial.color }}
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                      {inspectedMaterial.name}
                    </h3>
                    <div className="text-xs font-mono text-sky-700 mt-0.5">
                      {inspectedMaterial.formula}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed mt-3">
                  {inspectedMaterial.role}
                </p>

                <dl className="mt-3 space-y-1.5 text-xs border-t border-slate-100 pt-2.5">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Electrical Class</dt>
                    <dd className="font-medium text-slate-900 text-right">
                      {inspectedMaterial.electricalType}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Nominal Scale</dt>
                    <dd className="font-mono tabular-nums text-slate-900 text-right">
                      {inspectedMaterial.typicalThickness}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Step navigation footer */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleJumpStep(Math.max(0, stepIndex - 1))}
                  disabled={stepIndex === 0}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleJumpStep(Math.min(CMOS_STEPS.length - 1, stepIndex + 1))}
                  disabled={stepIndex === CMOS_STEPS.length - 1}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* TAB 2: COMPLETE 14-STEP PROCESS FLOW MATRIX */}
      {activeTab === 'matrix' && (
        <main className="flex-1 max-w-[1320px] w-full mx-auto px-6 py-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900">Planar CMOS Process Flow Reference</h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Complete 14-step twin-well self-aligned polysilicon gate CMOS fabrication sequence. Click any step to load it directly into the 3D and 2D simulator.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CMOS_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleJumpStep(idx)}
                className="text-left bg-white border border-slate-200 hover:border-sky-500 rounded-xl p-4 transition-colors cursor-pointer flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                    <span className="font-semibold text-sky-700">
                      Step {String(s.stepNumber).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{s.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{s.temperatureC} °C</span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 mt-1">{s.title}</h2>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{s.summary}</p>
                </div>
                <div className="text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 mt-1">
                  {s.equation}
                </div>
              </button>
            ))}
          </div>
        </main>
      )}

      {/* TAB 3: MATERIAL LEGEND */}
      {activeTab === 'materials' && (
        <main className="flex-1 max-w-[1320px] w-full mx-auto px-6 py-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900">Wafer Materials & Doping Legend</h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Color-coded physical properties, chemical stoichiometry, and electrical roles used across both the 3D die cutaway and 2D cross-section views.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Swatch & Material</th>
                    <th className="py-3 px-4">Chemical / Dopant</th>
                    <th className="py-3 px-4">Electrical Class</th>
                    <th className="py-3 px-4">Typical Scale</th>
                    <th className="py-3 px-4">Fabrication Function</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {Object.values(MATERIALS).map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-4 h-4 rounded border border-slate-300 shrink-0"
                            style={{ backgroundColor: m.color }}
                          />
                          <span>{m.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-sky-800 whitespace-nowrap">
                        {m.formula}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {m.electricalType}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {m.typicalThickness}
                      </td>
                      <td className="py-3 px-4 text-slate-600 leading-relaxed max-w-md">
                        {m.role}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      )}

      {/* TAB 4: CMOS PHYSICS CONCEPTS */}
      {activeTab === 'physics' && (
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Key Planar CMOS Architecture Concepts</h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Core physical mechanisms that govern planar CMOS transistor density, reliability, and complementary switching behavior.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <article className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-base font-bold text-slate-900">
                01. Self-Aligned Polysilicon Gate
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Instead of aligning Source/Drain masks separately over the gate—which previously caused large parasitic overlap capacitance—modern planar CMOS uses the refractory polysilicon gate itself as an ion-implantation mask. Dopant ions penetrate the active silicon everywhere except directly beneath the gate stack.
              </p>
            </article>

            <article className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-base font-bold text-slate-900">
                02. LOCOS Bird&apos;s Beak Isolation
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Silicon nitride blocks steam from oxidizing the active transistor channels. However, oxidant species diffuse laterally through the thin stress-relief pad oxide underneath the nitride edges, lifting the nitride slightly and creating a tapered wedge known as the bird&apos;s beak.
              </p>
            </article>

            <article className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-base font-bold text-slate-900">
                03. LDD &amp; Hot-Carrier Suppression
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                By implanting a shallow Lightly Doped Drain (LDD) before forming CVD nitride sidewall spacers, the heavy N+/P+ junctions are offset ~80 nm away from the gate edge. This spreads out the lateral drain electric field and prevents hot electrons from injecting into the gate oxide.
              </p>
            </article>

            <article className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-base font-bold text-slate-900">
                04. Complementary Inverter Switching
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Sharing a single polysilicon input gate (Vin) and Metal 1 output drain node (Vout) creates a CMOS inverter. When Vin = 0 V, the PMOS channel inverts to pull Vout to VDD while the NMOS stays off. When Vin = VDD, the NMOS pulls Vout to VSS while the PMOS turns off, eliminating static DC current.
              </p>
            </article>
          </div>
        </main>
      )}
    </div>
  );
};
