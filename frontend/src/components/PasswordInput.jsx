/**
 * PasswordInput.jsx - PASSWORD BOX WITH A SHOW / HIDE EYE
 *
 * Use it instead of <input type="password">. Takes the same props (value, onChange, placeholder,
 * autoComplete, minLength, required ...). The eye button shows the password; it hides itself again
 * after 15 seconds. Styles are in styles/widgets.css (classes start with pw-).
 */
import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { inputCls } from './styles';
import '../styles/widgets.css';

export default function PasswordInput({ className = '', ...props }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!show) return undefined;
    const t = setTimeout(() => setShow(false), 15000);
    return () => clearTimeout(t);
  }, [show]);
  const label = show ? 'Hide password' : 'Show password';
  return (
    <div className="pw-wrap">
      <input {...props} className={(className || inputCls) + ' pw-input'} type={show ? 'text' : 'password'} />
      <button
        type="button" className="pw-eye" onClick={() => setShow((s) => !s)} onMouseDown={(e) => e.preventDefault()}
        aria-label={label} aria-pressed={show} title={label}
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
