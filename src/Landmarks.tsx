import { useId } from 'react'

// The same silhouette is used for the lakeshore, the small-screen map
// and the highest range in the illustration beside the biography.
const skyline = [
  [0, 76],
  [46, 68],
  [83, 72],
  [134, 47],
  [170, 55],
  [190, 49],
  [215, 63],
  [243, 59],
  [296, 87],
  [326, 83],
  [356, 95],
  [383, 90],
  [437, 106],
  [488, 91],
  [521, 97],
  [564, 82],
  [602, 88],
  [642, 70],
  [661, 73],
  [678, 64],
  [720, 80],
  [768, 55],
  [789, 60],
  [813, 49],
  [849, 55],
  [876, 43],
  [894, 48],
  [910, 40],
  [931, 37],
  [954, 22],
  [973, 28],
  [987, 21],
  [1026, 45],
  [1054, 52],
  [1073, 49],
  [1115, 72],
  [1154, 65],
  [1200, 79],
]

// Subdivide each slope with deterministic detail so neighbouring ridges line up.
function profile(points: number[][], level: number, seed: number): number[][] {
  if (!level) return points
  const next = points.slice(0, 1)
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1]
    const [u, v] = points[i]
    const rock = Math.sin(i * 13.3 + level * 12.6 + seed) * Math.cos(x * 0.18 + seed)
    next.push([(x + u) * 0.5, (y + v) * 0.5 + rock * Math.min(6, (u - x) * 0.21)], points[i])
  }
  return profile(next, level - 1, seed)
}
function line(points: number[][]) {
  return 'M' + points.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L')
}
const ridge = profile(skyline, 3, 2)
const outline = line(ridge)
// Height of the drawn path at a particular horizontal scroll fraction.
export function crest(t: number) {
  const x = t * 1200
  const index = Math.max(
    1,
    ridge.findIndex((p) => p[0] >= x),
  )
  const [a, b] = ridge[index - 1],
    [c, d] = ridge[index]
  return b + ((d - b) * (x - a)) / (c - a)
}
const close = 'V220H0Z'
const contours = Array.from({ length: 12 }, (_, i) => {
  const t = (i + 1) / 12
  return line(
    ridge.map(([x, y]) => [
      x,
      y * (1 - t) +
        t * (181 + 10 * Math.sin(x * 0.012)) +
        Math.sin(t * Math.PI) * 7 * Math.cos(x * 0.017 + t * 4),
    ]),
  )
})
const back = line(
  profile(
    [
      [0, 53],
      [85, 35],
      [219, 56],
      [280, 52],
      [315, 65],
      [400, 32],
      [459, 58],
      [520, 34],
      [568, 44],
      [667, 15],
      [735, 48],
      [804, 26],
      [898, 52],
      [979, 15],
      [1070, 55],
      [1132, 34],
      [1200, 52],
    ],
    4,
    12,
  ),
)

export function Ridge() {
  const gradient = useId()
  return (
    <div aria-hidden="true" className="shore">
      <svg viewBox="0 0 1200 200" preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient id={gradient} x2="0" y2="1">
            <stop stopColor="var(--paper)" stopOpacity=".22" />
            <stop offset=".68" stopColor="var(--paper)" stopOpacity=".94" />
          </linearGradient>
        </defs>
        <path className="shore-far" d={back + close} fill={`url(#${gradient})`} />
        <path d={outline + close} fill="var(--paper)" />
        <g fill="none" stroke="currentColor">
          {contours.map((d, i) => (
            <path d={d} key={i} opacity={0.19 - i * 0.014} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        <path
          className="shore-rim"
          fill="none"
          d={outline}
          pathLength={1}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <i className="summit-light" />
    </div>
  )
}

export function ScrollCue() {
  return (
    <svg
      className="lake-cue"
      aria-hidden="true"
      viewBox="0 0 64 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
    >
      <ellipse cx="32" cy="23" rx="27" ry="6" />
      <ellipse cx="32" cy="23" rx="17" ry="3.7" />
      <path d="M32 1v18m-5-5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function PocketTrail() {
  return (
    <div className="pocket-trail" aria-hidden="true">
      <svg viewBox="0 0 1200 140" preserveAspectRatio="none">
        <path
          d={outline}
          fill="none"
          stroke="currentColor"
          opacity=".28"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={outline}
          className="pocket-stroke"
          stroke="var(--gold)"
          fill="none"
          strokeWidth="1.6"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  )
}

// Three etched mountain ranges, a travelling sun and its reflection.
const ranges = [
  outline,
  line(
    profile(
      [
        [0, 44],
        [109, 53],
        [165, 43],
        [226, 52],
        [310, 38],
        [464, 76],
        [585, 62],
        [701, 83],
        [780, 81],
        [834, 76],
        [916, 79],
        [1002, 60],
        [1058, 66],
        [1157, 53],
        [1200, 56],
      ],
      3,
      6,
    ),
  ),
  line(
    profile(
      [
        [0, 69],
        [68, 74],
        [134, 59],
        [217, 69],
        [250, 63],
        [348, 79],
        [430, 83],
        [555, 98],
        [687, 101],
        [770, 91],
        [863, 97],
        [967, 79],
        [1043, 81],
        [1177, 63],
        [1200, 66],
      ],
      3,
      1,
    ),
  ),
]
export function Almanac() {
  const fade = useId()
  return (
    <svg aria-hidden="true" className="almanac" viewBox="0 0 480 176" fill="none">
      <defs>
        <linearGradient id={fade}>
          <stop stopColor="var(--paper)" />
          <stop offset=".13" stopColor="var(--paper)" stopOpacity="0" />
          <stop offset=".87" stopColor="var(--paper)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--paper)" />
        </linearGradient>
      </defs>
      <path
        d="M36 117 Q241 -88 444 117"
        stroke="var(--gold)"
        strokeDasharray="1 5"
        strokeLinecap="round"
        opacity=".82"
      />
      <g className="almanac-sun">
        <circle r="24" stroke="var(--gold)" opacity=".28" />
        <circle r="18" fill="var(--gold)" />
        <circle r="17.7" className="lunar" cx="9" cy="-6" fill="var(--paper)" />
      </g>
      {ranges.map((d, i) => (
        <g key={i} className={'range range-' + i}>
          <g transform={`translate(0,${38 + i * 8}) scale(.4,${0.92 - i * 0.15})`}>
            <path d={d + 'V123H0Z'} fill="var(--paper)" />
            <path d={d + 'V123H0Z'} fill="currentColor" opacity={0.035 + i * 0.045} />
            <path
              d={d}
              stroke="currentColor"
              strokeWidth=".9"
              opacity={0.42 + i * 0.14}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        </g>
      ))}
      <path d="M0 122h480v54H0Z" fill="var(--paper)" />
      <path d="M0 122H480" stroke="currentColor" opacity=".42" />
      {Array.from({ length: 18 }, (_, i) => {
        const x = 14 + ((i * 117) % 409)
        return (
          <path
            key={i}
            d={`M${x} ${126 + (i % 6) * 4}h${22 + ((i * 39) % 82)}`}
            stroke="currentColor"
            opacity=".19"
            strokeWidth=".8"
          />
        )
      })}
      <g className="almanac-glint" stroke="var(--gold)" strokeLinecap="round" strokeWidth="1.5">
        <path d="M-22 127h40m-31 5h34m-29 6h19m-25 6h13m5 5h8m-17 4h4" />
      </g>
      <path d="M0 0h480v176H0Z" fill={`url(#${fade})`} />
    </svg>
  )
}

export function InkMark() {
  return (
    <svg
      aria-hidden="true"
      className="ink-mark"
      viewBox="0 0 320 140"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        pathLength="1"
        strokeWidth="2.9"
        d="M113 34C158 -10 52 27 42 54C34 77 147 52 122 77C102 98 9 119 15 100C20 82 183 59 213 26C239 -2 139 29 135 59C132 80 238 47 201 79C173 103 94 124 111 104C132 79 269 55 307 60"
      />
      <path pathLength="1" strokeWidth="1.4" d="M70 123Q162 90 266 86" />
    </svg>
  )
}
