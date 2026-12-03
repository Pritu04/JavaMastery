import { DevSpaceProject, ProjectStep, TopicItem } from '../types/domain';
import {
  LogicProgramItem,
  ProgrammingAssignmentItem,
} from '../data/curriculum/practicePrograms';
import {
  ExecutionStep,
  LoopTraceBlock,
  RunResult,
  runJavaProgram,
} from './javaRunner';
import { buildCompleteCodeLineNotes } from './detailedNotes';

export interface DeepDiveVariableState {
  name: string;
  value: string;
  changed?: boolean;
}

export interface DeepDiveStep {
  stepNumber: number;
  stepTitle: string;
  codeOrClause: string;
  phase: string;
  logicFlow: string;
  variableStates: DeepDiveVariableState[];
  annotation: string;
  printedOutput?: string;
}

export interface DeepDiveReport {
  summary: string;
  variableWatchlist: { name: string; role: string }[];
  steps: DeepDiveStep[];
  loopTraces: LoopTraceBlock[];
  usedLiveExecution: boolean;
}

function inferVariableRole(name: string, sampleValue: string): string {
  const lower = name.toLowerCase();
  if (['i', 'j', 'k', 'row', 'col', 'idx', 'index', 'day', 'turn'].includes(lower)) {
    return 'Loop / index counter controlling how many iterations execute.';
  }
  if (lower.includes('sum') || lower.includes('total') || lower.includes('count') || lower.includes('acc')) {
    return 'Accumulator variable that adds or counts across steps.';
  }
  if (lower.includes('max') || lower.includes('min') || lower.includes('first') || lower.includes('second') || lower.includes('largest')) {
    return 'Tracker variable holding the best/boundary value seen so far.';
  }
  if (lower.includes('flag') || lower.includes('is') || lower.includes('has') || lower.includes('swapped') || lower.includes('valid') || sampleValue === 'true' || sampleValue === 'false') {
    return 'Boolean state flag used by conditional checks to steer branching or loop exit.';
  }
  if (lower.includes('rev') || lower.includes('sb') || lower.includes('result') || lower.includes('out') || lower.includes('ans')) {
    return 'Result container storing transformed output as logic progresses.';
  }
  if (sampleValue.startsWith('[') || sampleValue.startsWith('{') || sampleValue.startsWith('Stream(')) {
    return 'Collection / data container holding multiple elements processed step-by-step.';
  }
  if (lower.includes('temp') || lower.includes('cur') || lower.includes('next') || lower.includes('prev')) {
    return 'Working variable holding intermediate state between consecutive steps.';
  }
  return `Program variable (${sampleValue}) tracked through execution.`;
}

function buildAnnotationFromExecutionStep(
  step: ExecutionStep,
  changedNames: string[],
  lineNoteMap: Map<string, string>
): string {
  const matchedNote = lineNoteMap.get(step.codeLine.trim());
  const parts: string[] = [];

  if (matchedNote) {
    parts.push(matchedNote);
  } else {
    parts.push(step.logicFlow);
  }

  if (changedNames.length > 0) {
    const updates = changedNames
      .slice(0, 4)
      .map((n) => `${n} = ${step.variablesAfter[n]}`)
      .join(', ');
    parts.push(`State update: ${updates}.`);
  }

  if (step.printedOutput) {
    const cleanOut = step.printedOutput.split('\n')[0];
    parts.push(`Console emitted "${cleanOut.length > 60 ? cleanOut.slice(0, 57) + '...' : cleanOut}".`);
  }

  return parts.join(' ');
}

export function buildDeepDiveFromRunResult(
  code: string,
  title: string,
  res: RunResult,
  language: 'java' | 'sql' | 'tsx' = 'java'
): DeepDiveReport {
  const timeline = res.executionTimeline ?? [];
  const loopTraces = res.iterationTraces ?? [];

  const lineNotes = buildCompleteCodeLineNotes(code, language, title);
  const lineNoteMap = new Map<string, string>();
  for (const item of lineNotes) {
    lineNoteMap.set(item.line.trim(), item.meaning);
  }

  const varLatestValue = new Map<string, string>();
  let prevVars: Record<string, string> = {};
  const steps: DeepDiveStep[] = [];

  for (const st of timeline) {
    const entries = Object.entries(st.variablesAfter);
    const changedNames: string[] = [];
    const variableStates: DeepDiveVariableState[] = entries.map(([name, value]) => {
      const isChanged = prevVars[name] !== value;
      if (isChanged) changedNames.push(name);
      varLatestValue.set(name, value);
      return { name, value, changed: isChanged };
    });

    const stepTitle =
      st.phase === 'Variable Setup'
        ? 'Initialize State'
        : st.phase === 'Decision Branch'
        ? 'Evaluate Condition & Branch'
        : st.phase === 'Loop Execution'
        ? 'Run Loop Iterations'
        : st.phase === 'Exception Handling'
        ? 'Guard / Handle Exception'
        : st.phase === 'Return'
        ? 'Return Control'
        : st.phase === 'Output'
        ? 'Produce Console Output'
        : changedNames.length > 0
        ? `Update ${changedNames.slice(0, 2).join(', ')}`
        : 'Execute Statement';

    steps.push({
      stepNumber: st.stepNumber,
      stepTitle,
      codeOrClause: st.codeLine,
      phase: st.phase,
      logicFlow: st.logicFlow,
      variableStates,
      annotation: buildAnnotationFromExecutionStep(st, changedNames, lineNoteMap),
      printedOutput: st.printedOutput || undefined,
    });

    prevVars = st.variablesAfter;
  }

  // Add loop-level variables (e.g., i, j, item) into watchlist so learners see loop variables clearly
  for (const lt of loopTraces) {
    for (const entry of lt.entries.slice(0, 2)) {
      for (const [k, v] of Object.entries(entry.afterVars)) {
        if (!varLatestValue.has(k)) {
          varLatestValue.set(k, v);
        }
      }
    }
  }

  const variableWatchlist = Array.from(varLatestValue.entries())
    .slice(0, 10)
    .map(([name, val]) => ({
      name,
      role: inferVariableRole(name, val),
    }));

  const loopSummary =
    loopTraces.length > 0
      ? ` Includes ${loopTraces.length} live loop/stream trace block${loopTraces.length === 1 ? '' : 's'} recording every pass and stop condition.`
      : '';

  return {
    summary: `Live JVM trace for "${title}" captured ${steps.length} execution step${steps.length === 1 ? '' : 's'} with exact variable snapshots after each statement.${loopSummary}`,
    variableWatchlist,
    steps,
    loopTraces,
    usedLiveExecution: true,
  };
}

function extractRegexMatches(source: string, regex: RegExp, limit = 4): string[] {
  const results: string[] = [];
  let match: RegExpExecArray | null;
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  const re = new RegExp(regex.source, flags);
  while ((match = re.exec(source)) !== null && results.length < limit) {
    if (match[1]) results.push(match[1].trim());
  }
  return Array.from(new Set(results));
}

function buildSqlDeepDive(code: string, title: string, expectedOutput?: string): DeepDiveReport {
  const clean = code.trim();
  const upper = clean.toUpperCase();
  const tables = extractRegexMatches(clean, /(?:FROM|INTO|UPDATE|TABLE(?:\s+IF\s+NOT\s+EXISTS)?|JOIN)\s+([a-zA-Z_][a-zA-Z0-9_]*)/i, 5);
  const targetTables = tables.length > 0 ? tables.join(', ') : 'target_table';
  const lines = clean
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('--'));

  const steps: DeepDiveStep[] = [];
  const watchlist: { name: string; role: string }[] = [
    { name: 'Active Table(s)', role: `${targetTables} scanned or mutated by the query engine.` },
  ];

  const isSelect = /\bSELECT\b/.test(upper);
  const isDdl = /\b(CREATE|ALTER|DROP|TRUNCATE)\b/.test(upper);
  const isDml = /\b(INSERT|UPDATE|DELETE)\b/.test(upper);
  const isTx = /\b(START\s+TRANSACTION|BEGIN|COMMIT|ROLLBACK|SAVEPOINT)\b/.test(upper);

  if (isDdl && !isSelect) {
    const colMatches = extractRegexMatches(clean, /^\s*([a-zA-Z_][a-zA-Z0-9_]*)\s+(?:INT|BIGINT|VARCHAR|DECIMAL|DATE|DATETIME|TIMESTAMP|BOOLEAN|TEXT)/im, 5);
    watchlist.push({
      name: 'Schema Columns',
      role: colMatches.length > 0 ? colMatches.join(', ') : 'Column types, constraints, and keys registered in catalog.',
    });
    steps.push(
      {
        stepNumber: 1,
        stepTitle: 'Parse DDL & Lock Catalog Metadata',
        codeOrClause: lines[0] ?? 'CREATE / ALTER TABLE ...',
        phase: 'Schema Definition',
        logicFlow: `MySQL validates table name (${targetTables}) and checks if existing objects or duplicate names conflict.`,
        variableStates: [
          { name: 'targetTable', value: targetTables, changed: true },
          { name: 'metadataLock', value: 'ACQUIRED', changed: true },
        ],
        annotation: `Data Definition Language statements define structure first so future INSERT/SELECT statements enforce exact column types.`,
      },
      {
        stepNumber: 2,
        stepTitle: 'Apply Column Types & Constraints',
        codeOrClause: lines.slice(1, 5).join(' ') || clean.slice(0, 120),
        phase: 'Constraint Validation',
        logicFlow: `Registers PRIMARY KEY, FOREIGN KEY, NOT NULL, CHECK, or INDEX rules in InnoDB data dictionary.`,
        variableStates: [
          { name: 'targetTable', value: targetTables, changed: false },
          { name: 'columnsDefined', value: colMatches.length > 0 ? colMatches.join(', ') : 'typed columns', changed: true },
          { name: 'constraintsActive', value: 'true', changed: true },
        ],
        annotation: `Once registered, MySQL guarantees invalid NULLs, duplicate keys, or broken foreign references are rejected automatically at write time.`,
      },
      {
        stepNumber: 3,
        stepTitle: 'Commit Schema Change',
        codeOrClause: lines[lines.length - 1] ?? ';',
        phase: 'Catalog Ready',
        logicFlow: `Schema changes take effect immediately (implicit DDL commit) and table is ready for queries.`,
        variableStates: [
          { name: 'tableStatus', value: 'READY', changed: true },
          { name: 'expectedResult', value: (expectedOutput ?? 'Query OK').split('\n')[0], changed: true },
        ],
        annotation: `Verify structure cleanly with DESCRIBE ${tables[0] ?? 'table_name'} or SHOW CREATE TABLE.`,
      }
    );
  } else if (isTx || (isDml && !isSelect)) {
    const whereClause = clean.match(/WHERE\s+([^\n;]+)/i)?.[1]?.trim();
    watchlist.push({
      name: 'Transaction State',
      role: isTx ? 'Tracks UNCOMMITTED buffer vs durable COMMIT/ROLLBACK state.' : 'Tracks row mutations protected by row-level locks.',
    });
    steps.push(
      {
        stepNumber: 1,
        stepTitle: 'Acquire Row Lock & Locate Rows',
        codeOrClause: lines[0] ?? 'DML / Transaction Start',
        phase: 'Write Preparation',
        logicFlow: whereClause
          ? `InnoDB scans index/table to locate rows matching WHERE ${whereClause} before modifying data.`
          : `Prepares target row payload inside ${targetTables} using undo log buffer so rollback remains possible.`,
        variableStates: [
          { name: 'table', value: targetTables, changed: false },
          { name: 'txState', value: isTx ? 'ACTIVE (Uncommitted)' : 'AUTOCOMMIT / PENDING', changed: true },
          ...(whereClause ? [{ name: 'filterPredicate', value: whereClause, changed: true }] : []),
        ],
        annotation: `Always check the WHERE clause carefully—without WHERE, UPDATE or DELETE applies to every row in ${targetTables}!`,
      },
      {
        stepNumber: 2,
        stepTitle: 'Mutate Buffer Pool & Verify Constraints',
        codeOrClause: lines.find((l) => /\b(SET|VALUES|DELETE|COMMIT|ROLLBACK)\b/i.test(l)) ?? clean.slice(0, 100),
        phase: 'Row Mutation',
        logicFlow: `Applies field updates or row insertions in memory while checking foreign keys, NOT NULL, and CHECK rules.`,
        variableStates: [
          { name: 'table', value: targetTables, changed: false },
          { name: 'undoLog', value: 'Before-image saved', changed: true },
          { name: 'constraintCheck', value: 'PASSED', changed: true },
        ],
        annotation: `Other concurrent sessions still see the clean committed snapshot (MVCC isolation) until COMMIT completes.`,
      },
      {
        stepNumber: 3,
        stepTitle: 'Finalize & Persist Outcome',
        codeOrClause: lines[lines.length - 1] ?? 'COMMIT;',
        phase: 'Durability',
        logicFlow: `Flushes redo log to disk on COMMIT (or restores undo log on ROLLBACK) and releases row locks.`,
        variableStates: [
          { name: 'txState', value: /\bROLLBACK\b/i.test(upper) ? 'ROLLED BACK' : 'COMMITTED', changed: true },
          { name: 'output', value: (expectedOutput ?? 'Rows updated').split('\n')[0], changed: true },
        ],
        annotation: `Follow with SELECT * FROM ${tables[0] ?? 'table_name'} to verify the exact persisted row state.`,
      }
    );
  } else {
    // SQL Query Execution Order: FROM/JOIN -> WHERE -> GROUP BY/HAVING -> SELECT -> ORDER BY/LIMIT
    const selectClause = clean.match(/SELECT\s+([\s\S]+?)\s+FROM/i)?.[1]?.replace(/\s+/g, ' ').trim() ?? '*';
    const joinClause = clean.match(/((?:INNER|LEFT|RIGHT|CROSS)?\s*JOIN\s+[^\n]+)/i)?.[1]?.trim();
    const whereClause = clean.match(/WHERE\s+([\s\S]+?)(?:\bGROUP\s+BY\b|\bHAVING\b|\bORDER\s+BY\b|\bLIMIT\b|;|$)/i)?.[1]?.replace(/\s+/g, ' ').trim();
    const groupClause = clean.match(/GROUP\s+BY\s+([\s\S]+?)(?:\bHAVING\b|\bORDER\s+BY\b|\bLIMIT\b|;|$)/i)?.[1]?.replace(/\s+/g, ' ').trim();
    const orderClause = clean.match(/ORDER\s+BY\s+([\s\S]+?)(?:\bLIMIT\b|;|$)/i)?.[1]?.replace(/\s+/g, ' ').trim();

    watchlist.push(
      { name: 'Projected Columns', role: `${selectClause} returned in final output grid.` },
      ...(whereClause ? [{ name: 'WHERE Filter', role: `Keeps only rows satisfying: ${whereClause}` }] : []),
      ...(groupClause ? [{ name: 'GROUP BY Bucket', role: `Collapses matching rows into summary groups by ${groupClause}` }] : [])
    );

    let stepNum = 1;
    steps.push({
      stepNumber: stepNum++,
      stepTitle: joinClause ? 'Load & Join Source Tables (FROM / JOIN)' : 'Load Working Set (FROM)',
      codeOrClause: joinClause ? `FROM ${tables[0] ?? targetTables} ${joinClause}` : `FROM ${targetTables}`,
      phase: '1. Source Resolution',
      logicFlow: joinClause
        ? `SQL executes FROM before SELECT: combines rows across ${targetTables} by matching the ON join keys.`
        : `SQL always starts at FROM—loading candidate rows from ${targetTables} into the working pipeline.`,
      variableStates: [
        { name: 'workingSet', value: `Rows from ${targetTables}`, changed: true },
        { name: 'rowFiltering', value: joinClause ? 'Join-matched pairs' : 'Full table scan / index read', changed: true },
      ],
      annotation: `Even though SELECT is written on line 1, the database engine reads FROM/JOIN first so column names are known.`,
    });

    if (whereClause) {
      steps.push({
        stepNumber: stepNum++,
        stepTitle: 'Filter Individual Rows (WHERE)',
        codeOrClause: `WHERE ${whereClause}`,
        phase: '2. Row Filtering',
        logicFlow: `Evaluates "${whereClause}" row-by-row; rows returning FALSE or NULL are discarded before grouping or sorting.`,
        variableStates: [
          { name: 'wherePredicate', value: whereClause, changed: true },
          { name: 'workingSet', value: 'Filtered matching rows only', changed: true },
        ],
        annotation: `Filtering early in WHERE shrinks memory and makes downstream GROUP BY or ORDER BY dramatically faster.`,
      });
    }

    if (groupClause) {
      steps.push({
        stepNumber: stepNum++,
        stepTitle: 'Group & Aggregate (GROUP BY / HAVING)',
        codeOrClause: `GROUP BY ${groupClause}`,
        phase: '3. Aggregation',
        logicFlow: `Buckets surviving rows sharing identical ${groupClause} values, then runs aggregate functions (COUNT, SUM, AVG, MAX) per bucket.`,
        variableStates: [
          { name: 'groupKeys', value: groupClause, changed: true },
          { name: 'workingSet', value: '1 summary row per group', changed: true },
        ],
        annotation: `After GROUP BY, individual row columns cannot be selected unless included in GROUP BY or wrapped inside an aggregate function.`,
      });
    }

    steps.push({
      stepNumber: stepNum++,
      stepTitle: orderClause ? 'Project Columns & Sort (SELECT + ORDER BY)' : 'Project Output Columns (SELECT)',
      codeOrClause: orderClause ? `SELECT ${selectClause} ... ORDER BY ${orderClause}` : `SELECT ${selectClause}`,
      phase: orderClause ? '4. Projection & Sort' : '4. Projection',
      logicFlow: orderClause
        ? `Builds output columns (${selectClause}), removes extra fields, and sorts final rows by ${orderClause}.`
        : `Picks only the requested columns/expressions (${selectClause}) and streams the result set back to the caller.`,
      variableStates: [
        { name: 'selectedCols', value: selectClause, changed: true },
        ...(orderClause ? [{ name: 'sortOrder', value: orderClause, changed: true }] : []),
        { name: 'resultPreview', value: (expectedOutput ?? 'Result table').split('\n')[0], changed: true },
      ],
      annotation: `Selecting explicit column names instead of SELECT * keeps network payloads lean and protects Spring Boot/JDBC mappers from unexpected schema edits.`,
    });
  }

  return {
    summary: `Clause-by-clause SQL execution trace for "${title}" showing how the MySQL query engine transforms row state across ${steps.length} stages.`,
    variableWatchlist: watchlist,
    steps,
    loopTraces: [],
    usedLiveExecution: false,
  };
}

function buildTsxDeepDive(code: string, title: string, expectedOutput?: string): DeepDiveReport {
  const clean = code.trim();
  const stateMatches = extractRegexMatches(clean, /const\s+\[([a-zA-Z0-9_]+)\s*,/g, 4);
  const compMatch = clean.match(/(?:export\s+)?function\s+([A-Z][A-Za-z0-9_]*)/)?.[1] ?? title.replace(/\s+/g, '');
  const hasEffect = /\buseEffect\s*\(/.test(clean);
  const hasFetch = /\b(fetch|axios|api\.)\b/.test(clean);
  const handlers = extractRegexMatches(clean, /\b(handle[A-Za-z0-9_]+|on[A-Z][A-Za-z0-9_]+)\s*=/g, 4);
  const hasMap = /\.map\s*\(/.test(clean);

  const watchlist: { name: string; role: string }[] = [
    { name: compMatch, role: 'React component function invoked whenever props or state update.' },
    ...stateMatches.map((s) => ({
      name: s,
      role: 'Reactive useState variable; changing it triggers a Virtual DOM re-render.',
    })),
  ];

  const steps: DeepDiveStep[] = [
    {
      stepNumber: 1,
      stepTitle: 'Mount Component & Receive Props',
      codeOrClause: `function ${compMatch}(props)`,
      phase: '1. Component Mount',
      logicFlow: `React invokes ${compMatch}() for the initial render pass with incoming props and TypeScript-checked contracts.`,
      variableStates: [
        { name: 'renderPass', value: '#1 (Initial Mount)', changed: true },
        { name: 'component', value: compMatch, changed: true },
      ],
      annotation: `Props flow top-down as read-only inputs; the component never mutates props directly.`,
    },
    {
      stepNumber: 2,
      stepTitle: stateMatches.length > 0 ? 'Initialize Reactive State Hooks' : 'Compute Derived View Data',
      codeOrClause: stateMatches.length > 0 ? `useState -> [${stateMatches.join(', ')}]` : clean.split('\n')[0] ?? title,
      phase: '2. Hook State Setup',
      logicFlow: stateMatches.length > 0
        ? `Hooks register persistent state slots (${stateMatches.join(', ')}) preserved across future re-renders.`
        : `Evaluates helper variables, conditional flags, and derived values inside component scope.`,
      variableStates: stateMatches.length > 0
        ? stateMatches.map((s) => ({ name: s, value: 'initial value', changed: true }))
        : [{ name: 'localBindings', value: 'evaluated in render scope', changed: true }],
      annotation: `Hooks must always run in the exact same order at the top level—never nested inside if-blocks or loops.`,
    },
    {
      stepNumber: 3,
      stepTitle: hasEffect || hasFetch ? 'Run Side Effects / API Sync' : 'Bind Event Handlers & User Actions',
      codeOrClause: hasEffect ? 'useEffect(() => { ... }, [deps])' : handlers[0] ? `Event -> ${handlers[0]}` : 'onClick / onChange / onSubmit',
      phase: '3. Interaction & Data Flow',
      logicFlow: hasEffect || hasFetch
        ? `After painting the initial UI, React runs useEffect/API calls asynchronously and calls state setters when JSON arrives.`
        : `Interactive handlers (${handlers.join(', ') || 'UI listeners'}) wait for user input, call state setters, and queue the next render.`,
      variableStates: [
        { name: hasFetch ? 'apiStatus' : 'eventAction', value: hasFetch ? 'FETCHED -> state updated' : 'triggered -> setter invoked', changed: true },
        ...stateMatches.slice(0, 2).map((s) => ({ name: s, value: 'updated via setter()', changed: true })),
      ],
      annotation: `Updating React state schedules a clean re-render instead of mutating DOM nodes manually.`,
    },
    {
      stepNumber: 4,
      stepTitle: hasMap ? 'Reconcile List & Patch Changed DOM' : 'Diff Virtual DOM & Paint UI',
      codeOrClause: hasMap ? 'items.map(item => <Row key={item.id} />)' : 'return (<JSX>...</JSX>)',
      phase: '4. Virtual DOM Commit',
      logicFlow: hasMap
        ? `Iterates collection with unique key props so React reuses unchanged DOM rows and patches only modified nodes.`
        : `Diffs new JSX tree against previous snapshot and commits minimal DOM updates to the browser screen.`,
      variableStates: [
        { name: 'renderPass', value: '#2 (Re-rendered)', changed: true },
        { name: 'uiOutput', value: (expectedOutput ?? 'Updated UI visible').split('\n')[0], changed: true },
      ],
      annotation: `React batches state updates cleanly so even multiple setter calls inside one event produce one smooth DOM update.`,
    },
  ];

  return {
    summary: `React component execution trace for "${title}" mapping mount, hook state transitions, user/API events, and Virtual DOM reconciliation.`,
    variableWatchlist: watchlist,
    steps,
    loopTraces: [],
    usedLiveExecution: false,
  };
}

function buildEnterpriseJavaDeepDive(code: string, title: string, expectedOutput?: string): DeepDiveReport {
  const clean = code.trim();
  const classMatches = extractRegexMatches(clean, /(?:class|interface|record|enum)\s+([A-Za-z0-9_]+)/g, 4);
  const endpointMatch = clean.match(/@(?:GetMapping|PostMapping|PutMapping|DeleteMapping|RequestMapping)\s*\(\s*"([^"]+)"/)?.[1];
  const hasSpring = /\b(SpringApplication|@RestController|@Service|@Repository|@GetMapping|@PostMapping|ResponseEntity)\b/.test(clean);
  const hasJdbc = /\b(DriverManager|Connection|PreparedStatement|ResultSet|createStatement)\b/.test(clean);
  const hasJpa = /\b(@Entity|JpaRepository|EntityManager|@ManyToOne|@OneToMany|@OneToOne)\b/.test(clean);
  const hasTest = /\b(@Test|Assertions\.|assertEquals|Mockito\.|when\(|verify\()\b/.test(clean);

  const entityName = classMatches[0] ?? 'Component';
  const paramMatches = extractRegexMatches(clean, /\b(?:String|int|long|Long|double|boolean|List<[^>]+>|[A-Z][a-zA-Z0-9_]+Dto)\s+([a-z][a-zA-Z0-9_]*)\s*(?:,|;|\)|=)/g, 5);

  const watchlist: { name: string; role: string }[] = [
    { name: entityName, role: 'Primary Java class/component executing this module.' },
    ...paramMatches.slice(0, 4).map((p) => ({
      name: p,
      role: 'Domain variable / DTO field / parameter flowing across layers.',
    })),
  ];

  let steps: DeepDiveStep[] = [];

  if (hasJdbc) {
    const sqlStmt = clean.match(/"((?:SELECT|INSERT|UPDATE|DELETE)[^"]+)"/i)?.[1] ?? 'Parameterized SQL Query';
    steps = [
      {
        stepNumber: 1,
        stepTitle: 'Open Managed Connection & Try-With-Resources',
        codeOrClause: 'try (Connection conn = DriverManager.getConnection(...))',
        phase: '1. JDBC Connection',
        logicFlow: 'Loads JDBC MySQL driver and opens an authenticated TCP socket session inside try-with-resources for automatic cleanup.',
        variableStates: [
          { name: 'conn', value: 'OPEN (MySQL Session)', changed: true },
          { name: 'autoClose', value: 'Guaranteed on exit', changed: true },
        ],
        annotation: 'Forgetting to close Connections or Statements leaks database sockets under load—try-with-resources guarantees closure even on exceptions.',
      },
      {
        stepNumber: 2,
        stepTitle: 'Pre-Compile SQL & Bind ? Placeholders',
        codeOrClause: `PreparedStatement ps = conn.prepareStatement("${sqlStmt.slice(0, 60)}")`,
        phase: '2. Statement Binding',
        logicFlow: 'Database pre-compiles SQL structure separately from user data values bound via setInt()/setString().',
        variableStates: [
          { name: 'ps', value: 'Prepared & bound safely', changed: true },
          { name: 'sqlInjectionSafe', value: 'true', changed: true },
        ],
        annotation: 'Never concatenate user input with "+" inside SQL strings; PreparedStatement escapes every parameter safely.',
      },
      {
        stepNumber: 3,
        stepTitle: 'Execute Query & Stream ResultSet Cursor',
        codeOrClause: 'ResultSet rs = ps.executeQuery() / executeUpdate()',
        phase: '3. Cursor Iteration',
        logicFlow: 'For queries, rs.next() advances one row at a time from MySQL cursor; for writes, returns affected row count.',
        variableStates: [
          { name: 'cursorRow', value: 'Row 1 -> Row N', changed: true },
          { name: 'rowsProcessed', value: 'Mapped into Java objects', changed: true },
        ],
        annotation: 'Map each ResultSet row cleanly into domain POJOs before closing resources.',
      },
      {
        stepNumber: 4,
        stepTitle: 'Commit Result & Auto-Close JDBC Chain',
        codeOrClause: 'Auto-close rs -> ps -> conn',
        phase: '4. Cleanup & Output',
        logicFlow: 'Resources close in reverse creation order and final output returns to the Java caller.',
        variableStates: [
          { name: 'conn', value: 'CLOSED cleanly', changed: true },
          { name: 'output', value: (expectedOutput ?? 'JDBC result returned').split('\n')[0], changed: true },
        ],
        annotation: 'If autocommit is disabled for multi-step writes, call conn.commit() on success or conn.rollback() inside catch.',
      },
    ];
  } else if (hasSpring || hasJpa) {
    steps = [
      {
        stepNumber: 1,
        stepTitle: endpointMatch ? `Route Incoming HTTP Request (${endpointMatch})` : 'Spring IoC Container Wires Dependencies',
        codeOrClause: endpointMatch ? `DispatcherServlet -> ${entityName} ("${endpointMatch}")` : `Spring IoC -> ${entityName}`,
        phase: '1. Entry & DI Wiring',
        logicFlow: endpointMatch
          ? `Spring DispatcherServlet matches incoming HTTP verb & path "${endpointMatch}" and routes payload into ${entityName}.`
          : `Spring Boot initializes beans, injects constructor dependencies, and validates configuration.`,
        variableStates: [
          { name: 'bean', value: `${entityName} (Singleton Bean)`, changed: true },
          ...(endpointMatch ? [{ name: 'route', value: endpointMatch, changed: true }] : []),
        ],
        annotation: 'Constructor injection keeps dependencies explicit, immutable (final), and easy to unit-test with Mockito.',
      },
      {
        stepNumber: 2,
        stepTitle: 'Bind Request DTO & Validate Constraints',
        codeOrClause: '@Valid @RequestBody / @PathVariable / Entity Binding',
        phase: '2. Binding & Validation',
        logicFlow: 'Jackson deserializes JSON into Java DTOs/entities and triggers Bean Validation before business logic runs.',
        variableStates: [
          { name: 'payloadValid', value: 'true (HTTP 400 on failure)', changed: true },
          ...paramMatches.slice(0, 2).map((p) => ({ name: p, value: 'bound from request', changed: true })),
        ],
        annotation: 'Validating at the controller boundary stops malformed payloads before reaching @Service or MySQL.',
      },
      {
        stepNumber: 3,
        stepTitle: 'Execute Service Rule & JPA / Hibernate SQL',
        codeOrClause: hasJpa ? 'JpaRepository / EntityManager -> MySQL SQL' : '@Service -> Repository Layer',
        phase: '3. Service & Persistence',
        logicFlow: 'Service enforces domain rules inside a transaction boundary; Hibernate translates Java entities/JPQL into parameterized SQL.',
        variableStates: [
          { name: 'persistenceState', value: 'MANAGED / PERSISTED', changed: true },
          { name: 'transaction', value: 'Committed atomically', changed: true },
        ],
        annotation: 'Keep SQL queries and entity mutations in @Service/@Repository rather than directly inside @RestController.',
      },
      {
        stepNumber: 4,
        stepTitle: 'Serialize ResponseEntity JSON',
        codeOrClause: 'return ResponseEntity.ok / created (...)',
        phase: '4. HTTP Response',
        logicFlow: 'Maps domain result to a clean Response DTO with exact HTTP status code (200, 201, or 404 via @RestControllerAdvice).',
        variableStates: [
          { name: 'httpStatus', value: '200 OK / 201 CREATED', changed: true },
          { name: 'responseBody', value: (expectedOutput ?? 'JSON payload returned').split('\n')[0], changed: true },
        ],
        annotation: 'Returning DTOs avoids leaking sensitive entity columns (like passwordHash) or triggering lazy-loading serialization bugs.',
      },
    ];
  } else if (hasTest) {
    steps = [
      {
        stepNumber: 1,
        stepTitle: 'Arrange Test Data & Mockito Stubs',
        codeOrClause: 'when(mockRepo.findById(...)).thenReturn(...)',
        phase: '1. Arrange',
        logicFlow: 'JUnit 5 + Mockito configures deterministic mock responses so unit tests run in milliseconds with zero real database needed.',
        variableStates: [
          { name: 'mocks', value: 'Initialized & stubbed', changed: true },
        ],
        annotation: 'Isolating external dependencies ensures a test failure pinpoints exact bug lines inside the class under test.',
      },
      {
        stepNumber: 2,
        stepTitle: 'Act: Invoke Target Method Under Test',
        codeOrClause: `${entityName} method invocation`,
        phase: '2. Act',
        logicFlow: 'Calls the real business method once using the arranged inputs and stubbed collaborators.',
        variableStates: [
          { name: 'actualResult', value: 'Computed from service logic', changed: true },
        ],
        annotation: 'Each @Test method should focus on verifying one clear behavior or edge case.',
      },
      {
        stepNumber: 3,
        stepTitle: 'Assert Result & Verify Mock Interactions',
        codeOrClause: 'assertEquals(...) & verify(mockRepo).save(...)',
        phase: '3. Assert & Verify',
        logicFlow: 'Confirms returned value matches expected output and checks exact method call counts on mocked dependencies.',
        variableStates: [
          { name: 'assertions', value: 'PASSED', changed: true },
          { name: 'output', value: (expectedOutput ?? 'All tests green').split('\n')[0], changed: true },
        ],
        annotation: 'Test both happy paths and failure branches (assertThrows) before pushing code.',
      },
    ];
  } else {
    // Reusable class / OOP definition without main()
    const methods = extractRegexMatches(clean, /(?:public|private|protected)\s+[A-Za-z0-9_<>\[\]]+\s+([a-z][A-Za-z0-9_]*)\s*\(/g, 4);
    const fields = extractRegexMatches(clean, /(?:private|protected|public)?\s*(?:final\s+)?[A-Za-z0-9_<>\[\]]+\s+([a-z][A-Za-z0-9_]*)\s*;/g, 4);
    steps = [
      {
        stepNumber: 1,
        stepTitle: `Load Class Blueprint (${entityName})`,
        codeOrClause: `class / interface ${entityName}`,
        phase: '1. Class Structure',
        logicFlow: `JVM loads ${entityName} into the Method Area, defining its fields and method contracts before objects are instantiated.`,
        variableStates: [
          { name: 'classBlueprint', value: entityName, changed: true },
          ...(fields.length > 0 ? [{ name: 'instanceFields', value: fields.join(', '), changed: true }] : []),
        ],
        annotation: `A class or interface acts as a reusable template—instantiate it with "new" (or call from a Runner/main class) to allocate heap objects.`,
      },
      {
        stepNumber: 2,
        stepTitle: 'Allocate Heap State & Enforce Encapsulation',
        codeOrClause: fields.length > 0 ? fields.join(', ') : 'Object state initialization',
        phase: '2. State Initialization',
        logicFlow: 'Constructors populate initial field state inside the Heap while access modifiers protect invariants.',
        variableStates: [
          { name: 'objectRef', value: `${entityName}@heap`, changed: true },
          { name: 'stateReady', value: 'true', changed: true },
        ],
        annotation: 'Keeping fields private and exposing controlled constructors/methods prevents corrupted object state.',
      },
      {
        stepNumber: 3,
        stepTitle: 'Invoke Behavior & Return Clean Result',
        codeOrClause: methods.length > 0 ? `${methods.join('(), ')}()` : title,
        phase: '3. Method Execution',
        logicFlow: 'Callers invoke public methods; the JVM dynamically dispatches overridden implementations at runtime.',
        variableStates: [
          { name: 'methodsExposed', value: methods.join(', ') || 'behavior contract', changed: true },
          { name: 'expectedBehavior', value: (expectedOutput ?? 'Clean execution').split('\n')[0], changed: true },
        ],
        annotation: 'Click "Use in IntelliJ IDEA" to run this class alongside a driver main() method or JUnit test suite.',
      },
    ];
  }

  return {
    summary: `Step-by-step architecture, variable state, and control-flow breakdown for "${title}".`,
    variableWatchlist: watchlist,
    steps,
    loopTraces: [],
    usedLiveExecution: false,
  };
}

const topicDeepDiveCache = new Map<string, DeepDiveReport>();

export function buildTopicDeepDive(topic: TopicItem): DeepDiveReport {
  const cached = topicDeepDiveCache.get(topic.id);
  if (cached) return cached;

  let report: DeepDiveReport;
  if (topic.codeLanguage === 'sql') {
    report = buildSqlDeepDive(topic.codeExample, topic.title, topic.expectedOutput);
  } else if (topic.codeLanguage === 'tsx') {
    report = buildTsxDeepDive(topic.codeExample, topic.title, topic.expectedOutput);
  } else {
    const res = runJavaProgram(topic.codeExample);
    if (res.ok && res.executionTimeline && res.executionTimeline.length >= 2) {
      report = buildDeepDiveFromRunResult(topic.codeExample, topic.title, res, 'java');
    } else if (res.ok && res.executionTimeline && res.executionTimeline.length === 1) {
      const liveSingle = buildDeepDiveFromRunResult(topic.codeExample, topic.title, res, 'java');
      const liveStep = liveSingle.steps[0];
      report = {
        summary: `Live JVM trace & architectural context for "${topic.title}" explaining startup wiring, runtime statement execution, and verified output.`,
        variableWatchlist: [
          ...liveSingle.variableWatchlist,
          { name: 'main(args)', role: 'JVM entry point executing this demonstration sequentially.' },
        ],
        steps: [
          {
            stepNumber: 1,
            stepTitle: 'JVM Class Load & Context Setup',
            codeOrClause: `public static void main(String[] args) -> ${topic.title}`,
            phase: '1. Entry Point',
            logicFlow: `The JVM loads the compiled class bytecode into the Method Area, sets up the main thread Stack frame, and prepares ${topic.moduleTitle} context.`,
            variableStates: [{ name: 'jvmFrame', value: 'main() active', changed: true }],
            annotation: topic.beginnerExplanation,
          },
          {
            ...liveStep,
            stepNumber: 2,
          },
          {
            stepNumber: 3,
            stepTitle: 'Verify Output & Architecture Rule',
            codeOrClause: `Output: "${res.output.split('\n')[0]}"`,
            phase: '3. Verification',
            logicFlow: `The program emits its console summary cleanly and exits main() with zero uncaught exceptions.`,
            variableStates: [{ name: 'exitStatus', value: '0 (Clean Exit)', changed: true }],
            annotation: topic.realWorldExample,
            printedOutput: res.output,
          },
        ],
        loopTraces: liveSingle.loopTraces,
        usedLiveExecution: true,
      };
    } else {
      report = buildEnterpriseJavaDeepDive(topic.codeExample, topic.title, topic.expectedOutput);
    }
  }

  topicDeepDiveCache.set(topic.id, report);
  return report;
}

const programDeepDiveCache = new Map<string, DeepDiveReport>();

export function buildProgramDeepDive(prog: LogicProgramItem): DeepDiveReport {
  const cached = programDeepDiveCache.get(prog.id);
  if (cached) return cached;

  const res = runJavaProgram(prog.code);
  const report =
    res.ok && res.executionTimeline && res.executionTimeline.length > 0
      ? buildDeepDiveFromRunResult(prog.code, prog.title, res, 'java')
      : buildEnterpriseJavaDeepDive(prog.code, prog.title, prog.output);

  programDeepDiveCache.set(prog.id, report);
  return report;
}

const assignmentDeepDiveCache = new Map<string, DeepDiveReport>();

export function buildAssignmentDeepDive(assignment: ProgrammingAssignmentItem): DeepDiveReport {
  const cached = assignmentDeepDiveCache.get(assignment.id);
  if (cached) return cached;

  let report: DeepDiveReport;
  if (assignment.codeLanguage === 'sql') {
    report = buildSqlDeepDive(assignment.solutionCode, assignment.title, assignment.expectedOutput);
  } else if (assignment.codeLanguage === 'tsx') {
    report = buildTsxDeepDive(assignment.solutionCode, assignment.title, assignment.expectedOutput);
  } else {
    const res = runJavaProgram(assignment.solutionCode);
    report =
      res.ok && res.executionTimeline && res.executionTimeline.length > 0
        ? buildDeepDiveFromRunResult(assignment.solutionCode, assignment.title, res, 'java')
        : buildEnterpriseJavaDeepDive(assignment.solutionCode, assignment.title, assignment.expectedOutput);
  }

  assignmentDeepDiveCache.set(assignment.id, report);
  return report;
}

export function buildProjectStepDeepDive(
  project: DevSpaceProject,
  step: ProjectStep
): DeepDiveReport {
  const primaryFile = step.files[0];
  const filePath = primaryFile?.path ?? step.whereToCode;
  const code = primaryFile?.content ?? '';
  const entities = extractRegexMatches(code, /(?:class|interface)\s+([A-Za-z0-9_]+)/g, 3);
  const vars = extractRegexMatches(code, /(?:private|const|let)\s+(?:[A-Za-z0-9_<>\[\]]+\s+)?([a-zA-Z0-9_]+)/g, 4);

  const watchlist: { name: string; role: string }[] = [
    { name: filePath.split('/').pop() || 'TargetFile', role: `Primary code artifact written in ${step.ideName}.` },
    ...vars.slice(0, 3).map((v) => ({
      name: v,
      role: `Key state/field/dependency inside ${step.title}.`,
    })),
    ...(step.dbResult ? [{ name: 'MySQL State', role: 'Database row state persisted or queried in this step.' }] : []),
  ];

  const steps: DeepDiveStep[] = [
    {
      stepNumber: 1,
      stepTitle: 'Open Target File & Wire Dependencies',
      codeOrClause: filePath,
      phase: `Step ${step.stepNumber} · Setup`,
      logicFlow: `${step.ideName} loads ${filePath} with ${step.technologiesUsed.join(', ')} configured.`,
      variableStates: [
        { name: 'project', value: project.title, changed: true },
        { name: 'targetFile', value: filePath.split('/').pop() || filePath, changed: true },
        { name: 'moduleTypes', value: entities.join(', ') || step.phaseName, changed: true },
      ],
      annotation: step.whatBuilding,
    },
    {
      stepNumber: 2,
      stepTitle: 'Process Inputs, Annotations or State',
      codeOrClause: code.split('\n').find((l: string) => l.trim().length > 8 && !l.trim().startsWith('package') && !l.trim().startsWith('import'))?.trim() ?? step.title,
      phase: 'Execution & Logic',
      logicFlow: step.codeExplanation,
      variableStates: vars.slice(0, 3).map((v) => ({
        name: v,
        value: 'active in step scope',
        changed: true,
      })),
      annotation: step.whyBuilding,
    },
    {
      stepNumber: 3,
      stepTitle: step.apiExample ? 'Transfer Payload Across Layer' : 'Apply Layer Transformation',
      codeOrClause: step.apiExample ? step.apiExample.split('\n')[0] : step.runCommand || 'Build & verify step',
      phase: 'Data Flow',
      logicFlow: step.apiExample
        ? 'Frontend/Client payload serializes cleanly through HTTP/Controller/Service boundaries with validation.'
        : 'Transforms configuration/domain logic into runtime-ready Spring Boot, SQL, or React state.',
      variableStates: [
        ...(step.dbResult
          ? [{ name: 'dbRowState', value: step.dbResult.split('\n')[0], changed: true }]
          : []),
        { name: 'verification', value: step.expectedOutput.split('\n')[0], changed: true },
      ],
      annotation: `Verify this step works cleanly: ${step.testingGuide}`,
      printedOutput: step.expectedOutput.split('\n')[0],
    },
  ];

  return {
    summary: `Step ${step.stepNumber} Deep Dive (${step.phaseName}): traces how files, variables, APIs, and database state move inside "${project.title}".`,
    variableWatchlist: watchlist,
    steps,
    loopTraces: [],
    usedLiveExecution: false,
  };
}
