export type AppRoute =
  | 'home'
  | 'workspace'
  | 'my-briefs'
  | 'features'
  | 'how-it-works'
  | 'login'
  | 'signup'
  | 'forgot-password'
  | 'settings'
  | 'help'
  | 'results';

export type SettingsTab =
  | 'account'
  | 'profile'
  | 'security'
  | 'notifications'
  | 'appearance'
  | 'privacy'
  | 'management';

export type QuestionPriority = 'High' | 'Medium' | 'Low';

export interface ProjectOverviewData {
  title: string;
  summary: string;
  /** Only populated when clearly supported by the supplied client request. */
  project_type: string | null;
  project_type_note?: string;
  counts: {
    confirmed: number;
    unclear: number;
    missing: number;
  };
}

export interface ConfirmedRequirement {
  id: string;
  requirement: string;
  evidence_phrase: string;
  category: string;
  notes?: string;
}

export interface UnclearRequirement {
  id: string;
  requirement: string;
  evidence_phrase: string;
  reason_unclear: string;
  suggested_clarification: string;
  category: string;
}

export interface MissingRequirement {
  id: string;
  missing_item: string;
  why_it_matters: string;
  suggested_question: string;
  category: string;
}

export interface AmbiguityItem {
  id: string;
  original_phrase: string;
  issue: string;
  suggested_clarification: string;
  impact_area: string;
}

export interface ClarificationQuestion {
  id: string;
  priority: QuestionPriority;
  question: string;
  context: string;
  related_to: string;
}

export interface ProjectBriefSections {
  project_overview: string;
  project_objectives: string;
  confirmed_scope: string;
  unresolved_requirements: string;
  deliverables: string;
  constraints_and_dependencies: string;
  timeline: string;
}

export interface DeliverableChecklistItem {
  id: string;
  text: string;
  status: 'Confirmed' | 'To be confirmed';
  checked: boolean;
  isCustom?: boolean;
}

export interface AnalysisResult {
  id: string;
  created_at: string;
  source_request: string;
  is_sample_demo: boolean;
  demo_notice: string;
  project_overview: ProjectOverviewData;
  confirmed_requirements: ConfirmedRequirement[];
  unclear_requirements: UnclearRequirement[];
  missing_requirements: MissingRequirement[];
  ambiguities: AmbiguityItem[];
  clarification_questions: ClarificationQuestion[];
  project_brief: ProjectBriefSections;
  deliverables_checklist: DeliverableChecklistItem[];
}

export type BriefStatus = 'Draft' | 'In Review' | 'Confirmed' | 'Archived';

export interface SavedBriefRecord {
  id: string;
  owner_id: string;
  title: string;
  status?: BriefStatus;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  is_deleted?: boolean;
  result: AnalysisResult;
  edited_brief?: ProjectBriefSections;
  checklist?: DeliverableChecklistItem[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  isError?: boolean;
}
