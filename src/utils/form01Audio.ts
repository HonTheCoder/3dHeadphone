// FORM/01 original cinematic soundscape, generated offline in the visitor's browser.
// No downloads, tracking, copyrighted tracks, or autoplay: audio requires SOUND ON.
// The 32-second musical period is synthesized with phase-continuous oscillators;
// the last chord flows into the first, with no forced silent gap at the seam.
export type Form01SoundCue =
  | 'hero' | 'precision' | 'comfort' | 'finish' | 'specs'
  | 'explode' | 'assemble' | 'finale' | 'detail' | 'transition'

type CueSpec = { from: number; to: number; seconds: number; volume: number; airy?: boolean; bright?: boolean }

const CUES: Record<Form01SoundCue, CueSpec> = {
  hero:       { from: 147, to: 220, seconds: 0.85, volume: 0.27, airy: true },
  precision:  { from: 480, to: 740, seconds: 0.34, volume: 0.19, bright: true },
  comfort:    { from: 196, to: 146, seconds: 0.75, volume: 0.21, airy: true },
  finish:     { from: 610, to: 940, seconds: 0.46, volume: 0.18, bright: true },
  specs:      { from: 320, to: 430, seconds: 0.32, volume: 0.13, bright: true },
  explode:    { from: 155, to: 49, seconds: 1.2, volume: 0.39, airy: true },
  assemble:   { from: 68, to: 185, seconds: 1.05, volume: 0.34, airy: true },
  finale:     { from: 220, to: 440, seconds: 0.96, volume: 0.27, airy: true },
  detail:     { from: 715, to: 530, seconds: 0.34, volume: 0.14, bright: true },
  transition: { from: 340, to: 470, seconds: 0.43, volume: 0.17, airy: true },
}

const PERIOD = 32
const SAMPLE_RATE = 16000
const TAU = Math.PI * 2
const smoothstep = (x: number) => {
  const v = Math.max(0, Math.min(1, x))
  return v * v * (3 - 2 * v)
}
// Exact integer cycles per 32-second loop remove oscillator phase discontinuities.
const cyc = (frequency: number) => Math.round(frequency * PERIOD) / PERIOD

function createScore(ctx: AudioContext) {
  const length = PERIOD * SAMPLE_RATE
  const buffer = ctx.createBuffer(2, length, SAMPLE_RATE)
  const left = buffer.getChannelData(0)
  const right = buffer.getChannelData(1)
  // Original 4-part minor / suspended progression: Fm9, Dbmaj7, Abadd9, Ebsus2.
  const chords = [
    [87.31, 130.81, 155.56, 207.65],
    [69.30, 103.83, 174.61, 207.65],
    [103.83, 155.56, 207.65, 233.08],
    [77.78, 116.54, 155.56, 174.61],
  ].map((notes) => notes.map(cyc))
  const melody = [
    261.63, 207.65, 233.08, 311.13,
    261.63, 233.08, 207.65, 174.61,
    233.08, 311.13, 349.23, 311.13,
    261.63, 233.08, 207.65, 174.61,
  ].map(cyc)

  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE
    const segment = Math.floor(t / 8)
    const phase = t % 8
    const join = smoothstep(phase / 1.75)
    const previous = chords[(segment + 3) % 4]
    const current = chords[segment]
    const flutter = 0.94 + 0.06 * Math.cos(TAU * 0.125 * t)
    const beatPhase = t % 1
    // A softly breathed rhythmic pulse, not a prominent kick drum.
    const pulse = Math.pow(Math.max(0, Math.sin(Math.PI * beatPhase)), 5) * 0.026
    const noteIndex = Math.floor(t / 2) % melody.length
    const notePhase = (t % 2) / 2
    // Both sides of each melody note reach exact zero at their boundaries.
    const noteWindow = Math.pow(Math.sin(Math.PI * notePhase), 2)

    for (let channel = 0; channel < 2; channel++) {
      const width = channel === 0 ? -0.17 : 0.17
      const voice = (notes: number[]) => {
        let sum = 0
        for (let j = 0; j < notes.length; j++) {
          const a = TAU * notes[j] * t + width * (j + 1)
          sum += (Math.sin(a) + 0.12 * Math.sin(2 * a)) * (j === 0 ? 0.85 : 0.6)
        }
        return sum / notes.length
      }
      const pad = voice(previous) * (1 - join) + voice(current) * join
      const sparkle = Math.sin(TAU * melody[noteIndex] * t + width * 1.5) * noteWindow * 0.066
      const air = Math.sin(TAU * cyc(65.406) * t + width) * (0.023 + pulse)
      const sample = (pad * 0.33 * flutter) + sparkle + air
      if (channel === 0) left[i] = sample
      else right[i] = sample
    }
  }
  return buffer
}

export class Form01Audio {
  private context: AudioContext | null = null
  private scoreSource: AudioBufferSourceNode | null = null
  private master: GainNode | null = null
  private scoreGain: GainNode | null = null
  private effectsGain: GainNode | null = null
  private lastCueAt = -Infinity
  private previousCue: Form01SoundCue | null = null
  private readonly handleVisibility = () => {
    if (!this.context || !this.master || this.context.state !== 'running') return
    const now = this.context.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setTargetAtTime(document.hidden ? 0.0001 : 0.72, now, 0.18)
  }

  private startSoundscape(ctx: AudioContext) {
    if (this.scoreSource) return
    const master = ctx.createGain()
    const music = ctx.createGain()
    const effects = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    const compressor = ctx.createDynamicsCompressor()
    filter.type = 'lowpass'
    filter.frequency.value = 2100
    filter.Q.value = 0.35
    compressor.threshold.value = -16
    compressor.knee.value = 14
    compressor.ratio.value = 2
    compressor.attack.value = 0.012
    compressor.release.value = 0.26
    music.gain.value = 0.58
    effects.gain.value = 0.63
    master.gain.setValueAtTime(0.0001, ctx.currentTime)
    master.gain.setTargetAtTime(0.72, ctx.currentTime, 1.25)
    music.connect(filter)
    filter.connect(master)
    effects.connect(master)
    master.connect(compressor)
    compressor.connect(ctx.destination)

    const source = ctx.createBufferSource()
    source.buffer = createScore(ctx)
    source.loop = true
    source.loopStart = 0
    source.loopEnd = PERIOD
    source.connect(music)
    source.start()
    this.scoreSource = source
    this.master = master
    this.scoreGain = music
    this.effectsGain = effects
    document.addEventListener('visibilitychange', this.handleVisibility)
  }

  async enable(): Promise<boolean> {
    try {
      if (typeof window === 'undefined') return false
      const AudioContextConstructor = window.AudioContext
      if (!AudioContextConstructor) return false
      if (!this.context || this.context.state === 'closed') this.context = new AudioContextConstructor()
      if (this.context.state === 'suspended') await this.context.resume()
      if (this.context.state !== 'running') return false
      this.startSoundscape(this.context)
      this.handleVisibility()
      return true
    } catch (error) {
      console.warn('FORM/01 could not start audio:', error)
      return false
    }
  }

  cue(kind: Form01SoundCue = 'transition') {
    const ctx = this.context
    if (!ctx || ctx.state !== 'running' || !this.effectsGain || document.hidden) return
    const now = ctx.currentTime
    // Avoid effects piling up during fast scrolling or oscillating chapter boundaries.
    if (now - this.lastCueAt < (kind === 'explode' || kind === 'assemble' ? 0.35 : 0.58)) return
    if (this.previousCue === kind && now - this.lastCueAt < 1.15) return
    this.lastCueAt = now
    this.previousCue = kind
    const spec = CUES[kind]
    const end = now + spec.seconds

    const tone = ctx.createOscillator()
    const harmonic = ctx.createOscillator()
    const voice = ctx.createGain()
    const shimmer = ctx.createGain()
    tone.type = spec.bright ? 'sine' : 'triangle'
    harmonic.type = 'sine'
    tone.frequency.setValueAtTime(spec.from, now)
    tone.frequency.exponentialRampToValueAtTime(Math.max(30, spec.to), end)
    harmonic.frequency.setValueAtTime(spec.from * 1.5, now)
    harmonic.frequency.exponentialRampToValueAtTime(Math.max(45, spec.to * 1.5), end)
    const attack = spec.bright ? 0.015 : 0.09
    voice.gain.setValueAtTime(0.0001, now)
    voice.gain.exponentialRampToValueAtTime(spec.volume, now + attack)
    voice.gain.exponentialRampToValueAtTime(0.0001, end)
    shimmer.gain.value = 0.08
    tone.connect(voice)
    harmonic.connect(shimmer)
    shimmer.connect(voice)
    voice.connect(this.effectsGain)
    tone.start(now)
    harmonic.start(now)
    tone.stop(end + 0.025)
    harmonic.stop(end + 0.025)
    tone.onended = () => {
      tone.disconnect()
      harmonic.disconnect()
      shimmer.disconnect()
      voice.disconnect()
    }

    if (spec.airy) {
      // A brief, filtered air movement accompanying large product movement.
      const duration = spec.seconds * 0.82
      const count = Math.round(duration * 12000)
      const buffer = ctx.createBuffer(1, count, 12000)
      const samples = buffer.getChannelData(0)
      let seed = Math.floor(spec.from * 181) >>> 0
      for (let i = 0; i < count; i++) {
        seed ^= seed << 13
        seed ^= seed >>> 17
        seed ^= seed << 5
        samples[i] = ((seed >>> 0) / 2147483648 - 1) * 0.18
      }
      const noise = ctx.createBufferSource()
      const eq = ctx.createBiquadFilter()
      const envelope = ctx.createGain()
      noise.buffer = buffer
      eq.type = 'bandpass'
      eq.frequency.setValueAtTime(kind === 'explode' ? 600 : 950, now)
      eq.frequency.exponentialRampToValueAtTime(kind === 'explode' ? 170 : 430, now + duration)
      eq.Q.value = 0.65
      envelope.gain.setValueAtTime(0.0001, now)
      envelope.gain.exponentialRampToValueAtTime(kind === 'explode' ? 0.36 : 0.22, now + duration * 0.24)
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration)
      noise.connect(eq)
      eq.connect(envelope)
      envelope.connect(this.effectsGain)
      noise.start(now)
      noise.stop(now + duration + 0.01)
      noise.onended = () => { noise.disconnect(); eq.disconnect(); envelope.disconnect() }
    }
  }

  async disable() {
    try { if (this.context?.state === 'running') await this.context.suspend() }
    catch { /* Audio was already suspended or output device changed. */ }
  }

  async dispose() {
    document.removeEventListener('visibilitychange', this.handleVisibility)
    try { this.scoreSource?.stop() } catch { /* Already stopped. */ }
    this.scoreSource?.disconnect()
    this.scoreGain?.disconnect()
    this.effectsGain?.disconnect()
    this.master?.disconnect()
    this.scoreSource = null
    this.scoreGain = null
    this.effectsGain = null
    this.master = null
    try { await this.context?.close() } catch { /* Context already closed. */ }
    this.context = null
  }
}
