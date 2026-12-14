import React, { useState } from 'react';
import { Zap, Mail, Lock, User, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button, Input, Card, Alert } from '../components/ui';
import './AuthPage.css';

function AuthPage() {
  const { login, register } = useApp();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isRegister = mode === 'register';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (!password || (isRegister && password.length < 8)) {
      setError(
        isRegister
          ? 'Password must be at least 8 characters.'
          : 'Please enter your password.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: name.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <Card className="auth-card">
        <div className="auth-brand">
          <div className="auth-brand-mark" aria-hidden="true">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="auth-title">FocusFlow</h1>
            <p className="auth-subtitle">
              {isRegister
                ? 'Create your workspace account'
                : 'Sign in to your productivity workspace'}
            </p>
          </div>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`auth-tab ${!isRegister ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`auth-tab ${isRegister ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Create Account
          </button>
        </div>

        {error && (
          <Alert variant="error" icon={<AlertCircle size={16} />}>
            {error}
          </Alert>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isRegister && (
            <Input
              label="Full Name"
              icon={<User size={15} />}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Johnson"
              autoComplete="name"
            />
          )}

          <Input
            label="Email Address"
            type="email"
            required
            icon={<Mail size={15} />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@example.com"
            autoComplete="email"
          />

          <Input
            label="Password"
            type="password"
            required
            icon={<Lock size={15} />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isRegister ? 'Minimum 8 characters' : 'Enter your password'}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            className="auth-submit-btn"
          >
            {isRegister ? 'Create Account' : 'Sign In'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export default AuthPage;
