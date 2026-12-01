// Audible Voice & Chime Announcer using Web Speech API + Web Audio API

let audioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playArenaChime(kind: 'join' | 'leave' | 'start' | 'winner') {
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes =
    kind === 'join'
      ? [523.25, 659.25] // C5 -> E5 upbeat
      : kind === 'leave'
        ? [440, 329.63] // A4 -> E4 soft drop
        : kind === 'start'
          ? [523.25, 659.25, 783.99] // C5 E5 G5
          : [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6 fanfare

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'winner' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.09);
    gain.gain.setValueAtTime(0.001, now + idx * 0.09);
    gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.09 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.09);
    osc.stop(now + idx * 0.09 + 0.3);
  });
}

export function speakAnnouncement(text: string, enabled: boolean, priority: 'normal' | 'high' = 'normal') {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    if (priority === 'high') {
      synth.cancel();
    } else if (synth.pending && synth.speaking) {
      // Keep queue crisp so rapid joins do not create long stale backlogs
      synth.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.03;
    utterance.pitch = 1.05;
    utterance.volume = 1.0;
    synth.speak(utterance);
  } catch {
    // Ignore browser speech synthesis blocks silently
  }
}

export function announceJoin(nickname: string, characterName: string, enabled: boolean) {
  if (!enabled) return;
  playArenaChime('join');
  speakAnnouncement(`${nickname} joined the quiz as ${characterName}!`, true);
}

export function announceLeave(nickname: string, enabled: boolean) {
  if (!enabled) return;
  playArenaChime('leave');
  speakAnnouncement(`${nickname} has left the quiz.`, true);
}

export function announceWinner(
  winnerName: string,
  points: number,
  accuracyPct: number,
  runnerUpName: string | undefined,
  enabled: boolean
) {
  if (!enabled) return;
  playArenaChime('winner');
  const runnerPart = runnerUpName ? ` Runner up is ${runnerUpName}.` : '';
  speakAnnouncement(
    `The battle is over! Congratulations to our winner, ${winnerName}, scoring ${points} points with ${accuracyPct} percent accuracy!${runnerPart}`,
    true,
    'high'
  );
}
