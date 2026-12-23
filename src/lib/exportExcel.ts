import * as XLSX from 'xlsx';
import {
  ALL_SECTIONS,
  getScaleOption,
  OBJECTIVE_BY_ID,
  OBJECTIVES,
  SCALES,
} from '../data/questionnaires';
import type {
  ExportFormatMode,
  ObjectiveId,
  SectionDefinition,
  SurveyResponseRecord,
} from '../types/survey';

function formatAnswerValue(
  section: SectionDefinition,
  code: string | undefined,
  mode: ExportFormatMode
): string | number {
  if (!code) return '';
  if (mode === 'codes') return code;
  const opt = getScaleOption(section.scaleId, code);
  if (!opt) return code;
  if (mode === 'labels') return opt.label;
  return opt.score === null ? 'N/A' : opt.score;
}

function formatDate(d: Date | null): string {
  if (!d) return '';
  return d.toISOString().split('T')[0];
}

function buildSectionRows(
  records: SurveyResponseRecord[],
  section: SectionDefinition,
  mode: ExportFormatMode
): Array<Record<string, string | number>> {
  const obj = OBJECTIVE_BY_ID[section.objectiveId];
  return records
    .filter((r) => r.objectiveType === section.objectiveId)
    .map((r, index) => {
      const row: Record<string, string | number> = {
        'Row #': index + 1,
        'Record ID': r.id,
        'Respondent Name': r.profile.respondentName,
        'Village / Location': r.profile.villageName,
        Age: r.profile.age,
        Gender: r.profile.gender,
        Education: r.profile.education,
        Occupation: r.profile.occupation,
      };

      if (obj.hasBeforeAfterIncome) {
        row['Income Before CSR (INR)'] = r.profile.incomeBeforeCSR;
        row['Income After CSR (INR)'] = r.profile.incomeAfterCSR;
        row['Income Change (INR)'] = r.profile.incomeAfterCSR - r.profile.incomeBeforeCSR;
      } else {
        row['Annual Family Income (INR)'] = r.profile.annualIncome;
      }

      if (obj.hasEmployeeFields) {
        row['Department / Role'] = r.profile.departmentRole;
        row['Years at AEQUS'] = r.profile.yearsAtAequs;
      }

      section.questions.forEach((q) => {
        const header = `Q${q.slNo}: ${q.text}`;
        row[header] = formatAnswerValue(section, r.answers[q.id], mode);
      });

      row['Remarks / Notes'] = r.notes;
      row['Submitted Date'] = formatDate(r.createdAt);
      return row;
    });
}

function autoFitColumns(rows: Array<Record<string, string | number>>): XLSX.ColInfo[] {
  if (rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((k) => {
    let maxLen = Math.min(48, Math.max(12, k.length));
    rows.slice(0, 50).forEach((row) => {
      const val = String(row[k] ?? '');
      if (val.length > maxLen) maxLen = Math.min(48, val.length + 2);
    });
    return { wch: maxLen };
  });
}

function sheetNameForSection(sectionId: string): string {
  const map: Record<string, string> = {
    obj1_part2: 'Obj1_Socio_Economic',
    obj2_secA: 'Obj2_SecA_Env_Impacts',
    obj2_secB: 'Obj2_SecB_Governance',
    obj2_secC: 'Obj2_SecC_Needs',
    obj3_part1: 'Obj3_Part1_Awareness',
    obj3_part2: 'Obj3_Part2_Participation',
    obj3_part3: 'Obj3_Part3_Opinion',
  };
  return map[sectionId] || sectionId.slice(0, 31);
}

function buildDictionaryRows(): Array<Record<string, string | number>> {
  return ALL_SECTIONS.flatMap((sec) => {
    const obj = OBJECTIVE_BY_ID[sec.objectiveId];
    const scaleDef = SCALES[sec.scaleId]
      .map((s) => `${s.code}=${s.label}${s.score !== null ? ` (${s.score})` : ' (N/A)'}`)
      .join(' | ');
    return sec.questions.map((q) => ({
      Objective: `${obj.codeLabel} - ${obj.shortLabel}`,
      Section: sec.title,
      'Question ID': q.id,
      'PDF Sl. No.': q.slNo,
      'Statement / Question': q.text,
      'Response Scale': scaleDef,
    }));
  });
}

function buildSummaryRows(records: SurveyResponseRecord[]): Array<Record<string, string | number>> {
  const villages = new Set(records.map((r) => r.profile.villageName.trim().toLowerCase()).filter(Boolean));
  const o1Records = records.filter((r) => r.objectiveType === 'objective1');
  const o2Records = records.filter((r) => r.objectiveType === 'objective2');
  const o3Records = records.filter((r) => r.objectiveType === 'objective3');

  const avgBefore =
    o1Records.length > 0
      ? Math.round(o1Records.reduce((s, r) => s + r.profile.incomeBeforeCSR, 0) / o1Records.length)
      : 0;
  const avgAfter =
    o1Records.length > 0
      ? Math.round(o1Records.reduce((s, r) => s + r.profile.incomeAfterCSR, 0) / o1Records.length)
      : 0;

  return [
    { Metric: 'Organization', Value: 'AEQUS Limited, Belagavi' },
    { Metric: 'Survey Title', Value: 'Socio-Economic and Environmental Impact Assessment of AEQUS CSR Initiatives' },
    { Metric: 'Export Generated On', Value: new Date().toLocaleString('en-IN') },
    { Metric: 'Total Responses Included', Value: records.length },
    { Metric: 'Unique Villages / Locations', Value: villages.size },
    { Metric: 'Objective 1 Responses (Socio-Economic)', Value: o1Records.length },
    { Metric: 'Objective 2 Responses (Environmental & Governance)', Value: o2Records.length },
    { Metric: 'Objective 3 Responses (Employee Survey)', Value: o3Records.length },
    { Metric: 'Obj 1 Avg. Annual Income Before CSR (INR)', Value: avgBefore },
    { Metric: 'Obj 1 Avg. Annual Income After CSR (INR)', Value: avgAfter },
    { Metric: 'Obj 1 Avg. Income Delta (INR)', Value: avgAfter - avgBefore },
  ];
}

export function downloadFullWorkbook(
  records: SurveyResponseRecord[],
  selectedObjectives: ObjectiveId[],
  mode: ExportFormatMode,
  filePrefix = 'AEQUS_CSR_Survey'
): void {
  const wb = XLSX.utils.book_new();
  const filtered = records.filter((r) => selectedObjectives.includes(r.objectiveType));

  // Executive Summary sheet
  const summaryRows = buildSummaryRows(filtered);
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 46 }, { wch: 56 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Executive_Summary');

  // Objective & section sheets
  OBJECTIVES.filter((o) => selectedObjectives.includes(o.id)).forEach((obj) => {
    obj.sections.forEach((sec) => {
      const rows = buildSectionRows(filtered, sec, mode);
      const ws =
        rows.length > 0
          ? XLSX.utils.json_to_sheet(rows)
          : XLSX.utils.aoa_to_sheet([
              ['Row #', 'Record ID', 'Respondent Name', 'Village / Location', ...sec.questions.map((q) => `Q${q.slNo}: ${q.text}`)],
            ]);
      ws['!cols'] = autoFitColumns(rows);
      XLSX.utils.book_append_sheet(wb, ws, sheetNameForSection(sec.id));
    });
  });

  // Question dictionary sheet
  const dictRows = buildDictionaryRows();
  const wsDict = XLSX.utils.json_to_sheet(dictRows);
  wsDict['!cols'] = [{ wch: 28 }, { wch: 36 }, { wch: 12 }, { wch: 11 }, { wch: 64 }, { wch: 52 }];
  XLSX.utils.book_append_sheet(wb, wsDict, 'Question_Dictionary');

  const stamp = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `${filePrefix}_${mode}_${stamp}.xlsx`);
}

export function downloadSectionCSV(
  records: SurveyResponseRecord[],
  sectionId: string,
  mode: ExportFormatMode
): void {
  const section = ALL_SECTIONS.find((s) => s.id === sectionId);
  if (!section) return;
  const rows = buildSectionRows(records, section, mode);
  const ws =
    rows.length > 0
      ? XLSX.utils.json_to_sheet(rows)
      : XLSX.utils.aoa_to_sheet([
          ['Row #', 'Record ID', 'Respondent Name', 'Village / Location', ...section.questions.map((q) => `Q${q.slNo}: ${q.text}`)],
        ]);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().split('T')[0];
  link.href = url;
  link.download = `${sheetNameForSection(sectionId)}_${mode}_${stamp}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
