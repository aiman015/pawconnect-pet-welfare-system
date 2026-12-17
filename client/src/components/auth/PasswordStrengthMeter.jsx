import { Check, Circle } from 'lucide-react';
import { getPasswordStrength } from '../../utils/validators';
import { cn } from '../../utils/cn';

const PasswordStrengthMeter = ({ password = '' }) => {
  const { checks, score, label, percent } = getPasswordStrength(password);

  const barColor =
    score <= 1
      ? 'bg-danger'
      : score === 2
      ? 'bg-accent-500'
      : score === 3
      ? 'bg-info'
      : 'bg-success-700';

  const textColor =
    score <= 1
      ? 'text-danger'
      : score === 2
      ? 'text-ink-900'
      : score === 3
      ? 'text-ink-900'
      : 'text-success-700';

  const rules = [
    { key: 'minLength', label: '8+ chars', ok: checks.minLength },
    { key: 'hasUpper', label: 'Uppercase', ok: checks.hasUpper },
    { key: 'hasLower', label: 'Lowercase', ok: checks.hasLower },
    { key: 'hasNumber', label: 'Number', ok: checks.hasNumber },
  ];

  return (
    <div className="mt-2 rounded-xl border border-ink-700/10 bg-surface-2/50 p-3">
      <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
        <span className="text-ink-700">Password Strength</span>
        <span className={textColor}>{label}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-ivory">
        <div
          style={{ width: `${percent}%` }}
          className={cn(
            'h-full rounded-full transition-all duration-300',
            barColor
          )}
        />
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {rules.map((rule) => (
          <div
            key={rule.key}
            className={cn(
              'flex items-center gap-1 text-[11px] font-bold transition-colors',
              rule.ok ? 'text-success-700' : 'text-ink-700/70'
            )}
          >
            {rule.ok ? (
              <Check className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Circle className="h-3 w-3 shrink-0" />
            )}
            <span>{rule.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PasswordStrengthMeter;

