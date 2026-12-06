import React from 'react';

export default function AccountProfile({ profile, title, label, pending, onSave }) {
  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    onSave({
      display_name: fields.get('display_name'),
      contact_phone: fields.get('contact_phone').trim() || null,
    });
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">HESAP BİLGİLERİ</p><h1>{title}</h1></div></div>
    <div className="profile-layout">
      <form className="profile-form account-form" onSubmit={submit}>
        <section className="form-section">
          <div className="form-section-title"><div><h2>Profil bilgileri</h2></div></div>
          <label>{label}<input name="display_name" autoComplete="organization" required maxLength={120} defaultValue={profile.display_name} /></label>
          <label>İletişim telefonu <small>(isteğe bağlı)</small><input name="contact_phone" type="tel" autoComplete="tel" minLength={7} maxLength={32} defaultValue={profile.contact_phone || ''} /></label>
        </section>
        <div className="form-actions">
          <button className="button button-primary" disabled={pending} type="submit">Değişiklikleri kaydet</button>
        </div>
      </form>
    </div>
  </>;
}
