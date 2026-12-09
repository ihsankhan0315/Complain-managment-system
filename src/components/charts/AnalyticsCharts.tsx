import React, { useState } from 'react';
import { Complaint, ComplaintStatus } from '../../types/models';

interface TrendPoint {
  month: string;
  submitted: number;
  resolved: number;
}

export const ComplaintLineChart: React.FC<{ data: TrendPoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 560;
  const height = 220;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(
    10,
    ...data.flatMap((d) => [d.submitted, d.resolved])
  );
  const yCeiling = Math.ceil(maxVal / 10) * 10;

  const getX = (idx: number) =>
    data.length <= 1 ? padL + plotW / 2 : padL + (idx / (data.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - (val / yCeiling) * plotH;

  const submittedPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(d.submitted)}`)
    .join(' ');
  const resolvedPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(d.resolved)}`)
    .join(' ');

  const areaPath =
    data.length > 0
      ? `${submittedPath} L ${getX(data.length - 1)} ${padT + plotH} L ${getX(0)} ${
          padT + plotH
        } Z`
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yCeiling * t));

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-4 mb-3">
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#2563EB]" />
            <span>Submitted</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
            <span>Resolved</span>
          </span>
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200">
            {data[hoveredIdx].month}: {data[hoveredIdx].submitted} submitted /{' '}
            {data[hoveredIdx].resolved} resolved
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-56 overflow-visible"
        role="img"
        aria-label="Complaints over time chart"
      >
        <defs>
          <linearGradient id="civicBlueArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[11px] font-mono"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#civicBlueArea)" />}

        <path
          d={submittedPath}
          fill="none"
          stroke="#2563EB"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          d={resolvedPath}
          fill="none"
          stroke="#16A34A"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {data.map((d, idx) => {
          const cx = getX(idx);
          const cySub = getY(d.submitted);
          const cyRes = getY(d.resolved);
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={d.month}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {isHovered && (
                <line
                  x1={cx}
                  y1={padT}
                  x2={cx}
                  y2={padT + plotH}
                  className="stroke-slate-300 dark:stroke-slate-700"
                  strokeWidth="1"
                />
              )}
              <circle
                cx={cx}
                cy={cySub}
                r={isHovered ? 5 : 3.5}
                className="fill-[#2563EB] stroke-white dark:stroke-[#111C31]"
                strokeWidth="2"
              />
              <circle
                cx={cx}
                cy={cyRes}
                r={isHovered ? 5 : 3.5}
                className="fill-emerald-600 stroke-white dark:stroke-[#111C31]"
                strokeWidth="2"
              />
              <text
                x={cx}
                y={height - 6}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[11px]"
              >
                {d.month}
              </text>
              <rect
                x={cx - 22}
                y={padT}
                width={44}
                height={plotH + 20}
                fill="transparent"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const CATEGORY_COLORS: Record<string, string> = {
  'Road Maintenance': '#142B4A',
  'Water Supply': '#2563EB',
  Electricity: '#D97706',
  Sanitation: '#0D9488',
  Streetlights: '#6366F1',
  'Waste Management': '#16A34A',
  'Public Infrastructure': '#475569',
  Other: '#94A3B8',
};

export const CategoryDoughnutChart: React.FC<{ complaints: Complaint[] }> = ({ complaints }) => {
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);

  const countsMap = complaints.reduce<Record<string, number>>((acc, c) => {
    const key = c.category === 'Public Infrastructure' ? 'Other' : c.category;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const categories = [
    'Road Maintenance',
    'Water Supply',
    'Electricity',
    'Sanitation',
    'Streetlights',
    'Waste Management',
    'Other',
  ];

  const entries = categories
    .map((cat) => ({
      name: cat,
      count: countsMap[cat] || 0,
      color: CATEGORY_COLORS[cat] || '#64748B',
    }))
    .filter((e) => e.count > 0);

  const total = complaints.length || 1;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const slices = entries.map((entry) => {
    const fraction = entry.count / total;
    const dash = fraction * circumference;
    const offset = cumulativeOffset;
    cumulativeOffset += dash;
    return { ...entry, dash, offset, pct: Math.round(fraction * 100) };
  });

  const activeSlice = slices.find((s) => s.name === hoveredCat);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            strokeWidth="22"
            className="stroke-slate-100 dark:stroke-slate-800"
          />
          {slices.map((s) => (
            <circle
              key={s.name}
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth={hoveredCat === s.name ? 25 : 22}
              strokeDasharray={`${s.dash} ${circumference - s.dash}`}
              strokeDashoffset={-s.offset}
              onMouseEnter={() => setHoveredCat(s.name)}
              onMouseLeave={() => setHoveredCat(null)}
              className="transition-all duration-150 cursor-pointer"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
          <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
            {activeSlice ? activeSlice.count : complaints.length}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
            {activeSlice ? `${activeSlice.name}` : 'Total Cases'}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {slices.map((s) => (
          <div
            key={s.name}
            onMouseEnter={() => setHoveredCat(s.name)}
            onMouseLeave={() => setHoveredCat(null)}
            className={`flex items-center justify-between gap-2 px-2 py-1 rounded-md text-xs transition-colors cursor-default ${
              hoveredCat === s.name ? 'bg-slate-100 dark:bg-slate-800' : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span className="text-slate-700 dark:text-slate-200 truncate">{s.name}</span>
            </div>
            <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white shrink-0">
              {s.count} ({s.pct}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const StatusDistributionBars: React.FC<{ complaints: Complaint[] }> = ({ complaints }) => {
  const statuses: { status: ComplaintStatus; color: string }[] = [
    { status: 'Pending', color: 'bg-amber-500' },
    { status: 'Assigned', color: 'bg-[#2563EB]' },
    { status: 'In Progress', color: 'bg-indigo-600' },
    { status: 'Resolved', color: 'bg-emerald-600' },
    { status: 'Rejected', color: 'bg-rose-600' },
  ];

  const total = complaints.length || 1;

  return (
    <div className="space-y-3.5">
      {statuses.map(({ status, color }) => {
        const count = complaints.filter((c) => c.status === status).length;
        const pct = Math.round((count / total) * 100);
        return (
          <div key={status}>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-700 dark:text-slate-200">{status}</span>
              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {count} cases · {pct}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full ${color} transition-all duration-300`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
