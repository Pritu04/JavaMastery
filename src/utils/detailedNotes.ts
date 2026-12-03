import type { TopicItem } from '../types/domain.ts';

export interface CodeLineNote {
  lineNumber: number;
  line: string;
  meaning: string;
}

export interface SyntaxPartNote {
  part: string;
  explanation: string;
}

export interface DetailedStudyGuide {
  whatItIs: string;
  whyWeNeedIt: string;
  realLifeAnalogy: string;
  theoryPoints: string[];
  howItWorksSteps: { stage: string; detail: string }[];
  syntaxBreakdown: SyntaxPartNote[];
  completeLineByLine: CodeLineNote[];
  outputTrace: string;
  whenToUse: string;
  industryUsage: string;
}

const MODULE_ANALOGIES: Record<string, string> = {
  'Foundations & Environment':
    'Think of Java like cooking from a recipe book that works in any kitchen worldwide: you write the recipe once (.java), pack it into universal vacuum-sealed meal kits (.class bytecode), and any kitchen equipped with a standard oven (the JVM) can cook it identically.',
  'Syntax & Memory Basics':
    'Picture variables and data types as labeled storage boxes of fixed sizes: a small ring box (byte/int) holds numbers compactly on your desk (Stack), while custom furniture (Objects) sits in a warehouse (Heap) with a tag in your pocket pointing to where it lives.',
  'Control Flow':
    'Control flow statements act like traffic signals and assembly-line loops at a factory: if/switch gates direct cars onto the right lane based on conditions, while for/while loops repeat inspection tasks until every item on the conveyor belt is checked.',
  'Data Structures & Text':
    'An array is like a numbered row of lockers fixed in length at installation, whereas Strings are sealed glass display cases—once printed, any edit creates a fresh updated case rather than scratching the original.',
  'Control Flow & Modularity':
    'Methods are like specialized kitchen stations (chopping, grilling, plating). Instead of repeating 20 steps inside main() every time, you name a reusable recipe step once and pass ingredients (parameters) whenever needed.',
  'Object-Oriented Programming':
    'A Class is an architect’s house blueprint, while Objects are the real houses built from it. Inheritance lets a SmartHouse blueprint reuse walls and wiring from a base House, while Encapsulation locks the electrical breaker panel behind a safe door.',
  'Architecture & Access Control':
    'Packages work like organized office folders (controllers, services, models), while access modifiers (public, private, protected) act like keycards restricting who can open sensitive cabinets.',
  'Reliability & Concurrency':
    'Exception handling is like a circuit breaker in your home: if a power spike (bad input or missing file) happens, try/catch trips safely instead of burning down the whole building, and multithreading lets multiple chefs cook separate dishes simultaneously.',
  'Collections & Generics':
    'Java Collections are smart storage organizers: ArrayList is a resizable shelf you look up by slot number, HashSet is a VIP guest list that blocks duplicates, and HashMap is a dictionary letting you find any phone number instantly by name.',
  'I/O & Modern Java':
    'Streams of bytes/characters are like water pipes moving data between files and your app, while try-with-resources automatically turns off the tap when you leave the room so you never flood memory.',
  'Modern Java 8+ Mastery':
    'Lambdas and the Stream API work like a factory conveyor pipeline: items enter one end, pass through filter (quality check), map (transform/package), and collect into a final shipping box—cleanly without manual index counters.',
  'Database Connectivity (JDBC)':
    'JDBC acts like a universal power adapter between your Java backend and MySQL: your code plugs into standard Connection and PreparedStatement sockets while the MySQL driver translates commands into wire packets.',
  'Web Tier (Servlets & JSP)':
    'A Servlet is the front-desk receptionist inside Tomcat: every HTTP letter from a browser arrives at the desk, gets inspected (URL, headers, body), routed to business logic, and answered with HTML or JSON.',
  'Enterprise Patterns & ORM':
    'Hibernate/JPA works like an automatic translator between Java objects and SQL rows: instead of hand-writing repetitive INSERT/SELECT column mappings, annotations map class fields directly to database columns.',
  'Spring & Spring Boot':
    'Spring Boot acts like a pre-wired commercial restaurant kitchen: instead of building stoves and plumbing from scratch, Inversion of Control hands ready-to-use Services and Repositories straight to your Controllers.',
  'Security & Microservices':
    'JWT authentication works like a tamper-proof airport boarding pass: you verify your passport once at login, receive a signed cryptographic pass, and every downstream microservice trusts the signature without calling login again.',
  'Industry Engineering & DevOps':
    'Git, Maven, Postman, JUnit 5, and Docker are the safety harness of professional teams—ensuring every change is versioned, tested automatically, documented, and packaged identically from laptop to cloud.',
  'Relational Foundations':
    'An RDBMS organizes data like linked bank ledgers instead of one messy spreadsheet: customer details sit once in Customers, orders sit in Orders linked by customer_id, preventing duplicate edits and inconsistencies.',
  'SQL Command Families':
    'Think of SQL command groups like building and running a library: DDL builds bookshelves (CREATE TABLE), DML stocks and updates books (INSERT/UPDATE), DQL searches the catalog (SELECT), and TCL commits safe checkout batches.',
  'Schema & Data Manipulation':
    'CREATE, INSERT, UPDATE, and DELETE are the four lifecycle levers on persistent data: strict column constraints guard the door so corrupted nulls or duplicates can never enter the table.',
  'Querying & Analytics':
    'SELECT queries act like spreadsheet pivot tables on steroids: WHERE removes unwanted rows early, GROUP BY buckets remaining rows by category, HAVING filters summary buckets, and ORDER BY + LIMIT deliver crisp ranked pages.',
  'Relational Joins & Subqueries':
    'JOINs stitch split tables back together at query time like matching invoice receipts to customer profiles via customer_id, while subqueries let one question’s answer feed straight into a parent question.',
  'Integrity & Optimization':
    'A database index works just like a textbook index at the back of a book: instead of reading all 1,000 pages (full table scan), MySQL jumps straight to the exact page via a B-Tree lookup in milliseconds.',
  'Database Objects & Performance':
    'Views, stored routines, and query plans act like saved reusable report lenses and engine diagnostics—keeping complex SQL clean while EXPLAIN reveals exactly how fast MySQL executes each step.',
  'Reliability & Schema Design':
    'Transactions guarantee all-or-nothing updates (like debiting Account A and crediting Account B together), while Normalization guarantees every piece of truth lives in exactly one table.',
  'React Foundations':
    'React builds UIs like LEGO bricks: you design small reusable components (Header, Card, Button), and when data changes, React swaps only the bricks whose text or state changed rather than rebuilding the whole page.',
  'Components & Data Flow':
    'Props flow downward like water from parent to child (read-only settings), while State acts like each component’s private whiteboard that triggers a fresh screen paint whenever updated.',
  'Hooks & Lifecycle':
    'Hooks plug memory (useState), external side effects (useEffect), and direct DOM handles (useRef) directly into clean JavaScript functions without bulky class boilerplate.',
  'Routing & Forms':
    'Client-side routing swaps visible pages instantly inside the browser without white screen reloads, while controlled forms keep every keystroke synced in React state for instant validation.',
  'Backend Connectivity':
    'React and Spring Boot talk over HTTP using JSON envelopes: React sends requests with fetch/Axios (plus Bearer tokens) and turns loading, error, and data states into responsive UI.',
  'Architecture & Production':
    'Context and state libraries share global data like user authentication across distant components without passing props through ten middlemen.',
  'Full-Stack Integration':
    'Full-stack integration connects browser forms directly to Spring Boot validation, CORS security headers, and MySQL persistence—creating one cohesive end-to-end product.',
  'Web Development Fundamentals':
    'HTML provides the skeleton structure of a webpage, CSS styles the layout and look, JavaScript adds interactive behavior, and HTTP/JSON carries messages safely between browser and Java backend.',
};

function explainJavaLine(trimmed: string, topicTitle: string): string {
  if (trimmed.startsWith('package ')) {
    const pkg = trimmed.replace('package ', '').replace(';', '').trim();
    return `Declares that this class belongs to the "${pkg}" package folder so Java organizes namespaces cleanly and avoids class name collisions.`;
  }
  if (trimmed.startsWith('import ')) {
    const imp = trimmed.replace('import ', '').replace(';', '').trim();
    if (imp.includes('java.util')) {
      return `Imports utility classes from "${imp}" (such as List, ArrayList, Map, Set, Iterator, Arrays, or Scanner) so we can use them without writing full package paths.`;
    }
    if (imp.includes('java.sql')) {
      return `Imports standard JDBC interfaces from "${imp}" (Connection, PreparedStatement, ResultSet, SQLException) for relational database communication.`;
    }
    if (imp.includes('springframework')) {
      return `Imports Spring Framework / Spring Boot annotation or helper "${imp}" to wire web endpoints, dependency injection, or persistence cleanly.`;
    }
    if (imp.includes('junit') || imp.includes('mockito') || imp.includes('Assertions')) {
      return `Imports unit-testing and assertion utilities from "${imp}" to verify expected behavior automatically.`;
    }
    return `Imports external classes/packages from "${imp}" into this file.`;
  }

  if (trimmed.startsWith('//')) {
    const commentBody = trimmed.replace(/^\/\/\s*/, '');
    return `Inline developer note / specification: ${commentBody}`;
  }

  if (trimmed.startsWith('@')) {
    const anno = trimmed.split('(')[0];
    if (anno === '@RestController') {
      return `Marks this class as a Spring REST controller—meaning every handler method automatically serializes return objects directly into HTTP JSON responses.`;
    }
    if (anno === '@RequestMapping' || anno === '@GetMapping' || anno === '@PostMapping' || anno === '@PutMapping' || anno === '@DeleteMapping') {
      return `Maps incoming HTTP requests (${trimmed}) to the Java handler method directly below it.`;
    }
    if (anno === '@Service') {
      return `Registers this class as a Spring Service bean holding business logic so Controllers can receive it via Dependency Injection.`;
    }
    if (anno === '@Repository') {
      return `Marks this component as a Data Access bean and translates database-specific errors into Spring’s consistent exception hierarchy.`;
    }
    if (anno === '@Entity') {
      return `Tells JPA/Hibernate that this class represents a database table and each object instance maps to one row.`;
    }
    if (anno === '@Table') {
      return `Explicitly binds this JPA entity class to the specified relational table name in SQL (${trimmed}).`;
    }
    if (anno === '@Id') {
      return `Marks this field as the Primary Key column uniquely identifying each row in the database table.`;
    }
    if (anno === '@GeneratedValue') {
      return `Instructs Hibernate/MySQL to automatically generate sequential primary key IDs when inserting new records.`;
    }
    if (anno === '@Transactional') {
      return `Wraps this method in a database transaction: all SQL writes commit together on success, or automatically roll back if any RuntimeException occurs.`;
    }
    if (anno === '@Valid') {
      return `Triggers Bean Validation rules (@NotBlank, @Min, @Email) on incoming request DTO fields before entering method logic.`;
    }
    if (anno === '@Override') {
      return `Tells the compiler we intentionally override a parent/interface method—catching signature typos at compile time.`;
    }
    if (anno === '@FunctionalInterface') {
      return `Enforces that this interface contains exactly one abstract method so callers can implement it concisely using a Lambda expression.`;
    }
    if (anno === '@Test') {
      return `Marks this method as an executable JUnit 5 test case run automatically by Maven/IntelliJ.`;
    }
    if (anno === '@Mock' || anno === '@InjectMocks' || anno === '@ExtendWith') {
      return `Configures Mockito dependency mocking (${trimmed}) so business logic can be tested fast in isolation without hitting a real database.`;
    }
    return `Applies Java/Framework annotation "${trimmed}" to attach metadata or runtime behavior to the element below.`;
  }

  if (/^(public\s+)?(abstract\s+|final\s+)?class\s+/.test(trimmed)) {
    const match = trimmed.match(/class\s+([A-Za-z0-9_]+)/);
    const clsName = match ? match[1] : 'this class';
    if (trimmed.includes(' extends ')) {
      return `Defines class "${clsName}" as a subclass inheriting fields and non-private methods from its parent class ("extends").`;
    }
    if (trimmed.includes(' implements ')) {
      return `Defines class "${clsName}" and promises the compiler it will provide implementations for the listed interface contract ("implements").`;
    }
    return `Declares class "${clsName}"—the main Java blueprint containing variables and methods. When public, the filename must be "${clsName}.java".`;
  }

  if (/^(public\s+)?interface\s+/.test(trimmed)) {
    const match = trimmed.match(/interface\s+([A-Za-z0-9_]+)/);
    return `Defines interface "${match?.[1] ?? ''}"—a contract specifying method signatures or JPA capabilities without tying callers to one concrete class.`;
  }

  if (/^(public\s+)?record\s+/.test(trimmed)) {
    const match = trimmed.match(/record\s+([A-Za-z0-9_]+)\s*\(([^)]*)\)/);
    return `Declares immutable Java record "${match?.[1] ?? 'Record'}" (${match?.[2] ?? ''}), automatically generating constructor, accessor methods, equals(), hashCode(), and toString().`;
  }

  if (/^(public\s+)?enum\s+/.test(trimmed)) {
    const match = trimmed.match(/enum\s+([A-Za-z0-9_]+)/);
    return `Defines fixed type-safe constants inside enum "${match?.[1] ?? 'Enum'}", preventing invalid arbitrary strings.`;
  }

  if (trimmed.includes('public static void main(')) {
    return `Program entry point invoked by the JVM when running this class. "public" lets the JVM see it, "static" runs it without creating an object first, and "String[] args" receives optional command-line inputs.`;
  }

  if (trimmed.startsWith('System.out.printf(')) {
    return `Prints formatted output using placeholders (%d whole numbers, %.2f decimals, %s strings, %n newline) without messy "+" string joins.`;
  }
  if (trimmed.startsWith('System.out.println(') || trimmed.startsWith('System.out.print(')) {
    const inside = trimmed.replace(/^System\.out\.print(ln)?\(/, '').replace(/\);?$/, '');
    return `Outputs "${inside}" to the standard console so we can observe runtime values clearly.`;
  }

  if (trimmed.startsWith('try (')) {
    return `Starts a try-with-resources block that opens AutoCloseable resources (Connection, PreparedStatement, Scanner, or streams) and guarantees they close automatically when exiting.`;
  }
  if (trimmed.startsWith('try {')) {
    return `Starts a protected try block to monitor code that might throw a runtime or checked exception.`;
  }
  if (trimmed.startsWith('catch (') || trimmed.startsWith('} catch (')) {
    const ex = trimmed.match(/catch\s*\(([^)]+)\)/)?.[1] ?? 'Exception';
    return `Catches "${ex}" if thrown inside the try block so the program handles errors gracefully instead of crashing.`;
  }
  if (trimmed.startsWith('finally') || trimmed.startsWith('} finally')) {
    return `Runs guaranteed cleanup logic regardless of whether try succeeded or threw an exception.`;
  }

  if (trimmed.startsWith('for (')) {
    if (trimmed.includes(':') && !trimmed.includes(';')) {
      const inside = trimmed.match(/for\s*\(([^)]+)\)/)?.[1] ?? '';
      return `Enhanced for-each loop (${inside}): visits every element one by one without risking index out-of-bounds errors.`;
    }
    const header = trimmed.match(/for\s*\(([^)]+)\)/)?.[1] ?? '';
    return `Standard counted loop (${header}): sets starting value, checks continue condition before each turn, and updates the counter after each iteration.`;
  }
  if (trimmed.startsWith('while (')) {
    const cond = trimmed.match(/while\s*\(([^)]+)\)/)?.[1] ?? 'condition';
    return `Repeats the loop body continuously as long as (${cond}) evaluates to true.`;
  }
  if (trimmed.startsWith('if (') || trimmed.startsWith('} else if (')) {
    const cond = trimmed.match(/if\s*\((.+)\)\s*\{?$/)?.[1] ?? 'condition';
    return `Decision branch: evaluates whether (${cond}) is true before executing the block inside.`;
  }
  if (trimmed.startsWith('else') || trimmed.startsWith('} else')) {
    return `Fallback branch executed only when all preceding if / else-if conditions evaluated to false.`;
  }
  if (trimmed.includes('switch (')) {
    const target = trimmed.match(/switch\s*\(([^)]+)\)/)?.[1] ?? 'expression';
    return `Matches the value of "${target}" cleanly against multiple constant cases.`;
  }
  if (trimmed.startsWith('case ') || trimmed.startsWith('default ->') || trimmed.startsWith('default:')) {
    return `Switch branch (${trimmed}) returning or running specific logic when the switch input matches this case.`;
  }

  if (trimmed.startsWith('throw ')) {
    return `Explicitly raises an exception (${trimmed.replace('throw ', '').replace(';', '')}) to halt invalid execution and notify the caller/handler.`;
  }
  if (trimmed.startsWith('return ')) {
    const val = trimmed.replace('return ', '').replace(';', '').trim();
    return `Sends the computed result (${val}) back to whoever called this method and exits the method immediately.`;
  }

  if (trimmed.includes('DriverManager.getConnection')) {
    return `Opens a live TCP database connection using the JDBC URL, database username, and credentials.`;
  }
  if (trimmed.includes('prepareStatement(')) {
    return `Pre-compiles a parameterized SQL statement containing "?" placeholders—the industry safeguard against SQL injection attacks.`;
  }
  if (trimmed.includes('.setString(') || trimmed.includes('.setInt(') || trimmed.includes('.setLong(') || trimmed.includes('.setDouble(')) {
    return `Safely binds a typed Java value into a "?" SQL placeholder by parameter position (${trimmed}).`;
  }
  if (trimmed.includes('executeQuery(')) {
    return `Sends a read-only SELECT query to MySQL and captures matching rows inside a ResultSet cursor.`;
  }
  if (trimmed.includes('executeUpdate(')) {
    return `Executes an INSERT, UPDATE, or DELETE SQL statement and returns the number of affected rows.`;
  }
  if (trimmed.includes('.stream()')) {
    return `Converts the collection into a functional Java Stream pipeline so elements can be filtered, transformed, or aggregated declaratively.`;
  }
  if (trimmed.includes('.filter(') || trimmed.includes('.map(') || trimmed.includes('.toList()') || trimmed.includes('.collect(')) {
    return `Stream pipeline stage (${trimmed}): processes items lazily in memory and gathers matching transformed results.`;
  }
  if (trimmed.includes('assertEquals') || trimmed.includes('assertTrue') || trimmed.includes('assertThrows') || trimmed.includes('when(') || trimmed.includes('verify(')) {
    return `Automated test verification (${trimmed}): asserts that actual method behavior or mocked interaction matches expectations.`;
  }

  // Variable declaration / constructor call / method declaration
  const varDecl = trimmed.match(/^(?:(?:private|protected|public|static|final)\s+)*([A-Za-z0-9_<>\[\],\s?]+)\s+([A-Za-z0-9_]+)\s*=\s*(.+);$/);
  if (varDecl) {
    const [, typeName, varName, expr] = varDecl;
    const isNew = expr.trim().startsWith('new ');
    const isStatic = trimmed.includes('static ');
    const isFinal = trimmed.includes('final ');
    const scopeNote = isStatic
      ? ' (static: shared once at the class level)'
      : isFinal
      ? ' (final: locked after first assignment)'
      : '';
    return isNew
      ? `Allocates a new "${typeName.trim()}" object in Heap memory via "${expr.replace(';', '')}" and stores its reference in "${varName}"${scopeNote}.`
      : `Declares variable "${varName}" of type "${typeName.trim()}" and initializes it to ${expr.replace(';', '')}${scopeNote}.`;
  }

  const fieldDecl = trimmed.match(/^(private|protected|public)\s+(?:static\s+)?(?:final\s+)?([A-Za-z0-9_<>\[\]]+)\s+([A-Za-z0-9_]+);$/);
  if (fieldDecl) {
    const [, vis, typeName, name] = fieldDecl;
    return `Declares "${vis}" field "${name}" of type "${typeName}" on the class so each instance (or entity row) stores this state safely.`;
  }

  const methodHeader = trimmed.match(/^(public|protected|private)\s+(static\s+)?([A-Za-z0-9_<>\[\]]+)\s+([A-Za-z0-9_]+)\s*\(([^)]*)\)/);
  if (methodHeader) {
    const [, vis, isStatic, ret, name, params] = methodHeader;
    return `Defines "${vis}"${isStatic ? ' static' : ''} method "${name}(${params})" returning "${ret}"—encapsulating a reusable unit of ${topicTitle} logic.`;
  }

  if (trimmed.includes('->')) {
    return `Lambda expression (${trimmed}) implementing a functional interface inline without writing an anonymous class.`;
  }

  if (trimmed.includes('(') && trimmed.endsWith(';')) {
    return `Calls statement/method "${trimmed.replace(/;$/, '')}" to execute the next step in the program flow.`;
  }

  return `Executes step "${trimmed}" as part of the ${topicTitle} example.`;
}

function explainSqlLine(trimmed: string, topicTitle: string): string {
  const upper = trimmed.toUpperCase();
  if (trimmed.startsWith('--')) {
    return `SQL explanation comment: ${trimmed.replace(/^--\s*/, '')}`;
  }
  if (upper.startsWith('SHOW ')) {
    return `Inspects server/database metadata (${trimmed.replace(/;$/, '')}) in the MySQL session.`;
  }
  if (upper.startsWith('USE ')) {
    return `Switches the active MySQL session to database "${trimmed.slice(4).replace(/;$/, '').trim()}" so subsequent table commands run inside it.`;
  }
  if (upper.startsWith('CREATE DATABASE')) {
    return `Creates a new relational schema database (${trimmed}) with Unicode-safe utf8mb4 encoding for emojis and global text.`;
  }
  if (upper.startsWith('CREATE TABLE')) {
    const tbl = trimmed.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([A-Za-z0-9_]+)/i)?.[1] ?? 'table';
    return `Defines a new relational table named "${tbl}" along with its typed columns and integrity rules.`;
  }
  if (upper.startsWith('CREATE INDEX') || upper.startsWith('CREATE UNIQUE INDEX')) {
    return `Builds a B-Tree index structure (${trimmed}) so MySQL locates matching rows in milliseconds instead of scanning every row.`;
  }
  if (upper.startsWith('ALTER TABLE')) {
    return `Modifies an existing table schema (${trimmed})—such as adding columns, indexes, or foreign key constraints.`;
  }
  if (upper.startsWith('INSERT INTO')) {
    const tbl = trimmed.match(/INSERT\s+INTO\s+([A-Za-z0-9_]+)/i)?.[1] ?? 'table';
    return `Begins inserting new record(s) into table "${tbl}" specifying exact target columns.`;
  }
  if (upper.startsWith('VALUES') || trimmed.startsWith("('") || /^\(\d/.test(trimmed)) {
    return `Supplies a row tuple of column values (${trimmed.replace(/[,;]$/, '')}) matching the listed INSERT columns in order.`;
  }
  if (upper.startsWith('UPDATE ')) {
    return `Targets table "${trimmed.slice(7).trim()}" to modify existing column values.`;
  }
  if (upper.startsWith('SET ')) {
    return `Assigns new column values (${trimmed.slice(4).replace(/;$/, '')}) for rows matching the WHERE condition.`;
  }
  if (upper.startsWith('DELETE FROM')) {
    return `Prepares to remove rows from "${trimmed.slice(12).trim()}" (must be paired with WHERE so other rows stay safe).`;
  }
  if (upper.startsWith('SELECT ')) {
    return `Projects the requested columns, expressions, or aggregate summaries (${trimmed.slice(7).replace(/;$/, '')}) in the output result set.`;
  }
  if (upper.startsWith('UNION')) {
    return `Combines rows returned from the previous SELECT query with the next SELECT result set.`;
  }
  if (upper.startsWith('FROM ')) {
    return `Specifies the primary source table (${trimmed.slice(5).replace(/;$/, '')}) from which MySQL reads rows first.`;
  }
  if (upper.includes(' JOIN ')) {
    return `Links an additional table (${trimmed}) so columns from both related tables appear side by side using a matching key condition.`;
  }
  if (upper.startsWith('ON ')) {
    return `Defines the join matching rule (${trimmed.slice(3)}) connecting the foreign key column to the parent primary key.`;
  }
  if (upper.startsWith('WHERE ')) {
    return `Filters individual rows BEFORE grouping—keeping only records where (${trimmed.slice(6).replace(/;$/, '')}) is true.`;
  }
  if (upper.startsWith('GROUP BY ')) {
    return `Groups matching rows into summary buckets sharing identical values in (${trimmed.slice(9).replace(/;$/, '')}) so aggregates like COUNT/SUM run per group.`;
  }
  if (upper.startsWith('HAVING ')) {
    return `Filters aggregated groups AFTER GROUP BY (used instead of WHERE when checking COUNT(), SUM(), or AVG()).`;
  }
  if (upper.startsWith('ORDER BY ')) {
    return `Sorts the final rows by (${trimmed.slice(9).replace(/;$/, '')}) in ASC (low-to-high) or DESC (high-to-low) order.`;
  }
  if (upper.startsWith('LIMIT ')) {
    return `Restricts how many rows return (${trimmed.replace(/;$/, '')}), which is essential for fast API pagination.`;
  }
  if (upper.startsWith('START TRANSACTION')) {
    return `Begins an atomic ACID transaction block—changes stay isolated until COMMIT or cancel cleanly on ROLLBACK.`;
  }
  if (upper.startsWith('COMMIT')) {
    return `Permanently saves all writes performed since START TRANSACTION to disk.`;
  }
  if (upper.startsWith('ROLLBACK')) {
    return `Reverts every uncommitted change made inside the active transaction back to its clean prior state.`;
  }
  if (upper.startsWith('EXPLAIN')) {
    return `Asks MySQL’s Query Optimizer to reveal whether it uses an Index lookup or a slow full-table scan without running heavy side effects.`;
  }
  if (upper.includes('PRIMARY KEY') || upper.includes('FOREIGN KEY') || upper.includes('NOT NULL') || upper.includes('REFERENCES')) {
    return `Column/constraint rule (${trimmed.replace(/,$/, '')}): enforces strict data integrity inside the table schema.`;
  }
  return `SQL clause "${trimmed.replace(/;$/, '')}" implementing ${topicTitle}.`;
}

function explainTsxLine(trimmed: string, topicTitle: string): string {
  if (trimmed.startsWith('import ')) {
    return `Imports React hooks, types, or UI helpers (${trimmed.replace('import ', '').replace(';', '')}) into this component module.`;
  }
  if (trimmed.startsWith('//')) {
    return `Code note: ${trimmed.replace(/^\/\/\s*/, '')}`;
  }
  if (/^(export\s+)?(default\s+)?function\s+/.test(trimmed)) {
    const fnName = trimmed.match(/function\s+([A-Za-z0-9_]+)/)?.[1] ?? 'Component';
    return `Defines React functional component "${fnName}" accepting typed props and returning declarative JSX UI.`;
  }
  if (trimmed.startsWith('interface ') || trimmed.startsWith('type ')) {
    return `Defines a TypeScript contract (${trimmed.replace('{', '').trim()}) catching missing or mistyped props at compile time.`;
  }
  if (trimmed.includes('useState(') || trimmed.includes('useState<')) {
    const varName = trimmed.match(/const\s+\[([^,\]]+)/)?.[1] ?? 'state';
    return `Creates reactive component state "${varName}" paired with its setter function—updating it triggers React to re-render the UI cleanly.`;
  }
  if (trimmed.includes('useEffect(')) {
    return `Registers a side effect (such as fetching Spring Boot API data or managing timers/subscriptions) controlled by its dependency array.`;
  }
  if (trimmed.includes('useRef(') || trimmed.includes('useMemo(') || trimmed.includes('useContext(') || trimmed.includes('useNavigate(')) {
    return `Calls React Hook "${trimmed.replace(/;$/, '')}" to access persistent refs, memoized values, shared context, or router navigation.`;
  }
  if (trimmed.includes('preventDefault()')) {
    return `Stops the browser’s default full-page form reload so React handles submission asynchronously via JavaScript/JSON.`;
  }
  if (trimmed.includes('fetch(') || trimmed.includes('axios.')) {
    return `Sends an asynchronous HTTP request to the backend REST API and awaits the JSON payload.`;
  }
  if (trimmed.startsWith('return (')) {
    return `Begins returning the JSX UI tree describing what should appear on screen for the current props and state.`;
  }
  if (trimmed.includes('.map(')) {
    return `Loops over an array with .map() to render a dynamic list of JSX elements, keyed by a unique ID.`;
  }
  if (trimmed.startsWith('<')) {
    return `Renders JSX element "${trimmed}" binding attributes, Tailwind classes, or event handlers directly to UI output.`;
  }
  if (trimmed.includes('set') && trimmed.includes('(') && trimmed.endsWith(';')) {
    return `Updates React state (${trimmed.replace(/;$/, '')}) so the UI reflects the new status immediately.`;
  }
  return `Executes statement "${trimmed}" for ${topicTitle}.`;
}

export function buildCompleteCodeLineNotes(
  code: string,
  language: 'java' | 'sql' | 'tsx',
  topicTitle: string,
  authoredHints: { line: string; meaning: string }[] = []
): { line: string; meaning: string }[] {
  const rawLines = code.split('\n');
  const results: { line: string; meaning: string }[] = [];

  for (const raw of rawLines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (trimmed === '{' || trimmed === '}' || trimmed === '});' || trimmed === ');' || trimmed === ');' || trimmed === ');') {
      continue;
    }

    // Check if an author provided an exact/custom meaning for this line
    const normalizedTrim = trimmed.replace(/\s+/g, ' ');
    const matchedHint = authoredHints.find((h) => {
      const hl = h.line.trim().replace(/\s+/g, ' ');
      if (!hl || hl.startsWith('Expected ->')) return false;
      return normalizedTrim.includes(hl) || hl.includes(normalizedTrim);
    });

    if (matchedHint && matchedHint.meaning.length > 25 && !matchedHint.meaning.includes('Core step executing') && !matchedHint.meaning.includes('Entry declaration for')) {
      results.push({ line: trimmed, meaning: matchedHint.meaning });
      continue;
    }

    const explained =
      language === 'sql'
        ? explainSqlLine(trimmed, topicTitle)
        : language === 'tsx'
        ? explainTsxLine(trimmed, topicTitle)
        : explainJavaLine(trimmed, topicTitle);

    results.push({ line: trimmed, meaning: explained });
  }

  return results;
}

function parseSyntaxBreakdown(syntax: string, topicTitle: string, lang: 'java' | 'sql' | 'tsx'): SyntaxPartNote[] {
  const lines = syntax
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return [{ part: topicTitle, explanation: `Standard ${lang.toUpperCase()} structure used in real projects.` }];
  }

  return lines.map((part) => {
    const explanation =
      lang === 'sql'
        ? explainSqlLine(part, topicTitle)
        : lang === 'tsx'
        ? explainTsxLine(part, topicTitle)
        : explainJavaLine(part, topicTitle);
    return { part, explanation };
  });
}

function buildHowItWorksSteps(topic: TopicItem): { stage: string; detail: string }[] {
  if (topic.codeLanguage === 'sql') {
    return [
      {
        stage: '1. Parse & Validate Schema',
        detail: `MySQL parses the SQL keywords and verifies that every referenced table, column name, and data type in "${topic.title}" matches the database catalog.`,
      },
      {
        stage: '2. Build Execution Plan & Pick Indexes',
        detail:
          'The InnoDB Query Optimizer decides whether to jump directly via a Primary/Secondary B-Tree index or scan rows sequentially, applying WHERE filters as early as possible.',
      },
      {
        stage: '3. Execute Joins, Grouping, or Writes Safely',
        detail:
          'Matching rows are joined across foreign keys or grouped into aggregate buckets. If writing (INSERT/UPDATE/DELETE), InnoDB acquires row-level locks inside the active transaction.',
      },
      {
        stage: '4. Sort, Slice & Return Result Set',
        detail:
          'ORDER BY sorts the output, LIMIT slices the requested page, and MySQL returns either tabular result rows or an affected-row confirmation count back to Java/JDBC.',
      },
    ];
  }

  if (topic.codeLanguage === 'tsx') {
    return [
      {
        stage: '1. Define Props, State & Contract Types',
        detail: `TypeScript checks the component inputs and local state shapes for "${topic.title}" before the code ever reaches the browser.`,
      },
      {
        stage: '2. Render Declarative JSX Output',
        detail:
          'React calls your component function with the current props and state, turning JSX tags and expressions into a lightweight Virtual DOM tree.',
      },
      {
        stage: '3. Handle User Events or Backend API Calls',
        detail:
          'When a user clicks, types, or submits a form, handlers call e.preventDefault(), talk to Spring Boot REST endpoints via JSON, and trigger state setters.',
      },
      {
        stage: '4. Reconcile & Update Only Changed DOM',
        detail:
          'React diffs the updated Virtual DOM against the previous snapshot and patches only the exact browser elements that changed—keeping UI fast and responsive.',
      },
    ];
  }

  if (topic.courseSlug === 'advanced-java') {
    return [
      {
        stage: '1. Dependency Injection & Configuration Wiring',
        detail: `At startup, Spring Boot / JVM loads configuration (application.properties, DataSource pools, annotations) and wires required components cleanly into "${topic.title}".`,
      },
      {
        stage: '2. Request / Method Invocation & Validation',
        detail:
          'Incoming HTTP payloads or method calls are mapped, bound to Java DTOs/parameters, and validated before core business rules run.',
      },
      {
        stage: '3. Business Processing & Database Execution',
        detail:
          'Service logic coordinates transactions (@Transactional) and communicates with MySQL via parameterized JDBC PreparedStatements or Spring Data JPA.',
      },
      {
        stage: '4. Structured Response & Error Handling',
        detail:
          'Results serialize cleanly into JSON ResponseEntity objects or typed return values, while exceptions route to predictable handlers without leaking stack internals.',
      },
    ];
  }

  // Core Java default
  return [
    {
      stage: '1. Compilation (javac -> Bytecode)',
      detail: `When you save and compile "${topic.title}", javac verifies every data type, semicolon, and method signature—catching bugs before the program even starts.`,
    },
    {
      stage: '2. JVM Class Loading & Memory Allocation',
      detail:
        'The JVM loads the compiled .class bytecode, stores static metadata in the Method Area, local variables in per-thread Stack frames, and objects inside the Heap.',
    },
    {
      stage: '3. Sequential, Conditional, or Loop Execution',
      detail:
        'Starting at main(), the Execution Engine evaluates expressions line by line—branching on conditions, iterating loops, or dispatching polymorphic methods at runtime.',
    },
    {
      stage: '4. Output & Automatic Garbage Collection',
      detail:
        'Final values print cleanly to the console (or return to callers), and unreferenced Heap objects are reclaimed automatically by the JVM Garbage Collector.',
    },
  ];
}

function splitTheoryPoints(topic: TopicItem): string[] {
  const sentences = topic.detailedTheory
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);

  if (sentences.length >= 2) return sentences;
  return [
    topic.detailedTheory,
    topic.beginnerExplanation,
    `In real projects, "${topic.title}" works closely with ${topic.moduleTitle} patterns to keep code clean, predictable, and easy to debug.`,
  ];
}

export function buildDetailedStudyGuide(topic: TopicItem): DetailedStudyGuide {
  const lang: 'java' | 'sql' | 'tsx' =
    topic.codeLanguage === 'sql' ? 'sql' : topic.codeLanguage === 'tsx' ? 'tsx' : 'java';

  const lineNotes = buildCompleteCodeLineNotes(
    topic.codeExample,
    lang,
    topic.title,
    topic.lineByLine
  ).map((item, idx) => ({
    lineNumber: idx + 1,
    line: item.line,
    meaning: item.meaning,
  }));

  const analogy =
    MODULE_ANALOGIES[topic.moduleTitle] ??
    `Think of "${topic.title}" as a dedicated building block inside ${topic.moduleTitle}: learn the core rule once, test it with small inputs in the runner, and reuse the pattern across full-stack features.`;

  const firstMistake = topic.commonMistakes[0] ?? 'skipping input/edge-case validation';

  const outputTrace = `When this program executes from top to bottom, the console/database produces:\n"${topic.expectedOutput}"\nLook closely at how each step in the walkthrough feeds into that output—try editing one input value in the Interactive Code Window above and re-running to see the result update live.`;

  return {
    whatItIs: `${topic.introduction} Put simply: ${topic.beginnerExplanation}`,
    whyWeNeedIt: `Without "${topic.title}", developers often fall into fragile workarounds such as ${firstMistake.charAt(0).toLowerCase() + firstMistake.slice(1)} Learning this concept gives you clean, predictable control over ${topic.moduleTitle}.`,
    realLifeAnalogy: analogy,
    theoryPoints: splitTheoryPoints(topic),
    howItWorksSteps: buildHowItWorksSteps(topic),
    syntaxBreakdown: parseSyntaxBreakdown(topic.syntax, topic.title, lang),
    completeLineByLine: lineNotes,
    outputTrace,
    whenToUse: `Reach for "${topic.title}" whenever your feature needs reliable ${topic.moduleTitle.toLowerCase()} behavior without repetitive boilerplate. Combine it with small unit checks or console dry runs to confirm every boundary case.`,
    industryUsage: topic.realWorldExample,
  };
}
