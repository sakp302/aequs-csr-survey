import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { buildSampleResponses } from '../data/questionnaires';
import type { ObjectiveId, RespondentProfile, SurveyResponseRecord } from '../types/survey';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  sanitizeAnswers,
  sanitizeProfile,
  sanitizeString,
  VALIDATION_LIMITS,
} from './validation';

const COLLECTION_NAME = 'surveyResponses';

function generateSafeId(): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `resp_${Date.now()}_${random}`;
}

function toDateOrNull(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

function mapDocToRecord(id: string, data: Record<string, unknown>): SurveyResponseRecord {
  const profileRaw = (data.profile || {}) as Partial<RespondentProfile>;
  return {
    id,
    ownerId: String(data.ownerId || ''),
    objectiveType: (data.objectiveType as ObjectiveId) || 'objective1',
    profile: {
      respondentName: String(profileRaw.respondentName || ''),
      villageName: String(profileRaw.villageName || ''),
      age: Number(profileRaw.age ?? 35),
      gender: (profileRaw.gender as RespondentProfile['gender']) || 'Male',
      education: (profileRaw.education as RespondentProfile['education']) || 'High School',
      occupation: (profileRaw.occupation as RespondentProfile['occupation']) || 'Agriculture',
      annualIncome: Number(profileRaw.annualIncome ?? 0),
      incomeBeforeCSR: Number(profileRaw.incomeBeforeCSR ?? 0),
      incomeAfterCSR: Number(profileRaw.incomeAfterCSR ?? 0),
      departmentRole: String(profileRaw.departmentRole || ''),
      yearsAtAequs: Number(profileRaw.yearsAtAequs ?? 0),
    },
    answers: (data.answers as Record<string, string>) || {},
    notes: String(data.notes || ''),
    createdAt: toDateOrNull(data.createdAt),
    updatedAt: toDateOrNull(data.updatedAt),
  };
}

export async function checkIsAdmin(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    // Non-admins get permission-denied if reading someone else's doc; safe fallback for own UID check
    console.warn('Admin status check returned non-admin:', path, error);
    return false;
  }
}

export async function listSurveyResponses(
  uid: string,
  isAdmin: boolean
): Promise<SurveyResponseRecord[]> {
  try {
    const q = isAdmin
      ? query(collection(db, COLLECTION_NAME), limit(500))
      : query(collection(db, COLLECTION_NAME), where('ownerId', '==', uid), limit(500));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapDocToRecord(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}

export async function createSurveyResponse(
  ownerId: string,
  objectiveType: ObjectiveId,
  profile: RespondentProfile,
  answers: Record<string, string>,
  notes: string
): Promise<string> {
  const newId = generateSafeId();
  const path = `${COLLECTION_NAME}/${newId}`;
  try {
    await setDoc(doc(db, COLLECTION_NAME, newId), {
      ownerId,
      objectiveType,
      profile: sanitizeProfile(profile),
      answers: sanitizeAnswers(answers),
      notes: sanitizeString(notes, VALIDATION_LIMITS.NOTES_MAX_LEN),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSurveyResponse(
  id: string,
  profile: RespondentProfile,
  answers: Record<string, string>,
  notes: string
): Promise<void> {
  const path = `${COLLECTION_NAME}/${id}`;
  try {
    await updateDoc(doc(db, COLLECTION_NAME, id), {
      profile: sanitizeProfile(profile),
      answers: sanitizeAnswers(answers),
      notes: sanitizeString(notes, VALIDATION_LIMITS.NOTES_MAX_LEN),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSurveyResponse(id: string): Promise<void> {
  const path = `${COLLECTION_NAME}/${id}`;
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleResponses(ownerId: string): Promise<number> {
  const samples = buildSampleResponses();
  try {
    const batch = writeBatch(db);
    samples.forEach((sample, idx) => {
      const id = `sample_${Date.now()}_${idx + 1}`;
      batch.set(doc(db, COLLECTION_NAME, id), {
        ownerId,
        objectiveType: sample.objectiveType,
        profile: sanitizeProfile(sample.profile),
        answers: sanitizeAnswers(sample.answers),
        notes: sanitizeString(sample.notes, VALIDATION_LIMITS.NOTES_MAX_LEN),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return samples.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTION_NAME);
  }
}
