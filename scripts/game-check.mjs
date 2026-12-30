// Deterministic tests of the same fixed-step controller used in the browser.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
const bundle = await build({
  stdin: {
    contents: "export * from './simulation'; export * from './world'",
    resolveDir: fileURLToPath(new URL('../src/valley/', import.meta.url)),
    loader: 'ts',
  },
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
})
const {
  Game,
  Terrain,
  clamp,
  road,
  angle,
  nearestRoad,
  bearing,
  range,
  bank,
  berth,
  coast,
  atPier,
  dockX,
} = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
)
const terrain = new Terrain()
let game
const step = (time, forward = 0, x = 0, sprint = false) => {
  for (let i = 0; i < Math.round(time * 90); i++) game.step(1 / 90, { x, forward, sprint })
}
function action(name, mode) {
  assert.equal(game.action, name)
  assert.equal(game.interact(), true)
  assert.equal(game.mode, mode)
  assert.equal(game.interact(), false, 'Double entry during a transition')
  step(0.7)
}
function board() {
  game = new Game(terrain)
  assert.equal(game.interact(), false)
  step(1.18, 1)
  action('Board Boat', 'IN_BOAT')
}
function cross(side) {
  step(3, 1)
  assert.equal(game.action, null)
  game.hop()
  assert.equal(game.vy, 0)
  step(4.2, 1)
  assert.ok(Math.abs(game.boat.z - side * berth) < 0.02)
  assert.ok(Math.abs(game.lastCrossing - 7) < 0.025)
  assert.equal(game.boat.speed, 0)
  action('Disembark', 'ON_FOOT')
  assert.ok(atPier(game.player.x, game.player.z))
  assert.ok(terrain.valid(game.player.x, game.player.z, 0.29))
  return game.lastCrossing.toFixed(2)
}
game = new Game(terrain)
game.hop()
step(0.3)
assert.ok(game.height > 1.45)
step(0.6)
assert.equal(game.jump, 0)
step(8, 1, 0, true)
assert.ok(game.player.z >= 34.2 && game.player.z < 34.5, 'Pier boundary')
game = new Game(terrain)
game.player.x = 7
game.player.z = 50
game.lookYaw = Math.PI * 0.5
step(0.5, 1)
assert.ok(game.player.x > 8)
step(0.5, 1, 0, true)
assert.ok(game.player.x > 10.5)
game.lookYaw = 0
step(5, 1, 0, true)
assert.ok(bank(game.player.x, game.player.z) >= 0.28)
assert.ok(terrain.grade(-34, coast(-34, -1) - 5) > 0.84)
assert.ok(!terrain.valid(-34, coast(-34, -1) - 5, 0.29))
board()
step(1, 1, 0.65)
assert.ok(game.boat.x > 1 && game.rudder > 0.5)
step(1.6, -1)
assert.ok(game.boat.speed < 0)
for (const side of [-1, 1]) {
  let count = 0
  for (const x of [-117, -82, -54, -26, -14, 10, 24, 43, 69, 91, 117]) {
    board()
    Object.assign(game.boat, { x, z: side * 6, yaw: side === 1 ? Math.PI : 0 })
    step(8, 1)
    assert.ok(bank(x, game.boat.z) < -1.6, 'Boat must stay afloat')
    step(0.65)
    if (game.action !== 'Disembark') continue
    count++
    action('Disembark', 'ON_FOOT')
    assert.ok(terrain.valid(game.player.x, game.player.z, 0.29))
    action('Board Boat', 'IN_BOAT')
    step(1.6, 1)
    assert.ok(bank(x, game.boat.z) < -6, 'Can leave the bank')
  }
  assert.ok(count > 2)
  console.log('Shallow landings with successful reboarding', side, count)
}
board()
const north = cross(-1)
action('Board Boat', 'IN_BOAT')
const south = cross(1)
action('Board Boat', 'IN_BOAT')
cross(-1)
step(5.3, 1)
action('Drive Rover', 'IN_VEHICLE')
step(0.85, 1)
assert.equal(game.action, null)
step(0.12, -1)
assert.ok(game.braking)
step(0.7, -1)
assert.ok(game.rover.speed < 0)
step(0.9)
assert.ok(Math.abs(game.rover.x - dockX) < 0.01)
let suspension = false
// Automated steering is confined to the test. Reach the three stops on the built road.
for (let i = 0; i < 6700 && game.visited < 3; i++) {
  const a = game.rover
  const p = nearestRoad(a.x, a.z)
  const target = road[Math.min(road.length - 1, p.index + 10)]
  const x = clamp(angle(bearing(a, target) - a.yaw) * 2.6, -1, 1)
  step(1 / 90, p.index > 284 ? 0.26 : 0.49, x)
  if (Math.abs(game.liftSpeed) > 0.04 && Math.abs(game.pitch) > 0.04) suspension = true
  assert.ok(Number.isFinite(game.roll) && game.wheels.every(Number.isFinite))
  assert.ok(p.dist < 5, 'Rover left the trail')
}
assert.equal(game.visited, 3)
assert.ok(suspension && game.spin > 100)
step(2)
assert.ok(range(game.rover, road.at(-1)) < 8)
action('Exit Vehicle', 'ON_FOOT')
assert.ok(terrain.valid(game.player.x, game.player.z, 0.29))
assert.ok(game.height > 24)
action('Drive Rover', 'IN_VEHICLE')
console.log(
  'Passed movement, slopes, return route, shoreline, braking, suspension, three landmarks and safe exit. Dock crossings in seconds',
  north,
  south,
)
