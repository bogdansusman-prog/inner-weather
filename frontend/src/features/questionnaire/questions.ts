import type { QuestionnaireType, Severity } from '../../api/questionnaires';
import type { TextKey } from '../../i18n/en';

// Textele vin din dictionar. Sunt cele oficiale (PHQ-9 si GAD-7), cuvant cu cuvant:
// sunt instrumente validate, nu le reformulam.
export const QUESTIONS: Record<QuestionnaireType, TextKey[]> = {
  PHQ9: ['phq.q1', 'phq.q2', 'phq.q3', 'phq.q4', 'phq.q5', 'phq.q6', 'phq.q7', 'phq.q8', 'phq.q9'],
  GAD7: ['gad.q1', 'gad.q2', 'gad.q3', 'gad.q4', 'gad.q5', 'gad.q6', 'gad.q7'],
};

// raspunsurile, cu punctajul lor (indexul = punctele)
export const ANSWERS: TextKey[] = ['quiz.a0', 'quiz.a1', 'quiz.a2', 'quiz.a3'];

export const MAX_SCORE: Record<QuestionnaireType, number> = { PHQ9: 27, GAD7: 21 };

// PHQ-9, intrebarea 9 (index 8): orice raspuns peste "deloc" inseamna ca omul are nevoie de sprijin acum.
// O calculam si aici, ca sa aratam sprijinul chiar daca serverul nu raspunde.
export function needsSupportNow(type: QuestionnaireType, answers: number[]) {
  return type === 'PHQ9' && (answers[8] ?? 0) > 0;
}

// aceleasi praguri ca in backend (QuestionnaireService), pentru cand serverul nu raspunde
export function severityOf(type: QuestionnaireType, score: number): Severity {
  if (score <= 4) return 'MINIMAL';
  if (score <= 9) return 'MILD';
  if (score <= 14) return 'MODERATE';
  if (type === 'PHQ9' && score <= 19) return 'MODERATELY_SEVERE';
  return 'SEVERE';
}