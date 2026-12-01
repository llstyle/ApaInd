// По умолчанию API на том же адресе, что и сайт: в production его отдаёт тот же
// сервер, в dev запросы проксирует Vite (vite.config.js).
const API_BASE = import.meta.env.VITE_API_BASE || "/api";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include", // cookie сессии
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const error = new Error(body.error || `Ошибка запроса: ${res.status}`);
    error.status = res.status;
    error.body = body;
    throw error;
  }

  return res.json();
}

export function fetchPair() {
  return request("/pair");
}

export function submitVote(winnerId, loserId) {
  return request("/vote", {
    method: "POST",
    body: JSON.stringify({ winnerId, loserId }),
  });
}

export function fetchRankings() {
  return request("/rankings");
}

export function fetchHistory(subjectId) {
  return request(`/subjects/${subjectId}/history`);
}

// Возвращает функцию отписки. EventSource сам переподключается при обрыве.
export function subscribeRankings({ onRankings, onStatus }) {
  const source = new EventSource(`${API_BASE}/subjects/stream`, {
    withCredentials: true,
  });

  onStatus?.("connecting");
  source.onopen = () => onStatus?.("live");
  source.onerror = () => onStatus?.("connecting");

  source.addEventListener("rankings", (e) => {
    onRankings?.(JSON.parse(e.data));
  });

  return () => source.close();
}
