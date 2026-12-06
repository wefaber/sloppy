import { verdictClass } from '@/lib/pack'

/** The slop score as a ring: the number is the message, the ring only shows how full it is. */
export function ScoreRing({
  score,
  verdict,
}: {
  score: number
  verdict: string
}) {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const filled = (Math.max(0, Math.min(100, score)) / 100) * circumference
  return (
    <div className="flex items-center gap-5">
      <div className="relative shrink-0" aria-hidden="true">
        <svg width="128" height="128" viewBox="0 0 128 128" className="block">
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.16}
            strokeWidth={10}
            className="text-text"
          />
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={`${filled.toFixed(1)} ${(circumference - filled).toFixed(1)}`}
            transform="rotate(-90 64 64)"
            className={verdictClass(score)}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center">
          <span className="text-display font-semibold tabular-nums">
            {score}
          </span>
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-caption tracking-[0.08em] uppercase text-muted">
          Slop
        </p>
        <p className={`text-h2 font-semibold ${verdictClass(score)}`}>
          {verdict}
        </p>
        <p className="text-body text-muted">
          de 100 · 0 es hecho por humanos, 100 es todo slop
        </p>
      </div>
    </div>
  )
}
