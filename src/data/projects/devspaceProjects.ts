import { DevSpaceProject, ProjectFile, ProjectStep } from '../../types/domain';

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
  functionalRequirements: string[];
  nonFunctionalRequirements: string[];
  erEntities: { name: string; columns: string[]; relations: string }[];
  sampleFields: string;
  sampleJson: string;
  sampleSqlRow: string;
}

const PROJECT_METAS: ProjectMeta[] = [
  {
    id: 'proj-1',
    slug: 'student-management-system',
    number: 1,
    title: 'Student Management System',
    tagline: 'Full-stack campus registry with search, pagination, JWT auth, and Admin CRUD',
    problemStatement: 'Universities struggle with fragmented spreadsheets for enrollment, GPA tracking, and department assignments. Build a centralized Spring Boot + MySQL + React portal.',
    difficulty: 'BEGINNER',
    estimatedHours: 14,
    xpReward: 500,
    pkg: 'studentms',
    tableName: 'students',
    entityName: 'Student',
    endpoint: '/api/students',
    functionalRequirements: [
      'Student registration and JWT login',
      'Add, update, delete, and view student records',
      'Server-side search by name/roll number and Pageable pagination',
      'Role-guarded Admin dashboard for bulk management',
    ],
    nonFunctionalRequirements: [
      'BCrypt password hashing (cost 12)',
      'P95 paginated query latency under 50ms via B-Tree indexes',
      'Responsive mobile-first React table and form validation',
    ],
    erEntities: [
      { name: 'users', columns: ['id PK', 'email UNIQUE', 'password_hash', 'role'], relations: '1:1 with students' },
      { name: 'students', columns: ['id PK', 'roll_no UNIQUE', 'full_name', 'department', 'gpa'], relations: 'N:1 with departments' },
      { name: 'departments', columns: ['id PK', 'code UNIQUE', 'name'], relations: '1:N with students' },
    ],
    sampleFields: 'private String rollNo;\n    private String fullName;\n    private String department;\n    private Double gpa;',
    sampleJson: '{ "id": 1, "rollNo": "CS2026-014", "fullName": "Aanya Verma", "department": "Computer Science", "gpa": 9.2 }',
    sampleSqlRow: '| 1 | CS2026-014 | Aanya Verma | Computer Science | 9.20 |',
  },
  {
    id: 'proj-2',
    slug: 'employee-management-system',
    number: 2,
    title: 'Employee Management System',
    tagline: 'HR directory with department hierarchy, RBAC permissions, and employee search',
    problemStatement: 'Growing tech companies need an auditable employee portal tracking departments, designations, salaries, and role-based HR access.',
    difficulty: 'BEGINNER',
    estimatedHours: 16,
    xpReward: 550,
    pkg: 'employeems',
    tableName: 'employees',
    entityName: 'Employee',
    endpoint: '/api/employees',
    functionalRequirements: [
      'Employee CRUD with department foreign-key binding',
      'Department creation and headcount aggregation',
      'Multi-field employee search (name, role, department)',
      'Role-based access control (HR_ADMIN vs EMPLOYEE)',
    ],
    nonFunctionalRequirements: [
      'Salary fields masked from unauthorized employee roles',
      'Stateless JWT authentication with @PreAuthorize guards',
      'Zero N+1 queries via JOIN FETCH department loading',
    ],
    erEntities: [
      { name: 'departments', columns: ['id PK', 'name UNIQUE', 'location'], relations: '1:N with employees' },
      { name: 'employees', columns: ['id PK', 'emp_code UNIQUE', 'full_name', 'designation', 'department_id FK'], relations: 'N:1 with departments' },
      { name: 'audit_logs', columns: ['id PK', 'actor_id', 'action', 'created_at'], relations: 'Tracks HR updates' },
    ],
    sampleFields: 'private String empCode;\n    private String fullName;\n    private String designation;\n    private String departmentName;',
    sampleJson: '{ "id": 12, "empCode": "EMP-409", "fullName": "Rohan Kulkarni", "designation": "Senior Java Engineer", "departmentName": "Platform" }',
    sampleSqlRow: '| 12 | EMP-409 | Rohan Kulkarni | Senior Java Engineer | Platform |',
  },
  {
    id: 'proj-3',
    slug: 'online-quiz-application',
    number: 3,
    title: 'Online Quiz Application',
    tagline: 'Timed assessment platform with server-side grading, history, and global leaderboard',
    problemStatement: 'Assessments often leak answer keys in frontend JSON or allow client-side score tampering. Build an authoritative Spring Boot quiz engine.',
    difficulty: 'INTERMEDIATE',
    estimatedHours: 18,
    xpReward: 600,
    pkg: 'quizapp',
    tableName: 'quizzes',
    entityName: 'Quiz',
    endpoint: '/api/quizzes',
    functionalRequirements: [
      'Separate Admin and Student authentication flows',
      'Admin question bank CRUD with 4 options and explanations',
      'Timed quiz attempts without exposing correctOptionId early',
      'Server-side score calculation and ranked leaderboard',
    ],
    nonFunctionalRequirements: [
      'Transactional attempt persistence (@Transactional)',
      'Strict DTO separation hiding answer flags pre-submit',
      'Indexed leaderboard query under 30ms',
    ],
    erEntities: [
      { name: 'quizzes', columns: ['id PK', 'title', 'time_limit_sec', 'passing_pct'], relations: '1:N with questions' },
      { name: 'questions', columns: ['id PK', 'quiz_id FK', 'prompt', 'difficulty'], relations: '1:N with options' },
      { name: 'quiz_attempts', columns: ['id PK', 'user_id FK', 'quiz_id FK', 'score', 'passed'], relations: 'Tracks attempts' },
    ],
    sampleFields: 'private String title;\n    private Integer timeLimitSeconds;\n    private Integer passingPercentage;',
    sampleJson: '{ "id": 5, "title": "Spring Data JPA Mastery", "timeLimitSeconds": 300, "passingPercentage": 70 }',
    sampleSqlRow: '| 5 | Spring Data JPA Mastery | 300 | 70 |',
  },
  {
    id: 'proj-4',
    slug: 'e-commerce-application',
    number: 4,
    title: 'E-Commerce Application',
    tagline: 'Product catalog, persistent cart, atomic stock checkout, and order management',
    problemStatement: 'Online storefronts must prevent overselling inventory under concurrent checkouts while keeping product discovery fast.',
    difficulty: 'ADVANCED',
    estimatedHours: 24,
    xpReward: 750,
    pkg: 'ecommerce',
    tableName: 'products',
    entityName: 'Product',
    endpoint: '/api/products',
    functionalRequirements: [
      'Customer registration, login, and profile management',
      'Filterable product catalog and detailed product views',
      'Persistent shopping cart and transactional order placement',
      'Payment intent abstraction and Admin inventory panel',
    ],
    nonFunctionalRequirements: [
      'Atomic stock decrement inside REPEATABLE READ transaction',
      'Exact DECIMAL(10,2) / BigDecimal currency arithmetic',
      'Idempotency keys on checkout requests',
    ],
    erEntities: [
      { name: 'products', columns: ['id PK', 'sku UNIQUE', 'name', 'price DECIMAL(10,2)', 'stock_qty'], relations: '1:N with order_items' },
      { name: 'orders', columns: ['id PK', 'user_id FK', 'status', 'total_amount'], relations: '1:N with order_items' },
      { name: 'order_items', columns: ['id PK', 'order_id FK', 'product_id FK', 'qty', 'unit_price'], relations: 'Line items' },
    ],
    sampleFields: 'private String sku;\n    private String name;\n    private java.math.BigDecimal price;\n    private Integer stockQty;',
    sampleJson: '{ "id": 8, "sku": "MECH-KB-01", "name": "Keychron Developer Edition", "price": 129.00, "stockQty": 42 }',
    sampleSqlRow: '| 8 | MECH-KB-01 | Keychron Developer Edition | 129.00 | 42 |',
  },
  {
    id: 'proj-5',
    slug: 'job-portal',
    number: 5,
    title: 'Job Portal',
    tagline: 'Two-sided hiring platform with student/recruiter roles, resume upload, and status tracking',
    problemStatement: 'Connect engineering graduates and recruiters with structured job filtering, secure resume storage, and live application status pipelines.',
    difficulty: 'ADVANCED',
    estimatedHours: 22,
    xpReward: 700,
    pkg: 'jobportal',
    tableName: 'job_postings',
    entityName: 'JobPosting',
    endpoint: '/api/jobs',
    functionalRequirements: [
      'Dual Student and Recruiter registration with distinct roles',
      'Recruiter job posting creation and applicant review',
      'Keyword + location + salary job search',
      'Path-confined PDF resume upload and application tracking',
    ],
    nonFunctionalRequirements: [
      'Strict Path.normalize() confinement blocking traversal on uploads',
      'Unique composite key preventing duplicate applications',
      'Mime-type and max file size enforcement',
    ],
    erEntities: [
      { name: 'job_postings', columns: ['id PK', 'recruiter_id FK', 'title', 'company', 'location'], relations: '1:N with applications' },
      { name: 'applications', columns: ['id PK', 'job_id FK', 'student_id FK', 'resume_path', 'status'], relations: 'UNIQUE(job_id, student_id)' },
    ],
    sampleFields: 'private String title;\n    private String company;\n    private String location;\n    private String workMode;',
    sampleJson: '{ "id": 21, "title": "Junior Java Full-Stack Engineer", "company": "CloudScale Labs", "location": "Bengaluru", "workMode": "HYBRID" }',
    sampleSqlRow: '| 21 | Junior Java Full-Stack Engineer | CloudScale Labs | Bengaluru | HYBRID |',
  },
  {
    id: 'proj-6',
    slug: 'learning-management-system',
    number: 6,
    title: 'Learning Management System',
    tagline: 'Course enrollment, lesson progress engine, assessments, and verified certificates',
    problemStatement: 'Build a complete multi-instructor LMS managing enrollments, sequential lesson completion, quizzes, and verifiable completion certificates.',
    difficulty: 'ADVANCED',
    estimatedHours: 26,
    xpReward: 800,
    pkg: 'lms',
    tableName: 'lms_courses',
    entityName: 'LmsCourse',
    endpoint: '/api/lms/courses',
    functionalRequirements: [
      'Course & lesson authoring with ordered modules',
      'Student course enrollment and idempotent lesson progress tracking',
      'Module quizzes and completion percentage calculation',
      'Unique verifiable certificate generation on 100% completion',
    ],
    nonFunctionalRequirements: [
      'Unique enrollment constraints preventing duplicate seats',
      'Automated certificate code generation (UUID/HMAC)',
      'Lazy-loaded module tree DTOs for fast course overview',
    ],
    erEntities: [
      { name: 'lms_courses', columns: ['id PK', 'slug UNIQUE', 'title', 'instructor_id FK'], relations: '1:N with lessons' },
      { name: 'enrollments', columns: ['id PK', 'user_id FK', 'course_id FK', 'progress_pct'], relations: 'UNIQUE(user_id, course_id)' },
      { name: 'certificates', columns: ['id PK', 'cert_code UNIQUE', 'user_id FK', 'course_id FK'], relations: 'Issued at 100%' },
    ],
    sampleFields: 'private String slug;\n    private String title;\n    private String instructorName;\n    private Integer lessonCount;',
    sampleJson: '{ "id": 3, "slug": "spring-boot-microservices", "title": "Spring Boot Microservices", "instructorName": "Vikram Rao", "lessonCount": 24 }',
    sampleSqlRow: '| 3 | spring-boot-microservices | Spring Boot Microservices | Vikram Rao | 24 |',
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

function buildStepFiles(meta: ProjectMeta, stepNumber: number, stepTitle: string): {
  files: ProjectFile[];
  whatBuilding: string;
  whyBuilding: string;
  codeExplanation: string;
  expectedOutput: string;
  apiExample?: string;
  dbResult?: string;
  testingGuide: string;
} {
  const e = meta.entityName;
  const eLow = e.charAt(0).toLowerCase() + e.slice(1);
  const p = meta.pkg;

  switch (stepNumber) {
    case 1:
    case 2:
    case 3:
    case 4:
    case 5:
    case 6:
      return {
        whatBuilding: `${stepTitle} specification for ${meta.title}.`,
        whyBuilding: 'Clear engineering specs prevent scope creep, clarify security boundaries, and align database + API contracts before coding.',
        files: [
          {
            path: `docs/${meta.slug}-spec.json`,
            language: 'json',
            content: JSON.stringify(
              {
                project: meta.title,
                phase: stepTitle,
                problem: meta.problemStatement,
                stack: ['React 19', 'TypeScript', 'Axios', 'Spring Boot 3.4', 'Spring Security + JWT', 'MySQL 8'],
                functionalRequirements: meta.functionalRequirements,
                nonFunctionalRequirements: meta.nonFunctionalRequirements,
              },
              null,
              2
            ),
          },
        ],
        codeExplanation: `Defines ${stepTitle} formally as versioned project documentation inside docs/.`,
        expectedOutput: `Specification approved: ${meta.functionalRequirements.length} core flows & ${meta.nonFunctionalRequirements.length} quality SLAs.`,
        testingGuide: 'Review requirements with stakeholders and confirm every functional flow maps to a REST endpoint and MySQL table.',
      };

    case 7:
    case 8:
    case 9:
      return {
        whatBuilding: `${stepTitle} for ${meta.title} separating React client and Spring Boot Maven server.`,
        whyBuilding: 'Clean layered folders and externalized environment variables let teams develop frontend and backend in parallel.',
        files: [
          {
            path: `backend/src/main/resources/application.yml`,
            language: 'yaml',
            content: `server:\n  port: 8080\nspring:\n  datasource:\n    url: jdbc:mysql://localhost:3306/${p}_db?useSSL=false&serverTimezone=UTC\n    username: \${DB_USERNAME}\n    password: \${DB_PASSWORD}\n  jpa:\n    hibernate:\n      ddl-auto: validate`,
          },
        ],
        codeExplanation: 'Configures HikariCP MySQL datasource and validates JPA schema alignment on startup without hardcoded credentials.',
        expectedOutput: 'Tomcat initialized on port 8080 | HikariPool-1 - Start completed.',
        testingGuide: 'Run mvn spring-boot:run with DB_USERNAME and DB_PASSWORD exported and verify /actuator/health or /api health.',
      };

    case 10:
    case 11:
    case 12:
      return {
        whatBuilding: `Normalized MySQL 8 schema and constraints for ${meta.tableName}.`,
        whyBuilding: 'Primary keys, unique constraints, and B-Tree indexes enforce data integrity and keep searches sub-50ms.',
        files: [
          {
            path: `backend/src/main/resources/db/schema_${meta.tableName}.sql`,
            language: 'sql',
            content: `CREATE DATABASE IF NOT EXISTS ${p}_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\nUSE ${p}_db;\n\nCREATE TABLE ${meta.tableName} (\n  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n  reference_code VARCHAR(40) NOT NULL UNIQUE,\n  payload_title VARCHAR(160) NOT NULL,\n  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n  INDEX idx_${meta.tableName}_title (payload_title)\n) ENGINE=InnoDB;`,
          },
        ],
        codeExplanation: `Creates ${meta.tableName} with InnoDB ACID support, UTF-8MB4 encoding, and an index on payload_title.`,
        expectedOutput: 'Query OK, 0 rows affected (0.02 sec)',
        dbResult: meta.sampleSqlRow,
        testingGuide: `Execute schema_${meta.tableName}.sql in MySQL Workbench or CLI and run SHOW INDEX FROM ${meta.tableName};.`,
      };

    case 13:
      return {
        whatBuilding: `JPA @Entity class ${e}.java mapped to ${meta.tableName}.`,
        whyBuilding: 'Maps Java domain objects cleanly to MySQL rows with Hibernate.',
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/entity/${e}.java`,
            language: 'java',
            content: `package com.javamastery.${p}.entity;\n\nimport jakarta.persistence.*;\nimport lombok.*;\n\n@Entity\n@Table(name = "${meta.tableName}")\n@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder\npublic class ${e} {\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n\n    ${meta.sampleFields}\n}`,
          },
        ],
        codeExplanation: `Uses @Entity, @Table, and @GeneratedValue(IDENTITY) matching MySQL AUTO_INCREMENT.`,
        expectedOutput: `Hibernate mapped entity com.javamastery.${p}.entity.${e} -> table ${meta.tableName}.`,
        dbResult: meta.sampleSqlRow,
        testingGuide: 'Start Spring Boot with spring.jpa.hibernate.ddl-auto=validate to confirm column types match MySQL.',
      };

    case 14:
      return {
        whatBuilding: `Spring Data JPA Repository ${e}Repository.java with pagination and search.`,
        whyBuilding: 'Eliminates JDBC boilerplate while supporting scalable Pageable queries.',
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/repository/${e}Repository.java`,
            language: 'java',
            content: `package com.javamastery.${p}.repository;\n\nimport com.javamastery.${p}.entity.${e};\nimport org.springframework.data.domain.Page;\nimport org.springframework.data.domain.Pageable;\nimport org.springframework.data.jpa.repository.JpaRepository;\n\npublic interface ${e}Repository extends JpaRepository<${e}, Long> {\n    Page<${e}> findAll(Pageable pageable);\n}`,
          },
        ],
        codeExplanation: `Extends JpaRepository<${e}, Long> providing save, findById, deleteById, and Pageable sorting out of the box.`,
        expectedOutput: `Generated proxy bean ${e}RepositoryImpl at startup.`,
        testingGuide: 'Verify via @DataJpaTest with an integration test inserting and paging 25 rows.',
      };

    case 15:
      return {
        whatBuilding: `Transactional Service layer ${e}Service.java.`,
        whyBuilding: 'Keeps business rules, DTO mapping, and @Transactional boundaries cleanly separated from HTTP controllers.',
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/service/${e}Service.java`,
            language: 'java',
            content: `package com.javamastery.${p}.service;\n\nimport com.javamastery.${p}.dto.${e}Dto;\nimport com.javamastery.${p}.entity.${e};\nimport com.javamastery.${p}.repository.${e}Repository;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.data.domain.Page;\nimport org.springframework.data.domain.Pageable;\nimport org.springframework.stereotype.Service;\nimport org.springframework.transaction.annotation.Transactional;\n\n@Service\n@RequiredArgsConstructor\npublic class ${e}Service {\n    private final ${e}Repository repository;\n\n    @Transactional(readOnly = true)\n    public Page<${e}Dto> list(Pageable pageable) {\n        return repository.findAll(pageable).map(${e}Dto::fromEntity);\n    }\n\n    @Transactional\n    public void delete(Long id) {\n        if (!repository.existsById(id)) throw new IllegalArgumentException("${e} not found: " + id);\n        repository.deleteById(id);\n    }\n}`,
          },
        ],
        codeExplanation: 'Uses constructor injection via @RequiredArgsConstructor and readOnly=true optimization for list queries.',
        expectedOutput: `Service returns Page<${e}Dto> without leaking internal JPA entities.`,
        testingGuide: 'Unit test with Mockito mocking repository.findAll(pageable).',
      };

    case 16:
    case 17:
      return {
        whatBuilding: `REST Controller ${e}Controller.java exposing ${meta.endpoint}.`,
        whyBuilding: 'Handles HTTP verbs, @Valid request DTOs, status codes, and ResponseEntity payloads cleanly.',
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/controller/${e}Controller.java`,
            language: 'java',
            content: `package com.javamastery.${p}.controller;\n\nimport com.javamastery.${p}.dto.${e}Dto;\nimport com.javamastery.${p}.service.${e}Service;\nimport jakarta.validation.Valid;\nimport lombok.RequiredArgsConstructor;\nimport org.springframework.data.domain.Page;\nimport org.springframework.data.domain.Pageable;\nimport org.springframework.http.HttpStatus;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.security.access.prepost.PreAuthorize;\nimport org.springframework.web.bind.annotation.*;\n\n@RestController\n@RequestMapping("${meta.endpoint}")\n@RequiredArgsConstructor\npublic class ${e}Controller {\n    private final ${e}Service service;\n\n    @GetMapping\n    public ResponseEntity<Page<${e}Dto>> list(Pageable pageable) {\n        return ResponseEntity.ok(service.list(pageable));\n    }\n\n    @DeleteMapping("/{id}")\n    @PreAuthorize("hasRole('ADMIN')")\n    public ResponseEntity<Void> delete(@PathVariable Long id) {\n        service.delete(id);\n        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();\n    }\n}`,
          },
        ],
        codeExplanation: 'Separates public/authenticated GET listing from ADMIN-only DELETE mutations via @PreAuthorize.',
        expectedOutput: `HTTP 200 OK -> { "content": [ ${meta.sampleJson} ], "totalPages": 1 }`,
        apiExample: `GET ${meta.endpoint}?page=0&size=10\nAuthorization: Bearer <JWT>`,
        testingGuide: 'Test GET 200 and verify Student JWT gets 403 Forbidden on DELETE.',
      };

    case 18:
    case 19:
    case 20:
      return {
        whatBuilding: `Validated DTOs and Global @RestControllerAdvice exception handling for ${meta.title}.`,
        whyBuilding: 'Prevents over-posting attacks, validates inputs at the API boundary, and returns uniform JSON errors.',
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/dto/${e}Request.java`,
            language: 'java',
            content: `package com.javamastery.${p}.dto;\n\nimport jakarta.validation.constraints.NotBlank;\nimport jakarta.validation.constraints.Size;\n\npublic record ${e}Request(\n    @NotBlank(message = "Title is required")\n    @Size(min = 2, max = 140) String title,\n    @NotBlank String category\n) {}`,
          },
        ],
        codeExplanation: 'Java 21 record DTO with Jakarta Bean Validation rejects invalid payloads automatically with HTTP 400.',
        expectedOutput: 'HTTP 400 Bad Request -> { "error": "Validation failed", "fields": { "title": "Title is required" } }',
        apiExample: `POST ${meta.endpoint}\nBody: { "title": "", "category": "Core" }`,
        testingGuide: 'Send an empty title in Postman and assert HTTP 400 with field errors.',
      };

    case 21:
    case 22:
      return {
        whatBuilding: `Spring Security FilterChain and JWT verification for ${meta.title}.`,
        whyBuilding: 'Enforces stateless authentication, BCrypt passwords, and strict role authorization on every protected route.',
        files: [
          {
            path: `backend/src/main/java/com/javamastery/${p}/config/SecurityConfig.java`,
            language: 'java',
            content: `// Stateless SecurityFilterChain\nhttp.csrf(AbstractHttpConfigurer::disable)\n    .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))\n    .authorizeHttpRequests(a -> a\n        .requestMatchers("/api/auth/**").permitAll()\n        .requestMatchers("/api/admin/**").hasRole("ADMIN")\n        .anyRequest().authenticated());`,
          },
        ],
        codeExplanation: 'Disables stateful JSESSIONID cookies and validates Bearer JWT tokens before controller dispatch.',
        expectedOutput: 'Unauthenticated request to protected route returns HTTP 401/403.',
        apiExample: 'POST /api/auth/login -> 200 OK { "token": "eyJhbG...", "role": "ROLE_STUDENT" }',
        testingGuide: 'Call protected endpoint without Authorization header and verify 401/403 rejection.',
      };

    case 23:
    case 24:
    case 25:
    case 26:
    case 27:
      return {
        whatBuilding: `React 19 TypeScript components, Axios client, and CRUD state for ${meta.title}.`,
        whyBuilding: 'Delivers a responsive UI wired to the Spring Boot REST API with loading, empty, and error states.',
        files: [
          {
            path: `frontend/src/pages/${e}Page.tsx`,
            language: 'tsx',
            content: `import { useEffect, useState } from 'react';\nimport axios from 'axios';\n\nexport function ${e}Page({ token }: { token: string }) {\n  const [rows, setRows] = useState<any[]>([]);\n  const [loading, setLoading] = useState(true);\n\n  useEffect(() => {\n    axios.get('${meta.endpoint}?page=0&size=20', {\n      headers: { Authorization: \`Bearer \${token}\` }\n    }).then(r => setRows(r.data.content ?? []))\n      .finally(() => setLoading(false));\n  }, [token]);\n\n  if (loading) return <div>Loading ${meta.title}...</div>;\n  return <div>Loaded {rows.length} records</div>;\n}`,
          },
        ],
        codeExplanation: `Fetches paginated ${e} records via Axios with Bearer JWT held in React memory and renders loading/populated states.`,
        expectedOutput: `UI renders live ${meta.tableName} rows from Spring Boot + MySQL.`,
        apiExample: `GET ${meta.endpoint}?page=0&size=20`,
        testingGuide: `Create a new ${e} in the UI form, refresh data from API, and verify persistence in MySQL.`,
      };

    default:
      return {
        whatBuilding: `${stepTitle} checklist and verification for ${meta.title}.`,
        whyBuilding: 'Verifies end-to-end reliability across Postman API contracts, JUnit tests, Git branches, and cloud deployment.',
        files: [
          {
            path: `scripts/verify-${meta.slug}.sh`,
            language: 'bash',
            content: `# 1. Run Backend Tests\ncd backend && mvn test\n\n# 2. Build React Production Bundle\ncd ../frontend && npm run build\n\n# 3. Verify API Endpoint\ncurl -s -o /dev/null -w "%{http_code}\\n" http://localhost:8080${meta.endpoint}`,
          },
        ],
        codeExplanation: `Automates ${stepTitle} verification across JUnit 5, Vite production build, and live endpoint health check.`,
        expectedOutput: 'Tests run: 14, Failures: 0 | Vite dist/ built in 1.4s | HTTP 200',
        testingGuide: `Execute ${stepTitle} verification before merging to main branch.`,
      };
  }
}

function buildAllSteps(meta: ProjectMeta): ProjectStep[] {
  return STEP_BLUEPRINTS.map((bp, idx) => {
    const stepNumber = idx + 1;
    const built = buildStepFiles(meta, stepNumber, bp.title);
    return {
      stepNumber,
      phaseName: bp.phase,
      title: bp.title,
      whatBuilding: built.whatBuilding,
      whyBuilding: built.whyBuilding,
      files: built.files,
      codeExplanation: built.codeExplanation,
      expectedOutput: built.expectedOutput,
      apiExample: built.apiExample,
      dbResult: built.dbResult,
      testingGuide: built.testingGuide,
    };
  });
}

export const DEVSPACE_PROJECTS: DevSpaceProject[] = PROJECT_METAS.map((meta) => ({
  id: meta.id,
  slug: meta.slug,
  number: meta.number,
  title: meta.title,
  tagline: meta.tagline,
  problemStatement: meta.problemStatement,
  techStack: ['React 19', 'Tailwind CSS', 'Axios', 'Java 21', 'Spring Boot 3.4', 'Spring Security + JWT', 'MySQL 8'],
  difficulty: meta.difficulty,
  estimatedHours: meta.estimatedHours,
  xpReward: meta.xpReward,
  functionalRequirements: meta.functionalRequirements,
  nonFunctionalRequirements: meta.nonFunctionalRequirements,
  architectureSummary: `React SPA -> Axios (Bearer JWT) -> Spring MVC @RestController -> @Service (@Transactional) -> Spring Data JPA -> MySQL 8 (${meta.tableName})`,
  folderTree: [
    'backend/',
    `  src/main/java/com/javamastery/${meta.pkg}/`,
    `    entity/${meta.entityName}.java`,
    `    repository/${meta.entityName}Repository.java`,
    `    service/${meta.entityName}Service.java`,
    `    controller/${meta.entityName}Controller.java`,
    `    dto/${meta.entityName}Dto.java`,
    '    config/SecurityConfig.java',
    '  src/main/resources/db/schema.sql',
    'frontend/',
    `  src/pages/${meta.entityName}Page.tsx`,
    '  src/services/api.ts',
  ],
  erEntities: meta.erEntities,
  steps: buildAllSteps(meta),
}));
