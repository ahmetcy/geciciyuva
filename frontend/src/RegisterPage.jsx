import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { auth } from './api';

export default function RegisterPage() {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => { document.title = 'GeçiciYuva · Hane hesabı oluştur'; }, []);

  async function register(event) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    const password = fields.get('password');
    if (password !== fields.get('confirmation')) {
      setError('Parolalar birbiriyle eşleşmiyor.');
      return;
    }

    setPending(true);
    setError('');
    try {
      await auth.register({
        username: fields.get('username'),
        password,
        display_name: fields.get('display_name'),
        current_location: fields.get('current_location'),
        household_size: Number(fields.get('household_size')),
        household_type: fields.get('household_type'),
        monthly_budget: Number(fields.get('monthly_budget')),
      });
    } catch (problem) {
      setError(problem.message);
    } finally {
      setPending(false);
    }
  }

  return <main className="login-page">
    <form className="profile-form account-form login-form register-form" onSubmit={register}>
      <section className="form-section">
        <div className="login-heading">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <div><h1>Hane hesabı oluştur</h1><p>Geçici konut aramanız için hane profilinizi başlatın.</p></div>
        </div>
        {error && <p className="form-alert" role="alert">{error}</p>}
        <div className="form-row">
          <label>Ad ve soyad<input name="display_name" autoComplete="name" required maxLength={120} /></label>
          <label>Kullanıcı adı<input name="username" autoComplete="username" autoCapitalize="none" required minLength={3} maxLength={32} pattern="[A-Za-z0-9._\-]+" aria-describedby="username-hint" /><small id="username-hint" className="help-text">3–32 karakter, İngilizce harf, rakam, nokta, tire veya alt çizgi.</small></label>
        </div>
        <div className="form-row">
          <label>Parola<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} aria-describedby="password-hint" /><small id="password-hint" className="help-text">En az 12 karakter.</small></label>
          <label>Parolayı tekrar yazın<input name="confirmation" type="password" autoComplete="new-password" required maxLength={128} /></label>
        </div>
      </section>
      <section className="form-section">
        <div className="form-section-title"><div><h2>Hane bilgileri</h2></div></div>
        <label>Mevcut mahalle<input name="current_location" required maxLength={180} /></label>
        <div className="form-row">
          <label>Hanede yaşayan kişi sayısı<input name="household_size" type="number" min={1} max={100} defaultValue={1} required /></label>
          <label>Mevcut konuttaki durum<select name="household_type" defaultValue="tenant"><option value="tenant">Kiracı</option><option value="owner">Malik</option></select></label>
        </div>
        <label>Aylık kira bütçesi (TL)<input name="monthly_budget" type="number" min={1} max={100000000} step={1} required /></label>
        <button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Hesap oluşturuluyor…' : 'Hesabı oluştur'}</button>
        <Link className="auth-link" to="/giris">Girişe dön</Link>
      </section>
    </form>
  </main>;
}
