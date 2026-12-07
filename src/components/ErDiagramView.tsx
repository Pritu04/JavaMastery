import { useState } from 'react';
import { Database, GitFork, KeyRound } from 'lucide-react';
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

export function ErDiagramView({
  project,
  compact = false,
}: {
  project: DevSpaceProject;
  compact?: boolean;
}) {
  const schema = buildProjectErSchema(project);
  const [selectedTable, setSelectedTable] = useState<string>(schema.tables[1].name);

  if (compact) {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-3">
          <svg
            viewBox="0 0 600 175"
            className="w-full h-auto"
            role="img"
            aria-label={`Entity-Relationship diagram for ${project.title}`}
          >
            {/* Connectors */}
            <line x1="175" y1="82" x2="215" y2="82" stroke="currentColor" className="text-sky-500 dark:text-sky-400" strokeWidth="2" />
            <line x1="385" y1="82" x2="425" y2="82" stroke="currentColor" className="text-emerald-500 dark:text-emerald-400" strokeWidth="2" />
            {/* Crow's foot indicators */}
            <text x="186" y="72" className="fill-slate-600 dark:fill-slate-300 text-[10px] font-mono font-bold">1</text>
            <text x="200" y="72" className="fill-indigo-600 dark:fill-indigo-300 text-[10px] font-mono font-bold">N</text>
            <text x="394" y="72" className="fill-indigo-600 dark:fill-indigo-300 text-[10px] font-mono font-bold">N</text>
            <text x="412" y="72" className="fill-slate-600 dark:fill-slate-300 text-[10px] font-mono font-bold">1</text>

            {schema.tables.map((tbl, i) => {
              const x = i === 0 ? 10 : i === 1 ? 215 : 425;
              const strokeCls =
                tbl.accent === 'sky'
                  ? 'stroke-sky-500/70'
                  : tbl.accent === 'emerald'
                    ? 'stroke-emerald-500/70'
                    : 'stroke-indigo-500/70';
              const textCls =
                tbl.accent === 'sky'
                  ? 'fill-sky-700 dark:fill-sky-300'
                  : tbl.accent === 'emerald'
                    ? 'fill-emerald-700 dark:fill-emerald-300'
                    : 'fill-indigo-700 dark:fill-indigo-300';
              return (
                <g key={tbl.name} transform={`translate(${x}, 18)`}>
                  <rect
                    width="165"
                    height="136"
                    rx="10"
                    className={`fill-white dark:fill-[#0D111A] ${strokeCls}`}
                    strokeWidth="1.5"
                  />
                  <text x="10" y="22" className={`font-mono text-[11px] font-bold ${textCls}`}>
                    {tbl.name}
                  </text>
                  <line x1="0" y1="30" x2="165" y2="30" className={strokeCls} strokeWidth="1" />
                  {tbl.columns.slice(0, 5).map((col, ci) => (
                    <text
                      key={col.name}
                      x="10"
                      y={48 + ci * 17}
                      className="fill-slate-700 dark:fill-slate-300 font-mono text-[9.5px]"
                    >
                      {col.key ? `[${col.key}] ` : ''}
                      {col.name}
                    </text>
                  ))}
                </g>
              );
            })}
          </svg>
        </div>
        <div className="space-y-1.5 text-[11px]">
          {schema.relations.map((rel) => (
            <div key={rel.fkColumn} className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300 font-mono">
              <span>{rel.fromTable} ({rel.cardinality}) {rel.toTable}</span>
              <span className="text-indigo-700 dark:text-indigo-300 truncate">{rel.fkColumn}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const activeRelations = schema.relations.filter(
    (r) => r.fromTable === selectedTable || r.toTable === selectedTable
  );

  return (
    <div className="rounded-2xl border border-indigo-200/90 bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 dark:border-indigo-500/35 dark:from-[#080D18] dark:via-[#0B101D] dark:to-[#10142A] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300">
            <Database className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Interactive Entity-Relationship Diagram · {project.title}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Click any table entity to inspect foreign-key constraints and cardinality.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-mono text-slate-600 dark:text-slate-300">
          <span className="text-amber-700 dark:text-amber-300 font-bold">PK Primary</span>
          <span aria-hidden="true">·</span>
          <span className="text-indigo-700 dark:text-indigo-300 font-bold">FK Foreign</span>
          <span aria-hidden="true">·</span>
          <span className="text-sky-700 dark:text-sky-300 font-semibold">UQ Unique</span>
        </div>
      </div>

      {/* SVG Crow's-Foot Relationship Header */}
      <div className="hidden sm:block rounded-xl border border-slate-200/80 bg-white/80 dark:border-slate-800 dark:bg-[#060A13]/80 px-3 py-2">
        <svg
          viewBox="0 0 820 56"
          className="w-full h-12"
          role="img"
          aria-label={`Entity relationship connectors for ${project.title}`}
        >
          {/* Left node -> Middle node */}
          <circle cx="95" cy="28" r="5" className="fill-sky-600 dark:fill-sky-400" />
          <line x1="100" y1="28" x2="365" y2="28" stroke="currentColor" className="text-sky-500 dark:text-sky-400" strokeWidth="2" strokeDasharray="4 3" />
          {/* Crow's foot on target or middle */}
          <line x1="355" y1="28" x2="368" y2="20" stroke="currentColor" className="text-indigo-600 dark:text-indigo-400" strokeWidth="2" />
          <line x1="355" y1="28" x2="368" y2="36" stroke="currentColor" className="text-indigo-600 dark:text-indigo-400" strokeWidth="2" />
          <rect x="165" y="13" width="136" height="22" rx="6" className="fill-sky-50 stroke-sky-300 dark:fill-[#0A1E33] dark:stroke-sky-500/40" strokeWidth="1" />
          <text x="233" y="28" textAnchor="middle" className="fill-sky-800 dark:fill-sky-200 font-mono text-[10.5px] font-semibold">
            {schema.relations[0].cardinality} · {schema.relations[0].label}
          </text>

          {/* Middle node -> Right node */}
          <circle cx="410" cy="28" r="5" className="fill-indigo-600 dark:fill-indigo-400" />
          <line x1="415" y1="28" x2="718" y2="28" stroke="currentColor" className="text-emerald-500 dark:text-emerald-400" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="722" cy="28" r="5" className="fill-emerald-600 dark:fill-emerald-400" />
          <rect x="498" y="13" width="146" height="22" rx="6" className="fill-emerald-50 stroke-emerald-300 dark:fill-[#07241D] dark:stroke-emerald-500/40" strokeWidth="1" />
          <text x="571" y="28" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-200 font-mono text-[10.5px] font-semibold">
            {schema.relations[1].cardinality} · {schema.relations[1].label}
          </text>
        </svg>
      </div>

      {/* 3-Entity Relational Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
              <div className={`px-3.5 py-2.5 ${style.headerBg}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-xs font-bold ${style.title}`}>{tbl.name}</span>
                  <KeyRound className={`h-3.5 w-3.5 ${style.title}`} />
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">{tbl.roleLabel}</p>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70 px-3.5 py-1.5">
                {tbl.columns.map((col) => (
                  <div key={col.name} className="flex items-center justify-between gap-2 py-1.5 text-[11px] font-mono">
                    <span className="text-slate-900 dark:text-slate-100 truncate">
                      {col.key && <span className={`mr-1.5 ${KEY_STYLES[col.key]}`}>{col.key}</span>}
                      {col.name}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 shrink-0 text-[10px]">{col.type}</span>
                  </div>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Table Foreign Key & Cardinality Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-white/90 dark:border-slate-800 dark:bg-[#060A13] p-3.5 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
          <GitFork className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>Relationships for table `{selectedTable}`</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {activeRelations.map((rel) => (
            <div
              key={rel.fkColumn}
              className="rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0B101D] px-3 py-2 space-y-0.5"
            >
              <div className="font-semibold text-slate-900 dark:text-white">
                {rel.fromTable} ({rel.cardinality}) {rel.toTable} — {rel.label}
              </div>
              <div className="font-mono text-[11px] text-indigo-700 dark:text-indigo-300">{rel.fkColumn}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
