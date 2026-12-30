import { falls, range, clamp } from './world'
import type { Game } from './simulation'

// Synthesised wind, spray and motor sound. No AudioContext until a user opts in.
export class Ambience {
  private context?: AudioContext
  private master?: GainNode
  private water?: GainNode
  private motor?: GainNode
  private pitch?: OscillatorNode
  enabled = false
  async toggle() {
    if (!this.context) {
      const c = (this.context = new AudioContext())
      const output = (this.master = c.createGain())
      output.gain.value = 0
      output.connect(c.destination)
      const noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      const hiss = (frequency: number, volume: number) => {
        const src = c.createBufferSource(),
          filter = c.createBiquadFilter(),
          gain = c.createGain()
        src.buffer = noise
        src.loop = true
        filter.type = 'lowpass'
        filter.frequency.value = frequency
        gain.gain.value = volume
        src.connect(filter).connect(gain).connect(output)
        src.start()
        return gain
      }
      hiss(480, 0.19)
      this.water = hiss(2600, 0.036)
      const osc = (this.pitch = c.createOscillator()),
        amp = (this.motor = c.createGain())
      amp.gain.value = 0
      osc.type = 'triangle'
      osc.frequency.value = 48
      osc.connect(amp).connect(output)
      osc.start()
    }
    await this.context.resume()
    this.enabled = !this.enabled
    if (!this.enabled) this.quiet()
    return this.enabled
  }
  quiet() {
    if (this.context) this.master!.gain.setTargetAtTime(0, this.context.currentTime, 0.05)
  }
  update(game: Game) {
    if (!this.context || !this.enabled) return
    const t = this.context.currentTime,
      speed = Math.abs(game.actor.speed),
      walk = game.mode === 'ON_FOOT'
    this.master!.gain.setTargetAtTime(0.49 + 0.06 * Math.sin(t * 0.9), t, 0.12)
    this.water!.gain.setTargetAtTime(
      0.024 +
        0.19 * clamp(1 - range(game.actor, falls) / 58) +
        (game.mode === 'IN_BOAT' ? 0.012 * speed : 0),
      t,
      0.18,
    )
    this.pitch!.frequency.setTargetAtTime(43 + speed * 4.5 + Math.sin(t * 8), t, 0.076)
    this.motor!.gain.setTargetAtTime(walk ? 0 : 0.033 + speed * 0.0021, t, 0.09)
  }
  dispose() {
    this.enabled = false
    void this.context?.close()
  }
}
