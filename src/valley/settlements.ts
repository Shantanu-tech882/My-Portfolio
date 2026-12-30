import * as T from 'three'
import { bake, beam, bitmap, box, cylinder, group, hoop, mesh, rope } from './kit'
import { coast, deck, dockX, homes, random, road, stops, Terrain } from './world'

const timber = '#784930',
  pole = '#563525',
  iron = '#243239',
  hemp = '#dbc299',
  red = '#df5421'
export function structures(scene: T.Scene, w: Terrain) {
  const rng = random(902)
  const glass = new T.MeshStandardMaterial({
    color: '#f8c466',
    emissive: '#ffb648',
    emissiveIntensity: 1.1,
  })
  const lights: T.PointLight[] = []
  const flags: T.Mesh[] = []
  const tex = bitmap(512, 512, (c) => {
    c.fillStyle = '#ce9362'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 1800; i++) {
      const x = rng() * 600 - 57,
        y = rng() * 512
      c.fillStyle = rng() < 0.5 ? 'rgba(60,16,2,.12)' : 'rgba(255,247,185,.19)'
      c.fillRect(x, y, rng() * 123, rng() * 2.2 + 0.4)
    }
    for (let i = 0; i < 12; i++) {
      const x = rng() * 512,
        y = rng() * 512
      c.strokeStyle = 'rgba(94,49,14,.25)'
      for (let j = 1; j < 6; j++) {
        c.beginPath()
        c.ellipse(x, y, j * 3.24, j * 0.66, 0, 0, Math.PI * 2)
        c.stroke()
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  const wood = new T.MeshStandardMaterial({ map: tex, color: '#dbc5a6', roughness: 0.9 })
  function flag(parent: T.Group, x: number, y: number, z: number) {
    cylinder(parent, iron, 0.029, 0.036, 3.55, x, y + 1.735, z)
    const g = new T.PlaneGeometry(1.06, 0.61, 9, 3).translate(0.54, 0, 0)
    const p = mesh(
      parent,
      g,
      new T.MeshStandardMaterial({ color: '#ef701f', side: T.DoubleSide }),
      x,
      y + 3.141,
      z,
    )
    p.userData.flexible = true
    flags.push(p)
  }
  function sign(
    parent: T.Group,
    title: string,
    sub: string,
    x: number,
    y: number,
    z: number,
    rotation: number,
  ) {
    const g = group(parent, x, y, z)
    g.rotation.y = rotation
    const map = bitmap(768, 256, (c) => {
      c.fillStyle = '#143934'
      c.fillRect(0, 0, 768, 256)
      c.strokeStyle = '#d9b671'
      c.lineWidth = 3
      c.strokeRect(14, 14, 740, 228)
      c.textAlign = 'center'
      c.fillStyle = '#f5edda'
      c.font = 'bold 71px Georgia'
      c.fillText(title, 383, 119)
      c.fillStyle = '#ffcf86'
      c.font = 'bold 36px Arial'
      c.fillText(sub.toUpperCase(), 384, 189)
    })
    for (const s of [-1, 1]) box(g, pole, 0.097, 1.96, 0.12, s * 0.52, 0.77, -0.09)
    box(g, timber, 1.93, 0.685, 0.111, 0, 1.55, 0)
    mesh(g, new T.PlaneGeometry(1.87, 0.628), new T.MeshBasicMaterial({ map }), 0, 1.55, 0.058)
  }
  for (const s of [-1, 1]) {
    const port = group(scene, 0, 0, 0)
    box(port, pole, 2.7, 0.24, 14.31, dockX, deck - 0.21, s * 41.35)
    // Stagger UVs so neighbouring boards have distinct timber grain.
    for (let i = 0; i < 47; i++) {
      const z = s * (34.35 + i * 0.304),
        x = dockX + (rng() - 0.5) * 0.046
      const board = box(port, wood, 2.78, 0.107, 0.294, x, deck - 0.053 + rng() * 0.008, z)
      const uv = board.geometry.attributes.uv
      for (let j = 0; j < uv.count; j++)
        uv.setXY(j, uv.getX(j) * 1.09 + i * 0.35, uv.getY(j) * 0.115 + i * 0.251)
      for (const side of [-1, 1])
        cylinder(port, '#473e30', 0.015, 0.018, 0.013, x + 1.153 * side, deck + 0.008, z, 7)
    }
    for (const side of [-1, 1]) {
      const x = dockX + side * 1.3
      for (const end of [34.5, 37.8, 41.2, 44.6, 48]) {
        const z = end * s
        cylinder(port, pole, 0.125, 0.177, 4.91, x, -0.92, z, 11)
        cylinder(port, timber, 0.115, 0.117, 0.051, x, 1.54, z)
        cylinder(port, iron, 0.134, 0.134, 0.064, x, 1.45, z)
        for (let j = 0; j < 3; j++)
          hoop(port, hemp, 0.136, 0.016, x, 1.35 - 0.033 * j, z).rotation.x = Math.PI / 2
        if (end < 47 && !(side === 1 && end < 40)) {
          const zEnd = (end === 34.5 ? 37.8 : end + 3.4) * s
          rope(
            port,
            hemp,
            [
              [x, 1.311, z],
              [x, 1.074, (z + zEnd) / 2],
              [x, 1.311, zEnd],
            ],
            0.021,
          )
        }
        if ((end === 34.5 && side < 0) || end === 44.6) {
          cylinder(port, iron, 0.181, 0.151, 0.081, x, 1.62, z, 8)
          cylinder(port, glass, 0.129, 0.129, 0.251, x, 1.78, z, 8)
          cylinder(port, iron, 0.034, 0.196, 0.14, x, 1.97, z, 8)
          for (const dx of [-0.095, 0.095])
            for (const dz of [-0.095, 0.095])
              cylinder(port, iron, 0.012, 0.012, 0.32, x + dx, 1.798, z + dz, 6)
          if (end === 34.5) {
            const l = new T.PointLight('#ffac54', 0, 5.14)
            l.position.set(x, 1.89, z)
            scene.add(l)
            lights.push(l)
          }
        }
      }
    }
    flag(port, dockX - 1.39, deck, s * (s > 0 ? 47.43 : 40.76))
    const ring = group(port, dockX - 1.18, 1.35, 39.21 * s)
    ring.rotation.y = 1.15
    hoop(ring, red, 0.29, 0.074, 0, 0, 0)
    for (let n = 0; n < 4; n++) {
      const t = n * 1.571 + 0.48
      const patch = mesh(ring, new T.TorusGeometry(0.29, 0.077, 7, 6, 0.322), hemp)
      patch.rotation.z = t
    }
    for (const dx of [-1.22, 1.22]) {
      const x = dockX + dx
      for (const k of [0, 1]) box(port, timber, 0.21, 0.26, 15, x, deck - 0.49 - k * 0.21, s * 41.31)
    }
    bake(port)
  }
  sign(sceneGroup(), 'North Landing', 'Ridge trail   ↑', -7, w.floor(-7, -49), -49, 0.205)
  sign(sceneGroup(), 'South Landing', 'River crossing', 1.5, w.floor(1.5, 49), 49, Math.PI)
  function sceneGroup() {
    const root = group(scene)
    return root
  }
  // Timber bridge over a separate stream.
  const bridge = group(scene)
  for (let i = 0; i < 43; i++) {
    const x = 34.7 + i * 0.349
    box(bridge, wood, 6.98, 0.141, 0.339, x, 8.061, -84).rotation.y = Math.PI / 2
  }
  for (const s of [-1, 1]) {
    const z = -84 + 3.33 * s
    for (let x = 35; x <= 49; x += 2) {
      box(bridge, pole, 0.226, 7.47, 0.23, x, 5.43, z)
      if (x < 49) beam(bridge, timber, 0.076, [x, 8.21, z], [x + 2, 9, z])
    }
    for (const y of [7.86, 8.46, 9.017])
      box(bridge, timber, 14.27, y < 8 ? 0.35 : 0.145, 0.22, 42, y, z)
  }
  bake(bridge)
  for (const [idx, a] of stops.entries()) {
    const p = road[a.i],
      x = p.x + (idx === 0 ? 10 : idx === 2 ? 4.8 : 0),
      z = p.z + (idx === 0 ? 5 : idx === 1 ? -5 : 4.3)
    const y = w.floor(x, z)
    const signBase = group(scene)
    sign(
      signBase,
      a.name,
      idx === 2 ? 'Valley overlook' : 'Ridge trail',
      x,
      y,
      z,
      idx === 0 ? -1.27 : idx === 1 ? -0.51 : 2.97,
    )
    flag(signBase, x + 1.12, y, z)
    bake(signBase)
    w.add(x, z, 1, 1.86)
  }
  const markers = group(scene)
  for (let i = 45; i < road.length - 7; i += 15) {
    const r = road[i],
      next = road[i + 1]
    if (r.x > 33 && r.x < 52) continue
    const yaw = Math.atan2(next.x - r.x, r.z - next.z)
    for (const side of [-1, 1]) {
      const x = r.x + Math.cos(yaw) * 3.47 * side,
        z = r.z + Math.sin(yaw) * 3.47 * side,
        y = w.floor(x, z)
      cylinder(markers, pole, 0.079, 0.103, 0.98, x, y + 0.331, z, 8)
      cylinder(markers, '#f2d897', 0.083, 0.088, 0.19, x, y + 0.68, z, 8)
    }
  }
  bake(markers)
  // Chalets use real silhouettes, deep roof overhangs, shutters and chimneys.
  const cottages = group(scene)
  const panes = group(scene)
  for (const [i, h] of homes.entries()) {
    const home = group(cottages, h.x, w.floor(h.x, h.z), h.z)
    home.rotation.y = h.yaw
    const pane = group(panes, h.x, w.floor(h.x, h.z), h.z)
    pane.rotation.y = h.yaw
    const roof = i % 3 === 0 ? '#833d24' : '#343b41'
    box(home, '#69655c', 6.55, 1.42, 5.11, 0, -0.37, 0)
    box(home, i % 3 === 0 ? '#e7d3a2' : '#a8714b', 6.3, 3.02, 5, 0, 1.74, 0)
    for (let j = 0; j < 11; j++) box(home, '#925332', 6.34, 0.034, 5.037, 0, 0.51 + j * 0.242, 0)
    for (const s of [-1, 1]) {
      box(home, timber, 0.18, 3.1, 5.12, s * 3.1, 1.76, 0)
      box(home, roof, 4.23, 0.179, 6.2, s * 1.77, 4.11, 0).rotation.z = -s * 0.531
      for (const z of [-2.54, 2.54]) {
        box(pane, '#ffcf81', 1.02, 1.16, 0.069, s * 1.884, 1.871, z)
        box(home, iron, 0.078, 1.21, 0.086, s * 1.884, 1.871, z)
        for (const y of [1.304, 1.922, 2.45]) box(home, pole, 1.2, 0.085, 0.102, s * 1.884, y, z)
        for (const xx of [-0.695, 0.695])
          box(home, '#34514a', 0.314, 1.225, 0.084, s * 1.884 + xx, 1.871, z)
      }
      for (let j = 0; j < 7; j++)
        box(home, '#93603e', 6.15 - 0.85 * j, 0.298, 5, 0, 3.275 + j * 0.24, 0)
      box(home, '#53352b', 1.176, 2.24, 0.105, 0, 1.47, s * 2.549)
      box(home, timber, 3.65, 0.24, 0.89, 0, 0.27, s * 2.855)
    }
    box(home, '#624b43', 0.61, 2.51, 0.64, -1.99, 4.41, -1.25)
    box(home, '#343536', 0.77, 0.145, 0.81, -1.99, 5.67, -1.25)
  }
  bake(cottages)
  const windows = bake(panes, false)!
  windows.material = new T.MeshStandardMaterial({ color: '#bd9973', emissive: '#ffa33d' })
  return (t: number, night: number) => {
    glass.emissiveIntensity = 0.37 + night * 2.1
    ;(windows.material as T.MeshStandardMaterial).emissiveIntensity = 0.3 + night * 1.88
    lights.forEach((l) => (l.intensity = night * 5))
    for (const f of flags) {
      const p = f.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i)
        p.setZ(i, 0.175 * x * Math.sin(t * 3.6 - 8 * x + p.getY(i) * 0.65))
      }
      p.needsUpdate = true
    }
  }
}
