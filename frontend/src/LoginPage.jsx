import React, { useState } from 'react';
import { Link } from 'react-router';
import { auth } from './api';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function signIn(event) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setError('');
    try {
      await auth.login({ username, password: fields.get('password') });
    } catch (problem) {
      setError(problem.message);
    } finally {
      setPending(false);
    }
  }

  return <main className="login-page">
    <form className="profile-form account-form login-form" onSubmit={signIn}>
      <section className="form-section">
        <div className="login-heading"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span><div><h1>GeçiciYuva</h1><p>Hesabınıza giriş yapın</p></div></div>
        {error && <p className="form-alert" role="alert">{error}</p>}
        <label>Kullanıcı adı<input name="username" autoComplete="username" required maxLength={120} value={username} onChange={(event) => setUsername(event.target.value)} /></label>
        <label>Parola<input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
        <button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Giriş yapılıyor…' : 'Giriş yap'}</button>
        <Link className="auth-link" to="/kayit">Hane hesabı oluştur</Link>
      </section>
      <section className="form-section demo-shortcuts">
        <p>Demo hesapları</p>
        <div>{[['hane', 'Hane'], ['konut', 'Konut sahibi'], ['nakliye', 'Nakliye'], ['belediye', 'Belediye']].map(([id, label]) => (
          <button type="button" className="button button-secondary" key={id} onClick={() => setUsername(id)}>{label}</button>
        ))}</div>
      </section>
    </form>
  </main>;
}
