import { EDUCATION_OPTIONS, GENDER_OPTIONS, OCCUPATION_OPTIONS } from '../data/questionnaires';
import type { ObjectiveId, RespondentProfile } from '../types/survey';

/** Synchronized with firebase-blueprint.json & firestore.rules */
export const VALIDATION_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  ID_MAX_LEN: 128,
  NAME_MAX_LEN: 120,
  VILLAGE_MAX_LEN: 120,
  DEPT_MAX_LEN: 120,
  NOTES_MAX_LEN: 500,
  AGE_MIN: 10,
  AGE_MAX: 120,
  INCOME_MIN: 0,
  INCOME_MAX: 100000000,
  YEARS_MIN: 0,
  YEARS_MAX: 60,
  MAX_ANSWERS: 40,
} as const;

export function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeProfile(profile: RespondentProfile): RespondentProfile {
  return {
    respondentName: sanitizeString(profile.respondentName, VALIDATION_LIMITS.NAME_MAX_LEN),
    villageName: sanitizeString(profile.villageName, VALIDATION_LIMITS.VILLAGE_MAX_LEN),
    age: Math.round(clampNumber(Number(profile.age), VALIDATION_LIMITS.AGE_MIN, VALIDATION_LIMITS.AGE_MAX)),
    gender: GENDER_OPTIONS.includes(profile.gender) ? profile.gender : 'Male',
    education: EDUCATION_OPTIONS.includes(profile.education) ? profile.education : 'High School',
    occupation: OCCUPATION_OPTIONS.includes(profile.occupation) ? profile.occupation : 'Agriculture',
    annualIncome: clampNumber(Number(profile.annualIncome || 0), VALIDATION_LIMITS.INCOME_MIN, VALIDATION_LIMITS.INCOME_MAX),
    incomeBeforeCSR: clampNumber(Number(profile.incomeBeforeCSR || 0), VALIDATION_LIMITS.INCOME_MIN, VALIDATION_LIMITS.INCOME_MAX),
    incomeAfterCSR: clampNumber(Number(profile.incomeAfterCSR || 0), VALIDATION_LIMITS.INCOME_MIN, VALIDATION_LIMITS.INCOME_MAX),
    departmentRole: sanitizeString(profile.departmentRole || '', VALIDATION_LIMITS.DEPT_MAX_LEN),
    yearsAtAequs: clampNumber(Number(profile.yearsAtAequs || 0), VALIDATION_LIMITS.YEARS_MIN, VALIDATION_LIMITS.YEARS_MAX),
  };
}

export function sanitizeAnswers(answers: Record<string, string>): Record<string, string> {
  const entries = Object.entries(answers)
    .filter(([k, v]) => typeof k === 'string' && typeof v === 'string' && v.trim().length > 0)
    .slice(0, VALIDATION_LIMITS.MAX_ANSWERS);
  return Object.fromEntries(entries);
}

export function validateProfileForSubmit(
  profile: RespondentProfile,
  objectiveType: ObjectiveId
): string[] {
  const errors: string[] = [];
  const name = profile.respondentName.trim();
  const village = profile.villageName.trim();

  if (!name) errors.push('Respondent name is required.');
  if (name.length > VALIDATION_LIMITS.NAME_MAX_LEN)
    errors.push(`Respondent name must be under ${VALIDATION_LIMITS.NAME_MAX_LEN} characters.`);

  if (!village) errors.push('Village / location name is required.');
  if (village.length > VALIDATION_LIMITS.VILLAGE_MAX_LEN)
    errors.push(`Village name must be under ${VALIDATION_LIMITS.VILLAGE_MAX_LEN} characters.`);

  const age = Number(profile.age);
  if (!Number.isFinite(age) || age < VALIDATION_LIMITS.AGE_MIN || age > VALIDATION_LIMITS.AGE_MAX) {
    errors.push(`Age must be between ${VALIDATION_LIMITS.AGE_MIN} and ${VALIDATION_LIMITS.AGE_MAX}.`);
  }

  if (objectiveType === 'objective3' && !profile.departmentRole.trim()) {
    errors.push('Department / Role is recommended for the Employee Survey.');
  }

  return errors;
}
