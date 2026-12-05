import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';

const properties = [
  {
    id: 'home-1',
    title: 'Aydınlık 2+1 daire',
    district: 'Kozyatağı · Kadıköy',
    rent: 18500,
    score: 92,
    commute: 34,
    rooms: '2+1',
    available: '15 Aralık 2026',
    availableDate: '2026-12-15',
    features: ['Asansör', 'Doğal ışık'],
    reasons: ['Bütçenize uygun', 'Ulaşım sınırınız içinde', 'Asansör ihtiyacınızı karşılıyor'],
    position: [40.9689, 29.1018],
    color: '#227765',
  },
  {
    id: 'home-2',
    title: 'Bakımlı 2+1 daire',
    district: 'Fikirtepe · Kadıköy',
    rent: 20000,
    score: 84,
    commute: 41,
    rooms: '2+1',
    available: '20 Aralık 2026',
    availableDate: '2026-12-20',
    features: ['Asansör', 'Balkon'],
    reasons: ['Bütçe sınırınızda', 'İstenen tarihte müsait', 'Asansör ihtiyacınızı karşılıyor'],
    position: [40.9851, 29.0473],
    color: '#9c7144',
  },
  {
    id: 'home-3',
    title: 'Geniş 3+1 daire',
    district: 'Erenköy · Kadıköy',
    rent: 22500,
    score: 76,
    commute: 48,
    rooms: '3+1',
    available: '10 Ocak 2027',
    availableDate: '2027-01-10',
    features: ['Giriş katı', 'Balkon'],
    reasons: ['Daha geniş yaşam alanı', 'Ulaşım sınırınız içinde', 'Giriş katı'],
    position: [40.9706, 29.0808],
    color: '#80769a',
  },
];

const money = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
  maximumFractionDigits: 0,
});

const navItems = [
  { id: 'overview', label: 'Genel bakış', icon: '⌂' },
  { id: 'profile', label: 'Hane profilim', icon: '◉' },
  { id: 'homes', label: 'Konut önerileri', icon: '⌕', count: 3 },
  { id: 'move', label: 'Taşınma sürecim', icon: '↗' },
];

const ownerNavItems = [
  { id: 'overview', label: 'Genel bakış', icon: '⌂' },
  { id: 'listings', label: 'İlanlarım', icon: '▤', count: 2 },
  { id: 'requests', label: 'Hane başvuruları', icon: '◎', count: 2 },
  { id: 'new-listing', label: 'Yeni ilan ekle', icon: '+' },
];

const initialOwnerListings = [
  { id: 'listing-1', title: 'Aydınlık 2+1 daire', district: 'Kozyatağı · Kadıköy', rent: 18500, status: 'Yayında', statusType: 'published', available: '15 Aralık 2026', requests: 2, rooms: '2+1', features: 'Asansör · Doğal ışık' },
  { id: 'listing-2', title: 'Bakımlı 1+1 daire', district: 'Acıbadem · Kadıköy', rent: 16000, status: 'Taslak', statusType: 'draft', available: '1 Ocak 2027', requests: 1, rooms: '1+1', features: 'Eşyalı · Balkon' },
];

const carrierNavItems = [
  { id: 'overview', label: 'Genel bakış', icon: '⌂' },
  { id: 'capacity', label: 'Kapasite takvimi', icon: '▦' },
  { id: 'jobs', label: 'İş planım', icon: '↗', count: 3 },
];

const municipalityNavItems = [
  { id: 'overview', label: 'Genel bakış', icon: '⌂' },
  { id: 'evacuations', label: 'Tahliye takvimi', icon: '▦' },
  { id: 'area', label: 'Bölgesel görünüm', icon: '⌖' },
];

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

function PropertyMap({ selectedId, onSelect }) {
  const selected = properties.find((item) => item.id === selectedId);
  return (
    <div className="map-frame">
      <MapContainer center={[40.976, 29.075]} zoom={12} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {properties.map((property) => (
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
      <div className="map-note"><span className="note-dot" /> Konumlar örnek amaçlı gösterilmiştir</div>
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
          <span>▦ {property.rooms}</span><span>◷ {property.commute} dk</span><span>⌂ {property.features[0]}</span>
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

function RecommendationPage({ selectedId, setSelectedId, onDetails }) {
  const [view, setView] = useState('list');
  const [maxRent, setMaxRent] = useState('25000');
  const [maxTravel, setMaxTravel] = useState('60');
  const [sortBy, setSortBy] = useState('score');
  const [favorites, setFavorites] = useState([]);
  const [needsElevator, setNeedsElevator] = useState(true);
  const [groundFloor, setGroundFloor] = useState(false);
  const [beforeDeadline, setBeforeDeadline] = useState(true);
  const filtered = useMemo(() => {
    const deadline = new Date('2026-12-30T23:59:59');
    const results = properties.filter((property) => property.rent <= Number(maxRent || 0)
      && property.commute <= Number(maxTravel || 0)
      && (!needsElevator || property.features.includes('Asansör'))
      && (!groundFloor || property.features.includes('Giriş katı'))
      && (!beforeDeadline || new Date(`${property.availableDate}T00:00:00`) <= deadline));
    return results.sort((a, b) => sortBy === 'rent' ? a.rent - b.rent : sortBy === 'commute' ? a.commute - b.commute : b.score - a.score);
  }, [maxRent, maxTravel, sortBy, needsElevator, groundFloor, beforeDeadline]);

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
          <div className="filter-heading"><h2>Filtreler</h2><button onClick={() => { setMaxRent('25000'); setMaxTravel('60'); setNeedsElevator(false); setGroundFloor(false); setBeforeDeadline(false); }}>Temizle</button></div>
          <label className="field-label" htmlFor="rent-filter">Aylık kira üst sınırı</label>
          <div className="input-with-suffix"><input id="rent-filter" type="number" min="0" step="500" value={maxRent} onChange={(event) => setMaxRent(event.target.value)} /><span>TL</span></div>
          <label className="field-label" htmlFor="travel-filter">Ulaşım süresi üst sınırı</label>
          <div className="input-with-suffix"><input id="travel-filter" type="number" min="0" max="180" value={maxTravel} onChange={(event) => setMaxTravel(event.target.value)} /><span>dk</span></div>
          <div className="filter-divider" />
          <p className="field-label">Erişilebilirlik</p>
          <label className="check-row"><input type="checkbox" checked={needsElevator} onChange={(event) => setNeedsElevator(event.target.checked)} /> <span>Asansör</span><small>2</small></label>
          <label className="check-row"><input type="checkbox" checked={groundFloor} onChange={(event) => setGroundFloor(event.target.checked)} /> <span>Giriş katı</span><small>1</small></label>
          <div className="filter-divider" />
          <p className="field-label">Müsaitlik</p>
          <label className="check-row"><input type="checkbox" checked={beforeDeadline} onChange={(event) => setBeforeDeadline(event.target.checked)} /> <span>Son tahliye tarihinden önce</span></label>
          <div className="filter-footnote">Sonuçlar, profilinizdeki koşullara göre güncellenir.</div>
        </aside>
        <section className={`results-area ${view === 'map' ? 'map-mode' : ''}`}>
          <div className="results-topline"><p><b>{filtered.length} konut</b> profil koşullarınızla eşleşiyor</p><label className="sort-label">Sırala<select className="sort-button" aria-label="Konut önerilerini sırala" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="score">En uygun eşleşme</option><option value="rent">En düşük kira</option><option value="commute">En kısa ulaşım</option></select></label></div>
          {filtered.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">⌕</div><h2>Bu koşullarda konut bulunamadı</h2><p>Kira, ulaşım veya konut özelliği filtrelerini değiştirmeyi deneyebilirsiniz.</p><button className="button button-secondary" onClick={() => { setMaxRent('25000'); setMaxTravel('60'); setNeedsElevator(false); setGroundFloor(false); setBeforeDeadline(false); }}>Filtreleri temizle</button></div>
          ) : view === 'map' ? (
            <PropertyMap selectedId={selectedId} onSelect={setSelectedId} />
          ) : (
            <div className="property-grid">{filtered.map((property) => <PropertyCard key={property.id} property={property} selected={selectedId === property.id} onSelect={setSelectedId} onDetails={onDetails} favorite={favorites.includes(property.id)} onToggleFavorite={(id) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])} />)}</div>
          )}
          {view === 'list' && filtered.length > 0 && <div className="map-preview"><div className="map-preview-copy"><span className="map-preview-icon">⌖</span><div><b>Haritada inceleyin</b><p>Önerilerin konumlarını birlikte görün.</p></div></div><button className="text-button" onClick={() => setView('map')}>Haritayı aç <span>→</span></button></div>}
        </section>
      </div>
    </>
  );
}

function ProfilePage() {
  const [saved, setSaved] = useState(false);
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">HANE BİLGİLERİ</p><h1>Hane profilim</h1><p className="page-subtitle">Size uygun konutları bulabilmemiz için bilgilerinizi tamamlayın.</p></div><span className="completion-pill">◉  Profil %75 tamamlandı</span></div>
      {saved && <div className="success-banner">✓ Profil bilgileriniz demo oturumunda kaydedildi.</div>}
      <div className="profile-layout">
        <form className="profile-form" onSubmit={(event) => { event.preventDefault(); setSaved(true); }}>
          <section className="form-section"><div className="form-section-title"><span>01</span><div><h2>Hane bilgileri</h2><p>Hane yapısı ve özel ihtiyaçlar</p></div></div>
            <div className="form-row"><label>Hanede yaşayan kişi sayısı<input type="number" min="1" defaultValue="3" /></label><label>Özel erişilebilirlik ihtiyacı<select defaultValue="asansor"><option value="none">Özel ihtiyaç yok</option><option value="asansor">Asansör gerekli</option><option value="ground">Giriş katı tercih edilir</option><option value="other">Diğer</option></select></label></div>
          </section>
          <section className="form-section"><div className="form-section-title"><span>02</span><div><h2>Konum ve ulaşım</h2><p>Günlük yaşamınız için önemli konumlar</p></div></div>
            <div className="form-row"><label>Mevcut mahalle<input defaultValue="Rasimpaşa, Kadıköy" /></label><label>İş veya okul konumu<input defaultValue="Kadıköy, İstanbul" /></label></div>
            <label>En uzun kabul edilebilir ulaşım süresi<div className="input-with-suffix"><input type="number" min="1" defaultValue="60" /><span>dakika</span></div></label>
          </section>
          <section className="form-section"><div className="form-section-title"><span>03</span><div><h2>Bütçe ve tahliye</h2><p>Arama ve taşınma planı için temel tarihler</p></div></div>
            <div className="form-row"><label>Aylık kira bütçesi<div className="input-with-suffix"><input type="number" min="1" defaultValue="22000" /><span>TL</span></div></label><label>Tahliye için son tarih<input type="date" defaultValue="2026-12-30" /></label></div>
          </section>
          <div className="form-actions"><span>Alanlarınızı istediğiniz zaman güncelleyebilirsiniz.</span><button className="button button-primary" type="submit">Değişiklikleri kaydet <span>→</span></button></div>
        </form>
        <aside className="profile-help"><div className="help-icon">✳</div><h3>Bilgileriniz önerileri etkiler</h3><p>Ulaşım, bütçe ve erişilebilirlik koşullarınız, size gösterilecek konutların uygunluk değerlendirmesinde kullanılır.</p><div className="privacy-line">▣ Demo verileri örnek amaçlıdır.</div></aside>
      </div>
    </>
  );
}

function DetailModal({ property, onClose, onDecision }) {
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
        <p className="modal-disclaimer">Bu öneriyi kabul etmek kesin rezervasyon veya kira sözleşmesi oluşturmaz. Demo sürümünde yalnızca talep durumunuz güncellenir.</p>
        <div className="modal-actions"><button className="button button-secondary" onClick={() => onDecision('rejected', property)}>Uygun değil</button><button className="button button-primary" onClick={() => onDecision('accepted', property)}>Öneriyi kabul et <span>→</span></button></div>
      </section>
    </div>
  );
}

function MovePage({ acceptedProperty }) {
  const steps = [
    { title: 'Hane profili tamamlandı', detail: 'İhtiyaç ve bütçe bilgileri kaydedildi.', state: 'done' },
    { title: 'Konut önerisi inceleniyor', detail: acceptedProperty ? `${acceptedProperty.district} için öneri kabul edildi.` : 'Size uygun konut önerilerini inceleyin.', state: acceptedProperty ? 'done' : 'current' },
    { title: 'Konut sahibi onayı', detail: 'Onay geldiğinde bu adım güncellenecek.', state: acceptedProperty ? 'current' : 'waiting' },
    { title: 'Taşınma günü ve firma planı', detail: 'Uygun tarih ve firma belirlenecek.', state: 'waiting' },
    { title: 'Taşınma tamamlandı', detail: 'Süreç sonunda durum burada gösterilecek.', state: 'waiting' },
  ];
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">SÜREÇ TAKİBİ</p><h1>Taşınma sürecim</h1><p className="page-subtitle">Öneriden taşınma gününe kadar adımları buradan takip edin.</p></div></div>
      <div className="move-layout"><section className="timeline-card"><div className="timeline-header"><div><p className="eyebrow">GÜNCEL DURUM</p><h2>{acceptedProperty ? 'Konut onayı bekleniyor' : 'Konut önerisi bekleniyor'}</h2></div><span className="status-chip">● Devam ediyor</span></div><div className="timeline">{steps.map((step, index) => <div className={`timeline-step ${step.state}`} key={step.title}><div className="timeline-marker">{step.state === 'done' ? '✓' : String(index + 1).padStart(2, '0')}</div><div><h3>{step.title}</h3><p>{step.detail}</p></div></div>)}</div></section><aside className="deadline-card"><span className="deadline-icon">◷</span><p className="eyebrow">TAHLİYE SON TARİHİ</p><h2>30 Aralık 2026</h2><p>Taşınma planınızı yasal tahliye tarihinden önce tamamlamanız hedefleniyor.</p><div className="deadline-progress"><span /></div><small>Örnek takvim bilgisi</small></aside></div>
    </>
  );
}

function OverviewPage({ onNavigate, onDetails }) {
  return (
    <>
      <div className="welcome-banner"><div><p className="eyebrow">30 ARALIK 2026 TARİHİNE KADAR</p><h1>Yeni yuvanızı bulma süreciniz<br />buradan başlıyor.</h1><p>Bilgilerinize uyan geçici konutları inceleyin ve taşınma sürecinizi takip edin.</p><button className="button button-light" onClick={() => onNavigate('homes')}>Konut önerilerini gör <span>→</span></button></div><div className="welcome-illustration" aria-hidden="true"><div className="sun" /><div className="hill hill-one" /><div className="hill hill-two" /><div className="little-house"><div className="roof" /><div className="house-body"><i /><i /><b /></div></div><span className="leaf leaf-one">✦</span><span className="leaf leaf-two">✦</span></div></div>
      <div className="stats-grid"><div className="stat-card"><span className="stat-icon green">⌂</span><div><small>Tahliye son tarihi</small><b>30 Ara 2026</b><span>Örnek takvim bilgisi</span></div></div><div className="stat-card"><span className="stat-icon peach">₺</span><div><small>Aylık kira bütçesi</small><b>22.000 TL</b><span>Profilinizden alınmıştır</span></div></div><div className="stat-card"><span className="stat-icon lilac">◉</span><div><small>Profil tamamlığı</small><b>%75 tamamlandı</b><button className="inline-link" onClick={() => onNavigate('profile')}>Eksikleri tamamla →</button></div></div></div>
      <div className="section-heading"><div><p className="eyebrow">SİZE ÖZEL</p><h2>Öne çıkan konutlar</h2></div><button className="text-button" onClick={() => onNavigate('homes')}>Tüm öneriler <span>→</span></button></div>
      <div className="featured-grid">{properties.slice(0, 2).map((property) => <PropertyCard key={property.id} property={property} onSelect={() => {}} onDetails={onDetails} />)}</div>
      <div className="overview-note"><span>i</span><p>Bu prototipteki konut, fiyat, konum ve ulaşım bilgileri kurgusaldır. Ulaşım süreleri gerçek rota verisine bağlı değildir.</p></div>
    </>
  );
}

function OwnerOverview({ onNavigate, listings }) {
  return (
    <>
      <div className="owner-welcome"><div><p className="eyebrow">KONUT SAHİBİ PANELİ</p><h1>İlanlarınızı ve talepleri<br />tek yerden yönetin.</h1><p>Müsaitlik bilgilerinizi güncel tutun, size uygun hanelerin taleplerini takip edin.</p><button className="button button-primary" onClick={() => onNavigate('new-listing')}>Yeni ilan ekle <span>＋</span></button></div><div className="owner-welcome-art" aria-hidden="true"><div className="owner-art-sun"/><div className="owner-art-building"><i/><i/><i/><i/><b/></div><span>⌂</span></div></div>
      <div className="stats-grid owner-stats"><div className="stat-card"><span className="stat-icon green">▤</span><div><small>Aktif ilanlar</small><b>{listings.length} ilan</b><span>{listings.filter((listing) => listing.status === 'Yayında').length} ilan yayında</span></div></div><div className="stat-card"><span className="stat-icon peach">◷</span><div><small>Yaklaşan müsaitlik</small><b>{listings[0]?.available ?? 'İlan yok'}</b><span>Örnek ilan bilgisi</span></div></div><div className="stat-card"><span className="stat-icon lilac">⌕</span><div><small>Hane talepleri</small><b>{listings.reduce((total, listing) => total + listing.requests, 0)} başvuru</b><span>İnceleme bekliyor</span></div></div></div>
      <div className="section-heading"><div><p className="eyebrow">İLAN YÖNETİMİ</p><h2>İlanlarınıza genel bakış</h2></div><button className="text-button" onClick={() => onNavigate('listings')}>Tüm ilanlar <span>→</span></button></div>
      <OwnerListingRows compact onNavigate={onNavigate} listings={listings} />
      <div className="overview-note"><span>i</span><p>İlan ve başvuru bilgileri demo amacıyla oluşturulmuştur. Bu prototipte ilan yayınlama gerçek kiralama taahhüdü oluşturmaz.</p></div>
    </>
  );
}

function OwnerListingRows({ compact = false, onNavigate, listings }) {
  return <div className={`owner-listing-table ${compact ? 'compact' : ''}`}>
    <div className="owner-table-head"><span>Konut</span><span>Kira</span><span>Müsaitlik</span><span>Durum</span><span>Talep</span><span /></div>
    {listings.map((listing) => <div className="owner-table-row" key={listing.id}>
      <div className="owner-home-cell"><span className="owner-home-thumb">⌂</span><span><b>{listing.title}</b><small>{listing.district} · {listing.rooms}</small></span></div>
      <b className="owner-rent">{money.format(listing.rent)}<small>/ay</small></b>
      <span className="owner-date">{listing.available}</span>
      <span className="owner-status-cell"><i className={`listing-status ${listing.statusType}`} />{listing.status}</span>
      <span className="request-count">{listing.requests} <small>hane</small></span>
      <button className="row-action" aria-label={`${listing.title} ilanını aç`} onClick={() => onNavigate('listings')}>→</button>
      {!compact && <div className="owner-row-extra"><span>{listing.features}</span><button onClick={() => onNavigate('new-listing')}>Düzenle</button><button onClick={() => onNavigate('requests')}>Başvuruları gör</button></div>}
    </div>)}
    {compact && <div className="owner-table-footer"><span>{listings.length} ilan gösteriliyor</span><button className="text-button" onClick={() => onNavigate('listings')}>İlan yönetimine git →</button></div>}
  </div>;
}

function OwnerListingsPage({ onNavigate, listings }) {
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
    {filtered.length ? <OwnerListingRows onNavigate={onNavigate} listings={filtered} /> : <div className="empty-state owner-empty"><div className="empty-icon">⌕</div><h2>Eşleşen ilan bulunamadı</h2><p>Arama sözcüğünü veya durum filtresini değiştirebilirsin.</p></div>}
    <div className="overview-note"><span>i</span><p>Müsaitlik tarihi veya kira bilgisi değiştiğinde ilanınızı güncel tutun. Yayında olmayan taslaklar hane önerilerine dahil edilmez.</p></div>
  </>;
}

function NewListingPage({ onNavigate, onSaved }) {
  const [saved, setSaved] = useState(false);
  function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const listing = {
      id: `listing-${Date.now()}`,
      title: values.get('title'),
      district: `${values.get('neighborhood') || 'Yeni mahalle'} · ${values.get('district')}`,
      rent: Number(values.get('rent')),
      status: 'Taslak',
      statusType: 'draft',
      available: values.get('available') ? new Date(`${values.get('available')}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Tarih seçilmedi',
      requests: 0,
      rooms: values.get('rooms'),
      features: Array.from(event.currentTarget.querySelectorAll('input[name="features"]:checked')).map((input) => input.value).join(' · ') || 'Özellik belirtilmedi',
    };
    setSaved(true);
    onSaved(listing);
  }
  return <>
    <div className="page-heading"><div><p className="eyebrow">KONUT PORTFÖYÜ</p><h1>Yeni ilan ekle</h1><p className="page-subtitle">Haneler için geçici konut seçeneklerinizi tanımlayın.</p></div><button className="text-button back-link" onClick={() => onNavigate('listings')}>← İlanlarıma dön</button></div>
    {saved && <div className="success-banner">✓ İlan demo oturumunda taslak olarak kaydedildi.</div>}
    <div className="owner-form-layout"><form className="profile-form owner-form" onSubmit={submit}>
      <section className="form-section"><div className="form-section-title"><span>01</span><div><h2>Konut bilgileri</h2><p>İlan başlığı ve temel özellikler</p></div></div><div className="form-row"><label>İlan başlığı<input name="title" required placeholder="Örn. Aydınlık 2+1 daire" /></label><label>Oda sayısı<select name="rooms" defaultValue="2+1"><option>1+1</option><option>2+1</option><option>3+1</option><option>4+1 veya üstü</option></select></label></div><label>Konut özellikleri<div className="feature-checks"><label><input name="features" type="checkbox" value="Asansör" /> Asansör</label><label><input name="features" type="checkbox" value="Giriş katı" /> Giriş katı</label><label><input name="features" type="checkbox" value="Eşyalı" /> Eşyalı</label><label><input name="features" type="checkbox" value="Balkon" /> Balkon</label></div></label></section>
      <section className="form-section"><div className="form-section-title"><span>02</span><div><h2>Konum ve kira</h2><p>Hanenin değerlendireceği temel bilgiler</p></div></div><div className="form-row"><label>İlçe<input name="district" required defaultValue="Kadıköy" /></label><label>Mahalle<input name="neighborhood" required placeholder="Mahalle adı" /></label></div><div className="form-row"><label>Aylık kira bedeli<div className="input-with-suffix"><input name="rent" required type="number" min="1" placeholder="Örn. 18000" /><span>TL</span></div></label><label>Müsaitlik tarihi<input name="available" required type="date" /></label></div><label>Adres veya harita konumu<input name="address" placeholder="Sokak bilgisi / yaklaşık konum" /></label></section>
      <div className="form-actions"><span>İlan önce taslak olarak kaydedilir.</span><div><button className="button button-secondary" type="button" onClick={() => onNavigate('listings')}>Vazgeç</button><button className="button button-primary" type="submit">Taslak olarak kaydet <span>→</span></button></div></div>
    </form><aside className="profile-help"><div className="help-icon">✳</div><h3>İlanınız nasıl kullanılır?</h3><p>Sistem, kira bedeli, konum, müsaitlik ve konut özelliklerini hane ihtiyaçlarıyla karşılaştırır. Kesin adresi ilk taslakta paylaşmanız gerekmez.</p><div className="privacy-line">▣ Demo ilanları gerçek kiralama taahhüdü değildir.</div></aside></div>
  </>;
}

function OwnerRequestsPage({ onNavigate }) {
  const [decisions, setDecisions] = useState({});
  const requests = [
    { id: 'request-1', initials: 'ED', name: 'Ece D.', people: '3 kişilik hane', need: 'Asansör gerekli', budget: 20000, deadline: '30 Ara 2026', match: 92 },
    { id: 'request-2', initials: 'MK', name: 'Mert K.', people: '2 kişilik hane', need: 'Eşyalı konut tercihi', budget: 18000, deadline: '5 Oca 2027', match: 84 },
  ];
  return <>
    <div className="page-heading"><div><p className="eyebrow">EŞLEŞME TALEPLERİ</p><h1>Hane başvuruları</h1><p className="page-subtitle">İlanlarınızla eşleşen hanelerin taleplerini inceleyin.</p></div><button className="text-button back-link" onClick={() => onNavigate('listings')}>← İlanlarıma dön</button></div>
    <div className="request-intro"><span>⌕</span><p>Başvurular örnek verilerle gösterilmektedir. Hane iletişim bilgileri bu demo ekranında paylaşılmaz.</p></div>
    <div className="request-grid">{requests.map((request) => <article className="request-card" key={request.id}><div className="request-card-top"><div className="request-person"><span className="request-avatar">{request.initials}</span><span><b>{request.name}</b><small>{request.people}</small></span></div><span className="score"><b>{request.match}</b><small>/100</small></span></div><div className="request-property">İlan: <b>Aydınlık 2+1 daire</b></div><div className="request-facts"><span>◉ {request.need}</span><span>₺ {money.format(request.budget)} bütçe</span><span>◷ Tahliye: {request.deadline}</span></div>{decisions[request.id] ? <div className="decision-message">✓ {decisions[request.id] === 'accept' ? 'Talep kabul edildi' : 'Talep uygun bulunmadı'}</div> : <div className="request-actions"><button className="button button-secondary" onClick={() => setDecisions((state) => ({ ...state, [request.id]: 'decline' }))}>Uygun değil</button><button className="button button-primary" onClick={() => setDecisions((state) => ({ ...state, [request.id]: 'accept' }))}>Talebi kabul et <span>→</span></button></div>}</article>)}</div>
  </>;
}

function CarrierOverview({ onNavigate }) {
  const jobs = [
    { id: 'job-1', household: 'Ece D. · 3 kişilik hane', route: 'Rasimpaşa → Kozyatağı', date: '15 Aralık', state: 'Onaylandı', type: 'published' },
    { id: 'job-2', household: 'Mert K. · 2 kişilik hane', route: 'Hasanpaşa → Fikirtepe', date: '18 Aralık', state: 'Planlandı', type: 'draft' },
  ];
  return <>
    <div className="owner-welcome carrier-welcome"><div><p className="eyebrow">NAKLİYE FİRMASI PANELİ</p><h1>İşlerinizi ve ekip<br />kapasitenizi planlayın.</h1><p>Uygun günlerinizi bildirin, size atanan taşınmaları tek yerden takip edin.</p><button className="button button-primary" onClick={() => onNavigate('capacity')}>Kapasiteyi güncelle <span>→</span></button></div><div className="carrier-art" aria-hidden="true"><span className="carrier-sun"/><div className="carrier-road"/><div className="carrier-van"><b/><i/><i/><span>GÜVENLİ TAŞIMA</span></div></div></div>
    <div className="stats-grid"><div className="stat-card"><span className="stat-icon green">▦</span><div><small>Bu hafta kapasite</small><b>12 taşıma</b><span>3 ekip · örnek plan</span></div></div><div className="stat-card"><span className="stat-icon peach">↗</span><div><small>Atanmış işler</small><b>3 taşıma</b><span>2 iş bu hafta</span></div></div><div className="stat-card"><span className="stat-icon lilac">◷</span><div><small>Sonraki uygun gün</small><b>19 Aralık</b><span>Kapasite bilgisine göre</span></div></div></div>
    <div className="section-heading"><div><p className="eyebrow">YAKLAŞAN TAŞIMALAR</p><h2>İş planım</h2></div><button className="text-button" onClick={() => onNavigate('jobs')}>Tüm işleri gör <span>→</span></button></div>
    <div className="ops-list">{jobs.map((job) => <div className="ops-row" key={job.id}><span className="ops-date"><b>{job.date.split(' ')[0]}</b><small>{job.date.split(' ')[1]}</small></span><div className="ops-row-main"><b>{job.household}</b><small>{job.route}</small></div><span className="ops-status"><i className={`listing-status ${job.type}`} />{job.state}</span><button className="row-action" onClick={() => onNavigate('jobs')}>→</button></div>)}</div>
  </>;
}

function CarrierCapacityPage() {
  const [saved, setSaved] = useState(false);
  const days = [
    { day: 'Pzt', date: '14', capacity: 2, used: 1 },
    { day: 'Sal', date: '15', capacity: 3, used: 2 },
    { day: 'Çar', date: '16', capacity: 2, used: 0 },
    { day: 'Per', date: '17', capacity: 1, used: 1 },
    { day: 'Cum', date: '18', capacity: 3, used: 1 },
    { day: 'Cmt', date: '19', capacity: 2, used: 0 },
    { day: 'Paz', date: '20', capacity: 0, used: 0 },
  ];
  return <>
    <div className="page-heading"><div><p className="eyebrow">EKİP PLANLAMASI</p><h1>Kapasite takvimi</h1><p className="page-subtitle">Günlük taşıma kapasitenizi ve ekip uygunluğunu bildirin.</p></div><span className="completion-pill">Aralık 2026 · 3 ekip</span></div>
    {saved && <div className="success-banner">✓ Kapasite bilgisi demo oturumunda güncellendi.</div>}
    <div className="capacity-layout"><section className="capacity-calendar"><div className="capacity-title"><div><p className="eyebrow">HAFTALIK GÖRÜNÜM</p><h2>14–20 Aralık</h2></div><div className="calendar-arrows"><button aria-label="Önceki hafta" disabled title="Takvim gezinmesi sonraki arayüz adımında eklenecek">‹</button><button aria-label="Sonraki hafta" disabled title="Takvim gezinmesi sonraki arayüz adımında eklenecek">›</button></div></div><div className="capacity-days">{days.map((item) => <div className={`capacity-day ${item.day === 'Sal' ? 'today' : ''}`} key={item.date}><small>{item.day}</small><b>{item.date}</b><span className="capacity-bar"><i style={{ '--used': `${item.capacity ? item.used / item.capacity * 100 : 0}%` }} /></span><em>{item.used}/{item.capacity || '—'} iş</em></div>)}</div><div className="capacity-legend"><span><i className="legend-used"/> Atanmış iş</span><span><i className="legend-free"/> Uygun kapasite</span></div></section>
      <form className="capacity-edit" onSubmit={(event) => { event.preventDefault(); setSaved(true); }}><div className="form-section-title"><span>＋</span><div><h2>Uygunluk bildir</h2><p>Günlük ekip/araç kapasitenizi girin.</p></div></div><label className="field-label" htmlFor="capacity-date">Tarih</label><input id="capacity-date" type="date" defaultValue="2026-12-19"/><label className="field-label" htmlFor="capacity-count">Taşıma kapasitesi</label><div className="input-with-suffix"><input id="capacity-count" type="number" min="0" defaultValue="2"/><span>iş/gün</span></div><label className="field-label" htmlFor="capacity-note">Not <small>(isteğe bağlı)</small></label><textarea id="capacity-note" rows="3" placeholder="Ekip veya araç uygunluğu hakkında not"/><button className="button button-primary" type="submit">Uygunluğu kaydet <span>→</span></button><p className="field-hint">Kapasite kaydı demo verisine işlenir; sistem ataması yapmaz.</p></form></div>
  </>;
}

function CarrierJobsPage() {
  const [filter, setFilter] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [jobs, setJobs] = useState([
    { id: 'task-1', date: '15 Aralık 2026', household: 'Ece D. · 3 kişilik hane', route: 'Rasimpaşa, Kadıköy → Kozyatağı, Kadıköy', status: 'Onaylandı', statusKey: 'published', cost: 6800 },
    { id: 'task-2', date: '18 Aralık 2026', household: 'Mert K. · 2 kişilik hane', route: 'Hasanpaşa, Kadıköy → Fikirtepe, Kadıköy', status: 'Planlandı', statusKey: 'draft', cost: 5400 },
    { id: 'task-3', date: '22 Aralık 2026', household: 'Deniz A. · 4 kişilik hane', route: 'Bostancı, Kadıköy → Kozyatağı, Kadıköy', status: 'Onay bekliyor', statusKey: 'pending', cost: 7600 },
  ]);
  return <>
    <div className="page-heading"><div><p className="eyebrow">TAŞIMA OPERASYONU</p><h1>İş planım</h1><p className="page-subtitle">Size atanan taşınmaları ve tarihlerini takip edin.</p></div><span className="completion-pill">3 iş · Aralık 2026</span></div>
    <div className="ops-filter-row"><button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>Tüm işler <b>{jobs.length}</b></button><button className={filter === 'pending' ? 'active' : ''} onClick={() => setFilter('pending')}>Onay bekliyor <b>{jobs.filter((job) => job.statusKey === 'pending').length}</b></button><button className={filter === 'completed' ? 'active' : ''} onClick={() => setFilter('completed')}>Tamamlandı <b>0</b></button></div>
    <div className="carrier-job-list">{jobs.filter((job) => filter === 'all' || (filter === 'pending' ? job.statusKey === 'pending' : job.statusKey === 'completed')).map((job) => <article className="carrier-job" key={job.id}><div className="carrier-job-date"><span>◷</span><b>{job.date}</b></div><div className="carrier-job-details"><h3>{job.household}</h3><p>⌖ {job.route}</p><span>Örnek taşıma teklifi: <b>{money.format(job.cost)}</b></span>{expandedId === job.id && <div className="job-extra-detail">Taşıma saati, ekip bilgisi ve taraf iletişim bilgileri atama sonrasında paylaşılır.</div>}</div><div className="carrier-job-actions"><span className={`job-status ${job.statusKey}`}><i/> {job.status}</span>{job.statusKey === 'pending' ? <button className="button button-primary" onClick={() => setJobs((old) => old.map((item) => item.id === job.id ? { ...item, status: 'Kabul edildi', statusKey: 'published' } : item))}>İşi kabul et</button> : <button className="text-button" onClick={() => setExpandedId((current) => current === job.id ? null : job.id)}>{expandedId === job.id ? 'Detayı kapat' : 'İş detayları'} →</button>}</div></article>)}</div>
    <div className="overview-note"><span>i</span><p>Hane isimleri kısaltılmış ve tüm adres/fiyat bilgileri örnek olarak üretilmiştir. Firma ve hane arasında gerçek bir atama yapılmaz.</p></div>
  </>;
}

const evacuationRecords = [
  { id: 'ev-1', household: 'Ece D.', type: 'Kiracı', district: 'Rasimpaşa', deadline: '30 Ara 2026', status: 'Konut önerildi', key: 'active', budget: 20000 },
  { id: 'ev-2', household: 'Mert K.', type: 'Malik', district: 'Hasanpaşa', deadline: '5 Oca 2027', status: 'Eşleşme bekliyor', key: 'waiting', budget: 18000 },
  { id: 'ev-3', household: 'Deniz A.', type: 'Kiracı', district: 'Bostancı', deadline: '12 Oca 2027', status: 'Taşınma planlandı', key: 'planned', budget: 24000 },
  { id: 'ev-4', household: 'Selin Y.', type: 'Malik', district: 'Fikirtepe', deadline: '20 Oca 2027', status: 'Profil eksik', key: 'waiting', budget: 22000 },
];

function MunicipalityOverview({ onNavigate }) {
  return <>
    <div className="municipality-banner"><div><p className="eyebrow">KADIKÖY İLÇE BELEDİYESİ · DEMO</p><h1>Tahliye süreçlerini<br/>tek panelden izleyin.</h1><p>Hanelerin konut ve taşınma durumunu, örnek ilçe verileriyle takip edin.</p></div><div className="municipality-seal"><span>⌂</span><small>KADIKÖY<br/>BELEDİYESİ</small></div></div>
    <div className="municipality-kpis"><div><span className="kpi-icon green">▦</span><small>Aktif tahliye kaydı</small><b>24</b><em>Örnek kayıt</em></div><div><span className="kpi-icon blue">⌂</span><small>Konutla eşleşti</small><b>17 <i>/ 24</i></b><em>71% eşleşme oranı</em></div><div><span className="kpi-icon orange">◷</span><small>30 gün içinde son tarih</small><b>8</b><em>Öncelikli takip</em></div><div><span className="kpi-icon purple">↗</span><small>Planlanan taşınma</small><b>11</b><em>7 tarih atanmayı bekliyor</em></div></div>
    <div className="municipality-content-grid"><section className="municipality-panel"><div className="panel-title"><div><p className="eyebrow">YAKLAŞAN TARİHLER</p><h2>Tahliye takvimi</h2></div><button className="text-button" onClick={() => onNavigate('evacuations')}>Tüm kayıtlar →</button></div><div className="evacuation-preview">{evacuationRecords.slice(0, 3).map((item) => <div className="evacuation-preview-row" key={item.id}><span className={`evacuation-icon ${item.key}`}>⌂</span><div><b>{item.household} · {item.district}</b><small>{item.type} · Son tarih {item.deadline}</small></div><span className={`job-status ${item.key}`}>{item.status}</span></div>)}</div></section><section className="municipality-panel pressure-panel"><div className="panel-title"><div><p className="eyebrow">İLÇE ÖZETİ</p><h2>İş yükü dağılımı</h2></div><span className="sample-chip">Örnek veri</span></div><div className="district-bars"><div><span>Kadıköy Merkez</span><b>9 kayıt</b><i><em style={{width:'82%'}}/></i></div><div><span>Kozyatağı</span><b>6 kayıt</b><i><em style={{width:'58%'}}/></i></div><div><span>Bostancı</span><b>5 kayıt</b><i><em style={{width:'45%'}}/></i></div><div><span>Fikirtepe</span><b>4 kayıt</b><i><em style={{width:'36%'}}/></i></div></div><button className="text-button district-link" onClick={() => onNavigate('area')}>Bölgesel görünümü aç →</button></section></div>
    <div className="overview-note"><span>i</span><p>Paneldeki sayılar ve mahalle dağılımları kurgusaldır; gerçek belediye kayıtlarına bağlı değildir.</p></div>
  </>;
}

function MunicipalityEvacuations() {
  const [filter, setFilter] = useState('Tümü');
  const [district, setDistrict] = useState('Tümü');
  const filtered = evacuationRecords.filter((record) => {
    const matchesStatus = filter === 'Tümü' || (filter === 'Bekleyen' ? record.key === 'waiting' : record.key !== 'waiting');
    const matchesDistrict = district === 'Tümü' || record.district === district;
    return matchesStatus && matchesDistrict;
  });
  function downloadCsv() {
    const rows = [['Hane', 'Statü', 'Mahalle', 'Tahliye son tarihi', 'Durum', 'Kira bütçesi'], ...filtered.map((item) => [item.household, item.type, item.district, item.deadline, item.status, item.budget])];
    const csv = `\uFEFF${rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(';')).join('\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tahliye-takvimi-demo.csv';
    link.click();
    URL.revokeObjectURL(url);
  }
  return <>
    <div className="page-heading"><div><p className="eyebrow">SÜREÇ YÖNETİMİ</p><h1>Tahliye takvimi</h1><p className="page-subtitle">Hanelerin tahliye tarihini ve geçici konuta yerleşme durumunu izleyin.</p></div><button className="button button-secondary" onClick={downloadCsv}>↓ Örnek CSV indir</button></div>
    <div className="municipality-filterbar"><div className="ops-filter-row"><button className={filter==='Tümü'?'active':''} onClick={() => setFilter('Tümü')}>Tümü <b>{evacuationRecords.length}</b></button><button className={filter==='Bekleyen'?'active':''} onClick={() => setFilter('Bekleyen')}>Bekleyen <b>{evacuationRecords.filter((item) => item.key === 'waiting').length}</b></button><button className={filter==='İlerliyor'?'active':''} onClick={() => setFilter('İlerliyor')}>İlerliyor <b>{evacuationRecords.filter((item) => item.key !== 'waiting').length}</b></button></div><select aria-label="Mahalle filtresi" value={district} onChange={(event) => setDistrict(event.target.value)}><option value="Tümü">Tüm mahalleler</option>{[...new Set(evacuationRecords.map((item) => item.district))].map((name) => <option key={name}>{name}</option>)}</select><span className="table-result-count">{filtered.length} örnek kayıt</span></div>
    <div className="municipality-table"><div className="municipality-table-head"><span>Hane</span><span>Statü</span><span>Mahalle</span><span>Tahliye son tarihi</span><span>Durum</span><span/></div>{filtered.map((item) => <div className="municipality-table-row" key={item.id}><div className="municipality-household"><span>{item.household.split(' ').map((part) => part[0]).join('')}</span><b>{item.household}<small>{item.type} · Kira bütçesi {money.format(item.budget)}</small></b></div><span className="table-muted">{item.type}</span><span className="table-muted">{item.district}</span><b className="deadline-text">{item.deadline}</b><span className={`job-status ${item.key}`}>{item.status}</span><button className="row-action" disabled title="Kayıt ayrıntısı sonraki arayüz adımında eklenecek" aria-label={`${item.household} kaydı`}>→</button></div>)}</div>
    <div className="overview-note"><span>i</span><p>Bu prototipte kayıtlar sentetik örneklerdir. “Raporu indir” ve kayıt ayrıntısı eylemleri henüz demo arayüzü dışına bağlı değildir.</p></div>
  </>;
}

function MunicipalityArea() {
  return <>
    <div className="page-heading"><div><p className="eyebrow">COĞRAFİ ÖZET</p><h1>Bölgesel görünüm</h1><p className="page-subtitle">Örnek tahliye kayıtlarını mahalle ve konut önerileriyle birlikte inceleyin.</p></div><span className="sample-chip">Sentetik veri</span></div>
    <div className="area-layout"><section className="area-map"><div className="area-map-top"><span><i/> Kadıköy, İstanbul</span><span className="map-schematic-chip">Şematik harita</span></div><div className="area-water"/><div className="area-grid-lines"/><div className="area-neighborhood n1"><b>Kozyatağı</b><span>6 tahliye</span></div><div className="area-neighborhood n2"><b>Bostancı</b><span>5 tahliye</span></div><div className="area-neighborhood n3"><b>Fikirtepe</b><span>4 tahliye</span></div><div className="area-neighborhood n4"><b>Merkez</b><span>9 tahliye</span></div><div className="area-legend"><span><i className="legend-home"/> Önerilen konut</span><span><i className="legend-evac"/> Tahliye kaydı</span></div><p className="area-disclaimer">Mahalle yerleşimi ve yoğunluk gösterimi şematiktir.</p></section><aside className="area-side-panel"><p className="eyebrow">MAHALLE ÖZETİ</p><h2>Kadıköy geneli</h2><div className="area-total"><b>24</b><span>aktif tahliye kaydı</span></div><div className="district-bars"><div><span>Kadıköy Merkez</span><b>9</b><i><em style={{width:'82%'}}/></i></div><div><span>Kozyatağı</span><b>6</b><i><em style={{width:'58%'}}/></i></div><div><span>Bostancı</span><b>5</b><i><em style={{width:'45%'}}/></i></div><div><span>Fikirtepe</span><b>4</b><i><em style={{width:'36%'}}/></i></div></div><div className="area-note">Bölgesel kira baskısı göstergesi, gerçek piyasa verisi kullanılmadığı için bu prototipte hesaplanmıyor.</div></aside></div>
  </>;
}

export default function App() {
  const [activePage, setActivePage] = useState('overview');
  const [activeRole, setActiveRole] = useState('household');
  const [ownerListings, setOwnerListings] = useState(initialOwnerListings);
  const [selectedId, setSelectedId] = useState(properties[0].id);
  const [detailProperty, setDetailProperty] = useState(null);
  const [acceptedProperty, setAcceptedProperty] = useState(null);
  const [toast, setToast] = useState('');

  function decide(status, property) {
    if (status === 'accepted') setAcceptedProperty(property);
    setToast(status === 'accepted' ? 'Öneri demo oturumunda kabul edildi.' : 'Öneri demo oturumunda uygun değil olarak işaretlendi.');
    setDetailProperty(null);
    window.setTimeout(() => setToast(''), 3600);
  }

  const roleNav = {
    household: navItems,
    owner: ownerNavItems,
    carrier: carrierNavItems,
    municipality: municipalityNavItems,
  };
  const currentNav = roleNav[activeRole] ?? navItems;
  const roleIdentity = {
    household: { avatar: 'A', name: 'Ayşe Demir', label: 'Hane hesabı' },
    owner: { avatar: 'K', name: 'Konut sahibi', label: 'Konut sahibi hesabı' },
    carrier: { avatar: 'N', name: 'Mavi Nakliyat', label: 'Nakliye firması' },
    municipality: { avatar: 'B', name: 'Kadıköy Belediyesi', label: 'Belediye hesabı' },
  }[activeRole];
  const title = currentNav.find((item) => item.id === activePage)?.label ?? 'Genel bakış';
  function changeRole(role) {
    setActiveRole(role);
    setActivePage('overview');
  }
  function saveOwnerListing(listing) {
    setOwnerListings((current) => [listing, ...current]);
    setActivePage('listings');
    setToast('İlan taslak olarak eklendi (demo oturumu).');
    window.setTimeout(() => setToast(''), 3600);
  }
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => setActivePage('overview')}><span className="brand-mark"><i /><i /><i /></span><span>geçici<span className="brand-soft">yuva</span><small>BARINMA VE TAŞINMA DESTEĞİ</small></span></button>
        <div className="account-switch"><span className="avatar">{roleIdentity.avatar}</span><span><b>{roleIdentity.name}</b><small>{roleIdentity.label}</small></span><select aria-label="Demo rolünü değiştir" value={activeRole} onChange={(event) => changeRole(event.target.value)}><option value="household">Rol: Hane halkı</option><option value="owner">Rol: Konut sahibi</option><option value="carrier">Rol: Nakliye firması</option><option value="municipality">Rol: Belediye</option></select></div>
        <p className="nav-caption">MENÜ</p>
        <nav className="main-nav" aria-label="Ana menü">{currentNav.map((item) => <button key={item.id} className={activePage === item.id ? 'active' : ''} onClick={() => setActivePage(item.id)}><span className="nav-icon">{item.icon}</span><span>{item.label}</span>{item.count && <small>{item.count}</small>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="support-card"><div className="support-spark">✳</div><b>Yardıma mı ihtiyacınız var?</b><p>Süreçle ilgili sorularınız için destek sayfasına göz atın.</p><button onClick={() => setToast('Destek sayfası sonraki sürümde eklenecek.')}>Destek merkezine git <span>→</span></button></div><div className="demo-label"><span /> Demo ortamı <small>Örnek veriler kullanılıyor</small></div></div>
      </aside>
      <main className="main-area">
        <header className="topbar"><div className="mobile-brand"><span className="brand-mark"><i /><i /><i /></span>geçiciyuva</div><div className="breadcrumb">{roleIdentity.label} <span>/</span> <b>{title}</b></div><div className="topbar-actions"><span className="pilot-tag"><i /> Kadıköy pilot bölgesi</span><button className="icon-button" aria-label="Bildirimler" onClick={() => setToast('Yeni bildiriminiz yok (demo).')}>♧<i /></button><button className="top-avatar" aria-label="Hesap menüsü">{roleIdentity.avatar}</button></div></header>
        <div className="page-content">
          {activeRole === 'household' && activePage === 'overview' && <OverviewPage onNavigate={setActivePage} onDetails={setDetailProperty} />}
          {activeRole === 'household' && activePage === 'profile' && <ProfilePage />}
          {activeRole === 'household' && activePage === 'homes' && <RecommendationPage selectedId={selectedId} setSelectedId={setSelectedId} onDetails={setDetailProperty} />}
          {activeRole === 'household' && activePage === 'move' && <MovePage acceptedProperty={acceptedProperty} />}
          {activeRole === 'owner' && activePage === 'overview' && <OwnerOverview onNavigate={setActivePage} listings={ownerListings} />}
          {activeRole === 'owner' && activePage === 'listings' && <OwnerListingsPage onNavigate={setActivePage} listings={ownerListings} />}
          {activeRole === 'owner' && activePage === 'new-listing' && <NewListingPage onNavigate={setActivePage} onSaved={saveOwnerListing} />}
          {activeRole === 'owner' && activePage === 'requests' && <OwnerRequestsPage onNavigate={setActivePage} />}
          {activeRole === 'carrier' && activePage === 'overview' && <CarrierOverview onNavigate={setActivePage} />}
          {activeRole === 'carrier' && activePage === 'capacity' && <CarrierCapacityPage />}
          {activeRole === 'carrier' && activePage === 'jobs' && <CarrierJobsPage />}
          {activeRole === 'municipality' && activePage === 'overview' && <MunicipalityOverview onNavigate={setActivePage} />}
          {activeRole === 'municipality' && activePage === 'evacuations' && <MunicipalityEvacuations />}
          {activeRole === 'municipality' && activePage === 'area' && <MunicipalityArea />}
        </div>
      </main>
      {detailProperty && <DetailModal property={detailProperty} onClose={() => setDetailProperty(null)} onDecision={decide} />}
      {toast && <div className="toast"><span>✓</span>{toast}</div>}
    </div>
  );
}
