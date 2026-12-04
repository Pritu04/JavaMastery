import type { ProjectInterviewQuestion } from '../../types/domain.ts';

export interface ProjectInterviewMeta {
  id: string;
  title: string;
  pkg: string;
  tableName: string;
  entityName: string;
  endpoint: string;
  codeLabel: string;
  sampleCode: string;
  sampleTitle: string;
  sampleCategory: string;
}

const DOMAIN_SPECIFIC_QUESTIONS: Record<string, ProjectInterviewQuestion[]> = {
  'proj-1': [
    {
      id: 'proj1-iq-domain-1',
      category: 'Database & SQL',
      question:
        'In your Student Management System, why did you create a UNIQUE constraint and index on reference_code (Roll Number), and what happens if two admins submit the same Roll Number?',
      answer:
        'A college cannot have two students with the same Roll Number (e.g., CS2026-014). Defining reference_code VARCHAR(64) NOT NULL UNIQUE creates an automatic B-Tree unique index in MySQL so lookups by roll number stay fast (under 5ms even at 10k+ rows) and duplicate inserts are rejected at the database level even under concurrent requests. In StudentService, we also check existsByReferenceCode(...) before saving and map any DataIntegrityViolationException in GlobalExceptionHandler to a clean HTTP 409 Conflict JSON response.',
      filesToMention: [
        'db/schema_students.sql',
        'entity/Student.java',
        'service/StudentService.java',
        'exception/GlobalExceptionHandler.java',
      ],
      whatProvesYouBuiltIt:
        'Naming the exact HTTP 409 status + unique index fallback proves you handled race conditions instead of relying only on frontend checks.',
      followUpTrap:
        'If the interviewer asks "Isn’t checking existsByReferenceCode() in Java enough?", explain that two simultaneous requests can both pass existsByReferenceCode() == false—only the MySQL UNIQUE constraint guarantees atomicity.',
    },
    {
      id: 'proj1-iq-domain-2',
      category: 'Live Change Probe',
      question:
        'Suppose your college asks you to filter students by both Department AND graduation status with pagination. Which exact layers and files would you modify?',
      answer:
        'I would update 4 files cleanly: (1) StudentRepository.java — add a JPQL or derived query taking (String category, String statusLabel, Pageable pageable); (2) StudentService.java — accept optional filter params and return Page<StudentDto>; (3) StudentController.java — expose @RequestParam(required = false) String department and status alongside Pageable; and (4) StudentPage.tsx — add controlled dropdown state and pass params inside api.get("/api/students", { params: { department, status, page, size } }).',
      filesToMention: [
        'repository/StudentRepository.java',
        'service/StudentService.java',
        'controller/StudentController.java',
        'pages/StudentPage.tsx',
      ],
      whatProvesYouBuiltIt:
        'Tracing the exact 4-layer Spring + React change shows real ownership of the codebase.',
      followUpTrap:
        'Do not forget to mention resetting page back to 0 in React whenever a filter changes, otherwise users see an empty page 3.',
    },
  ],
  'proj-2': [
    {
      id: 'proj2-iq-domain-1',
      category: 'Security & Auth',
      question:
        'In your Employee Management System, how do you prevent regular employees from deleting records or viewing sensitive HR audit logs?',
      answer:
        'Hiding a Delete button in React is only UI convenience—any user could still fire a DELETE curl request. We enforce real RBAC in SecurityConfig and EmployeeController using @PreAuthorize("hasRole(\'ADMIN\')") on DELETE /api/employees/{id} and audit endpoints. The user’s role is embedded inside the signed JWT and re-loaded from UserDetailsService in JwtAuthenticationFilter on every request, so a standard ROLE_STUDENT/ROLE_EMPLOYEE token receives HTTP 403 Forbidden from the server.',
      filesToMention: [
        'config/SecurityConfig.java',
        'security/JwtAuthenticationFilter.java',
        'controller/EmployeeController.java',
      ],
      whatProvesYouBuiltIt:
        'Distinguishing frontend UX hiding vs server-side @PreAuthorize 403 enforcement immediately signals real backend experience.',
      followUpTrap:
        'Remember Spring Security automatically prefixes "ROLE_" in hasRole("ADMIN"), matching "ROLE_ADMIN" stored in the users table.',
    },
    {
      id: 'proj2-iq-domain-2',
      category: 'Database & SQL',
      question:
        'Why did you separate audit_logs from the employees table, and how do you guarantee an HR action and its audit log never go out of sync?',
      answer:
        'Keeping audit_logs in its own append-only table preserves a tamper-resistant history of who created, promoted, or deactivated an employee even after an employee record changes or is deleted. By wrapping the employee mutation and auditLogRepository.save(...) inside a single @Transactional service method, if writing the audit log fails, the employee update rolls back automatically.',
      filesToMention: [
        'db/schema_employees.sql',
        'service/EmployeeService.java',
        'entity/Employee.java',
      ],
      whatProvesYouBuiltIt:
        'Connecting @Transactional rollback semantics directly to the audit_logs table proves you thought about enterprise data integrity.',
      followUpTrap:
        'Do not store audit history as a JSON string column inside the employees row—it violates 1NF and is lost if the employee row is deleted.',
    },
  ],
  'proj-3': [
    {
      id: 'proj3-iq-domain-1',
      category: 'Security & Auth',
      question:
        'In your Online Quiz Application, how do you stop a tech-savvy student from opening Chrome DevTools Network tab to read the correct answers before submitting?',
      answer:
        'Our GET /api/quizzes/{id} endpoint maps questions through a sanitized response DTO that explicitly strips correctOptionId and explanation before sending JSON to React. When the student clicks Submit, React posts only { questionId -> selectedOptionId } to POST /api/quizzes/{id}/submit. Grading runs 100% on the Spring Boot server inside QuizService, which calculates the score, awards XP idempotently, saves QuizAttempt inside @Transactional, and only then returns the answer breakdown.',
      filesToMention: [
        'dto/QuizDto.java',
        'controller/QuizController.java',
        'service/QuizService.java',
      ],
      whatProvesYouBuiltIt:
        'Explaining DTO answer stripping + server-side scoring proves you engineered a tamper-proof assessment engine.',
      followUpTrap:
        'If the interviewer asks "What if they submit twice to farm XP?", explain idempotent XP checks or unique attempt tracking on the server.',
    },
    {
      id: 'proj3-iq-domain-2',
      category: 'Database & SQL',
      question:
        'How are quizzes and quiz_attempts modeled in MySQL, and how do you avoid N+1 queries when loading a student’s attempt history?',
      answer:
        'quizzes has a 1-to-many relationship with quiz_attempts (via quiz_id FK and user_id FK). When loading a student’s attempt history, lazy-loading Quiz for every attempt row would cause N+1 SQL queries. Instead, we use a JPQL JOIN FETCH query or direct DTO projection on QuizAttemptRepository ordered by submittedAt DESC with Pageable.',
      filesToMention: [
        'db/schema_quizzes.sql',
        'repository/QuizRepository.java',
        'service/QuizService.java',
      ],
      whatProvesYouBuiltIt:
        'Catching N+1 on attempt history shows production Hibernate/JPA awareness.',
      followUpTrap:
        'Mention adding an index on (user_id, submitted_at) so each student’s history dashboard loads in single-digit milliseconds.',
    },
  ],
  'proj-4': [
    {
      id: 'proj4-iq-domain-1',
      category: 'Database & SQL',
      question:
        'In your E-Commerce Application, two customers click "Checkout" on the last remaining item at the exact same millisecond. How do you prevent overselling negative stock?',
      answer:
        'Checking stock in Java with if (product.getStock() >= qty) alone has a race condition under concurrent threads. We wrap checkout in @Transactional AND either use a pessimistic database lock (@Lock(LockModeType.PESSIMISTIC_WRITE) on findById) or an atomic conditional SQL update (UPDATE products SET stock = stock - :qty WHERE id = :id AND stock >= :qty) and throw InsufficientStockException if rowsUpdated == 0, rolling back the entire order cleanly.',
      filesToMention: [
        'service/ProductService.java',
        'repository/ProductRepository.java',
        'db/schema_products.sql',
      ],
      whatProvesYouBuiltIt:
        'This is the #1 e-commerce interview question—answering with @Transactional + atomic conditional UPDATE or pessimistic locking proves deep backend mastery.',
      followUpTrap:
        'Never say "I used Java synchronized on the controller method"—that fails as soon as you scale to 2 backend server instances.',
    },
    {
      id: 'proj4-iq-domain-2',
      category: 'Architecture & Flow',
      question:
        'Why should order totals and product prices ALWAYS be calculated on the Spring Boot backend rather than trusting the total sent from React?',
      answer:
        'A user can modify React state or intercept the POST /api/orders JSON body in Postman/DevTools and send totalAmount: 1.00. Therefore, React sends only [{ productId, quantity }], and the backend fetches authoritative unit prices from MySQL products inside the checkout transaction, computes subtotal and total on the server, and stores a price snapshot on order_items so historical receipts never change if catalog prices update later.',
      filesToMention: [
        'dto/ProductRequest.java',
        'service/ProductService.java',
        'controller/ProductController.java',
      ],
      whatProvesYouBuiltIt:
        'Calling out price snapshotting on order_items + server-side recalculation shows real production e-commerce thinking.',
      followUpTrap:
        'Don’t reference live product.price directly in past order views—store unit_price_at_purchase on order_items.',
    },
  ],
  'proj-5': [
    {
      id: 'proj5-iq-domain-1',
      category: 'Database & SQL',
      question:
        'In your Job Portal, how do you prevent a candidate from applying to the same job requisition twice, and how do you isolate recruiter vs candidate permissions?',
      answer:
        'In the applications table, we define a composite unique constraint UNIQUE(job_id, user_id) alongside foreign keys to job_postings and users. Even if a candidate double-clicks Apply, the database rejects duplicates and GlobalExceptionHandler returns 409 Conflict ("Already applied to this role"). For authorization, recruiters have ROLE_ADMIN / ROLE_RECRUITER guarded with @PreAuthorize on POST /api/jobs, while candidates can only submit applications and view their own application status.',
      filesToMention: [
        'db/schema_job_postings.sql',
        'controller/JobPostingController.java',
        'config/SecurityConfig.java',
      ],
      whatProvesYouBuiltIt:
        'Citing the composite UNIQUE(job_id, user_id) constraint shows you designed relational invariants properly.',
      followUpTrap:
        'Make sure recruiters can only close/edit job postings they own (ownership check in Service), not another company’s postings.',
    },
    {
      id: 'proj5-iq-domain-2',
      category: 'Live Change Probe',
      question:
        'If an interviewer asks you to add an application status pipeline (APPLIED -> SHORTLISTED -> INTERVIEW -> HIRED), how would you validate transitions?',
      answer:
        'I would model status as a Java @Enumerated(EnumType.STRING) enum (ApplicationStatus) rather than free-form strings, and enforce valid state transitions inside the Service layer (e.g., disallow jumping from REJECTED back to HIRED) returning HTTP 400 Bad Request on illegal transitions.',
      filesToMention: [
        'entity/JobPosting.java',
        'service/JobPostingService.java',
        'dto/JobPostingRequest.java',
      ],
      whatProvesYouBuiltIt:
        'Preferring EnumType.STRING over EnumType.ORDINAL shows you avoid breaking existing DB rows if enum order changes.',
      followUpTrap:
        'Never use @Enumerated(EnumType.ORDINAL)—inserting a new enum constant shifts integer codes and corrupts existing rows.',
    },
  ],
  'proj-6': [
    {
      id: 'proj6-iq-domain-1',
      category: 'Database & SQL',
      question:
        'In your Learning Management System, how is student progress_pct calculated and prevented from exceeding 100% or duplicating enrollments?',
      answer:
        'enrollments enforces UNIQUE(user_id, course_id) so a learner can enroll once per course. Completed lessons are tracked idempotently (keyed by enrollment_id + lesson_id), and progress_pct is recomputed server-side as (completedCount * 100) / totalCourseLessons inside @Transactional rather than letting React send an arbitrary percentage.',
      filesToMention: [
        'db/schema_lms_courses.sql',
        'service/LmsCourseService.java',
        'controller/LmsCourseController.java',
      ],
      whatProvesYouBuiltIt:
        'Server-side progress calculation + idempotent lesson completion proves you prevented XP/progress spoofing.',
      followUpTrap:
        'Guard against division by zero if an instructor creates a draft course with 0 lessons published yet.',
    },
    {
      id: 'proj6-iq-domain-2',
      category: 'Architecture & Flow',
      question:
        'How does your LMS keep public course catalog browsing fast while protecting enrolled course content and instructor edits?',
      answer:
        'GET /api/lms/courses uses Spring Data JPA Pageable with a B-Tree index on reference_code and title so browsing stays fast without loading nested lesson bodies. Instructor write endpoints (POST/PUT/DELETE) require @PreAuthorize("hasRole(\'ADMIN\')") while learner enrollment/progress endpoints verify the authenticated user from SecurityContextHolder.',
      filesToMention: [
        'config/SecurityConfig.java',
        'repository/LmsCourseRepository.java',
        'pages/LmsCoursePage.tsx',
      ],
      whatProvesYouBuiltIt:
        'Explaining lightweight catalog DTOs + security separation demonstrates scalable LMS design.',
      followUpTrap:
        'Always verify the caller’s identity from JWT SecurityContext, never from a userId query parameter supplied by the client.',
    },
  ],
  'proj-7': [
    {
      id: 'proj7-iq-domain-1',
      category: 'Database & SQL',
      question:
        'In your Hospital Management System, how do you prevent two patients from booking the same doctor at the exact same time slot?',
      answer:
        'We combine application validation with a MySQL composite unique constraint UNIQUE(doctor_id, slot_time) on the appointments table (for active bookings) and wrap booking inside @Transactional. Before saving, PatientService verifies the doctor is active and checks slot availability; if two patients book concurrently, MySQL rejects the second insert and GlobalExceptionHandler returns 409 Conflict ("Doctor slot already booked") so React prompts the user to pick another slot.',
      filesToMention: [
        'db/schema_patients.sql',
        'service/PatientService.java',
        'exception/GlobalExceptionHandler.java',
      ],
      whatProvesYouBuiltIt:
        'Using composite UNIQUE(doctor_id, slot_time) + 409 Conflict handling proves you solved real clinical scheduling concurrency.',
      followUpTrap:
        'Mention storing timestamps in UTC (Instant / DATETIME) so timezone shifts never double-book slots.',
    },
    {
      id: 'proj7-iq-domain-2',
      category: 'Security & Auth',
      question:
        'Patient UHID and clinical records are sensitive—how do you protect patient data in your REST APIs and React frontend?',
      answer:
        'All /api/patients/** and appointment endpoints require valid stateless JWT authentication in SecurityConfig (no anonymous access). Patient endpoints return PatientDto projections (excluding password hashes or internal system flags), and role guards ensure only authorized Doctors/Hospital Admins can modify clinical statuses.',
      filesToMention: [
        'config/SecurityConfig.java',
        'dto/PatientDto.java',
        'services/api.ts',
      ],
      whatProvesYouBuiltIt:
        'Citing zero-anonymous clinical endpoints + DTO isolation proves healthcare-grade security thinking.',
      followUpTrap:
        'Never log full patient clinical payloads or JWT tokens in console logs or exception messages.',
    },
  ],
};

export function buildProjectInterviewQuestions(meta: ProjectInterviewMeta): ProjectInterviewQuestion[] {
  const e = meta.entityName;
  const eLow = e.charAt(0).toLowerCase() + e.slice(1);
  const dbName = `${meta.pkg}_db`;
  const specific = DOMAIN_SPECIFIC_QUESTIONS[meta.id] ?? [];

  const sharedTailored: ProjectInterviewQuestion[] = [
    {
      id: `${meta.id}-iq-flow`,
      category: 'Architecture & Flow',
      question: `Walk me through the complete request lifecycle in your ${meta.title} when a user creates a new ${e} record (e.g., ${meta.sampleCode}).`,
      answer: `When the user submits the form in ${e}Page.tsx, React validates inputs and calls api.post("${meta.endpoint}", payload). The Axios request interceptor in services/api.ts attaches "Authorization: Bearer <jwt>" from sessionStorage. On port 8080, Spring Security’s CorsConfigurationSource validates the :5173 origin, JwtAuthenticationFilter verifies the JWT signature and populates SecurityContextHolder, and ${e}Controller validates the ${e}Request DTO via @Valid. ${e}Service runs business checks inside @Transactional, maps the DTO to a ${e} JPA entity, saves it via ${e}Repository to MySQL (${dbName}.${meta.tableName}), and returns HTTP 201 Created with ${e}Dto.`,
      filesToMention: [
        `pages/${e}Page.tsx`,
        'services/api.ts',
        'security/JwtAuthenticationFilter.java',
        `controller/${e}Controller.java`,
        `service/${e}Service.java`,
        `repository/${e}Repository.java`,
      ],
      whatProvesYouBuiltIt:
        'Fluently naming every hop across React (:5173) -> Axios -> Spring Security Filter -> Controller -> Service -> JPA -> MySQL (:3306) leaves zero doubt that you built the stack.',
      followUpTrap:
        'Do not skip JwtAuthenticationFilter—interviewers specifically test whether you know how the Bearer header turns into an authenticated Principal.',
    },
    {
      id: `${meta.id}-iq-dto`,
      category: 'Architecture & Flow',
      question: `Why did you create ${e}Dto and ${e}Request instead of accepting and returning the @Entity ${e}.java directly in ${e}Controller?`,
      answer: `Returning JPA @Entity classes directly from @RestController creates three bugs: (1) over-posting security vulnerabilities where a malicious client injects protected fields like id, role, or createdAt in JSON; (2) accidental exposure of sensitive columns or lazy-loading LazyInitializationException / infinite JSON recursion on relationships; and (3) tight coupling between MySQL table columns and public API contracts. Using ${e}Request (with @NotBlank validation) and ${e}Dto isolates validation, security, and API evolution cleanly.`,
      filesToMention: [
        `dto/${e}Request.java`,
        `dto/${e}Dto.java`,
        `entity/${e}.java`,
        `controller/${e}Controller.java`,
      ],
      whatProvesYouBuiltIt:
        'Explaining mass-assignment / over-posting prevention and lazy-loading serialization issues shows senior-level Spring Boot habits.',
      followUpTrap:
        'If asked how you convert between Entity and DTO, cite a clean static mapper or service helper method inside ${e}Service.',
    },
    {
      id: `${meta.id}-iq-cors`,
      category: 'Debugging & Edge Cases',
      question: `What CORS or 403 error happens when React on localhost:5173 first calls Spring Boot on localhost:8080 in ${meta.title}, and how did you fix it?`,
      answer: `Because React (:5173) and Spring Boot (:8080) run on different ports, the browser sends an HTTP OPTIONS preflight request carrying the Authorization header. If you only put @CrossOrigin on ${e}Controller without configuring CORS inside Spring Security, SecurityFilterChain blocks the OPTIONS preflight with 403 Forbidden before it ever reaches the controller. We fixed this by calling .cors(Customizer.withDefaults()) in SecurityConfig and defining a CorsConfigurationSource bean allowing http://localhost:5173, GET/POST/PUT/DELETE/OPTIONS, and Authorization + Content-Type headers (plus a Vite /api proxy fallback in vite.config.ts).`,
      filesToMention: [
        'config/SecurityConfig.java',
        'frontend/vite.config.ts',
        'frontend/src/services/api.ts',
      ],
      whatProvesYouBuiltIt:
        'Knowing that OPTIONS preflight fails at SecurityFilterChain BEFORE reaching @CrossOrigin is a classic battle scar only real builders know.',
      followUpTrap:
        'Never disable CSRF AND leave .anyRequest().permitAll()—keep stateless JWT enforcement on protected routes.',
    },
    {
      id: `${meta.id}-iq-pagination`,
      category: 'Database & SQL',
      question: `How did you implement search and pagination for ${meta.tableName} so ${meta.title} does not crash if the table grows to 100,000 rows?`,
      answer: `Instead of repository.findAll() which loads the entire ${meta.tableName} table into JVM heap memory, ${e}Controller accepts Spring Data Pageable (default page=0, size=10, sort=id DESC) and a keyword query param. ${e}Repository executes a parameterized LIKE/JPQL query returning Page<${e}>, which generates SQL LIMIT/OFFSET plus a COUNT query—keeping payload size bounded and backed by B-Tree indexes on reference_code and title in schema_${meta.tableName}.sql.`,
      filesToMention: [
        `repository/${e}Repository.java`,
        `controller/${e}Controller.java`,
        `db/schema_${meta.tableName}.sql`,
      ],
      whatProvesYouBuiltIt:
        'Explaining OOM risk of findAll() vs Page<T> LIMIT/OFFSET shows real scalability discipline.',
      followUpTrap:
        'Remember Spring Pageable is 0-indexed (page=0 is the first page), while UI pagination buttons usually display "Page 1".',
    },
    {
      id: `${meta.id}-iq-exception`,
      category: 'Debugging & Edge Cases',
      question: `What happens in ${meta.title} if someone calls GET ${meta.endpoint}/99999 or submits an empty ${meta.codeLabel}?`,
      answer: `If ${meta.codeLabel} is blank, Jakarta Bean Validation (@NotBlank on ${e}Request) triggers MethodArgumentNotValidException before the controller method body runs, and GlobalExceptionHandler (@RestControllerAdvice) returns HTTP 400 with field-level error messages that React renders cleanly in the form. If ID 99999 does not exist, ${e}Service throws ResourceNotFoundException, which GlobalExceptionHandler maps to HTTP 404 Not Found with a uniform JSON error envelope—never leaking raw Java stack traces to the browser.`,
      filesToMention: [
        'exception/GlobalExceptionHandler.java',
        `dto/${e}Request.java`,
        `service/${e}Service.java`,
      ],
      whatProvesYouBuiltIt:
        'Preventing raw 500 Whitelabel stack traces with @RestControllerAdvice shows production API polish.',
      followUpTrap:
        'Do not write repetitive try/catch blocks inside every controller method—centralize them in GlobalExceptionHandler.',
    },
    {
      id: `${meta.id}-iq-liveprobe`,
      category: 'Live Change Probe',
      question: `Live Coding Probe: Add a soft-delete (isActive = false) instead of hard-deleting rows in ${meta.tableName}, and update the UI list. How would you do it?`,
      answer: `I would add a boolean active = true column in schema_${meta.tableName}.sql and ${e}.java, update ${e}Repository queries to filter WHERE active = true (or use @SQLRestriction("active = true")), change ${e}Service.delete(${eLow}Id) to set active = false inside @Transactional instead of repository.deleteById(), and return HTTP 200/204 so ${e}Page.tsx removes the archived item from state while preserving historical foreign-key integrity in MySQL.`,
      filesToMention: [
        `db/schema_${meta.tableName}.sql`,
        `entity/${e}.java`,
        `repository/${e}Repository.java`,
        `service/${e}Service.java`,
      ],
      whatProvesYouBuiltIt:
        'Suggesting soft delete to protect historical foreign keys and audit trails shows real-world database maturity.',
      followUpTrap:
        'Watch out for UNIQUE constraints on reference_code when a record is soft-deleted—either append an archive suffix or scope uniqueness to active records.',
    },
  ];

  return [...specific, ...sharedTailored];
}
