import { apiFetch } from './client';

// o intrare din jurnal, asa cum o trimite backend-ul (deja decriptata)
export type JournalEntry = {
  id: string;
  title: string;
  body: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
};

// toate intrarile, cele mai noi primele
export function getJournal() {
  return apiFetch<JournalEntry[]>('/journal');
}

export function createEntry(title: string, body: string) {
  return apiFetch<JournalEntry>('/journal', {
    method: 'POST',
    body: JSON.stringify({ title, body }),
  });
}

export function updateEntry(id: string, title: string, body: string) {
  return apiFetch<JournalEntry>(`/journal/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ title, body }),
  });
}

export function deleteEntry(id: string) {
  return apiFetch<void>(`/journal/${id}`, { method: 'DELETE' });
}
