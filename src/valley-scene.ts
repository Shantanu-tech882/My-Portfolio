import * as T from 'three'
import { Game, type Mode, type Gesture } from './valley/simulation'
import {
  Terrain,
  angle,
  bank,
  bearing,
  clamp,
  damp,
  range,
  smooth,
  road,
  stops,
  falls,
} from './valley/world'
import { contact, softTexture, xyz } from './valley/kit'
import { explorer } from './valley/explorer'
import { launch, offRoad } from './valley/vehicles'
import { landscape } from './valley/land'
import { grains, water } from './valley/water'
import { structures } from './valley/settlements'
import { effects } from './valley/effects'
import { Ambience } from './valley/ambience'

export type Status = {
  mode: Mode
  action: Gesture | null
  place: string
  speed: number
  distance: number
  label: string
  visited: number
  lights: boolean
}
export type Controls = {
  theme: (night: boolean) => void
  interact: () => void
  hop: () => void
  reset: () => void
  pause: (value: boolean) => void
  stick: (x: number, forward: number) => void
  sprint: (v: boolean) => void
  lights: () => void
  audio: () => Promise<boolean>
  dispose: () => void
}
export async function mount(
  view: HTMLDivElement,
  lost: () => void,
  status: (update: Status) => void,
  dark: boolean,
): Promise<Controls> {
  const dialog = view.closest('dialog')!
  const glyph = dialog.querySelector<HTMLElement>('.trail-marker')!
  const needle = dialog.querySelector<HTMLElement>('.valley-bearing')!
  const compact = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 620
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    antialias: !compact,
    alpha: false,
    powerPreference: 'high-performance',
  })
  if (!context) throw Error('This browser needs WebGL 2 for the valley.')
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    antialias: !compact,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(56, 1, 0.065, 510)
  camera.layers.enable(1)
  const wind = new Ambience(),
    noise = grains(),
    soft = softTexture()
  let reflection: Awaited<ReturnType<typeof water>> | undefined
  let dirty = true,
    disposed = false,
    frame = 0,
    paused = false,
    pressed = false,
    stickX = 0,
    stickY = 0
  let quality = compact ? 0.87 : 1.05,
    ratio = 1,
    budget = 0,
    samples = 0,
    elapsedFrames = 0
  const aborter = new AbortController(),
    opts = { signal: aborter.signal }
  const keys = new Set<string>(),
    pointers = new Map<number, { x: number; y: number }>()
  let targetNight = dark ? 1 : 0,
    night = targetNight
  const release = () => {
    keys.clear()
    stickX = stickY = 0
    pressed = false
    pointers.clear()
    if (document.pointerLockElement === canvas) document.exitPointerLock()
  }
  const resize = () => {
    if (disposed) return
    const w = Math.max(1, view.clientWidth),
      h = Math.max(1, view.clientHeight)
    dirty = true
    camera.aspect = w / h
    ratio = Math.min(
      devicePixelRatio * (compact ? 1.09 : 1),
      quality * Math.sqrt((compact ? 690000 : 1390000) / (w * h)),
    )
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  const cleanup = () => {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(frame)
    release()
    observer.disconnect()
    aborter.abort()
    wind.dispose()
    const geometries = new Set<T.BufferGeometry>(),
      materials = new Set<T.Material>(),
      textures = new Set<T.Texture>()
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Sprite) {
        if (o instanceof T.Mesh) geometries.add(o.geometry)
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          materials.add(m)
          if (m.map) textures.add(m.map)
        }
        if (o instanceof T.InstancedMesh) o.dispose()
      }
      if (o instanceof T.Light) o.dispose()
    })
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
    reflection?.dispose()
    soft.dispose()
    noise.dispose()
    renderer.dispose()
    canvas.remove()
  }
  const fail = () => {
    if (disposed) return
    cleanup()
    lost()
  }
  canvas.addEventListener('webglcontextlost', fail, opts)
  try {
    reflection = await water(scene, noise, compact)
    if (disposed) {
      reflection.dispose()
      throw Error('Lost valley context while loading')
    }
    const river = reflection
    const ground = new Terrain()
    let game = new Game(ground)
    const skyLight = new T.HemisphereLight(0xfff4df, 0xb9c3b3, 1.54)
    const sun = new T.DirectionalLight('#ffe1ad', 2.31)
    sun.castShadow = true
    const mapSize = compact ? 512 : 1024
    sun.shadow.mapSize.set(mapSize, mapSize)
    Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 145 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias = -0.00046
    sun.shadow.normalBias = 0.033
    sun.shadow.radius = 1.8
    scene.add(skyLight, sun, sun.target)
    scene.fog = new T.FogExp2(0xffebd1, 0.0076)
    const air = scene.fog
    const dayFog = new T.Color('#bec9c1'),
      nightFog = new T.Color('#334e78')
    const amber = new T.Color('#ffb16a')
    const blue = new T.Color('#9dcaff'),
      cream = new T.Color('#ffdea3')
    const buildings = structures(scene, ground)
    landscape(scene, ground, noise, soft, compact)
    const person = explorer(scene),
      boat = launch(scene),
      car = offRoad(scene)
    const updateEffects = effects(scene, soft)
    const shade = contact(scene, soft, 1.06, 0.84, 0.64),
      carShade = contact(car.base, soft, 3.76, 5.87, 0.77)
    let time = 0,
      simTime = 0,
      carry = 0,
      last = 0,
      reflected = -100,
      shadowed = -100
    let yaw = 0,
      cameraPitch = 0.094,
      orbit = 0,
      zoom = 1,
      orbitAt = -100,
      first = true,
      wasSeated = 0
    const startPosition = xyz(0, 0, 0),
      startRot = new T.Quaternion(),
      endRot = new T.Quaternion(),
      goal = xyz(0, 0, 0)
    // Exact integration of a critically damped spring, stable even at 15 Hz.
    const velocity = xyz(0, 0, 0),
      offset = xyz(0, 0, 0),
      velocityTerm = xyz(0, 0, 0)
    function followEye(snap: boolean, dt: number) {
      if (snap) {
        camera.position.copy(eye)
        velocity.set(0, 0, 0)
      } else {
        const omega = 28,
          k = Math.exp(-omega * dt)
        offset.copy(camera.position).sub(eye)
        velocityTerm.copy(offset).multiplyScalar(omega).add(velocity)
        camera.position
          .copy(eye)
          .addScaledVector(offset, k)
          .addScaledVector(velocityTerm, k * dt)
        velocity.addScaledVector(velocityTerm, -omega * dt).multiplyScalar(k)
      }
      const minY = Math.max(0.42, ground.floor(camera.position.x, camera.position.z) + 0.35)
      if (camera.position.y < minY) {
        camera.position.y = minY
        velocity.y = Math.max(0, velocity.y)
      }
    }
    const aim = xyz(0, 0, 0),
      eye = xyz(0, 0, 0),
      target = xyz(0, 0, 0),
      screen = xyz(0, 0, 0)
    const ray = new T.Raycaster(),
      tap = xyz(0, 0, 0),
      lakePlane = new T.Plane(xyz(0, 1, 0), 0)
    let lastHUD = '',
      lastHUDTime = -1
    const publish = () => {
      const a = game.actor,
        dest = game.target
      const action = game.action
      const walk = game.mode === 'ON_FOOT'
      const data: Status = {
        action,
        mode: game.mode,
        place: game.location,
        speed: Math.round(Math.abs(a.speed) * 3.6),
        distance: Math.round(dest.remaining ?? range(a, dest)),
        label: dest.label,
        visited: game.visited,
        lights: game.lamps ?? night > 0.46,
      }
      const stamp = JSON.stringify(data)
      if (stamp !== lastHUD) {
        lastHUD = stamp
        status(data)
      }
      const heading = angle(bearing(a, dest) - yaw)
      needle.style.transform = 'rotate(' + heading + 'rad)'
      let y =
        dest.label === 'Boat'
          ? boat.boat.position.y
          : dest.label === 'Rover'
            ? game.lift
            : game.mode === 'IN_BOAT'
              ? 0
              : ground.floor(dest.x, dest.z)
      screen.set(dest.x, y + dest.height, dest.z).project(camera)
      const behind = screen.z > 1 || screen.z < -1
      const x = clamp(behind ? Math.sign(heading) : screen.x, -0.82, 0.82)
      glyph.style.left = (x + 1) * 50 + '%'
      glyph.style.top = clamp(behind ? 49 : (1 - screen.y) * 50, 22, 65) + '%'
      glyph.style.visibility =
        action || game.transition > 0 || (walk && game.visited === 3 && data.distance < 6)
          ? 'hidden'
          : 'visible'
      glyph.dataset.side = behind || Math.abs(screen.x) > 0.84 ? (x > 0 ? 'right' : 'left') : ''
      if (
        simTime - lastHUDTime > 0.08 ||
        first ||
        view.dataset.mode !== game.mode ||
        view.dataset.crossing !== game.lastCrossing.toFixed(2)
      ) {
        view.dataset.mode = game.mode
        view.dataset.heading = a.yaw.toFixed(3)
        view.dataset.position = [a.x, game.height, a.z].map((n) => n.toFixed(2)).join(',')
        view.dataset.crossing = game.lastCrossing.toFixed(2)
        view.dataset.visited = String(game.visited)
        lastHUDTime = simTime
      }
    }
    function animate(dt: number) {
      const a = game.actor,
        walk = game.mode === 'ON_FOOT',
        sail = game.mode === 'IN_BOAT'
      const f = motion.matches ? 1 : smooth(0, 1, 1 - game.transition / 0.64)
      const seat = wasSeated + (Number(!walk) - wasSeated) * f
      boat.update(game, time)
      car.update(game, night, motion.matches ? 1 : dt)
      const actor = person.body
      if (walk) {
        goal.set(a.x, game.height, a.z)
        endRot.setFromAxisAngle(T.Object3D.DEFAULT_UP, -a.yaw)
      } else {
        const parent = sail ? boat.boat : car.frame
        if (sail) goal.set(0, -0.314, 0.226)
        else goal.set(-0.408, 0.213, 0.118)
        parent.localToWorld(goal)
        parent.getWorldQuaternion(endRot)
      }
      actor.position.copy(startPosition).lerp(goal, f)
      if (!motion.matches) actor.position.y += Math.sin(f * Math.PI) * 0.26
      actor.quaternion.copy(startRot).slerp(endRot, f)
      person.pose(game, seat, time, angle(game.lookYaw - a.yaw))
      shade.position.set(
        game.player.x,
        ground.floor(game.player.x, game.player.z) + 0.023,
        game.player.z,
      )
      shade.visible = walk && game.transition < 0.12
      ;(shade.material as T.MeshBasicMaterial).opacity = 0.64 / (1 + game.jump * 2)
      carShade.position.y = ground.floor(game.rover.x, game.rover.z) + 0.044
      carShade.rotation.set(-Math.PI * 0.5 + game.pitch, 0, game.roll)
      if (!walk) {
        if (simTime - orbitAt > 1.44 && Math.abs(a.speed) > 0.35) orbit = damp(orbit, 0, 3.85, dt)
        game.lookYaw = a.yaw + orbit
      }
      yaw += angle(game.lookYaw - yaw) * (first || motion.matches ? 1 : 1 - Math.exp(-11 * dt))
      const ratio = camera.aspect,
        pitch = cameraPitch + (sail ? 0.074 : walk ? 0 : 0.134)
      const follow = (walk ? 4.52 : sail ? 7.13 : 7.88) * zoom * (ratio < 0.76 ? 1.12 : 1)
      const forward = Math.sin(yaw),
        front = Math.cos(yaw)
      const shift = walk && ratio > 1 ? 0.445 : 0
      target.set(
        a.x + front * shift,
        game.height + (walk ? 1.49 - 0.63 * game.jump : sail ? 1.28 : 1.49),
        a.z + forward * shift,
      )
      const blend = first || motion.matches ? 1 : 1 - Math.exp(-dt * (game.transition > 0 ? 7.2 : 16))
      aim.lerp(target, blend)
      const distance = follow * Math.cos(pitch)
      let wanted = 1
      // Sweep a short ray backwards. A solid object between the target and
      // the camera shortens the boom rather than letting it enter the hillside.
      for (let i = 2; i <= 18; i++) {
        const k = i / 18,
          x = aim.x - k * forward * distance,
          z = aim.z + k * front * distance
        const h = aim.y + k * follow * Math.sin(pitch),
          obstacle = ground.obstruction(x, z, 0.13)
        if (h < ground.floor(x, z) + 0.21 || (obstacle && h < obstacle.top && obstacle.radius > 0.2)) {
          wanted = Math.max(0.17, k - 0.094)
          break
        }
      }
      eye.set(
        aim.x - forward * distance * wanted,
        aim.y + follow * Math.sin(pitch) * wanted,
        aim.z + front * distance * wanted,
      )
      followEye(first || motion.matches || wanted < 0.96, dt)
      camera.fov = damp(
        camera.fov,
        (ratio < 0.8 ? 67 : 56) + (walk ? 0 : sail ? 4 : 7),
        first ? 1e6 : 6,
        dt || 0.02,
      )
      camera.updateProjectionMatrix()
      camera.lookAt(aim)
      camera.updateMatrixWorld()
      const warmth = 0.5 + 0.5 * Math.cos(time * 0.052)
      sun.position.set(a.x - 41, game.height + 19 + warmth * 19, a.z - 35 + warmth * 9)
      sun.target.position.set(a.x, game.height, a.z)
      sun.color
        .copy(cream)
        .lerp(amber, 0.62 * (1 - warmth))
        .lerp(blue, night)
      sun.intensity = (2.29 + warmth * 0.36) * (1 - night) + night * 0.86
      skyLight.intensity = 1.61 - night * 0.83
      skyLight.color.set('#fff4e6').lerp(blue, night)
      skyLight.groundColor.set('#dbd2bf').lerp(nightFog, night)
      air.color.copy(dayFog).lerp(nightFog, night)
      air.density = 0.00462 + 0.00078 * Math.cos(time * 0.069)
      buildings(time, night)
      updateEffects(game, camera, time, dt, night, motion.matches)
      river.clock.value = time
      river.night.value = night
      if (first || dirty || simTime - reflected > (compact ? 0.079 : 0.053)) {
        river.reflect(renderer, camera)
        reflected = simTime
      }
      if (first || dirty || simTime - shadowed > 0.047) {
        renderer.shadowMap.needsUpdate = true
        shadowed = simTime
      }
      renderer.render(scene, camera)
      publish()
      if (document.hasFocus()) wind.update(game)
      dirty = false
      first = false
    }
    function draw(ts: number) {
      if (disposed) return
      frame = requestAnimationFrame(draw)
      if (paused || document.hidden) {
        last = 0
        return
      }
      if (last && ts - last < (compact ? 30 : 14.8)) return
      const delta = last ? (ts - last) * 0.001 : 1 / 60
      last = ts
      if (delta < 0.2 && elapsedFrames > 8) {
        budget += delta
        samples++
        if (samples === 55) {
          const avg = budget / samples
          if (avg > 0.049 && quality > 0.57) {
            quality *= 0.82
            resize()
          }
          samples = budget = 0
        }
      }
      elapsedFrames++
      const dt = Math.min(0.16, delta)
      const axis = (...a: string[]) => (a.some((v) => keys.has(v)) ? 1 : 0)
      const input = {
        x: clamp(stickX + axis('KeyD', 'ArrowRight') - axis('KeyA', 'ArrowLeft'), -1, 1),
        forward: clamp(stickY + axis('KeyW', 'ArrowUp') - axis('KeyS', 'ArrowDown'), -1, 1),
        sprint: pressed || !!axis('ShiftLeft', 'ShiftRight'),
      }
      if (
        motion.matches &&
        !dirty &&
        !input.x &&
        !input.forward &&
        Math.abs(game.actor.speed) < 0.005 &&
        !game.jump &&
        !game.vy &&
        !game.transition &&
        game.lift !== 0
      )
        return
      carry += dt
      while (carry >= 1 / 90) {
        game.step(1 / 90, input)
        carry -= 1 / 90
      }
      simTime += dt
      if (!motion.matches) time += dt
      night = motion.matches ? targetNight : damp(night, targetNight, 3.29, dt)
      try {
        animate(dt)
      } catch (e) {
        console.error(e)
        fail()
      }
    }
    const interact = () => {
      if (paused) return
      const old = game.mode
      if (!game.interact()) return
      startPosition.copy(person.body.position)
      startRot.copy(person.body.quaternion)
      pressed = false
      wasSeated = old === 'ON_FOOT' ? 0 : 1
      orbit = 0
      zoom = 1
      cameraPitch = 0.094
      dirty = true
    }
    const hop = () => {
      game.hop()
      dirty = true
    }
    const lights = () => {
      game.lamps = !(game.lamps ?? night > 0.46)
      dirty = true
    }
    const zoomBy = (amount: number) => {
      zoom = clamp(zoom * amount, 0.56, 2.23)
      dirty = true
    }
    const focus = () => view.focus({ preventScroll: true })
    function pointer(dx: number, dy: number) {
      const change = dx * 0.0047
      if (game.mode === 'ON_FOOT') game.lookYaw += change
      else orbit = angle(orbit + change)
      cameraPitch = clamp(cameraPitch + dy * 0.0035, -0.15, 1.06)
      orbitAt = simTime
      dirty = true
    }
    const lock = () => {
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      else if (canvas.requestPointerLock) {
        try {
          void Promise.resolve(canvas.requestPointerLock()).catch(() => {})
        } catch {
          /* drag remains available */
        }
      }
    }
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        focus()
        if (paused || document.pointerLockElement === canvas) return
        canvas.setPointerCapture(e.pointerId)
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (motion.matches) return
        const r = canvas.getBoundingClientRect()
        ray.setFromCamera(
          new T.Vector2(
            ((e.clientX - r.left) / r.width) * 2 - 1,
            1 - ((e.clientY - r.top) / r.height) * 2,
          ),
          camera,
        )
        if (ray.ray.intersectPlane(lakePlane, tap) && bank(tap.x, tap.z) < 0)
          river.ripple.value.set(tap.x, tap.z, time)
      },
      opts,
    )
    canvas.addEventListener(
      'dblclick',
      (e) => {
        if (!compact && e.button === 0) lock()
      },
      opts,
    )
    canvas.addEventListener(
      'pointermove',
      (e) => {
        if (paused) return
        if (document.pointerLockElement === canvas) {
          pointer(e.movementX, e.movementY)
          return
        }
        const point = pointers.get(e.pointerId)
        if (!point) return
        const other = [...pointers.values()].find((a) => a !== point)
        if (other) {
          const dist = (x: number, y: number) => Math.max(18, Math.hypot(x - other.x, y - other.y))
          zoomBy(dist(point.x, point.y) / dist(e.clientX, e.clientY))
        } else pointer(e.clientX - point.x, e.clientY - point.y)
        point.x = e.clientX
        point.y = e.clientY
      },
      opts,
    )
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture'])
      canvas.addEventListener(k, (e) => pointers.delete((e as PointerEvent).pointerId), opts)
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (!paused) {
          e.preventDefault()
          zoomBy(e.deltaY > 0 ? 1.109 : 0.9)
        }
      },
      { ...opts, passive: false },
    )
    dialog.addEventListener(
      'keydown',
      (e) => {
        if (
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          paused ||
          ![
            'KeyA',
            'KeyD',
            'KeyS',
            'KeyW',
            'ArrowUp',
            'ArrowDown',
            'ArrowLeft',
            'ArrowRight',
            'ShiftLeft',
            'ShiftRight',
            'KeyE',
            'KeyH',
            'KeyL',
            'Space',
            'Equal',
            'Minus',
            'NumpadAdd',
            'NumpadSubtract',
          ].includes(e.code)
        )
          return
        if (
          e.code === 'Space' &&
          document.activeElement instanceof HTMLButtonElement &&
          document.activeElement.matches(':focus-visible')
        )
          return
        e.preventDefault()
        if (e.repeat) return
        keys.add(e.code)
        dirty = true
        if (e.code === 'KeyE') interact()
        if (e.code === 'KeyH') lights()
        if (e.code === 'KeyL') lock()
        if (e.code === 'Space') hop()
        if (['Equal', 'NumpadAdd'].includes(e.code)) zoomBy(0.85)
        if (['Minus', 'NumpadSubtract'].includes(e.code)) zoomBy(1.16)
      },
      opts,
    )
    window.addEventListener('keyup', (e) => keys.delete(e.code), opts)
    motion.addEventListener(
      'change',
      () => {
        dirty = true
      },
      opts,
    )
    window.addEventListener(
      'focus',
      () => {
        dirty = true
      },
      opts,
    )
    window.addEventListener(
      'blur',
      () => {
        release()
        wind.quiet()
      },
      opts,
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        release()
        wind.quiet()
        dirty = true
        last = 0
      },
      opts,
    )
    canvas.setAttribute('aria-hidden', 'true')
    view.appendChild(canvas)
    observer.observe(view)
    resize()
    focus()
    game.suspension(1 / 90)
    animate(0.0167)
    frame = requestAnimationFrame(draw)
    return {
      dispose: cleanup,
      theme: (value) => {
        targetNight = value ? 1 : 0
        game.lamps = null
        dirty = true
      },
      pause(value) {
        release()
        paused = value
        wind.quiet()
        last = 0
        dirty = true
        if (!paused) focus()
      },
      interact,
      hop,
      lights,
      audio: async () => {
        const enabled = await wind.toggle()
        dirty = true
        return enabled
      },
      reset() {
        carry = 0
        game = new Game(ground)
        release()
        zoom = 1
        yaw = orbit = 0
        cameraPitch = 0.094
        first = dirty = true
        wasSeated = 0
        lastHUDTime = -1
      },
      stick(x, y) {
        stickX = x
        stickY = y
        dirty = true
      },
      sprint(v) {
        pressed = v
        dirty = true
      },
    }
  } catch (error) {
    cleanup()
    throw error
  }
}
