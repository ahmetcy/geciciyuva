import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import L from 'leaflet';
import { api, auth } from './api';
import { appRoutes, pageUrl } from './routes';
import AccountProfile from './AccountProfile';
import ConfirmDialog from './ConfirmDialog';
import Notifications from './Notifications';

const featureNames = {
  elevator: 'Asansör', ground_floor: 'Giriş katı', furnished: 'Eşyalı', balcony: 'Balkon', daylight: 'Doğal ışık',
};

const dateFormat = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' });

function formatDate(value) {
  return value ? dateFormat.format(new Date(value)) : 'Tarih girilmedi';
}

function listingView(listing) {
  return {
    ...listing,
    district: `${listing.neighborhood} · ${listing.district}`,
    available: formatDate(listing.available_from),
    features: listing.features.map((feature) => featureNames[feature]),
    statusType: listing.status,
    status: listing.status === 'published' ? 'Yayında' : 'Taslak',
    position: listing.latitude == null ? null : [listing.latitude, listing.longitude],
    color: '#227765',
  };
}

const money = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
  maximumFractionDigits: 0,
});

function createMarkerIcon(color, active = false) {
  return L.divIcon({
    className: 'map-marker-wrap',
    html: `<span class="map-marker ${active ? 'is-active' : ''}" style="--marker-color:${color}"><i></i></span>`,
    iconSize: [34, 42],
    iconAnchor: [17, 38],
    popupAnchor: [0, -34],
  });
}

function MapFocus({ property }) {
  const map = useMap();
  useEffect(() => {
    if (property) map.flyTo(property.position, 14, { duration: 0.45 });
  }, [map, property]);
  return null;
}

function PropertyMap({ properties, selectedId, onSelect }) {
  const mapped = properties.filter((property) => property.position);
  const selected = mapped.find((item) => item.id === selectedId);
  return (
    <div className="map-frame">
      <MapContainer center={[40.976, 29.075]} zoom={12} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {mapped.map((property) => (
          <Marker
            key={property.id}
            position={property.position}
            icon={createMarkerIcon(property.color, selectedId === property.id)}
            eventHandlers={{ click: () => onSelect(property.id) }}
          >
            <Popup>
              <strong>{property.title}</strong>
              <br />
              {money.format(property.rent)} / ay
            </Popup>
          </Marker>
        ))}
        <MapFocus property={selected} />
      </MapContainer>
      <div className="map-note"><span className="note-dot" /> {mapped.length ? 'Konumlar örnek amaçlı gösterilmiştir' : 'Sonuçların harita konumu girilmemiş'}</div>
      <div className="map-scale">Kadıköy, İstanbul</div>
    </div>
  );
}

function PropertyCard({ property, selected, onSelect, onDetails, favorite = false, onToggleFavorite }) {
  return (
    <article className={`property-card ${selected ? 'selected' : ''}`} onClick={() => onSelect(property.id)}>
      <div className="property-visual" aria-hidden="true">
        <div className="building-art"><span /><span /><span /><span /><span /><span /></div>
        <span className="property-type">Örnek ilan</span>
        {onToggleFavorite && <button className={`save-button ${favorite ? 'saved' : ''}`} aria-label={favorite ? 'Kaydedilenlerden çıkar' : 'İlanı kaydet'} aria-pressed={favorite} onClick={(event) => { event.stopPropagation(); onToggleFavorite(property.id); }}>{favorite ? '♥' : '♡'}</button>}
      </div>
      <div className="property-content">
        <div className="property-heading">
          <div><p className="eyebrow">{property.district}</p><h3>{property.title}</h3></div>
          <span className="score"><b>{property.score}</b><small>/100</small></span>
        </div>
        <div className="property-price">{money.format(property.rent)}<span> / ay</span></div>
        <div className="property-facts">
          <span>▦ {property.rooms}</span><span>◷ {property.commute} dk</span><span>⌂ {property.features[0] || 'Özellik girilmemiş'}</span>
        </div>
        <div className="property-availability"><span className="availability-dot" /> {property.available} itibarıyla müsait</div>
        <div className="property-card-footer">
          <span className="representative-label">Ulaşım süresi temsili</span>
          <button className="text-button" onClick={(event) => { event.stopPropagation(); onDetails(property); }}>Detayı gör <span>→</span></button>
        </div>
      </div>
    </article>
  );
}

function RecommendationPage({ properties, profile, selectedId, setSelectedId, onDetails }) {
  const [view, setView] = useState('list');
  const [maxRent, setMaxRent] = useState(String(profile.monthly_budget));
  const [maxTravel, setMaxTravel] = useState(String(profile.max_travel_minutes));
  const [sortBy, setSortBy] = useState('score');
  const [favorites, setFavorites] = useState([]);
  const [needsElevator, setNeedsElevator] = useState(false);
  const [groundFloor, setGroundFloor] = useState(false);
  const filtered = useMemo(() => {
    const results = properties.filter((property) => (!maxRent || property.rent <= Number(maxRent))
      && (!maxTravel || property.commute <= Number(maxTravel))
      && (!needsElevator || property.features.includes('Asansör'))
      && (!groundFloor || property.features.includes('Giriş katı')));
    return results.sort((a, b) => sortBy === 'rent' ? a.rent - b.rent : sortBy === 'commute' ? a.commute - b.commute : b.score - a.score);
  }, [properties, maxRent, maxTravel, sortBy, needsElevator, groundFloor]);

  return (
    <>
      <div className="page-heading recommendations-heading">
        <div><p className="eyebrow">SİZE ÖZEL</p><h1>Konut önerileri</h1><p className="page-subtitle">Hane profilinize göre sıralanmış seçenekler.</p></div>
        <div className="view-switch" role="group" aria-label="Görünüm seçimi">
          <button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}>☷ <span>Liste</span></button>
          <button className={view === 'map' ? 'active' : ''} onClick={() => setView('map')}>⌖ <span>Harita</span></button>
        </div>
      </div>
      <div className="recommendation-layout">
        <aside className="filter-panel">
          <div className="filter-heading"><h2>Filtreler</h2><button onClick={() => { setMaxRent(''); setMaxTravel(''); setNeedsElevator(false); setGroundFloor(false); }}>Temizle</button></div>
          <label className="field-label" htmlFor="rent-filter">Aylık kira üst sınırı</label>
          <div className="input-with-suffix"><input id="rent-filter" type="number" min="0" step="500" value={maxRent} onChange={(event) => setMaxRent(event.target.value)} /><span>TL</span></div>
          <label className="field-label" htmlFor="travel-filter">Ulaşım süresi üst sınırı</label>
          <div className="input-with-suffix"><input id="travel-filter" type="number" min="0" max="1440" value={maxTravel} onChange={(event) => setMaxTravel(event.target.value)} /><span>dk</span></div>
          <div className="filter-divider" />
          <p className="field-label">Erişilebilirlik</p>
          <label className="check-row"><input type="checkbox" checked={needsElevator} onChange={(event) => setNeedsElevator(event.target.checked)} /> <span>Asansör</span></label>
          <label className="check-row"><input type="checkbox" checked={groundFloor} onChange={(event) => setGroundFloor(event.target.checked)} /> <span>Giriş katı</span></label>
          <div className="filter-footnote">Sonuçlar, profilinizdeki koşullara göre güncellenir.</div>
        </aside>
        <section className={`results-area ${view === 'map' ? 'map-mode' : ''}`}>
          <div className="results-topline"><p><b>{filtered.length} konut</b> profil koşullarınızla eşleşiyor</p><label className="sort-label">Sırala<select className="sort-button" aria-label="Konut önerilerini sırala" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="score">En uygun eşleşme</option><option value="rent">En düşük kira</option><option value="commute">En kısa ulaşım</option></select></label></div>
          {filtered.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">⌕</div><h2>Bu koşullarda konut bulunamadı</h2><p>Kira, ulaşım veya konut özelliği filtrelerini değiştirmeyi deneyebilirsiniz.</p><button className="button button-secondary" onClick={() => { setMaxRent(''); setMaxTravel(''); setNeedsElevator(false); setGroundFloor(false); }}>Filtreleri temizle</button></div>
          ) : view === 'map' ? (
            <PropertyMap properties={filtered} selectedId={selectedId} onSelect={setSelectedId} />
          ) : (
            <div className="property-grid">{filtered.map((property) => <PropertyCard key={property.id} property={property} selected={selectedId === property.id} onSelect={setSelectedId} onDetails={onDetails} favorite={favorites.includes(property.id)} onToggleFavorite={(id) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])} />)}</div>
          )}
          {view === 'list' && filtered.length > 0 && <div className="map-preview"><div className="map-preview-copy"><span className="map-preview-icon">⌖</span><div><b>Haritada inceleyin</b><p>Önerilerin konumlarını birlikte görün.</p></div></div><button className="text-button" onClick={() => setView('map')}>Haritayı aç <span>→</span></button></div>}
        </section>
      </div>
    </>
  );
}

function ProfilePage({ profile, evacuation, pending, onSave }) {
  function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    onSave({
      display_name: values.get('display_name'),
      household_type: values.get('household_type'),
      household_size: Number(values.get('household_size')),
      monthly_budget: Number(values.get('monthly_budget')),
      current_location: values.get('current_location'),
      work_location: values.get('work_location') || null,
      school_location: values.get('school_location') || null,
      max_travel_minutes: Number(values.get('max_travel_minutes')),
      accessibility_needs: values.getAll('accessibility_needs'),
    });
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">HANE BİLGİLERİ</p><h1>Hane profilim</h1><p className="page-subtitle">Size uygun konutları bulabilmemiz için bilgilerinizi tamamlayın.</p></div></div>
    <div className="profile-layout">
      <form className="profile-form account-form" onSubmit={submit}>
        <section className="form-section">
          <div className="form-section-title"><span>01</span><div><h2>Hane bilgileri</h2><p>Hane yapısı ve özel ihtiyaçlar</p></div></div>
          <label>Ad ve soyad<input name="display_name" autoComplete="name" maxLength={120} required defaultValue={profile.display_name} /></label>
          <div className="form-row">
            <label>Hanede yaşayan kişi sayısı<input name="household_size" type="number" min="1" max="100" required defaultValue={profile.household_size} /></label>
            <label>Mevcut konuttaki durum<select name="household_type" defaultValue={profile.household_type}><option value="tenant">Kiracı</option><option value="owner">Malik</option></select></label>
          </div>
          <fieldset className="accessibility-options"><legend>Erişilebilirlik ihtiyaçları</legend><div className="accessibility-grid">
            <label className="accessibility-option"><input type="checkbox" name="accessibility_needs" value="elevator" defaultChecked={profile.accessibility_needs.includes('elevator')} /><span><b>Asansör</b><small>Binada asansör olmalı</small></span></label>
            <label className="accessibility-option"><input type="checkbox" name="accessibility_needs" value="ground_floor" defaultChecked={profile.accessibility_needs.includes('ground_floor')} /><span><b>Giriş katı</b><small>Daire giriş katında olmalı</small></span></label>
          </div></fieldset>
        </section>
        <section className="form-section">
          <div className="form-section-title"><span>02</span><div><h2>Konum ve ulaşım</h2><p>Günlük yaşamınız için önemli konumlar</p></div></div>
          <label>Mevcut mahalle<input name="current_location" maxLength="180" required defaultValue={profile.current_location} /></label>
          <div className="form-row"><label>İş konumu<input name="work_location" maxLength="180" defaultValue={profile.work_location || ''} /></label><label>Okul konumu<input name="school_location" maxLength="180" defaultValue={profile.school_location || ''} /></label></div>
          <label>En uzun kabul edilebilir ulaşım süresi<div className="input-with-suffix"><input name="max_travel_minutes" type="number" min="1" max="1440" required defaultValue={profile.max_travel_minutes} /><span>dakika</span></div></label>
        </section>
        <section className="form-section">
          <div className="form-section-title"><span>03</span><div><h2>Bütçe ve tahliye</h2><p>Arama ve taşınma planı için temel bilgiler</p></div></div>
          <div className="form-row"><label>Aylık kira bütçesi<div className="input-with-suffix"><input name="monthly_budget" type="number" min="1" max="100000000" required defaultValue={profile.monthly_budget} /><span>TL</span></div></label><label>Belediyenin bildirdiği tahliye tarihi<input type="date" value={evacuation?.deadline || ''} readOnly /></label></div>
        </section>
        <div className="form-actions"><button className="button button-primary" disabled={pending} type="submit">Değişiklikleri kaydet <span>→</span></button></div>
      </form>
      <aside className="profile-help"><div className="help-icon">✳</div><h3>Bilgileriniz önerileri etkiler</h3><p>Ulaşım, bütçe ve erişilebilirlik koşullarınız konutların uygunluk değerlendirmesinde kullanılır.</p></aside>
    </div>
  </>;
}

function DetailModal({ property, onClose, onDecision, pending, canAccept, error }) {
  if (!property) return null;
  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title" onClick={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Kapat">×</button>
        <p className="eyebrow">KONUT ÖNERİSİ · ÖRNEK İLAN</p><h2 id="detail-title">{property.title}</h2><p className="modal-location">⌖ {property.district}</p>
        <div className="modal-price">{money.format(property.rent)} <small>/ ay</small><span className="score"><b>{property.score}</b><small>/100</small></span></div>
        <div className="modal-facts"><span>{property.rooms}</span><span>{property.features.join(' · ')}</span><span>{property.available} itibarıyla</span></div>
        <div className="reason-box"><h3>Profilinize neden uyuyor?</h3>{property.reasons.map((reason) => <p key={reason}><span>✓</span>{reason}</p>)}</div>
        <div className="commute-box"><span>⌁</span><div><b>{property.commute} dakika</b><small>Ulaşım süresi temsili gösterimdir.</small></div></div>
        <p className="modal-disclaimer">Bu öneriyi kabul etmek kesin rezervasyon veya kira sözleşmesi oluşturmaz. Konut sahibine onay talebi gönderilir.</p>
        {error && <p role="alert">{error}</p>}
        {!canAccept && <p className="modal-disclaimer">Hanenin bekleyen veya onaylı bir talebi var.</p>}
        <div className="modal-actions"><button className="button button-secondary" disabled={pending} onClick={() => onDecision('decline', property)}>Uygun değil</button><button className="button button-primary" disabled={pending || !canAccept} onClick={() => onDecision('accept', property)}>Öneriyi kabul et <span>→</span></button></div>
      </section>
    </div>
  );
}

function MovePage({ moveStatus, pending, onSchedule }) {
  const { match, plan, evacuation } = moveStatus;
  const approved = match?.status === 'approved';
  const confirmed = plan && ['confirmed', 'completed'].includes(plan.move.status);
  const completed = plan?.move.status === 'completed';
  const steps = [
    { title: 'Hane profili kayıtlı', detail: 'İhtiyaç ve bütçe bilgileri kaydedildi.', state: 'done' },
    { title: 'Konut önerisi', detail: match ? 'Konut sahibine talep gönderildi.' : 'Size uygun konut önerilerini inceleyin.', state: match ? 'done' : 'current' },
    { title: 'Konut sahibi onayı', detail: approved ? 'Eşleşme onaylandı.' : 'Onay bekleniyor.', state: approved ? 'done' : match ? 'current' : 'waiting' },
    { title: 'Taşınma günü ve firma planı', detail: plan ? `${formatDate(plan.move.day)} · ${plan.carrier.name}${plan.move.price == null ? '' : ` · ${money.format(plan.move.price)}`}` : 'Açık firma kapasitesi bekleniyor.', state: plan ? 'done' : approved ? 'current' : 'waiting' },
    { title: 'Firma onayı', detail: confirmed ? 'Firma işi kabul etti.' : 'Firma onayı bekleniyor.', state: confirmed ? 'done' : plan ? 'current' : 'waiting' },
    { title: 'Taşınma tamamlandı', detail: completed ? 'Firma taşınmayı tamamladı.' : 'Tamamlanma durumu firma tarafından bildirilir.', state: completed ? 'done' : 'waiting' },
  ];
  const current = steps.find((step) => step.state === 'current');

  return <>
    <div className="page-heading"><div><p className="eyebrow">SÜREÇ TAKİBİ</p><h1>Taşınma sürecim</h1></div></div>
    <div className="move-layout">
      <section className="timeline-card">
        <div className="timeline-header"><div><p className="eyebrow">GÜNCEL DURUM</p><h2>{completed ? 'Taşınma tamamlandı' : current?.title || 'Taşınma devam ediyor'}</h2></div></div>
        <div className="timeline">{steps.map((step, index) => <div className={`timeline-step ${step.state}`} key={step.title}><div className="timeline-marker">{step.state === 'done' ? '✓' : String(index + 1).padStart(2, '0')}</div><div><h3>{step.title}</h3><p>{step.detail}</p></div></div>)}</div>
        {approved && !plan && <button className="button button-primary" disabled={pending} onClick={() => onSchedule(match.id)}>Uygun günü yeniden ara</button>}
      </section>
      <aside className="deadline-card"><span className="deadline-icon">◷</span><p className="eyebrow">TAHLİYE SON TARİHİ</p><h2>{formatDate(evacuation?.deadline)}</h2><small>Belediye tahliye kaydı</small></aside>
    </div>
  </>;
}

function OverviewPage({ onNavigate, onDetails, properties, profile, evacuation }) {
  return (
    <>
      <div className="welcome-banner"><div><p className="eyebrow">{evacuation ? `${formatDate(evacuation.deadline)} TARİHİNE KADAR` : 'TAHLİYE TARİHİ BEKLENİYOR'}</p><h1>Yeni yuvanızı bulma süreciniz<br />buradan başlıyor.</h1><p>Bilgilerinize uyan geçici konutları inceleyin ve taşınma sürecinizi takip edin.</p><button className="button button-light" onClick={() => onNavigate('homes')}>Konut önerilerini gör <span>→</span></button></div><div className="welcome-illustration" aria-hidden="true"><div className="sun" /><div className="hill hill-one" /><div className="hill hill-two" /><div className="little-house"><div className="roof" /><div className="house-body"><i /><i /><b /></div></div><span className="leaf leaf-one">✦</span><span className="leaf leaf-two">✦</span></div></div>
      <div className="stats-grid"><div className="stat-card"><span className="stat-icon green">⌂</span><div><small>Tahliye son tarihi</small><b>{formatDate(evacuation?.deadline)}</b><span>Örnek takvim bilgisi</span></div></div><div className="stat-card"><span className="stat-icon peach">₺</span><div><small>Aylık kira bütçesi</small><b>{money.format(profile.monthly_budget)}</b><span>Profilinizden alınmıştır</span></div></div><div className="stat-card"><span className="stat-icon lilac">◉</span><div><small>Profil tamamlığı</small><b>Profil kayıtlı</b><button className="inline-link" onClick={() => onNavigate('profile')}>Profili düzenle →</button></div></div></div>
      <div className="section-heading"><div><p className="eyebrow">SİZE ÖZEL</p><h2>Öne çıkan konutlar</h2></div><button className="text-button" onClick={() => onNavigate('homes')}>Tüm öneriler <span>→</span></button></div>
      {!properties.length && <p className="overview-note">Henüz uygun konut önerisi yok.</p>}
      <div className="featured-grid">{properties.slice(0, 2).map((property) => <PropertyCard key={property.id} property={property} onSelect={() => {}} onDetails={onDetails} />)}</div>
      <div className="overview-note"><span>i</span><p>Bu prototipteki konut, fiyat, konum ve ulaşım bilgileri kurgusaldır. Ulaşım süreleri gerçek rota verisine bağlı değildir.</p></div>
    </>
  );
}

function OwnerOverview({ onNavigate, onEdit, listings }) {
  return (
    <>
      <div className="owner-welcome"><div><p className="eyebrow">KONUT SAHİBİ PANELİ</p><h1>İlanlarınızı ve talepleri<br />tek yerden yönetin.</h1><p>Müsaitlik bilgilerinizi güncel tutun, size uygun hanelerin taleplerini takip edin.</p><button className="button button-primary" onClick={() => onNavigate('new-listing')}>Yeni ilan ekle <span>＋</span></button></div><div className="owner-welcome-art" aria-hidden="true"><div className="owner-art-sun"/><div className="owner-art-building"><i/><i/><i/><i/><b/></div><span>⌂</span></div></div>
      <div className="stats-grid owner-stats"><div className="stat-card"><span className="stat-icon green">▤</span><div><small>Aktif ilanlar</small><b>{listings.length} ilan</b><span>{listings.filter((listing) => listing.status === 'Yayında').length} ilan yayında</span></div></div><div className="stat-card"><span className="stat-icon peach">◷</span><div><small>Yaklaşan müsaitlik</small><b>{listings[0]?.available ?? 'İlan yok'}</b><span>Örnek ilan bilgisi</span></div></div><div className="stat-card"><span className="stat-icon lilac">⌕</span><div><small>Hane talepleri</small><b>{listings.reduce((total, listing) => total + listing.requests, 0)} başvuru</b><span>İnceleme bekliyor</span></div></div></div>
      <div className="section-heading"><div><p className="eyebrow">İLAN YÖNETİMİ</p><h2>İlanlarınıza genel bakış</h2></div><button className="text-button" onClick={() => onNavigate('listings')}>Tüm ilanlar <span>→</span></button></div>
      <OwnerListingRows compact onNavigate={onNavigate} onEdit={onEdit} listings={listings} />
      <div className="overview-note"><span>i</span><p>İlan ve başvuru bilgileri demo amacıyla oluşturulmuştur. Bu prototipte ilan yayınlama gerçek kiralama taahhüdü oluşturmaz.</p></div>
    </>
  );
}

function OwnerListingRows({ compact = false, onNavigate, onEdit, listings }) {
  return <div className={`owner-listing-table ${compact ? 'compact' : ''}`}>
    <div className="owner-table-head"><span>Konut</span><span>Kira</span><span>Müsaitlik</span><span>Durum</span><span>Talep</span><span /></div>
    {listings.map((listing) => <div className="owner-table-row" key={listing.id}>
      <div className="owner-home-cell"><span className="owner-home-thumb">⌂</span><span><b>{listing.title}</b><small>{listing.district} · {listing.rooms}</small></span></div>
      <b className="owner-rent">{money.format(listing.rent)}<small>/ay</small></b>
      <span className="owner-date">{listing.available}</span>
      <span className="owner-status-cell"><i className={`listing-status ${listing.statusType}`} />{listing.status}</span>
      <span className="request-count">{listing.requests} <small>hane</small></span>
      <button className="row-action" aria-label={`${listing.title} ilanını aç`} onClick={() => onEdit(listing)}>→</button>
      {!compact && <div className="owner-row-extra"><span>{listing.features.join(' · ')}</span><button onClick={() => onEdit(listing)}>Düzenle</button><button onClick={() => onNavigate('requests')}>Başvuruları gör</button></div>}
    </div>)}
    {compact && <div className="owner-table-footer"><span>{listings.length} ilan gösteriliyor</span><button className="text-button" onClick={() => onNavigate('listings')}>İlan yönetimine git →</button></div>}
  </div>;
}

function OwnerListingsPage({ onNavigate, onEdit, listings }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('Tümü');
  const filtered = listings.filter((listing) => {
    const matchesQuery = `${listing.title} ${listing.district}`.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = status === 'Tümü' || listing.status === status;
    return matchesQuery && matchesStatus;
  });
  return <>
    <div className="page-heading"><div><p className="eyebrow">KONUT PORTFÖYÜ</p><h1>İlanlarım</h1><p className="page-subtitle">Konut bilgilerinizi ve müsaitlik durumunuzu yönetin.</p></div><button className="button button-primary" onClick={() => onNavigate('new-listing')}>＋ Yeni ilan ekle</button></div>
    <div className="owner-filter-row"><div className="owner-search">⌕ <input aria-label="İlanlarda ara" placeholder="İlan veya mahalle ara" value={query} onChange={(event) => setQuery(event.target.value)} /></div><select aria-label="İlan durumu" value={status} onChange={(event) => setStatus(event.target.value)}><option>Tümü</option><option>Yayında</option><option>Taslak</option></select><span>{filtered.length} ilan</span></div>
    {filtered.length ? <OwnerListingRows onNavigate={onNavigate} onEdit={onEdit} listings={filtered} /> : <div className="empty-state owner-empty"><div className="empty-icon">⌕</div><h2>Eşleşen ilan bulunamadı</h2><p>Arama sözcüğünü veya durum filtresini değiştirebilirsin.</p></div>}
    <div className="overview-note"><span>i</span><p>Müsaitlik tarihi veya kira bilgisi değiştiğinde ilanınızı güncel tutun. Yayında olmayan taslaklar hane önerilerine dahil edilmez.</p></div>
  </>;
}

function NewListingPage({ onNavigate, onSave, listing, pending }) {
  function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    onSave(listing?.id, {
      title: values.get('title'), rooms: values.get('rooms'), features: values.getAll('features'),
      district: values.get('district'), neighborhood: values.get('neighborhood'),
      rent: Number(values.get('rent')), available_from: values.get('available_from'),
      demo_travel_minutes: Number(values.get('demo_travel_minutes')), status: values.get('status'),
      latitude: values.get('latitude') === '' ? null : Number(values.get('latitude')),
      longitude: values.get('longitude') === '' ? null : Number(values.get('longitude')),
    });
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">KONUT PORTFÖYÜ</p><h1>{listing ? 'İlanı düzenle' : 'Yeni ilan ekle'}</h1></div><button className="text-button back-link" onClick={() => onNavigate('listings')}>← İlanlarıma dön</button></div>
    <div className="owner-form-layout">
      <form className="profile-form owner-form" onSubmit={submit}>
        <section className="form-section">
          <div className="form-section-title"><span>01</span><div><h2>Konut bilgileri</h2></div></div>
          <div className="form-row"><label>İlan başlığı<input name="title" required maxLength="160" defaultValue={listing?.title} placeholder="Örn. Aydınlık 2+1 daire" /></label><label>Oda sayısı<select name="rooms" defaultValue={listing?.rooms || '2+1'}><option>1+1</option><option>2+1</option><option>3+1</option><option>4+1 veya üstü</option></select></label></div>
          <fieldset><legend>Konut özellikleri</legend><div className="feature-checks">{Object.entries(featureNames).map(([feature, label]) => <label key={feature}><input name="features" type="checkbox" value={feature} defaultChecked={listing?.features.includes(feature)} /> {label}</label>)}</div></fieldset>
        </section>
        <section className="form-section">
          <div className="form-section-title"><span>02</span><div><h2>Konum ve kira</h2></div></div>
          <div className="form-row"><label>İlçe<input name="district" required maxLength="80" defaultValue={listing?.district || 'Kadıköy'} /></label><label>Mahalle<input name="neighborhood" required maxLength="80" defaultValue={listing?.neighborhood} /></label></div>
          <div className="form-row"><label>Aylık kira bedeli<div className="input-with-suffix"><input name="rent" required type="number" min="1" max="100000000" defaultValue={listing?.rent} /><span>TL</span></div></label><label>Müsaitlik tarihi<input name="available_from" required type="date" defaultValue={listing?.available_from} /></label></div>
          <div className="form-row"><label>Temsili ulaşım süresi (dk)<input name="demo_travel_minutes" required type="number" min="0" max="1440" defaultValue={listing?.demo_travel_minutes ?? 40} /></label><label>İlan durumu<select name="status" defaultValue={listing?.status || 'draft'}><option value="draft">Taslak</option><option value="published">Yayında</option></select></label></div>
          <div className="form-row"><label>Enlem (isteğe bağlı)<input name="latitude" type="number" step="any" min="-90" max="90" defaultValue={listing?.latitude ?? ''} /></label><label>Boylam (isteğe bağlı)<input name="longitude" type="number" step="any" min="-180" max="180" defaultValue={listing?.longitude ?? ''} /></label></div>
        </section>
        <div className="form-actions"><div><button className="button button-secondary" type="button" onClick={() => onNavigate('listings')}>Vazgeç</button><button className="button button-primary" disabled={pending} type="submit">İlanı kaydet <span>→</span></button></div></div>
      </form>
      <aside className="profile-help"><div className="help-icon">✳</div><h3>İlanınız nasıl kullanılır?</h3><p>Yayındaki ilanlar hanenin bütçe, tarih ve erişilebilirlik koşullarına göre önerilir.</p></aside>
    </div>
  </>;
}

function OwnerRequestsPage({ onNavigate, requests, pending, onDecision }) {
  return <>
    <div className="page-heading"><div><p className="eyebrow">EŞLEŞME TALEPLERİ</p><h1>Hane başvuruları</h1></div><button className="text-button back-link" onClick={() => onNavigate('listings')}>← İlanlarıma dön</button></div>
    {!requests.length && <div className="empty-state"><h2>Henüz başvuru yok</h2></div>}
    <div className="request-grid">
      {requests.map((request) => <article className="request-card" key={request.match.id}>
        <div className="request-card-top"><div className="request-person"><span className="request-avatar">{request.household_name.split(' ').slice(0, 2).map((part) => part[0]).join('')}</span><span><b>{request.household_name}</b><small>{request.household_size} kişilik hane</small></span></div><span className="score"><b>{request.match.score}</b><small>/100</small></span></div>
        <div className="request-property">İlan: <b>{request.listing_title}</b></div>
        <div className="request-facts"><span>₺ {money.format(request.monthly_budget)} bütçe</span><span>◷ Tahliye: {formatDate(request.deadline)}</span>{request.accessibility_needs.map((feature) => <span key={feature}>◉ {featureNames[feature]}</span>)}</div>
        {request.match.status === 'pending_owner' ? <div className="request-actions">
          <button className="button button-secondary" disabled={pending} onClick={() => onDecision(request.match.id, 'decline')}>Uygun değil</button>
          <button className="button button-primary" disabled={pending} onClick={() => onDecision(request.match.id, 'accept')}>Talebi kabul et <span>→</span></button>
        </div> : <div className="decision-message">{request.match.status === 'approved' ? '✓ Talep onaylandı' : 'Talep kapatıldı'}</div>}
      </article>)}
    </div>
  </>;
}


function CarrierOverview({ onNavigate, slots, jobs, planningDate }) {
  const next = slots.find((slot) => slot.capacity.day >= planningDate && slot.used < slot.capacity.capacity);
  return <>
    <div className="owner-welcome carrier-welcome"><div><p className="eyebrow">NAKLİYE FİRMASI PANELİ</p><h1>İşlerinizi ve ekip<br/>kapasitenizi planlayın.</h1><p>Uygun günlerinizi bildirin, size atanan taşınmaları tek yerden takip edin.</p><button className="button button-primary" onClick={() => onNavigate('capacity')}>Kapasiteyi güncelle <span>→</span></button></div><div className="carrier-art" aria-hidden="true"><span className="carrier-sun"/><div className="carrier-road"/><div className="carrier-van"><b/><i/><i/><span>GÜVENLİ TAŞIMA</span></div></div></div>
    <div className="stats-grid">
      <div className="stat-card"><span className="stat-icon green">▦</span><div><small>Kayıtlı kapasite</small><b>{slots.reduce((total, slot) => total + slot.capacity.capacity, 0)} taşıma</b></div></div>
      <div className="stat-card"><span className="stat-icon peach">↗</span><div><small>Atanmış işler</small><b>{jobs.length} taşıma</b></div></div>
      <div className="stat-card"><span className="stat-icon lilac">◷</span><div><small>Sonraki uygun gün</small><b>{next ? formatDate(next.capacity.day) : 'Uygun gün yok'}</b></div></div>
    </div>
    <div className="section-heading"><div><h2>İş planım</h2></div><button className="text-button" onClick={() => onNavigate('jobs')}>Tüm işleri gör <span>→</span></button></div>
    <CarrierJobsPage jobs={jobs.slice(0, 3)} compact />
  </>;
}

function CarrierCapacityPage({ slots, pending, onSave, planningDate }) {
  const [day, setDay] = useState(slots[0]?.capacity.day || planningDate);
  const current = slots.find((slot) => slot.capacity.day === day)?.capacity;

  function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    onSave({
      day, capacity: Number(values.get('capacity')),
      price: values.get('price') === '' ? null : Number(values.get('price')),
      note: values.get('note') || null,
    });
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">TAŞIMA OPERASYONU</p><h1>Kapasite takvimi</h1><p className="page-subtitle">Günlük taşıma kapasitenizi ve ekip uygunluğunu bildirin.</p></div></div>
    <div className="capacity-layout">
      <section className="capacity-calendar">
        <div className="capacity-title"><h2>Kayıtlı günler</h2></div>
        {slots.length ? <div className="ops-list">{slots.map(({ capacity, used }) => <div className="ops-row" key={capacity.day}>
          <span className="ops-date"><b>{new Date(capacity.day).getUTCDate()}</b><small>{formatDate(capacity.day).split(' ')[1]}</small></span>
          <div className="ops-row-main"><b>{used} / {capacity.capacity} iş</b><small>{capacity.price == null ? 'Fiyat girilmedi' : money.format(capacity.price)}</small></div>
          <button type="button" className="text-button" onClick={() => setDay(capacity.day)}>Düzenle</button>
        </div>)}</div> : <p>Henüz kapasite kaydı yok.</p>}
      </section>
      <form className="capacity-edit" onSubmit={submit}>
        <div className="form-section-title"><span>＋</span><div><h2>Uygunluk bildir</h2></div></div>
        <label className="field-label" htmlFor="capacity-date">Tarih</label><input id="capacity-date" type="date" value={day} onChange={(event) => setDay(event.target.value)} required />
        <div key={day}>
          <label className="field-label" htmlFor="capacity-count">Taşıma kapasitesi</label><div className="input-with-suffix"><input id="capacity-count" name="capacity" type="number" min="0" max="10000" required defaultValue={current?.capacity ?? 1}/><span>iş/gün</span></div>
          <label className="field-label" htmlFor="capacity-price">Taşıma ücreti (TL)</label><input id="capacity-price" name="price" type="number" min="0" max="100000000" defaultValue={current?.price ?? ''}/>
          <label className="field-label" htmlFor="capacity-note">Not</label><textarea id="capacity-note" name="note" maxLength="280" rows="3" defaultValue={current?.note || ''}/>
        </div>
        <button className="button button-primary" disabled={pending} type="submit">Uygunluğu kaydet <span>→</span></button>
      </form>
    </div>
  </>;
}

const moveLabels = { scheduled: 'Onay bekliyor', confirmed: 'Kabul edildi', completed: 'Tamamlandı' };
const moveStyles = { scheduled: 'pending', confirmed: 'published', completed: 'completed' };

function CarrierJobsPage({ jobs, compact = false, pending, onUpdate }) {
  const [filter, setFilter] = useState('all');
  const visible = filter === 'all' ? jobs : jobs.filter((item) => item.move.status === filter);

  return <>
    {!compact && <><div className="page-heading"><div><p className="eyebrow">TAŞIMA OPERASYONU</p><h1>İş planım</h1></div></div>
    <div className="ops-filter-row">{Object.entries({ all: 'Tüm işler', ...moveLabels }).map(([key, label]) => <button key={key} className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>{label}</button>)}</div></>}
    {!visible.length && <div className="empty-state"><h2>Gösterilecek taşıma yok</h2></div>}
    <div className="carrier-job-list">{visible.map(({ move, household_name, household_location, listing }) => <article className="carrier-job" key={move.match_id}>
      <div className="carrier-job-date"><span>◷</span><b>{formatDate(move.day)}</b></div>
      <div className="carrier-job-details"><h3>{household_name}</h3><p>⌖ {household_location} → {listing.neighborhood}, {listing.district}</p><span>{move.price == null ? 'Fiyat girilmedi' : money.format(move.price)}</span></div>
      <div className="carrier-job-actions"><span className={`job-status ${moveStyles[move.status]}`}><i/> {moveLabels[move.status]}</span>
      {!compact && move.status === 'scheduled' && <button className="button button-primary" disabled={pending} onClick={() => onUpdate(move.match_id, 'confirmed')}>İşi kabul et</button>}
      {!compact && move.status === 'confirmed' && <button className="button button-primary" disabled={pending} onClick={() => onUpdate(move.match_id, 'completed')}>Tamamlandı olarak kaydet</button>}</div>
    </article>)}</div>
  </>;
}

const evacuationLabels = {
  waiting: 'Eşleşme bekliyor', pending_owner: 'Konut onayı bekleniyor', approved: 'Konut onaylandı',
  scheduled: 'Taşınma planlandı', confirmed: 'Firma onayladı', completed: 'Taşınma tamamlandı',
};

function neighborhoodCounts(records) {
  const counts = new Map();
  for (const record of records) {
    const neighborhood = record.evacuation.neighborhood;
    counts.set(neighborhood, (counts.get(neighborhood) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

function DistrictBars({ records }) {
  return <div className="district-bars">{neighborhoodCounts(records).map(([name, count]) => <div key={name}><span>{name}</span><b>{count} kayıt</b><i><em style={{ width: `${100 * count / records.length}%` }}/></i></div>)}</div>;
}

function MunicipalityOverview({ onNavigate, records }) {
  const matched = records.filter((record) => !['waiting', 'pending_owner'].includes(record.status)).length;
  const planned = records.filter((record) => ['scheduled', 'confirmed', 'completed'].includes(record.status)).length;
  const ratio = records.length ? Math.round(100 * matched / records.length) : 0;

  return <>
    <div className="municipality-banner"><div><p className="eyebrow">KADIKÖY İLÇE BELEDİYESİ · DEMO</p><h1>Tahliye süreçlerini<br/>tek panelden izleyin.</h1><p>Hanelerin konut ve taşınma durumunu takip edin.</p></div><div className="municipality-seal"><span>⌂</span><small>KADIKÖY<br/>BELEDİYESİ</small></div></div>
    <div className="municipality-kpis">
      <div><span className="kpi-icon green">▦</span><small>Tahliye kaydı</small><b>{records.length}</b></div><div><span className="kpi-icon blue">⌂</span><small>Konutla eşleşti</small><b>{matched} <i>/ {records.length}</i></b><em>%{ratio} eşleşme oranı</em></div>
      <div><span className="kpi-icon orange">◷</span><small>Eşleşme bekliyor</small><b>{records.length - matched}</b></div><div><span className="kpi-icon purple">↗</span><small>Planlanan taşınma</small><b>{planned}</b></div>
    </div>
    <div className="municipality-content-grid"><section className="municipality-panel"><div className="panel-title"><h2>Tahliye takvimi</h2><button className="text-button" onClick={() => onNavigate('evacuations')}>Tüm kayıtlar →</button></div><div className="evacuation-preview">
      {records.slice(0, 3).map(({ evacuation, household_name, status }) => <div className="evacuation-preview-row" key={evacuation.household_id}><span className="evacuation-icon">⌂</span><div><b>{household_name} · {evacuation.neighborhood}</b><small>Son tarih {formatDate(evacuation.deadline)}</small></div><span className="job-status">{evacuationLabels[status]}</span></div>)}
    </div></section><section className="municipality-panel pressure-panel"><div className="panel-title"><h2>Mahalle dağılımı</h2></div><DistrictBars records={records}/><button className="text-button district-link" onClick={() => onNavigate('area')}>Bölgesel görünümü aç →</button></section></div>
  </>;
}

function MunicipalityEvacuations({ records, households, editor, pending, onSave, onNew, onEdit, onClose }) {
  const [filter, setFilter] = useState('all');
  const [neighborhood, setNeighborhood] = useState('all');
  const filtered = records.filter((record) => (filter === 'all' || record.status === filter)
    && (neighborhood === 'all' || record.evacuation.neighborhood === neighborhood));
  const withoutRecord = households.filter((household) => !records.some((record) => record.evacuation.household_id === household.id));

  function downloadCsv() {
    const rows = [['Hane', 'Statü', 'Mahalle', 'Tahliye son tarihi', 'Durum', 'Kira bütçesi'], ...filtered.map((item) => [item.household_name, item.household_type === 'tenant' ? 'Kiracı' : 'Malik', item.evacuation.neighborhood, item.evacuation.deadline, evacuationLabels[item.status], item.monthly_budget])];
    const csv = `\uFEFF${rows.map((row) => row.map((value) => {
      const text = String(value);
      const safe = /^[=+@\-\t\r\n]/.test(text) ? `'${text}` : text;
      return `"${safe.replaceAll('"', '""')}"`;
    }).join(';')).join('\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tahliye-takvimi-demo.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    await onSave(editor.household_id || values.get('household_id'), {
      district: values.get('district'), neighborhood: values.get('neighborhood'), deadline: values.get('deadline'),
    }, Boolean(editor.household_id));
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">SÜREÇ YÖNETİMİ</p><h1>Tahliye takvimi</h1></div><button className="button button-secondary" onClick={downloadCsv}>↓ CSV indir</button></div>
    <div className="municipality-filterbar"><select aria-label="Durum filtresi" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Tüm durumlar</option>{Object.entries(evacuationLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select><select aria-label="Mahalle filtresi" value={neighborhood} onChange={(event) => setNeighborhood(event.target.value)}><option value="all">Tüm mahalleler</option>{neighborhoodCounts(records).map(([name]) => <option key={name}>{name}</option>)}</select><span className="table-result-count">{filtered.length} kayıt</span><button className="button button-primary" disabled={!withoutRecord.length} onClick={onNew}>Yeni kayıt</button></div>
    {editor && <form key={editor.household_id || 'new'} className="profile-form" onSubmit={submit}>
      <section className="form-section"><h2>{editor.household_id ? 'Tahliye kaydını düzenle' : 'Yeni tahliye kaydı'}</h2>
      {!editor.household_id && <label>Hane<select name="household_id" required>{withoutRecord.length === 0 && <option value="">Kaydedilecek hane yok</option>}{withoutRecord.map((household) => <option value={household.id} key={household.id}>{household.display_name}</option>)}</select></label>}
      <div className="form-row"><label>İlçe<input name="district" required maxLength="80" defaultValue={editor.district || 'Kadıköy'}/></label><label>Mahalle<input name="neighborhood" required maxLength="80" defaultValue={editor.neighborhood}/></label></div>
      <label>Tahliye son tarihi<input name="deadline" type="date" required defaultValue={editor.deadline}/></label></section>
      <div className="form-actions"><button type="button" className="button button-secondary" onClick={onClose}>Vazgeç</button><button type="submit" className="button button-primary" disabled={pending || (!editor.household_id && !withoutRecord.length)}>Kaydet</button></div>
    </form>}
    <div className="municipality-table"><div className="municipality-table-head"><span>Hane</span><span>Statü</span><span>Mahalle</span><span>Tahliye son tarihi</span><span>Durum</span><span/></div>
      {filtered.map(({ evacuation, household_name, household_type, monthly_budget, status }) => <div className="municipality-table-row" key={evacuation.household_id}><div className="municipality-household"><span>{household_name[0]}</span><b>{household_name}<small>Kira bütçesi {money.format(monthly_budget)}</small></b></div><span className="table-muted">{household_type === 'tenant' ? 'Kiracı' : 'Malik'}</span><span className="table-muted">{evacuation.neighborhood}</span><b className="deadline-text">{formatDate(evacuation.deadline)}</b><span className="job-status">{evacuationLabels[status]}</span><button className="row-action" aria-label={`${household_name} kaydını düzenle`} onClick={() => onEdit(evacuation.household_id)}>→</button></div>)}
    </div>
  </>;
}

function MunicipalityArea({ records }) {
  return <>
    <div className="page-heading"><div><p className="eyebrow">COĞRAFİ ÖZET</p><h1>Bölgesel görünüm</h1></div></div>
    <div className="area-layout"><section className="area-map"><div className="area-map-top"><span><i/> Kadıköy, İstanbul</span><span className="map-schematic-chip">Şematik harita</span></div><div className="area-water"/><div className="area-grid-lines"/>
      {neighborhoodCounts(records).slice(0, 4).map(([name, count], index) => <div key={name} className={`area-neighborhood n${index + 1}`}><b>{name}</b><span>{count} tahliye</span></div>)}
    </section><aside className="area-side-panel"><p className="eyebrow">MAHALLE ÖZETİ</p><h2>Kadıköy geneli</h2><div className="area-total"><b>{records.length}</b><span>tahliye kaydı</span></div><DistrictBars records={records}/></aside></div>
  </>;
}


export default function App({ route, account }) {
  const { role: activeRole, id: activePage, label: title, parent } = route;
  const { listingId, householdId } = useParams();
  const location = useLocation();
  const routerNavigate = useNavigate();
  const [loaded, setLoaded] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [failedAction, setFailedAction] = useState(null);
  const [pending, setPending] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [toast, setToast] = useState('');
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const actionError = failedAction?.key === location.key ? failedAction.message : '';

  useEffect(() => {
    const controller = new AbortController();
    setLoadError('');
    api.loadRole(account, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setLoaded({ role: activeRole, data }); })
      .catch((error) => { if (!controller.signal.aborted) setLoadError(error.message); });
    return () => controller.abort();
  }, [account, activeRole, refresh]);

  useEffect(() => {
    document.title = `GeçiciYuva · ${title}`;
  }, [title]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function runAction(operation, message) {
    setPending(true);
    setFailedAction(null);
    try {
      await operation();
      setRefresh((value) => value + 1);
      setToast(message);
      return true;
    } catch (error) {
      setFailedAction({ key: location.key, message: error.message });
      return false;
    } finally {
      setPending(false);
    }
  }

  function navigate(page, options) {
    routerNavigate(pageUrl(activeRole, page), options);
  }

  function openSubPage(page, params) {
    const next = pageUrl(activeRole, page, params);
    if (location.pathname === next) return;
    routerNavigate(next, {
      state: { returnTo: location.state?.returnTo ?? location.pathname },
      replace: Boolean(location.state?.returnTo),
    });
  }

  function closeSubPage(fallback) {
    if (location.state?.returnTo) routerNavigate(-1);
    else navigate(fallback, { replace: true });
  }

  async function decide(decision, property) {
    const ok = await runAction(() => api.householdDecision(property.id, decision),
      decision === 'accept' ? 'Konut sahibine talep gönderildi.' : 'Öneri reddedildi.');
    if (!ok || window.location.pathname !== location.pathname) return;
    if (decision === 'accept') navigate('move', { replace: true });
    else closeSubPage('homes');
  }

  function openDetails(property) {
    openSubPage('home-detail', { listingId: property.id });
  }

  function editListing(listing) {
    openSubPage('edit-listing', { listingId: listing.id });
  }

  async function saveListing(id, fields) {
    const ok = await runAction(() => api.saveListing(id, fields), 'İlan kaydedildi.');
    if (!ok || window.location.pathname !== location.pathname) return;
    if (location.state?.returnTo === pageUrl(activeRole, 'listings')) closeSubPage('listings');
    else navigate('listings', { replace: true });
  }

  async function saveEvacuation(id, record, editing) {
    const ok = await runAction(() => api.saveEvacuation(id, record, editing), 'Tahliye kaydı güncellendi.');
    if (ok && window.location.pathname === location.pathname) closeSubPage('evacuations');
  }

  const currentNav = appRoutes.filter((item) => item.role === activeRole && !item.parent);
  const roleIdentity = {
    household: { label: 'Hane hesabı' },
    owner: { label: 'Konut sahibi hesabı', nameLabel: 'Ad ve soyad' },
    carrier: { label: 'Nakliye firması', nameLabel: 'Firma adı' },
    municipality: { label: 'Belediye hesabı', nameLabel: 'Belediye adı' },
  }[activeRole];
  const data = loaded?.role === activeRole ? loaded.data : null;
  const displayName = data?.profile?.display_name || account.username;
  const avatar = displayName.slice(0, 1).toLocaleUpperCase('tr-TR');
  async function confirmLogout() {
    if (pending) return;
    await runAction(auth.logout, 'Oturum kapatıldı.');
    setConfirmingLogout(false);
  }
  const properties = useMemo(() => (data?.recommendations || []).map((item) => ({
    ...listingView(item.listing), score: item.score, commute: item.listing.demo_travel_minutes, reasons: item.reasons,
  })), [data]);
  const requests = data?.requests || [];
  const ownerListings = (data?.listings || []).map((listing) => ({
    ...listingView(listing), requests: requests.filter((request) => request.match.listing_id === listing.id).length,
  }));
  const detailProperty = activePage === 'home-detail' && properties.find((property) => property.id === listingId);
  const overviewBehindDetail = activePage === 'home-detail' && location.state?.returnTo === pageUrl('household');
  const editingListing = activePage === 'edit-listing' && data?.listings.find((listing) => listing.id === listingId);
  const editingEvacuation = activePage === 'edit-evacuation'
    ? data?.records.find(({ evacuation }) => evacuation.household_id === householdId)?.evacuation
    : activePage === 'new-evacuation' ? {} : null;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => navigate('overview')}><span className="brand-mark"><i /><i /><i /></span><span>geçici<span className="brand-soft">yuva</span><small>BARINMA VE TAŞINMA DESTEĞİ</small></span></button>
        <Link className="account-switch account-link" to={pageUrl(activeRole, 'profile')} aria-label="Profilimi aç"><span className="avatar">{avatar}</span><span><b>{displayName}</b><small>{roleIdentity.label}</small></span></Link>
        <p className="nav-caption">MENÜ</p>
        <nav className="main-nav" aria-label="Ana menü">{currentNav.map((item) => {
          const selected = (parent ?? activePage) === item.id;
          return <Link key={item.id} to={item.path} className={selected ? 'active' : undefined} aria-current={selected ? 'page' : undefined} aria-label={item.label}><span className="nav-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span></Link>;
        })}</nav>
        <div className="sidebar-bottom">
          <div className="support-card"><div className="support-spark">✳</div><b>Yardıma mı ihtiyacınız var?</b><p>Süreçle ilgili sorularınız için destek sayfasına göz atın.</p><button onClick={() => setToast('Destek sayfası sonraki sürümde eklenecek.')}>Destek merkezine git <span>→</span></button></div>
          <div className="demo-label"><span /> Demo ortamı <small>Örnek veriler kullanılıyor</small></div>
          <button className="button button-danger logout-button" aria-label="Çıkış yap" type="button" disabled={pending} onClick={() => setConfirmingLogout(true)}><span aria-hidden="true">↪</span><span className="logout-label">Çıkış yap</span></button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar"><div className="mobile-brand"><span className="brand-mark"><i /><i /><i /></span>geçiciyuva</div><div className="breadcrumb">{roleIdentity.label} <span>/</span> <b>{title}</b></div><div className="topbar-actions"><span className="pilot-tag"><i /> Kadıköy pilot bölgesi</span><Notifications key={account.actor_id} revision={refresh} /><Link className="top-avatar" to={pageUrl(activeRole, 'profile')} aria-label="Profil ayarları">{avatar}</Link></div></header>
        <div className="page-content">
          {loadError && <div className="overview-note" role="alert"><p>{loadError}</p><button className="text-button" onClick={() => setRefresh((value) => value + 1)}>Yeniden dene</button></div>}
          {actionError && !detailProperty && <div className="overview-note" role="alert"><p>{actionError}</p></div>}
          {!data && !loadError && <p className="overview-note" role="status">Veriler yükleniyor…</p>}
          {data && activeRole === 'household' && <>
            {(activePage === 'overview' || overviewBehindDetail) && <OverviewPage onNavigate={navigate} onDetails={openDetails} properties={properties} profile={data.profile} evacuation={data.moveStatus.evacuation} />}
            {activePage === 'profile' && <ProfilePage profile={data.profile} evacuation={data.moveStatus.evacuation} pending={pending} onSave={(profile) => runAction(() => api.saveHousehold(profile), 'Profil kaydedildi.')} />}
            {(activePage === 'homes' || (activePage === 'home-detail' && !overviewBehindDetail)) && <RecommendationPage properties={properties} profile={data.profile} selectedId={listingId ?? selectedId} setSelectedId={setSelectedId} onDetails={openDetails} />}
            {activePage === 'home-detail' && !detailProperty && <div className="overview-note" role="status"><p>Bu konut önerisi bulunamadı.</p><Link to={pageUrl(activeRole, 'homes')}>Konut önerilerine dön</Link></div>}
            {activePage === 'move' && <MovePage moveStatus={data.moveStatus} pending={pending} onSchedule={(id) => runAction(() => api.schedule(id), 'Taşınma planı oluşturuldu.')} />}
          </>}
          {data && activeRole !== 'household' && activePage === 'profile' &&
            <AccountProfile profile={data.profile} title={title} label={roleIdentity.nameLabel} pending={pending} onSave={(profile) => runAction(() => api.saveProfile(profile), 'Profil kaydedildi.')} />}
          {data && activeRole === 'owner' && <>
            {activePage === 'overview' && <OwnerOverview onNavigate={navigate} onEdit={editListing} listings={ownerListings} />}
            {activePage === 'listings' && <OwnerListingsPage onNavigate={navigate} onEdit={editListing} listings={ownerListings} />}
            {(activePage === 'new-listing' || editingListing) && <NewListingPage key={listingId ?? 'new'} onNavigate={() => closeSubPage('listings')} listing={editingListing || undefined} pending={pending} onSave={saveListing} />}
            {activePage === 'edit-listing' && !editingListing && <div className="empty-state"><h1>İlan bulunamadı</h1><Link to={pageUrl(activeRole, 'listings')}>İlanlarıma dön</Link></div>}
            {activePage === 'requests' && <OwnerRequestsPage onNavigate={navigate} requests={requests} pending={pending} onDecision={(id, decision) => runAction(() => api.ownerDecision(id, decision), 'Talep güncellendi.')} />}
          </>}
          {data && activeRole === 'carrier' && <>
            {activePage === 'overview' && <CarrierOverview onNavigate={navigate} slots={data.slots} jobs={data.jobs} planningDate={data.planningDate} />}
            {activePage === 'capacity' && <CarrierCapacityPage slots={data.slots} pending={pending} planningDate={data.planningDate} onSave={(capacity) => runAction(() => api.saveCapacity(capacity), 'Kapasite kaydedildi.')} />}
            {activePage === 'jobs' && <CarrierJobsPage jobs={data.jobs} pending={pending} onUpdate={(id, status) => runAction(() => api.updateMove(id, status), 'Taşınma durumu güncellendi.')} />}
          </>}
          {data && activeRole === 'municipality' && <>
            {activePage === 'overview' && <MunicipalityOverview onNavigate={navigate} records={data.records} />}
            {activePage === 'edit-evacuation' && !editingEvacuation && <div className="overview-note" role="status"><p>Tahliye kaydı bulunamadı.</p><Link to={pageUrl(activeRole, 'evacuations')}>Tahliye takvimine dön</Link></div>}
            {(activePage === 'evacuations' || parent === 'evacuations') && <MunicipalityEvacuations records={data.records} households={data.households} editor={editingEvacuation} pending={pending} onSave={saveEvacuation} onNew={() => openSubPage('new-evacuation')} onEdit={(id) => openSubPage('edit-evacuation', { householdId: id })} onClose={() => closeSubPage('evacuations')} />}
            {activePage === 'area' && <MunicipalityArea records={data.records} />}
          </>}
        </div>
      </main>
      {detailProperty && <DetailModal property={detailProperty} onClose={() => closeSubPage('homes')} onDecision={decide} pending={pending} canAccept={!data?.moveStatus?.match} error={actionError} />}
      <ConfirmDialog open={confirmingLogout} title="Çıkış yapmak istiyor musunuz?"
        message="Bu cihazdaki oturumunuz kapanacak." action="Çıkış yap"
        pending={pending} onCancel={() => setConfirmingLogout(false)} onConfirm={confirmLogout} />
      {toast && <div className="toast" role="status"><span>✓</span>{toast}</div>}
    </div>
  );
}
