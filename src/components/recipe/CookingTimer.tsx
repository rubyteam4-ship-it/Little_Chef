import React, { useEffect, useRef, useState } from 'react';
import { BellRing, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface CookingTimerProps {
  externalMinutes?: { minutes: number; nonce: number } | null;
}

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.7);
  } catch {
    // Ignore if audio context blocked
  }
}

export const CookingTimer: React.FC<CookingTimerProps> = ({ externalMinutes }) => {
  const { t } = useLanguage();
  const [secondsLeft, setSecondsLeft] = useState(10 * 60);
  const [initialSeconds, setInitialSeconds] = useState(10 * 60);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (externalMinutes && externalMinutes.minutes > 0) {
      const secs = externalMinutes.minutes * 60;
      setInitialSeconds(secs);
      setSecondsLeft(secs);
      setFinished(false);
      setRunning(true);
    }
  }, [externalMinutes]);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setFinished(true);
          playBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [running]);

  const setPreset = (mins: number) => {
    const secs = mins * 60;
    setRunning(false);
    setFinished(false);
    setInitialSeconds(secs);
    setSecondsLeft(secs);
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const progress = initialSeconds > 0 ? ((initialSeconds - secondsLeft) / initialSeconds) * 100 : 0;

  return (
    <div
      className={`rounded-3xl border p-5 transition-colors ${
        finished
          ? 'bg-[#E06D3B]/15 border-[#E06D3B]'
          : 'bg-[#F6F0E6] border-[#E2D6C3]'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#241E1A]">
          <Timer className="w-4 h-4 text-[#E06D3B]" />
          <span>{t.recipe.timerTitle}</span>
        </div>
        {finished && (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#C85A28] animate-pulse">
            <BellRing className="w-3.5 h-3.5" />
            {t.recipe.timerDone}
          </span>
        )}
      </div>

      <div className="text-center py-3">
        <div className="font-mono text-4xl font-bold tracking-wider text-[#241E1A]">{formatted}</div>
        <div className="w-full h-1.5 bg-[#E2D6C3] rounded-full overflow-hidden mt-3">
          <div
            className="h-full bg-[#E06D3B] transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5 my-3">
        {[5, 10, 15, 25, 45].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setPreset(m)}
            className="px-2.5 py-1 rounded-full bg-[#FDFBF7] hover:bg-[#EFE8DC] border border-[#E2D6C3] text-xs font-semibold text-[#64584E] cursor-pointer"
          >
            {m}m
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            if (secondsLeft === 0) setSecondsLeft(initialSeconds);
            setFinished(false);
            setRunning((r) => !r);
          }}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#241E1A] hover:bg-[#E06D3B] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{running ? t.recipe.pauseTimer : t.recipe.startTimer}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setFinished(false);
            setSecondsLeft(initialSeconds);
          }}
          className="px-4 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E2D6C3] hover:border-[#241E1A] text-xs font-semibold text-[#241E1A] inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t.recipe.resetTimer}</span>
        </button>
      </div>
    </div>
  );
};
