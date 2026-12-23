import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SurveyFormView } from './components/SurveyFormView';
import { DataSheetView } from './components/DataSheetView';
import { ReportsView } from './components/ReportsView';
import { ExportExcelView } from './components/ExportExcelView';
import { OBJECTIVE_BY_ID, OBJECTIVES } from './data/questionnaires';
import { auth, googleProvider } from './lib/firebase';
import {
  checkIsAdmin,
  createSurveyResponse,
  deleteSurveyResponse,
  listSurveyResponses,
  seedSampleResponses,
  updateSurveyResponse,
} from './lib/surveyService';
import type {
  AppTab,
  ObjectiveId,
  RespondentProfile,
  SurveyResponseRecord,
} from './types/survey';

const NAV_TABS: Array<{ id: AppTab; label: string }> = [
  { id: 'survey', label: 'Survey Form' },
  { id: 'sheet', label: 'Data Sheet' },
  { id: 'reports', label: 'Reports' },
  { id: 'export', label: 'Download Excel' },
];

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('survey');
  const [activeObjective, setActiveObjective] = useState<ObjectiveId>('objective1');
  const [activeSheetSectionId, setActiveSheetSectionId] = useState<string>('obj1_part2');
  const [editingRecord, setEditingRecord] = useState<SurveyResponseRecord | null>(null);

  const [records, setRecords] = useState<SurveyResponseRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        const adminFlag = await checkIsAdmin(
          nextUser.uid,
          nextUser.email,
          nextUser.emailVerified
        );
        setIsAdmin(adminFlag);
      } else {
        setIsAdmin(false);
        setRecords([]);
      }
    });
    return unsub;
  }, []);

  const refreshRecords = useCallback(async (uid: string, adminFlag: boolean) => {
    setLoadingRecords(true);
    setDataError(null);
    try {
      const list = await listSurveyResponses(uid, adminFlag);
      setRecords(list);
    } catch (err) {
      let msg = 'Could not load survey records.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          msg = parsed.error || err.message;
        } catch {
          msg = err.message;
        }
      }
      setDataError(msg);
    } finally {
      setLoadingRecords(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    void refreshRecords(user.uid, isAdmin);
  }, [authReady, user, isAdmin, refreshRecords]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setEditingRecord(null);
  };

  const handleSurveySubmit = async (
    objectiveType: ObjectiveId,
    profile: RespondentProfile,
    answers: Record<string, string>,
    notes: string,
    editingId?: string
  ) => {
    if (!user) return;
    if (editingId) {
      await updateSurveyResponse(editingId, profile, answers, notes);
    } else {
      await createSurveyResponse(user.uid, objectiveType, profile, answers, notes);
    }
    await refreshRecords(user.uid, isAdmin);
  };

  const handleInlineUpdate = async (
    record: SurveyResponseRecord,
    nextProfile: RespondentProfile,
    nextAnswers: Record<string, string>
  ) => {
    if (!user) return;
    await updateSurveyResponse(record.id, nextProfile, nextAnswers, record.notes);
    setRecords((prev) =>
      prev.map((r) =>
        r.id === record.id
          ? { ...r, profile: nextProfile, answers: nextAnswers, updatedAt: new Date() }
          : r
      )
    );
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    await deleteSurveyResponse(id);
    setRecords((prev) => prev.filter((r) => r.id !== id));
    if (editingRecord?.id === id) setEditingRecord(null);
  };

  const handleSeedSamples = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedSampleResponses(user.uid);
      await refreshRecords(user.uid, isAdmin);
    } finally {
      setSeeding(false);
    }
  };

  const handleEditInForm = (record: SurveyResponseRecord) => {
    setEditingRecord(record);
    setActiveObjective(record.objectiveType);
    setActiveTab('survey');
  };

  const handleNavigateToSheet = (objId: ObjectiveId) => {
    setActiveSheetSectionId(OBJECTIVE_BY_ID[objId].sections[0].id);
    setActiveTab('sheet');
  };

  const handleNewSurvey = (objId: ObjectiveId) => {
    setEditingRecord(null);
    setActiveObjective(objId);
    setActiveTab('survey');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-40 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('survey')}
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          AEQUS CSR Survey
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  isActive
                    ? 'text-teal-800 border-teal-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {!authReady ? (
            <span className="text-xs text-slate-400 whitespace-nowrap">Loading...</span>
          ) : user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              className="px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Mobile Navigation Strip */}
      <nav className="no-print md:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-1 overflow-x-auto">
        {NAV_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
        {!authReady ? (
          <div className="py-24 text-center text-sm text-slate-500">Initializing workspace...</div>
        ) : !user ? (
          <div className="max-w-3xl mx-auto py-12">
            <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
              <p className="text-xs font-medium text-teal-700 tracking-wide">
                AEQUS Limited · Belagavi SEZ
              </p>
              <h1 className="mt-2 text-2xl sm:text-3xl font-semibold text-slate-900 leading-tight">
                Socio-Economic and Environmental CSR Impact Assessment
              </h1>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-2xl">
                A unified digital questionnaire, live spreadsheet workbench, statistical report generator, and Excel workbook exporter covering all three survey schedules.
              </p>

              <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-slate-100">
                {OBJECTIVES.map((obj) => {
                  const totalQ = obj.sections.reduce((s, sec) => s + sec.questions.length, 0);
                  return (
                    <div key={obj.id} className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                      <div className="text-xs font-mono text-teal-700 font-semibold">
                        {obj.codeLabel}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900">
                        {obj.shortLabel}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {obj.sections.length} section{obj.sections.length === 1 ? '' : 's'} · {totalQ} items
                      </div>
                    </div>
                  );
                })}
              </div>

              {authError && (
                <div className="mt-5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
                  {authError}
                </div>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors cursor-pointer"
                >
                  Sign In with Google to Continue
                </button>
                <span className="text-xs text-slate-500">
                  Responses are stored securely in Firestore and exportable to Excel (.xlsx).
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {dataError && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-800 flex items-center justify-between gap-4">
                <span>{dataError}</span>
                <button
                  type="button"
                  onClick={() => void refreshRecords(user.uid, isAdmin)}
                  className="text-xs font-medium underline whitespace-nowrap cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            {loadingRecords && records.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                Loading survey records...
              </div>
            ) : (
              <>
                {activeTab === 'survey' && (
                  <SurveyFormView
                    key={editingRecord ? editingRecord.id : `new_${activeObjective}`}
                    activeObjective={activeObjective}
                    onChangeObjective={setActiveObjective}
                    editingRecord={editingRecord}
                    onCancelEdit={() => setEditingRecord(null)}
                    onSubmit={handleSurveySubmit}
                    onNavigateToSheet={handleNavigateToSheet}
                  />
                )}

                {activeTab === 'sheet' && (
                  <DataSheetView
                    records={records}
                    activeSectionId={activeSheetSectionId}
                    onChangeSectionId={setActiveSheetSectionId}
                    onInlineUpdate={handleInlineUpdate}
                    onDelete={handleDelete}
                    onEditInForm={handleEditInForm}
                    onNewSurvey={handleNewSurvey}
                    onSeedSamples={handleSeedSamples}
                    seeding={seeding}
                  />
                )}

                {activeTab === 'reports' && (
                  <ReportsView
                    records={records}
                    onSeedSamples={handleSeedSamples}
                    seeding={seeding}
                  />
                )}

                {activeTab === 'export' && (
                  <ExportExcelView
                    records={records}
                    onSeedSamples={handleSeedSamples}
                    seeding={seeding}
                  />
                )}
              </>
            )}
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="no-print border-t border-slate-200 bg-white px-6 py-4 mt-8">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>AEQUS Limited, Belagavi · CSR Impact Assessment Portal</span>
          <span>
            {user
              ? `${records.length} stored response${records.length === 1 ? '' : 's'} · Signed in as ${user.email || 'User'}`
              : 'Objectives 1, 2 & 3 · 87 Total Survey Statements'}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
