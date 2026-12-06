import { useState } from 'react';

type CurvePreset = 'standard' | 'steep' | 'flat';

const PRESETS: Record<CurvePreset, { label: string; exp: number; targetEth: number }> = {
  standard: { label: 'Standard (x²)', exp: 2, targetEth: 24 },
  steep: { label: 'Steep (x³)', exp: 3, targetEth: 36 },
  flat: { label: 'Linear (x¹.²)', exp: 1.2, targetEth: 18 },
};

export function BondingCurveStage() {
  const [preset, setPreset] = useState<CurvePreset>('standard');
  const [fillPct, setFillPct] = useState(64);

  const cfg = PRESETS[preset];
  const progress = fillPct / 100;
  const reserveRaised = cfg.targetEth * Math.pow(progress, cfg.exp);
  const spotPrice = (0.000012 * Math.pow(Math.max(0.05, progress), cfg.exp - 0.3)).toFixed(6);
  const graduated = fillPct >= 100;

  // Build SVG curve path points
  const width = 440;
  const height = 180;
  const padX = 24;
  const padY = 20;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;

  const points: string[] = [];
  const areaPoints: string[] = [`${padX},${height - padY}`];
  const steps = 40;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = padX + t * usableW;
    const y = height - padY - Math.pow(t, cfg.exp) * usableH;
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    if (t <= progress) {
      areaPoints.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
  }

  const markerX = padX + progress * usableW;
  const markerY = height - padY - Math.pow(progress, cfg.exp) * usableH;
  areaPoints.push(`${markerX.toFixed(1)},${height - padY}`);

  return (
    <div className="rounded-[2px] border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--surface-strong)] px-4 py-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
          PQ CURVE CALCULATOR <span className="text-[var(--accent)]">• ML-DSA-65</span>
        </span>
        <div className="flex items-center gap-1">
          {(Object.keys(PRESETS) as CurvePreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPreset(key)}
              className={`rounded-[2px] px-2.5 py-1.5 font-mono text-[10px] uppercase transition-transform duration-150 hover:-translate-y-0.5 active:scale-95 cursor-pointer ${
                preset === key
                  ? 'bg-[var(--ink)] text-[var(--ground)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {/* SVG Curve Canvas */}
      <div className="bg-[#0B0C0E] px-4 pt-5 pb-3 border-b border-[var(--line)]">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible" aria-hidden="true">
          {/* Grid lines */}
          <line x1={padX} y1={padY} x2={padX} y2={height - padY} stroke="rgba(245,244,240,0.14)" strokeWidth="1" />
          <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="rgba(245,244,240,0.14)" strokeWidth="1" />
          <line x1={width - padX} y1={padY} x2={width - padX} y2={height - padY} stroke="#38BDF8" strokeDasharray="4 4" strokeWidth="1" />

          {/* Filled curve progress */}
          <polygon points={areaPoints.join(' ')} fill="rgba(245, 183, 0, 0.16)" />

          {/* Full curve */}
          <polyline
            points={points.join(' ')}
            fill="none"
            stroke="#F5F4F0"
            strokeWidth="2.5"
          />

          {/* Active marker */}
          <line
            x1={markerX}
            y1={markerY}
            x2={markerX}
            y2={height - padY}
            stroke="#F5B700"
            strokeDasharray="3 3"
            strokeWidth="1.5"
          />
          <circle cx={markerX} cy={markerY} r="6" fill={graduated ? '#38BDF8' : '#F5B700'} />
        </svg>

        <div className="flex items-center justify-between font-mono text-[10px] text-[var(--muted)] mt-1">
          <span>0% SUPPLY</span>
          <span className={graduated ? 'text-[var(--signal)] font-semibold' : 'text-[var(--accent)] font-semibold'}>
            {graduated ? '100% — GRADUATES TO AMM LP' : `${fillPct}% CURVE FILLED`}
          </span>
          <span>100% CAP</span>
        </div>
      </div>

      {/* Telemetry Metrics */}
      <div className="grid grid-cols-3 divide-x divide-[var(--line)] border-b border-[var(--line)] bg-[var(--ground)] font-mono">
        <div className="p-3.5">
          <div className="text-[10px] text-[var(--muted)] uppercase">Reserve</div>
          <div className="mt-1 text-sm font-bold text-[var(--ink)]">
            {reserveRaised.toFixed(2)} ETH
          </div>
        </div>
        <div className="p-3.5">
          <div className="text-[10px] text-[var(--muted)] uppercase">Spot Price</div>
          <div className="mt-1 text-sm font-bold text-[var(--accent)]">
            {spotPrice}
          </div>
        </div>
        <div className="p-3.5">
          <div className="text-[10px] text-[var(--muted)] uppercase">Target</div>
          <div className="mt-1 text-sm font-bold text-[var(--ink)]">
            {cfg.targetEth} ETH
          </div>
        </div>
      </div>

      {/* Interactive Scrub Slider */}
      <div className="px-4 py-3.5 flex items-center gap-3 bg-[var(--surface)]">
        <label htmlFor="curve-fill-slider" className="font-mono text-[11px] uppercase text-[var(--muted)] whitespace-nowrap">
          Curve Fill
        </label>
        <input
          id="curve-fill-slider"
          type="range"
          min={5}
          max={100}
          value={fillPct}
          onChange={(e) => setFillPct(Number(e.target.value))}
          className="w-full accent-[var(--accent)] cursor-pointer"
        />
      </div>
    </div>
  );
}
