import type { AssistantProviderId, AssistantProviderPreference } from '@/config/assistant.config';
import type {
  AssistantAttachmentInput,
  AssistantContextScope,
} from '@/features/assistant/schemas/assistant.schema';
import type {
  AssistantAssessmentCard,
  AssistantCitation,
  AssistantToolCallRecord,
} from '@/services/assistant/assistant.service';

export type AssistantDisplayMode =
  | 'bubble'
  | 'compact'
  | 'expanded'
  | 'docked'
  | 'fullscreen';

export type AssistantDockSide = 'left' | 'right';

export type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export interface Point2D {
  x: number;
  y: number;
}

export interface WindowSize {
  width: number;
  height: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface AssistantLayoutPreferences {
  displayMode: AssistantDisplayMode;
  lastOpenMode: Exclude<AssistantDisplayMode, 'bubble'>;
  launcherPosition: Point2D | null;
  windowPosition: Point2D | null;
  windowSize: WindowSize;
  dockSide: AssistantDockSide;
  dockedWidth: number;
  dockedCollapsed: boolean;
  edgeSnapEnabled: boolean;
  magneticDockEnabled: boolean;
}

export type ProviderStatusMap = Record<
  AssistantProviderId,
  { configured: boolean; model: string }
>;

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  meta?: string;
  provider?: string;
  model?: string;
  fallbackUsed?: boolean;
  streaming?: boolean;
  stopped?: boolean;
  attachments?: Array<Pick<AssistantAttachmentInput, 'id' | 'name' | 'kind' | 'mimeType' | 'sizeBytes' | 'imageDataUrl'>>;
  toolCalls?: AssistantToolCallRecord[];
  citations?: AssistantCitation[];
  assessmentCards?: AssistantAssessmentCard[];
}

export interface AssistantConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: AssistantMessage[];
  temporary?: boolean;
}

export interface AssistantPageContextMeta {
  pathname: string;
  pageTitle: string;
  section: string;
  summary: string;
  suggestedPrompts: readonly string[];
}

export interface AssistantRuntimeStateSnapshot {
  preferredProvider: AssistantProviderPreference;
  preferredModel: string;
  consent: boolean;
  contextScope: AssistantContextScope;
  temporaryChat: boolean;
}
