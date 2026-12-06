import { generatePath } from 'react-router';

const pages = {
  household: {
    overview: { path: '/hane', label: 'Genel bakış', icon: '⌂' },
    profile: { path: '/hane/profil', label: 'Hane profilim', icon: '◉' },
    homes: { path: '/hane/konutlar', label: 'Konut önerileri', icon: '⌕' },
    move: { path: '/hane/tasinma', label: 'Taşınma sürecim', icon: '↗' },
    'home-detail': { path: '/hane/konutlar/:listingId', label: 'Konut ayrıntısı', parent: 'homes' },
  },
  owner: {
    overview: { path: '/konut-sahibi', label: 'Genel bakış', icon: '⌂' },
    profile: { path: '/konut-sahibi/profil', label: 'Profilim', icon: '◉' },
    listings: { path: '/konut-sahibi/ilanlar', label: 'İlanlarım', icon: '▤' },
    requests: { path: '/konut-sahibi/basvurular', label: 'Hane başvuruları', icon: '◎' },
    'new-listing': { path: '/konut-sahibi/ilanlar/yeni', label: 'Yeni ilan ekle', icon: '+' },
    'edit-listing': { path: '/konut-sahibi/ilanlar/:listingId/duzenle', label: 'İlanı düzenle', parent: 'listings' },
  },
  carrier: {
    overview: { path: '/nakliye', label: 'Genel bakış', icon: '⌂' },
    profile: { path: '/nakliye/profil', label: 'Firma profilim', icon: '◉' },
    capacity: { path: '/nakliye/kapasite', label: 'Kapasite takvimi', icon: '▦' },
    jobs: { path: '/nakliye/isler', label: 'İş planım', icon: '↗' },
  },
  municipality: {
    overview: { path: '/belediye', label: 'Genel bakış', icon: '⌂' },
    profile: { path: '/belediye/profil', label: 'Belediye profilim', icon: '◉' },
    evacuations: { path: '/belediye/tahliyeler', label: 'Tahliye takvimi', icon: '▦' },
    area: { path: '/belediye/bolgeler', label: 'Bölgesel görünüm', icon: '⌖' },
    'new-evacuation': { path: '/belediye/tahliyeler/yeni', label: 'Yeni tahliye kaydı', parent: 'evacuations' },
    'edit-evacuation': { path: '/belediye/tahliyeler/:householdId/duzenle', label: 'Tahliye kaydını düzenle', parent: 'evacuations' },
  },
};

export const appRoutes = Object.entries(pages).flatMap(([role, rolePages]) =>
  Object.entries(rolePages).map(([id, page]) => ({ role, id, ...page })),
);

export function pageUrl(role, page = 'overview', params) {
  return generatePath(pages[role][page].path, params);
}
