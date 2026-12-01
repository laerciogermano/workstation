let audio: AudioContext | null = null

/** Um estalo curto de ruído agudo. */
function click(context: AudioContext, at: number, volume: number) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.05), context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 4
  const source = context.createBufferSource()
  source.buffer = buffer
  const filter = context.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = 1200
  const gain = context.createGain()
  gain.gain.value = volume
  source.connect(filter).connect(gain).connect(context.destination)
  source.start(at)
}

/**
 * Som de tirar foto: dois estalos feitos no aparelho, sem arquivo.
 * Chame dentro do toque: o iOS só libera o áudio assim.
 */
export function playShutter() {
  if (!window.AudioContext) return
  try {
    audio ??= new AudioContext()
    void audio.resume()
    click(audio, audio.currentTime, 0.9)
    click(audio, audio.currentTime + 0.09, 0.6)
  } catch {
    // sem áudio, a denúncia segue
  }
}
