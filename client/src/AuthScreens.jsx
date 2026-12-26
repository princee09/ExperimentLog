import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, FlaskConical, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from './authState.js';
import { getErrorMessage } from './api.js';

export function AuthScreen({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (isRegister && form.password !== form.confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    setIsSubmitting(true);
    try {
      const user = isRegister
        ? await register({ name: form.name, email: form.email, password: form.password })
        : await login({ email: form.email, password: form.password });
      navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to sign in.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link className="brand brand-auth" to="/login" aria-label="ExperimentLog home">
          <span className="brand-mark"><FlaskConical size={19} strokeWidth={2.2} /></span>
          <span>Experiment<span className="brand-light">Log</span></span>
        </Link>
        <div className="auth-heading">
          <p className="eyebrow">RESEARCH WORKSPACE</p>
          <h1 id="auth-title">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
          <p>{isRegister ? 'Keep every experiment organized and ready to compare.' : 'Sign in to continue your research.'}</p>
        </div>
        <form className="auth-form" onSubmit={submit}>
          {isRegister && (
            <label className="field-label">
              Full name
              <span className="input-wrap"><UserRound size={17} /><input name="name" autoComplete="name" value={form.name} onChange={update} maxLength={100} required /></span>
            </label>
          )}
          <label className="field-label">
            Email address
            <span className="input-wrap"><Mail size={17} /><input name="email" type="email" autoComplete="email" value={form.email} onChange={update} required /></span>
          </label>
          <label className="field-label">
            Password
            <span className="input-wrap"><LockKeyhole size={17} /><input name="password" type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={update} minLength={8} required /><button className="icon-button password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>
          </label>
          {isRegister && (
            <label className="field-label">
              Confirm password
              <span className="input-wrap"><LockKeyhole size={17} /><input name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={form.confirmPassword} onChange={update} minLength={8} required /></span>
            </label>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={17} />
          </button>
        </form>
        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : 'New to ExperimentLog?'}{' '}
          <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link>
        </p>
        <p className="auth-note">Your workspace is private to your account.</p>
      </section>
      <aside className="auth-aside" aria-hidden="true">
        <div className="aside-content">
          <span className="aside-kicker">One place for your research</span>
          <h2>Make your experiments easier to track and compare.</h2>
          <p>Record configurations, monitor results, and keep your research moving.</p>
          <div className="aside-lines"><span /><span /><span /></div>
        </div>
        <span className="aside-index">EXPERIMENTLOG · RESEARCH OPERATIONS</span>
      </aside>
    </main>
  );
}
