import type { CheckIn } from './checkins';
import { apiFetch } from './client';
import type { Insights } from './insights';
import type { QuestionnaireResult } from './questionnaires';

// un client din lista terapeutului
export type ClientSummary = {
  id: string;
  name: string;
  email: string;
};

// o cerere de legatura trimisa de un client (prin codul terapeutului)
export type LinkRequest = {
  id: string;
  therapistId: string;
  clientId: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'ENDED'; // ENDED = acceptata, apoi incheiata
  createdAt: string; // ISO
  updatedAt: string;
  clientName?: string | null; // trimise doar in lista terapeutului
  clientEmail?: string | null;
};

// clientii terapeutului: cei inregistrati cu codul lui + cei cu cererea acceptata
export function getClients() {
  return apiFetch<ClientSummary[]>('/therapist/clients');
}

// check-in-urile unui client de la `from` pana acum (jurnalul nu e niciodata trimis terapeutului)
export function getClientCheckIns(clientId: string, from: Date) {
  return apiFetch<CheckIn[]>(`/therapist/clients/${clientId}/check-ins?from=${encodeURIComponent(from.toISOString())}`);
}

// chestionarele unui client, cele mai noi primele
export function getClientQuestionnaires(clientId: string) {
  return apiFetch<QuestionnaireResult[]>(`/therapist/clients/${clientId}/questionnaires`);
}

// rezumatul unui client: media pe 7 / 30 de zile si ultimele chestionare
export function getClientInsights(clientId: string) {
  return apiFetch<Insights>(`/therapist/clients/${clientId}/insights`);
}

// toate cererile primite (si cele deja acceptate / respinse)
export function getLinkRequests() {
  return apiFetch<LinkRequest[]>('/links/requests');
}

// terapeutul accepta sau respinge o cerere
export function answerLinkRequest(id: string, status: 'ACCEPTED' | 'REJECTED') {
  return apiFetch<LinkRequest>(`/links/${id}/status?status=${status}`, { method: 'PATCH' });
}

// o alerta pentru terapeut: clientul a cerut sa vorbeasca sau a raspuns peste 0 la PHQ-9 intrebarea 9.
// Alerta nu contine raspunsurile, doar tipul.
export type Alert = {
  id: string;
  clientId: string;
  clientName: string | null;
  type: 'SELF_HARM' | 'TALK_REQUEST';
  createdAt: string; // ISO
  seenAt: string | null; // null = nevazuta
};

// alertele terapeutului, cele mai noi primele; unseen = doar cele nevazute
export function getAlerts(unseen: boolean) {
  return apiFetch<Alert[]>(`/therapist/alerts?unseen=${unseen}`);
}

// marcheaza alerta ca vazuta (sau din nou nevazuta)
export function markAlertSeen(id: string, seen = true) {
  return apiFetch<void>(`/therapist/alerts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ seen }),
  });
}