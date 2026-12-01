import React, { useRef, useEffect } from 'react';

/**
 * 6-Digit OTP Input Component
 * Supports auto-focus, backspace navigation, arrow navigation, and clipboard paste
 */
export const OtpInput = ({
  value = '',
  onChange,
  disabled = false,
  length = 6,
}) => {
  const inputRefs = useRef([]);

  // Ensure digits array is always length long
  const digits = Array.from({ length }, (_, i) => value[i] || '');

  useEffect(() => {
    // Focus first empty box or first input on mount
    const firstEmptyIndex = digits.findIndex((d) => !d);
    const indexToFocus = firstEmptyIndex === -1 ? 0 : firstEmptyIndex;
    if (inputRefs.current[indexToFocus] && !disabled) {
      inputRefs.current[indexToFocus].focus();
    }
  }, []);

  const handleChange = (index, e) => {
    const val = e.target.value;
    // Extract only digits
    const cleaned = val.replace(/\D/g, '');

    if (!cleaned) {
      // Empty
      const newDigits = [...digits];
      newDigits[index] = '';
      onChange(newDigits.join(''));
      return;
    }

    if (cleaned.length > 1) {
      // User pasted or typed multiple digits
      handlePasteData(cleaned, index);
      return;
    }

    // Single digit entry
    const newDigits = [...digits];
    newDigits[index] = cleaned[0];
    const newValue = newDigits.join('');
    onChange(newValue);

    // Auto-advance to next input
    if (index < length - 1 && inputRefs.current[index + 1]) {
      inputRefs.current[index + 1].focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0 && inputRefs.current[index - 1]) {
        // Current is empty, backspace moves focus to previous and clears it
        inputRefs.current[index - 1].focus();
        const newDigits = [...digits];
        newDigits[index - 1] = '';
        onChange(newDigits.join(''));
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePasteData = (pastedText, startIndex = 0) => {
    const cleaned = pastedText.replace(/\D/g, '').slice(0, length);
    if (!cleaned) return;

    const newDigits = [...digits];
    for (let i = 0; i < cleaned.length; i++) {
      if (startIndex + i < length) {
        newDigits[startIndex + i] = cleaned[i];
      }
    }

    onChange(newDigits.join(''));

    // Focus box after last filled digit
    const nextIndex = Math.min(startIndex + cleaned.length, length - 1);
    if (inputRefs.current[nextIndex]) {
      inputRefs.current[nextIndex].focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text');
    handlePasteData(pasted, 0);
  };

  return (
    <div className="flex items-center justify-between gap-2 sm:gap-3 w-full" onPaste={handlePaste}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => (inputRefs.current[index] = el)}
          type="text"
          inputMode="numeric"
          pattern="\d*"
          maxLength={length}
          value={digit}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          disabled={disabled}
          className={`w-11 sm:w-14 h-12 sm:h-14 text-center font-extrabold text-lg sm:text-2xl rounded-2xl border-2 transition-all duration-150 focus:outline-none select-all ${
            digit
              ? 'border-brand-600 bg-brand-50/40 text-brand-700 shadow-sm'
              : 'border-surface-200 bg-surface-50/70 text-surface-900 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        />
      ))}
    </div>
  );
};
