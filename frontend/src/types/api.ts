export type CaseStatus = 'draft' | 'submitted';
export type QuestionType = 'text' | 'number' | 'boolean' | 'single_choice' | 'multi_choice' | 'datetime';

export interface Question {
  id: string;
  section: string;
  label: string;
  type: QuestionType;
  required: boolean;
  optionsJson?: string | null;
  helperText?: string | null;
  redFlagTag?: string | null;
}

export interface Answer {
  id: string;
  caseId: string;
  questionId: string;
  valueJson: string;
}

export interface PatientProfile {
  id: string;
  caseId: string;
  profileJson: string;
}

export interface ChatMessage {
  id: string;
  role: 'student' | 'patient' | 'system';
  content: string;
  createdAt: string;
}

export interface Scenario {
  id: string;
  title: string;
  summary: string;
  profileJson: string;
  personality: string;
}

export interface Case {
  id: string;
  title: string;
  status: CaseStatus;
  createdAt: string;
  updatedAt: string;
  scenarioId?: string | null;
  answers?: Answer[];
  profile?: PatientProfile | null;
  chat?: ChatMessage[];
  scenario?: Scenario | null;
}
