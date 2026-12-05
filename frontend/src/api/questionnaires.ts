import { apiFetch } from './client';

export type QuestionnaireType = 'PHQ9' | 'GAD7';
export type Severity = 'MINIMAL' | 'MILD' | 'MODERATE' | 'MODERATELY_SEVERE' | 'SEVERE';

// un chestionar completat, asa cum il trimite backend-ul inapoi
export type QuestionnaireResult = {
  id: string;
  type: QuestionnaireType;
  answers: number[]; // 0..3 pentru fiecare intrebare
  score: number;
  severity: Severity;
  takenAt: string; // ISO
  needsSupport: boolean; // PHQ-9: raspuns peste 0 la intrebarea 9
};

export function submitQuestionnaire(type: QuestionnaireType, answers: number[]) {
  return apiFetch<QuestionnaireResult>('/questionnaires', {
    method: 'POST',
    body: JSON.stringify({ type, answers }),
  });
}

// istoricul, cele mai noi primele; fara tip = amandoua
export function getQuestionnaires(type?: QuestionnaireType) {
  return apiFetch<QuestionnaireResult[]>(`/questionnaires${type ? `?type=${type}` : ''}`);
}
