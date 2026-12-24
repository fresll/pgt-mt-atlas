import { FULL_R, levelPath, RINGS, ringOf, ringPath, type SignData } from '../figures/sign'

/** Общий набор контуров: один раз на страницу (Layout), знаки ссылаются на него через <use>. */
export function SignSprite() {
  return (
    <svg className="sign-sprite" width="0" height="0" aria-hidden="true" focusable="false">
      <defs id="sign-rings">
        {Array.from({ length: RINGS }, (_, i) => <path key={i} id={`sr${i}`} d={ringPath(i + 1)} vectorEffect="non-scaling-stroke" />)}
        {Array.from({ length: RINGS }, (_, i) => <path key={`o${i}`} id={`so${i}`} d={ringPath(i + 91, 10.4, 0.07)} vectorEffect="non-scaling-stroke" />)}
      </defs>
    </svg>
  )
}

function Level({ f, soft }: { f: number; soft?: boolean }) {
  const d = levelPath(f)
  if (d === null) return null
  const cls = soft ? 'sg-level soft' : 'sg-level'
  return d === 'full' ? <circle className={cls} r={FULL_R} /> : <path className={cls} d={d} />
}

/** Знак в собственной системе координат (радиус 10); положение и размер задаёт родительский <g>. */
export function EmbryoSign({ s }: { s: SignData }) {
  const n = ringOf(s.id)
  const nd = s.q === 'not_detected'
  return (
    <g className={`sg${nd ? ' nd' : ''}${s.derived ? ' derived' : ''}`}>
      <circle className="sg-paper" r={9.8} />
      {!nd && s.q === 'interval' && <Level f={(s.high ?? 0) / 100} soft />}
      {!nd && <Level f={((s.q === 'interval' ? s.low : s.value) ?? 0) / 100} />}
      <use className="sg-ring" href={`#sr${n}`} />
      {!nd && !s.derived && <use className="sg-ring second" href={`#so${n}`} />}
      {s.special && <path className="sg-diamond" d="M0-16.5L16.5 0 0 16.5-16.5 0Z" vectorEffect="non-scaling-stroke" />}
    </g>
  )
}

/** Отдельный знак в тексте, таблице, легенде или паспорте. */
export function SignIcon({ s, size = 22, className }: { s: SignData; size?: number; className?: string }) {
  const box = s.special ? 18 : 12
  return (
    <svg className={`sign-icon ${className ?? ''}`} width={size} height={size} viewBox={`${-box} ${-box} ${box * 2} ${box * 2}`} aria-hidden="true" focusable="false">
      <EmbryoSign s={s} />
    </svg>
  )
}
