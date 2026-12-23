import { apiFetch } from './client';

// spune serverului unde sa trimita notificarile pentru contul logat
export function registerPushToken(token: string) {
  return apiFetch<void>('/push/token', {
    method: 'POST',
    body: JSON.stringify({ token, deviceType: 'WEB' }),
  });
}

// serverul nu mai trimite notificari pe acest browser
export function unregisterPushToken(token: string) {
  return apiFetch<void>(`/push/token?token=${encodeURIComponent(token)}`, { method: 'DELETE' });
}