import { useState } from 'react';
import {
  ArrowDown,
  Database,
  GitFork,
  KeyRound,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DevSpaceProject } from '../types/domain';

interface ErColumnSpec {
  name: string;
  type: string;
  key?: 'PK' | 'FK' | 'UQ' | 'IDX';
}

interface ErTableSpec {
  name: string;
  roleLabel: string;
  accent: 'sky' | 'emerald' | 'indigo';
  columns: ErColumnSpec[];
}

interface ErRelationSpec {
  fromTable: string;
  toTable: string;
  cardinality: '1 : N' | 'N : 1';
  label: string;
  fkColumn: string;
}

interface ProjectErSchema {
  tables: [ErTableSpec, ErTableSpec, ErTableSpec];
  relations: [ErRelationSpec, ErRelationSpec];
}

function getDomainTableName(project: DevSpaceProject): string {
  return project.erEntities[1]?.name ?? 'records';
}

function getThirdTableName(project: DevSpaceProject): string {
  return project.erEntities[2]?.name ?? 'relations';
}

export function buildProjectErSchema(project: DevSpaceProject): ProjectErSchema {
  const mainTable = getDomainTableName(project);
  const thirdTable = getThirdTableName(project);

  const usersTable: ErTableSpec = {
    name: 'users',
    roleLabel: 'Auth & RBAC Entity',
    accent: 'sky',
    columns: [
      { name: 'id', type: 'BIGINT', key: 'PK' },
      { name: 'full_name', type: 'VARCHAR(120)' },
      { name: 'email', type: 'VARCHAR(160)', key: 'UQ' },
      { name: 'password_hash', type: 'VARCHAR(255)' },
      { name: 'role', type: 'VARCHAR(30)' },
      { name: 'created_at', type: 'TIMESTAMP' },
    ],
  };

  const mainDomainTable: ErTableSpec = {
    name: mainTable,
    roleLabel: 'Core Domain Entity',
    accent: 'emerald',
    columns: [
      { name: 'id', type: 'BIGINT', key: 'PK' },
      { name: 'reference_code', type: 'VARCHAR(40)', key: 'UQ' },
      { name: 'title', type: 'VARCHAR(160)', key: 'IDX' },
      { name: 'category', type: 'VARCHAR(80)', key: 'IDX' },
      { name: 'status_label', type: 'VARCHAR(40)' },
      { name: 'created_at', type: 'TIMESTAMP' },
    ],
  };

  switch (project.id) {
    case 'proj-1':
      return {
        tables: [
          usersTable,
          {
            ...mainDomainTable,
            columns: [
              { name: 'id', type: 'BIGINT', key: 'PK' },
              { name: 'reference_code', type: 'VARCHAR(40)', key: 'UQ' },
              { name: 'title', type: 'VARCHAR(160)', key: 'IDX' },
              { name: 'category', type: 'VARCHAR(80)', key: 'IDX' },
              { name: 'department_id', type: 'BIGINT', key: 'FK' },
              { name: 'created_by', type: 'BIGINT', key: 'FK' },
            ],
          },
          {
            name: 'departments',
            roleLabel: 'Lookup Entity',
            accent: 'indigo',
            columns: [
              { name: 'id', type: 'BIGINT', key: 'PK' },
              { name: 'code', type: 'VARCHAR(20)', key: 'UQ' },
              { name: 'name', type: 'VARCHAR(120)' },
              { name: 'created_at', type: 'TIMESTAMP' },
            ],
          },
        ],
        relations: [
          {
            fromTable: 'users',
            toTable: 'students',
            cardinality: '1 : N',
            label: 'manages / registers',
            fkColumn: 'students.created_by -> users.id',
          },
          {
            fromTable: 'departments',
            toTable: 'students',
            cardinality: '1 : N',
            label: 'groups students',
            fkColumn: 'students.department_id -> departments.id',
          },
        ],
      };

    case 'proj-2':
      return {
        tables: [
          usersTable,
          {
            ...mainDomainTable,
            columns: [
              { name: 'id', type: 'BIGINT', key: 'PK' },
              { name: 'reference_code', type: 'VARCHAR(40)', key: 'UQ' },
              { name: 'title', type: 'VARCHAR(160)', key: 'IDX' },
              { name: 'category', type: 'VARCHAR(80)', key: 'IDX' },
              { name: 'status_label', type: 'VARCHAR(40)' },
              { name: 'managed_by', type: 'BIGINT', key: 'FK' },
            ],
          },
          {
            name: 'audit_logs',
            roleLabel: 'Audit Trail Entity',
            accent: 'indigo',
            columns: [
              { name: 'id', type: 'BIGINT', key: 'PK' },
              { name: 'actor_user_id', type: 'BIGINT', key: 'FK' },
              { name: 'actor_email', type: 'VARCHAR(160)' },
              { name: 'action', type: 'VARCHAR(60)' },
              { name: 'created_at', type: 'TIMESTAMP' },
            ],
          },
        ],
        relations: [
          {
            fromTable: 'users',
            toTable: 'employees',
            cardinality: '1 : N',
            label: 'HR manages',
            fkColumn: 'employees.managed_by -> users.id',
          },
          {
            fromTable: 'users',
            toTable: 'audit_logs',
            cardinality: '1 : N',
            label: 'records mutations',
            fkColumn: 'audit_logs.actor_user_id -> users.id',
          },
        ],
      };

    case 'proj-3':
      return {
        tables: [
          usersTable,
          {
            name: 'quiz_attempts',
            roleLabel: 'Bridge / Attempt Entity',
            accent: 'indigo',
            columns: [
              { name: 'id', type: 'BIGINT', key: 'PK' },
              { name: 'user_id', type: 'BIGINT', key: 'FK' },
              { name: 'quiz_id', type: 'BIGINT', key: 'FK' },
              { name: 'score', type: 'INT' },
              { name: 'submitted_at', type: 'TIMESTAMP' },
            ],
          },
          mainDomainTable,
        ],
        relations: [
          {
            fromTable: 'users',
            toTable: 'quiz_attempts',
            cardinality: '1 : N',
            label: 'submits attempts',
            fkColumn: 'quiz_attempts.user_id -> users.id',
          },
          {
            fromTable: 'quizzes',
            toTable: 'quiz_attempts',
            cardinality: '1 : N',
            label: 'graded against',
            fkColumn: 'quiz_attempts.quiz_id -> quizzes.id',
          },
        ],
      };

    case 'proj-4':
      return {
        tables: [
          usersTable,
          {
            name: 'orders',
            roleLabel: 'Transactional Order Entity',
            accent: 'indigo',
            columns: [
              { name: 'id', type: 'BIGINT', key: 'PK' },
              { name: 'user_id', type: 'BIGINT', key: 'FK' },
              { name: 'product_id', type: 'BIGINT', key: 'FK' },
              { name: 'quantity', type: 'INT' },
              { name: 'total_amount', type: 'DECIMAL(10,2)' },
              { name: 'status', type: 'VARCHAR(30)' },
            ],
          },
          mainDomainTable,
        ],
        relations: [
          {
            fromTable: 'users',
            toTable: 'orders',
            cardinality: '1 : N',
            label: 'places orders',
            fkColumn: 'orders.user_id -> users.id',
          },
          {
            fromTable: 'products',
            toTable: 'orders',
            cardinality: '1 : N',
            label: 'ordered item',
            fkColumn: 'orders.product_id -> products.id',
          },
        ],
      };

    case 'proj-5':
      return {
        tables: [
          usersTable,
          {
            name: 'applications',
            roleLabel: 'Join Entity · UQ(job_id, user_id)',
            accent: 'indigo',
            columns: [
              { name: 'id', type: 'BIGINT', key: 'PK' },
              { name: 'user_id', type: 'BIGINT', key: 'FK' },
              { name: 'job_id', type: 'BIGINT', key: 'FK' },
              { name: 'status', type: 'VARCHAR(30)' },
              { name: 'applied_at', type: 'TIMESTAMP' },
            ],
          },
          mainDomainTable,
        ],
        relations: [
          {
            fromTable: 'users',
            toTable: 'applications',
            cardinality: '1 : N',
            label: 'candidate applies',
            fkColumn: 'applications.user_id -> users.id',
          },
          {
            fromTable: 'job_postings',
            toTable: 'applications',
            cardinality: '1 : N',
            label: 'receives applications',
            fkColumn: 'applications.job_id -> job_postings.id',
          },
        ],
      };

    case 'proj-6':
      return {
        tables: [
          usersTable,
          {
            name: 'enrollments',
            roleLabel: 'Join Entity · UQ(user_id, course_id)',
            accent: 'indigo',
            columns: [
              { name: 'id', type: 'BIGINT', key: 'PK' },
              { name: 'user_id', type: 'BIGINT', key: 'FK' },
              { name: 'course_id', type: 'BIGINT', key: 'FK' },
              { name: 'progress_pct', type: 'INT' },
              { name: 'enrolled_at', type: 'TIMESTAMP' },
            ],
          },
          mainDomainTable,
        ],
        relations: [
          {
            fromTable: 'users',
            toTable: 'enrollments',
            cardinality: '1 : N',
            label: 'enrolls in',
            fkColumn: 'enrollments.user_id -> users.id',
          },
          {
            fromTable: 'lms_courses',
            toTable: 'enrollments',
            cardinality: '1 : N',
            label: 'tracks progress',
            fkColumn: 'enrollments.course_id -> lms_courses.id',
          },
        ],
      };

    default:
      return {
        tables: [
          usersTable,
          {
            name: thirdTable,
            roleLabel: 'Scheduling Bridge Entity',
            accent: 'indigo',
            columns: [
              { name: 'id', type: 'BIGINT', key: 'PK' },
              { name: 'doctor_id', type: 'BIGINT', key: 'FK' },
              { name: 'patient_id', type: 'BIGINT', key: 'FK' },
              { name: 'slot_time', type: 'DATETIME', key: 'UQ' },
              { name: 'status', type: 'VARCHAR(30)' },
            ],
          },
          mainDomainTable,
        ],
        relations: [
          {
            fromTable: 'users',
            toTable: thirdTable,
            cardinality: '1 : N',
            label: 'doctor schedule',
            fkColumn: `${thirdTable}.doctor_id -> users.id`,
          },
          {
            fromTable: mainTable,
            toTable: thirdTable,
            cardinality: '1 : N',
            label: 'patient booking',
            fkColumn: `${thirdTable}.patient_id -> ${mainTable}.id`,
          },
        ],
      };
  }
}

const ACCENT_STYLES: Record<ErTableSpec['accent'], { border: string; headerBg: string; title: string; ring: string }> = {
  sky: {
    border: 'border-sky-300 dark:border-sky-500/45',
    headerBg: 'bg-sky-50 border-b border-sky-200 dark:bg-sky-950/40 dark:border-sky-500/30',
    title: 'text-sky-800 dark:text-sky-300',
    ring: 'ring-2 ring-sky-400/50',
  },
  emerald: {
    border: 'border-emerald-300 dark:border-emerald-500/45',
    headerBg: 'bg-emerald-50 border-b border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-500/30',
    title: 'text-emerald-800 dark:text-emerald-300',
    ring: 'ring-2 ring-emerald-400/50',
  },
  indigo: {
    border: 'border-indigo-300 dark:border-indigo-500/45',
    headerBg: 'bg-indigo-50 border-b border-indigo-200 dark:bg-indigo-950/40 dark:border-indigo-500/30',
    title: 'text-indigo-800 dark:text-indigo-300',
    ring: 'ring-2 ring-indigo-400/50',
  },
};

const KEY_STYLES: Record<NonNullable<ErColumnSpec['key']>, string> = {
  PK: 'text-amber-700 dark:text-amber-300 font-bold',
  FK: 'text-indigo-700 dark:text-indigo-300 font-bold',
  UQ: 'text-sky-700 dark:text-sky-300 font-semibold',
  IDX: 'text-emerald-700 dark:text-emerald-300 font-semibold',
};

const KEY_SVG_FILL: Record<NonNullable<ErColumnSpec['key']>, string> = {
  PK: 'fill-amber-700 dark:fill-amber-300 font-bold',
  FK: 'fill-indigo-700 dark:fill-indigo-300 font-bold',
  UQ: 'fill-sky-700 dark:fill-sky-300 font-semibold',
  IDX: 'fill-emerald-700 dark:fill-emerald-300 font-semibold',
};

function ErVisualCanvas({
  schema,
  selectedTable,
  onSelectTable,
  zoomPct,
  projectTitle,
}: {
  schema: ProjectErSchema;
  selectedTable: string;
  onSelectTable: (tableName: string) => void;
  zoomPct: number;
  projectTitle: string;
}) {
  // Generous 1080px SVG canvas so text renders large and sharp without shrinking
  const tableWidth = 286;
  const tableHeight = 290;
  const tablePositions = [18, 397, 776];
  const topY = 24;

  const findIndex = (name: string) => schema.tables.findIndex((t) => t.name === name);
  const mobileScaleText = zoomPct >= 130 ? 'text-sm' : zoomPct <= 90 ? 'text-[11px]' : 'text-xs';

  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#060A13] p-3 sm:p-4">
      {/* Mobile / Narrow Screen Responsive Vertical ER Diagram (< 768px, zero horizontal cutoff) */}
      <div className="md:hidden space-y-3">
        {schema.tables.map((tbl, idx) => {
          const style = ACCENT_STYLES[tbl.accent];
          const isSelected = selectedTable === tbl.name;
          const rel = idx < schema.relations.length ? schema.relations[idx] : null;
          return (
            <div key={tbl.name} className="space-y-2.5">
              <button
                type="button"
                onClick={() => onSelectTable(tbl.name)}
                className={`w-full text-left rounded-xl border bg-white dark:bg-[#0B101C] overflow-hidden transition-all cursor-pointer ${
                  style.border
                } ${isSelected ? style.ring : ''}`}
              >
                <div className={`px-3.5 py-2.5 ${style.headerBg}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold break-all">{tbl.name}</span>
                    <KeyRound className={`h-4 w-4 shrink-0 ${style.title}`} />
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">{tbl.roleLabel}</p>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/70 px-3.5 py-1">
                  {tbl.columns.map((col) => (
                    <div key={col.name} className={`flex items-center justify-between gap-2 py-1.5 font-mono ${mobileScaleText}`}>
                      <span className="text-slate-900 dark:text-slate-100 truncate">
                        {col.key && <span className={`mr-1.5 ${KEY_STYLES[col.key]}`}>{col.key}</span>}
                        {col.name}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 shrink-0">{col.type}</span>
                    </div>
                  ))}
                </div>
              </button>

              {rel && (
                <div className="flex items-center justify-center gap-2 rounded-lg border border-indigo-200/80 bg-indigo-50/70 dark:border-indigo-500/30 dark:bg-indigo-950/30 px-3 py-1.5 text-xs">
                  <ArrowDown className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">{rel.cardinality}</span>
                  <span className="text-slate-700 dark:text-slate-200 truncate">
                    {rel.fromTable} → {rel.toTable} ({rel.label})
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Tablet & Desktop Horizontal Crow's-Foot SVG Canvas (>= 768px) */}
      <div className="hidden md:block overflow-x-auto">
        <div
          style={
            zoomPct > 100
              ? { width: `${zoomPct}%`, minWidth: `${Math.round(zoomPct * 7.6)}px` }
              : { width: '100%' }
          }
          className="mx-auto transition-[width] duration-150"
        >
          <svg
            viewBox="0 0 1080 395"
            className="w-full h-auto select-none"
            role="img"
            aria-label={`Interactive Entity-Relationship diagram for ${projectTitle}`}
          >
            {/* Relationship Connectors with Crow's-Foot Cardinality */}
            {schema.relations.map((rel, rIdx) => {
              const fromIdx = findIndex(rel.fromTable);
              const toIdx = findIndex(rel.toTable);
              if (fromIdx < 0 || toIdx < 0) return null;

              const colorStroke =
                rIdx === 0 ? 'stroke-sky-600 dark:stroke-sky-400' : 'stroke-emerald-600 dark:stroke-emerald-400';
              const colorPill =
                rIdx === 0
                  ? 'fill-sky-50 stroke-sky-300 dark:fill-[#0A1E33] dark:stroke-sky-500/50'
                  : 'fill-emerald-50 stroke-emerald-300 dark:fill-[#07241D] dark:stroke-emerald-500/50';
              const colorText =
                rIdx === 0 ? 'fill-sky-900 dark:fill-sky-200' : 'fill-emerald-900 dark:fill-emerald-200';

              // Adjacent horizontal routing (0 <-> 1 or 1 <-> 2)
              if (Math.abs(fromIdx - toIdx) === 1) {
                const leftToRight = fromIdx < toIdx;
                const startX = leftToRight
                  ? tablePositions[fromIdx] + tableWidth
                  : tablePositions[fromIdx];
                const endX = leftToRight
                  ? tablePositions[toIdx]
                  : tablePositions[toIdx] + tableWidth;
                const lineY = topY + 145;
                const midX = (startX + endX) / 2;
                const dir = leftToRight ? 1 : -1;

                return (
                  <g key={rel.fkColumn}>
                    <line
                      x1={startX}
                      y1={lineY}
                      x2={endX}
                      y2={lineY}
                      className={colorStroke}
                      strokeWidth="2.5"
                    />
                    {/* Parent "1" bar */}
                    <line
                      x1={startX + dir * 12}
                      y1={lineY - 9}
                      x2={startX + dir * 12}
                      y2={lineY + 9}
                      className={colorStroke}
                      strokeWidth="2.5"
                    />
                    {/* Child "N" crow's foot prongs */}
                    <line
                      x1={endX - dir * 14}
                      y1={lineY}
                      x2={endX}
                      y2={lineY - 10}
                      className={colorStroke}
                      strokeWidth="2.5"
                    />
                    <line
                      x1={endX - dir * 14}
                      y1={lineY}
                      x2={endX}
                      y2={lineY + 10}
                      className={colorStroke}
                      strokeWidth="2.5"
                    />
                    {/* Cardinality & Label */}
                    <rect x={midX - 42} y={lineY - 29} width="84" height="22" rx="6" className={colorPill} strokeWidth="1.2" />
                    <text
                      x={midX}
                      y={lineY - 14}
                      textAnchor="middle"
                      className={`font-mono text-[12px] font-bold ${colorText}`}
                    >
                      {rel.cardinality}
                    </text>
                    <text
                      x={midX}
                      y={lineY + 20}
                      textAnchor="middle"
                      className="fill-slate-600 dark:fill-slate-300 font-sans text-[11px] font-medium"
                    >
                      {rel.label}
                    </text>
                  </g>
                );
              }

              // Non-adjacent routing (e.g. Table 0 -> Table 2 along the lower bus track)
              const xFrom = tablePositions[fromIdx] + tableWidth / 2;
              const xTo = tablePositions[toIdx] + tableWidth / 2;
              const bottomTableY = topY + tableHeight;
              const busY = 358;

              return (
                <g key={rel.fkColumn}>
                  <path
                    d={`M ${xFrom} ${bottomTableY} L ${xFrom} ${busY} L ${xTo} ${busY} L ${xTo} ${bottomTableY}`}
                    fill="none"
                    className={colorStroke}
                    strokeWidth="2.5"
                  />
                  {/* Parent "1" bar under fromTable */}
                  <line
                    x1={xFrom - 9}
                    y1={bottomTableY + 12}
                    x2={xFrom + 9}
                    y2={bottomTableY + 12}
                    className={colorStroke}
                    strokeWidth="2.5"
                  />
                  {/* Child "N" crow's foot prongs pointing up into toTable */}
                  <line
                    x1={xTo}
                    y1={bottomTableY + 14}
                    x2={xTo - 10}
                    y2={bottomTableY}
                    className={colorStroke}
                    strokeWidth="2.5"
                  />
                  <line
                    x1={xTo}
                    y1={bottomTableY + 14}
                    x2={xTo + 10}
                    y2={bottomTableY}
                    className={colorStroke}
                    strokeWidth="2.5"
                  />
                  <rect x={(xFrom + xTo) / 2 - 125} y={busY - 14} width="250" height="26" rx="7" className={colorPill} strokeWidth="1.2" />
                  <text
                    x={(xFrom + xTo) / 2}
                    y={busY + 4}
                    textAnchor="middle"
                    className={`font-mono text-[12px] font-bold ${colorText}`}
                  >
                    {rel.cardinality} · {rel.label}
                  </text>
                </g>
              );
            })}

            {/* Three Entity Tables Rendered Large & Crisp */}
            {schema.tables.map((tbl, idx) => {
              const x = tablePositions[idx];
              const isSelected = selectedTable === tbl.name;

              const boxClass =
                tbl.accent === 'sky'
                  ? 'stroke-sky-500 dark:stroke-sky-400'
                  : tbl.accent === 'emerald'
                    ? 'stroke-emerald-500 dark:stroke-emerald-400'
                    : 'stroke-indigo-500 dark:stroke-indigo-400';

              const headerFill =
                tbl.accent === 'sky'
                  ? 'fill-sky-50 dark:fill-[#0C2138]'
                  : tbl.accent === 'emerald'
                    ? 'fill-emerald-50 dark:fill-[#082920]'
                    : 'fill-indigo-50 dark:fill-[#15183D]';

              const titleFill =
                tbl.accent === 'sky'
                  ? 'fill-sky-800 dark:fill-sky-300'
                  : tbl.accent === 'emerald'
                    ? 'fill-emerald-800 dark:fill-emerald-300'
                    : 'fill-indigo-800 dark:fill-indigo-300';

              return (
                <g
                  key={tbl.name}
                  transform={`translate(${x}, ${topY})`}
                  onClick={() => onSelectTable(tbl.name)}
                  className="cursor-pointer"
                >
                  {/* Selection highlight halo */}
                  {isSelected && (
                    <rect
                      x="-4"
                      y="-4"
                      width={tableWidth + 8}
                      height={tableHeight + 8}
                      rx="15"
                      fill="none"
                      className={boxClass}
                      strokeWidth="2"
                      strokeOpacity="0.4"
                    />
                  )}

                  {/* Entity Box */}
                  <rect
                    width={tableWidth}
                    height={tableHeight}
                    rx="12"
                    className={`fill-white dark:fill-[#0B101C] ${boxClass}`}
                    strokeWidth={isSelected ? '2.5' : '1.75'}
                  />

                  {/* Entity Header */}
                  <path
                    d={`M 0 12 Q 0 0 12 0 L ${tableWidth - 12} 0 Q ${tableWidth} 0 ${tableWidth} 12 L ${tableWidth} 56 L 0 56 Z`}
                    className={headerFill}
                  />
                  <line x1="0" y1="56" x2={tableWidth} y2="56" className={boxClass} strokeWidth="1.2" />

                  <text x="16" y="25" className={`font-mono text-[15px] font-bold ${titleFill}`}>
                    {tbl.name}
                  </text>
                  <text x="16" y="44" className="fill-slate-600 dark:fill-slate-400 font-sans text-[11.5px]">
                    {tbl.roleLabel}
                  </text>

                  {/* Columns */}
                  {tbl.columns.map((col, cIdx) => {
                    const rowY = 82 + cIdx * 34;
                    return (
                      <g key={col.name}>
                        {cIdx > 0 && (
                          <line
                            x1="12"
                            y1={rowY - 21}
                            x2={tableWidth - 12}
                            y2={rowY - 21}
                            className="stroke-slate-200 dark:stroke-slate-800"
                            strokeWidth="1"
                          />
                        )}
                        {col.key && (
                          <text x="16" y={rowY} className={`font-mono text-[11.5px] ${KEY_SVG_FILL[col.key]}`}>
                            {col.key}
                          </text>
                        )}
                        <text
                          x={col.key ? 48 : 16}
                          y={rowY}
                          className="fill-slate-900 dark:fill-slate-100 font-mono text-[12.5px] font-medium"
                        >
                          {col.name}
                        </text>
                        <text
                          x={tableWidth - 16}
                          y={rowY}
                          textAnchor="end"
                          className="fill-slate-500 dark:fill-slate-400 font-mono text-[11.5px]"
                        >
                          {col.type}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}

export function ErDiagramView({
  project,
  compact = false,
}: {
  project: DevSpaceProject;
  compact?: boolean;
}) {
  const schema = buildProjectErSchema(project);
  const [selectedTable, setSelectedTable] = useState<string>(schema.tables[1].name);
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [fullscreenOpen, setFullscreenOpen] = useState<boolean>(false);

  const activeRelations = schema.relations.filter(
    (r) => r.fromTable === selectedTable || r.toTable === selectedTable
  );

  const renderFullscreenModal = () => {
    if (!fullscreenOpen) return null;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Fullscreen ER Diagram for ${project.title}`}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-6"
        onClick={() => setFullscreenOpen(false)}
      >
        <div
          className="w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-2xl border border-indigo-300/90 bg-white dark:border-indigo-500/40 dark:bg-[#0B101C] p-5 sm:p-7 space-y-5 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-300">
                <Database className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  Entity-Relationship Diagram · {project.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Full-resolution relational schema, foreign-key arrows, and cardinality constraints.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-[#070B14] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setZoomPct((z) => Math.max(85, z - 15))}
                  aria-label="Zoom out ER diagram"
                  className="rounded px-2 py-1 text-slate-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {zoomPct}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomPct((z) => Math.min(160, z + 15))}
                  aria-label="Zoom in ER diagram"
                  className="rounded px-2 py-1 text-slate-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomPct(100)}
                  aria-label="Reset zoom"
                  className="rounded px-2 py-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setFullscreenOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-rose-400 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-rose-400 cursor-pointer"
              >
                <X className="h-4 w-4" />
                <span>Close</span>
              </button>
            </div>
          </div>

          <ErVisualCanvas
            schema={schema}
            selectedTable={selectedTable}
            onSelectTable={setSelectedTable}
            zoomPct={zoomPct}
            projectTitle={project.title}
          />

          <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#070A12] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <GitFork className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Foreign-Key Relationships for `{selectedTable}`</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {activeRelations.map((rel) => (
                <div
                  key={rel.fkColumn}
                  className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B101C] px-3.5 py-2.5 space-y-1"
                >
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {rel.fromTable} ({rel.cardinality}) {rel.toTable} — {rel.label}
                  </div>
                  <div className="font-mono text-indigo-700 dark:text-indigo-300">{rel.fkColumn}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (compact) {
    return (
      <>
        <div className="space-y-3">
          {/* Clean Stacked Mini-Entities for Narrow Sidebar (no squashed wide SVG text) */}
          <div className="rounded-xl border border-indigo-200/80 bg-slate-50 dark:border-indigo-500/30 dark:bg-[#070A12] p-3 space-y-2">
            {schema.tables.map((tbl, idx) => {
              const style = ACCENT_STYLES[tbl.accent];
              return (
                <div key={tbl.name} className="space-y-2">
                  <div className={`rounded-lg border bg-white dark:bg-[#0B101C] px-3 py-2 ${style.border}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-mono text-xs font-bold ${style.title}`}>{tbl.name}</span>
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">{tbl.roleLabel}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-[10.5px] text-slate-700 dark:text-slate-300">
                      {tbl.columns.slice(0, 4).map((col) => (
                        <span key={col.name} className="rounded bg-slate-100 dark:bg-slate-800/80 px-1.5 py-0.5">
                          {col.key ? <strong className={KEY_STYLES[col.key]}>{col.key} </strong> : null}
                          {col.name}
                        </span>
                      ))}
                    </div>
                  </div>
                  {idx < schema.relations.length && (
                    <div className="flex items-center justify-center gap-1.5 text-[11px] font-mono text-indigo-700 dark:text-indigo-300">
                      <ArrowDown className="h-3.5 w-3.5" />
                      <span className="font-semibold">{schema.relations[idx].cardinality}</span>
                      <span className="text-slate-500 dark:text-slate-400 truncate">{schema.relations[idx].label}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setFullscreenOpen(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-950/40 dark:text-indigo-200 dark:hover:bg-indigo-950/70 transition-colors cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Open Large Fullscreen ER Diagram</span>
          </button>
        </div>
        {renderFullscreenModal()}
      </>
    );
  }

  return (
    <>
      <div className="rounded-2xl border border-indigo-200/90 bg-gradient-to-br from-slate-50 via-white to-indigo-50/45 dark:border-indigo-500/35 dark:from-[#080D18] dark:via-[#0B101D] dark:to-[#10142A] p-4 sm:p-6 space-y-5 shadow-xs dark:shadow-none">
        {/* Header + Key Legend + Zoom & Fullscreen Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-300">
              <Database className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Interactive Entity-Relationship Diagram · {project.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Click any table entity to inspect foreign-key constraints, or use Zoom / Fullscreen for a larger view.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2.5 text-xs font-mono text-slate-600 dark:text-slate-300 mr-1">
              <span className="text-amber-700 dark:text-amber-300 font-bold">PK</span>
              <span aria-hidden="true">·</span>
              <span className="text-indigo-700 dark:text-indigo-300 font-bold">FK</span>
              <span aria-hidden="true">·</span>
              <span className="text-sky-700 dark:text-sky-300 font-semibold">UQ</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 dark:text-emerald-300 font-semibold">IDX</span>
            </div>

            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#070B14] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.max(85, z - 15))}
                aria-label="Zoom out diagram"
                className="rounded px-2 py-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                {zoomPct}%
              </span>
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.min(160, z + 15))}
                aria-label="Zoom in diagram"
                className="rounded px-2 py-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setFullscreenOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Full Screen</span>
            </button>
          </div>
        </div>

        {/* Full-Width High-Resolution Crow's-Foot ER Visual Canvas */}
        <ErVisualCanvas
          schema={schema}
          selectedTable={selectedTable}
          onSelectTable={setSelectedTable}
          zoomPct={zoomPct}
          projectTitle={project.title}
        />

        {/* 3-Entity Interactive Column Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {schema.tables.map((tbl) => {
            const style = ACCENT_STYLES[tbl.accent];
            const isSelected = selectedTable === tbl.name;
            return (
              <button
                key={tbl.name}
                type="button"
                onClick={() => setSelectedTable(tbl.name)}
                className={`text-left rounded-xl border bg-white dark:bg-[#0A0F1B] overflow-hidden transition-all cursor-pointer ${
                  style.border
                } ${isSelected ? style.ring : 'hover:border-slate-400 dark:hover:border-slate-600'}`}
              >
                <div className={`px-4 py-3 ${style.headerBg}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-mono text-sm font-bold ${style.title}`}>{tbl.name}</span>
                    <KeyRound className={`h-4 w-4 ${style.title}`} />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{tbl.roleLabel}</p>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/70 px-4 py-1.5">
                  {tbl.columns.map((col) => (
                    <div key={col.name} className="flex items-center justify-between gap-2 py-2 text-xs font-mono">
                      <span className="text-slate-900 dark:text-slate-100 truncate">
                        {col.key && <span className={`mr-1.5 ${KEY_STYLES[col.key]}`}>{col.key}</span>}
                        {col.name}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 shrink-0 text-[11px]">{col.type}</span>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Table Foreign Key & Cardinality Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-[#060A13] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
            <GitFork className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>Relationships for table `{selectedTable}`</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {activeRelations.map((rel) => (
              <div
                key={rel.fkColumn}
                className="rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B101D] px-3.5 py-2.5 space-y-1"
              >
                <div className="font-semibold text-slate-900 dark:text-white">
                  {rel.fromTable} ({rel.cardinality}) {rel.toTable} — {rel.label}
                </div>
                <div className="font-mono text-indigo-700 dark:text-indigo-300">{rel.fkColumn}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {renderFullscreenModal()}
    </>
  );
}
