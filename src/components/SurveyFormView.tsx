import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Save,
  AlertCircle,
} from 'lucide-react';
import {
  createEmptyProfile,
  EDUCATION_OPTIONS,
  GENDER_OPTIONS,
  OBJECTIVE_BY_ID,
  OBJECTIVES,
  OCCUPATION_OPTIONS,
  SCALES,
} from '../data/questionnaires';
import type {
  ObjectiveId,
  RespondentProfile,
  SurveyResponseRecord,
} from '../types/survey';
import { VALIDATION_LIMITS, validateProfileForSubmit } from '../lib/validation';

interface SurveyFormViewProps {
  activeObjective: ObjectiveId;
  onChangeObjective: (obj: ObjectiveId) => void;
  editingRecord: SurveyResponseRecord | null;
  onCancelEdit: () => void;
  onSubmit: (
    objectiveType: ObjectiveId,
    profile: RespondentProfile,
    answers: Record<string, string>,
    notes: string,
    editingId?: string
  ) => Promise<void>;
  onNavigateToSheet: (obj: ObjectiveId) => void;
}

export const SurveyFormView: React.FC<SurveyFormViewProps> = ({
  activeObjective,
  onChangeObjective,
  editingRecord,
  onCancelEdit,
  onSubmit,
  onNavigateToSheet,
}) => {
  const [profile, setProfile] = useState<RespondentProfile>(() =>
    editingRecord ? { ...editingRecord.profile } : createEmptyProfile()
  );
  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    editingRecord ? { ...editingRecord.answers } : {}
  );
  const [notes, setNotes] = useState<string>(() => (editingRecord ? editingRecord.notes : ''));
  const [activeSectionIdx, setActiveSectionIdx] = useState<number>(0); // 0 = Part I Profile, 1..N = Sections
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const objective = OBJECTIVE_BY_ID[activeObjective];
  const totalSteps = 1 + objective.sections.length;

  const allObjectiveQuestions = useMemo(
    () => objective.sections.flatMap((s) => s.questions),
    [objective]
  );

  const totalAnswered = useMemo(
    () => allObjectiveQuestions.filter((q) => Boolean(answers[q.id])).length,
    [allObjectiveQuestions, answers]
  );

  const completionPct =
    allObjectiveQuestions.length > 0
      ? Math.round((totalAnswered / allObjectiveQuestions.length) * 100)
      : 0;

  const handleObjectiveSwitch = (nextObj: ObjectiveId) => {
    if (nextObj === activeObjective) return;
    if (editingRecord) onCancelEdit();
    onChangeObjective(nextObj);
    setActiveSectionIdx(0);
    setErrors([]);
    setSuccessMsg(null);
  };

  const handleProfileField = <K extends keyof RespondentProfile>(
    key: K,
    value: RespondentProfile[K]
  ) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
    if (errors.length > 0) setErrors([]);
  };

  const handleAnswer = (questionId: string, code: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: code }));
    if (successMsg) setSuccessMsg(null);
  };

  const handleReset = () => {
    if (editingRecord) onCancelEdit();
    setProfile(createEmptyProfile());
    setAnswers({});
    setNotes('');
    setActiveSectionIdx(0);
    setErrors([]);
    setSuccessMsg(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateProfileForSubmit(profile, activeObjective);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setActiveSectionIdx(0);
      return;
    }

    setErrors([]);
    setSaving(true);
    setSuccessMsg(null);
    try {
      await onSubmit(activeObjective, profile, answers, notes, editingRecord?.id);
      setSuccessMsg(
        editingRecord
          ? `Updated response for ${profile.respondentName.trim()}.`
          : `Saved response for ${profile.respondentName.trim()} under ${objective.codeLabel}.`
      );
      if (!editingRecord) {
        setProfile(createEmptyProfile());
        setAnswers({});
        setNotes('');
        setActiveSectionIdx(0);
      } else {
        onCancelEdit();
      }
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Unable to save response.']);
    } finally {
      setSaving(false);
    }
  };

  const currentSection = activeSectionIdx > 0 ? objective.sections[activeSectionIdx - 1] : null;
  const currentScale = currentSection ? SCALES[currentSection.scaleId] : [];
  const incomeDelta = profile.incomeAfterCSR - profile.incomeBeforeCSR;

  return (
    <div className="space-y-6">
      {/* Objective Switcher Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-teal-700 tracking-wide">
              AEQUS Limited, Belagavi · CSR Impact Assessment Schedule
            </p>
            <h1 className="mt-1 text-xl font-semibold text-slate-900">
              {objective.codeLabel}: {objective.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{objective.subtitle}</p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right">
              <div className="text-xs text-slate-500">Questions Answered</div>
              <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {totalAnswered} / {allObjectiveQuestions.length} ({completionPct}%)
              </div>
            </div>
            <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-700 transition-all duration-200"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Objective tabs */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {OBJECTIVES.map((obj) => {
              const isActive = obj.id === activeObjective;
              return (
                <button
                  key={obj.id}
                  type="button"
                  onClick={() => handleObjectiveSwitch(obj.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {obj.codeLabel} · {obj.shortLabel}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onNavigateToSheet(activeObjective)}
            className="text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View in Data Sheet
          </button>
        </div>
      </div>

      {/* Edit Mode Notice */}
      {editingRecord && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex items-center justify-between gap-4">
          <div className="text-sm text-amber-900">
            Editing existing record for{' '}
            <span className="font-semibold">{editingRecord.profile.respondentName}</span>{' '}
            <span className="text-amber-700">({editingRecord.profile.villageName})</span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-amber-900 underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cancel Edit
          </button>
        </div>
      )}

      {/* Feedback Banners */}
      {successMsg && (
        <div className="bg-teal-50 border border-teal-200 rounded-lg px-4 py-3 flex items-center gap-2.5 text-sm text-teal-900">
          <Check className="w-4 h-4 text-teal-700 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 space-y-1 text-sm text-red-800">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Please check the following fields:</span>
          </div>
          <ul className="list-disc list-inside pl-5 text-xs space-y-0.5">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Section Stepper */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveSectionIdx(0)}
          className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeSectionIdx === 0
              ? 'bg-teal-700 border-teal-700 text-white'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Part I · Respondent Profile
        </button>
        {objective.sections.map((sec, idx) => {
          const stepIndex = idx + 1;
          const secAnswered = sec.questions.filter((q) => Boolean(answers[q.id])).length;
          const isActive = activeSectionIdx === stepIndex;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSectionIdx(stepIndex)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2 ${
                isActive
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>{sec.shortTitle}</span>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isActive ? 'text-teal-100' : 'text-slate-400'
                }`}
              >
                {secAnswered}/{sec.questions.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Form Card */}
      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {activeSectionIdx === 0 ? (
          <div className="p-6 md:p-8 space-y-6">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-900">
                Part I: General & Socio-Economic Profile of Respondent
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter demographic details matching the interview schedule before scoring statements.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Name of the Respondent *
                </label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.NAME_MAX_LEN}
                  value={profile.respondentName}
                  onChange={(e) => handleProfileField('respondentName', e.target.value)}
                  placeholder="Enter full name"
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Village Name / Location *
                </label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.VILLAGE_MAX_LEN}
                  value={profile.villageName}
                  onChange={(e) => handleProfileField('villageName', e.target.value)}
                  placeholder="e.g., Hattargi, Kakati, Yamakanmardi"
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Age (Years) *
                </label>
                <input
                  type="number"
                  required
                  min={VALIDATION_LIMITS.AGE_MIN}
                  max={VALIDATION_LIMITS.AGE_MAX}
                  value={profile.age}
                  onChange={(e) => handleProfileField('age', Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Gender</label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg h-10">
                  {GENDER_OPTIONS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => handleProfileField('gender', g)}
                      className={`text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        profile.gender === g
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Education</label>
                <select
                  value={profile.education}
                  onChange={(e) =>
                    handleProfileField('education', e.target.value as RespondentProfile['education'])
                  }
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                >
                  {EDUCATION_OPTIONS.map((ed) => (
                    <option key={ed} value={ed}>
                      {ed}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Primary Occupation
                </label>
                <select
                  value={profile.occupation}
                  onChange={(e) =>
                    handleProfileField('occupation', e.target.value as RespondentProfile['occupation'])
                  }
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                >
                  {OCCUPATION_OPTIONS.map((occ) => (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Income Section */}
            {objective.hasBeforeAfterIncome ? (
              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Annual Family Income — Before CSR (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={VALIDATION_LIMITS.INCOME_MAX}
                    value={profile.incomeBeforeCSR}
                    onChange={(e) => handleProfileField('incomeBeforeCSR', Number(e.target.value))}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Annual Family Income — After CSR (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={VALIDATION_LIMITS.INCOME_MAX}
                    value={profile.incomeAfterCSR}
                    onChange={(e) => handleProfileField('incomeAfterCSR', Number(e.target.value))}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  />
                </div>
                <div className="flex flex-col justify-end">
                  <div className="h-10 px-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-sm">
                    <span className="text-xs text-slate-500">Observed Change</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        incomeDelta > 0
                          ? 'text-teal-700'
                          : incomeDelta < 0
                            ? 'text-red-600'
                            : 'text-slate-600'
                      }`}
                    >
                      {incomeDelta >= 0 ? '+' : ''}₹{incomeDelta.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Annual Family Income (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={VALIDATION_LIMITS.INCOME_MAX}
                    value={profile.annualIncome}
                    onChange={(e) => handleProfileField('annualIncome', Number(e.target.value))}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  />
                </div>

                {objective.hasEmployeeFields && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Department / Role (AEQUS Employee) *
                      </label>
                      <input
                        type="text"
                        maxLength={VALIDATION_LIMITS.DEPT_MAX_LEN}
                        value={profile.departmentRole}
                        onChange={(e) => handleProfileField('departmentRole', e.target.value)}
                        placeholder="e.g., Production / Quality / HR"
                        className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Years at AEQUS
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={VALIDATION_LIMITS.YEARS_MAX}
                        step="0.5"
                        value={profile.yearsAtAequs}
                        onChange={(e) => handleProfileField('yearsAtAequs', Number(e.target.value))}
                        className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Notes */}
            <div className="pt-4 border-t border-slate-100">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Field Surveyor Remarks / Notes (optional)
              </label>
              <textarea
                rows={2}
                maxLength={VALIDATION_LIMITS.NOTES_MAX_LEN}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any contextual observations from the household or employee interview..."
                className="w-full p-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
              />
            </div>
          </div>
        ) : (
          currentSection && (
            <div>
              <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/70">
                <h2 className="text-base md:text-lg font-semibold text-slate-900">
                  {currentSection.title}
                </h2>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                  {currentSection.instructions}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  {currentScale.map((opt) => (
                    <span key={opt.code} className="inline-flex items-center gap-1.5">
                      <span className="font-mono font-semibold text-slate-800">{opt.code}</span>
                      <span>= {opt.label}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4 w-16 text-center">Sl.</th>
                      <th className="py-3 px-4 min-w-[280px]">Statement / Question</th>
                      {currentScale.map((opt) => (
                        <th key={opt.code} className="py-3 px-2.5 text-center w-24 whitespace-nowrap">
                          <span className="font-mono">{opt.code}</span>
                          <div className="text-[10px] font-normal text-slate-400 hidden sm:block">
                            {opt.label.split(' ')[0]}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentSection.questions.map((q, idx) => {
                      const selected = answers[q.id];
                      return (
                        <tr
                          key={q.id}
                          className={`transition-colors ${
                            idx % 2 === 1 ? 'bg-slate-50/40' : 'bg-white'
                          } hover:bg-teal-50/30`}
                        >
                          <td className="py-3 px-4 text-center font-mono text-xs text-slate-500 tabular-nums">
                            {q.slNo}
                          </td>
                          <td className="py-3 px-4 text-sm text-slate-800 leading-snug">
                            {q.text}
                          </td>
                          {currentScale.map((opt) => {
                            const isChecked = selected === opt.code;
                            return (
                              <td key={opt.code} className="py-2 px-2 text-center">
                                <button
                                  type="button"
                                  aria-label={`Q${q.slNo} ${opt.label}`}
                                  onClick={() => handleAnswer(q.id, opt.code)}
                                  className={`w-full min-h-[38px] px-2 rounded-md border text-xs font-mono font-medium transition-colors cursor-pointer ${
                                    isChecked
                                      ? 'bg-teal-700 border-teal-700 text-white'
                                      : 'bg-white border-slate-200 text-slate-500 hover:border-teal-500 hover:text-teal-700'
                                  }`}
                                >
                                  {isChecked ? opt.code : '—'}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}

        {/* Sticky-feeling Bottom Action Bar */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={activeSectionIdx === 0}
              onClick={() => setActiveSectionIdx((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear Form
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {activeSectionIdx < totalSteps - 1 && (
              <button
                type="button"
                onClick={() => setActiveSectionIdx((s) => Math.min(totalSteps - 1, s + 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors cursor-pointer"
              >
                Next Section
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : editingRecord ? 'Update Response' : 'Submit Response'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
