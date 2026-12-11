import { ArrowLeft, ArrowRight, Check, Leaf, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import useAuth from '../hooks/useAuth';
import { validateLogin, validateRegistration } from '../utils/authValidation';

function AuthShell({ mode, children }) {
  const register = mode === 'register';
  return (
    <div className="auth-page">
      <div className="auth-art-panel">
        <Link className="brand auth-brand" to="/">
          <span className="brand-mark"><span /></span>
          <span>campus<span className="brand-light">loop</span></span>
        </Link>
        <div className="auth-art-content">
          <span className="auth-art-kicker"><Leaf size={15} /> Less spending. More sharing.</span>
          <h2>{register ? 'Your campus is full of good things.' : 'Good to have you back.'}</h2>
          <p>{register ? 'Make the most of what’s already around. Find, share and pass on campus essentials with people nearby.' : 'Pick up where you left off. There’s always something useful doing the rounds.'}</p>
          <div className="auth-checks">
            <span><Check size={15} /> Made for student budgets</span>
            <span><Check size={15} /> Useful things, closer to home</span>
            <span><Check size={15} /> A little less going to waste</span>
          </div>
        </div>
        <div className="auth-art-footer"><ShieldCheck size={16} /> Your campus community, in the loop.</div>
        <div className="auth-art-orbit orbit-one" /><div className="auth-art-orbit orbit-two" />
      </div>
      <div className="auth-form-panel">
        <Link className="auth-back-link" to="/"><ArrowLeft size={15} /> Back to CampusLoop</Link>
        <div className="auth-form-wrap">{children}</div>
        <p className="auth-legal"><LockKeyhole size={13} /> Your details stay yours. We never store your password in this browser.</p>
      </div>
    </div>
  );
}

function FormError({ children }) {
  return children ? <div className="form-error" role="alert">{children}</div> : null;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const change = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
    setErrors((current) => ({ ...current, [event.target.name]: '' }));
    setServerError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = validateLogin(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSubmitting(true);
    try {
      await login(values);
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (error) {
      setServerError(error.message);
      for (const fieldError of error.fieldErrors || []) {
        setErrors((current) => ({ ...current, [fieldError.field]: fieldError.message }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell mode="login">
      <span className="eyebrow">Welcome back</span>
      <h1>Log in to your loop.</h1>
      <p className="auth-subtitle">Good things are waiting on campus.</p>
      <form className="auth-form" onSubmit={submit} noValidate>
        <FormError>{serverError}</FormError>
        <Input id="email" label="Email address" name="email" type="email" autoComplete="email" required value={values.email} onChange={change} placeholder="you@university.edu" error={errors.email} />
        <Input id="password" label="Password" name="password" type="password" autoComplete="current-password" required value={values.password} onChange={change} placeholder="Your password" error={errors.password} />
        <Button className="auth-submit" type="submit" loading={submitting}>Log in <ArrowRight size={16} /></Button>
      </form>
      <p className="auth-switch">New to CampusLoop? <Link to="/register">Create an account <ArrowRight size={14} /></Link></p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '', campus: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const change = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
    setErrors((current) => ({ ...current, [event.target.name]: '' }));
    setServerError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = validateRegistration(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSubmitting(true);
    try {
      await register(values);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setServerError(error.message);
      for (const fieldError of error.fieldErrors || []) {
        setErrors((current) => ({ ...current, [fieldError.field]: fieldError.message }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell mode="register">
      <span className="eyebrow">A good place to start</span>
      <h1>Join your campus.</h1>
      <p className="auth-subtitle">One account. A lot of useful things.</p>
      <form className="auth-form register-form" onSubmit={submit} noValidate>
        <FormError>{serverError}</FormError>
        <Input id="name" label="Your name" name="name" autoComplete="name" required maxLength={80} value={values.name} onChange={change} placeholder="How should we call you?" error={errors.name} />
        <Input id="email" label="Email address" name="email" type="email" autoComplete="email" required value={values.email} onChange={change} placeholder="you@university.edu" error={errors.email} />
        <Input id="campus" label="Campus" name="campus" autoComplete="organization" required maxLength={120} value={values.campus} onChange={change} placeholder="Your university or campus" error={errors.campus} />
        <Input id="password" label="Create a password" name="password" type="password" autoComplete="new-password" required minLength={8} value={values.password} onChange={change} placeholder="At least 8 characters" hint="8 characters minimum · up to 72 bytes" error={errors.password} />
        <Button className="auth-submit" type="submit" loading={submitting}>Create my account <ArrowRight size={16} /></Button>
      </form>
      <p className="auth-switch">Already in the loop? <Link to="/login">Log in <ArrowRight size={14} /></Link></p>
    </AuthShell>
  );
}
