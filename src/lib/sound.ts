import type { Phase } from './engine'

let ctx: AudioContext | null = null

/** 브라우저는 사용자가 누른 순간에만 소리를 열어 준다. */
export function openSound() {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
  } catch { ctx = null }
}

function note(freq: number, delay: number, length: number, level = 0.05) {
  if (!ctx || ctx.state !== 'running') return
  const t = ctx.currentTime + delay
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(level, t + 0.03)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  gain.connect(ctx.destination)
  for (const [ratio, amount] of [[1, 1], [2, 0.18]] as const) {
    const osc = ctx.createOscillator()
    const part = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq * ratio
    part.gain.value = amount
    osc.connect(part).connect(gain)
    osc.start(t)
    osc.stop(t + length + 0.05)
  }
}

export function chime(phase: Phase | 'done') {
  if (phase === 'hold') note(523.25, 0, 1.1)
  else if (phase === 'return') note(392, 0, 1.1)
  else if (phase === 'next' || phase === 'switch') { note(392, 0, 0.9); note(493.88, 0.16, 1.1) }
  else if (phase === 'done') { note(392, 0, 1.2); note(493.88, 0.18, 1.2); note(587.33, 0.36, 1.8) }
}
