import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export default function Input({
  label,
  id,
  error,
  type = 'text',
  hint,
  ...props
}) {
  const [visible, setVisible] = useState(false);
  const password = type === 'password';
  const inputType = password && visible ? 'text' : type;

  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input
          id={id}
          className={`text-input${error ? ' text-input-error' : ''}`}
          type={inputType}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          {...props}
        />
        {password && (
          <button
            className="password-toggle"
            type="button"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
      {!error && hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}
