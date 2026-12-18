import React, { useState, useCallback } from 'react';
import { Mail, Lock, User, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button, Input, Modal, Alert } from '../components/ui';
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton';
import './AuthPage.css';

function AuthModal({ onClose }) {
  const { login, register, googleLogin } = useApp();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isRegister = mode === 'register';

  const handleGoogleCredential = useCallback(
    async (credential) => {
      setError('');
      setSubmitting(true);
      try {
        await googleLogin(credential);
      } catch (err) {
        setError(err.message || 'Google Sign-In failed.');
      } finally {
        setSubmitting(false);
      }
    },
    [googleLogin]
  );

  const handleGoogleError = useCallback((msg) => {
    setError(msg || 'Google Sign-In failed.');
  }, []);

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
    <Modal
      title={isRegister ? 'Create FocusFlow Account' : 'Sign In to FocusFlow'}
      size="sm"
      onClose={onClose}
    >
      <div className="auth-modal-body">
        <p className="auth-subtitle">
          {isRegister
            ? 'Sync your tasks, sessions, and progress across devices with MongoDB.'
            : 'Sign in to load your cloud-synced workspace.'}
        </p>

        <GoogleSignInButton
          onCredential={handleGoogleCredential}
          onError={handleGoogleError}
          disabled={submitting}
        />

        <div className="auth-divider">
          <span>or use email</span>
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

          <div className="form-actions">
            <Button variant="secondary" onClick={onClose}>
              Continue as Guest
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              {isRegister ? 'Create Account' : 'Sign In'}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

export default AuthModal;
