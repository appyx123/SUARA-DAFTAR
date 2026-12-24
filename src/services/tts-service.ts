export function speakText(
  text: string,
  options: { rate?: number; mute?: boolean; onEnd?: () => void } = {}
) {
  if (typeof window === "undefined") {
    options.onEnd?.();
    return;
  }
  if (options.mute || !("speechSynthesis" in window)) {
    if (options.onEnd) setTimeout(options.onEnd, 50);
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "id-ID";
    utterance.rate = options.rate ?? 0.85;
    if (options.onEnd) {
      utterance.onend = () => options.onEnd?.();
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    options.onEnd?.();
  }
}

export function playEmergencyAlarm() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Two short high-contrast alert tones
    [0, 0.25].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now + offset);
      gain.gain.setValueAtTime(0.18, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.22);
    });
  } catch {
    // AudioContext may be blocked before user gesture
  }
}
