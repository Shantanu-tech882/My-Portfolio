import * as T from 'three'
import {
  bank,
  bridge,
  clamp,
  coast,
  depth,
  extent,
  falls,
  homes,
  random,
  smooth,
  stride,
  Terrain,
} from './world'
import { bitmap, group, mesh, xyz } from './kit'

function forestTexture(seed: number) {
  const rand = random(seed)
  return bitmap(384, 768, (c) => {
    c.fillStyle = '#4f3c2f'
    c.beginPath()
    c.moveTo(188, 14)
    c.lineTo(185, 768)
    c.lineTo(199, 768)
    c.lineTo(193, 14)
    c.fill()
    function twig(x: number, y: number, r: number, a: number, w: number, n: number, light: number) {
      const xx = x + r * Math.cos(a),
        yy = y + r * Math.sin(a)
      const value = light * (0.67 + rand() * 0.55)
      c.strokeStyle =
        'rgb(' +
        Math.round(value * 0.68) +
        ',' +
        Math.round(value) +
        ',' +
        Math.round(value * 0.78) +
        ')'
      c.lineWidth = w
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(xx, yy)
      c.stroke()
      if (n <= 0) return
      for (let j = 0; j < 8; j++) {
        const f = (j + rand()) / 8,
          s = j % 2 === 0 ? -1 : 1
        twig(
          x + (xx - x) * f,
          y + (yy - y) * f,
          r * (0.16 + rand() * 0.29) * (1 - 0.58 * f),
          a + s * (0.37 + rand() * 0.73),
          Math.max(1.22, w * 0.56),
          n - 1,
          light * (0.96 + rand() * 0.23),
        )
      }
    }
    for (let i = 0; i < 74; i++) {
      const u = 1 - i / 74,
        y = 12 + u * 626
      for (const s of [1, -1]) {
        const a = -0.4 + u * 0.62 + rand() * 0.3
        const size = 10 + Math.pow(u, 0.82) * (54 + rand() * 104)
        const color = (s < 0 ? 130 : 98) * (1.35 - u * 0.65)
        twig(192, y, size, s > 0 ? a : Math.PI - a, 4, 3, color)
        twig(192, y - 7, size * 0.49, s > 0 ? a - 0.087 : Math.PI - a, 4, 2, color * 1.16)
      }
    }
  })
}
function grassTexture() {
  const r = random(132)
  return bitmap(256, 160, (c) => {
    for (let i = 0; i < 312; i++) {
      const x = r() * 256,
        h = (27 + r() * 103) * Math.pow(Math.sin(x * 0.01227), 0.51),
        d = (r() - 0.54) * 54
      c.fillStyle = ['#927e44', '#7d8838', '#99a44d', '#d5c378', '#6a7e38'][Math.floor(r() * 5)]
      c.beginPath()
      c.moveTo(x, 163)
      c.quadraticCurveTo(x + d * 0.2, 160 - h * 0.55, x + d, 160 - h)
      c.lineTo(x + 3, 164)
      c.fill()
      if (i % 14 === 1) {
        c.fillStyle = i % 3 ? '#fff5dd' : '#ffca42'
        c.beginPath()
        c.ellipse(x + d, 160 - h, 4, 2.7, 0, 0, 7)
        c.fill()
      }
    }
  })
}
export function landscape(
  scene: T.Scene,
  w: Terrain,
  noise: T.Texture,
  soft: T.Texture,
  small: boolean,
) {
  const random01 = random(9315)
  const geo = new T.PlaneGeometry(extent * 2, depth * 2, extent * 2, depth * 2).rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  const colors = new Float32Array(pos.count * 3)
  const deepGreen = new T.Color('#4e6e3c')
  const grass = new T.Color('#96a653'),
    soil = new T.Color('#bca078'),
    track = new T.Color('#ceb88c'),
    rock = new T.Color('#7a7970')
  const temp = new T.Color()
  for (let i = 0; i < pos.count; i++) {
    const height = w.heights[i]

    pos.setY(i, height)
  }
  geo.computeVertexNormals()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      d = bank(x, z)
    const slope = 1 - geo.attributes.normal.getY(i)
    const tint = 0.5 + 0.18 * Math.sin(x * 0.35 - z * 0.22) + 0.25 * Math.sin(x * 0.13 + z * 0.067)
    temp
      .copy(grass)
      .lerp(deepGreen, clamp(tint))
      .lerp(soil, smooth(3.6, 0.4, d))
    temp.lerp(rock, smooth(0.077, 0.39, slope) * 0.93)
    const path =
      z > 0 ? Math.abs(x + 2.45 - 6 * smooth(50, 82, z) * Math.sin((z - 45) * 0.106)) : w.trail[i]
    const mask = smooth(3.84, 2.23, path + random01() * 0.58)
    temp.lerp(track, mask).lerp(soil, mask * smooth(0.75, 0, Math.abs(path - 0.99)) * 0.8)
    temp.multiplyScalar(0.81 + random01() * 0.26 + 0.12 * Math.sin(x * 1.9) * Math.cos(z * 0.4))
    if (d < 0.55) temp.multiplyScalar(0.62)
    temp.toArray(colors, i * 3)
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3))
  const surface = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: noise }
    shader.vertexShader =
      'varying vec3 groundPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n groundPoint=position;',
      )
    shader.fragmentShader =
      'uniform sampler2D grain; varying vec3 groundPoint;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        [
          '#include <color_fragment>',
          'vec2 q=groundPoint.xz+groundPoint.y*vec2(.345,.521);',
          'vec3 u=texture2D(grain,q*.059).rgb; vec3 v=texture2D(grain,q.yx*.258).rgb;',
          'diffuseColor.rgb*=.48+.39*u.x+.33*u.y+.38*v.y+.55*(v.z-.5)+.28*(u.z-.5);',
          'diffuseColor.rgb+=.108*smoothstep(.705,.96,u.y*v.x);',
        ].join('\n'),
      )
  }
  const ground = mesh(scene, geo, surface)
  ground.castShadow = false
  // Close the river at both ends with receding spurs, visible from the high trail.
  const rim = new T.PlaneGeometry(1, 1, 232, 6)
  const ridge = rim.attributes.position
  for (let i = 0; i < ridge.count; i++) {
    const t = ((i % 233) / 232) * Math.PI * 2,
      j = Math.floor(i / 233)
    const east = Math.sin(t),
      south = Math.cos(t),
      scale = 1 / Math.max(Math.abs(east), Math.abs(south))
    const h =
      [-8, -1, 6, 14, 10, 25, 33][j] +
      (j < 2 ? 0 : 1) *
        (Math.sin(16 * t + 0.12 * j) * 4 +
          2 * Math.cos(33 * t) +
          Math.sin(72 * t) * 1.85 +
          4 * Math.cos(t * 6 + j * 0.61))
    ridge.setXYZ(i, (180 + j * 10) * east * scale, h, (164 + j * 11) * south * scale)
  }
  rim.computeVertexNormals()
  const ridgeMesh = mesh(
    scene,
    rim,
    new T.MeshLambertMaterial({ color: '#536d67', side: T.DoubleSide }),
  )
  ridgeMesh.castShadow = false
  const stampGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const dim = new T.MeshBasicMaterial({
    map: soft,
    transparent: true,
    depthWrite: false,
    opacity: 0.41,
    color: '#12291c',
    polygonOffset: true,
    polygonOffsetFactor: -3,
  })
  const pine = forestTexture(7),
    meadow = grassTexture()
  const trunkGeo = new T.CylinderGeometry(0.082, 0.21, 1, 6)
  const foliage = new T.MeshLambertMaterial({ alphaTest: 0.39, map: pine, side: T.DoubleSide })
  const stems = new T.MeshLambertMaterial({ alphaTest: 0.42, map: meadow, side: T.DoubleSide })
  const card = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0)
  const rockGeo = new T.IcosahedronGeometry(1, 1)
  for (let i = 0; i < rockGeo.attributes.position.count; i++) {
    const v = rockGeo.attributes.position
    v.setY(i, v.getY(i) + 0.154 * Math.sin(v.getX(i) * 9 + v.getZ(i) * 18))
  }
  rockGeo.computeVertexNormals()
  const prepare = (geometry: T.BufferGeometry, material: T.Material, n: number) => {
    const obj = new T.InstancedMesh(geometry, material, n)
    obj.count = 0
    obj.receiveShadow = true
    scene.add(obj)
    return obj
  }
  const trees = prepare(card, foliage, 6200),
    trunks = prepare(trunkGeo, new T.MeshStandardMaterial({ color: '#463129' }), 3100)
  const shadows = prepare(stampGeo, dim, 5400)
  const basalt = new T.MeshStandardMaterial({ flatShading: true })
  basalt.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: noise }
    shader.vertexShader =
      'varying vec3 stonePoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n stonePoint=(instanceMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'uniform sampler2D grain; varying vec3 stonePoint;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        [
          '#include <color_fragment>',
          'vec2 uvRock=vec2(stonePoint.x+stonePoint.z*.53,stonePoint.y*1.13+stonePoint.x*.2);',
          'vec3 grainA=texture2D(grain,uvRock*.12).rgb,grainB=texture2D(grain,uvRock.yx*.31).rgb;',
          'float m=dot(grainA,vec3(.38,.6,.72))+dot(grainB,vec3(.64,.26,.2));',
          'diffuseColor.rgb*=clamp(.66+(m-1.20)*1.91,.29,1.49);',
          'diffuseColor.rgb*=mix(vec3(.7,.79,.81),vec3(1.),smoothstep(.08,1.2,stonePoint.y));',
        ].join('\n'),
      )
  }
  const stones = prepare(rockGeo, basalt, 1400)
  const blades = prepare(card, stems, small ? 4500 : 8500)
  blades.layers.set(1)
  shadows.layers.set(1)
  const ghost = new T.Object3D()
  const put = (
    obj: T.InstancedMesh,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    ry: number,
    paint?: T.Color,
    rx = 0,
    rz = 0,
  ) => {
    if (obj.count >= obj.instanceMatrix.count) return
    ghost.position.set(x, y, z)
    ghost.scale.set(sx, sy, sz)
    ghost.rotation.set(rx, ry, rz)
    ghost.updateMatrix()
    obj.setMatrixAt(obj.count, ghost.matrix)
    if (paint) obj.setColorAt(obj.count, paint)
    obj.count++
  }
  function tree(x: number, z: number, h: number) {
    const w0 = h * (0.54 + random01() * 0.24)
    const yaw = random01() * Math.PI
    const y = w.raw(x, z) - 0.36
    temp.setHSL(0.2 + random01() * 0.092, 0.08 + random01() * 0.35, 0.53 + random01() * 0.29)
    if (random01() < 0.065) temp.setRGB(1.7, 1.05, 0.36)
    for (const a of [yaw, yaw + 1.57]) put(trees, x, y, z, w0, h, 1, a, temp)
    put(trunks, x, y + h * 0.23, z, h * 0.122, h * 0.51, h * 0.122, 0)
    const radius = Math.min(2.56, w0)
    if (w.grade(x, z, radius) < 0.43)
      put(
        shadows,
        x,
        y + 0.395,
        z,
        radius * 1.7,
        1,
        radius * 1.87,
        0,
        undefined,
        -Math.atan((w.raw(x, z + 1) - w.raw(x, z - 1)) * 0.5),
        Math.atan((w.raw(x + 1, z) - w.raw(x - 1, z)) * 0.5),
      )
    w.add(x, z, h * 0.019, Math.min(3.5, h))
  }
  function rockAt(x: number, z: number, r: number) {
    const y = w.raw(x, z)
    const size = r * (0.54 + random01() * 0.69)
    const grey = 0.128 + random01() * 0.201
    temp.setRGB(grey * 1.08, grey * 1.01, grey * 0.932)
    put(stones, x, y + 0.11 * r, z, r, size, 0.85 * r, random01() * 6, temp, 0.31 * random01(), 0.3)
    if (w.grade(x, z) < 0.23) put(shadows, x, y + 0.035, z, r * 3, 1, r * 3, 0)
    if (r > 0.46) w.add(x, z, r * 0.88, size)
  }
  const pathGap = (x: number, z: number) =>
    z < 0
      ? w.trail[Math.round(z + depth) * stride + Math.round(x + extent)]
      : Math.abs(x + 2.45 - 6 * smooth(50, 82, z) * Math.sin((z - 45) * 0.106))
  const clear = (x: number, z: number, gap: number) => {
    if (
      pathGap(x, z) < gap ||
      Math.hypot(x + 2.45, Math.abs(z) - 43) < 6 ||
      Math.hypot(x - 98, z + 65) < 10
    )
      return false
    if ((Math.abs(x + 34) < 5.4 && Math.abs(z - falls.z) < 16) || bridge(x, z)) return false
    if (x > 79 && x < 106 && z > -68 && z < -49) return false
    return !homes.some((h) => Math.hypot(h.x - x, h.z - z) < gap + 3)
  }
  for (const [x, z, h] of [
    [-12, 45, 12],
    [9, 45, 13],
    [-7.5, 48, 10],
    [6.6, 47, 11],
    [13, -48, 12],
    [-15, -46, 15],
    [-20, -51, 11],
    [-9, -61, 9],
    [7, -64, 8],
    [-46, -66, 14],
    [30, -49, 8],
  ])
    tree(x, z, h)
  for (let i = 0; i < 6400 && trees.count < 5500; i++) {
    const x = random01() * 370 - 185,
      z = random01() * 328 - 164,
      d = bank(x, z)
    const clustered = Math.sin(x * 0.135 + 0.8 * Math.cos(z * 0.32)) * Math.cos(z * 0.156 - x * 0.061)
    if (
      d < 2 ||
      !clear(x, z, 5) ||
      w.obstruction(x, z, 1.03) ||
      (d < 28 && clustered < 0.08) ||
      (d < 42 && x > 41 && z < 0 && clustered < 0.47)
    )
      continue
    if (Math.abs(x) < 13 && Math.abs(z) < 99 && random01() > 0.17) continue
    tree(x, z, 4.8 + random01() ** 1.3 * 10)
  }
  for (let i = 0; i < 1230; i++) {
    const x = random01() * 329 - 165,
      s = i % 2 === 1 ? 1 : -1
    const z = i < 750 ? coast(x, s) + (random01() ** 2 * 4 - 1.42) * s : (52 + random01() * 83) * s
    if (!clear(x, z, 4.51) || w.obstruction(x, z, 0.27)) continue
    rockAt(x, z, 0.19 + random01() ** 3 * 1.77)
  }
  // Basalt buttresses around the two waterfall ribbons.
  for (let i = 0; i < 68; i++) {
    const s = i % 2 ? 1 : -1,
      x = falls.x + s * (4.58 + random01() * 6),
      z = falls.z - 1.9 - random01() * 9
    const size = 1 + random01() * 2.4
    put(
      stones,
      x,
      w.raw(x, z),
      z,
      size,
      3 + size * 1.94,
      size,
      random01() * 3,
      temp.setHSL(0.09, 0.102, 0.255 + random01() * 0.17),
      0.12,
      0.09,
    )
    w.add(x, z, size * 0.82, 6)
  }
  for (let i = 0; i < blades.instanceMatrix.count * 2; i++) {
    let x = random01() * 286 - 143,
      z = random01() * 223 - 119
    if (i % 3 === 0) {
      x = random01() * 217 - 90
      const s = i % 2 ? 1 : -1
      z = coast(x, s) + s * (0.9 + random01() * 10)
    }
    if (bank(x, z) < 0.72 || !clear(x, z, 3.28) || w.grade(x, z) > 0.79) continue
    const y = w.raw(x, z) - 0.064,
      sz = 0.39 + random01() * 0.65,
      a = random01() * 6
    temp.setHSL(0.17, 0.15, 0.69 + random01() * 0.26)
    for (const rot of [a, a + 1.57]) put(blades, x, y, z, 1.74 * sz, sz * 0.79, 1, rot, temp)
    if (blades.count >= blades.instanceMatrix.count) break
  }
  return { treeCount: trees.count / 2, rockCount: stones.count }
}
