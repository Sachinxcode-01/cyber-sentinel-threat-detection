import type { EmergencySituationId } from '@/core/digital-arrest/types';

export interface EmergencySituationMeta {
  id: EmergencySituationId;
  shortLabel: string;
  description: string;
}

export interface EmergencyChecklistItem {
  id: string;
  label: string;
  detail: string;
}
