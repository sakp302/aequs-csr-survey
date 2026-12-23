export type ObjectiveId = 'objective1' | 'objective2' | 'objective3';

export type GenderOption = 'Male' | 'Female' | 'Other';
export type EducationOption = 'Illiterate' | 'Primary' | 'High School' | 'PUC' | 'Graduate & above';
export type OccupationOption =
  | 'Agriculture'
  | 'Daily Wage Labor'
  | 'Industrial Worker'
  | 'Business'
  | 'Other';

export interface ScaleOption {
  code: string;
  label: string;
  score: number | null; // null for Not Applicable
  positive: boolean;
  color: string;
}

export interface QuestionItem {
  id: string;
  slNo: number; // Printed Sl. No. in the PDF
  text: string;
  sectionId: string;
  objectiveId: ObjectiveId;
  scaleId: ScaleId;
}

export type ScaleId =
  | 'socio_economic'
  | 'env_agreement'
  | 'effectiveness'
  | 'community_need'
  | 'yes_no'
  | 'participation'
  | 'opinion';

export interface SectionDefinition {
  id: string;
  objectiveId: ObjectiveId;
  shortTitle: string;
  title: string;
  instructions: string;
  scaleId: ScaleId;
  questions: QuestionItem[];
}

export interface ObjectiveDefinition {
  id: ObjectiveId;
  shortLabel: string;
  codeLabel: string;
  title: string;
  subtitle: string;
  sourceFileLabel: string;
  hasBeforeAfterIncome: boolean;
  hasEmployeeFields: boolean;
  sections: SectionDefinition[];
}

export interface RespondentProfile {
  respondentName: string;
  villageName: string;
  age: number;
  gender: GenderOption;
  education: EducationOption;
  occupation: OccupationOption;
  annualIncome: number;
  incomeBeforeCSR: number;
  incomeAfterCSR: number;
  departmentRole: string;
  yearsAtAequs: number;
}

export interface SurveyResponseRecord {
  id: string;
  ownerId: string;
  objectiveType: ObjectiveId;
  profile: RespondentProfile;
  answers: Record<string, string>;
  notes: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export type ExportFormatMode = 'codes' | 'labels' | 'scores';

export type AppTab = 'survey' | 'sheet' | 'reports' | 'export';
