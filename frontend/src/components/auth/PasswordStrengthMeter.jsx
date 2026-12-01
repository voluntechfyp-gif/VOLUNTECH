import React from 'react';
import { Check, X } from 'lucide-react';
import { calculatePasswordStrength } from '../../utils/password';

export { calculatePasswordStrength };

export const PasswordStrengthMeter = ({ password = '', showRules = true }) => {
  if (!password) return null;

  const { score, rules, label, color, textColor } = calculatePasswordStrength(password);

  return (
    <div className="space-y-2 pt-1">
      {/* Strength Indicator Bars */}
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
              step <= score ? color : 'bg-surface-200'
            }`}
          />
        ))}
        <span className={`text-[11px] font-bold ml-1.5 ${textColor}`}>{label}</span>
      </div>

      {/* Detail Rules List */}
      {showRules && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
          {rules.map((rule, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-1.5 transition-colors ${
                rule.valid ? 'text-emerald-600' : 'text-surface-400'
              }`}
            >
              {rule.valid ? (
                <Check className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
              ) : (
                <X className="w-3.5 h-3.5 shrink-0 text-surface-300" />
              )}
              <span>{rule.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
