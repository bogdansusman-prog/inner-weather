import { apiFetch } from './client';
import type { Severity } from './questionnaires';

// ultimul chestionar de un tip (sau null daca nu l-a facut niciodata)
export type LatestQuestionnaire = {
  score: number;
  severity: Severity;
  takenAt: string; // ISO
};

// rezumatul de la /api/insights
export type Insights = {
  checkIn: {
    avgEnergy7d: number | null; // null daca nu are check-in-uri in perioada
    avgPleasantness7d: number | null;
    avgEnergy30d: number | null;
    avgPleasantness30d: number | null;
    totalCheckIns7d: number;
    totalCheckIns30d: number;
  };
  latestPhq9: LatestQuestionnaire | null;
  latestGad7: LatestQuestionnaire | null;
  // topEmotions exista in raspuns, dar vine mereu gol (nu trimitem emotii la check-in), asa ca il ignoram
};

export function getInsights() {
  return apiFetch<Insights>('/insights');
}