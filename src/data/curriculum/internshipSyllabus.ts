export type BatchTrackId = 'track-a' | 'track-b' | 'track-c' | 'track-d';

export interface BatchTrackOption {
  id: BatchTrackId;
  code: 'Track A' | 'Track B' | 'Track C' | 'Track D';
  audience: string;
  startingPhase: string;
  paceGuidance: string;
  dailyFocus: string;
  recommendedWeekSplit: string;
}

export interface InternshipPhaseTopicLink {
  label: string;
  path: string;
}

export interface InternshipPhase {
  phaseNumber: number;
  title: string;
  duration: string;
  badgeNote: string;
  objective: string;
  topics: InternshipPhaseTopicLink[];
  industrialPracticalTitle: string;
  industrialAssignments: string[];
  practicePath: string;
  practiceLabel: string;
}

export interface DailyMethodologySlot {
  activity: string;
  minutes: number;
  purpose: string;
}

export interface EvaluationWeightItem {
  category: string;
  weightPct: number;
  focus: string;
}

export interface InternshipDeliverable {
  id: string;
  label: string;
  target: string;
}

export const INTERNSHIP_OVERVIEW = {
  title: 'Java Full Stack Developer Internship',
  subtitle: 'Industry-Oriented 12-Week Curriculum',
  duration: '12 Weeks',
  level: 'Beginner to Job-Ready',
  approach: '70% Practical',
  outcome: 'Live Project',
  techStack: [
    'Java',
    'OOP',
    'SQL',
    'JDBC',
    'Spring Boot',
    'Hibernate',
    'REST API',
    'HTML',
    'CSS',
    'JavaScript',
    'Git',
    'GitHub',
    'Postman',
    'Maven',
  ],
};

export const BATCH_TRACKS: BatchTrackOption[] = [
  {
    id: 'track-a',
    code: 'Track A',
    audience: 'College Students (Zero Prior Java)',
    startingPhase: 'Start at Phase 1 (Week 1, Day 1)',
    paceGuidance:
      'Spend full Weeks 1–2 on JVM basics, loops, arrays, and dry-run logic before introducing classes and OOP.',
    dailyFocus: 'Heavy live coding walkthroughs + 5 Phase-1 real-life billing/salary/ATM programs.',
    recommendedWeekSplit: 'Weeks 1–4 Core Java & OOP · Weeks 5–7 SQL/JDBC/Web · Weeks 8–12 Spring Boot & Capstone',
  },
  {
    id: 'track-b',
    code: 'Track B',
    audience: 'CS Students (Know Basic Programming)',
    startingPhase: 'Fast-start Phase 1 -> Deep Phase 2 OOP',
    paceGuidance:
      'Compress syntax basics into 4 days and invest extra hours into Polymorphism, Collections internals, and 30+ SQL queries.',
    dailyFocus: 'Focus on memory tracing, clean method decomposition, and relational DB normalization.',
    recommendedWeekSplit: 'Weeks 1–3 Java & Collections · Weeks 4–6 SQL/JDBC/Web · Weeks 7–12 Spring Boot, Testing & Capstone',
  },
  {
    id: 'track-c',
    code: 'Track C',
    audience: 'Core Java Ready (Industry Accelerator)',
    startingPhase: 'Quick Phase 3 Recap -> Phase 4–10 Focus',
    paceGuidance:
      'Audit Streams, Lambdas, and SQL Joins in Week 1–2, then build Spring Boot REST APIs, JPA, JUnit 5, Docker, and a larger Capstone.',
    dailyFocus: 'DTO separation, Hibernate N+1 optimization, JWT security, Mockito tests, and Postman automation.',
    recommendedWeekSplit: 'Weeks 1–2 Modern Java & SQL · Weeks 3–8 Spring Boot/JPA/React · Weeks 9–12 Engineering Tools & Capstone',
  },
  {
    id: 'track-d',
    code: 'Track D',
    audience: 'Mixed Engineering Batch (Core + Stretch)',
    startingPhase: 'Unified Phase 1 Baseline + Stretch Tasks',
    paceGuidance:
      'Run a structured 4-hour daily lab where beginners complete core tasks while faster students tackle bonus Edge-Case & Stream refactors.',
    dailyFocus: 'Peer code reviews during the final 15-minute stand-up keep both groups aligned.',
    recommendedWeekSplit: 'Standard 12-Week Schedule with Core vs. Stretch assignment tiers in every phase',
  },
];

export const INTERNSHIP_PHASES: InternshipPhase[] = [
  {
    phaseNumber: 1,
    title: 'Programming Foundation and Core Java',
    duration: 'Week 1–2',
    badgeNote: 'Logic & Fundamentals',
    objective: 'Develop programming logic and understand how Java applications compile and execute on the JVM.',
    topics: [
      { label: 'JDK, JRE & JVM (Environment Setup)', path: '/learn/core-java/jdk-jre-and-jvm' },
      { label: 'Variables & Data Types', path: '/learn/core-java/variables' },
      { label: 'Operators & Type Casting', path: '/learn/core-java/operators' },
      { label: 'If-Else & Switch Statements', path: '/learn/core-java/conditional-statements' },
      { label: 'Loops & Pattern Building', path: '/learn/core-java/loops' },
      { label: 'Arrays & Strings', path: '/learn/core-java/arrays' },
      { label: 'Methods (Reusable Logic)', path: '/learn/core-java/methods' },
      { label: 'Classes & Objects', path: '/learn/core-java/classes-and-objects' },
    ],
    industrialPracticalTitle: 'Banking, Billing & Employee Salary Console Programs',
    industrialAssignments: [
      'Employee salary calculation (Basic + HRA + DA - PF)',
      'Slab-based electricity bill generation',
      'ATM simulation with switch-case menu',
      'Student result processing & grade evaluation',
      'Inventory quantity calculation & reorder alert',
    ],
    practicePath: '/learn?tab=assignments',
    practiceLabel: 'Open Phase 1 Assignments in Runner',
  },
  {
    phaseNumber: 2,
    title: 'Object-Oriented Programming (OOP)',
    duration: 'Week 3',
    badgeNote: 'Core Java Pillar',
    objective: 'Master all 12 object-oriented design principles used in enterprise Java applications.',
    topics: [
      { label: 'Classes, Objects & Constructors', path: '/learn/core-java/constructors' },
      { label: 'Inheritance & Method Overriding', path: '/learn/core-java/inheritance' },
      { label: 'Polymorphism (Overloading & Dispatch)', path: '/learn/core-java/polymorphism' },
      { label: 'Encapsulation', path: '/learn/core-java/encapsulation' },
      { label: 'Abstraction', path: '/learn/core-java/abstraction' },
      { label: 'Interfaces', path: '/learn/core-java/interfaces' },
      { label: 'Packages & Access Modifiers', path: '/learn/core-java/access-modifiers' },
      { label: 'Static and Final Keywords', path: '/learn/core-java/static-and-final-keywords' },
    ],
    industrialPracticalTitle: 'Employee Management Mini Application (Developer, Manager, HR)',
    industrialAssignments: [
      'Design abstract Employee parent with Developer, Manager, and HR subclasses',
      'Override calculateBonus() polymorphically inside an Employee[] payroll runner',
      'Enforce encapsulation and package-level visibility boundaries',
    ],
    practicePath: '/learn?tab=assignments',
    practiceLabel: 'Run OOP Employee App',
  },
  {
    phaseNumber: 3,
    title: 'Java Collections, Exception Handling & Modern Java',
    duration: 'Week 4',
    badgeNote: 'Java 8+ & Data Structures',
    objective: 'Process in-memory datasets cleanly with Collections, Custom Exceptions, Streams, Optional, and java.time.',
    topics: [
      { label: 'Exception Handling & Custom Exceptions', path: '/learn/core-java/exception-handling' },
      { label: 'Collections Framework (List, Set, Map)', path: '/learn/core-java/list-set-and-map' },
      { label: 'Iterator, Comparable & Comparator', path: '/learn/core-java/iterator-comparable-and-comparator' },
      { label: 'Generics', path: '/learn/core-java/generics' },
      { label: 'Lambda Expressions & Functional Interfaces', path: '/learn/core-java/lambda-expressions' },
      { label: 'Stream API', path: '/learn/core-java/stream-api' },
      { label: 'Optional Class', path: '/learn/core-java/optional-class' },
      { label: 'Date and Time API (java.time)', path: '/learn/core-java/date-and-time-api' },
    ],
    industrialPracticalTitle: 'Collections Pipeline & Custom Domain Exception Suite',
    industrialAssignments: [
      'Employee records management using ArrayList, HashMap, and Comparator',
      'Product filtering and sorting by price and stock',
      'Duplicate record removal using HashSet / LinkedHashSet',
      'Employee salary filtering using Stream API',
      'Custom exception for insufficient bank balance',
    ],
    practicePath: '/learn?tab=assignments',
    practiceLabel: 'Practice Collections & Streams',
  },
  {
    phaseNumber: 4,
    title: 'Database Engineering and MySQL',
    duration: 'Week 5',
    badgeNote: 'Essential Industry Skill',
    objective: 'Model normalized relational schemas and write fast, analytical SQL queries for business data.',
    topics: [
      { label: 'Database & RDBMS Fundamentals', path: '/learn/sql/dbms-and-rdbms' },
      { label: 'CREATE, INSERT, UPDATE, DELETE, SELECT', path: '/learn/sql/ddl-dml-dql-dcl-and-tcl' },
      { label: 'WHERE, ORDER BY, GROUP BY & Aggregates', path: '/learn/sql/group-by' },
      { label: 'Primary Keys, Foreign Keys & Constraints', path: '/learn/sql/foreign-key' },
      { label: 'Joins (INNER, LEFT, RIGHT)', path: '/learn/sql/joins' },
      { label: 'Subqueries', path: '/learn/sql/subqueries' },
      { label: 'Normalization (1NF, 2NF, 3NF)', path: '/learn/sql/normalization' },
      { label: 'Indexes & ACID Transactions', path: '/learn/sql/indexes' },
    ],
    industrialPracticalTitle: 'Employee Management DB (5 Tables + 30+ SQL Queries)',
    industrialAssignments: [
      'Create normalized tables: Employee, Department, Designation, Salary, Attendance',
      'Write and execute 30+ analytical SQL queries covering Joins, Aggregates, Subqueries, and Transactions',
    ],
    practicePath: '/learn/sql',
    practiceLabel: 'Open SQL & MySQL Track',
  },
  {
    phaseNumber: 5,
    title: 'JDBC and Database Integration',
    duration: 'Week 6',
    badgeNote: 'Java <-> MySQL Bridge',
    objective: 'Connect Java directly to MySQL safely without SQL injection, connection leaks, or partial commits.',
    topics: [
      { label: 'JDBC Architecture & Drivers', path: '/learn/advanced-java/jdbc-architecture' },
      { label: 'Connection Management & try-with-resources', path: '/learn/advanced-java/database-connectivity' },
      { label: 'Statement, PreparedStatement & CRUD', path: '/learn/advanced-java/jdbc-crud-operations' },
      { label: 'Transactions & Batch Processing', path: '/learn/advanced-java/jdbc-transactions-and-batch-processing' },
    ],
    industrialPracticalTitle: 'Console-Based Employee Management System (Java + JDBC + MySQL)',
    industrialAssignments: [
      'Implement DAO CRUD operations with parameterized PreparedStatement',
      'Add atomic batch employee onboarding with commit() and rollback()',
    ],
    practicePath: '/learn/advanced-java/jdbc-transactions-and-batch-processing',
    practiceLabel: 'Study JDBC Transactions',
  },
  {
    phaseNumber: 6,
    title: 'Web Development Fundamentals',
    duration: 'Week 7',
    badgeNote: 'Frontend & HTTP Basics',
    objective: 'Understand how browsers, HTML5 forms, JavaScript, JSON, and REST over HTTP/HTTPS talk to Java servers.',
    topics: [
      { label: 'HTML5, CSS3 & Semantic Forms', path: '/learn/react-js/html5-css3-and-semantic-forms' },
      { label: 'JavaScript ES6+, DOM & JSON', path: '/learn/react-js/javascript-es6-dom-and-json' },
      { label: 'HTTP, HTTPS & Client-Server REST', path: '/learn/react-js/http-https-and-client-server-rest' },
      { label: 'Employee Registration Frontend Lab', path: '/learn/react-js/employee-registration-frontend-lab' },
      { label: 'React Components, Hooks & Axios', path: '/learn/react-js/axios' },
    ],
    industrialPracticalTitle: 'Interactive Employee Registration Frontend',
    industrialAssignments: [
      'Build a validated employee registration UI with HTML5 constraints and JSON preview',
      'Trace HTTP Request Headers, Status Codes (200/201/400/401), and REST responses',
    ],
    practicePath: '/learn/react-js',
    practiceLabel: 'Open Web & React Track',
  },
  {
    phaseNumber: 7,
    title: 'Spring Boot and REST API Development',
    duration: 'Week 8–9',
    badgeNote: 'Core Industry Specialization',
    objective: 'Architect production layered Spring Boot microservices with clean REST contracts, DTOs, validation, and error handling.',
    topics: [
      { label: 'IoC & Dependency Injection', path: '/learn/advanced-java/dependency-injection' },
      { label: 'Spring Boot Architecture & Initializr', path: '/learn/advanced-java/spring-boot' },
      { label: 'Spring MVC & REST Controllers', path: '/learn/advanced-java/spring-mvc' },
      { label: 'REST Endpoints (GET/POST/PUT/DELETE)', path: '/learn/advanced-java/rest-api' },
      { label: 'DTOs, Bean Validation & @RestControllerAdvice', path: '/learn/advanced-java/dtos-bean-validation-and-exception-handling' },
      { label: 'Spring Security & JWT Auth', path: '/learn/advanced-java/jwt-authentication' },
    ],
    industrialPracticalTitle: 'Employee REST API with Complete CRUD & Validation',
    industrialAssignments: [
      'Build Controller -> Service -> Repository -> Entity layered Employee REST API',
      'Enforce @Valid DTO constraints, @PathVariable/@RequestParam, ResponseEntity, and global exception JSON',
    ],
    practicePath: '/learn/advanced-java/spring-boot',
    practiceLabel: 'Open Spring Boot Chapters',
  },
  {
    phaseNumber: 8,
    title: 'Hibernate and Spring Data JPA',
    duration: 'Week 10',
    badgeNote: 'ORM & Relational Mapping',
    objective: 'Map Java object graphs cleanly to MySQL tables with Hibernate relationships, JPQL, and Pageable pagination.',
    topics: [
      { label: 'ORM & Hibernate Architecture', path: '/learn/advanced-java/hibernate' },
      { label: 'Entity Mapping (@Entity & @Id)', path: '/learn/advanced-java/entity-mapping' },
      { label: 'Spring Data JpaRepository & Derived Queries', path: '/learn/advanced-java/spring-data-jpa' },
      { label: 'JPA Relationships (1:1, 1:N, N:1, N:N) & Pagination', path: '/learn/advanced-java/jpa-relationships-and-pagination' },
    ],
    industrialPracticalTitle: 'Employee & Department Management API (Spring Boot + JPA + MySQL)',
    industrialAssignments: [
      'Wire @ManyToOne / @OneToMany between Employee and Department',
      'Implement paginated search, JPQL JOIN FETCH queries, and sorting',
    ],
    practicePath: '/learn/advanced-java/jpa-relationships-and-pagination',
    practiceLabel: 'Study JPA Relationships',
  },
  {
    phaseNumber: 9,
    title: 'Industry Tools and Software Engineering',
    duration: 'Week 11',
    badgeNote: 'Company Readiness',
    objective: 'Operate like a professional engineer using Git branches, Maven, Postman, JUnit 5, Mockito, Swagger, Docker, and Agile Scrum.',
    topics: [
      { label: 'Git, GitHub & Apache Maven', path: '/learn/advanced-java/git-github-and-apache-maven' },
      { label: 'Postman, Swagger OpenAPI & SLF4J Logging', path: '/learn/advanced-java/postman-swagger-openapi-and-logging' },
      { label: 'JUnit 5, Mockito & Docker Basics', path: '/learn/advanced-java/junit-5-mockito-and-docker-basics' },
      { label: 'SDLC, Agile Scrum, Code Reviews & Debugging', path: '/learn/advanced-java/sdlc-agile-scrum-and-debugging' },
    ],
    industrialPracticalTitle: 'Full Engineering Workflow: Tests + Swagger + Postman + Docker',
    industrialAssignments: [
      'Write JUnit 5 + Mockito service tests and run mvn clean test',
      'Document REST endpoints in Swagger / Postman collection and containerize with Dockerfile',
      'Practice daily Agile stand-ups, peer code reviews, and stack-trace debugging in IntelliJ IDEA',
    ],
    practicePath: '/learn/advanced-java/git-github-and-apache-maven',
    practiceLabel: 'Open Engineering Tools Track',
  },
  {
    phaseNumber: 10,
    title: 'Final Industry Capstone Project',
    duration: 'Week 12',
    badgeNote: 'Live Portfolio Project',
    objective: 'Ship one complete, documented, database-backed Java Full Stack web application in teams or individually.',
    topics: [
      { label: 'Project 1: Employee Management System', path: '/projects/employee-management-system' },
      { label: 'Project 2: E-Commerce Management System', path: '/projects/e-commerce-application' },
      { label: 'Project 3: Hospital Management System', path: '/projects/hospital-management-system' },
      { label: 'Bonus Projects: Student MS, Quiz App, Job Portal, LMS', path: '/projects' },
    ],
    industrialPracticalTitle: 'End-to-End Capstone Build + Live Technical Demonstration',
    industrialAssignments: [
      'Complete MySQL schema -> Spring Boot REST + JWT -> React UI -> Postman verification',
      'Present project architecture, live CRUD demo, and handle technical Q&A viva',
    ],
    practicePath: '/projects/employee-management-system',
    practiceLabel: 'Launch DevSpace Project Builder',
  },
];

export const DAILY_METHODOLOGY: DailyMethodologySlot[] = [
  {
    activity: 'Concept Explanation',
    minutes: 45,
    purpose: 'Explain why the concept exists, real production usage, and memory/SQL behavior in plain language.',
  },
  {
    activity: 'Live Coding by Trainer',
    minutes: 45,
    purpose: 'Build an example live from an empty file in IntelliJ IDEA, explaining debugging and common errors.',
  },
  {
    activity: 'Student Hands-On Coding',
    minutes: 90,
    purpose: 'Students solve 3–5 focused coding exercises independently inside the Java Runner or IntelliJ.',
  },
  {
    activity: 'Industrial Assignment',
    minutes: 45,
    purpose: 'Apply the day’s concept to a realistic business scenario (Payroll, Billing, Inventory, or API endpoint).',
  },
  {
    activity: 'Code Review & Doubt Solving',
    minutes: 15,
    purpose: 'Review student solutions for readability, edge-case validation, and stack-trace troubleshooting.',
  },
];

export const EVALUATION_RUBRIC: EvaluationWeightItem[] = [
  { category: 'Programming Assignments', weightPct: 15, focus: 'Clean logic, edge-case checks, and dry-run clarity' },
  { category: 'SQL & Database Practical', weightPct: 10, focus: '30+ queries, 3NF schema, Joins, and Transactions' },
  { category: 'Core Java Practical', weightPct: 15, focus: 'OOP hierarchy, Custom Exceptions, Collections & Streams' },
  { category: 'Spring Boot API Development', weightPct: 20, focus: 'Layered CRUD APIs, Validation, JPA, and JWT Security' },
  { category: 'Git & Testing Practical', weightPct: 10, focus: 'Clean commits, Postman collection, JUnit 5 & Mockito' },
  { category: 'Final Industry Project', weightPct: 20, focus: 'Working full-stack app connected end-to-end with MySQL' },
  { category: 'Technical Presentation & Viva', weightPct: 10, focus: 'Explaining architecture decisions and live debugging' },
];

export const INDUSTRY_READY_HABITS: string[] = [
  'Writing readable, cleanly formatted, and maintainable code',
  'Reading and understanding existing codebase written by teammates',
  'Debugging errors independently and reading Java stack traces top-to-bottom',
  'Validating every user input on both frontend forms and backend DTOs',
  'Refactoring duplicated logic into reusable methods and services',
  'Understanding basic application security, password hashing (BCrypt), and JWT auth',
  'Working smoothly with Swagger / Postman API documentation',
  'Communicating technical blockers clearly and explaining architecture in interviews',
];

export const TRAINER_RECOMMENDATIONS: { title: string; detail: string }[] = [
  {
    title: '1. Practice Every Concept with 3–5 Coding Exercises',
    detail: 'Avoid pure slide theory. Every chapter in JavaMastery pairs plain notes with runnable labs and assignments.',
  },
  {
    title: '2. Build Core Mastery Before Spring Boot',
    detail: 'Finish OOP, Collections, SQL, and JDBC fundamentals first so Spring Boot annotations make logical sense.',
  },
  {
    title: '3. Graduate with Real Engineering Artifacts, Not Just a Certificate',
    detail: 'Every intern submits a GitHub repository, Postman collection, architecture documentation, and live project demo.',
  },
];

export const FINAL_DELIVERABLES: InternshipDeliverable[] = [
  { id: 'deliv-50-java', label: '50+ Java programming exercises solved', target: 'Phases 1–3' },
  { id: 'deliv-30-sql', label: '30+ SQL queries executed on Employee DB', target: 'Phase 4' },
  { id: 'deliv-2-mini', label: '2 Core Java mini-projects (Payroll/ATM & OOP Hierarchy)', target: 'Phases 1–2' },
  { id: 'deliv-1-jdbc', label: '1 Console JDBC + MySQL project', target: 'Phase 5' },
  { id: 'deliv-1-spring', label: '1 Spring Boot + JPA REST API project', target: 'Phases 7–8' },
  { id: 'deliv-github', label: 'Clean GitHub repository with feature branches & .gitignore', target: 'Phase 9' },
  { id: 'deliv-postman', label: 'Exported Postman API test collection', target: 'Phase 9' },
  { id: 'deliv-docs', label: 'Project report, ER diagram & API documentation', target: 'Phase 10' },
  { id: 'deliv-demo', label: 'Final live technical presentation & viva completed', target: 'Week 12' },
];
