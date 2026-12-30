import * as T from 'three'
import { bake, beam, box, cylinder, group, hoop, orb, rope } from './kit'
import { clamp } from './world'
import type { Game } from './simulation'

const jacket = '#e2871b',
  gold = '#f5ad30',
  rust = '#a1421b',
  knit = '#aa4023',
  canvas = '#264344',
  trim = '#142630',
  pants = '#32434d',
  shoe = '#6a422b',
  skin = '#bb7750',
  leather = '#a36435',
  steel = '#bcc9c9'
export function explorer(root: T.Scene) {
  const body = group(root)
  const hips = group(body, 0, 0.94, 0)
  const chest = group(hips)
  const head = group(chest, 0, 0.618, -0.023)
  const bag = group(chest, 0, 0.26, 0.166)
  box(hips, pants, 0.338, 0.192, 0.225, 0, 0.008, 0, 0.082)
  box(chest, jacket, 0.394, 0.32, 0.261, 0, 0.161, 0, 0.092)
  box(chest, gold, 0.446, 0.263, 0.26, 0, 0.364, -0.008, 0.1)
  box(chest, trim, 0.39, 0.042, 0.266, 0, 0.035, 0, 0.018)
  box(chest, rust, 0.015, 0.424, 0.012, 0, 0.255, -0.14)
  orb(chest, jacket, 0.226, 0.115, 0.209, 0, 0.473, 0.045)
  orb(chest, rust, 0.184, 0.076, 0.18, 0, 0.526, 0.026)
  cylinder(chest, skin, 0.07, 0.076, 0.122, 0, 0.543, -0.016)
  orb(head, skin, 0.099, 0.137, 0.116, 0, 0.047, -0.022)
  orb(head, '#382620', 0.116, 0.125, 0.113, 0, 0.068, 0.019)
  box(head, skin, 0.132, 0.112, 0.127, 0, -0.003, -0.058, 0.054)
  orb(head, skin, 0.021, 0.029, 0.023, 0, 0.034, -0.132)
  box(head, '#784331', 0.046, 0.005, 0.007, 0, -0.008, -0.125)
  for (const s of [-1, 1]) {
    orb(head, skin, 0.017, 0.033, 0.022, s * 0.1, 0.038, -0.007)
    orb(head, '#272321', 0.01, 0.009, 0.01, s * 0.042, 0.056, -0.12)
    beam(head, '#462d21', 0.006, [s * 0.027, 0.078, -0.128], [s * 0.072, 0.079, -0.111])
  }
  orb(head, knit, 0.119, 0.127, 0.133, 0, 0.123, 0)
  cylinder(head, '#c64d24', 0.122, 0.125, 0.052, 0, 0.124, 0, 24).scale.z = 1.12
  for (let k = 0; k < 32; k++) {
    const t = (k * Math.PI) / 16
    beam(
      head,
      knit,
      0.0024,
      [0.124 * Math.sin(t), 0.103, 0.14 * Math.cos(t)],
      [0.122 * Math.sin(t), 0.146, 0.137 * Math.cos(t)],
    )
  }
  box(head, '#eac99d', 0.045, 0.038, 0.015, 0.016, 0.128, 0.134, 0.004)
  bake(head)
  // Travelling pack, webbing, rolled mat, buckles and bottle.
  box(bag, canvas, 0.339, 0.453, 0.195, 0, 0.004, 0.031, 0.055)
  box(bag, '#385953', 0.328, 0.142, 0.212, 0, 0.196, 0.044, 0.036)
  box(bag, '#46665d', 0.292, 0.206, 0.078, 0, -0.053, 0.136, 0.034)
  box(bag, trim, 0.276, 0.012, 0.009, 0, 0.002, 0.176)
  box(bag, leather, 0.087, 0.058, 0.012, 0, 0.157, 0.155, 0.005)
  for (const s of [-1, 1]) {
    rope(
      chest,
      trim,
      [
        [s * 0.159, 0.13, 0.16],
        [s * 0.175, 0.28, -0.14],
        [s * 0.153, 0.471, -0.11],
        [s * 0.124, 0.5, 0.146],
      ],
      0.026,
    )
    box(bag, trim, 0.027, 0.434, 0.015, s * 0.112, 0.016, 0.178)
    box(bag, steel, 0.039, 0.038, 0.014, s * 0.112, 0.07, 0.19, 0.005)
    box(bag, trim, 0.023, 0.02, 0.005, s * 0.112, 0.07, 0.198)
    box(bag, canvas, 0.077, 0.14, 0.139, s * 0.187, -0.085, 0.036, 0.022)
    cylinder(bag, s > 0 ? '#9eaeb3' : rust, 0.043, 0.043, 0.155, s * 0.193, 0.035, 0.032)
    cylinder(bag, trim, 0.029, 0.029, 0.033, s * 0.193, 0.121, 0.032)
  }
  beam(bag, leather, 0.071, [-0.204, -0.221, 0.094], [0.204, -0.221, 0.094])
  for (const x of [-0.123, 0.123])
    beam(bag, '#2e3431', 0.075, [x - 0.015, -0.221, 0.094], [x + 0.015, -0.221, 0.094])
  for (const s of [-1, 1]) beam(bag, '#efe1ad', 0.005, [0, 0.177, 0.164], [s * 0.024, 0.143, 0.164])
  bake(bag)
  const legs: { leg: T.Group; shin: T.Group; foot: T.Group; s: number }[] = [],
    arms: { arm: T.Group; fore: T.Group; s: number }[] = []
  for (const s of [-1, 1]) {
    const leg = group(hips, 0.102 * s, 0.004, 0)
    const shin = group(leg, 0, -0.433, 0)
    const foot = group(shin, 0, -0.409, 0)
    cylinder(leg, pants, 0.096, 0.073, 0.405, 0, -0.212, 0)
    orb(leg, pants, 0.096, 0.094, 0.103, 0, -0.05, 0)
    box(leg, '#42515a', 0.053, 0.136, 0.124, s * 0.073, -0.21, 0.008, 0.022)
    orb(shin, pants, 0.076, 0.079, 0.086, 0, 0, 0)
    cylinder(shin, pants, 0.079, 0.053, 0.364, 0, -0.186, 0.008)
    cylinder(shin, trim, 0.069, 0.068, 0.05, 0, -0.335, 0.007)
    box(foot, shoe, 0.133, 0.134, 0.161, 0, -0.003, 0, 0.031)
    box(foot, shoe, 0.142, 0.089, 0.247, 0, -0.039, -0.046, 0.03)
    box(foot, '#191f23', 0.144, 0.034, 0.26, 0, -0.082, -0.046, 0.012)
    box(foot, leather, 0.116, 0.052, 0.014, 0, -0.018, 0.081)
    for (let n = 0; n < 3; n++)
      box(foot, '#c7955c', 0.1, 0.009, 0.015, 0, 0.031 - n * 0.019, -0.081 - n * 0.017)
    bake(foot)
    bake(shin)
    bake(leg)
    const arm = group(chest, 0.221 * s, 0.403, -0.006)
    const fore = group(arm, 0, -0.306, 0)
    orb(arm, gold, 0.088, 0.09, 0.099, 0, -0.014, 0)
    cylinder(arm, gold, 0.087, 0.071, 0.277, 0, -0.155, 0)
    box(arm, rust, 0.015, 0.067, 0.074, s * 0.083, -0.123, 0, 0.006)
    orb(fore, jacket, 0.073, 0.081, 0.081, 0, -0.004, 0)
    cylinder(fore, jacket, 0.073, 0.054, 0.228, 0, -0.122, 0)
    cylinder(fore, trim, 0.054, 0.046, 0.047, 0, -0.243, 0)
    orb(fore, '#4b382a', 0.05, 0.079, 0.051, 0, -0.313, 0)
    orb(fore, '#674b32', 0.029, 0.045, 0.026, -s * 0.04, -0.292, -0.019)
    if (s < 0) hoop(fore, steel, 0.055, 0.008, 0, -0.226, 0).rotation.x = Math.PI / 2
    bake(fore)
    bake(arm)
    legs.push({ leg, shin, foot, s })
    arms.push({ arm, fore, s })
  }
  // Each child is already batched, so the final pass only combines the jacket.
  bake(chest)
  bake(hips)
  function pose(game: Game, seat: number, t: number, look: number) {
    const speed = game.player.speed,
      blend = clamp(speed / 1.8) * (1 - seat),
      fast = clamp((speed - 3) / 3)
    const phase = game.stride,
      step = Math.sin(phase),
      jump = clamp(game.jump * 4)
    const air = jump * (1 - seat),
      standing = 1 - seat
    hips.position.y =
      0.94 + standing * (0.009 * Math.sin(t * 2.4) - 0.046 * step * step * blend - 0.038 * air)
    chest.rotation.x =
      -0.035 - 0.08 * blend - 0.137 * fast * blend - 0.052 * seat + 0.012 * Math.sin(t * 2.4)
    chest.rotation.y = step * blend * 0.118
    chest.rotation.z = game.lean - 0.027 * step * blend
    head.rotation.set(
      -chest.rotation.x * 0.55,
      -clamp(look, -0.47, 0.47) * standing - 0.08 * step * blend,
      -game.lean * 0.5,
    )
    bag.position.y = 0.26 + 0.012 * blend * Math.cos(phase * 2)
    bag.scale.setScalar(1 - seat * 0.34)
    for (const { leg, shin, foot, s } of legs) {
      const swing = step * s * blend
      const lift = Math.max(0, s * Math.cos(phase)) * blend
      leg.rotation.x =
        0.09 + swing * (0.57 + fast * 0.28) + lift * 0.33 + seat * 1.32 + air * (s > 0 ? 0.92 : 0.28)
      leg.rotation.z = s * (0.032 + 0.085 * seat)
      shin.rotation.x = -0.153 - lift * (0.91 + fast * 0.44) - seat * 1.12 - 0.64 * air
      foot.rotation.x = -(leg.rotation.x + shin.rotation.x) * 0.63
    }
    for (const { arm, fore, s } of arms) {
      arm.rotation.x = -0.13 - s * step * blend * (0.6 + fast * 0.34) + seat * 1.07 - 0.36 * air
      arm.rotation.z = s * (0.105 + 0.033 * blend + 0.36 * air)
      fore.rotation.x = 0.22 + 0.23 * blend + 0.49 * fast * blend + seat * 0.78
    }
  }
  return { body, pose }
}
