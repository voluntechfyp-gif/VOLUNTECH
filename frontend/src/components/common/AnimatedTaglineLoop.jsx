import React, { useEffect, useState } from 'react';
import { cn } from '../../utils/cn';

const DEFAULT_TAGLINE_LINES = [
  'Uniting University Volunteers & Verified NGOs Across Pakistan',
  'AI-Matched Events • Live QR & GPS Attendance • Verified Transcripts',
];

/**
 * Sequentially reveals one tagline at a time (start -> complete -> exit)
 * and transitions smoothly to the next line in a continuous loop.
 */
export const AnimatedTaglineLoop = ({
  lines = DEFAULT_TAGLINE_LINES,
  intervalMs = 1900,
  className = '',
  textClassName = '',
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [phase, setPhase] = useState('enter'); // 'enter' | 'exit'

  useEffect(() => {
    if (!Array.isArray(lines) || lines.length === 0) return undefined;

    const exitDelay = Math.max(900, intervalMs - 340);
    const exitTimer = setTimeout(() => {
      setPhase('exit');
    }, exitDelay);

    const nextTimer = setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % lines.length);
      setPhase('enter');
    }, intervalMs);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(nextTimer);
    };
  }, [activeIndex, intervalMs, lines]);

  const currentText = lines[activeIndex] || '';

  return (
    <div className={cn('relative min-h-[3.25rem] flex flex-col justify-center', className)}>
      <div
        key={`${activeIndex}-${phase}`}
        className={cn(
          'transition-all duration-300 ease-out',
          phase === 'enter'
            ? 'animate-tagline-in opacity-100 translate-y-0'
            : 'opacity-0 -translate-y-2'
        )}
      >
        <p className={cn('text-sm sm:text-base font-semibold text-slate-100 leading-snug', textClassName)}>
          {currentText}
        </p>
        <span
          aria-hidden="true"
          style={{ animationDuration: `${Math.max(800, intervalMs - 320)}ms` }}
          className="mt-2 block h-[2px] w-full max-w-[220px] rounded-full bg-gradient-to-r from-sky-400 via-brand-400 to-transparent animate-line-sweep origin-left"
        />
      </div>
    </div>
  );
};

export default AnimatedTaglineLoop;
