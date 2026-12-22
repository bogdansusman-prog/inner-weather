import { apiFetch } from './client';

// GDPR: sterge contul si toate datele. Parola se cere din nou, ca nimeni sa nu-l stearga din greseala.
// Raspunde 204 daca a mers, 401 daca parola e gresita.
export function deleteAccount(password: string) {
  return apiFetch<void>('/me', {
    method: 'DELETE',
    body: JSON.stringify({ password }),
  });
}