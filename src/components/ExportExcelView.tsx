import React, { useMemo, useState } from 'react';
import { Check, Database, Download, FileSpreadsheet } from 'lucide-react';
import { OBJECTIVE_BY_ID, OBJECTIVES } from '../data/questionnaires';
import { downloadFullWorkbook, downloadSectionCSV } from '../lib/exportExcel';
import type {
  ExportFormatMode,
  ObjectiveId,
  SurveyResponseRecord,
} from '../types/survey';

interface ExportExcelViewProps {
  records: SurveyResponseRecord[];
  onSeedSamples: () => Promise<void>;
  seeding: boolean;
}

export const ExportExcelView: React.FC<ExportExcelViewProps> = ({
  records,
  onSeedSamples,
  seeding,
}) => {
  const [selectedObjectives, setSelectedObjectives] = useState<ObjectiveId[]>([
    'objective1',
    'objective2',
    'objective3',
  ]);
  const [formatMode, setFormatMode] = useState<ExportFormatMode>('codes');
  const [villageFilter, setVillageFilter] = useState<string>('all');
  const [lastExportNote, setLastExportNote] = useState<string | null>(null);

  const allVillages = useMemo(() => {
    const s = new Set<string>();
    records.forEach((r) => {
      if (r.profile.villageName.trim()) s.add(r.profile.villageName.trim());
    });
    return Array.from(s).sort();
  }, [records]);

  const filteredRecords = useMemo(() => {
    if (villageFilter === 'all') return records;
    return records.filter((r) => r.profile.villageName.trim() === villageFilter);
  }, [records, villageFilter]);

  const toggleObjective = (objId: ObjectiveId) => {
    setSelectedObjectives((prev) =>
      prev.includes(objId) ? prev.filter((id) => id !== objId) : [...prev, objId]
    );
  };

  const handleDownloadWorkbook = () => {
    if (selectedObjectives.length === 0) return;
    downloadFullWorkbook(filteredRecords, selectedObjectives, formatMode);
    setLastExportNote(
      `Downloaded multi-sheet Excel workbook (.xlsx) with ${selectedObjectives.length} objective(s) formatted as ${formatMode}.`
    );
  };

  const handleSingleObjectiveDownload = (objId: ObjectiveId) => {
    const obj = OBJECTIVE_BY_ID[objId];
    downloadFullWorkbook(
      filteredRecords,
      [objId],
      formatMode,
      `AEQUS_CSR_${obj.codeLabel.replace(/\s+/g, '_')}`
    );
    setLastExportNote(`Downloaded ${obj.codeLabel} Excel workbook (.xlsx).`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Main Export Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Download Survey Data in Excel</h1>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Generate a structured multi-sheet Excel workbook (.xlsx) containing an Executive Summary, separate objective and section tabs, and a complete Question Dictionary for SPSS or Excel analysis.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {records.length === 0 && (
              <button
                type="button"
                disabled={seeding}
                onClick={onSeedSamples}
                className="inline-flex items-center gap-1.5 h-10 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                <Database className="w-4 h-4 text-teal-700" />
                {seeding ? 'Loading...' : 'Load Sample Data (6)'}
              </button>
            )}
            <button
              type="button"
              disabled={selectedObjectives.length === 0}
              onClick={handleDownloadWorkbook}
              className="inline-flex items-center gap-2 h-10 px-5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Download Complete Excel (.xlsx)
            </button>
          </div>
        </div>

        {lastExportNote && (
          <div className="mt-4 bg-teal-50 border border-teal-200 rounded-lg px-4 py-2.5 flex items-center gap-2 text-xs text-teal-900">
            <Check className="w-4 h-4 text-teal-700 shrink-0" />
            <span>{lastExportNote}</span>
          </div>
        )}

        {/* Export Configuration Options */}
        <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="text-xs font-semibold text-slate-700 mb-2">1. Include Objectives</div>
            <div className="space-y-2">
              {OBJECTIVES.map((obj) => {
                const checked = selectedObjectives.includes(obj.id);
                const count = filteredRecords.filter((r) => r.objectiveType === obj.id).length;
                return (
                  <label
                    key={obj.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleObjective(obj.id)}
                        className="accent-teal-700 w-4 h-4"
                      />
                      <span className="text-xs font-medium text-slate-800 truncate">
                        {obj.codeLabel} · {obj.shortLabel}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                      {count} rows
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-700 mb-2">2. Cell Value Format</div>
            <div className="space-y-2">
              {[
                {
                  id: 'codes' as ExportFormatMode,
                  title: 'Scale Codes (Default)',
                  desc: 'Exports GI, MI, NI, NA, SA, A, D, SD, HE, HN, Yes/No',
                },
                {
                  id: 'labels' as ExportFormatMode,
                  title: 'Full Text Labels',
                  desc: 'Exports Greatly Improved, Strongly Agree, High Need, etc.',
                },
                {
                  id: 'scores' as ExportFormatMode,
                  title: 'Numeric Scores (Statistical)',
                  desc: 'Exports 4 / 3 / 2 / 1 weights for SPSS, R, or Excel averages',
                },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-start gap-2.5 px-3 py-2 rounded-lg border cursor-pointer ${
                    formatMode === opt.id
                      ? 'border-teal-600 bg-teal-50/40'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="exportMode"
                    checked={formatMode === opt.id}
                    onChange={() => setFormatMode(opt.id)}
                    className="mt-0.5 accent-teal-700"
                  />
                  <div>
                    <div className="text-xs font-medium text-slate-900">{opt.title}</div>
                    <div className="text-[11px] text-slate-500">{opt.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-700 mb-2">3. Village Filter</div>
            <select
              value={villageFilter}
              onChange={(e) => setVillageFilter(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600"
            >
              <option value="all">All Covered Villages ({records.length} total rows)</option>
              {allVillages.map((v) => {
                const cnt = records.filter((r) => r.profile.villageName.trim() === v).length;
                return (
                  <option key={v} value={v}>
                    {v} ({cnt} rows)
                  </option>
                );
              })}
            </select>
            <p className="mt-2.5 text-xs text-slate-500 leading-relaxed">
              Every downloaded workbook also includes an <span className="font-mono text-slate-700">Executive_Summary</span> tab and a <span className="font-mono text-slate-700">Question_Dictionary</span> tab mapping all 87 survey statements.
            </p>
          </div>
        </div>
      </div>

      {/* Included Worksheets Preview Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Workbook Sheets Preview</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Download individual sections as CSV or individual objective workbooks (.xlsx).
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-4">Objective</th>
                <th className="py-3 px-4">Section / Worksheet</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Questions</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Matching Rows</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Direct Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {OBJECTIVES.map((obj) =>
                obj.sections.map((sec, idx) => {
                  const rowCount = filteredRecords.filter(
                    (r) => r.objectiveType === obj.id
                  ).length;
                  const isIncluded = selectedObjectives.includes(obj.id);
                  return (
                    <tr
                      key={sec.id}
                      className={`hover:bg-slate-50/70 ${!isIncluded ? 'opacity-50' : ''}`}
                    >
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {idx === 0 ? `${obj.codeLabel} · ${obj.shortLabel}` : ''}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{sec.title}</td>
                      <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                        {sec.questions.length}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {rowCount}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => downloadSectionCSV(filteredRecords, sec.id, formatMode)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            CSV
                          </button>
                          {idx === 0 && (
                            <button
                              type="button"
                              onClick={() => handleSingleObjectiveDownload(obj.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded hover:bg-teal-100 cursor-pointer"
                            >
                              <FileSpreadsheet className="w-3 h-3" />
                              {obj.codeLabel} .xlsx
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
