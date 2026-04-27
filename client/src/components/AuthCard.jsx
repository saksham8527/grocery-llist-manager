import { useState } from 'react';
import { api, getErrorMessage } from '../api/client.js';

export default function AuthCard({ onAuth }) {
  const [mode, setMode] = useState('register');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const payload = isRegister ? form : { email: form.email, password: form.password };
      const { data } = await api.post(endpoint, payload);
      onAuth(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-card">
      <p className="eyebrow">Shared household planning</p>
      <h1>Shop from one living grocery list.</h1>
      <p className="hero-copy">
        Add snacks from the couch, tick off milk at the store, and keep every family member in sync
        without the usual "wait, who bought eggs?" chaos.
      </p>

      <form onSubmit={submit} className="auth-form">
        <div className="mode-switch">
          <button type="button" className={isRegister ? 'active' : ''} onClick={() => setMode('register')}>
            Register
          </button>
          <button type="button" className={!isRegister ? 'active' : ''} onClick={() => setMode('login')}>
            Login
          </button>
        </div>

        {isRegister && (
          <label>
            Name
            <input name="name" value={form.name} onChange={updateField} placeholder="Asha Kumar" required />
          </label>
        )}

        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={updateField} placeholder="asha@example.com" required />
        </label>

        <label>
          Password
          <input
            name="password"
            type="password"
            minLength="6"
            value={form.password}
            onChange={updateField}
            placeholder="At least 6 characters"
            required
          />
        </label>

        {error && <p className="error-message">{error}</p>}

        <button className="primary-btn" type="submit" disabled={loading}>
          {loading ? 'Working...' : isRegister ? 'Create account' : 'Enter list'}
        </button>
      </form>
    </section>
  );
}
