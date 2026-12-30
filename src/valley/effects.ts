import * as T from 'three'
import { bitmap, mesh, xyz } from './kit'
import { bridge, clamp, falls, homes, random, riverY, smooth } from './world'
import type { Game } from './simulation'

export function effects(scene: T.Scene, soft: T.Texture) {
  const rand = random(337)
  const mist = new T.MeshBasicMaterial({
    color: '#f8e7c4',
    map: soft,
    transparent: true,
    depthWrite: false,
    opacity: 0.21,
  })
  const base = new T.PlaneGeometry(1, 1)
  const clouds = Array.from({ length: 24 }, (_, i) => {
    const o = mesh(scene, base, mist)
    o.scale.set(33 + rand() * 74, 7 + rand() * 11, 1)
    const x = rand() * 304 - 152
    o.position.set(x, 3 + rand() * 11, (i % 4 === 2 ? 1 : -1) * (66 + rand() * 28))
    return { o, x, y: o.position.y }
  })
  const fog = new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0.15 })
  const spray = Array.from({ length: 30 }, () => {
    const node = new T.Sprite(fog)
    node.scale.setScalar(1.4 + rand() * 4.5)
    scene.add(node)
    return node
  })
  const vapour = new T.SpriteMaterial({
    map: soft,
    transparent: true,
    depthWrite: false,
    opacity: 0.23,
    color: '#dde0de',
  })
  const smoke = homes.slice(0, 6).map((h) => {
    const nodes = Array.from({ length: 6 }, () => new T.Sprite(vapour))
    scene.add(...nodes)
    return { h, nodes }
  })
  const cascadeTex = bitmap(256, 512, (c) => {
    for (let i = 0; i < 450; i++) {
      const x = rand() * 256,
        y = rand() * 680 - 118
      c.fillStyle = 'rgba(226,249,255,' + (0.19 + rand() * 0.66) + ')'
      c.fillRect(x, y, 1 + rand() * 7, 12 + rand() * 231)
    }
  })
  cascadeTex.wrapT = cascadeTex.wrapS = T.RepeatWrapping
  cascadeTex.repeat.set(1.9, 2.7)
  const river = new T.MeshLambertMaterial({
    color: '#bfe8e7',
    map: cascadeTex,
    transparent: true,
    opacity: 0.91,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const sheets = []
  for (const [x, sz, top] of [
    [-2.8, 1.35, 17],
    [0.1, 3.7, 19],
    [2.64, 1.1, 16],
  ]) {
    const geo = new T.PlaneGeometry(sz, 1, 12, 39)
    const v = geo.attributes.position
    for (let i = 0; i < v.count; i++) {
      const k = 0.5 - v.getY(i)
      const depth = 11.7 * (1 - Math.pow(k, 0.4)) - 1.2 * k
      v.setXYZ(
        i,
        falls.x + x + v.getX(i) * (0.78 + k * 0.52),
        top * (1 - k) - 0.13,
        falls.z - depth + 0.24 * Math.cos((i % 13) + x),
      )
    }
    geo.computeVertexNormals()
    sheets.push(mesh(scene, geo, river))
  }
  const stream = mesh(
    scene,
    new T.PlaneGeometry(5.42, 35, 12, 5),
    new T.MeshStandardMaterial({ color: '#397b79', metalness: 0.24, roughness: 0.3 }),
    42,
    2.21,
    -82,
  )
  stream.rotation.x = -Math.PI / 2 + 0.04
  const trailTex = bitmap(128, 128, (c) => {
    for (let k = 0; k < 490; k++) {
      const a = rand() * 6.28,
        d = rand() ** 0.65 * 57
      c.fillStyle = 'rgba(255,255,255,' + (0.2 + rand() * 0.75) + ')'
      c.beginPath()
      c.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, rand() * 3.8 + 0.4, 0, 6.29)
      c.fill()
    }
  })
  const wakeMat = new T.MeshBasicMaterial({
    color: '#e8fffd',
    map: trailTex,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const wake = new T.InstancedMesh(base, wakeMat, 106)
  wake.frustumCulled = false
  wake.layers.set(1)
  scene.add(wake)
  const particles = Array.from({ length: 106 }, () => ({ x: 0, z: 0, vx: 0, vz: 0, age: 9 }))
  const dustMat = new T.MeshBasicMaterial({
    map: soft,
    transparent: true,
    depthWrite: false,
    opacity: 0.249,
    color: '#d4b589',
  })
  const dust = new T.InstancedMesh(base, dustMat, 54)
  dust.layers.set(1)
  dust.frustumCulled = false
  scene.add(dust)
  const grit = Array.from({ length: 54 }, () => ({ x: 0, z: 0, y: 0, age: 5 }))
  const node = new T.Object3D()
  const foam = new T.InstancedMesh(
    new T.SphereGeometry(0.046, 4, 3),
    new T.MeshBasicMaterial({ color: '#ecffff' }),
    78,
  )
  foam.frustumCulled = false
  foam.layers.set(1)
  scene.add(foam)
  const splashes = Array.from({ length: 78 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vz: 0, age: 4, vy: 1 }))
  let k = 0,
    d = 0,
    bubbles = 0,
    emit = 0
  return (game: Game, camera: T.Camera, t: number, dt: number, night: number, still: boolean) => {
    const boat = game.boat,
      r = game.rover
    const fade = 1 - 0.69 * night
    cascadeTex.offset.y = t * 0.93
    fog.opacity = 0.24 * fade
    mist.opacity = (0.105 + 0.04 * Math.cos(t * 0.083)) * fade
    mist.color.set('#f9dac3').lerp(new T.Color('#618cb8'), night)
    vapour.opacity = 0.19 * fade
    for (const [i, { x, y, o }] of clouds.entries()) {
      o.position.x = x + Math.sin(t * 0.037 + i) * 13
      o.position.y = y + 2 * Math.sin(t * 0.081 + i) + 4.8 * (1 - Math.cos(t * 0.066))
      o.quaternion.copy(camera.quaternion)
    }
    smoke.forEach(({ nodes, h }) =>
      nodes.forEach((o, j) => {
        const u = (t * 0.16 + j / 6) % 1
        o.scale.setScalar(0.78 + u * 2.2)
        o.position.set(
          h.x - 1.99 * Math.cos(h.yaw) - 1.25 * Math.sin(h.yaw) + u * u * 2.43,
          game.world.floor(h.x, h.z) + 5.69 + u * 4.31,
          h.z + 1.99 * Math.sin(h.yaw) - 1.25 * Math.cos(h.yaw),
        )
      }),
    )
    spray.forEach((o, i) => {
      o.position.set(
        falls.x + Math.cos(i * 331) * 3.57,
        1.33 + Math.sin(i * 427 + t * 1.21) * 1.26,
        falls.z + 0.81 + Math.cos(i * 331 + t) * 1.12,
      )
    })
    if (!still) {
      emit += dt
      while (emit > 0.038) {
        emit -= 0.038
        for (const s of [-1, 1]) {
          if (Math.abs(boat.speed) > 0.35) {
            const a = Math.sin(boat.yaw),
              c = Math.cos(boat.yaw),
              v = Math.abs(boat.speed)
            const f = particles[k++ % particles.length]
            f.age = 0
            f.x = boat.x + 0.58 * s * c - a * 1.29
            f.z = boat.z + 0.58 * s * a + c * 1.29
            f.vx = c * s * (0.29 + v * 0.11)
            f.vz = a * s * (0.29 + v * 0.11)
            const b = splashes[bubbles++ % splashes.length]
            b.x = boat.x + 0.77 * s * c + a * 0.69
            b.z = boat.z + 0.77 * s * a - c * 0.69
            b.age = 0
            b.vy = 1.1 + rand() * v * 0.36
            b.vx = c * s * rand() * v * 0.18
            b.vz = a * s * rand() * v * 0.18
          }
          if (Math.abs(r.speed) > 1.8 && !bridge(r.x, r.z)) {
            const f = grit[d++ % grit.length]
            f.age = 0
            f.x = r.x + 0.89 * s * Math.cos(r.yaw) - Math.sin(r.yaw) * 1.4
            f.z = r.z + 0.89 * s * Math.sin(r.yaw) + Math.cos(r.yaw) * 1.4
            f.y = game.world.floor(f.x, f.z) + 0.22
          }
        }
      }
    }
    wake.count = 0
    foam.count = 0
    dust.count = 0
    for (const p of particles) {
      p.age += dt
      if (p.age > 1.95) continue
      p.x += p.vx * dt
      p.z += p.vz * dt
      node.position.set(p.x, riverY(p.x, p.z, t) + 0.063, p.z)
      const sz = (0.79 + 0.52 * p.age) * smooth(1.96, 1.1, p.age)
      node.rotation.set(-Math.PI / 2, 0, p.vx * 0.72)
      node.scale.set(sz, sz * 1.36, 1)
      node.updateMatrix()
      wake.setMatrixAt(wake.count++, node.matrix)
    }
    for (const p of splashes) {
      p.age += dt
      const h = p.age * p.vy - 5 * p.age * p.age
      if (h < 0) continue
      node.position.set(p.x + p.vx * p.age, h + 0.093, p.z + p.vz * p.age)
      node.scale.setScalar(0.63)
      node.updateMatrix()
      foam.setMatrixAt(foam.count++, node.matrix)
    }
    for (const p of grit) {
      p.age += dt
      if (p.age > 1) continue
      node.quaternion.copy(camera.quaternion)
      node.scale.setScalar((0.58 + 2.9 * p.age) * smooth(1, 0.51, p.age))
      node.position.set(p.x + p.age * 0.25, p.y + p.age * 0.71, p.z)
      node.updateMatrix()
      dust.setMatrixAt(dust.count++, node.matrix)
    }
    for (const obj of [dust, foam, wake]) obj.instanceMatrix.needsUpdate = true
  }
}
