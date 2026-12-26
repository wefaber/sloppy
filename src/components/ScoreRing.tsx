import { verdictClass } from '@/lib/pack'

/** The slop score as a ring: the number is the message, the ring only shows how full it is. */
export function ScoreRing({
  score,
  verdict,
  scale = '0 es hecho por humanos, 100 es todo slop',
}: {
  score: number
  verdict: string
  /** What the two ends of the score mean for this kind of report. */
  scale?: string
}) {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const filled = (Math.max(0, Math.min(100, score)) / 100) * circumference
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div
        className="relative shrink-0"
        role="img"
        aria-label={`Score de slop: ${score} de 100`}
      >
        <svg
          width="128"
          height="128"
          viewBox="0 0 128 128"
          className="block"
          aria-hidden="true"
        >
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
        <span
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center"
        >
          <span className="font-mono text-display font-semibold tabular-nums">
            {score}
          </span>
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-meta text-muted">Slop</p>
        <p
          className={`font-display text-h2 font-semibold ${verdictClass(score)}`}
        >
          {verdict}
        </p>
        <p className="max-w-[28ch] text-body text-muted">de 100 · {scale}</p>
      </div>
    </div>
  )
}
