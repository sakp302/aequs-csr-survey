import React, { useMemo, useState } from 'react';
import {
  Database,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ALL_SECTIONS,
  OBJECTIVE_BY_ID,
  SCALES,
  SECTION_BY_ID,
} from '../data/questionnaires';
import { downloadSectionCSV } from '../lib/exportExcel';
import type {
  ObjectiveId,
  RespondentProfile,
  SurveyResponseRecord,
} from '../types/survey';

interface DataSheetViewProps {
  records: SurveyResponseRecord[];
  activeSectionId: string;
  onChangeSectionId: (sectionId: string) => void;
  onInlineUpdate: (
    record: SurveyResponseRecord,
    nextProfile: RespondentProfile,
    nextAnswers: Record<string, string>
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onEditInForm: (record: SurveyResponseRecord) => void;
  onNewSurvey: (obj: ObjectiveId) => void;
  onSeedSamples: () => Promise<void>;
  seeding: boolean;
}

const SHEET_TABS: Array<{ id: string; label: string }> = [
  { id: 'obj1_part2', label: 'Obj 1 · Socio-Economic (30)' },
  { id: 'obj2_secA', label: 'Obj 2 · Sec A Env (12)' },
  { id: 'obj2_secB', label: 'Obj 2 · Sec B Gov (13)' },
  { id: 'obj2_secC', label: 'Obj 2 · Sec C Needs (10)' },
  { id: 'obj3_part1', label: 'Obj 3 · Awareness (12)' },
  { id: 'obj3_part2', label: 'Obj 3 · Participation (5)' },
  { id: 'obj3_part3', label: 'Obj 3 · Opinion (5)' },
];

export const DataSheetView: React.FC<DataSheetViewProps> = ({
  records,
  activeSectionId,
  onChangeSectionId,
  onInlineUpdate,
  onDelete,
  onEditInForm,
  onNewSurvey,
  onSeedSamples,
  seeding,
}) => {
  const [search, setSearch] = useState('');
  const [villageFilter, setVillageFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [updatingCell, setUpdatingCell] = useState<string | null>(null);

  const section = SECTION_BY_ID[activeSectionId] || ALL_SECTIONS[0];
  const objective = OBJECTIVE_BY_ID[section.objectiveId];
  const scaleOptions = SCALES[section.scaleId];

  const sectionRecords = useMemo(
    () => records.filter((r) => r.objectiveType === section.objectiveId),
    [records, section.objectiveId]
  );

  const villages = useMemo(() => {
    const set = new Set<string>();
    sectionRecords.forEach((r) => {
      if (r.profile.villageName.trim()) set.add(r.profile.villageName.trim());
    });
    return Array.from(set).sort();
  }, [sectionRecords]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sectionRecords.filter((r) => {
      if (villageFilter !== 'all' && r.profile.villageName.trim() !== villageFilter) return false;
      if (!q) return true;
      return (
        r.profile.respondentName.toLowerCase().includes(q) ||
        r.profile.villageName.toLowerCase().includes(q) ||
        r.profile.occupation.toLowerCase().includes(q) ||
        r.profile.departmentRole.toLowerCase().includes(q)
      );
    });
  }, [sectionRecords, search, villageFilter]);

  const handleCellAnswerChange = async (
    record: SurveyResponseRecord,
    questionId: string,
    newCode: string
  ) => {
    const cellKey = `${record.id}_${questionId}`;
    setUpdatingCell(cellKey);
    try {
      const nextAnswers = { ...record.answers };
      if (newCode === '') {
        delete nextAnswers[questionId];
      } else {
        nextAnswers[questionId] = newCode;
      }
      await onInlineUpdate(record, record.profile, nextAnswers);
    } finally {
      setUpdatingCell(null);
    }
  };

  const getColumnSummary = (questionId: string): string => {
    const counts: Record<string, number> = {};
    let total = 0;
    filteredRecords.forEach((r) => {
      const val = r.answers[questionId];
      if (val) {
        counts[val] = (counts[val] || 0) + 1;
        total += 1;
      }
    });
    if (total === 0) return '—';
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    const pct = Math.round((top[1] / total) * 100);
    return `${top[0]} (${pct}%)`;
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search respondent, village, role..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-teal-600"
            />
          </div>

          <select
            value={villageFilter}
            onChange={(e) => setVillageFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
          >
            <option value="all">All Villages ({villages.length})</option>
            {villages.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <span className="text-xs text-slate-500 whitespace-nowrap font-mono tabular-nums">
            {filteredRecords.length} row{filteredRecords.length === 1 ? '' : 's'} · {section.questions.length} Qs
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadSectionCSV(filteredRecords, section.id, 'codes')}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Sheet CSV
          </button>

          <button
            type="button"
            onClick={() => onNewSurvey(section.objectiveId)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add {objective.codeLabel} Row
          </button>
        </div>
      </div>

      {/* Spreadsheet Container */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Top contextual sheet header */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-slate-700">
            <span className="font-semibold">{objective.codeLabel}:</span> {section.title}
          </div>
          <div className="text-slate-500">
            Click any scale cell to edit inline · Changes save automatically to database
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="p-12 text-center">
            <h3 className="text-base font-semibold text-slate-900">
              No responses recorded in {objective.codeLabel} yet
            </h3>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
              Start entering interviews in the Survey Form tab, or load 6 realistic Belagavi sample records across all 3 objectives to explore the spreadsheet, reports, and Excel export.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNewSurvey(section.objectiveId)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Fill First Survey
              </button>
              {records.length === 0 && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={onSeedSamples}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5 text-teal-700" />
                  {seeding ? 'Loading Sample Data...' : 'Load Sample Data (6 Rows)'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto sheet-scroll max-h-[580px]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-20 bg-slate-100 text-slate-700">
                <tr className="border-b border-slate-300">
                  <th className="sticky left-0 z-30 bg-slate-100 py-2.5 px-2.5 border-r border-slate-200 w-10 text-center font-mono">
                    #
                  </th>
                  <th className="sticky left-10 z-30 bg-slate-100 py-2.5 px-3 border-r border-slate-200 min-w-[160px] font-semibold">
                    Respondent Name
                  </th>
                  <th className="py-2.5 px-3 border-r border-slate-200 min-w-[120px] font-semibold">
                    Village
                  </th>
                  <th className="py-2.5 px-2.5 border-r border-slate-200 text-center font-semibold whitespace-nowrap">
                    Age/Gen
                  </th>
                  <th className="py-2.5 px-3 border-r border-slate-200 min-w-[115px] font-semibold">
                    Occupation
                  </th>
                  {objective.hasBeforeAfterIncome ? (
                    <>
                      <th className="py-2.5 px-2.5 border-r border-slate-200 text-right font-semibold whitespace-nowrap">
                        Before (₹)
                      </th>
                      <th className="py-2.5 px-2.5 border-r border-slate-200 text-right font-semibold whitespace-nowrap">
                        After (₹)
                      </th>
                    </>
                  ) : (
                    <th className="py-2.5 px-2.5 border-r border-slate-200 text-right font-semibold whitespace-nowrap">
                      Income (₹)
                    </th>
                  )}
                  {objective.hasEmployeeFields && (
                    <>
                      <th className="py-2.5 px-3 border-r border-slate-200 min-w-[150px] font-semibold">
                        Dept / Role
                      </th>
                      <th className="py-2.5 px-2 border-r border-slate-200 text-right font-semibold whitespace-nowrap">
                        Yrs
                      </th>
                    </>
                  )}
                  {section.questions.map((q) => (
                    <th
                      key={q.id}
                      title={q.text}
                      className="py-2.5 px-2 border-r border-slate-200 min-w-[82px] text-center font-mono font-semibold whitespace-nowrap cursor-help"
                    >
                      Q{q.slNo}
                    </th>
                  ))}
                  <th className="py-2.5 px-3 text-center font-semibold whitespace-nowrap min-w-[100px]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRecords.map((r, rowIdx) => (
                  <tr
                    key={r.id}
                    className="h-10 bg-white hover:bg-teal-50/30 transition-colors"
                  >
                    <td className="sticky left-0 z-10 bg-slate-50 py-1.5 px-2 border-r border-slate-200 text-center font-mono text-slate-400 tabular-nums">
                      {rowIdx + 1}
                    </td>
                    <td className="sticky left-10 z-10 bg-white py-1.5 px-3 border-r border-slate-200 font-medium text-slate-900 whitespace-nowrap">
                      {r.profile.respondentName}
                    </td>
                    <td className="py-1.5 px-3 border-r border-slate-200 text-slate-700 whitespace-nowrap">
                      {r.profile.villageName}
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-200 text-center font-mono text-slate-600 whitespace-nowrap tabular-nums">
                      {r.profile.age}/{r.profile.gender[0]}
                    </td>
                    <td className="py-1.5 px-3 border-r border-slate-200 text-slate-600 whitespace-nowrap">
                      {r.profile.occupation}
                    </td>
                    {objective.hasBeforeAfterIncome ? (
                      <>
                        <td className="py-1.5 px-2.5 border-r border-slate-200 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          {r.profile.incomeBeforeCSR.toLocaleString('en-IN')}
                        </td>
                        <td className="py-1.5 px-2.5 border-r border-slate-200 text-right font-mono font-medium text-teal-800 tabular-nums whitespace-nowrap">
                          {r.profile.incomeAfterCSR.toLocaleString('en-IN')}
                        </td>
                      </>
                    ) : (
                      <td className="py-1.5 px-2.5 border-r border-slate-200 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {r.profile.annualIncome.toLocaleString('en-IN')}
                      </td>
                    )}
                    {objective.hasEmployeeFields && (
                      <>
                        <td className="py-1.5 px-3 border-r border-slate-200 text-slate-600 whitespace-nowrap max-w-[180px] truncate">
                          {r.profile.departmentRole || '—'}
                        </td>
                        <td className="py-1.5 px-2 border-r border-slate-200 text-right font-mono text-slate-600 tabular-nums">
                          {r.profile.yearsAtAequs}
                        </td>
                      </>
                    )}
                    {section.questions.map((q) => {
                      const val = r.answers[q.id] || '';
                      const isBusy = updatingCell === `${r.id}_${q.id}`;
                      return (
                        <td key={q.id} className="p-0 border-r border-slate-200 text-center">
                          <select
                            aria-label={`${r.profile.respondentName} Q${q.slNo}`}
                            value={val}
                            disabled={isBusy}
                            onChange={(e) => handleCellAnswerChange(r, q.id, e.target.value)}
                            className={`w-full h-10 px-1.5 text-center font-mono text-[11px] bg-transparent focus:outline-none focus:bg-teal-50 focus:ring-1 focus:ring-inset focus:ring-teal-600 cursor-pointer ${
                              val ? 'text-slate-900 font-medium' : 'text-slate-300'
                            } ${isBusy ? 'opacity-50' : ''}`}
                          >
                            <option value="">—</option>
                            {scaleOptions.map((opt) => (
                              <option key={opt.code} value={opt.code}>
                                {opt.code}
                              </option>
                            ))}
                          </select>
                        </td>
                      );
                    })}
                    <td className="py-1 px-2 text-center whitespace-nowrap">
                      {confirmDeleteId === r.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDelete(r.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 text-[11px] font-medium text-white bg-red-600 rounded hover:bg-red-700 cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-1.5 py-1 text-[11px] text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="Open in Form"
                            onClick={() => onEditInForm(r)}
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Delete Row"
                            onClick={() => setConfirmDeleteId(r.id)}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              {/* Live Summary Footer Row */}
              <tfoot className="bg-slate-50 border-t-2 border-slate-300 text-[11px] font-mono">
                <tr>
                  <td
                    colSpan={
                      5 +
                      (objective.hasBeforeAfterIncome ? 2 : 1) +
                      (objective.hasEmployeeFields ? 2 : 0)
                    }
                    className="py-2.5 px-3 font-sans font-semibold text-slate-700 border-r border-slate-200"
                  >
                    Mode / Top Response Summary
                  </td>
                  {section.questions.map((q) => (
                    <td
                      key={q.id}
                      className="py-2 px-1 text-center text-slate-600 border-r border-slate-200 whitespace-nowrap tabular-nums"
                    >
                      {getColumnSummary(q.id)}
                    </td>
                  ))}
                  <td className="py-2 px-2 text-center text-slate-400">—</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* Google Sheets-style Bottom Sheet Tab Bar */}
        <div className="bg-slate-100 border-t border-slate-200 px-2 pt-1.5 flex items-center gap-1 overflow-x-auto">
          {SHEET_TABS.map((tab) => {
            const isActive = tab.id === section.id;
            const tabObj = SECTION_BY_ID[tab.id].objectiveId;
            const count = records.filter((r) => r.objectiveType === tabObj).length;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onChangeSectionId(tab.id);
                  setVillageFilter('all');
                  setConfirmDeleteId(null);
                }}
                className={`px-3.5 py-2 text-xs font-medium rounded-t-md border-t border-x transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                  isActive
                    ? 'bg-white border-slate-300 text-teal-800 border-b-white -mb-px'
                    : 'bg-slate-200/70 border-transparent text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[10px] text-slate-400 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
