import { apiFetch } from './client';
import type { LinkRequest } from './therapist';

// "I need to talk": anunta terapeutul activ. notified = false daca omul nu are terapeut.
export function requestTalk() {
  return apiFetch<{ notified: boolean }>('/talk', { method: 'POST' });
}

// legaturile mele cu terapeuti (ca sa stim daca am unul activ)
export function getMyLinks() {
  return apiFetch<LinkRequest[]>('/links/my');
}