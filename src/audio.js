export function createChime(window) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let context = null;

  function unlock() {
    if (!AudioCtx) return false;
    if (!context) context = new AudioCtx();
    if (context.state === 'suspended') context.resume();
    return true;
  }

  function tick() {
    if (!context) return;
    const now = context.currentTime;
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.frequency.value = 540;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    tone.connect(gain);
    gain.connect(context.destination);
    tone.start(now);
    tone.stop(now + 0.1);
  }

  return { unlock, tick };
}
