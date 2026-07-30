"use client"

import { toast } from "sonner"

type NotifyTone = "success" | "error" | "info"

let audioContext: AudioContext | null = null

function getAudioContext() {
  if (typeof window === "undefined") return null

  const AudioContextConstructor =
    window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext

  if (!AudioContextConstructor) return null
  if (!audioContext) audioContext = new AudioContextConstructor()

  if (audioContext.state === "suspended") {
    void audioContext.resume()
  }

  return audioContext
}

function playTone(
  context: AudioContext,
  frequency: number,
  startAt: number,
  duration: number,
  volume: number,
  wave: OscillatorType
) {
  const oscillator = context.createOscillator()
  const gainNode = context.createGain()

  oscillator.type = wave
  oscillator.frequency.setValueAtTime(frequency, startAt)

  gainNode.gain.setValueAtTime(0.0001, startAt)
  gainNode.gain.exponentialRampToValueAtTime(volume, startAt + 0.01)
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)

  oscillator.connect(gainNode)
  gainNode.connect(context.destination)

  oscillator.start(startAt)
  oscillator.stop(startAt + duration + 0.03)
}

function playNotifySound(kind: NotifyTone) {
  try {
    const context = getAudioContext()
    if (!context) return

    const t = context.currentTime + 0.01

    if (kind === "success") {
      playTone(context, 720, t, 0.09, 0.03, "sine")
      playTone(context, 980, t + 0.1, 0.11, 0.03, "sine")
      return
    }

    if (kind === "error") {
      playTone(context, 320, t, 0.12, 0.032, "triangle")
      playTone(context, 240, t + 0.14, 0.14, 0.032, "triangle")
      return
    }

    playTone(context, 560, t, 0.11, 0.028, "sine")
  } catch {
    // Ignore audio failures; toast still appears.
  }
}

export const notify = {
  success(message: string) {
    playNotifySound("success")
    return toast.success(message)
  },
  error(message: string) {
    playNotifySound("error")
    return toast.error(message)
  },
  info(message: string) {
    playNotifySound("info")
    return toast.info(message)
  },
}

