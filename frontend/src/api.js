const baseUrl = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '');

let session;
let refreshInFlight;
const listeners = new Set();

function setSession(next) {
  session = next;
  listeners.forEach((listener) => listener());
}

async function send(path, { method = 'GET', data, signal, token } = {}) {
  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method, signal, credentials: 'include',
      headers: {
        ...(data && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
  } catch (error) {
    if (signal?.aborted || error.name === 'AbortError') throw error;
    throw new Error('API bağlantısı kurulamadı. Backend servisinin çalıştığını kontrol edin.');
  }
  if (response.status === 204) return null;
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    let message = `İşlem tamamlanamadı (HTTP ${response.status}).`;
    const detail = body?.detail;
    if (typeof detail === 'string') message = detail;
    if (Array.isArray(detail)) message = detail.map((item) => `${item.loc.slice(1).join('.')}: ${item.msg}`).join(' · ');
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return body;
}

function refreshSession() {
  if (!refreshInFlight) {
    refreshInFlight = send('/auth/refresh', { method: 'POST' })
      .then((next) => { setSession(next); return next; })
      .catch((error) => {
        if (error.status === 401 || session === undefined) setSession(null);
        throw error;
      })
      .finally(() => { refreshInFlight = undefined; });
  }
  return refreshInFlight;
}

export const auth = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getUser: () => session == null ? session : session.user,
  restore: () => session === undefined ? refreshSession().catch(() => {}) : Promise.resolve(),
  async login(data) {
    const next = await send('/auth/login', { method: 'POST', data });
    setSession(next);
  },
  async register(data) {
    const next = await send('/auth/register', { method: 'POST', data });
    setSession(next);
  },
  async logout() {
    if (refreshInFlight) await refreshInFlight.catch(() => {});
    await send('/auth/logout', { method: 'POST' });
    setSession(null);
  },
};

async function request(path, options = {}) {
  const token = session?.access_token;
  try {
    return await send(path, { ...options, token });
  } catch (error) {
    if (error.status !== 401 || !token || !session || options.signal?.aborted) throw error;
    const next = session.access_token !== token ? session : await refreshSession();
    return send(path, { ...options, token: next.access_token });
  }
}

const actorId = () => session?.user.actor_id;

export const api = {
  async loadRole(user, signal) {
    const get = (path) => request(path, { signal });
    const id = user.actor_id;
    switch (user.role) {
      case 'household': {
        const [profile, recommendations, moveStatus] = await Promise.all([
          get(`/households/${id}`),
          get(`/housing/recommendations?household_id=${id}`),
          get(`/households/${id}/move-status`),
        ]);
        return { profile, recommendations, moveStatus };
      }
      case 'owner': {
        const [listings, requests, profile] = await Promise.all([
          get(`/housing?owner_id=${id}`), get(`/matches?owner_id=${id}`), get('/profiles/me'),
        ]);
        return { listings, requests, profile };
      }
      case 'carrier': {
        const [slots, jobs, service, profile] = await Promise.all([
          get(`/carriers/${id}/capacity`), get(`/carriers/${id}/moves`),
          get('/health'), get('/profiles/me'),
        ]);
        return { slots, jobs, planningDate: service.planning_date, profile };
      }
      case 'municipality': {
        const [records, households, profile] = await Promise.all([
          get('/evacuations'), get('/households'), get('/profiles/me'),
        ]);
        return { records, households, profile };
      }
      default:
        throw new Error('Hesap rolü bulunamadı.');
    }
  },
  saveHousehold: (data) => request(`/households/${actorId()}`, { method: 'PUT', data }),
  saveProfile: (data) => request('/profiles/me', { method: 'PUT', data }),
  notifications: (signal) => request('/notifications', { signal }),
  readNotifications: (ids, signal) => request('/notifications/read', { method: 'POST', data: { ids }, signal }),
  deleteNotification: (id) => request(`/notifications/${id}`, { method: 'DELETE' }),
  saveListing: (id, data) => request(id ? `/housing/${id}` : '/housing', {
    method: id ? 'PUT' : 'POST', data: { owner_id: actorId(), ...data },
  }),
  householdDecision: (listingId, decision) => request('/matches', {
    method: 'POST', data: { household_id: actorId(), listing_id: listingId, decision },
  }),
  ownerDecision: (matchId, decision) => request(`/matches/${matchId}/decision`, {
    method: 'POST', data: { owner_id: actorId(), decision },
  }),
  schedule: (matchId) => request(`/matches/${matchId}/schedule`, { method: 'POST' }),
  saveCapacity: (data) => request(`/carriers/${actorId()}/capacity`, { method: 'PUT', data }),
  updateMove: (matchId, status) => request(`/moves/${matchId}`, {
    method: 'PATCH', data: { carrier_id: actorId(), status },
  }),
  saveEvacuation: (householdId, record, editing) => request(
    editing ? `/evacuations/${householdId}` : '/evacuations',
    { method: editing ? 'PUT' : 'POST', data: editing ? record : { household_id: householdId, ...record } },
  ),
};
