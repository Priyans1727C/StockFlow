import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthModal from '../../components/AuthModal';
import api from '../../services/api';

const MODES = {
  LOGIN: 'login',
  REGISTER: 'register',
  FORGOT: 'forgot',
  RESET: 'reset',
};

export default function UserAuth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState(MODES.LOGIN);
  const [form, setForm] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    token: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
    setSuccess('');
  };

  const handleLogin = async e => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login/', {
        email: form.email,
        password: form.password,
      });
      localStorage.setItem('access', res.data.access);
      localStorage.setItem('refresh', res.data.refresh);
      setSuccess('Login successful!');
      setTimeout(() => {
        navigate('/');
      }, 600);
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async e => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (form.password !== form.confirmPassword) {
        setError('Passwords do not match');
        setLoading(false);
        return;
      }
      await api.post('/auth/register/', {
        email: form.email,
        password: form.password,
      });
      setSuccess('Registration successful! Please check your email to verify your account.');
      setMode(MODES.LOGIN);
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async e => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/password/reset/', { email: form.email });
      setSuccess('Password reset email sent!');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async e => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/password/reset/confirm/', {
        email: form.email,
        token: form.token,
        password: form.password,
      });
      setSuccess('Password reset successful!');
      setMode(MODES.LOGIN);
    } catch (err) {
      setError(err.response?.data?.detail || 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 backdrop-blur-sm">
      <div className="relative w-full max-w-md mt-16 rounded-2xl shadow-2xl bg-gradient-to-br from-white/90 to-slate-100/90 border border-slate-200">
        <div className="px-8 py-10">
          <h2 className="text-3xl font-extrabold mb-6 text-center text-slate-800 tracking-tight drop-shadow-sm">
            {mode === MODES.LOGIN && 'Sign In'}
            {mode === MODES.REGISTER && 'Create Account'}
            {mode === MODES.FORGOT && 'Forgot Password'}
            {mode === MODES.RESET && 'Reset Password'}
          </h2>
          {error && <div className="mb-4 text-red-600 text-center font-medium">{error}</div>}
          {success && <div className="mb-4 text-green-600 text-center font-medium">{success}</div>}
          {mode === MODES.LOGIN && (
            <form onSubmit={handleLogin} className="space-y-4">
              <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white/80 text-slate-800 placeholder-slate-400 shadow-sm transition" required />
              <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white/80 text-slate-800 placeholder-slate-400 shadow-sm transition" required />
              <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow transition disabled:opacity-60" disabled={loading}>{loading ? 'Logging in...' : 'Sign In'}</button>
              <div className="flex justify-between mt-2 text-sm">
                <button type="button" className="text-blue-600 hover:underline" onClick={() => setMode(MODES.FORGOT)}>Forgot password?</button>
                <button type="button" className="text-blue-600 hover:underline" onClick={() => setMode(MODES.REGISTER)}>Create account</button>
              </div>
            </form>
          )}
          {mode === MODES.REGISTER && (
            <form onSubmit={handleRegister} className="space-y-4">
              <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white/80 text-slate-800 placeholder-slate-400 shadow-sm transition" required />
              <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white/80 text-slate-800 placeholder-slate-400 shadow-sm transition" required />
              <input name="confirmPassword" type="password" placeholder="Confirm Password" value={form.confirmPassword} onChange={handleChange} className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white/80 text-slate-800 placeholder-slate-400 shadow-sm transition" required />
              <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow transition disabled:opacity-60" disabled={loading}>{loading ? 'Registering...' : 'Register'}</button>
              <div className="flex justify-between mt-2 text-sm">
                <button type="button" className="text-blue-600 hover:underline" onClick={() => setMode(MODES.LOGIN)}>Back to Sign In</button>
              </div>
            </form>
          )}
          {mode === MODES.FORGOT && (
            <form onSubmit={handleForgot} className="space-y-4">
              <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white/80 text-slate-800 placeholder-slate-400 shadow-sm transition" required />
              <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow transition disabled:opacity-60" disabled={loading}>{loading ? 'Sending...' : 'Send Reset Email'}</button>
              <div className="flex justify-between mt-2 text-sm">
                <button type="button" className="text-blue-600 hover:underline" onClick={() => setMode(MODES.LOGIN)}>Back to Sign In</button>
              </div>
            </form>
          )}
          {mode === MODES.RESET && (
            <form onSubmit={handleReset} className="space-y-4">
              <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white/80 text-slate-800 placeholder-slate-400 shadow-sm transition" required />
              <input name="token" type="text" placeholder="Reset Token" value={form.token} onChange={handleChange} className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white/80 text-slate-800 placeholder-slate-400 shadow-sm transition" required />
              <input name="password" type="password" placeholder="New Password" value={form.password} onChange={handleChange} className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white/80 text-slate-800 placeholder-slate-400 shadow-sm transition" required />
              <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow transition disabled:opacity-60" disabled={loading}>{loading ? 'Resetting...' : 'Reset Password'}</button>
              <div className="flex justify-between mt-2 text-sm">
                <button type="button" className="text-blue-600 hover:underline" onClick={() => setMode(MODES.LOGIN)}>Back to Sign In</button>
              </div>
            </form>
          )}
          <div className="mt-8 text-center text-xs text-slate-400">
            <button onClick={handleLogout} className="text-red-500 hover:underline">Logout</button>
          </div>
        </div>
      </div>
    </div>
  );
}
