import * as T from 'three'
import { bake, beam, box, cylinder, group, hoop, mesh, orb, rope, xyz } from './kit'
import { riverY, clamp, damp, angle, smooth } from './world'
import type { Game } from './simulation'

const steel = '#b6c7c4',
  black = '#16242a',
  tyre = '#202227',
  seat = '#63402b',
  teak = '#ad6337',
  sand = '#e8d4aa',
  teal = '#106465'
function helm(parent: T.Group, x: number, y: number, z: number) {
  const wheel = group(parent, x, y, z)
  hoop(wheel, black, 0.184, 0.019, 0, 0, 0)
  for (let i = 0; i < 3; i++)
    beam(wheel, steel, 0.015, [0, 0, 0], [0.178 * Math.sin(i * 2.094), -0.178 * Math.cos(i * 2.094), 0])
  orb(wheel, black, 0.044, 0.044, 0.031, 0, 0, 0)
  bake(wheel)
  return wheel
}
export function launch(scene: T.Scene) {
  const boat = group(scene),
    shell = group(boat)
  // Keel, chines and gunwales lofted through eight hull stations.
  const stations = [
    [-2.27, 0.015, 0.86],
    [-1.9, 0.49, 0.77],
    [-1.48, 0.76, 0.67],
    [-0.86, 0.9, 0.595],
    [0, 0.94, 0.57],
    [0.8, 0.92, 0.55],
    [1.42, 0.86, 0.54],
    [1.92, 0.796, 0.55],
  ]
  const edge = (k: number, s: number, b: number) => {
    const [z, w, h] = stations[k]
    return [s * w * (0.78 + 0.22 * b), -0.26 + (h + 0.26) * b, z]
  }
  const surface = (t: number, b: number, color: string) => {
    const v: number[] = []
    const quad = (a: number[], b: number[], c: number[], d: number[]) =>
      v.push(...a, ...b, ...c, ...a, ...c, ...d)
    for (const s of [-1, 1])
      for (let i = 0; i < stations.length - 1; i++)
        quad(edge(i, s, b), edge(i, s, t), edge(i + 1, s, t), edge(i + 1, s, b))
    for (const end of [0, stations.length - 1])
      quad(edge(end, -1, b), edge(end, 1, b), edge(end, 1, t), edge(end, -1, t))
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    g.computeVertexNormals()
    mesh(shell, g, color)
  }
  surface(0.8, 0, teal)
  surface(0.866, 0.8, sand)
  surface(0.974, 0.866, '#12363e')
  surface(1, 0.974, teak)
  for (const s of [-1, 1]) {
    const line = stations.map((_, i) => edge(i, s, 1))
    rope(shell, teak, line, 0.055)
    rope(
      shell,
      sand,
      line.map(([x, y, z]) => [x, y + 0.04, z]),
      0.013,
    )
    for (const z of [-0.74, 1.34]) {
      const x = z < 0 ? 0.89 : 0.84
      cylinder(shell, steel, 0.035, 0.034, 0.084, x * s, 0.628, z)
      beam(shell, steel, 0.02, [x * s, 0.673, z - 0.075], [x * s, 0.673, z + 0.075])
    }
    for (const z of [-0.45, 0.98]) {
      const x = 0.933 * s
      rope(
        shell,
        '#ebe0b8',
        [
          [x, 0.57, z - 0.08],
          [x * 1.09, 0.51, z],
          [x * 1.09, 0.42, z],
        ],
        0.013,
      )
      box(shell, '#e9e6d3', 0.133, 0.366, 0.146, x * 1.09, 0.32, z, 0.062)
    }
  }
  for (let i = -6; i <= 6; i++) {
    const z = -1.25 + i * 0.022 * i
    box(shell, '#955532', 0.116, 0.083, 1.79 - z, i * 0.12, 0.142, (1.79 + z) / 2)
  }
  box(shell, teak, 1.51, 0.088, 0.32, 0, 0.51, 1.645, 0.022)
  box(shell, teak, 1.43, 0.084, 0.23, 0, 0.465, -1.123, 0.018)
  box(shell, teal, 0.57, 0.48, 0.27, 0, 0.42, -0.447, 0.047)
  box(shell, teak, 0.64, 0.1, 0.312, 0, 0.722, -0.412, 0.027)
  for (const z of [0.247, 1.24]) {
    box(shell, teak, 1.674, 0.102, 0.408, 0, 0.405, z, 0.032)
    box(shell, seat, 1.351, 0.082, 0.4, 0, 0.493, z, 0.036)
    for (const x of [-0.55, 0.55]) box(shell, black, 0.031, 0.28, 0.2, x, 0.291, z)
  }
  for (let i = 0; i < 5; i++)
    hoop(shell, sand, 0.221 - i * 0.027, 0.012, 0.39, 0.62, 1.62).rotation.x = Math.PI / 2
  const motor = group(boat, 0, 0.0, 1.985)
  box(motor, black, 0.29, 0.793, 0.204, 0, 0.053, 0.03, 0.045)
  box(motor, '#23343e', 0.462, 0.49, 0.495, 0, 0.595, 0.108, 0.089)
  box(motor, '#ce471e', 0.47, 0.054, 0.501, 0, 0.6, 0.109, 0.017)
  beam(motor, steel, 0.04, [0, -0.376, 0.03], [0, -0.376, 0.29])
  bake(motor)
  beam(shell, steel, 0.031, [0, 0.64, -0.43], [0, 0.89, -0.168])
  const wheel = helm(boat, 0, 0.89, -0.168)
  bake(shell)
  function update(game: Game, t: number) {
    const b = game.boat
    const h = (d: number, s: number) =>
      riverY(
        b.x + Math.cos(b.yaw) * s - Math.sin(b.yaw) * d,
        b.z + Math.sin(b.yaw) * s + Math.cos(b.yaw) * d,
        t,
      )
    const turn =
      game.mode === 'IN_BOAT' ? angle(game.dockYaw - b.yaw) * smooth(0.19, 0.64, game.transition) : 0
    const clearance = Math.abs(b.x) < 0.5 && Math.abs(b.z) > 32 ? 1.4 * Math.abs(Math.sin(turn)) : 0
    boat.position.set(b.x + clearance, h(0, 0), b.z)
    boat.rotation.set(
      0.025 + (h(-1, 0) - h(1, 0)) * 0.43 + Math.abs(b.speed) * 0.006,
      -b.yaw - turn,
      (h(0, 0.8) - h(0, -0.8)) * 0.52 + game.rudder * b.speed * 0.017,
      'YXZ',
    )
    motor.rotation.y = game.rudder * 0.6
    wheel.rotation.set(-0.69, 0, -game.rudder * 1.3)
  }
  return { boat, update }
}

export function offRoad(scene: T.Scene) {
  const base = group(scene),
    frame = group(base),
    model = group(frame)
  const enamel = '#c87024',
    edge = '#283337',
    light = '#f2e6bd'
  box(model, edge, 1.58, 0.31, 3.58, 0, 0.637, 0, 0.08)
  box(model, enamel, 1.75, 0.423, 3.49, 0, 0.86, 0, 0.08)
  box(model, enamel, 1.73, 0.39, 1.19, 0, 1.16, -1.205, 0.087)
  box(model, enamel, 1.75, 0.37, 0.48, 0, 1.17, 1.463, 0.05)
  box(model, black, 1.39, 0.38, 0.068, 0, 1.087, -1.814, 0.021)
  for (let i = -4; i <= 4; i++) box(model, '#676a62', 0.042, 0.28, 0.024, i * 0.121, 1.084, -1.852)
  const rear = new T.MeshStandardMaterial({ color: 0xba1a09, emissive: 0xff2010 })
  const front = new T.MeshStandardMaterial({ color: 0xe3dcbe, emissive: 0xffedbb })
  const lamps: T.SpotLight[] = []
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      box(model, black, 1.954, 0.149, 0.201, 0, 0.666, q * 1.838, 0.034)
      box(model, edge, 0.43, 0.133, 1.12, s * 0.91, 1.011, q * 1.214, 0.042)
      box(model, '#5a5f5e', 0.38, 0.086, 1.03, s * 0.906, 1.085, q * 1.214, 0.024)
      box(model, edge, 0.34, 0.3, 0.04, s * 0.891, 0.73, q * 1.215 + 0.512)
    }
    box(model, black, 0.206, 0.09, 1.217, s * 0.919, 0.546, 0, 0.018)
    box(model, enamel, 0.12, 0.24, 1.46, s * 0.828, 1.126, 0.188, 0.044)
    box(model, black, 0.12, 0.055, 1.46, s * 0.828, 1.25, 0.188, 0.024)
    for (const z of [0.19, 0.951]) {
      box(model, seat, 0.6, 0.17, 0.49, s * 0.409, 1.043, z, 0.062)
      box(model, seat, 0.581, 0.611, 0.165, s * 0.409, 1.344, z + 0.194, 0.077).rotation.x = 0.12
      box(model, '#46352a', 0.302, 0.213, 0.12, s * 0.409, 1.69, z + 0.247, 0.051)
    }
    for (const z of [-0.587, 0.611, 1.39])
      beam(
        model,
        black,
        0.047,
        [s * 0.812, 1.157, z],
        [s * 0.768, 2.081, z === -0.587 ? -0.327 : z - 0.035],
      )
    beam(model, black, 0.047, [s * 0.768, 2.081, -0.327], [s * 0.768, 2.081, 1.39])
    box(model, edge, 0.197, 0.133, 0.065, s * 0.982, 1.55, -0.51, 0.03)
    beam(model, black, 0.022, [s * 0.815, 1.39, -0.58], [s * 0.971, 1.55, -0.51])
    beam(model, edge, 0.157, [s * 0.635, 1.147, -1.77], [s * 0.635, 1.147, -1.866])
    beam(frame, front, 0.117, [s * 0.635, 1.147, -1.866], [s * 0.635, 1.147, -1.89])
    box(frame, rear, 0.256, 0.189, 0.068, s * 0.691, 1.16, 1.743, 0.015)
    box(model, light, 0.242, 0.051, 0.072, s * 0.691, 1.039, 1.741)
    const spot = new T.SpotLight('#ffe4ac', 0, 28, 0.53, 0.62, 1.35)
    spot.position.set(s * 0.62, 1.15, -1.93)
    spot.target.position.set(s * 1.6, -0.6, -12)
    frame.add(spot, spot.target)
    lamps.push(spot)
  }
  for (const z of [-0.32, 0.57, 1.36]) beam(model, black, 0.047, [-0.77, 2.081, z], [0.77, 2.081, z])
  box(model, edge, 1.51, 0.17, 0.198, 0, 1.23, -0.533)
  beam(model, black, 0.028, [-0.4, 1.18, -0.499], [-0.4, 1.389, -0.243])
  const wheel = helm(frame, -0.409, 1.45, -0.247)
  box(model, light, 0.435, 0.13, 0.023, 0, 0.83, 1.773)
  // Spare tyre and back rack.
  hoop(model, tyre, 0.304, 0.118, 0, 1.286, 1.844)
  beam(model, edge, 0.21, [0, 1.286, 1.771], [0, 1.286, 1.984])
  beam(model, steel, 0.074, [0, 1.286, 1.988], [0, 1.286, 2.018])
  for (let n = 0; n < 34; n++) {
    const t = (n / 34) * Math.PI * 2
    box(
      model,
      tyre,
      0.072,
      0.063,
      0.227,
      Math.sin(t) * 0.405,
      1.286 + Math.cos(t) * 0.405,
      1.843,
    ).rotation.z = -t
  }
  bake(model)
  const wheels: { fork: T.Group; axle: T.Group; spring: T.Group }[] = []
  for (const z of [-1.22, 1.22])
    for (const s of [-1, 1]) {
      const fork = group(base, 0.897 * s, 0, z),
        axle = group(fork)
      hoop(axle, tyre, 0.342, 0.118, 0, 0, 0).rotation.y = Math.PI / 2
      beam(axle, tyre, 0.424, [-0.129, 0, 0], [0.129, 0, 0], 0.424, 32)
      beam(axle, '#565755', 0.256, [0.125 * s, 0, 0], [0.166 * s, 0, 0], 0.256, 24)
      beam(axle, black, 0.211, [0.154 * s, 0, 0], [0.17 * s, 0, 0])
      beam(axle, steel, 0.065, [0.16 * s, 0, 0], [0.191 * s, 0, 0])
      for (let n = 0; n < 28; n++) {
        const t = (n / 28) * Math.PI * 2
        box(
          axle,
          '#252a2d',
          0.317,
          0.052,
          0.071,
          0,
          0.44 * Math.cos(t),
          0.44 * Math.sin(t),
        ).rotation.set(t, n % 2 ? 0.12 : -0.12, 0)
        if (n % 4 === 0)
          beam(
            axle,
            '#b4b2a2',
            0.023,
            [0.175 * s, 0, 0],
            [0.174 * s, Math.cos(t) * 0.222, Math.sin(t) * 0.222],
          )
      }
      bake(axle)
      const spring = group(base, 0.71 * s, 0, z)
      cylinder(spring, black, 0.048, 0.048, 1, 0, 0.5, 0)
      for (let n = 0; n < 6; n++)
        hoop(spring, '#ca6337', 0.071, 0.017, 0, n * 0.135 + 0.13, 0).rotation.x = Math.PI / 2
      bake(spring)
      wheels.push({ fork, axle, spring })
    }
  let glow = 0
  function update(game: Game, night: number, dt: number) {
    const r = game.rover
    base.position.set(r.x, 0, r.z)
    base.rotation.y = -r.yaw
    frame.position.y = game.lift
    frame.rotation.set(game.pitch, 0, game.roll)
    wheel.rotation.set(-0.52, 0, -game.steer * 2.12)
    rear.emissiveIntensity = game.braking ? 3.7 : 0.14 + night * 0.35
    glow = damp(glow, (game.lamps ?? night > 0.46) ? 1 : 0, 11, dt)
    front.emissiveIntensity = glow * 3
    lamps.forEach((l) => (l.intensity = glow * 72))
    wheels.forEach(({ fork, axle, spring }, i) => {
      const y = game.wheels[i] + 0.455
      fork.position.y = spring.position.y = y
      const side = i % 2 === 0 ? 1 : -1
      const normal = Math.atan2((game.wheels[i ^ 1] - game.wheels[i]) * side, 1.78)
      fork.rotation.set(0, i < 2 ? -game.steer * 0.56 : 0, normal, 'ZXY')
      spring.scale.y = clamp(game.lift + 0.96 - y, 0.24, 0.84)
      axle.rotation.x = -game.spin
    })
  }
  return { base, frame, update }
}
