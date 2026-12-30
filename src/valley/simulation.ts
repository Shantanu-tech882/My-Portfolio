import {
  angle,
  atPier,
  bank,
  bearing,
  berth,
  bridge,
  clamp,
  coast,
  damp,
  dockX,
  nearestRoad,
  range,
  riverY,
  road,
  roadLengths,
  stops,
  Terrain,
  type Point,
} from './world'

export type Mode = 'ON_FOOT' | 'IN_BOAT' | 'IN_VEHICLE'
export type Gesture = 'Board Boat' | 'Disembark' | 'Drive Rover' | 'Exit Vehicle'
export type Target = Point & { label: string; height: number; remaining?: number }
export type Input = { x: number; forward: number; sprint: boolean }
const { sin, cos, abs } = Math
const fresh = (x: number, z: number) => ({ x, z, yaw: 0, speed: 0 })
export class Game {
  mode: Mode = 'ON_FOOT'
  player = fresh(dockX, 42.35)
  boat = fresh(0, berth)
  rover = fresh(dockX, -54)
  destination = -1
  departure = 0
  dockYaw = 0
  crossed = false
  visited = 0
  driving = false
  returnTrip = false
  travelTime = 0
  lastCrossing = 0
  vx = 0
  vz = 0
  jump = 0
  vy = 0
  stride = 0
  lean = 0
  steer = 0
  rudder = 0
  spin = 0
  braking = false
  lift = 0
  liftSpeed = 0
  pitch = 0
  roll = 0
  clock = 0
  transition = 0
  lamps: boolean | null = null
  dryShore: Point | null = null
  lookYaw = 0
  constructor(public world: Terrain) {}
  get actor() {
    return this.mode === 'ON_FOOT' ? this.player : this.mode === 'IN_BOAT' ? this.boat : this.rover
  }
  get height() {
    const a = this.actor
    return this.mode === 'IN_BOAT'
      ? riverY(a.x, a.z, this.clock)
      : this.world.floor(a.x, a.z) + (this.mode === 'ON_FOOT' ? this.jump : 0)
  }
  get action(): Gesture | null {
    if (this.transition > 0 || this.jump > 0 || this.vy !== 0) return null
    if (this.mode === 'IN_BOAT') return this.dryShore ? 'Disembark' : null
    if (this.mode === 'IN_VEHICLE')
      return abs(this.rover.speed) < 1.8 && this.exitPoint() ? 'Exit Vehicle' : null
    if (
      range(this.player, this.boat) < 3.5 ||
      (this.dryShore && range(this.player, this.dryShore) < 1.35 && range(this.player, this.boat) < 5.4)
    )
      return 'Board Boat'
    if (range(this.player, this.rover) < 3.35) return 'Drive Rover'
    return null
  }
  get location() {
    const a = this.actor
    if (this.mode === 'IN_BOAT') return 'Glasswater River'
    if (a.z >= 0) return Math.abs(a.x) < 15 ? 'South Landing' : 'Cedar Shore'
    if (a.x < -22) return 'Silver Falls'
    if (bridge(a.x, a.z)) return 'Pine Bridge'
    if (a.x > 83 && a.z > -82) return 'Sunset Point'
    if (a.x > 58) return 'High Meadow'
    if (a.x > 11 && a.z > -73) return 'Pine Hollow'
    return 'North Landing'
  }
  get target(): Target {
    const a = this.actor
    if (this.mode === 'IN_BOAT')
      return {
        x: 0,
        z: this.destination * berth,
        label: this.destination < 0 ? 'North Landing' : 'South Landing',
        height: 1.5,
      }
    if (this.mode === 'ON_FOOT') {
      if (a.z > 0 || this.returnTrip || range(a, this.boat) < 4)
        return { ...this.boat, label: 'Boat', height: 1.65 }
      return { ...this.rover, label: 'Rover', height: 2.4 }
    }
    const p = nearestRoad(a.x, a.z)
    if (this.visited >= stops.length) {
      if (p.index < 27) return { x: dockX, z: -53, label: 'North Landing', height: 1 }
      return {
        ...road[Math.max(18, p.index - (p.dist > 9 ? 0 : 22))],
        label: 'North Landing',
        height: 1.4,
        remaining: p.dist + roadLengths[p.index] - roadLengths[18],
      }
    }
    const next = stops[this.visited]
    const i =
      p.index <= next.i
        ? Math.min(next.i, p.index + (p.dist > 9 ? 0 : 23))
        : Math.max(next.i, p.index - (p.dist > 9 ? 0 : 23))
    return {
      ...road[i],
      label: next.name,
      height: 1.4,
      remaining: p.dist + abs(roadLengths[next.i] - roadLengths[p.index]),
    }
  }
  private exitPoint() {
    const r = this.rover,
      w = this.world
    for (const offset of [-Math.PI / 2, Math.PI / 2, Math.PI, -2.34, 2.34]) {
      const d = abs(offset) > 2 ? 3 : 1.96,
        x = r.x + d * sin(r.yaw + offset),
        z = r.z - d * cos(r.yaw + offset)
      if (w.valid(x, z, 0.36) && abs(w.floor(x, z) - w.floor(r.x, r.z)) < 1.12) return { x, z }
    }
    return null
  }
  private landing(): Point | null {
    const a = this.boat
    for (const s of [-1, 1])
      if (a.x >= -0.23 && abs(a.speed) < 3.1 && range(a, { x: 0, z: s * berth }) < 3.5)
        return { x: dockX, z: s * berth }
    const s = Math.sign(a.z) || 1
    if (bank(a.x, a.z) < -3.6 || abs(a.speed) > 3.1) return null
    for (const dx of [0, -1, 1, -2, 2]) {
      const x = a.x + dx,
        z = coast(x, s) + s * 1.2
      if (
        this.world.valid(x, z, 0.4) &&
        !atPier(x, z) &&
        this.world.grade(x, z) < 0.63 &&
        range(a, { x, z }) < 5.25
      )
        return { x, z }
    }
    return null
  }
  interact() {
    const action = this.action
    if (!action) return false
    const b = this.boat,
      r = this.rover
    if (action === 'Board Boat') {
      this.destination = b.z > 0 ? -1 : 1
      this.dockYaw = b.yaw
      // Lift off from either mooring facing the open channel.
      if ((abs(b.x) < 1.1 && abs(abs(b.z) - berth) < 1) || bank(b.x, b.z) > -3.61)
        b.yaw = b.z > 0 ? 0 : Math.PI
      this.lookYaw = b.yaw
      this.departure = b.z
      this.travelTime = 0
      this.mode = 'IN_BOAT'
      this.rudder = 0
      this.dryShore = this.landing()
    } else if (action === 'Disembark' && this.dryShore) {
      const { x, z } = this.dryShore
      if (x === dockX && abs(z) === berth) {
        b.x = 0
        b.z = z
      } else {
        const side = Math.sign(z)
        // Moor along the shore tangent, leaving clearance for the stern on bends.
        const dz = coast(b.x + 1, side) - coast(b.x - 1, side)
        const heading = Math.atan2(2, -dz)
        b.yaw = heading + (abs(angle(heading - b.yaw)) > Math.PI / 2 ? Math.PI : 0)
      }
      b.speed = 0
      this.rudder = 0
      this.returnTrip = false
      this.player = { ...fresh(x, z), yaw: z < 0 ? 0 : Math.PI }
      this.mode = 'ON_FOOT'
      this.lookYaw = this.player.yaw
      this.crossed = z < 0
    } else if (action === 'Drive Rover') {
      this.mode = 'IN_VEHICLE'
      this.lookYaw = r.yaw
      this.driving = true
      this.braking = false
    } else if (action === 'Exit Vehicle') {
      const pos = this.exitPoint()
      if (!pos) return false
      r.speed = 0
      this.steer = 0
      this.braking = true
      const yaw = this.visited === 3 && r.x > 80 && r.z > -85 ? bearing(r, { x: 0, z: 0 }) : r.yaw
      this.player = { ...fresh(pos.x, pos.z), yaw }
      this.lookYaw = yaw
      this.mode = 'ON_FOOT'
      this.returnTrip = this.visited === 3 && range(this.player, this.boat) < 27
    }
    this.transition = 0.64
    this.vx = this.vz = this.lean = 0
    return true
  }
  hop() {
    if (this.mode === 'ON_FOOT' && this.jump === 0 && this.vy === 0 && !this.transition) this.vy = 3.96
  }
  private walk(dt: number, keys: Input) {
    const p = this.player,
      y = this.lookYaw
    const speed = (keys.sprint ? 6.25 : 2.96) / Math.max(1, Math.hypot(keys.x, keys.forward))
    this.vx = damp(this.vx, (keys.forward * sin(y) + keys.x * cos(y)) * speed, 13, dt)
    this.vz = damp(this.vz, (-keys.forward * cos(y) + keys.x * sin(y)) * speed, 13, dt)
    const beforeX = p.x,
      beforeZ = p.z
    const can = (x: number, z: number) => {
      if (!this.world.valid(x, z, 0.29) || Math.hypot(x - this.rover.x, z - this.rover.z) < 1.72)
        return false
      if (atPier(x, z) !== atPier(p.x, p.z) && bank(x, z) < 2.1) return false
      return abs(this.world.floor(x, z) - this.world.floor(p.x, p.z)) < 0.26
    }
    if (can(p.x + this.vx * dt, p.z)) p.x += this.vx * dt
    if (can(p.x, p.z + this.vz * dt)) p.z += this.vz * dt
    const delta = Math.hypot(p.x - beforeX, p.z - beforeZ)
    p.speed = damp(p.speed, delta / dt, 18, dt)
    const turn = Math.hypot(this.vx, this.vz) > 0.15 ? angle(Math.atan2(this.vx, -this.vz) - p.yaw) : 0
    p.yaw += turn * (1 - Math.exp(-14 * dt))
    this.lean = damp(this.lean, clamp(turn * 0.24, -0.14, 0.14), 9, dt)
    this.stride += delta * (p.speed > 4 ? 2.65 : 3.95)
    this.vy -= 10.4 * dt
    this.jump = Math.max(0, this.jump + this.vy * dt)
    if (!this.jump) this.vy = 0
  }
  private sail(dt: number, k: Input) {
    const b = this.boat
    this.rudder = damp(this.rudder, k.x, 6, dt)
    b.speed += clamp(
      k.forward * (k.forward >= 0 ? 11.63 : 5.6) - b.speed,
      -(k.forward ? 12 : 4.9) * dt,
      (k.forward ? 9.7 : 4.9) * dt,
    )
    if (this.travelTime || abs(b.speed) > 0.01) this.travelTime += dt
    b.yaw += this.rudder * (0.48 + 0.74 * clamp(abs(b.speed) / 7)) * (b.speed < -0.35 ? -1 : 1) * dt
    let x = clamp(b.x + b.speed * sin(b.yaw) * dt, -161, 161),
      z = b.z - b.speed * cos(b.yaw) * dt
    const s = Math.sign(z) || 1
    // Keep the bow and stern afloat, even when turning parallel to the bank.
    const hull = (x: number, z: number) =>
      Math.max(
        bank(x, z) + 1.64,
        bank(x + 1.32 * sin(b.yaw), z - 1.32 * cos(b.yaw)) + 0.82,
        bank(x - 1.32 * sin(b.yaw), z + 1.32 * cos(b.yaw)) + 0.82,
      )
    if (hull(x, z) > 0 || abs(x) >= 161) {
      z -= s * Math.max(0, hull(x, z))
      b.speed *= Math.exp(-dt * 12)
    }
    if (abs(z) > 31.8 && x < -0.22 && x > -4.72) {
      if (abs(b.z) <= 31.8) z = s * 31.8
      else x = b.x < dockX ? -4.72 : -0.22
      b.speed *= Math.exp(-dt * 10)
    }
    const gap = Math.hypot(x, z - s * berth)
    if (
      s === this.destination &&
      abs(x) < 1.32 &&
      s * z >= berth - 0.01 &&
      s * b.z < berth &&
      abs(b.z) > 30
    ) {
      if (abs(this.departure - s * berth) > 60) this.lastCrossing = this.travelTime
      z = s * berth
      b.speed = 0
    }
    if (
      s === this.destination &&
      gap < 1.37 &&
      s * z >= berth - 0.01 &&
      s * (-b.speed * cos(b.yaw)) > 0 &&
      abs(this.rudder) < 0.18
    ) {
      z = s * berth
      b.speed = 0
    }
    b.x = x
    b.z = z
    this.dryShore = this.landing()
  }
  private drive(dt: number, k: Input) {
    const r = this.rover,
      w = this.world
    this.steer = damp(this.steer, k.x, 8, dt)
    this.braking = r.speed * k.forward < -0.08 || (!k.forward && abs(r.speed) > 0.6)
    const max = k.forward < 0 ? 6.5 : 14.6
    const accel = this.braking && k.forward ? 15 : !k.forward ? 5.8 : 7.3
    r.speed += clamp(max * k.forward - r.speed, -accel * dt, accel * dt)
    const turn = (Math.tan(this.steer * 0.61) * r.speed * dt) / (2.44 + 0.088 * abs(r.speed))
    const yaw = r.yaw + turn,
      x = r.x + sin(yaw) * r.speed * dt,
      z = r.z - cos(yaw) * r.speed * dt
    const can = (x: number, z: number, heading: number) => {
      if (!w.valid(x, z, 1.03)) return false
      const y = w.floor(x, z)
      for (const a of [1.28, -1.28]) {
        const xx = x + sin(heading) * a,
          zz = z - cos(heading) * a
        if (!w.valid(xx, zz, 0.92) || abs(w.floor(xx, zz) - y) > 0.72) return false
      }
      return true
    }
    if (can(x, z, yaw)) {
      r.x = x
      r.z = z
      r.yaw = yaw
      this.spin += (r.speed * dt) / 0.456
    } else {
      r.speed *= 0.32
      this.braking = true
    }
    if (this.visited < 3 && range(r, road[stops[this.visited].i]) < 7) this.visited++
  }
  wheels = [0, 0, 0, 0]
  suspension(dt: number) {
    const a = this.rover,
      w = this.world
    let i = 0
    for (const d of [-1.22, 1.22])
      for (const s of [-0.89, 0.89]) {
        this.wheels[i++] = w.floor(
          a.x + cos(a.yaw) * s - sin(a.yaw) * d,
          a.z + sin(a.yaw) * s + cos(a.yaw) * d,
        )
      }
    const [fl, fr, rl, rr] = this.wheels
    const y = (fl + fr + rl + rr) * 0.25
    if (!this.lift) this.lift = y
    this.liftSpeed += ((y - this.lift) * 125 - this.liftSpeed * 17) * dt
    this.lift += this.liftSpeed * dt
    this.pitch = damp(
      this.pitch,
      Math.atan2(fl + fr - rl - rr, 4.88) - (this.braking ? 0.03 : 0),
      11,
      dt,
    )
    this.roll = damp(
      this.roll,
      Math.atan2(fr + rr - fl - rl, 3.56) + this.steer * a.speed * 0.005,
      11,
      dt,
    )
  }
  step(dt: number, k: Input) {
    this.clock += dt
    this.transition = Math.max(0, this.transition - dt)
    if (this.transition > 0.23) k = { x: 0, forward: 0, sprint: false }
    if (this.mode === 'ON_FOOT') this.walk(dt, k)
    else if (this.mode === 'IN_BOAT') this.sail(dt, k)
    else this.drive(dt, k)
    this.suspension(dt)
  }
}
