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

function buildMermaidErDiagram(meta: ProjectMeta): string {
  const main = meta.tableName;
  switch (meta.id) {
    case 'proj-1':
      return `erDiagram
    USERS ||--o{ STUDENTS : "creates / manages"
    DEPARTMENTS ||--o{ STUDENTS : "groups"

    USERS {
        BIGINT id PK
        VARCHAR full_name
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR role
    }
    DEPARTMENTS {
        BIGINT id PK
        VARCHAR code UK
        VARCHAR name
        TIMESTAMP created_at
    }
    STUDENTS {
        BIGINT id PK
        VARCHAR reference_code UK
        VARCHAR title
        VARCHAR category
        BIGINT department_id FK
        BIGINT created_by FK
        VARCHAR status_label
    }`;

    case 'proj-2':
      return `erDiagram
    USERS ||--o{ EMPLOYEES : "HR manages"
    USERS ||--o{ AUDIT_LOGS : "records actions"

    USERS {
        BIGINT id PK
        VARCHAR full_name
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR role
    }
    EMPLOYEES {
        BIGINT id PK
        VARCHAR reference_code UK
        VARCHAR title
        VARCHAR category
        VARCHAR status_label
        BIGINT managed_by FK
    }
    AUDIT_LOGS {
        BIGINT id PK
        BIGINT actor_user_id FK
        VARCHAR actor_email
        VARCHAR action
        TIMESTAMP created_at
    }`;

    case 'proj-3':
      return `erDiagram
    USERS ||--o{ QUIZ_ATTEMPTS : "submits"
    QUIZZES ||--o{ QUIZ_ATTEMPTS : "graded against"

    USERS {
        BIGINT id PK
        VARCHAR full_name
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR role
    }
    QUIZZES {
        BIGINT id PK
        VARCHAR reference_code UK
        VARCHAR title
        VARCHAR category
        VARCHAR status_label
    }
    QUIZ_ATTEMPTS {
        BIGINT id PK
        BIGINT user_id FK
        BIGINT quiz_id FK
        INT score
        TIMESTAMP submitted_at
    }`;

    case 'proj-4':
      return `erDiagram
    USERS ||--o{ ORDERS : "places"
    PRODUCTS ||--o{ ORDERS : "ordered in"

    USERS {
        BIGINT id PK
        VARCHAR full_name
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR role
    }
    PRODUCTS {
        BIGINT id PK
        VARCHAR reference_code UK
        VARCHAR title
        VARCHAR category
        VARCHAR status_label
    }
    ORDERS {
        BIGINT id PK
        BIGINT user_id FK
        BIGINT product_id FK
        INT quantity
        DECIMAL total_amount
        VARCHAR status
    }`;

    case 'proj-5':
      return `erDiagram
    USERS ||--o{ APPLICATIONS : "candidate applies"
    JOB_POSTINGS ||--o{ APPLICATIONS : "receives"

    USERS {
        BIGINT id PK
        VARCHAR full_name
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR role
    }
    JOB_POSTINGS {
        BIGINT id PK
        VARCHAR reference_code UK
        VARCHAR title
        VARCHAR category
        VARCHAR status_label
    }
    APPLICATIONS {
        BIGINT id PK
        BIGINT user_id FK
        BIGINT job_id FK
        VARCHAR status
        TIMESTAMP applied_at
    }`;

    case 'proj-6':
      return `erDiagram
    USERS ||--o{ ENROLLMENTS : "enrolls in"
    LMS_COURSES ||--o{ ENROLLMENTS : "tracks progress"

    USERS {
        BIGINT id PK
        VARCHAR full_name
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR role
    }
    LMS_COURSES {
        BIGINT id PK
        VARCHAR reference_code UK
        VARCHAR title
        VARCHAR category
        VARCHAR status_label
    }
    ENROLLMENTS {
        BIGINT id PK
        BIGINT user_id FK
        BIGINT course_id FK
        INT progress_pct
        TIMESTAMP enrolled_at
    }`;

    default:
      return `erDiagram
    USERS ||--o{ APPOINTMENTS : "doctor schedule"
    PATIENTS ||--o{ APPOINTMENTS : "books slot"

    USERS {
        BIGINT id PK
        VARCHAR full_name
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR role
    }
    ${main.toUpperCase()} {
        BIGINT id PK
        VARCHAR reference_code UK
        VARCHAR title
        VARCHAR category
        VARCHAR status_label
    }
    APPOINTMENTS {
        BIGINT id PK
        BIGINT doctor_id FK
        BIGINT patient_id FK
        DATETIME slot_time
        VARCHAR status
    }`;
  }
}

function buildFullSqlSchema(meta: ProjectMeta, dbName: string): string {
  const baseHeader = `CREATE DATABASE IF NOT EXISTS ${dbName}
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ${dbName};

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'ROLE_STUDENT',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;`;

  if (meta.id === 'proj-1') {
    return `${baseHeader}

CREATE TABLE IF NOT EXISTS departments (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS students (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  reference_code VARCHAR(40) NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(80) NOT NULL,
  status_label VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
  department_id BIGINT NULL,
  created_by BIGINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_students_title (title),
  INDEX idx_students_category (category),
  CONSTRAINT fk_students_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  CONSTRAINT fk_students_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

INSERT IGNORE INTO departments (code, name) VALUES ('CSE', 'Computer Science');
INSERT IGNORE INTO students (reference_code, title, category, status_label, department_id)
VALUES ('${meta.sampleCode}', '${meta.sampleTitle}', '${meta.sampleCategory}', 'ACTIVE', 1);`;
  }

  let thirdTableSql = '';
  switch (meta.id) {
    case 'proj-2':
      thirdTableSql = `
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  actor_user_id BIGINT NULL,
  actor_email VARCHAR(160) NOT NULL,
  action VARCHAR(60) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;`;
      break;
    case 'proj-3':
      thirdTableSql = `
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  quiz_id BIGINT NOT NULL,
  score INT NOT NULL DEFAULT 0,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_attempt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_attempt_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB;`;
      break;
    case 'proj-4':
      thirdTableSql = `
CREATE TABLE IF NOT EXISTS orders (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  total_amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'PLACED',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
) ENGINE=InnoDB;`;
      break;
    case 'proj-5':
      thirdTableSql = `
CREATE TABLE IF NOT EXISTS applications (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  job_id BIGINT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'APPLIED',
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_job_candidate (job_id, user_id),
  CONSTRAINT fk_app_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_app_job FOREIGN KEY (job_id) REFERENCES job_postings(id) ON DELETE CASCADE
) ENGINE=InnoDB;`;
      break;
    case 'proj-6':
      thirdTableSql = `
CREATE TABLE IF NOT EXISTS enrollments (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  course_id BIGINT NOT NULL,
  progress_pct INT NOT NULL DEFAULT 0,
  enrolled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_course (user_id, course_id),
  CONSTRAINT fk_enroll_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_enroll_course FOREIGN KEY (course_id) REFERENCES lms_courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;`;
      break;
    default:
      thirdTableSql = `
CREATE TABLE IF NOT EXISTS appointments (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  doctor_id BIGINT NOT NULL,
  patient_id BIGINT NOT NULL,
  slot_time DATETIME NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'BOOKED',
  UNIQUE KEY uq_doctor_slot (doctor_id, slot_time),
  CONSTRAINT fk_appt_doctor FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_appt_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
) ENGINE=InnoDB;`;
      break;
  }

  const managedByCol = meta.id === 'proj-2' ? '\n  managed_by BIGINT NULL,' : '';
  const managedByFk =
    meta.id === 'proj-2'
      ? ',\n  CONSTRAINT fk_employees_manager FOREIGN KEY (managed_by) REFERENCES users(id) ON DELETE SET NULL'
      : '';

  return `${baseHeader}

CREATE TABLE IF NOT EXISTS ${meta.tableName} (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  reference_code VARCHAR(40) NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(80) NOT NULL,
  status_label VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',${managedByCol}
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_${meta.tableName}_title (title),
  INDEX idx_${meta.tableName}_category (category)${managedByFk}
) ENGINE=InnoDB;
${thirdTableSql}

INSERT IGNORE INTO ${meta.tableName} (reference_code, title, category, status_label)
VALUES ('${meta.sampleCode}', '${meta.sampleTitle}', '${meta.sampleCategory}', 'ACTIVE');`;
}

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
  const p = meta.pkg;
  const dbName = `${p}_db`;

  switch (stepNumber) {
    case 1:
      return {
        ideName: 'VS Code / Docs Workspace',
        whereToCode: `Create root folder ${meta.slug}/ and add README.md`,
        technologiesUsed: ['Markdown Docs', 'System Scope', 'Port Mapping'],
        whatBuilding: `Project Overview & Engineering README for ${meta.title}.`,
        whyBuilding:
          'A clear README establishes exact local ports (React :5173, Spring Boot :8080, MySQL :3306), core modules, and verification criteria from day one.',
        howToDoIt: [
          `Create an empty project workspace folder named ${meta.slug}/ with backend/ and frontend/ directories.`,
          'Add README.md inside the root folder documenting architecture overview, ports, and features.',
          'Review all 33 steps in the left sidebar to understand how database, API, security, and UI fit together.',
        ],
        files: [
          {
            path: 'README.md',
            language: 'md',
            content: `# ${meta.title}\n\n> ${meta.tagline}\n\n## Core Stack\n- **Backend:** Java 21 + Spring Boot 3.4 + Spring Data JPA + Spring Security (JWT)\n- **Database:** MySQL 8 (\`${dbName}\` on port \`3306\`)\n- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS (\`http://localhost:5173\`)\n\n## API Surface\n- \`POST /api/auth/register\` & \`POST /api/auth/login\`\n- \`GET | POST | PUT | DELETE ${meta.endpoint}\`\n\n## Quick Run Order\n1. Execute \`backend/src/main/resources/db/schema_${meta.tableName}.sql\` in MySQL 8.\n2. Start Spring Boot backend (\`cd backend && mvn spring-boot:run\`) on port \`8080\`.\n3. Start React frontend (\`cd frontend && npm run dev\`) on port \`5173\`.`,
          },
        ],
        codeExplanation:
          'Documents the project scope, ports, API endpoints, and startup order in clean Markdown.',
        runCommand: `mkdir -p ${meta.slug}/backend ${meta.slug}/frontend ${meta.slug}/docs`,
        expectedOutput: `Workspace folders created: ${meta.slug}/docs/, backend/, frontend/`,
        testingGuide: `Verify README.md renders cleanly in VS Code Markdown Preview (Cmd/Ctrl+Shift+V).`,
      };

    case 2:
      return {
        ideName: 'VS Code / Docs Workspace',
        whereToCode: `docs/problem-statement.md`,
        technologiesUsed: ['Product Discovery', 'Domain Modeling', 'Persona Analysis'],
        whatBuilding: `Real-world problem definition and target user personas for ${meta.title}.`,
        whyBuilding:
          'Defining the exact failure modes of legacy manual workflows ensures every validation rule, index, and RBAC permission solves a real engineering pain point.',
        howToDoIt: [
          `Create docs/problem-statement.md inside ${meta.slug}/.`,
          'List current bottlenecks (duplicate records, unauthenticated spreadsheets, missing audit trails).',
          'Map each user persona to its allowed Spring Security role.',
        ],
        files: [
          {
            path: 'docs/problem-statement.md',
            language: 'md',
            content: `# Problem Statement — ${meta.title}\n\n## Real-World Bottleneck\n${meta.problemStatement}\n\n## Pain Points Solved\n1. **Data Integrity:** Enforces unique \`${meta.codeLabel}\` constraints at both Java DTO and MySQL \`UNIQUE\` index levels.\n2. **Access Control:** Replaces shared spreadsheets with stateless JWT authentication and \`@PreAuthorize\` RBAC guards.\n3. **Query Speed:** Eliminates full-table scans via indexed search + Spring \`Pageable\` pagination.\n\n## Sample Seed Domain Record\n- **${meta.codeLabel}:** \`${meta.sampleCode}\`\n- **${meta.titleLabel}:** \`${meta.sampleTitle}\`\n- **${meta.categoryLabel}:** \`${meta.sampleCategory}\``,
          },
        ],
        codeExplanation:
          'Translates the domain challenge into concrete database uniqueness, role security, and pagination requirements.',
        expectedOutput: `Saved docs/problem-statement.md with personas & domain constraints.`,
        testingGuide: 'Confirm every pain point maps directly to a concrete feature in Steps 10–26.',
      };

    case 3:
      return {
        ideName: 'VS Code / Docs Workspace',
        whereToCode: 'docs/requirements-gathering.json',
        technologiesUsed: ['REST Contract Planning', 'User Stories', 'RBAC Matrix'],
        whatBuilding: `Structured user stories and API contract plan for ${meta.title}.`,
        whyBuilding:
          'Aligning endpoint paths, HTTP methods, and auth roles before coding avoids frontend/backend mismatches later.',
        howToDoIt: [
          'Create docs/requirements-gathering.json.',
          'Verify public endpoints (/api/auth/**) vs authenticated endpoints.',
          'Confirm role permissions for Admin-only DELETE operations.',
        ],
        files: [
          {
            path: 'docs/requirements-gathering.json',
            language: 'json',
            content: JSON.stringify(
              {
                project: meta.title,
                actors: ['ROLE_STUDENT / Standard User', 'ROLE_ADMIN'],
                endpoints: [
                  { method: 'POST', path: '/api/auth/register', auth: 'Public', purpose: 'Register account + return JWT' },
                  { method: 'POST', path: '/api/auth/login', auth: 'Public', purpose: 'Authenticate + return JWT' },
                  { method: 'GET', path: `${meta.endpoint}?q=&page=0&size=20`, auth: 'Bearer JWT', purpose: 'Paginated search' },
                  { method: 'POST', path: meta.endpoint, auth: 'Bearer JWT', purpose: `Create ${meta.entityName}` },
                  { method: 'PUT', path: `${meta.endpoint}/{id}`, auth: 'Bearer JWT', purpose: `Update ${meta.entityName}` },
                  { method: 'DELETE', path: `${meta.endpoint}/{id}`, auth: 'ROLE_ADMIN', purpose: `Delete ${meta.entityName}` },
                ],
              },
              null,
              2
            ),
          },
        ],
        codeExplanation:
          'Defines every HTTP route, required authorization level, and domain purpose before writing Java controllers.',
        expectedOutput: 'Complete 6-route REST contract documented in docs/requirements-gathering.json.',
        testingGuide: 'Cross-check endpoint URLs against Step 16 Controller and Step 26 React Axios calls.',
      };

    case 4:
      return {
        ideName: 'VS Code / Docs Workspace',
        whereToCode: 'docs/functional-requirements.json',
        technologiesUsed: ['Functional Specs', 'Acceptance Criteria', 'CRUD Matrix'],
        whatBuilding: `Functional requirements & acceptance criteria specification for ${meta.title}.`,
        whyBuilding:
          'Each functional requirement acts as a checklist item you will verify in Postman (Step 28) and React UI (Step 26).',
        howToDoIt: [
          'Create docs/functional-requirements.json.',
          'Trace each functional item to its exact Spring Boot service method and React handler.',
        ],
        files: [
          {
            path: 'docs/functional-requirements.json',
            language: 'json',
            content: JSON.stringify(
              {
                project: meta.title,
                functionalRequirements: meta.functionalRequirements.map((req, idx) => ({
                  id: `FR-${String(idx + 1).padStart(2, '0')}`,
                  requirement: req,
                  verifiedInStep: idx === 0 ? 'Step 17 & 22 (JWT)' : idx === 1 ? 'Step 16 & 26 (CRUD)' : 'Step 14 & 15 (Pageable)',
                })),
              },
              null,
              2
            ),
          },
        ],
        codeExplanation:
          'Maps each functional specification to the exact implementation step where it is built and tested.',
        expectedOutput: `${meta.functionalRequirements.length} Functional Requirements tracked with FR IDs.`,
        testingGuide: 'Review all FR items and ensure none are missing from your Sprint backlog.',
      };

    case 5:
      return {
        ideName: 'VS Code / Docs Workspace',
        whereToCode: 'docs/non-functional-requirements.json',
        technologiesUsed: ['Security Standards', 'Latency SLAs', 'Validation Guarantees'],
        whatBuilding: `Non-functional quality, security, and performance SLAs for ${meta.title}.`,
        whyBuilding:
          'Production interviews always probe NFRs: password hashing cost, SQL injection protection, DTO encapsulation, and index performance.',
        howToDoIt: [
          'Create docs/non-functional-requirements.json.',
          'Note BCrypt cost factor 12, B-Tree indexes on search columns, and stateless JWT expiry.',
        ],
        files: [
          {
            path: 'docs/non-functional-requirements.json',
            language: 'json',
            content: JSON.stringify(
              {
                project: meta.title,
                nonFunctionalRequirements: meta.nonFunctionalRequirements.map((nfr, idx) => ({
                  id: `NFR-${String(idx + 1).padStart(2, '0')}`,
                  specification: nfr,
                  enforcementLayer: idx === 0 ? 'Spring Security BCrypt(12)' : idx === 1 ? 'MySQL InnoDB B-Tree Index' : 'React + @Valid DTO',
                })),
              },
              null,
              2
            ),
          },
        ],
        codeExplanation:
          'Documents the exact security and performance safeguards enforced across backend, database, and UI layers.',
        expectedOutput: `${meta.nonFunctionalRequirements.length} Non-Functional SLAs documented.`,
        testingGuide: 'Keep these exact numbers ready for System Design and Project Viva questions.',
      };

    case 6:
      return {
        ideName: 'VS Code / Docs Workspace',
        whereToCode: 'docs/tech-stack.json',
        technologiesUsed: ['Java 21 LTS', 'Spring Boot 3.4', 'React 19 + Vite', 'MySQL 8'],
        whatBuilding: `Approved technology stack & IDE assignment for ${meta.title}.`,
        whyBuilding:
          'Standardizing exact framework versions prevents compatibility issues (such as Spring Boot 3.4 + Jakarta EE 10 imports vs legacy javax.*).',
        howToDoIt: [
          'Create docs/tech-stack.json in your workspace.',
          'Confirm IntelliJ IDEA handles backend/, VS Code handles frontend/, and MySQL Workbench handles schema scripts.',
        ],
        files: [
          {
            path: 'docs/tech-stack.json',
            language: 'json',
            content: JSON.stringify(
              {
                project: meta.title,
                ideBackend: 'IntelliJ IDEA Community (or Spring Tool Suite)',
                ideFrontend: 'Visual Studio Code (VS Code)',
                ideDatabase: 'MySQL Workbench 8',
                backend: ['Java 21 LTS', 'Spring Boot 3.4.0', 'Spring Data JPA (Hibernate 6)', 'Spring Security 6 + JJWT 0.12.6'],
                frontend: ['React 19', 'TypeScript 5.7', 'Vite 6', 'Axios 1.7', 'Tailwind CSS v4'],
                database: 'MySQL 8 InnoDB (utf8mb4_unicode_ci)',
              },
              null,
              2
            ),
          },
        ],
        codeExplanation:
          'Locks down compatible versions of Java, Spring Boot, JJWT, React, Tailwind v4, and MySQL 8.',
        expectedOutput: 'Technology stack matrix saved in docs/tech-stack.json.',
        testingGuide: 'Ensure all local SDKs (JDK 21, Node 20+, MySQL 8) match the declared versions.',
      };

    case 7:
      return {
        ideName: 'IntelliJ IDEA + VS Code + Terminal',
        whereToCode: `backend/pom.xml (IntelliJ IDEA) & frontend/package.json (VS Code)`,
        technologiesUsed: ['JDK 21', 'Apache Maven 3.9+', 'Node.js 20+', 'Spring Boot 3.4', 'React 19 + Vite'],
        whatBuilding: 'Complete Maven backend dependencies (pom.xml) and React Vite frontend setup (package.json).',
        whyBuilding:
          'IntelliJ IDEA reads pom.xml to download Spring Boot, JPA, Security, JWT, and MySQL drivers automatically, while VS Code uses package.json to install React, Vite React plugin, Axios, Router, and Tailwind.',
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
  <build>
    <plugins>
      <plugin>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-maven-plugin</artifactId>
        <configuration>
          <excludes>
            <exclude>
              <groupId>org.projectlombok</groupId>
              <artifactId>lombok</artifactId>
            </exclude>
          </excludes>
        </configuration>
      </plugin>
    </plugins>
  </build>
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
                  '@vitejs/plugin-react': '^4.3.4',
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
          'pom.xml provisions Spring MVC, Spring Data JPA, Spring Security, Bean Validation, MySQL JDBC, and JJWT. package.json installs React 19, @vitejs/plugin-react, Axios, React Router, and Tailwind CSS v4.',
        runCommand: 'java -version && mvn -v && node -v && cd frontend && npm install',
        expectedOutput: 'openjdk version "21" | Apache Maven 3.9 | v20.x | added packages in frontend/node_modules',
        testingGuide: 'Confirm IntelliJ IDEA shows zero red Maven errors in the Maven panel and frontend/node_modules exists.',
      };

    case 8:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/resources/application.yml & ${e}Application.java`,
        technologiesUsed: ['Spring Boot YAML Config', 'HikariCP', '@SpringBootApplication'],
        whatBuilding: `Layered request-flow configuration (application.yml) and ${e}Application.java entry point.`,
        whyBuilding:
          'Spring Boot listens on port 8080, manages a HikariCP MySQL connection pool, and injects secrets via environment variables rather than hardcoding credentials.',
        howToDoIt: [
          'In IntelliJ IDEA, create backend/src/main/resources/application.yml.',
          `Create ${e}Application.java inside package com.javamastery.${p}.`,
          'Configure DB_USERNAME, DB_PASSWORD, and JWT_SECRET in IntelliJ Run Configurations.',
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
        ],
        codeExplanation:
          'Binds Spring Boot to port 8080, connects Hibernate/HikariCP to MySQL 8, enables CORS origins, and declares the @SpringBootApplication entry class.',
        runCommand: 'export DB_USERNAME=root DB_PASSWORD=your_mysql_password JWT_SECRET=change-this-32-char-secret-key-1234',
        expectedOutput: 'Backend configured on :8080 targeting jdbc:mysql://localhost:3306/' + dbName,
        testingGuide: 'Verify IntelliJ Run Configuration includes DB_PASSWORD and a 32+ char JWT_SECRET.',
      };

    case 9:
      return {
        ideName: 'IntelliJ IDEA (backend/) + VS Code (frontend/)',
        whereToCode: 'docs/folder-structure.md & frontend/.env.example',
        technologiesUsed: ['Layered Spring Architecture', 'Vite Environment Variables', 'Clean Package Layout'],
        whatBuilding: `Standardized backend & frontend directory tree and React .env template for ${meta.title}.`,
        whyBuilding:
          'Organizing classes into entity, repository, service, controller, dto, exception, config, and security packages keeps business rules decoupled from HTTP and SQL.',
        howToDoIt: [
          `Create the subpackages under backend/src/main/java/com/javamastery/${p}/ shown in docs/folder-structure.md.`,
          'In VS Code, create frontend/.env.example and copy it to frontend/.env with VITE_API_BASE_URL=http://localhost:8080/api.',
        ],
        files: [
          {
            path: 'docs/folder-structure.md',
            language: 'md',
            content: `# Folder Structure — ${meta.title}\n\n\`\`\`text\n${meta.slug}/\n├── backend/                            # Open in IntelliJ IDEA\n│   ├── pom.xml\n│   └── src/main/\n│       ├── java/com/javamastery/${p}/\n│       │   ├── ${e}Application.java\n│       │   ├── config/SecurityConfig.java\n│       │   ├── security/{JwtService,JwtAuthenticationFilter}.java\n│       │   ├── entity/{User,${e}}.java\n│       │   ├── repository/{User,${e}}Repository.java\n│       │   ├── dto/{AuthDtos,${e}Dto,${e}Request}.java\n│       │   ├── service/${e}Service.java\n│       │   ├── controller/{Auth,${e}}Controller.java\n│       │   └── exception/GlobalExceptionHandler.java\n│       └── resources/\n│           ├── application.yml\n│           └── db/schema_${meta.tableName}.sql\n└── frontend/                           # Open in VS Code\n    ├── package.json\n    ├── vite.config.ts\n    ├── .env\n    └── src/\n        ├── main.tsx & App.tsx\n        ├── services/api.ts\n        └── pages/${e}Page.tsx\n\`\`\``,
          },
          {
            path: 'frontend/.env.example',
            language: 'env',
            content: `VITE_API_BASE_URL=http://localhost:8080/api`,
          },
        ],
        codeExplanation:
          'Establishes the exact package boundaries for Spring Boot and folder structure for React Vite.',
        runCommand: `cp frontend/.env.example frontend/.env`,
        expectedOutput: 'All backend Java packages and frontend/.env initialized.',
        testingGuide: 'Confirm frontend/.env is listed in .gitignore so local overrides stay untracked.',
      };

    case 10:
      return {
        ideName: 'MySQL Workbench / Architecture Docs',
        whereToCode: `docs/database-design-${meta.tableName}.md`,
        technologiesUsed: ['3NF Normalization', 'InnoDB Engine', 'B-Tree Indexing', 'Foreign Key Constraints'],
        whatBuilding: `3-Table Relational Database Design & Normalization Spec for ${dbName}.`,
        whyBuilding:
          'Designing 1NF/2NF/3NF tables, unique keys, and B-Tree indexes before running DDL prevents data anomalies and slow wildcard queries.',
        howToDoIt: [
          'Review the 3 tables in this schema: users, ' + meta.tableName + ', and ' + (meta.erEntities[2]?.name ?? 'relations') + '.',
          'Verify every natural unique identifier (email, reference_code) has a UNIQUE constraint.',
          'Verify search columns (title, category) carry B-Tree indexes for sub-50ms paginated queries.',
        ],
        files: [
          {
            path: `docs/database-design-${meta.tableName}.md`,
            language: 'md',
            content: `# Database Design — ${dbName} (MySQL 8 InnoDB)\n\n## Normalization Checklist (3NF)\n- **1NF:** Atomic columns across \`users\`, \`${meta.tableName}\`, and \`${meta.erEntities[2]?.name ?? 'relations'}\`.\n- **2NF:** Surrogate \`BIGINT AUTO_INCREMENT PRIMARY KEY\` on every table; no partial key dependencies.\n- **3NF:** Transitive attributes extracted into dedicated relational tables connected via Foreign Keys.\n\n## Table Summary\n${meta.erEntities
              .map((ent) => `### \`${ent.name}\`\n- **Columns:** ${ent.columns.join(', ')}\n- **Purpose / Relations:** ${ent.relations}`)
              .join('\n\n')}`,
          },
        ],
        codeExplanation:
          'Documents Third Normal Form (3NF) design decisions, primary/unique constraints, and B-Tree indexes for all 3 project tables.',
        expectedOutput: `3-table normalized schema specification verified for ${dbName}.`,
        testingGuide: 'Cross-check column names against the ER Diagram in Step 11 and SQL script in Step 12.',
      };

    case 11:
      return {
        ideName: 'DevSpace ER Visualizer + Mermaid',
        whereToCode: `docs/er-diagram-${meta.slug}.mmd`,
        technologiesUsed: ['Entity-Relationship Modeling', 'Crow’s-Foot Cardinality', 'Mermaid erDiagram', 'Foreign Keys'],
        whatBuilding: `Visual & Mermaid Entity-Relationship Diagram linking users, ${meta.tableName}, and ${meta.erEntities[2]?.name ?? 'relations'}.`,
        whyBuilding:
          'An ER diagram makes cardinality (1:N), primary keys (PK), foreign keys (FK), and unique constraints (UK) crystal clear before executing SQL DDL.',
        howToDoIt: [
          'Inspect the interactive ER diagram rendered above: click any table card to highlight its foreign-key relationships.',
          `Save docs/er-diagram-${meta.slug}.mmd in your repo so GitHub automatically renders the diagram in Markdown/Mermaid.`,
          'Proceed to Step 12 to execute the matching 3-table MySQL CREATE TABLE script.',
        ],
        files: [
          {
            path: `docs/er-diagram-${meta.slug}.mmd`,
            language: 'mermaid',
            content: buildMermaidErDiagram(meta),
          },
        ],
        codeExplanation:
          'Models the 3 relational entities and their exact PK/FK/UK cardinality connectors matching the MySQL schema in Step 12.',
        expectedOutput: `ER diagram verified: ${meta.erEntities.map((ent) => ent.name).join(' <-> ')}`,
        testingGuide: 'Click each entity card in the interactive ER diagram above to verify every FK column and cardinality.',
      };

    case 12:
      return {
        ideName: 'MySQL Workbench / MySQL 8 CLI',
        whereToCode: `backend/src/main/resources/db/schema_${meta.tableName}.sql`,
        technologiesUsed: ['MySQL 8', 'InnoDB Engine', 'FOREIGN KEY Constraints', 'SQL DDL + Seed Data'],
        whatBuilding: `Complete 3-table MySQL 8 schema (${dbName}), foreign keys, indexes, and starter seed rows.`,
        whyBuilding:
          'Running the DDL script first creates all 3 relational tables with real foreign-key enforcement and lets you verify sample rows in MySQL Workbench.',
        howToDoIt: [
          'Open MySQL Workbench (or run mysql -u root -p in terminal).',
          `Execute schema_${meta.tableName}.sql to create ${dbName}, users, ${meta.tableName}, and ${meta.erEntities[2]?.name ?? 'relations'}.`,
          `Run SHOW TABLES; and SELECT * FROM ${dbName}.${meta.tableName}; to verify the seeded sample row.`,
        ],
        files: [
          {
            path: `backend/src/main/resources/db/schema_${meta.tableName}.sql`,
            language: 'sql',
            content: buildFullSqlSchema(meta, dbName),
          },
        ],
        codeExplanation:
          `Creates the ${dbName} InnoDB database with UTF-8MB4 encoding, all 3 relational tables with FOREIGN KEY constraints, B-Tree search indexes, and starter seed data.`,
        runCommand: `mysql -u root -p < backend/src/main/resources/db/schema_${meta.tableName}.sql`,
        expectedOutput: `Database ${dbName} created | Tables: ${meta.erEntities.map((ent) => ent.name).join(', ')}`,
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
        testingGuide: 'Confirm create() throws IllegalStateException on duplicate codes so GlobalExceptionHandler returns HTTP 409 Conflict.',
      };

    case 16:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/controller/${e}Controller.java`,
        technologiesUsed: ['Spring Web MVC', '@RestController', 'ResponseEntity', '@PreAuthorize'],
        whatBuilding: `Domain CRUD controller ${e}Controller.java mapped to ${meta.endpoint}.`,
        whyBuilding:
          'Separates HTTP request binding, Pageable query extraction, and method-level RBAC guards cleanly from business logic.',
        howToDoIt: [
          `Create package com.javamastery.${p}.controller in IntelliJ IDEA.`,
          `Create ${e}Controller.java with GET (search + Pageable), POST, PUT, and @PreAuthorize("hasRole('ADMIN')") DELETE endpoints.`,
        ],
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/controller/${e}Controller.java`,
            language: 'java',
            content: `package com.javamastery.${p}.controller;\n\nimport com.javamastery.${p}.dto.${e}Dto;\nimport com.javamastery.${p}.dto.${e}Request;\nimport com.javamastery.${p}.service.${e}Service;\nimport jakarta.validation.Valid;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.data.domain.Page;\nimport org.springframework.data.domain.Pageable;\nimport org.springframework.http.HttpStatus;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.security.access.prepost.PreAuthorize;\nimport org.springframework.web.bind.annotation.*;\n\n@RestController\n@RequestMapping("${meta.endpoint}")\n@RequiredArgsConstructor\npublic class ${e}Controller {\n    private final ${e}Service service;\n\n    @GetMapping\n    public ResponseEntity<Page<${e}Dto>> list(\n        @RequestParam(required = false) String q,\n        Pageable pageable\n    ) {\n        return ResponseEntity.ok(service.list(q, pageable));\n    }\n\n    @PostMapping\n    public ResponseEntity<${e}Dto> create(@Valid @RequestBody ${e}Request req) {\n        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req));\n    }\n\n    @PutMapping("/{id}")\n    public ResponseEntity<${e}Dto> update(@PathVariable Long id, @Valid @RequestBody ${e}Request req) {\n        return ResponseEntity.ok(service.update(id, req));\n    }\n\n    @DeleteMapping("/{id}")\n    @PreAuthorize("hasRole('ADMIN')")\n    public ResponseEntity<Void> delete(@PathVariable Long id) {\n        service.delete(id);\n        return ResponseEntity.noContent().build();\n    }\n}`,
          },
        ],
        codeExplanation:
          `Exposes paginated GET, validated POST/PUT, and ADMIN-only DELETE REST routes at ${meta.endpoint}.`,
        expectedOutput: `Mapped routes: GET/POST/PUT/DELETE ${meta.endpoint}`,
        apiExample: `GET http://localhost:8080${meta.endpoint}?page=0&size=10\nAuthorization: Bearer <JWT>`,
        testingGuide: 'Keep @PreAuthorize("hasRole(\'ADMIN\')") on DELETE so non-admin accounts receive HTTP 403.',
      };

    case 17:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/controller/AuthController.java`,
        technologiesUsed: ['REST JSON Contracts', 'BCrypt PasswordEncoder', 'AuthController'],
        whatBuilding: 'Authentication REST API endpoints (/api/auth/register & /api/auth/login) and JSON response contracts.',
        whyBuilding:
          'Exposing dedicated register and login endpoints lets the React client exchange credentials for a signed JWT.',
        howToDoIt: [
          `Create AuthController.java inside com.javamastery.${p}.controller.`,
          'Hash passwords with passwordEncoder.encode(...) during registration and verify with passwordEncoder.matches(...) on login.',
          'Review docs/api-contract-*.json for exact status codes (201 Created, 200 OK, 409 Conflict).',
        ],
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/controller/AuthController.java`,
            language: 'java',
            content: `package com.javamastery.${p}.controller;\n\nimport com.javamastery.${p}.dto.AuthDtos.*;\nimport com.javamastery.${p}.entity.User;\nimport com.javamastery.${p}.repository.UserRepository;\nimport com.javamastery.${p}.security.JwtService;\nimport jakarta.validation.Valid;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.http.HttpStatus;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.security.crypto.password.PasswordEncoder;\nimport org.springframework.web.bind.annotation.*;\n\n@RestController\n@RequestMapping("/api/auth")\n@RequiredArgsConstructor\npublic class AuthController {\n    private final UserRepository userRepository;\n    private final PasswordEncoder passwordEncoder;\n    private final JwtService jwtService;\n\n    @PostMapping("/register")\n    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {\n        if (userRepository.existsByEmail(req.email().trim().toLowerCase())) {\n            throw new IllegalStateException("Email already registered");\n        }\n        User user = userRepository.save(User.builder()\n            .fullName(req.fullName().trim())\n            .email(req.email().trim().toLowerCase())\n            .passwordHash(passwordEncoder.encode(req.password()))\n            .role("ROLE_STUDENT")\n            .build());\n        String token = jwtService.generateToken(user);\n        return ResponseEntity.status(HttpStatus.CREATED)\n            .body(new AuthResponse(token, user.getEmail(), user.getFullName(), user.getRole()));\n    }\n\n    @PostMapping("/login")\n    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req) {\n        User user = userRepository.findByEmail(req.email().trim().toLowerCase())\n            .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));\n        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {\n            throw new IllegalArgumentException("Invalid email or password");\n        }\n        String token = jwtService.generateToken(user);\n        return ResponseEntity.ok(new AuthResponse(token, user.getEmail(), user.getFullName(), user.getRole()));\n    }\n}`,
          },
          {
            path: `docs/api-contract-${meta.slug}.json`,
            language: 'json',
            content: JSON.stringify(
              {
                register: { method: 'POST', url: '/api/auth/register', status: 201, returns: 'AuthResponse(token, email, fullName, role)' },
                login: { method: 'POST', url: '/api/auth/login', status: 200, returns: 'AuthResponse(token, email, fullName, role)' },
                list: { method: 'GET', url: `${meta.endpoint}?q=&page=0&size=20`, status: 200 },
                create: { method: 'POST', url: meta.endpoint, status: 201 },
                update: { method: 'PUT', url: `${meta.endpoint}/{id}`, status: 200 },
                delete: { method: 'DELETE', url: `${meta.endpoint}/{id}`, status: 204, roleRequired: 'ROLE_ADMIN' },
              },
              null,
              2
            ),
          },
        ],
        codeExplanation:
          'Implements /api/auth/register (201) and /api/auth/login (200) returning signed JWT tokens and documents all CRUD status codes.',
        expectedOutput: 'POST /api/auth/register -> 201 Created { "token": "eyJ...", "role": "ROLE_STUDENT" }',
        apiExample: 'POST http://localhost:8080/api/auth/login\nBody: { "email": "student@example.com", "password": "Secret@123" }',
        testingGuide: 'Test duplicate email registration and confirm GlobalExceptionHandler returns HTTP 409.',
      };

    case 18:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/dto/`,
        technologiesUsed: ['Java 21 Records', 'DTO Pattern', 'Entity Encapsulation'],
        whatBuilding: `Immutable response & auth DTO records (${e}Dto.java and AuthDtos.java).`,
        whyBuilding:
          'Returning JPA entities directly from controllers risks leaking password hashes and causes tight coupling with MySQL schemas.',
        howToDoIt: [
          `Create package com.javamastery.${p}.dto in IntelliJ IDEA.`,
          `Create ${e}Dto.java with static fromEntity(${e}) factory mapper.`,
          'Create AuthDtos.java defining AuthResponse, RegisterRequest, and LoginRequest records.',
        ],
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/dto/${e}Dto.java`,
            language: 'java',
            content: `package com.javamastery.${p}.dto;\n\nimport com.javamastery.${p}.entity.${e};\nimport java.time.Instant;\n\npublic record ${e}Dto(\n    Long id,\n    String referenceCode,\n    String title,\n    String category,\n    String statusLabel,\n    Instant createdAt\n) {\n    public static ${e}Dto fromEntity(${e} entity) {\n        return new ${e}Dto(\n            entity.getId(),\n            entity.getReferenceCode(),\n            entity.getTitle(),\n            entity.getCategory(),\n            entity.getStatusLabel(),\n            entity.getCreatedAt()\n        );\n    }\n}`,
          },
          {
            path: `backend/src/main/java/com/javamastery/${p}/dto/AuthDtos.java`,
            language: 'java',
            content: `package com.javamastery.${p}.dto;\n\nimport jakarta.validation.constraints.Email;\nimport jakarta.validation.constraints.NotBlank;\nimport jakarta.validation.constraints.Size;\n\npublic class AuthDtos {\n    public record RegisterRequest(\n        @NotBlank(message = "Full name is required") String fullName,\n        @Email(message = "Valid email required") @NotBlank String email,\n        @Size(min = 6, max = 64, message = "Password must be 6-64 chars") String password\n    ) {}\n\n    public record LoginRequest(\n        @Email @NotBlank String email,\n        @NotBlank String password\n    ) {}\n\n    public record AuthResponse(String token, String email, String fullName, String role) {}\n}`,
          },
        ],
        codeExplanation:
          'Uses immutable Java 21 records as strict API contracts, hiding internal JPA entities and password hashes.',
        expectedOutput: `DTO records compiled cleanly with zero entity exposure.`,
        testingGuide: 'Verify AuthResponse only returns token, email, fullName, and role—never passwordHash.',
      };

    case 19:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/dto/${e}Request.java`,
        technologiesUsed: ['Jakarta Bean Validation', '@NotBlank', '@Size', '@Valid'],
        whatBuilding: `Input validation DTO (${e}Request.java) enforcing field constraints before service execution.`,
        whyBuilding:
          'Validating request payloads at the controller boundary with @Valid rejects malformed JSON before touching the database.',
        howToDoIt: [
          `Add ${e}Request.java to com.javamastery.${p}.dto.`,
          'Ensure controller POST and PUT methods annotate @Valid @RequestBody.',
          'Test sending empty strings to confirm MethodArgumentNotValidException triggers.',
        ],
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/dto/${e}Request.java`,
            language: 'java',
            content: `package com.javamastery.${p}.dto;\n\nimport jakarta.validation.constraints.NotBlank;\nimport jakarta.validation.constraints.Size;\n\npublic record ${e}Request(\n    @NotBlank(message = "${meta.codeLabel} is required")\n    @Size(min = 2, max = 40, message = "${meta.codeLabel} must be 2-40 characters")\n    String referenceCode,\n\n    @NotBlank(message = "${meta.titleLabel} is required")\n    @Size(min = 2, max = 160, message = "${meta.titleLabel} must be 2-160 characters")\n    String title,\n\n    @NotBlank(message = "${meta.categoryLabel} is required")\n    @Size(min = 2, max = 80, message = "${meta.categoryLabel} must be 2-80 characters")\n    String category,\n\n    String statusLabel\n) {}`,
          },
        ],
        codeExplanation:
          'Applies Jakarta @NotBlank and @Size rules so invalid requests fail immediately with descriptive field messages.',
        expectedOutput: 'Invalid payloads fail validation before Service/JPA executes.',
        apiExample: `POST http://localhost:8080${meta.endpoint}\nBody: { "referenceCode": "", "title": "", "category": "" }`,
        testingGuide: 'Send blank referenceCode or short title in Postman and confirm field-level error keys return.',
      };

    case 20:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/exception/GlobalExceptionHandler.java`,
        technologiesUsed: ['@RestControllerAdvice', 'HttpStatus 400/403/409', 'Uniform JSON Errors'],
        whatBuilding: 'Centralized GlobalExceptionHandler.java mapping validation, duplicate, and RBAC errors to clean JSON.',
        whyBuilding:
          'Without @RestControllerAdvice, exceptions bubble up as raw Spring Whitelabel 500 pages instead of structured JSON that React can display cleanly.',
        howToDoIt: [
          `Create package com.javamastery.${p}.exception and add GlobalExceptionHandler.java.`,
          'Map MethodArgumentNotValidException & IllegalArgumentException -> 400 Bad Request.',
          'Map IllegalStateException & DataIntegrityViolationException -> 409 Conflict, and AccessDeniedException -> 403 Forbidden.',
        ],
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/exception/GlobalExceptionHandler.java`,
            language: 'java',
            content: `package com.javamastery.${p}.exception;\n\nimport org.springframework.dao.DataIntegrityViolationException;\nimport org.springframework.http.HttpStatus;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.security.access.AccessDeniedException;\nimport org.springframework.web.bind.MethodArgumentNotValidException;\nimport org.springframework.web.bind.annotation.ExceptionHandler;\nimport org.springframework.web.bind.annotation.RestControllerAdvice;\nimport java.util.HashMap;\nimport java.util.Map;\n\n@RestControllerAdvice\npublic class GlobalExceptionHandler {\n    @ExceptionHandler(MethodArgumentNotValidException.class)\n    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {\n        Map<String, String> fields = new HashMap<>();\n        ex.getBindingResult().getFieldErrors().forEach(e -> fields.put(e.getField(), e.getDefaultMessage()));\n        return ResponseEntity.badRequest().body(Map.of("error", "Validation failed", "fields", fields));\n    }\n\n    @ExceptionHandler(IllegalArgumentException.class)\n    public ResponseEntity<Map<String, String>> handleBadRequest(IllegalArgumentException ex) {\n        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", ex.getMessage()));\n    }\n\n    @ExceptionHandler({IllegalStateException.class, DataIntegrityViolationException.class})\n    public ResponseEntity<Map<String, String>> handleConflict(Exception ex) {\n        String msg = ex instanceof IllegalStateException ? ex.getMessage() : "Duplicate or conflicting record in database";\n        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", msg));\n    }\n\n    @ExceptionHandler(AccessDeniedException.class)\n    public ResponseEntity<Map<String, String>> handleForbidden(AccessDeniedException ex) {\n        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Insufficient role permissions"));\n    }\n}`,
          },
        ],
        codeExplanation:
          'Translates validation failures (400), duplicate constraints (409), and @PreAuthorize rejections (403) into uniform JSON objects.',
        expectedOutput: 'HTTP 400 / 403 / 409 JSON payloads with { "error": "..." }',
        apiExample: `POST duplicate code -> HTTP 409 Conflict { "error": "Duplicate code: ${meta.sampleCode}" }`,
        testingGuide: 'Submit duplicate referenceCode twice and confirm HTTP 409 Conflict returns instead of HTTP 500.',
      };

    case 21:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/config/SecurityConfig.java`,
        technologiesUsed: ['Spring Security 6', 'CORS Configuration', 'BCryptPasswordEncoder(12)', 'Stateless Sessions'],
        whatBuilding: 'SecurityConfig.java enabling stateless JWT filter chain, BCrypt hashing, and CORS for React localhost:5173.',
        whyBuilding:
          'Browsers block API requests from React (:5173) to Spring Boot (:8080) unless CorsConfigurationSource explicitly permits http://localhost:5173 and Authorization headers.',
        howToDoIt: [
          `Create package com.javamastery.${p}.config and add SecurityConfig.java.`,
          'Notice .cors(Customizer.withDefaults()) paired with the CorsConfigurationSource bean.',
          'Ensure /api/auth/** is permitAll() while all other endpoints require authentication.',
        ],
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/config/SecurityConfig.java`,
            language: 'java',
            content: `package com.javamastery.${p}.config;\n\nimport com.javamastery.${p}.security.JwtAuthenticationFilter;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.beans.factory.annotation.Value;\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport org.springframework.security.config.Customizer;\nimport org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;\nimport org.springframework.security.config.annotation.web.builders.HttpSecurity;\nimport org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;\nimport org.springframework.security.config.http.SessionCreationPolicy;\nimport org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;\nimport org.springframework.security.crypto.password.PasswordEncoder;\nimport org.springframework.security.web.SecurityFilterChain;\nimport org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;\nimport org.springframework.web.cors.CorsConfiguration;\nimport org.springframework.web.cors.CorsConfigurationSource;\nimport org.springframework.web.cors.UrlBasedCorsConfigurationSource;\nimport java.util.Arrays;\nimport java.util.List;\n\n@Configuration\n@EnableMethodSecurity\n@RequiredArgsConstructor\npublic class SecurityConfig {\n    private final JwtAuthenticationFilter jwtFilter;\n\n    @Value("\${app.cors.allowed-origins:http://localhost:5173}")\n    private String allowedOrigins;\n\n    @Bean\n    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {\n        return http\n            .cors(Customizer.withDefaults())\n            .csrf(AbstractHttpConfigurer::disable)\n            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))\n            .authorizeHttpRequests(auth -> auth\n                .requestMatchers("/api/auth/**").permitAll()\n                .anyRequest().authenticated())\n            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)\n            .build();\n    }\n\n    @Bean\n    public CorsConfigurationSource corsConfigurationSource() {\n        CorsConfiguration cfg = new CorsConfiguration();\n        cfg.setAllowedOrigins(Arrays.stream(allowedOrigins.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList());\n        cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));\n        cfg.setAllowedHeaders(List.of("Authorization", "Content-Type"));\n        cfg.setAllowCredentials(true);\n        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();\n        source.registerCorsConfiguration("/**", cfg);\n        return source;\n    }\n\n    @Bean\n    public PasswordEncoder passwordEncoder() {\n        return new BCryptPasswordEncoder(12);\n    }\n}`,
          },
        ],
        codeExplanation:
          'Configures stateless HTTP security, CORS origin rules for Vite (:5173), method-level @PreAuthorize support, and BCrypt cost-12 password hashing.',
        runCommand: 'cd backend && mvn spring-boot:run',
        expectedOutput: 'Tomcat started on port 8080 | SecurityFilterChain initialized with stateless policy.',
        testingGuide: `Call GET http://localhost:8080${meta.endpoint} without a token and confirm HTTP 403 Forbidden.`,
      };

    case 22:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/main/java/com/javamastery/${p}/security/`,
        technologiesUsed: ['JJWT 0.12.6', 'HMAC-SHA256', 'OncePerRequestFilter', 'SecurityContextHolder'],
        whatBuilding: 'JwtService.java (token signing & verification) and JwtAuthenticationFilter.java.',
        whyBuilding:
          'Stateless JWT authentication lets Spring Boot verify user identity and role on every request without storing server-side sessions.',
        howToDoIt: [
          `Create package com.javamastery.${p}.security and add JwtService.java + JwtAuthenticationFilter.java.`,
          'Ensure JWT_SECRET is at least 32 UTF-8 bytes so HMAC-SHA256 key creation succeeds.',
        ],
        files: [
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
          'Signs JWTs with HMAC-SHA256, extracts email & role claims on incoming Bearer headers, and populates Spring SecurityContextHolder.',
        expectedOutput: 'Authorized requests with Bearer <JWT> resolve SecurityContext principal & role.',
        apiExample: 'POST http://localhost:8080/api/auth/login -> 200 OK { "token": "eyJhbG...", "role": "ROLE_STUDENT" }',
        testingGuide: `Attach Authorization: Bearer <token> to GET http://localhost:8080${meta.endpoint} and verify 200 OK.`,
      };

    case 23:
      return {
        ideName: 'Visual Studio Code (VS Code)',
        whereToCode: 'frontend/index.html, frontend/tsconfig.json, frontend/src/main.tsx, index.css & vite-env.d.ts',
        technologiesUsed: ['React 19', 'TypeScript', 'Tailwind CSS v4', 'Vite 6 HTML + TS Config'],
        whatBuilding: 'Vite HTML entry point, TypeScript compiler config, React SPA root mount, and Tailwind CSS v4 import.',
        whyBuilding:
          'Vite serves frontend/index.html as its entry point and tsc -b reads frontend/tsconfig.json during npm run build, while vite-env.d.ts types import.meta.env.',
        howToDoIt: [
          'Open the frontend/ folder in VS Code.',
          'Create frontend/index.html and frontend/tsconfig.json so Vite and tsc -b know the root entry and React JSX rules.',
          'Create frontend/src/vite-env.d.ts, frontend/src/index.css (@import "tailwindcss";), and frontend/src/main.tsx.',
        ],
        files: [
          {
            path: 'frontend/index.html',
            language: 'html',
            content: `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>${meta.title}</title>\n  </head>\n  <body class="bg-slate-950 text-slate-100 antialiased">\n    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>`,
          },
          {
            path: 'frontend/tsconfig.json',
            language: 'json',
            content: JSON.stringify(
              {
                compilerOptions: {
                  target: 'ES2022',
                  useDefineForClassFields: true,
                  lib: ['ES2022', 'DOM', 'DOM.Iterable'],
                  module: 'ESNext',
                  skipLibCheck: true,
                  moduleResolution: 'bundler',
                  allowImportingTsExtensions: true,
                  resolveJsonModule: true,
                  isolatedModules: true,
                  noEmit: true,
                  jsx: 'react-jsx',
                  strict: true,
                },
                include: ['src'],
              },
              null,
              2
            ),
          },
          {
            path: 'frontend/src/main.tsx',
            language: 'tsx',
            content: `import { StrictMode } from 'react';\nimport { createRoot } from 'react-dom/client';\nimport { BrowserRouter } from 'react-router-dom';\nimport App from './App';\nimport './index.css';\n\ncreateRoot(document.getElementById('root')!).render(\n  <StrictMode>\n    <BrowserRouter>\n      <App />\n    </BrowserRouter>\n  </StrictMode>\n);`,
          },
          {
            path: 'frontend/src/index.css',
            language: 'css',
            content: `@import "tailwindcss";`,
          },
          {
            path: 'frontend/src/vite-env.d.ts',
            language: 'ts',
            content: `/// <reference types="vite/client" />`,
          },
        ],
        codeExplanation:
          'Provides Vite’s HTML root, strict TypeScript JSX config for tsc -b, React 19 BrowserRouter bootstrap, and Tailwind CSS v4.',
        expectedOutput: 'index.html, tsconfig.json, and src/main.tsx initialized cleanly.',
        testingGuide: 'Finish Steps 24–26 before starting npm run dev so App.tsx imports resolve cleanly.',
      };

    case 24:
      return {
        ideName: 'Visual Studio Code (VS Code)',
        whereToCode: 'frontend/src/App.tsx',
        technologiesUsed: ['React Router v7', 'Session JWT State', 'SPA Route Guards'],
        whatBuilding: `Client-side routing and JWT session state management in App.tsx for ${meta.title}.`,
        whyBuilding:
          'Centralizing token persistence inside App.tsx ensures page reloads preserve your active JWT session and redirect unknown paths cleanly.',
        howToDoIt: [
          'Create frontend/src/App.tsx in VS Code.',
          'Store the active JWT inside sessionStorage and pass onLogin / onLogout handlers down to pages.',
          `Continue to Steps 25 & 26 to add services/api.ts and pages/${e}Page.tsx before running npm run dev.`,
        ],
        files: [
          {
            path: 'frontend/src/App.tsx',
            language: 'tsx',
            content: `import { useState } from 'react';\nimport { Navigate, Route, Routes } from 'react-router-dom';\nimport { ${e}Page } from './pages/${e}Page';\n\nexport default function App() {\n  const [token, setToken] = useState<string>(() => sessionStorage.getItem('jwt') ?? '');\n\n  const handleLogin = (jwt: string) => {\n    sessionStorage.setItem('jwt', jwt);\n    setToken(jwt);\n  };\n\n  const handleLogout = () => {\n    sessionStorage.removeItem('jwt');\n    setToken('');\n  };\n\n  return (\n    <div className="min-h-screen bg-slate-950 text-slate-100">\n      <Routes>\n        <Route path="/" element={<${e}Page token={token} onLogin={handleLogin} onLogout={handleLogout} />} />\n        <Route path="*" element={<Navigate to="/" replace />} />\n      </Routes>\n    </div>\n  );\n}`,
          },
        ],
        codeExplanation:
          'Wires React Router v7 routes and synchronizes the active JWT across component mounts via sessionStorage.',
        expectedOutput: `App.tsx saved (references ./pages/${e}Page created in Step 26).`,
        testingGuide: `Complete Steps 25 & 26, then run npm run dev and verify unknown routes redirect to /.`,
      };

    case 25:
      return {
        ideName: 'Visual Studio Code (VS Code)',
        whereToCode: 'frontend/src/services/api.ts & frontend/vite.config.ts',
        technologiesUsed: ['Axios', 'Vite Dev Proxy', 'Bearer JWT Interceptor', 'CORS'],
        whatBuilding: 'The Frontend <-> Backend connector: Axios HTTP client + automatic JWT header + Vite proxy.',
        whyBuilding:
          'Every request flows from http://localhost:5173 -> Axios -> http://localhost:8080/api with Authorization: Bearer <token> attached automatically.',
        howToDoIt: [
          'In VS Code, create frontend/.env containing VITE_API_BASE_URL=http://localhost:8080/api.',
          'Create frontend/src/services/api.ts using axios.create({ baseURL }) and an interceptor that reads the JWT.',
          'Configure frontend/vite.config.ts with a /api proxy so relative API calls forward cleanly to localhost:8080.',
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
          'Connects React on port 5173 to Spring Boot on port 8080 using VITE_API_BASE_URL + Axios request interceptor + Vite /api proxy.',
        expectedOutput: 'Browser Network tab shows Request URL: http://localhost:8080/api/... -> 200 OK',
        apiExample: `Frontend (5173) -> api.get('${meta.endpoint.replace('/api', '')}') -> Spring Boot (8080) -> MySQL (3306)`,
        testingGuide: 'Inspect Network tab in Chrome DevTools and confirm Authorization: Bearer ... is sent on every API call.',
      };

    case 26: {
      const apiPath = meta.endpoint.replace(/^\/api/, '');
      return {
        ideName: 'Visual Studio Code (VS Code)',
        whereToCode: `frontend/src/pages/${e}Page.tsx`,
        technologiesUsed: ['React Hooks (useState, useEffect)', 'Axios Full CRUD (GET/POST/PUT/DELETE)', 'JWT Auth Form'],
        whatBuilding: `Complete CRUD React Page (Create, Read, Update, Delete + Search) connected to ${meta.endpoint}.`,
        whyBuilding:
          'Implementing all four CRUD operations—including inline Edit (PUT) and Delete (DELETE)—exercises every endpoint built in Spring Boot Step 16.',
        howToDoIt: [
          `Create frontend/src/pages/${e}Page.tsx in VS Code.`,
          'Notice handleCreate (POST), fetchRows (GET), handleUpdate (PUT), and handleDelete (DELETE) all share the Axios client.',
          'Note: DELETE requires ROLE_ADMIN in Spring Security—normal student accounts will cleanly display the 403 error message returned by GlobalExceptionHandler.',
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

  const [editingId, setEditingId] = useState<number | null>(null);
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

  const handleSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setError('');
    try {
      if (editingId !== null) {
        await api.put(\`${apiPath}/\${editingId}\`, { referenceCode, title, category, statusLabel: 'ACTIVE' });
        setEditingId(null);
      } else {
        await api.post('${apiPath}', { referenceCode, title, category, statusLabel: 'ACTIVE' });
      }
      setTitle('');
      fetchRows(search);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not save record');
    }
  };

  const startEdit = (row: ${e}Record) => {
    setEditingId(row.id);
    setReferenceCode(row.referenceCode);
    setTitle(row.title);
    setCategory(row.category);
  };

  const handleDelete = async (id: number) => {
    setError('');
    try {
      await api.delete(\`${apiPath}/\${id}\`);
      fetchRows(search);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Delete requires ROLE_ADMIN permissions');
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
      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
        <input value={referenceCode} onChange={(e) => setReferenceCode(e.target.value)} placeholder="${meta.codeLabel}"
          disabled={editingId !== null} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm disabled:opacity-60" required />
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="${meta.titleLabel}"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" required />
        <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="${meta.categoryLabel}"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" required />
        <button type="submit" className="rounded-lg bg-lime-400 px-4 py-2 text-sm font-semibold text-slate-950">
          {editingId !== null ? 'Update Record' : 'Add Record'}
        </button>
      </form>
      <div className="flex gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..."
          className="flex-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm" />
        <button onClick={() => fetchRows(search)} className="rounded-lg bg-slate-800 px-4 py-2 text-sm">Search</button>
      </div>
      {loading ? <p className="text-sm text-slate-400">Loading from MySQL...</p> : (
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900 px-4 py-3 text-sm">
              <div><span className="font-mono text-lime-400 mr-3">{r.referenceCode}</span><strong className="text-white">{r.title}</strong></div>
              <div className="flex items-center gap-3">
                <span className="text-slate-400">{r.category}</span>
                <button type="button" onClick={() => startEdit(r)} className="text-xs text-sky-400 hover:underline">Edit</button>
                <button type="button" onClick={() => handleDelete(r.id)} className="text-xs text-rose-400 hover:underline">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}`,
          },
        ],
        codeExplanation: `Implements complete Create (POST), Read/Search (GET), Update (PUT), and Admin-guarded Delete (DELETE) against ${meta.endpoint}.`,
        runCommand: 'cd frontend && npm run dev',
        expectedOutput: 'VITE ready on http://localhost:5173 | All 4 CRUD actions execute live via Axios.',
        apiExample: `PUT http://localhost:8080${meta.endpoint}/1\nAuthorization: Bearer <JWT>`,
        testingGuide: 'Create a row, click Edit to modify its title via PUT, reload browser, and verify persistence.',
      };
    }

    case 27:
      return {
        ideName: 'VS Code + IntelliJ IDEA + MySQL Workbench (All 3 Running)',
        whereToCode: `docs/integration-checklist-${meta.slug}.md`,
        technologiesUsed: ['Full-Stack Handshake', 'CORS Preflight (OPTIONS)', 'JWT Flow', 'MySQL Persistence'],
        whatBuilding: `End-to-end Frontend <-> Backend <-> MySQL live integration verification for ${meta.title}.`,
        whyBuilding:
          'Running all 3 tiers simultaneously validates that CORS preflight, JWT forwarding, JPA entity persistence, and React state refresh work seamlessly together.',
        howToDoIt: [
          `Terminal 1 (MySQL 8): Verify ${dbName} has tables from Step 12.`,
          'Terminal 2 (IntelliJ / backend): Run mvn spring-boot:run (confirm Tomcat started on 8080).',
          'Terminal 3 (VS Code / frontend): Run npm run dev, open http://localhost:5173, register, create & edit a row, then verify in MySQL Workbench.',
        ],
        files: [
          {
            path: `docs/integration-checklist-${meta.slug}.md`,
            language: 'md',
            content: `# End-to-End Integration Verification — ${meta.title}\n\n1. **MySQL (:3306):** \`SELECT * FROM ${dbName}.${meta.tableName};\` returns starter row.\n2. **Spring Boot (:8080):** Startup log prints \`Tomcat started on port 8080\`.\n3. **React Vite (:5173):** Register on \`http://localhost:5173\` -> Chrome DevTools Network shows \`POST /api/auth/register -> 201\`.\n4. **CORS + JWT:** \`GET ${meta.endpoint}\` carries \`Authorization: Bearer <token>\` -> \`200 OK\`.\n5. **Reload Persistence:** Hard-refresh browser (\`Ctrl/Cmd+Shift+R\`); newly created rows remain visible from MySQL.`,
          },
        ],
        codeExplanation:
          'Walks through verifying the live data pipeline across React (5173), Spring Boot (8080), and MySQL (3306).',
        runCommand: 'Terminal 1: cd backend && mvn spring-boot:run   |   Terminal 2: cd frontend && npm run dev',
        expectedOutput: `React UI on http://localhost:5173 loads & mutates live rows in MySQL (${dbName}).`,
        apiExample: `POST http://localhost:8080${meta.endpoint}\nAuthorization: Bearer <JWT>`,
        testingGuide: 'Create a record in the React UI, hard-reload the page, and confirm the row persists from MySQL.',
      };

    case 28:
      return {
        ideName: 'Postman / Terminal curl',
        whereToCode: `scripts/test-api-${meta.slug}.sh`,
        technologiesUsed: ['Postman', 'curl', 'REST JSON Contracts'],
        whatBuilding: `Automated Postman / curl API smoke test verifying Register -> GET -> POST -> PUT for ${meta.title}.`,
        whyBuilding:
          'Testing the Spring Boot backend independently proves your database, DTO validation, and JWT security work before debugging React.',
        howToDoIt: [
          'Keep Spring Boot running on http://localhost:8080.',
          'Run the curl script below (or import matching requests into Postman).',
          'Confirm unauthenticated GET returns 403 and authenticated POST/PUT returns 201/200.',
        ],
        files: [
          {
            path: `scripts/test-api-${meta.slug}.sh`,
            language: 'bash',
            content: `# 1. Confirm unauthenticated request is blocked (expect 403)\ncurl -s -o /dev/null -w "Unauth GET status: %{http_code}\\n" "http://localhost:8080${meta.endpoint}"\n\n# 2. Register user & grab JWT token\nTOKEN=$(curl -s -X POST http://localhost:8080/api/auth/register \\\n  -H "Content-Type: application/json" \\\n  -d '{"fullName":"Test Student","email":"qa@example.com","password":"Password@123"}' | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8'));console.log(d.token||'')")\n\n# 3. List existing rows from MySQL\ncurl -s -H "Authorization: Bearer $TOKEN" "http://localhost:8080${meta.endpoint}?page=0&size=10"\n\n# 4. Create a new row\ncurl -s -X POST "http://localhost:8080${meta.endpoint}" \\\n  -H "Authorization: Bearer $TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -d '{"referenceCode":"QA-101","title":"Verified Item","category":"Core"}'\n\n# 5. Update row #1\ncurl -s -X PUT "http://localhost:8080${meta.endpoint}/1" \\\n  -H "Authorization: Bearer $TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -d '{"referenceCode":"${meta.sampleCode}","title":"Updated Title","category":"${meta.sampleCategory}"}'`,
          },
        ],
        codeExplanation: 'Executes an authenticated end-to-end API flow capturing the JWT from /api/auth/register and verifying GET, POST, and PUT.',
        runCommand: `bash scripts/test-api-${meta.slug}.sh`,
        expectedOutput: `Unauth GET status: 403 | HTTP 201 Created | Updated Title JSON returned`,
        apiExample: `POST http://localhost:8080${meta.endpoint}\nAuthorization: Bearer <TOKEN>`,
        testingGuide: 'Verify unauthenticated GET returns 403 and authenticated POST returns 201.',
      };

    case 29:
      return {
        ideName: 'IntelliJ IDEA Community',
        whereToCode: `backend/src/test/java/com/javamastery/${p}/${e}ServiceTest.java`,
        technologiesUsed: ['JUnit 5', 'Mockito', 'Maven Surefire'],
        whatBuilding: `JUnit 5 + Mockito unit test suite for ${e}Service verifying duplicate rejection and record creation.`,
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
            content: `package com.javamastery.${p};\n\nimport com.javamastery.${p}.dto.${e}Request;\nimport com.javamastery.${p}.entity.${e};\nimport com.javamastery.${p}.repository.${e}Repository;\nimport com.javamastery.${p}.service.${e}Service;\nimport org.junit.jupiter.api.Test;\nimport org.junit.jupiter.api.extension.ExtendWith;\nimport org.mockito.InjectMocks;\nimport org.mockito.Mock;\nimport org.mockito.junit.jupiter.MockitoExtension;\nimport static org.junit.jupiter.api.Assertions.*;\nimport static org.mockito.ArgumentMatchers.any;\nimport static org.mockito.Mockito.when;\n\n@ExtendWith(MockitoExtension.class)\nclass ${e}ServiceTest {\n    @Mock private ${e}Repository repository;\n    @InjectMocks private ${e}Service service;\n\n    @Test\n    void rejectsDuplicateReferenceCode() {\n        when(repository.existsByReferenceCode("${meta.sampleCode}")).thenReturn(true);\n        assertThrows(IllegalStateException.class, () ->\n            service.create(new ${e}Request("${meta.sampleCode}", "${meta.sampleTitle}", "${meta.sampleCategory}", "ACTIVE")));\n    }\n\n    @Test\n    void createsValidRecord() {\n        when(repository.existsByReferenceCode("NEW-01")).thenReturn(false);\n        when(repository.save(any(${e}.class))).thenAnswer(inv -> {\n            ${e} saved = inv.getArgument(0);\n            saved.setId(10L);\n            return saved;\n        });\n        var dto = service.create(new ${e}Request("NEW-01", "Valid Entry", "${meta.sampleCategory}", "ACTIVE"));\n        assertEquals(10L, dto.id());\n        assertEquals("NEW-01", dto.referenceCode());\n    }\n}`,
          },
        ],
        codeExplanation: 'Mocks JpaRepository with Mockito so duplicate-rejection and happy-path creation logic execute in milliseconds.',
        runCommand: 'cd backend && mvn test',
        expectedOutput: `Tests run: 2, Failures: 0, Errors: 0 — BUILD SUCCESS`,
        testingGuide: 'Run mvn test and confirm both JUnit 5 tests pass green.',
      };

    case 30:
      return {
        ideName: 'Chrome DevTools + IntelliJ Console',
        whereToCode: `docs/troubleshooting-${meta.slug}.json`,
        technologiesUsed: ['CORS Headers', 'MySQL JDBC Diagnostics', 'JWT Claims Debugging'],
        whatBuilding: 'Step-by-step troubleshooting playbook for the 4 most common Full-Stack startup issues.',
        whyBuilding:
          'Every developer runs into CORS errors, MySQL password mismatches, or missing JWT headers—knowing how to read the exact symptom fixes blockers fast.',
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

    case 31:
      return {
        ideName: 'VS Code Terminal (Git)',
        whereToCode: '.gitignore & docs/git-workflow.md',
        technologiesUsed: ['Git', 'GitHub', '.gitignore Secret Hygiene'],
        whatBuilding: 'Secret-safe .gitignore rules and clean branch/commit workflow for GitHub.',
        whyBuilding:
          'Pushing .env files, node_modules, or compiled Maven target/ JARs bloats repositories and exposes local database passwords.',
        howToDoIt: [
          'Create .gitignore in the project root excluding .env, target/, node_modules/, and dist/.',
          'Initialize Git, commit clean source files, and push to your GitHub portfolio repository.',
        ],
        files: [
          {
            path: '.gitignore',
            language: 'bash',
            content: `# Secrets & local env\n.env\nfrontend/.env\n*.local\n\n# Java / Maven / IntelliJ\nbackend/target/\n.idea/\n*.iml\n\n# Node / Vite\nfrontend/node_modules/\nfrontend/dist/`,
          },
          {
            path: 'docs/git-workflow.md',
            language: 'md',
            content: `# Git & GitHub Workflow\n\n\`\`\`bash\ngit init\ngit status # Confirm .env and node_modules are NOT listed\ngit add .\ngit commit -m "feat: complete ${meta.title} full-stack app"\ngit branch -M main\ngit remote add origin https://github.com/<your-username>/${meta.slug}.git\ngit push -u origin main\n\`\`\``,
          },
        ],
        codeExplanation:
          'Protects secrets and build artifacts from being committed and documents clean GitHub push commands.',
        runCommand: 'git status && git log -n 3 --oneline',
        expectedOutput: 'Clean Git working tree with .env, target/, and node_modules/ ignored.',
        testingGuide: 'Run git status before git add . to double-check no .env file appears.',
      };

    case 32:
      return {
        ideName: 'Docker + Maven + Vite Build',
        whereToCode: 'backend/Dockerfile & docs/deployment-guide.md',
        technologiesUsed: ['Multi-Stage Docker Build', 'Executable Spring Boot JAR', 'Vite Static Bundle'],
        whatBuilding: `Production Dockerfile for Spring Boot backend and deployment checklist for ${meta.title}.`,
        whyBuilding:
          'Packaging Spring Boot as a self-contained executable JAR and building frontend/dist/ readies your app for cloud platforms like Render, Railway, or AWS.',
        howToDoIt: [
          'Create backend/Dockerfile using eclipse-temurin:21-jre.',
          'Run cd backend && mvn clean package -DskipTests to generate target/*.jar.',
          'Run cd frontend && npm run build to verify dist/ compiles with zero TypeScript errors.',
        ],
        files: [
          {
            path: 'backend/Dockerfile',
            language: 'bash',
            content: `FROM maven:3.9-eclipse-temurin-21 AS build\nWORKDIR /app\nCOPY pom.xml .\nCOPY src ./src\nRUN mvn clean package -DskipTests\n\nFROM eclipse-temurin:21-jre\nWORKDIR /app\nCOPY --from=build /app/target/*.jar app.jar\nEXPOSE 8080\nENTRYPOINT ["java", "-jar", "app.jar"]`,
          },
          {
            path: 'docs/deployment-guide.md',
            language: 'md',
            content: `# Production Deployment — ${meta.title}\n\n1. **Database:** Provision managed MySQL 8 and run \`schema_${meta.tableName}.sql\`.\n2. **Backend Env Vars:** Set \`DB_USERNAME\`, \`DB_PASSWORD\`, \`JWT_SECRET\`, and \`app.cors.allowed-origins\` to your deployed frontend URL.\n3. **Frontend Env Var:** Set \`VITE_API_BASE_URL\` to your HTTPS backend API URL before \`npm run build\`.`,
          },
        ],
        codeExplanation:
          'Defines a multi-stage Maven -> JRE 21 Docker image and lists required production environment variables.',
        runCommand: 'cd backend && mvn clean package -DskipTests && cd ../frontend && npm run build',
        expectedOutput: 'Executable JAR created in backend/target/ | Vite built frontend/dist/ cleanly.',
        testingGuide: 'Verify dist/index.html and target/*.jar build with zero errors.',
      };

    default:
      return {
        ideName: 'IntelliJ IDEA + VS Code + Terminal',
        whereToCode: `scripts/verify-${meta.slug}.sh`,
        technologiesUsed: ['Full-Stack Demo', 'Maven Test Suite', 'Vite Production Build', 'Live Walkthrough'],
        whatBuilding: `Final pre-demo verification script & presentation walkthrough for ${meta.title}.`,
        whyBuilding:
          'Running a single automated check across MySQL, Spring Boot unit tests, and React build guarantees zero surprises during live interviews or project viva.',
        howToDoIt: [
          'Run scripts/verify-*.sh to confirm MySQL tables, JUnit 5 tests, and Vite production build all pass.',
          'Walk an interviewer through: Register -> JWT Network header -> Create -> Edit -> Search -> MySQL Workbench query.',
          'Switch to the Interview Q&A tab above to practice defending your architecture choices.',
        ],
        files: [
          {
            path: `scripts/verify-${meta.slug}.sh`,
            language: 'bash',
            content: `# 1. Start MySQL 8 and verify all 3 tables exist\nmysql -u root -p -e "SHOW TABLES IN ${dbName};"\n\n# 2. Run Spring Boot Tests & Build JAR\ncd backend && mvn clean test package\n\n# 3. Build React Production Bundle\ncd ../frontend && npm install && npm run build\n\n# 4. Start Live Demo Terminals\n# Terminal A: cd backend && mvn spring-boot:run\n# Terminal B: cd frontend && npm run dev`,
          },
        ],
        codeExplanation:
          'Validates database schema, Maven JUnit 5 tests + JAR packaging, and Vite TypeScript build ahead of live demonstration.',
        runCommand: `cd backend && mvn test && cd ../frontend && npm run build`,
        expectedOutput: 'Maven BUILD SUCCESS | Vite built dist/ cleanly | Ready to demo on http://localhost:5173',
        testingGuide: `Launch MySQL -> Spring Boot (:8080) -> React Vite (:5173) and walk through Register, Create, Edit, Search, and Persistence.`,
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
      '    index.html',
      '    tsconfig.json',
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
