import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Database, Printer } from 'lucide-react';
import {
  OBJECTIVE_BY_ID,
  OBJECTIVES,
  SCALES,
  SECTION_BY_ID,
} from '../data/questionnaires';
import type { ObjectiveId, SurveyResponseRecord } from '../types/survey';

interface ReportsViewProps {
  records: SurveyResponseRecord[];
  onSeedSamples: () => Promise<void>;
  seeding: boolean;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  records,
  onSeedSamples,
  seeding,
}) => {
  const [selectedObjective, setSelectedObjective] = useState<ObjectiveId>('objective1');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('obj1_part2');
  const [villageFilter, setVillageFilter] = useState<string>('all');

  const objective = OBJECTIVE_BY_ID[selectedObjective];
  const section = SECTION_BY_ID[selectedSectionId] || objective.sections[0];
  const scaleOptions = SCALES[section.scaleId];

  const handleSelectObjective = (objId: ObjectiveId) => {
    setSelectedObjective(objId);
    setSelectedSectionId(OBJECTIVE_BY_ID[objId].sections[0].id);
    setVillageFilter('all');
  };

  const villages = useMemo(() => {
    const s = new Set<string>();
    records
      .filter((r) => r.objectiveType === selectedObjective)
      .forEach((r) => {
        if (r.profile.villageName.trim()) s.add(r.profile.villageName.trim());
      });
    return Array.from(s).sort();
  }, [records, selectedObjective]);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (r.objectiveType !== selectedObjective) return false;
      if (villageFilter !== 'all' && r.profile.villageName.trim() !== villageFilter) return false;
      return true;
    });
  }, [records, selectedObjective, villageFilter]);

  const questionStats = useMemo(() => {
    return section.questions.map((q) => {
      const counts: Record<string, number> = {};
      scaleOptions.forEach((o) => {
        counts[o.code] = 0;
      });
      let answered = 0;
      let scoreSum = 0;
      let scoreCount = 0;
      let positiveCount = 0;

      filtered.forEach((r) => {
        const code = r.answers[q.id];
        if (!code) return;
        const opt = scaleOptions.find((o) => o.code === code);
        if (!opt) return;
        counts[code] = (counts[code] || 0) + 1;
        answered += 1;
        if (opt.score !== null) {
          scoreSum += opt.score;
          scoreCount += 1;
        }
        if (opt.positive) positiveCount += 1;
      });

      const mean = scoreCount > 0 ? scoreSum / scoreCount : 0;
      const positivePct = answered > 0 ? Math.round((positiveCount / answered) * 100) : 0;

      const chartRow: Record<string, string | number> = {
        label: `Q${q.slNo}`,
        fullText: q.text,
      };
      scaleOptions.forEach((o) => {
        chartRow[o.code] = answered > 0 ? Math.round(((counts[o.code] || 0) / answered) * 100) : 0;
      });

      return {
        q,
        counts,
        answered,
        mean,
        positivePct,
        chartRow,
      };
    });
  }, [section, scaleOptions, filtered]);

  const avgPositivePct = useMemo(() => {
    const valid = questionStats.filter((qs) => qs.answered > 0);
    if (valid.length === 0) return 0;
    return Math.round(valid.reduce((sum, qs) => sum + qs.positivePct, 0) / valid.length);
  }, [questionStats]);

  const avgMean = useMemo(() => {
    const valid = questionStats.filter((qs) => qs.mean > 0);
    if (valid.length === 0) return 0;
    return valid.reduce((sum, qs) => sum + qs.mean, 0) / valid.length;
  }, [questionStats]);

  const maxPossibleScore = Math.max(...scaleOptions.map((s) => s.score ?? 0), 1);

  const incomeStats = useMemo(() => {
    if (!objective.hasBeforeAfterIncome || filtered.length === 0) return null;
    const totalBefore = filtered.reduce((s, r) => s + r.profile.incomeBeforeCSR, 0);
    const totalAfter = filtered.reduce((s, r) => s + r.profile.incomeAfterCSR, 0);
    const avgBefore = Math.round(totalBefore / filtered.length);
    const avgAfter = Math.round(totalAfter / filtered.length);
    const pctChange = avgBefore > 0 ? Math.round(((avgAfter - avgBefore) / avgBefore) * 100) : 0;
    return {
      avgBefore,
      avgAfter,
      pctChange,
      chart: filtered.slice(0, 12).map((r) => ({
        name: r.profile.respondentName.split(' ')[0] || 'Resp',
        Before: r.profile.incomeBeforeCSR,
        After: r.profile.incomeAfterCSR,
      })),
    };
  }, [objective, filtered]);

  const demographics = useMemo(() => {
    const buildCount = (fn: (r: SurveyResponseRecord) => string) => {
      const map: Record<string, number> = {};
      filtered.forEach((r) => {
        const key = fn(r) || 'Unspecified';
        map[key] = (map[key] || 0) + 1;
      });
      return Object.entries(map)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);
    };
    return {
      villages: buildCount((r) => r.profile.villageName.trim()),
      gender: buildCount((r) => r.profile.gender),
      education: buildCount((r) => r.profile.education),
      occupation: buildCount((r) => r.profile.occupation),
    };
  }, [filtered]);

  const topItems = useMemo(
    () =>
      [...questionStats]
        .filter((s) => s.answered > 0)
        .sort((a, b) => b.mean - a.mean || b.positivePct - a.positivePct)
        .slice(0, 3),
    [questionStats]
  );

  const lowestItems = useMemo(
    () =>
      [...questionStats]
        .filter((s) => s.answered > 0)
        .sort((a, b) => a.mean - b.mean || a.positivePct - b.positivePct)
        .slice(0, 3),
    [questionStats]
  );

  const chartHeight = Math.max(280, section.questions.length * 32);

  return (
    <div className="space-y-6">
      {/* Print-only Corporate Letterhead */}
      <div className="hidden print-only border-b-2 border-slate-900 pb-4 mb-6">
        <h1 className="text-2xl font-bold text-slate-900">
          AEQUS Limited, Belagavi — CSR Impact Assessment Report
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {objective.codeLabel}: {objective.title} · {section.title}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Generated on {new Date().toLocaleString('en-IN')} · Village Scope:{' '}
          {villageFilter === 'all' ? 'All Covered Villages' : villageFilter} · N = {filtered.length}
        </p>
      </div>

      {/* Controls Bar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">CSR Impact Report Generator</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Objective-wise and section-wise statistical summaries calculated live from saved survey records.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {OBJECTIVES.map((obj) => (
              <button
                key={obj.id}
                type="button"
                onClick={() => handleSelectObjective(obj.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  obj.id === selectedObjective
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {obj.codeLabel} · {obj.shortLabel}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {objective.sections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedSectionId(sec.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  sec.id === section.id
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {sec.shortTitle}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            No responses available for {objective.codeLabel} report
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
            Submit responses in the Survey Form tab or load the 6 Belagavi sample records to generate live charts and frequency tables.
          </p>
          {records.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedSamples}
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              {seeding ? 'Loading Sample Data...' : 'Load Sample Data (6 Rows)'}
            </button>
          )}
        </div>
      ) : (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print-break-inside-avoid">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Respondents (N)</div>
              <div className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
                {filtered.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {objective.codeLabel} · {villages.length} location{villages.length === 1 ? '' : 's'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Positive / High Share</div>
              <div className="mt-1.5 text-2xl font-semibold text-teal-700 font-mono tabular-nums">
                {avgPositivePct}%
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Across {section.questions.length} statements
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Section Mean Score</div>
              <div className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
                {avgMean.toFixed(2)}{' '}
                <span className="text-sm font-normal text-slate-400">/ {maxPossibleScore}</span>
              </div>
              <div className="mt-1 text-xs text-slate-500">Weighted scale average</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              {incomeStats ? (
                <>
                  <div className="text-xs font-medium text-slate-500">Avg. Income Change</div>
                  <div className="mt-1.5 text-2xl font-semibold text-teal-700 font-mono tabular-nums">
                    {incomeStats.pctChange >= 0 ? '+' : ''}
                    {incomeStats.pctChange}%
                  </div>
                  <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                    ₹{incomeStats.avgBefore.toLocaleString('en-IN')} → ₹
                    {incomeStats.avgAfter.toLocaleString('en-IN')}
                  </div>
                </>
              ) : (
                <>
                  <div className="text-xs font-medium text-slate-500">Villages Covered</div>
                  <div className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
                    {demographics.villages.length}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 truncate">
                    {demographics.villages.map((v) => v.name).join(', ')}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Automated Key Findings */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print-break-inside-avoid">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900">
                Top Rated / Highest Priority Indicators
              </h3>
              <ul className="mt-3 space-y-2.5">
                {topItems.map((item) => (
                  <li key={item.q.id} className="flex items-start justify-between gap-3 text-sm">
                    <span className="text-slate-700 leading-snug">
                      <span className="font-mono text-xs text-slate-400 mr-1.5">Q{item.q.slNo}.</span>
                      {item.q.text}
                    </span>
                    <span className="font-mono text-xs font-semibold text-teal-700 whitespace-nowrap tabular-nums">
                      {item.mean.toFixed(2)} ({item.positivePct}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900">
                Indicators Requiring Attention / Lowest Mean
              </h3>
              <ul className="mt-3 space-y-2.5">
                {lowestItems.map((item) => (
                  <li key={item.q.id} className="flex items-start justify-between gap-3 text-sm">
                    <span className="text-slate-700 leading-snug">
                      <span className="font-mono text-xs text-slate-400 mr-1.5">Q{item.q.slNo}.</span>
                      {item.q.text}
                    </span>
                    <span className="font-mono text-xs font-semibold text-amber-700 whitespace-nowrap tabular-nums">
                      {item.mean.toFixed(2)} ({item.positivePct}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Main Stacked Distribution Bar Chart */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 print-break-inside-avoid">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-slate-900">
                Response Distribution (%) — {section.title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Percentage share of respondents selecting each scale option per statement (hover bars for statement text).
              </p>
            </div>
            <div style={{ width: '100%', height: chartHeight }}>
              <ResponsiveContainer>
                <BarChart
                  data={questionStats.map((qs) => qs.chartRow)}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} fontSize={11} />
                  <YAxis type="category" dataKey="label" width={42} fontSize={11} />
                  <Tooltip
                    formatter={(val, name) => [`${val}%`, String(name)]}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullText
                        ? `${payload[0].payload.label}: ${payload[0].payload.fullText}`
                        : ''
                    }
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      maxWidth: '340px',
                      whiteSpace: 'normal',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  {scaleOptions.map((opt) => (
                    <Bar
                      key={opt.code}
                      dataKey={opt.code}
                      name={`${opt.code} (${opt.label})`}
                      stackId="a"
                      fill={opt.color}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Before vs After CSR Income Chart (Obj 1 only) */}
          {incomeStats && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 print-break-inside-avoid">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Annual Family Income Comparison — Before vs. After CSR (₹)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Showing up to 12 respondents in the active filter.
                </p>
              </div>
              <div className="w-full h-[280px]">
                <ResponsiveContainer>
                  <BarChart data={incomeStats.chart} margin={{ top: 8, right: 16, left: 16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis
                      fontSize={11}
                      tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, '']}
                      contentStyle={{ fontSize: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="Before" name="Before CSR" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="After" name="After CSR" fill="#0f766e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Demographic Profile Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 print-break-inside-avoid">
            {[
              { title: 'Villages / Locations', rows: demographics.villages },
              { title: 'Gender Profile', rows: demographics.gender },
              { title: 'Education Level', rows: demographics.education },
              { title: 'Primary Occupation', rows: demographics.occupation },
            ].map((block) => (
              <div key={block.title} className="bg-white border border-slate-200 rounded-xl p-4">
                <h3 className="text-xs font-semibold text-slate-900 mb-3">{block.title}</h3>
                <ul className="space-y-2 text-xs">
                  {block.rows.map((row) => {
                    const pct = filtered.length > 0 ? Math.round((row.count / filtered.length) * 100) : 0;
                    return (
                      <li key={row.name}>
                        <div className="flex items-center justify-between text-slate-700 mb-1">
                          <span className="truncate pr-2">{row.name}</span>
                          <span className="font-mono tabular-nums text-slate-500">
                            {row.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-teal-700" style={{ width: `${pct}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          {/* Complete Question-wise Frequency Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden print-break-inside-avoid">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Question-Wise Frequency & Mean Table
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Counts, weighted mean score, and positive/high response percentage per statement.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-3 text-center w-14">Sl.</th>
                    <th className="py-2.5 px-3 min-w-[260px]">Statement</th>
                    {scaleOptions.map((opt) => (
                      <th key={opt.code} className="py-2.5 px-2.5 text-center font-mono whitespace-nowrap">
                        {opt.code}
                      </th>
                    ))}
                    <th className="py-2.5 px-2.5 text-right whitespace-nowrap">N</th>
                    <th className="py-2.5 px-2.5 text-right whitespace-nowrap">Mean</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Pos. %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {questionStats.map((qs) => (
                    <tr key={qs.q.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 text-center font-mono text-slate-500 tabular-nums">
                        {qs.q.slNo}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800">{qs.q.text}</td>
                      {scaleOptions.map((opt) => (
                        <td
                          key={opt.code}
                          className="py-2.5 px-2.5 text-center font-mono text-slate-700 tabular-nums"
                        >
                          {qs.counts[opt.code] || 0}
                        </td>
                      ))}
                      <td className="py-2.5 px-2.5 text-right font-mono text-slate-600 tabular-nums">
                        {qs.answered}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {qs.answered > 0 ? qs.mean.toFixed(2) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-teal-700 tabular-nums">
                        {qs.answered > 0 ? `${qs.positivePct}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
