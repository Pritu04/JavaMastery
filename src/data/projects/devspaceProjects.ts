import type { DevSpaceProject, ProjectFile, ProjectStep } from '../../types/domain.ts';
import { buildProjectInterviewQuestions } from '../interview/projectInterviewQuestions.ts';

interface ProjectMeta {
  id: string;
  slug: string;
  number: number;
  title: string;
  tagline: string;
  problemStatement: string;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  estimatedHours: number;
  xpReward: number;
  pkg: string;
  tableName: string;
  entityName: string;
  endpoint: string;
  codeLabel: string;
  titleLabel: string;
  categoryLabel: string;
  sampleCode: string;
  sampleTitle: string;
  sampleCategory: string;
  functionalRequirements: string[];
  nonFunctionalRequirements: string[];
  erEntities: { name: string; columns: string[]; relations: string }[];
}

const PROJECT_METAS: ProjectMeta[] = [
  {
    id: 'proj-1',
    slug: 'student-management-system',
    number: 1,
    title: 'Student Management System',
    tagline: 'Full-stack campus registry with search, pagination, JWT auth, and Admin CRUD',
    problemStatement:
      'Universities struggle with fragmented spreadsheets for enrollment, department tracking, and student records. Build a centralized Spring Boot 3.4 + MySQL 8 + React 19 portal.',
    difficulty: 'BEGINNER',
    estimatedHours: 14,
    xpReward: 500,
    pkg: 'studentms',
    tableName: 'students',
    entityName: 'Student',
    endpoint: '/api/students',
    codeLabel: 'Roll Number',
    titleLabel: 'Full Name',
    categoryLabel: 'Department',
    sampleCode: 'CS2026-014',
    sampleTitle: 'Aanya Verma',
    sampleCategory: 'Computer Science',
    functionalRequirements: [
      'Student and Admin registration plus stateless JWT login',
      'Add, update, delete, and view student records',
      'Server-side search by name or roll number with Pageable pagination',
      'Role-guarded Admin actions (@PreAuthorize("hasRole(\'ADMIN\')"))',
    ],
    nonFunctionalRequirements: [
      'BCrypt password hashing (cost 12) stored in users table',
      'P95 paginated query latency under 50ms via B-Tree indexes',
      'Responsive React form validation and loading/error states',
    ],
    erEntities: [
      { name: 'users', columns: ['id PK', 'email UNIQUE', 'password_hash', 'role'], relations: 'Authenticates admins & students' },
      { name: 'students', columns: ['id PK', 'reference_code UNIQUE', 'title', 'category', 'status_label'], relations: 'Indexed campus records' },
      { name: 'departments', columns: ['id PK', 'code UNIQUE', 'name'], relations: 'Logical department grouping' },
    ],
  },
  {
    id: 'proj-2',
    slug: 'employee-management-system',
    number: 2,
    title: 'Employee Management System',
    tagline: 'HR directory with department hierarchy, RBAC permissions, and employee search',
    problemStatement:
      'Growing tech companies need an auditable employee portal tracking departments, designations, and role-based HR access without spreadsheet errors.',
    difficulty: 'BEGINNER',
    estimatedHours: 16,
    xpReward: 550,
    pkg: 'employeems',
    tableName: 'employees',
    entityName: 'Employee',
    endpoint: '/api/employees',
    codeLabel: 'Employee Code',
    titleLabel: 'Employee Name',
    categoryLabel: 'Department / Role',
    sampleCode: 'EMP-409',
    sampleTitle: 'Rohan Kulkarni',
    sampleCategory: 'Platform Engineering',
    functionalRequirements: [
      'Employee registration, login, and stateless JWT role-based deletes',
      'Employee CRUD with unique employee code validation',
      'Department management, filtering, and multi-field keyword search with pagination',
      'MySQL persistence with auditable creation timestamps and uniform API error responses',
    ],
    nonFunctionalRequirements: [
      'Sensitive fields protected via DTO projections (no entity leaks)',
      'Stateless JWT authentication with @PreAuthorize guards',
      'Paginated listing preventing full-table memory spikes',
    ],
    erEntities: [
      { name: 'users', columns: ['id PK', 'email UNIQUE', 'password_hash', 'role'], relations: 'HR_ADMIN & EMPLOYEE logins' },
      { name: 'employees', columns: ['id PK', 'reference_code UNIQUE', 'title', 'category', 'status_label'], relations: 'Core employee directory' },
      { name: 'audit_logs', columns: ['id PK', 'actor_email', 'action', 'created_at'], relations: 'Tracks HR mutations' },
    ],
  },
  {
    id: 'proj-3',
    slug: 'online-quiz-application',
    number: 3,
    title: 'Online Quiz Application',
    tagline: 'Timed assessment platform with server-side grading, history, and global leaderboard',
    problemStatement:
      'Online assessments often leak answer keys in frontend JSON or allow client-side score tampering. Build an authoritative Spring Boot quiz engine.',
    difficulty: 'INTERMEDIATE',
    estimatedHours: 18,
    xpReward: 600,
    pkg: 'quizapp',
    tableName: 'quizzes',
    entityName: 'Quiz',
    endpoint: '/api/quizzes',
    codeLabel: 'Quiz Code',
    titleLabel: 'Quiz Title',
    categoryLabel: 'Topic Track',
    sampleCode: 'QZ-JPA-101',
    sampleTitle: 'Spring Data JPA Mastery',
    sampleCategory: 'Advanced Java',
    functionalRequirements: [
      'Separate Admin and Student JWT authentication flows',
      'Admin quiz bank CRUD with topic tags and difficulty status',
      'Paginated quiz catalog without exposing grading secrets early',
      'Server-side validation and ranked attempt tracking',
    ],
    nonFunctionalRequirements: [
      'Transactional attempt persistence (@Transactional)',
      'Strict DTO separation hiding internal database structure',
      'Indexed quiz lookup query under 30ms',
    ],
    erEntities: [
      { name: 'users', columns: ['id PK', 'email UNIQUE', 'password_hash', 'role'], relations: 'Tracks hosts & students' },
      { name: 'quizzes', columns: ['id PK', 'reference_code UNIQUE', 'title', 'category', 'status_label'], relations: '1:N with quiz_attempts' },
      { name: 'quiz_attempts', columns: ['id PK', 'user_id FK', 'quiz_id FK', 'score'], relations: 'Stores graded scores' },
    ],
  },
  {
    id: 'proj-4',
    slug: 'e-commerce-application',
    number: 4,
    title: 'E-Commerce Application',
    tagline: 'Product catalog, persistent cart, atomic stock checkout, and order management',
    problemStatement:
      'Online storefronts must prevent overselling inventory under concurrent requests while keeping product discovery fast and authenticated.',
    difficulty: 'ADVANCED',
    estimatedHours: 24,
    xpReward: 750,
    pkg: 'ecommerce',
    tableName: 'products',
    entityName: 'Product',
    endpoint: '/api/products',
    codeLabel: 'Product SKU',
    titleLabel: 'Product Name',
    categoryLabel: 'Catalog Category',
    sampleCode: 'MECH-KB-01',
    sampleTitle: 'Keychron Developer Edition',
    sampleCategory: 'Hardware',
    functionalRequirements: [
      'Customer and Store Admin JWT registration & login',
      'Product & Category management with server-side search and pagination',
      'Cart and Order APIs with atomic stock validation and checkout',
      'Validated payloads, database relationships, and uniform JSON error responses',
    ],
    nonFunctionalRequirements: [
      'Atomic transactional mutations (@Transactional)',
      'Unique SKU index preventing duplicate catalog entries',
      'CORS-secured React SPA <-> Spring Boot REST communication',
    ],
    erEntities: [
      { name: 'users', columns: ['id PK', 'email UNIQUE', 'password_hash', 'role'], relations: 'Customers & store admins' },
      { name: 'products', columns: ['id PK', 'reference_code UNIQUE', 'title', 'category', 'status_label'], relations: '1:N with order_items' },
      { name: 'orders', columns: ['id PK', 'user_id FK', 'status', 'total_amount'], relations: 'Tracks order lifecycle' },
    ],
  },
  {
    id: 'proj-5',
    slug: 'job-portal',
    number: 5,
    title: 'Job Portal',
    tagline: 'Two-sided hiring platform with candidate/recruiter roles, search, and tracking',
    problemStatement:
      'Connect engineering graduates and recruiters with structured job filtering, authenticated posting workflows, and real-time status pipelines.',
    difficulty: 'ADVANCED',
    estimatedHours: 22,
    xpReward: 700,
    pkg: 'jobportal',
    tableName: 'job_postings',
    entityName: 'JobPosting',
    endpoint: '/api/jobs',
    codeLabel: 'Job Requisition ID',
    titleLabel: 'Role Title',
    categoryLabel: 'Company & Location',
    sampleCode: 'JOB-2026-21',
    sampleTitle: 'Junior Java Full-Stack Engineer',
    sampleCategory: 'CloudScale Labs · Hybrid',
    functionalRequirements: [
      'Dual Candidate and Recruiter/Admin JWT authentication',
      'Create, search, update, and close job requisitions',
      'Keyword + category job discovery with Pageable responses',
      'Role-protected administration endpoints',
    ],
    nonFunctionalRequirements: [
      'Strict DTO input validation with Jakarta Bean Validation',
      'Unique job requisition code constraint at DB level',
      'Clean separation of React UI state and Spring REST services',
    ],
    erEntities: [
      { name: 'users', columns: ['id PK', 'email UNIQUE', 'password_hash', 'role'], relations: 'Candidates & recruiters' },
      { name: 'job_postings', columns: ['id PK', 'reference_code UNIQUE', 'title', 'category', 'status_label'], relations: '1:N with applications' },
      { name: 'applications', columns: ['id PK', 'job_id FK', 'user_id FK', 'status'], relations: 'UNIQUE(job_id, user_id)' },
    ],
  },
  {
    id: 'proj-6',
    slug: 'learning-management-system',
    number: 6,
    title: 'Learning Management System',
    tagline: 'Course catalog, enrollment progress engine, assessments, and verified tracking',
    problemStatement:
      'Build a multi-instructor LMS managing structured courses, enrollment tracking, and verifiable completion records backed by MySQL 8.',
    difficulty: 'ADVANCED',
    estimatedHours: 26,
    xpReward: 800,
    pkg: 'lms',
    tableName: 'lms_courses',
    entityName: 'LmsCourse',
    endpoint: '/api/lms/courses',
    codeLabel: 'Course Code',
    titleLabel: 'Course Title',
    categoryLabel: 'Curriculum Track',
    sampleCode: 'LMS-SB-304',
    sampleTitle: 'Spring Boot Microservices',
    sampleCategory: 'Backend Architecture',
    functionalRequirements: [
      'Instructor/Admin and Student JWT login & registration',
      'Course authoring CRUD with code uniqueness validation',
      'Paginated catalog search across tracks and titles',
      'Role-guarded course removal and audit timestamps',
    ],
    nonFunctionalRequirements: [
      'Stateless JWT Bearer security on protected API routes',
      'Indexed course code and title search columns',
      'Production-ready Vite + Axios + Spring Boot 3.4 pipeline',
    ],
    erEntities: [
      { name: 'users', columns: ['id PK', 'email UNIQUE', 'password_hash', 'role'], relations: 'Instructors & learners' },
      { name: 'lms_courses', columns: ['id PK', 'reference_code UNIQUE', 'title', 'category', 'status_label'], relations: '1:N with enrollments' },
      { name: 'enrollments', columns: ['id PK', 'user_id FK', 'course_id FK', 'progress_pct'], relations: 'UNIQUE(user_id, course_id)' },
    ],
  },
  {
    id: 'proj-7',
    slug: 'hospital-management-system',
    number: 7,
    title: 'Hospital Management System',
    tagline: 'Patient registration, doctor scheduling, appointment booking, and clinical record APIs',
    problemStatement:
      'Clinics struggle with double-booked doctor slots and scattered patient histories. Build a centralized Spring Boot 3.4 + MySQL 8 + React 19 healthcare portal.',
    difficulty: 'INTERMEDIATE',
    estimatedHours: 22,
    xpReward: 700,
    pkg: 'hospitalms',
    tableName: 'patients',
    entityName: 'Patient',
    endpoint: '/api/patients',
    codeLabel: 'Patient UHID',
    titleLabel: 'Patient Full Name',
    categoryLabel: 'Department & Doctor',
    sampleCode: 'UHID-2026-084',
    sampleTitle: 'Meera Nair',
    sampleCategory: 'Cardiology · Dr. Mehta',
    functionalRequirements: [
      'Patient registration, login, and Hospital Admin / Doctor RBAC access',
      'Doctor management by medical specialization and active availability status',
      'Appointment booking and clinical patient records with conflict prevention',
      'Paginated REST APIs backed by relational MySQL foreign keys',
    ],
    nonFunctionalRequirements: [
      'Stateless JWT Bearer security protecting sensitive patient records',
      'Transactional appointment & patient record writes (@Transactional)',
      'Indexed UHID lookup and React validation for zero malformed bookings',
    ],
    erEntities: [
      { name: 'users', columns: ['id PK', 'email UNIQUE', 'password_hash', 'role'], relations: 'Doctors, staff & patients' },
      { name: 'patients', columns: ['id PK', 'reference_code UNIQUE', 'title', 'category', 'status_label'], relations: 'Core patient registry' },
      { name: 'appointments', columns: ['id PK', 'patient_id FK', 'doctor_id FK', 'slot_time'], relations: 'Prevents double booking' },
    ],
  },
];

const STEP_BLUEPRINTS: { phase: string; title: string }[] = [
  { phase: 'Discovery & Specs', title: 'Project Overview' },
  { phase: 'Discovery & Specs', title: 'Real-World Problem Statement' },
  { phase: 'Discovery & Specs', title: 'Requirements Gathering' },
  { phase: 'Discovery & Specs', title: 'Functional Requirements' },
  { phase: 'Discovery & Specs', title: 'Non-Functional Requirements' },
  { phase: 'Discovery & Specs', title: 'Technology Selection' },
  { phase: 'Environment & Architecture', title: 'Development Environment Setup' },
  { phase: 'Environment & Architecture', title: 'Architecture Design' },
  { phase: 'Environment & Architecture', title: 'Folder Structure' },
  { phase: 'Database Engineering', title: 'Database Design' },
  { phase: 'Database Engineering', title: 'ER Diagram' },
  { phase: 'Database Engineering', title: 'SQL Scripts' },
  { phase: 'Spring Boot Backend', title: 'Entity Classes' },
  { phase: 'Spring Boot Backend', title: 'Repository Layer' },
  { phase: 'Spring Boot Backend', title: 'Service Layer' },
  { phase: 'Spring Boot Backend', title: 'Controller Layer' },
  { phase: 'Spring Boot Backend', title: 'REST API Implementation' },
  { phase: 'Spring Boot Backend', title: 'DTOs' },
  { phase: 'Spring Boot Backend', title: 'Validation' },
  { phase: 'Spring Boot Backend', title: 'Exception Handling' },
  { phase: 'Security & Auth', title: 'Spring Security' },
  { phase: 'Security & Auth', title: 'JWT Authentication' },
  { phase: 'React Frontend', title: 'React Component Development' },
  { phase: 'React Frontend', title: 'React Routing' },
  { phase: 'React Frontend', title: 'API Integration' },
  { phase: 'React Frontend', title: 'CRUD Implementation' },
  { phase: 'React Frontend', title: 'Frontend and Backend Integration' },
  { phase: 'Quality & DevOps', title: 'Postman Testing' },
  { phase: 'Quality & DevOps', title: 'Unit Testing' },
  { phase: 'Quality & DevOps', title: 'Debugging' },
  { phase: 'Quality & DevOps', title: 'Git and GitHub Workflow' },
  { phase: 'Quality & DevOps', title: 'Deployment' },
  { phase: 'Quality & DevOps', title: 'Final Project Demonstration' },
];

function buildStepDetails(meta: ProjectMeta, stepNumber: number, stepTitle: string): {
  ideName: string;
  whereToCode: string;
  technologiesUsed: string[];
  whatBuilding: string;
  whyBuilding: string;
  howToDoIt: string[];
  files: ProjectFile[];
  codeExplanation: string;
  runCommand?: string;
  expectedOutput: string;
  apiExample?: string;
  dbResult?: string;
  testingGuide: string;
} {
  const e = meta.entityName;
  const eLow = e.charAt(0).toLowerCase() + e.slice(1);
  const p = meta.pkg;
  const dbName = `${p}_db`;

  switch (stepNumber) {
    case 1:
    case 2:
    case 3:
    case 4:
    case 5:
    case 6: {
      const docName =
        stepNumber === 1
          ? 'README.md'
          : stepNumber === 6
            ? 'docs/tech-stack.json'
            : `docs/${meta.slug}-specs.json`;
      const docContent =
        stepNumber === 1
          ? `{\n  "project": "${meta.title}",\n  "goal": "${meta.tagline}",\n  "backendPort": 8080,\n  "frontendPort": 5173,\n  "database": "MySQL 8 (${dbName})"\n}`
          : stepNumber === 6
            ? JSON.stringify(
                {
                  project: meta.title,
                  ideBackend: 'IntelliJ IDEA Community (or Spring Tool Suite)',
                  ideFrontend: 'Visual Studio Code (VS Code)',
                  ideDatabase: 'MySQL Workbench 8',
                  backend: ['Java 21 LTS', 'Spring Boot 3.4', 'Spring Data JPA', 'Spring Security + JJWT'],
                  frontend: ['React 19', 'TypeScript', 'Vite', 'Axios', 'Tailwind CSS'],
                  database: 'MySQL 8 InnoDB',
                },
                null,
                2
              )
            : JSON.stringify(
                {
                  project: meta.title,
                  step: stepTitle,
                  problemStatement: meta.problemStatement,
                  functionalRequirements: meta.functionalRequirements,
                  nonFunctionalRequirements: meta.nonFunctionalRequirements,
                },
                null,
                2
              );
      return {
        ideName: 'VS Code / Docs Workspace',
        whereToCode: `Create root project folder ${meta.slug}/ and open it in VS Code`,
        technologiesUsed: ['Markdown / JSON Specs', 'System Architecture', 'REST Contract Planning'],
        whatBuilding: `${stepTitle} blueprint for ${meta.title}.`,
        whyBuilding:
          'Before writing Java or React code, every engineer maps what the user does, which stack handles each layer, and how endpoints match database tables.',
        howToDoIt: [
          `Create an empty parent folder named ${meta.slug}/ with two subfolders: backend/ and frontend/.`,
          `Open ${meta.slug}/ in VS Code and create ${docName} to document ${stepTitle.toLowerCase()}.`,
          'Confirm every functional flow maps cleanly to a REST endpoint and MySQL table before starting coding.',
        ],
        files: [{ path: docName, language: 'json', content: docContent }],
        codeExplanation: `Captures ${stepTitle} inside ${docName} so your backend APIs and React UI stay aligned across all 33 steps.`,
        runCommand: `mkdir -p ${meta.slug}/backend ${meta.slug}/frontend ${meta.slug}/docs`,
        expectedOutput: `Workspace ready: ${meta.slug}/docs/, ${meta.slug}/backend/, ${meta.slug}/frontend/`,
        testingGuide: `Review ${docName} and verify all ${meta.functionalRequirements.length} core flows are covered.`,
      };
    }

    case 7:
      return {
        ideName: 'IntelliJ IDEA + VS Code + Terminal',
        whereToCode: `backend/pom.xml (IntelliJ IDEA) & frontend/package.json (VS Code)`,
        technologiesUsed: ['JDK 21', 'Apache Maven 3.9+', 'Node.js 20+', 'Spring Boot 3.4', 'React 19 + Vite'],
        whatBuilding: 'Complete Maven backend dependencies (pom.xml) and React Vite frontend setup (package.json).',
        whyBuilding:
          'IntelliJ IDEA reads pom.xml to download Spring Boot, JPA, Security, JWT, and MySQL drivers automatically, while VS Code uses package.json to install React, Axios, Router, and Tailwind.',
        howToDoIt: [
          'Install JDK 21, Node.js 20 LTS, MySQL 8, IntelliJ IDEA Community, and VS Code.',
          'Create backend/pom.xml with the XML below, then open the backend/ folder in IntelliJ IDEA (wait for Maven sync to finish).',
          'Create frontend/package.json, open frontend/ in VS Code terminal, and run npm install.',
        ],
        files: [
          {
            path: 'backend/pom.xml',
            language: 'xml',
            content: `<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.4.0</version>
  </parent>
  <groupId>com.javamastery</groupId>
  <artifactId>${p}</artifactId>
  <version>1.0.0</version>
  <properties>
    <java.version>21</java.version>
  </properties>
  <dependencies>
    <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-web</artifactId></dependency>
    <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-data-jpa</artifactId></dependency>
    <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-security</artifactId></dependency>
    <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-validation</artifactId></dependency>
    <dependency><groupId>com.mysql</groupId><artifactId>mysql-connector-j</artifactId><scope>runtime</scope></dependency>
    <dependency><groupId>io.jsonwebtoken</groupId><artifactId>jjwt-api</artifactId><version>0.12.6</version></dependency>
    <dependency><groupId>io.jsonwebtoken</groupId><artifactId>jjwt-impl</artifactId><version>0.12.6</version><scope>runtime</scope></dependency>
    <dependency><groupId>io.jsonwebtoken</groupId><artifactId>jjwt-jackson</artifactId><version>0.12.6</version><scope>runtime</scope></dependency>
    <dependency><groupId>org.projectlombok</groupId><artifactId>lombok</artifactId><optional>true</optional></dependency>
    <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-test</artifactId><scope>test</scope></dependency>
  </dependencies>
</project>`,
          },
          {
            path: 'frontend/package.json',
            language: 'json',
            content: JSON.stringify(
              {
                name: `${meta.slug}-frontend`,
                private: true,
                version: '1.0.0',
                type: 'module',
                scripts: {
                  dev: 'vite --port 5173',
                  build: 'tsc -b && vite build',
                  preview: 'vite preview',
                },
                dependencies: {
                  axios: '^1.7.9',
                  react: '^19.0.0',
                  'react-dom': '^19.0.0',
                  'react-router-dom': '^7.1.0',
                },
                devDependencies: {
                  '@tailwindcss/vite': '^4.0.0',
                  '@types/react': '^19.0.0',
                  '@types/react-dom': '^19.0.0',
                  tailwindcss: '^4.0.0',
                  typescript: '^5.7.0',
                  vite: '^6.0.0',
                },
              },
              null,
              2
            ),
          },
        ],
        codeExplanation:
          'pom.xml provisions Spring MVC, Spring Data JPA, Spring Security, Bean Validation, MySQL JDBC, and JJWT. package.json installs React 19, Axios, React Router, and Tailwind CSS v4.',
        runCommand: 'java -version && mvn -v && node -v && cd frontend && npm install',
        expectedOutput: 'openjdk version "21" | Apache Maven 3.9 | v20.x | added packages in frontend/node_modules',
        testingGuide: 'Confirm IntelliJ IDEA shows zero red Maven errors in the Maven panel and frontend/node_modules exists.',
      };

    case 8:
    case 9:
      return {
        ideName: 'IntelliJ IDEA (backend/) + VS Code (frontend/)',
        whereToCode: `backend/src/main/resources/application.yml & frontend/.env`,
        technologiesUsed: ['Spring Boot YAML Config', 'HikariCP', 'Vite Env Variables', '@SpringBootApplication'],
        whatBuilding: `${stepTitle}: Spring Boot application.yml, main Application entry class, and React .env connection URL.`,
        whyBuilding:
          'Spring Boot listens on port 8080 and connects to MySQL using environment variables, while React Vite runs on port 5173 and points Axios to http://localhost:8080/api.',
        howToDoIt: [
          'In IntelliJ IDEA, create backend/src/main/resources/application.yml.',
          `Create the Spring Boot entry class ${e}Application.java inside package com.javamastery.${p}.`,
          'In VS Code, create frontend/.env and add VITE_API_BASE_URL=http://localhost:8080/api (never commit real DB passwords to Git).',
        ],
        files: [
          {
            path: 'backend/src/main/resources/application.yml',
            language: 'yaml',
            content: `server:\n  port: 8080\n\nspring:\n  datasource:\n    url: jdbc:mysql://localhost:3306/${dbName}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC\n    username: \${DB_USERNAME:root}\n    password: \${DB_PASSWORD}\n  jpa:\n    hibernate:\n      ddl-auto: update\n    show-sql: true\n\napp:\n  jwt:\n    secret: \${JWT_SECRET}\n    expiration-ms: 86400000\n  cors:\n    allowed-origins: http://localhost:5173,http://localhost:3000`,
          },
          {
            path: `backend/src/main/java/com/javamastery/${p}/${e}Application.java`,
            language: 'java',
            content: `package com.javamastery.${p};\n\nimport org.springframework.boot.SpringApplication;\nimport org.springframework.boot.autoconfigure.SpringBootApplication;\n\n@SpringBootApplication\npublic class ${e}Application {\n    public static void main(String[] args) {\n        SpringApplication.run(${e}Application.class, args);\n    }\n}`,
          },
          {
            path: 'frontend/.env.example',
            language: 'env',
            content: `VITE_API_BASE_URL=http://localhost:8080/api`,
          },
        ],
        codeExplanation:
          'Binds Spring Boot to port 8080, configures MySQL + JPA, declares allowed frontend origins for CORS, and exposes the main @SpringBootApplication launcher.',
        runCommand: 'export DB_USERNAME=root DB_PASSWORD=your_mysql_password JWT_SECRET=change-this-32-char-secret-key-1234',
        expectedOutput: 'Environment variables exported & folder tree ready for backend + frontend.',
        testingGuide: 'Verify IntelliJ Run Configuration includes DB_PASSWORD and JWT_SECRET env vars.',
      };

    case 10:
    case 11:
    case 12:
      return {
        ideName: 'MySQL Workbench / MySQL 8 CLI',
        whereToCode: `backend/src/main/resources/db/schema_${meta.tableName}.sql`,
        technologiesUsed: ['MySQL 8', 'InnoDB Engine', 'B-Tree Indexes', 'SQL DDL + Seed Data'],
        whatBuilding: `Normalized MySQL 8 database (${dbName}), users auth table, ${meta.tableName} table, and starter rows.`,
        whyBuilding:
          'Creating the database and tables first lets you inspect real rows in MySQL Workbench and guarantees Spring Data JPA maps to clean, indexed columns.',
        howToDoIt: [
          'Open MySQL Workbench (or run mysql -u root -p in terminal).',
          `Copy schema_${meta.tableName}.sql and execute the entire script (Lightning bolt icon in Workbench).`,
          `Run SELECT * FROM ${dbName}.${meta.tableName}; to verify the seeded sample row appears.`,
        ],
        files: [
          {
            path: `backend/src/main/resources/db/schema_${meta.tableName}.sql`,
            language: 'sql',
            content: `CREATE DATABASE IF NOT EXISTS ${dbName}\n  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\nUSE ${dbName};\n\nCREATE TABLE IF NOT EXISTS users (\n  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n  full_name VARCHAR(120) NOT NULL,\n  email VARCHAR(160) NOT NULL UNIQUE,\n  password_hash VARCHAR(255) NOT NULL,\n  role VARCHAR(30) NOT NULL DEFAULT 'ROLE_STUDENT',\n  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP\n) ENGINE=InnoDB;\n\nCREATE TABLE IF NOT EXISTS ${meta.tableName} (\n  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n  reference_code VARCHAR(40) NOT NULL UNIQUE,\n  title VARCHAR(160) NOT NULL,\n  category VARCHAR(80) NOT NULL,\n  status_label VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',\n  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  INDEX idx_${meta.tableName}_title (title),\n  INDEX idx_${meta.tableName}_category (category)\n) ENGINE=InnoDB;\n\nINSERT IGNORE INTO ${meta.tableName} (reference_code, title, category, status_label)\nVALUES ('${meta.sampleCode}', '${meta.sampleTitle}', '${meta.sampleCategory}', 'ACTIVE');`,
          },
        ],
        codeExplanation:
          'Creates the InnoDB database with UTF-8MB4 encoding, users table for JWT login, main indexed domain table, and one initial seed record.',
        runCommand: `mysql -u root -p < backend/src/main/resources/db/schema_${meta.tableName}.sql`,
        expectedOutput: `Database ${dbName} created | Tables: users, ${meta.tableName} | 1 seed row inserted`,
        dbResult: `| id | reference_code | title | category | status_label |\n| 1 | ${meta.sampleCode} | ${meta.sampleTitle} | ${meta.sampleCategory} | ACTIVE |`,
        testingGuide: `In MySQL Workbench run: USE ${dbName}; SHOW TABLES; SELECT * FROM ${meta.tableName};`,
      };

    case 13:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/entity/`,
        technologiesUsed: ['Java 21', 'Jakarta Persistence (JPA)', 'Hibernate 6', 'Lombok'],
        whatBuilding: `JPA @Entity classes User.java and ${e}.java mapped directly to MySQL tables.`,
        whyBuilding:
          'Entities turn MySQL rows into type-safe Java objects so Hibernate generates parameterized SQL queries automatically.',
        howToDoIt: [
          `In IntelliJ IDEA, right-click com.javamastery.${p} -> New -> Package -> entity.`,
          `Create User.java and ${e}.java inside the entity package.`,
          'Ensure @Table(name = "...") matches the exact MySQL table names created in Step 12.',
        ],
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/entity/${e}.java`,
            language: 'java',
            content: `package com.javamastery.${p}.entity;\n\nimport jakarta.persistence.*;\nimport lombok.*;\nimport java.time.Instant;\n\n@Entity\n@Table(name = "${meta.tableName}")\n@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder\npublic class ${e} {\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n\n    @Column(name = "reference_code", nullable = false, unique = true, length = 40)\n    private String referenceCode;\n\n    @Column(nullable = false, length = 160)\n    private String title;\n\n    @Column(nullable = false, length = 80)\n    private String category;\n\n    @Column(name = "status_label", nullable = false, length = 40)\n    @Builder.Default\n    private String statusLabel = "ACTIVE";\n\n    @Column(name = "created_at", updatable = false)\n    @Builder.Default\n    private Instant createdAt = Instant.now();\n}`,
          },
          {
            path: `backend/src/main/java/com/javamastery/${p}/entity/User.java`,
            language: 'java',
            content: `package com.javamastery.${p}.entity;\n\nimport jakarta.persistence.*;\nimport lombok.*;\n\n@Entity\n@Table(name = "users")\n@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder\npublic class User {\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n\n    @Column(name = "full_name", nullable = false, length = 120)\n    private String fullName;\n\n    @Column(nullable = false, unique = true, length = 160)\n    private String email;\n\n    @Column(name = "password_hash", nullable = false)\n    private String passwordHash;\n\n    @Column(nullable = false, length = 30)\n    @Builder.Default\n    private String role = "ROLE_STUDENT";\n}`,
          },
        ],
        codeExplanation:
          'Maps Java fields to MySQL columns using @Entity, @Table, @Column constraints, and IDENTITY primary key generation.',
        expectedOutput: `Hibernate mapped User -> users and ${e} -> ${meta.tableName} cleanly.`,
        dbResult: `| id | reference_code | title | category |\n| 1 | ${meta.sampleCode} | ${meta.sampleTitle} | ${meta.sampleCategory} |`,
        testingGuide: 'Run the Spring Boot app from IntelliJ IDEA and confirm Hibernate starts without schema errors.',
      };

    case 14:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/repository/`,
        technologiesUsed: ['Spring Data JPA', 'JpaRepository', 'Pageable & Page'],
        whatBuilding: `${e}Repository.java and UserRepository.java for paginated search and authentication lookup.`,
        whyBuilding:
          'Spring Data JPA implements CRUD, sorting, and search SQL at runtime from method names—zero boilerplate JDBC code needed.',
        howToDoIt: [
          `Create package com.javamastery.${p}.repository in IntelliJ IDEA.`,
          `Add ${e}Repository.java extending JpaRepository<${e}, Long> with search support.`,
          'Add UserRepository.java with findByEmail(String email) for JWT login.',
        ],
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/repository/${e}Repository.java`,
            language: 'java',
            content: `package com.javamastery.${p}.repository;\n\nimport com.javamastery.${p}.entity.${e};\nimport org.springframework.data.domain.Page;\nimport org.springframework.data.domain.Pageable;\nimport org.springframework.data.jpa.repository.JpaRepository;\n\npublic interface ${e}Repository extends JpaRepository<${e}, Long> {\n    boolean existsByReferenceCode(String referenceCode);\n\n    Page<${e}> findByTitleContainingIgnoreCaseOrCategoryContainingIgnoreCase(\n        String title,\n        String category,\n        Pageable pageable\n    );\n}`,
          },
          {
            path: `backend/src/main/java/com/javamastery/${p}/repository/UserRepository.java`,
            language: 'java',
            content: `package com.javamastery.${p}.repository;\n\nimport com.javamastery.${p}.entity.User;\nimport org.springframework.data.jpa.repository.JpaRepository;\nimport java.util.Optional;\n\npublic interface UserRepository extends JpaRepository<User, Long> {\n    Optional<User> findByEmail(String email);\n    boolean existsByEmail(String email);\n}`,
          },
        ],
        codeExplanation:
          'Declares type-safe search queries returning Page<T> plus duplicate-check helpers used before saving new rows.',
        expectedOutput: `Spring registered proxy beans: ${e}Repository & UserRepository.`,
        testingGuide: 'Verify derived query names match exact Java property names (referenceCode, title, category).',
      };

    case 15:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/service/${e}Service.java`,
        technologiesUsed: ['Spring @Service', '@Transactional', 'Constructor Injection'],
        whatBuilding: `Transactional business layer ${e}Service.java handling search, create, update, and delete.`,
        whyBuilding:
          'Services isolate business validation and database transactions from HTTP controllers, keeping controllers thin and testable.',
        howToDoIt: [
          `Create package com.javamastery.${p}.service in IntelliJ IDEA.`,
          `Create ${e}Service.java implementing list(query, pageable), create(req), update(id, req), and delete(id).`,
          'Mark read queries @Transactional(readOnly = true) and write methods @Transactional.',
        ],
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/service/${e}Service.java`,
            language: 'java',
            content: `package com.javamastery.${p}.service;\n\nimport com.javamastery.${p}.dto.${e}Dto;\nimport com.javamastery.${p}.dto.${e}Request;\nimport com.javamastery.${p}.entity.${e};\nimport com.javamastery.${p}.repository.${e}Repository;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.data.domain.Page;\nimport org.springframework.data.domain.Pageable;\nimport org.springframework.stereotype.Service;\nimport org.springframework.transaction.annotation.Transactional;\n\n@Service\n@RequiredArgsConstructor\npublic class ${e}Service {\n    private final ${e}Repository repository;\n\n    @Transactional(readOnly = true)\n    public Page<${e}Dto> list(String q, Pageable pageable) {\n        if (q != null && !q.isBlank()) {\n            String term = q.trim();\n            return repository\n                .findByTitleContainingIgnoreCaseOrCategoryContainingIgnoreCase(term, term, pageable)\n                .map(${e}Dto::fromEntity);\n        }\n        return repository.findAll(pageable).map(${e}Dto::fromEntity);\n    }\n\n    @Transactional\n    public ${e}Dto create(${e}Request req) {\n        if (repository.existsByReferenceCode(req.referenceCode().trim())) {\n            throw new IllegalStateException("Duplicate code: " + req.referenceCode());\n        }\n        ${e} saved = repository.save(${e}.builder()\n            .referenceCode(req.referenceCode().trim())\n            .title(req.title().trim())\n            .category(req.category().trim())\n            .statusLabel(req.statusLabel() == null || req.statusLabel().isBlank() ? "ACTIVE" : req.statusLabel().trim())\n            .build());\n        return ${e}Dto.fromEntity(saved);\n    }\n\n    @Transactional\n    public ${e}Dto update(Long id, ${e}Request req) {\n        ${e} existing = repository.findById(id)\n            .orElseThrow(() -> new IllegalArgumentException("${e} not found: " + id));\n        existing.setTitle(req.title().trim());\n        existing.setCategory(req.category().trim());\n        if (req.statusLabel() != null && !req.statusLabel().isBlank()) {\n            existing.setStatusLabel(req.statusLabel().trim());\n        }\n        return ${e}Dto.fromEntity(repository.save(existing));\n    }\n\n    @Transactional\n    public void delete(Long id) {\n        if (!repository.existsById(id)) {\n            throw new IllegalArgumentException("${e} not found: " + id);\n        }\n        repository.deleteById(id);\n    }\n}`,
          },
        ],
        codeExplanation:
          'Enforces unique code checks before insert, converts entities into immutable DTOs, and wraps writes in ACID transactions.',
        expectedOutput: `${e}Service compiled and wired via constructor injection.`,
        testingGuide: 'Confirm create() throws IllegalStateException on duplicate codes so GlobalExceptionHandler returns HTTP 409/400.',
      };

    case 16:
    case 17:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/controller/`,
        technologiesUsed: ['Spring Web MVC', '@RestController', 'ResponseEntity', '@PreAuthorize'],
        whatBuilding: `${e}Controller.java (${meta.endpoint}) and AuthController.java (/api/auth/register, /api/auth/login).`,
        whyBuilding:
          'Controllers expose JSON HTTP endpoints that React calls via Axios. AuthController issues the JWT token required by protected routes.',
        howToDoIt: [
          `Create package com.javamastery.${p}.controller in IntelliJ IDEA.`,
          `Create ${e}Controller.java with GET, POST, PUT, and DELETE endpoints.`,
          'Create AuthController.java to register users with BCrypt passwords and return a signed JWT on login.',
        ],
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/controller/${e}Controller.java`,
            language: 'java',
            content: `package com.javamastery.${p}.controller;\n\nimport com.javamastery.${p}.dto.${e}Dto;\nimport com.javamastery.${p}.dto.${e}Request;\nimport com.javamastery.${p}.service.${e}Service;\nimport jakarta.validation.Valid;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.data.domain.Page;\nimport org.springframework.data.domain.Pageable;\nimport org.springframework.http.HttpStatus;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.security.access.prepost.PreAuthorize;\nimport org.springframework.web.bind.annotation.*;\n\n@RestController\n@RequestMapping("${meta.endpoint}")\n@RequiredArgsConstructor\npublic class ${e}Controller {\n    private final ${e}Service service;\n\n    @GetMapping\n    public ResponseEntity<Page<${e}Dto>> list(\n        @RequestParam(required = false) String q,\n        Pageable pageable\n    ) {\n        return ResponseEntity.ok(service.list(q, pageable));\n    }\n\n    @PostMapping\n    public ResponseEntity<${e}Dto> create(@Valid @RequestBody ${e}Request req) {\n        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req));\n    }\n\n    @PutMapping("/{id}")\n    public ResponseEntity<${e}Dto> update(@PathVariable Long id, @Valid @RequestBody ${e}Request req) {\n        return ResponseEntity.ok(service.update(id, req));\n    }\n\n    @DeleteMapping("/{id}")\n    @PreAuthorize("hasRole('ADMIN')")\n    public ResponseEntity<Void> delete(@PathVariable Long id) {\n        service.delete(id);\n        return ResponseEntity.noContent().build();\n    }\n}`,
          },
          {
            path: `backend/src/main/java/com/javamastery/${p}/controller/AuthController.java`,
            language: 'java',
            content: `package com.javamastery.${p}.controller;\n\nimport com.javamastery.${p}.dto.AuthDtos.*;\nimport com.javamastery.${p}.entity.User;\nimport com.javamastery.${p}.repository.UserRepository;\nimport com.javamastery.${p}.security.JwtService;\nimport jakarta.validation.Valid;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.http.HttpStatus;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.security.crypto.password.PasswordEncoder;\nimport org.springframework.web.bind.annotation.*;\n\n@RestController\n@RequestMapping("/api/auth")\n@RequiredArgsConstructor\npublic class AuthController {\n    private final UserRepository userRepository;\n    private final PasswordEncoder passwordEncoder;\n    private final JwtService jwtService;\n\n    @PostMapping("/register")\n    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {\n        if (userRepository.existsByEmail(req.email().trim().toLowerCase())) {\n            throw new IllegalStateException("Email already registered");\n        }\n        User user = userRepository.save(User.builder()\n            .fullName(req.fullName().trim())\n            .email(req.email().trim().toLowerCase())\n            .passwordHash(passwordEncoder.encode(req.password()))\n            .role("ROLE_STUDENT")\n            .build());\n        String token = jwtService.generateToken(user);\n        return ResponseEntity.status(HttpStatus.CREATED)\n            .body(new AuthResponse(token, user.getEmail(), user.getFullName(), user.getRole()));\n    }\n\n    @PostMapping("/login")\n    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req) {\n        User user = userRepository.findByEmail(req.email().trim().toLowerCase())\n            .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));\n        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {\n            throw new IllegalArgumentException("Invalid email or password");\n        }\n        String token = jwtService.generateToken(user);\n        return ResponseEntity.ok(new AuthResponse(token, user.getEmail(), user.getFullName(), user.getRole()));\n    }\n}`,
          },
        ],
        codeExplanation:
          'Exposes full REST CRUD at ' + meta.endpoint + ' plus /api/auth/register and /api/auth/login returning signed JWT payloads.',
        expectedOutput: `Mapped endpoints: GET/POST/PUT/DELETE ${meta.endpoint} + POST /api/auth/login`,
        apiExample: `GET http://localhost:8080${meta.endpoint}?page=0&size=10\nAuthorization: Bearer <JWT>`,
        testingGuide: 'Keep @PreAuthorize("hasRole(\'ADMIN\')") on DELETE so regular students cannot delete protected records.',
      };

    case 18:
    case 19:
    case 20:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/dto/ & exception/`,
        technologiesUsed: ['Java 21 Records', 'Jakarta Bean Validation', '@RestControllerAdvice'],
        whatBuilding: `${e}Dto.java, ${e}Request.java, AuthDtos.java, and GlobalExceptionHandler.java.`,
        whyBuilding:
          'DTOs prevent exposing database password hashes or raw JPA objects, @Valid rejects malformed JSON before reaching the service, and @RestControllerAdvice returns clean JSON errors.',
        howToDoIt: [
          `Create package com.javamastery.${p}.dto and add ${e}Dto.java, ${e}Request.java, and AuthDtos.java.`,
          `Create package com.javamastery.${p}.exception and add GlobalExceptionHandler.java.`,
          'Notice how React reads data.error or data.fields directly from the JSON returned by GlobalExceptionHandler.',
        ],
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/dto/${e}Request.java`,
            language: 'java',
            content: `package com.javamastery.${p}.dto;\n\nimport jakarta.validation.constraints.NotBlank;\nimport jakarta.validation.constraints.Size;\n\npublic record ${e}Request(\n    @NotBlank(message = "${meta.codeLabel} is required")\n    @Size(min = 2, max = 40) String referenceCode,\n\n    @NotBlank(message = "${meta.titleLabel} is required")\n    @Size(min = 2, max = 160) String title,\n\n    @NotBlank(message = "${meta.categoryLabel} is required")\n    @Size(min = 2, max = 80) String category,\n\n    String statusLabel\n) {}`,
          },
          {
            path: `backend/src/main/java/com/javamastery/${p}/dto/${e}Dto.java`,
            language: 'java',
            content: `package com.javamastery.${p}.dto;\n\nimport com.javamastery.${p}.entity.${e};\nimport java.time.Instant;\n\npublic record ${e}Dto(\n    Long id,\n    String referenceCode,\n    String title,\n    String category,\n    String statusLabel,\n    Instant createdAt\n) {\n    public static ${e}Dto fromEntity(${e} entity) {\n        return new ${e}Dto(\n            entity.getId(),\n            entity.getReferenceCode(),\n            entity.getTitle(),\n            entity.getCategory(),\n            entity.getStatusLabel(),\n            entity.getCreatedAt()\n        );\n    }\n}`,
          },
          {
            path: `backend/src/main/java/com/javamastery/${p}/dto/AuthDtos.java`,
            language: 'java',
            content: `package com.javamastery.${p}.dto;\n\nimport jakarta.validation.constraints.Email;\nimport jakarta.validation.constraints.NotBlank;\nimport jakarta.validation.constraints.Size;\n\npublic class AuthDtos {\n    public record RegisterRequest(\n        @NotBlank String fullName,\n        @Email @NotBlank String email,\n        @Size(min = 6, max = 64) String password\n    ) {}\n\n    public record LoginRequest(\n        @Email @NotBlank String email,\n        @NotBlank String password\n    ) {}\n\n    public record AuthResponse(String token, String email, String fullName, String role) {}\n}`,
          },
          {
            path: `backend/src/main/java/com/javamastery/${p}/exception/GlobalExceptionHandler.java`,
            language: 'java',
            content: `package com.javamastery.${p}.exception;\n\nimport org.springframework.http.HttpStatus;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.web.bind.MethodArgumentNotValidException;\nimport org.springframework.web.bind.annotation.ExceptionHandler;\nimport org.springframework.web.bind.annotation.RestControllerAdvice;\nimport java.util.HashMap;\nimport java.util.Map;\n\n@RestControllerAdvice\npublic class GlobalExceptionHandler {\n    @ExceptionHandler(MethodArgumentNotValidException.class)\n    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {\n        Map<String, String> fields = new HashMap<>();\n        ex.getBindingResult().getFieldErrors().forEach(e -> fields.put(e.getField(), e.getDefaultMessage()));\n        return ResponseEntity.badRequest().body(Map.of("error", "Validation failed", "fields", fields));\n    }\n\n    @ExceptionHandler({IllegalArgumentException.class, IllegalStateException.class})\n    public ResponseEntity<Map<String, String>> handleBusiness(RuntimeException ex) {\n        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", ex.getMessage()));\n    }\n}`,
          },
        ],
        codeExplanation:
          'Combines immutable Java 21 record DTOs, Jakarta Bean Validation annotations, and a global @RestControllerAdvice JSON error mapper.',
        expectedOutput: 'HTTP 400 Bad Request -> { "error": "Validation failed", "fields": { "title": "..." } }',
        apiExample: `POST http://localhost:8080${meta.endpoint}\nBody: { "referenceCode": "", "title": "", "category": "" }`,
        testingGuide: 'Send blank fields in Postman and confirm HTTP 400 returns structured field messages instead of a 500 stack trace.',
      };

    case 21:
    case 22:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/config/ & security/`,
        technologiesUsed: ['Spring Security 6', 'CORS Configuration', 'JJWT 0.12', 'BCryptPasswordEncoder'],
        whatBuilding:
          'SecurityConfig.java (WITH CORS enabled for React localhost:5173), JwtService.java, and JwtAuthenticationFilter.java.',
        whyBuilding:
          'This is the Backend half of the Frontend <-> Backend bridge: browsers block requests from port 5173 to port 8080 unless CorsConfigurationSource explicitly allows http://localhost:5173 and Authorization headers!',
        howToDoIt: [
          `Create SecurityConfig.java in com.javamastery.${p}.config (notice .cors(Customizer.withDefaults()) + CorsConfigurationSource bean).`,
          `Create JwtService.java and JwtAuthenticationFilter.java in com.javamastery.${p}.security.`,
          'Make sure JWT_SECRET environment variable is at least 32 characters long before starting Spring Boot.',
        ],
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/config/SecurityConfig.java`,
            language: 'java',
            content: `package com.javamastery.${p}.config;\n\nimport com.javamastery.${p}.security.JwtAuthenticationFilter;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.beans.factory.annotation.Value;\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport org.springframework.security.config.Customizer;\nimport org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;\nimport org.springframework.security.config.annotation.web.builders.HttpSecurity;\nimport org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;\nimport org.springframework.security.config.http.SessionCreationPolicy;\nimport org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;\nimport org.springframework.security.crypto.password.PasswordEncoder;\nimport org.springframework.security.web.SecurityFilterChain;\nimport org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;\nimport org.springframework.web.cors.CorsConfiguration;\nimport org.springframework.web.cors.CorsConfigurationSource;\nimport org.springframework.web.cors.UrlBasedCorsConfigurationSource;\nimport java.util.Arrays;\nimport java.util.List;\n\n@Configuration\n@EnableMethodSecurity\n@RequiredArgsConstructor\npublic class SecurityConfig {\n    private final JwtAuthenticationFilter jwtFilter;\n\n    @Value("\${app.cors.allowed-origins:http://localhost:5173}")\n    private String allowedOrigins;\n\n    @Bean\n    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {\n        return http\n            .cors(Customizer.withDefaults())\n            .csrf(AbstractHttpConfigurer::disable)\n            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))\n            .authorizeHttpRequests(auth -> auth\n                .requestMatchers("/api/auth/**").permitAll()\n                .anyRequest().authenticated())\n            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)\n            .build();\n    }\n\n    @Bean\n    public CorsConfigurationSource corsConfigurationSource() {\n        CorsConfiguration cfg = new CorsConfiguration();\n        cfg.setAllowedOrigins(Arrays.asList(allowedOrigins.split(",")));\n        cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));\n        cfg.setAllowedHeaders(List.of("Authorization", "Content-Type"));\n        cfg.setAllowCredentials(true);\n        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();\n        source.registerCorsConfiguration("/**", cfg);\n        return source;\n    }\n\n    @Bean\n    public PasswordEncoder passwordEncoder() {\n        return new BCryptPasswordEncoder(12);\n    }\n}`,
          },
          {
            path: `backend/src/main/java/com/javamastery/${p}/security/JwtService.java`,
            language: 'java',
            content: `package com.javamastery.${p}.security;\n\nimport com.javamastery.${p}.entity.User;\nimport io.jsonwebtoken.Claims;\nimport io.jsonwebtoken.Jwts;\nimport io.jsonwebtoken.security.Keys;\nimport org.springframework.beans.factory.annotation.Value;\nimport org.springframework.stereotype.Service;\nimport javax.crypto.SecretKey;\nimport java.nio.charset.StandardCharsets;\nimport java.util.Date;\n\n@Service\npublic class JwtService {\n    private final SecretKey key;\n    private final long expirationMs;\n\n    public JwtService(\n        @Value("\${app.jwt.secret}") String secret,\n        @Value("\${app.jwt.expiration-ms:86400000}") long expirationMs\n    ) {\n        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));\n        this.expirationMs = expirationMs;\n    }\n\n    public String generateToken(User user) {\n        Date now = new Date();\n        return Jwts.builder()\n            .subject(user.getEmail())\n            .claim("role", user.getRole())\n            .issuedAt(now)\n            .expiration(new Date(now.getTime() + expirationMs))\n            .signWith(key)\n            .compact();\n    }\n\n    public Claims parseClaims(String token) {\n        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();\n    }\n}`,
          },
          {
            path: `backend/src/main/java/com/javamastery/${p}/security/JwtAuthenticationFilter.java`,
            language: 'java',
            content: `package com.javamastery.${p}.security;\n\nimport io.jsonwebtoken.Claims;\nimport jakarta.servlet.FilterChain;\nimport jakarta.servlet.ServletException;\nimport jakarta.servlet.http.HttpServletRequest;\nimport jakarta.servlet.http.HttpServletResponse;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.security.authentication.UsernamePasswordAuthenticationToken;\nimport org.springframework.security.core.authority.SimpleGrantedAuthority;\nimport org.springframework.security.core.context.SecurityContextHolder;\nimport org.springframework.stereotype.Component;\nimport org.springframework.web.filter.OncePerRequestFilter;\nimport java.io.IOException;\nimport java.util.List;\n\n@Component\n@RequiredArgsConstructor\npublic class JwtAuthenticationFilter extends OncePerRequestFilter {\n    private final JwtService jwtService;\n\n    @Override\n    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)\n        throws ServletException, IOException {\n        String header = req.getHeader("Authorization");\n        if (header != null && header.startsWith("Bearer ")) {\n            try {\n                Claims claims = jwtService.parseClaims(header.substring(7));\n                String email = claims.getSubject();\n                String role = String.valueOf(claims.get("role"));\n                var auth = new UsernamePasswordAuthenticationToken(\n                    email, null, List.of(new SimpleGrantedAuthority(role)));\n                SecurityContextHolder.getContext().setAuthentication(auth);\n            } catch (Exception ignored) {\n                SecurityContextHolder.clearContext();\n            }\n        }\n        chain.doFilter(req, res);\n    }\n}`,
          },
        ],
        codeExplanation:
          'Allows React requests from http://localhost:5173 via CorsConfigurationSource, hashes passwords with BCrypt, and authenticates incoming Authorization: Bearer <JWT> headers.',
        runCommand: 'cd backend && mvn spring-boot:run',
        expectedOutput: 'Tomcat started on port 8080 (http) | SecurityFilterChain initialized.',
        apiExample: 'POST http://localhost:8080/api/auth/login -> 200 OK { "token": "eyJhbG...", "role": "ROLE_STUDENT" }',
        testingGuide: `Call GET http://localhost:8080${meta.endpoint} without a token -> verify 403; attach Bearer token -> verify 200.`,
      };

    case 23:
    case 24:
      return {
        ideName: 'Visual Studio Code (VS Code)',
        whereToCode: 'frontend/src/main.tsx, frontend/src/index.css & frontend/src/App.tsx',
        technologiesUsed: ['React 19', 'TypeScript', 'React Router v7', 'Tailwind CSS v4'],
        whatBuilding: 'React SPA entry point, Tailwind CSS setup, and client-side routing shell.',
        whyBuilding:
          'Separating routing and layout in VS Code keeps pages modular while holding the JWT auth token cleanly in React state.',
        howToDoIt: [
          'Open the frontend/ folder in VS Code.',
          'Create frontend/src/index.css with @import "tailwindcss"; and frontend/src/main.tsx.',
          'Create frontend/src/App.tsx wiring BrowserRouter routes for Login/Register and the main dashboard.',
        ],
        files: [
          {
            path: 'frontend/src/main.tsx',
            language: 'tsx',
            content: `import { StrictMode } from 'react';\nimport { createRoot } from 'react-dom/client';\nimport { BrowserRouter } from 'react-router-dom';\nimport App from './App';\nimport './index.css';\n\ncreateRoot(document.getElementById('root')!).render(\n  <StrictMode>\n    <BrowserRouter>\n      <App />\n    </BrowserRouter>\n  </StrictMode>\n);`,
          },
          {
            path: 'frontend/src/App.tsx',
            language: 'tsx',
            content: `import { useState } from 'react';\nimport { Navigate, Route, Routes } from 'react-router-dom';\nimport { ${e}Page } from './pages/${e}Page';\n\nexport default function App() {\n  const [token, setToken] = useState<string>(() => sessionStorage.getItem('jwt') ?? '');\n\n  const handleLogin = (jwt: string) => {\n    sessionStorage.setItem('jwt', jwt);\n    setToken(jwt);\n  };\n\n  const handleLogout = () => {\n    sessionStorage.removeItem('jwt');\n    setToken('');\n  };\n\n  return (\n    <div className="min-h-screen bg-slate-950 text-slate-100">\n      <Routes>\n        <Route path="/" element={<${e}Page token={token} onLogin={handleLogin} onLogout={handleLogout} />} />\n        <Route path="*" element={<Navigate to="/" replace />} />\n      </Routes>\n    </div>\n  );\n}`,
          },
        ],
        codeExplanation:
          'Mounts React 19 with BrowserRouter and manages the active JWT session cleanly across refreshes inside sessionStorage.',
        runCommand: 'cd frontend && npm run dev',
        expectedOutput: 'VITE v6 ready | Local: http://localhost:5173/',
        testingGuide: 'Open http://localhost:5173 in your browser and confirm the page renders without console errors.',
      };

    case 25:
      return {
        ideName: 'Visual Studio Code (VS Code)',
        whereToCode: 'frontend/src/services/api.ts & frontend/vite.config.ts',
        technologiesUsed: ['Axios', 'Vite Dev Proxy', 'Bearer JWT Interceptor', 'CORS'],
        whatBuilding: 'The Frontend <-> Backend connector: Axios HTTP client + automatic JWT header + Vite proxy.',
        whyBuilding:
          'This file is how React talks to Spring Boot. Every request goes from http://localhost:5173 -> Axios -> http://localhost:8080/api with Authorization: Bearer <token> attached automatically.',
        howToDoIt: [
          'In VS Code, create frontend/.env containing VITE_API_BASE_URL=http://localhost:8080/api.',
          'Create frontend/src/services/api.ts using axios.create({ baseURL }) and an interceptor that reads the JWT.',
          'Configure frontend/vite.config.ts with a /api proxy so relative API calls also forward cleanly to localhost:8080.',
        ],
        files: [
          {
            path: 'frontend/src/services/api.ts',
            language: 'ts',
            content: `import axios from 'axios';\n\n// Reads VITE_API_BASE_URL from frontend/.env (falls back to Vite /api proxy)\nexport const api = axios.create({\n  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',\n  headers: { 'Content-Type': 'application/json' },\n});\n\n// Automatically attaches Bearer JWT before every request to Spring Boot\napi.interceptors.request.use((config) => {\n  const token = sessionStorage.getItem('jwt');\n  if (token) {\n    config.headers.Authorization = \`Bearer \${token}\`;\n  }\n  return config;\n});`,
          },
          {
            path: 'frontend/vite.config.ts',
            language: 'ts',
            content: `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\nimport tailwindcss from '@tailwindcss/vite';\n\nexport default defineConfig({\n  plugins: [react(), tailwindcss()],\n  server: {\n    port: 5173,\n    proxy: {\n      '/api': {\n        target: 'http://localhost:8080',\n        changeOrigin: true,\n      },\n    },\n  },\n});`,
          },
        ],
        codeExplanation:
          'Connects React on port 5173 to Spring Boot on port 8080 using VITE_API_BASE_URL + Axios request interceptor + optional Vite /api proxy.',
        expectedOutput: 'Browser Network tab shows Request URL: http://localhost:8080/api/... -> 200 OK',
        apiExample: `Frontend (5173) -> api.get('${meta.endpoint.replace('/api', '')}') -> Spring Boot (8080) -> MySQL (3306)`,
        testingGuide: 'Inspect Network tab in Chrome DevTools and confirm Authorization: Bearer ... is sent on every API call.',
      };

    case 26:
    case 27: {
      const apiPath = meta.endpoint.replace(/^\/api/, '');
      return {
        ideName: 'VS Code + IntelliJ IDEA (Both Running)',
        whereToCode: `frontend/src/pages/${e}Page.tsx`,
        technologiesUsed: ['React Hooks (useState, useEffect)', 'Axios CRUD', 'Spring Boot + MySQL Live Sync'],
        whatBuilding: `Complete working ${meta.title} React UI connected live to Spring Boot (${meta.endpoint}) and MySQL.`,
        whyBuilding:
          'Lets students register/login to obtain a JWT, create new rows in MySQL, search live via query params, and see instant database persistence.',
        howToDoIt: [
          `Terminal 1 (IntelliJ IDEA): Start backend on port 8080 (mvn spring-boot:run).`,
          `Terminal 2 (VS Code): Create frontend/src/pages/${e}Page.tsx with the code below and run npm run dev.`,
          'Open http://localhost:5173 -> Register an account -> Add a new record -> Refresh page to verify MySQL persistence!',
        ],
        files: [
          {
            path: `frontend/src/pages/${e}Page.tsx`,
            language: 'tsx',
            content: `import { FormEvent, useEffect, useState } from 'react';
import { api } from '../services/api';

interface ${e}Record {
  id: number;
  referenceCode: string;
  title: string;
  category: string;
  statusLabel: string;
}

export function ${e}Page({
  token,
  onLogin,
  onLogout,
}: {
  token: string;
  onLogin: (jwt: string) => void;
  onLogout: () => void;
}) {
  const [rows, setRows] = useState<${e}Record[]>([]);
  const [search, setSearch] = useState('');
  const [email, setEmail] = useState('student@example.com');
  const [password, setPassword] = useState('Secret@123');
  const [fullName, setFullName] = useState('Demo Student');
  const [isRegister, setIsRegister] = useState(true);

  const [referenceCode, setReferenceCode] = useState('${meta.sampleCode}-2');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('${meta.sampleCategory}');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchRows = async (q = search) => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('${apiPath}', { params: { q, page: 0, size: 20 } });
      setRows(data.content ?? []);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to load records from Spring Boot');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRows('');
  }, [token]);

  const handleAuth = async (ev: FormEvent) => {
    ev.preventDefault();
    setError('');
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const payload = isRegister ? { fullName, email, password } : { email, password };
      const { data } = await api.post(endpoint, payload);
      onLogin(data.token);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Authentication failed');
    }
  };

  const handleCreate = async (ev: FormEvent) => {
    ev.preventDefault();
    setError('');
    try {
      await api.post('${apiPath}', { referenceCode, title, category, statusLabel: 'ACTIVE' });
      setTitle('');
      fetchRows(search);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not create record');
    }
  };

  if (!token) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <form onSubmit={handleAuth} className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h1 className="text-xl font-bold text-white">${meta.title} — Sign In</h1>
          {error && <p className="text-sm text-red-400">{error}</p>}
          {isRegister && (
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" required />
          )}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" required />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" required />
          <button type="submit" className="w-full rounded-lg bg-lime-400 py-2 text-sm font-semibold text-slate-950">
            {isRegister ? 'Register & Connect to Backend' : 'Login with JWT'}
          </button>
          <button type="button" onClick={() => setIsRegister((v) => !v)} className="text-xs text-slate-400 underline">
            {isRegister ? 'Already registered? Switch to Login' : 'Need an account? Switch to Register'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">${meta.title}</h1>
        <button onClick={onLogout} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300">Logout</button>
      </div>
      {error && <p className="rounded-lg border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-300">{error}</p>}
      <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
        <input value={referenceCode} onChange={(e) => setReferenceCode(e.target.value)} placeholder="${meta.codeLabel}"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" required />
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="${meta.titleLabel}"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" required />
        <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="${meta.categoryLabel}"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" required />
        <button type="submit" className="rounded-lg bg-lime-400 px-4 py-2 text-sm font-semibold text-slate-950">Add Record</button>
      </form>
      <div className="flex gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..."
          className="flex-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm" />
        <button onClick={() => fetchRows(search)} className="rounded-lg bg-slate-800 px-4 py-2 text-sm">Search</button>
      </div>
      {loading ? <p className="text-sm text-slate-400">Loading from MySQL...</p> : (
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-4 py-3 text-sm">
              <div><span className="font-mono text-lime-400 mr-3">{r.referenceCode}</span><strong className="text-white">{r.title}</strong></div>
              <span className="text-slate-400">{r.category}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}`,
          },
        ],
        codeExplanation: `Full working React UI that registers/logs in against Spring Boot /api/auth, stores the JWT, fetches paginated rows from ${meta.endpoint}, and inserts new rows into MySQL 8.`,
        runCommand: 'Terminal 1: cd backend && mvn spring-boot:run   |   Terminal 2: cd frontend && npm run dev',
        expectedOutput: `React UI on http://localhost:5173 loads live rows from Spring Boot (8080) + MySQL (${dbName}).`,
        apiExample: `POST http://localhost:8080${meta.endpoint}\nAuthorization: Bearer <JWT>\nBody: { "referenceCode": "${meta.sampleCode}-2", "title": "New Entry", "category": "${meta.sampleCategory}" }`,
        testingGuide: 'Create a record in the React form, reload the browser, and confirm the row persists in MySQL.',
      };
    }

    case 28:
      return {
        ideName: 'Postman / Terminal curl',
        whereToCode: `Postman Workspace or Terminal`,
        technologiesUsed: ['Postman', 'curl', 'REST JSON Contracts'],
        whatBuilding: `Automated Postman / curl API smoke test verifying Register -> Login -> Create -> Search for ${meta.title}.`,
        whyBuilding:
          'Testing the Spring Boot backend independently proves your database, DTO validation, and JWT security work even before debugging React.',
        howToDoIt: [
          'Keep Spring Boot running on http://localhost:8080.',
          'Run the curl script below (or create matching requests in Postman).',
          'Confirm POST /api/auth/login returns a JWT token and GET/POST endpoints return HTTP 200 / 201.',
        ],
        files: [
          {
            path: `scripts/test-api-${meta.slug}.sh`,
            language: 'bash',
            content: `# 1. Register user & grab JWT token\nTOKEN=$(curl -s -X POST http://localhost:8080/api/auth/register \\\n  -H "Content-Type: application/json" \\\n  -d '{"fullName":"Test Student","email":"qa@example.com","password":"Password@123"}' | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8'));console.log(d.token||'')")\n\n# 2. List existing rows from MySQL\ncurl -s -H "Authorization: Bearer $TOKEN" "http://localhost:8080${meta.endpoint}?page=0&size=10"\n\n# 3. Create a new row\ncurl -s -X POST "http://localhost:8080${meta.endpoint}" \\\n  -H "Authorization: Bearer $TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -d '{"referenceCode":"QA-101","title":"Verified Item","category":"Core"}'`,
          },
        ],
        codeExplanation: 'Executes an authenticated end-to-end API flow capturing the JWT from /api/auth/register and passing it as Bearer authorization.',
        runCommand: `bash scripts/test-api-${meta.slug}.sh`,
        expectedOutput: `HTTP 201 Created | { "content": [ { "referenceCode": "${meta.sampleCode}", ... } ] }`,
        apiExample: `POST http://localhost:8080${meta.endpoint}\nAuthorization: Bearer <TOKEN>`,
        testingGuide: 'Verify unauthenticated GET returns 403 and authenticated POST returns 201.',
      };

    case 29:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/test/java/com/javamastery/${p}/${e}ServiceTest.java`,
        technologiesUsed: ['JUnit 5', 'Mockito', 'Maven Surefire'],
        whatBuilding: `JUnit 5 + Mockito unit test for ${e}Service verifying duplicate rejection and paginated mapping.`,
        whyBuilding:
          'Automated unit tests catch regressions in seconds without needing a running browser or MySQL server.',
        howToDoIt: [
          `In IntelliJ IDEA, create ${e}ServiceTest.java under backend/src/test/java/com/javamastery/${p}/.`,
          'Click the green Play icon beside the test class (or run mvn test).',
        ],
        files: [
          {
            path: `backend/src/test/java/com/javamastery/${p}/${e}ServiceTest.java`,
            language: 'java',
            content: `package com.javamastery.${p};\n\nimport com.javamastery.${p}.dto.${e}Request;\nimport com.javamastery.${p}.repository.${e}Repository;\nimport com.javamastery.${p}.service.${e}Service;\nimport org.junit.jupiter.api.Test;\nimport org.junit.jupiter.api.extension.ExtendWith;\nimport org.mockito.InjectMocks;\nimport org.mockito.Mock;\nimport org.mockito.junit.jupiter.MockitoExtension;\nimport static org.junit.jupiter.api.Assertions.assertThrows;\nimport static org.mockito.Mockito.when;\n\n@ExtendWith(MockitoExtension.class)\nclass ${e}ServiceTest {\n    @Mock private ${e}Repository repository;\n    @InjectMocks private ${e}Service service;\n\n    @Test\n    void rejectsDuplicateReferenceCode() {\n        when(repository.existsByReferenceCode("${meta.sampleCode}")).thenReturn(true);\n        assertThrows(IllegalStateException.class, () ->\n            service.create(new ${e}Request("${meta.sampleCode}", "${meta.sampleTitle}", "${meta.sampleCategory}", "ACTIVE")));\n    }\n}`,
          },
        ],
        codeExplanation: 'Mocks JpaRepository with Mockito so service business validation runs in milliseconds.',
        runCommand: 'cd backend && mvn test',
        expectedOutput: `Tests run: 1, Failures: 0, Errors: 0 — BUILD SUCCESS`,
        testingGuide: 'Run mvn test and confirm green JUnit 5 pass status.',
      };

    case 30:
      return {
        ideName: 'Chrome DevTools + IntelliJ Console',
        whereToCode: 'Common Student Errors & Exact Debugging Checklist',
        technologiesUsed: ['CORS Headers', 'MySQL JDBC Diagnostics', 'JWT Claims Debugging'],
        whatBuilding: 'Step-by-step troubleshooting playbook for the 4 most common Full-Stack startup issues.',
        whyBuilding:
          'Every student runs into CORS errors, MySQL password errors, or missing JWT headers—knowing how to read the exact symptom fixes blockers fast.',
        howToDoIt: [
          'If browser says "Blocked by CORS policy": verify SecurityConfig has .cors(Customizer.withDefaults()) and http://localhost:5173.',
          'If Spring Boot fails with "Access denied for user": check DB_USERNAME and DB_PASSWORD env vars match MySQL Workbench.',
          'If API returns 403 Forbidden: verify frontend/src/services/api.ts attaches Authorization: Bearer <token>.',
        ],
        files: [
          {
            path: `docs/troubleshooting-${meta.slug}.json`,
            language: 'json',
            content: JSON.stringify(
              {
                corsError: 'Ensure SecurityConfig defines CorsConfigurationSource allowing http://localhost:5173',
                mysqlAccessDenied: 'Set DB_USERNAME and DB_PASSWORD in IntelliJ Run Configuration Env Vars',
                jwt403Forbidden: 'Sign in via /api/auth/login first and confirm sessionStorage has jwt',
                portAlreadyInUse: 'Stop earlier Spring Boot/Vite process or change server.port / vite port',
              },
              null,
              2
            ),
          },
        ],
        codeExplanation: 'Maps each runtime error directly to the backend/frontend configuration file responsible for fixing it.',
        expectedOutput: 'Zero CORS errors, MySQL HikariPool connected, React Network calls 200 OK.',
        testingGuide: 'Check both IntelliJ Run Console and Browser DevTools -> Network -> Headers.',
      };

    default:
      return {
        ideName: stepNumber === 31 ? 'VS Code Terminal (Git)' : 'IntelliJ IDEA + VS Code + Terminal',
        whereToCode: stepNumber === 31 ? '.gitignore & Git Repository' : `scripts/verify-${meta.slug}.sh`,
        technologiesUsed: ['Git & GitHub', 'Maven Package (JAR)', 'Vite Production Build', 'Full-Stack Run'],
        whatBuilding: `${stepTitle} for ${meta.title}: verify backend JAR, frontend production bundle, and end-to-end live run.`,
        whyBuilding:
          'Ensures your Git repository stays secret-free (.env ignored), compiles cleanly for deployment, and runs smoothly during live demonstrations.',
        howToDoIt: [
          'Ensure .gitignore excludes backend/target/, frontend/node_modules/, frontend/dist/, and .env.',
          'Run cd backend && mvn clean test package to produce the executable Spring Boot JAR.',
          'Run cd frontend && npm run build to confirm TypeScript + Vite bundle with zero errors.',
        ],
        files: [
          {
            path: `scripts/verify-${meta.slug}.sh`,
            language: 'bash',
            content: `# 1. Start MySQL 8 and verify schema\nmysql -u root -p -e "SHOW TABLES IN ${dbName};"\n\n# 2. Run Spring Boot Tests & Build JAR (IntelliJ / Terminal 1)\ncd backend && mvn clean test package\n\n# 3. Build React Production Bundle (VS Code / Terminal 2)\ncd ../frontend && npm install && npm run build\n\n# 4. Start Both Live for Demo\n# Terminal A: cd backend && mvn spring-boot:run\n# Terminal B: cd frontend && npm run dev`,
          },
        ],
        codeExplanation:
          'Validates database readiness, Maven JUnit tests + JAR packaging, and Vite production build before live demo or GitHub push.',
        runCommand: `cd backend && mvn test && cd ../frontend && npm run build`,
        expectedOutput: 'Maven BUILD SUCCESS | Vite built dist/ cleanly | Ready to demo on http://localhost:5173',
        testingGuide: `Launch MySQL -> Spring Boot (:8080) -> React Vite (:5173) and walk through Register, Create, Search, and Persistence.`,
      };
  }
}

function buildAllSteps(meta: ProjectMeta): ProjectStep[] {
  return STEP_BLUEPRINTS.map((bp, idx) => {
    const stepNumber = idx + 1;
    const built = buildStepDetails(meta, stepNumber, bp.title);
    return {
      stepNumber,
      phaseName: bp.phase,
      title: bp.title,
      ideName: built.ideName,
      whereToCode: built.whereToCode,
      technologiesUsed: built.technologiesUsed,
      whatBuilding: built.whatBuilding,
      whyBuilding: built.whyBuilding,
      howToDoIt: built.howToDoIt,
      files: built.files,
      codeExplanation: built.codeExplanation,
      runCommand: built.runCommand,
      expectedOutput: built.expectedOutput,
      apiExample: built.apiExample,
      dbResult: built.dbResult,
      testingGuide: built.testingGuide,
    };
  });
}

export const DEVSPACE_PROJECTS: DevSpaceProject[] = PROJECT_METAS.map((meta) => {
  const dbName = `${meta.pkg}_db`;
  return {
    id: meta.id,
    slug: meta.slug,
    number: meta.number,
    title: meta.title,
    tagline: meta.tagline,
    problemStatement: meta.problemStatement,
    techStack: ['React 19', 'TypeScript', 'Axios', 'Tailwind CSS', 'Java 21', 'Spring Boot 3.4', 'Spring Security + JWT', 'MySQL 8'],
    techBreakdown: [
      { layer: 'Backend Core', technology: 'Java 21 + Spring Boot 3.4', purpose: 'Runs embedded Tomcat REST server on http://localhost:8080' },
      { layer: 'Database & ORM', technology: 'MySQL 8 + Spring Data JPA', purpose: `Stores ${meta.tableName} & users in ${dbName} without raw JDBC boilerplate` },
      { layer: 'Auth & Security', technology: 'Spring Security 6 + JJWT + BCrypt', purpose: 'Stateless Bearer JWT tokens, hashed passwords, and CORS for React' },
      { layer: 'Frontend UI', technology: 'React 19 + TypeScript + Vite + Tailwind', purpose: 'Runs responsive SPA on http://localhost:5173' },
      { layer: 'API Bridge', technology: 'Axios + VITE_API_BASE_URL + Vite Proxy', purpose: 'Sends JSON requests from React to Spring Boot with automatic JWT header' },
      { layer: 'Testing', technology: 'Postman + JUnit 5 + Mockito', purpose: 'Verifies endpoints and service rules independently' },
    ],
    ideGuides: [
      {
        tool: 'IntelliJ IDEA Community (or STS)',
        role: 'Java 21 & Spring Boot Backend',
        openFolder: `${meta.slug}/backend/ (open pom.xml as Maven project)`,
        setupSteps: [
          'Select File -> Open -> choose backend/pom.xml -> Open as Project.',
          'Wait for Maven to download Spring Boot, JPA, Security, JJWT, and MySQL dependencies.',
          'In Run -> Edit Configurations, add Environment Variables: DB_USERNAME, DB_PASSWORD, JWT_SECRET.',
        ],
      },
      {
        tool: 'Visual Studio Code (VS Code)',
        role: 'React 19 + TypeScript + Vite Frontend',
        openFolder: `${meta.slug}/frontend/`,
        setupSteps: [
          'Open frontend/ folder in VS Code.',
          'Create frontend/.env containing VITE_API_BASE_URL=http://localhost:8080/api.',
          'Open VS Code integrated terminal and run npm install.',
        ],
      },
      {
        tool: 'MySQL Workbench 8',
        role: 'Relational Database & SQL Verification',
        openFolder: `backend/src/main/resources/db/schema_${meta.tableName}.sql`,
        setupSteps: [
          'Connect to your local MySQL 8 server (localhost:3306).',
          `Run schema_${meta.tableName}.sql to create database ${dbName}, users, and ${meta.tableName}.`,
          `Inspect live rows anytime using SELECT * FROM ${dbName}.${meta.tableName};.`,
        ],
      },
    ],
    frontendBackendBridge: [
      {
        title: '1. Spring Boot allows React origin (CORS)',
        detail: `In backend/.../SecurityConfig.java, CorsConfigurationSource explicitly permits http://localhost:5173 (React Vite), methods GET/POST/PUT/DELETE, and Authorization headers.`,
      },
      {
        title: '2. React points Axios to Spring Boot (:8080)',
        detail: `frontend/.env sets VITE_API_BASE_URL=http://localhost:8080/api (plus vite.config.ts /api proxy). frontend/src/services/api.ts creates an Axios instance with that baseURL.`,
      },
      {
        title: '3. JWT token flows automatically on every request',
        detail: `When the user registers/logs in via /api/auth/login, React stores the returned JWT in sessionStorage. The Axios interceptor attaches Authorization: Bearer <token> to every ${meta.endpoint} call.`,
      },
      {
        title: '4. Spring Security verifies JWT -> Controller -> Service -> MySQL',
        detail: `JwtAuthenticationFilter validates the token, ${meta.entityName}Controller dispatches to ${meta.entityName}Service, JPA queries MySQL ${dbName}, and JSON returns to React.`,
      },
    ],
    runOrder: [
      {
        step: 'Step 1 · Database',
        ideOrTerminal: 'MySQL Workbench / CLI',
        command: `mysql -u root -p < backend/src/main/resources/db/schema_${meta.tableName}.sql`,
        verify: `Database ${dbName} & table ${meta.tableName} exist with 1 sample row`,
      },
      {
        step: 'Step 2 · Backend API',
        ideOrTerminal: 'IntelliJ IDEA / Terminal 1',
        command: `cd backend && DB_PASSWORD=your_pw JWT_SECRET=dev-secret-at-least-32-characters-long mvn spring-boot:run`,
        verify: 'Console prints Tomcat started on port 8080',
      },
      {
        step: 'Step 3 · Frontend UI',
        ideOrTerminal: 'VS Code / Terminal 2',
        command: `cd frontend && npm install && npm run dev`,
        verify: 'Open http://localhost:5173 -> Register -> Create a record -> Refresh to confirm MySQL persistence',
      },
    ],
    difficulty: meta.difficulty,
    estimatedHours: meta.estimatedHours,
    xpReward: meta.xpReward,
    functionalRequirements: meta.functionalRequirements,
    nonFunctionalRequirements: meta.nonFunctionalRequirements,
    architectureSummary: `React SPA (:5173) -> Axios + Bearer JWT -> Spring Security CORS Filter -> ${meta.entityName}Controller (${meta.endpoint}) -> ${meta.entityName}Service (@Transactional) -> Spring Data JPA -> MySQL 8 (${dbName}.${meta.tableName})`,
    folderTree: [
      `${meta.slug}/`,
      '  backend/                      <-- Open in IntelliJ IDEA',
      '    pom.xml',
      '    src/main/resources/',
      '      application.yml',
      `      db/schema_${meta.tableName}.sql  <-- Run in MySQL Workbench`,
      `    src/main/java/com/javamastery/${meta.pkg}/`,
      `      ${meta.entityName}Application.java`,
      `      entity/${meta.entityName}.java & User.java`,
      `      repository/${meta.entityName}Repository.java`,
      `      service/${meta.entityName}Service.java`,
      `      controller/${meta.entityName}Controller.java & AuthController.java`,
      `      dto/${meta.entityName}Dto.java & ${meta.entityName}Request.java`,
      '      exception/GlobalExceptionHandler.java',
      '      config/SecurityConfig.java (CORS + FilterChain)',
      '      security/JwtService.java & JwtAuthenticationFilter.java',
      '  frontend/                     <-- Open in VS Code',
      '    package.json',
      '    vite.config.ts              <-- /api proxy -> :8080',
      '    .env                        <-- VITE_API_BASE_URL=http://localhost:8080/api',
      '    src/',
      '      main.tsx & App.tsx',
      '      services/api.ts           <-- Axios + JWT Interceptor',
      `      pages/${meta.entityName}Page.tsx`,
    ],
    erEntities: meta.erEntities,
    steps: buildAllSteps(meta),
    interviewQuestions: buildProjectInterviewQuestions(meta),
  };
});
