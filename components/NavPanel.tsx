'use client';

import { AlertTriangle, Pause, Volume2, VolumeX, X } from 'lucide-react';
import { ManeuverIcon } from '@/components/ManeuverIcon';
import { NavProgress, formatDistanceM, formatDuration, formatEtaClock } from '@/lib/nav';
import { cn } from '@/lib/utils';
import { RouteResponse } from '@/types/map';

type Props = {
  route: RouteResponse;
  progress: NavProgress | null;
  imperial: boolean;
  voiceOn: boolean;
  rerouting: boolean;
  nextStop?: string;
  onToggleVoice: () => void;
  onStop: () => void;
  onCancel: () => void;
  /**
   * Slotted below the card so anything transient (a faster-route offer) joins
   * the same vertical stack instead of being positioned over it by guesswork.
   */
  banner?: React.ReactNode;
};

export function NavPanel({ route, progress, imperial, voiceOn, rerouting, nextStop, onToggleVoice, onStop, onCancel, banner }: Props) {
  const step = progress ? route.maneuvers[progress.stepIndex] : route.maneuvers[0];
  const next = progress ? route.maneuvers[progress.stepIndex + 1] : route.maneuvers[1];
  if (!step) return null;

  const distance = progress ? formatDistanceM(progress.distanceToManeuverM, imperial) : '—';
  const imminent = progress !== null && progress.distanceToManeuverM < 150;
  const sign = step.sign;

  return (
    <div className="safe-top safe-x pointer-events-none absolute inset-x-0 top-0 z-40 flex flex-col items-center gap-2 pb-3 [@media(max-height:500px)]:items-start">
      {/* One card for the maneuver, the trip and its controls. As three stacked
          pieces they covered 357px, which is all of a phone held sideways. */}
      <div
        className={cn(
          'pointer-events-auto w-full max-w-lg overflow-hidden rounded-2xl border shadow-panel transition-colors [@media(max-height:500px)]:max-w-sm',
          imminent ? 'border-sky-500 bg-sky-100 dark:border-sky-400/60 dark:bg-sky-950' : 'border-line bg-surface'
        )}
      >
        <div className="flex items-center gap-3 px-3 py-2.5">
          <div
            className={cn(
              'flex h-14 w-14 shrink-0 items-center justify-center rounded-xl transition-colors',
              imminent ? 'bg-sky-400 text-slate-950' : 'bg-raised text-sky-700 dark:text-sky-300'
            )}
          >
            <ManeuverIcon kind={step.kind} className="h-9 w-9" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-3xl font-semibold leading-none tabular-nums text-fg">{distance}</div>
            {/* Two lines, not one: truncating hid which road to take. */}
            <div className="mt-1 line-clamp-2 text-base leading-snug text-fg">{step.instruction}</div>

            {sign ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {sign.exitNumbers.map((exit) => (
                  <span key={exit} className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-fg">
                    Exit {exit}
                  </span>
                ))}
                {[...sign.exitBranches, ...sign.exitToward].slice(0, 3).map((label) => (
                  <span key={label} className="rounded-md bg-strong px-2 py-0.5 text-xs font-medium text-muted">
                    {label}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {next ? (
          <div className="flex items-center gap-2 px-3 pb-2 text-sm text-muted">
            <span className="text-xs">Then</span>
            <ManeuverIcon kind={next.kind} className="h-4 w-4 shrink-0" />
            <span className="truncate">{next.streetNames[0] ?? next.instruction}</span>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3 border-t border-line py-1.5 pl-3 pr-1.5">
          <div className="min-w-0">
            {progress ? (
              <div className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
                <span className="text-base font-semibold text-fg">
                  <span className="sr-only">Arrive </span>
                  {formatEtaClock(progress.remainingSeconds)}
                </span>
                <span className="text-sm text-muted">
                  {formatDuration(progress.remainingSeconds)} · {formatDistanceM(progress.remainingDistanceM, imperial)}
                </span>
              </div>
            ) : null}
            {nextStop ? (
              <div className="truncate text-xs text-muted">
                <span className="sr-only">Next stop: </span>
                <span aria-hidden="true">to </span>
                {nextStop}
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={onToggleVoice}
              aria-label={voiceOn ? 'Mute voice guidance' : 'Unmute voice guidance'}
              className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition hover:bg-strong"
            >
              {voiceOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </button>
            {/* Two different intents: pause guidance but keep the route, or
                drop the trip entirely. */}
            <button
              type="button"
              onClick={onStop}
              aria-label="End guidance, keep route"
              title="End guidance"
              className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition hover:bg-strong"
            >
              <Pause className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Cancel route"
              title="Cancel route"
              className="flex h-11 w-11 items-center justify-center rounded-full text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {rerouting ? (
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/20 px-4 py-2 text-sm font-medium text-fg shadow-panel backdrop-blur-sm">
          <AlertTriangle className="h-4 w-4" />
          Off route — finding a new way
        </div>
      ) : null}

      {banner}
    </div>
  );
}
