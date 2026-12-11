import { Armchair, ArrowUp, Sparkles } from 'lucide-react';
import { DemoBadge } from '../ui/DemoBadge';

function getBerthStyles(code, isHighlighted) {
  if (isHighlighted) {
    return 'border-amber-300 bg-amber-500 text-slate-950 ring-4 ring-amber-400/35 shadow-lg shadow-amber-500/20 scale-[1.03]';
  }
  if (code === 'LB' || code === 'SL' || code === 'WS') {
    return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400/60';
  }
  if (code === 'MB' || code === 'MS') {
    return 'border-sky-500/30 bg-sky-500/10 text-sky-200 hover:border-sky-400/60';
  }
  return 'border-slate-700 bg-[#0B1120]/85 text-slate-200 hover:border-slate-500';
}

function SeatTile({ seat, isHighlighted, onSelectSeat }) {
  return (
    <button
      type="button"
      onClick={() => onSelectSeat?.(seat.number)}
      className={`relative flex min-h-[56px] flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-center transition ${getBerthStyles(
        seat.code,
        isHighlighted
      )}`}
      aria-pressed={isHighlighted}
      title={`Berth ${seat.number} — ${seat.label}`}
    >
      {isHighlighted && (
        <span className="absolute -top-2 rounded-full bg-slate-950 px-1.5 py-0.2 text-[9px] font-extrabold tracking-wider text-amber-400 border border-amber-400">
          YOU
        </span>
      )}
      <span className="text-sm font-extrabold leading-none tabular-nums">
        {seat.number}
      </span>
      <span
        className={`mt-1 text-[11px] font-bold leading-none ${
          isHighlighted ? 'text-slate-900' : 'text-slate-400'
        }`}
      >
        {seat.code}
      </span>
    </button>
  );
}

export function CoachLayoutDiagram({ layout, onSelectSeat }) {
  const {
    travelClass,
    classLabel,
    coachCode,
    layoutType,
    totalBerths,
    bays = [],
    highlightedSeat,
    dataLabel,
  } = layout;

  return (
    <section className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
      <div className="rounded-2xl border border-slate-800 bg-[#131C31] p-5 shadow-lg shadow-black/25 lg:sticky lg:top-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-2.5 py-1 text-sm font-bold text-amber-300">
                <Armchair className="h-4 w-4" />
                Coach {coachCode}
              </span>
              <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200">
                {classLabel}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
              {totalBerths} {layoutType === 'chair' ? 'seats' : 'berths'} · Tap any berth
              to inspect
            </p>
          </div>
          <DemoBadge label={dataLabel || 'Demo data'} />
        </div>

        {highlightedSeat ? (
          <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Selected Berth
                </p>
                <p className="mt-1 text-lg font-extrabold text-slate-50 tabular-nums">
                  {coachCode} · Berth {highlightedSeat.number} — {highlightedSeat.label} (
                  {highlightedSeat.code})
                </p>
              </div>
              <span className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-extrabold text-slate-950">
                {layoutType === 'chair' ? 'Row' : 'Bay'} {highlightedSeat.bayNumber}
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-slate-800 bg-[#0B1120]/70 px-4 py-3 text-xs text-slate-300">
            Enter or tap any berth number (1–{totalBerths}) to highlight your seat in{' '}
            <strong className="text-slate-100">{travelClass}</strong>.
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-amber-500" />
            Your berth
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-emerald-500/50 bg-emerald-500/20" />
            {layoutType === 'chair' ? 'Window (WS)' : 'Lower / Side Lower (LB, SL)'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-sky-500/50 bg-sky-500/20" />
            Middle (MB / MS)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-slate-600 bg-[#0B1120]" />
            {layoutType === 'chair' ? 'Aisle (AS)' : 'Upper / Side Upper (UB, SU)'}
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#131C31] p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-800 bg-[#0B1120] px-3.5 py-2 text-xs font-semibold text-slate-400">
          <span>DOOR / ENTRY</span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <ArrowUp className="h-3.5 w-3.5" />
            ENGINE SIDE
          </span>
          <span>DOOR</span>
        </div>

        <div className="space-y-3">
          {bays.map((bay) => {
            const bayActive = highlightedSeat?.bayNumber === bay.bayNumber;

            if (layoutType === 'chair') {
              return (
                <div
                  key={bay.bayNumber}
                  className={`rounded-xl border p-3 ${
                    bayActive
                      ? 'border-amber-500/45 bg-amber-500/5'
                      : 'border-slate-800 bg-[#0B1120]/50'
                  }`}
                >
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Row {bay.bayNumber}
                  </div>
                  <div className="grid grid-cols-[3fr_24px_2fr] items-center gap-2">
                    <div className="grid grid-cols-3 gap-2">
                      {bay.left.map((seat) => (
                        <SeatTile
                          key={seat.number}
                          seat={seat}
                          isHighlighted={highlightedSeat?.number === seat.number}
                          onSelectSeat={onSelectSeat}
                        />
                      ))}
                    </div>
                    <div className="text-center text-[10px] font-semibold text-slate-600">
                      │
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {bay.right.map((seat) => (
                        <SeatTile
                          key={seat.number}
                          seat={seat}
                          isHighlighted={highlightedSeat?.number === seat.number}
                          onSelectSeat={onSelectSeat}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              );
            }

            const mainColsClass =
              bay.mainLeft.length === 2 ? 'grid-cols-2' : 'grid-cols-3';

            return (
              <div
                key={bay.bayNumber}
                className={`rounded-xl border p-3 ${
                  bayActive
                    ? 'border-amber-500/45 bg-amber-500/5'
                    : 'border-slate-800 bg-[#0B1120]/50'
                }`}
              >
                <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <span>Bay {bay.bayNumber} · Main Cabin</span>
                  <span>Side</span>
                </div>

                <div className="grid grid-cols-[1fr_20px_auto] items-center gap-2">
                  <div className="space-y-2">
                    <div className={`grid ${mainColsClass} gap-2`}>
                      {bay.mainLeft.map((seat) => (
                        <SeatTile
                          key={seat.number}
                          seat={seat}
                          isHighlighted={highlightedSeat?.number === seat.number}
                          onSelectSeat={onSelectSeat}
                        />
                      ))}
                    </div>
                    <div className="border-t border-dashed border-slate-700/80" />
                    <div className={`grid ${mainColsClass} gap-2`}>
                      {bay.mainRight.map((seat) => (
                        <SeatTile
                          key={seat.number}
                          seat={seat}
                          isHighlighted={highlightedSeat?.number === seat.number}
                          onSelectSeat={onSelectSeat}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex h-full items-center justify-center text-[10px] font-semibold tracking-widest text-slate-600 [writing-mode:vertical-rl]">
                    AISLE
                  </div>

                  <div className="flex w-[74px] flex-col justify-between gap-2 sm:w-[82px]">
                    {bay.side.map((seat) => (
                      <SeatTile
                        key={seat.number}
                        seat={seat}
                        isHighlighted={highlightedSeat?.number === seat.number}
                        onSelectSeat={onSelectSeat}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
