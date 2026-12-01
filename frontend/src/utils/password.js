/**
 * Calculates password strength and returns score & feedback rules
 */
export const calculatePasswordStrength = (password = '') => {
  const rules = [
    { label: 'At least 6 characters', valid: password.length >= 6 },
    { label: 'Contains a number (0-9)', valid: /\d/.test(password) },
    {
      label: 'Contains lowercase & uppercase letters',
      valid: /[a-z]/.test(password) && /[A-Z]/.test(password),
    },
    { label: 'Contains a special character', valid: /[^A-Za-z0-9]/.test(password) },
  ];

  const score = rules.filter((r) => r.valid).length;

  let label = 'Weak';
  let color = 'bg-rose-500';
  let textColor = 'text-rose-600';

  if (score === 2) {
    label = 'Fair';
    color = 'bg-amber-500';
    textColor = 'text-amber-600';
  } else if (score === 3) {
    label = 'Good';
    color = 'bg-blue-500';
    textColor = 'text-blue-600';
  } else if (score === 4) {
    label = 'Strong';
    color = 'bg-emerald-500';
    textColor = 'text-emerald-600';
  }

  return { score, rules, label, color, textColor };
};
