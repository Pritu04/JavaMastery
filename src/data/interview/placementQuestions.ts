import type { PlacementInterviewQuestion } from '../../types/domain.ts';

export const PLACEMENT_INTERVIEW_QUESTIONS: PlacementInterviewQuestion[] = [
  // =========================================================================
  // TECHNICAL ROUND — CORE JAVA (10 High-Frequency Placement Questions)
  // =========================================================================
  {
    id: 'tech-java-01',
    round: 'TECHNICAL',
    track: 'Core Java',
    frequency: 'Must-Know',
    question: 'Explain the difference between JDK, JRE, and JVM, and why Java is called platform-independent.',
    answer:
      'JDK (Java Development Kit) is the complete developer package containing the compiler (javac), debugger, and JRE. JRE (Java Runtime Environment) provides the standard class libraries and JVM needed to execute compiled programs. JVM (Java Virtual Machine) is the runtime engine that loads, verifies, and executes bytecode (.class files) using an interpreter and JIT (Just-In-Time) compiler. Java is platform-independent because javac compiles source code (.java) into OS-neutral bytecode (.class), which any OS-specific JVM can execute—while the JVM itself is platform-dependent.',
    keyPoints: [
      'JDK = JRE + Development tools (javac, jar, javadoc)',
      'JRE = JVM + Core runtime libraries (rt.jar / modules)',
      'JIT compiler compiles hot bytecode paths into native machine code for speed',
      'Bytecode is WORA (Write Once, Run Anywhere); the JVM binary is OS-specific',
    ],
    interviewerIntent: 'Checks whether you understand how Java code compiles and runs under the hood instead of memorizing definitions.',
    avoidMistake: 'Never say "JVM is platform-independent"—the bytecode is platform-independent, while the JVM installation is OS-specific.',
  },
  {
    id: 'tech-java-02',
    round: 'TECHNICAL',
    track: 'Core Java',
    frequency: 'High Frequency',
    question: 'Why is String immutable in Java, and when should you use StringBuilder vs StringBuffer?',
    answer:
      'String is immutable so the JVM can safely share string literals inside the String Constant Pool (saving heap memory), cache hashCode values for fast HashMap lookups, prevent security tampering in database URLs/classloaders, and stay inherently thread-safe. Whenever you modify strings inside a loop, use StringBuilder (mutable, fast, non-synchronized, single-threaded) instead of String concatenation, which creates new objects on every iteration. Use StringBuffer only when multiple threads concurrently mutate the same character buffer.',
    keyPoints: [
      'String literals are interned in the String Constant Pool (SCP)',
      'Immutability makes String safe as HashMap keys (cached hashCode) and thread-safe',
      'StringBuilder: mutable, non-synchronized, fastest for single-thread loops',
      'StringBuffer: mutable, synchronized methods, legacy thread-safe alternative',
    ],
    codeSnippet: `String a = "Java";
String b = "Java";
String c = new String("Java");

System.out.println(a == b);      // true  (same SCP reference)
System.out.println(a == c);      // false (heap object vs SCP)
System.out.println(a.equals(c)); // true  (same character content)`,
    codeLanguage: 'java',
    interviewerIntent: 'Tests memory awareness (SCP vs heap) and whether you avoid O(n^2) String concatenation in loops.',
    avoidMistake: 'Do not forget to mention String Constant Pool and HashMap key caching—those are the two strongest engineering reasons.',
  },
  {
    id: 'tech-java-03',
    round: 'TECHNICAL',
    track: 'Core Java',
    frequency: 'High Frequency',
    question: 'What is the difference between == and .equals(), and what is the equals-hashCode contract?',
    answer:
      'The == operator compares primitive values or object memory references (whether two references point to the exact same object in heap). The .equals() method compares logical content when overridden by classes like String or your own entity/DTO. By the equals-hashCode contract: if a.equals(b) is true, a.hashCode() MUST equal b.hashCode(). If you override equals() without overriding hashCode(), HashMap and HashSet will place logically equal objects into different buckets and fail to find them.',
    keyPoints: [
      '== checks reference equality for objects; .equals() checks logical equality',
      'If a.equals(b) == true, then a.hashCode() == b.hashCode() is mandatory',
      'Same hashCode does NOT guarantee equals() is true (hash collision)',
      'Always override both together using Objects.equals() and Objects.hash()',
    ],
    codeSnippet: `public class Student {
    private final String rollNo;
    public Student(String rollNo) { this.rollNo = rollNo; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Student s)) return false;
        return Objects.equals(rollNo, s.rollNo);
    }

    @Override
    public int hashCode() {
        return Objects.hash(rollNo);
    }
}`,
    codeLanguage: 'java',
    interviewerIntent: 'Very common placement filter question—checks if you understand HashSet/HashMap bugs caused by missing hashCode().',
    avoidMistake: 'Saying "different objects always have different hashCodes"—collisions are legal and expected.',
  },
  {
    id: 'tech-java-04',
    round: 'TECHNICAL',
    track: 'Core Java',
    frequency: 'Tricky Follow-up',
    question: 'How does HashMap work internally in Java 8 and later?',
    answer:
      'HashMap stores key-value pairs inside an array of Node<K,V> buckets (default capacity 16, load factor 0.75). On put(key, value), it computes the hash of key.hashCode(), spreads the bits, and calculates bucket index = (n - 1) & hash. If the bucket is empty, a new Node is inserted. On collision, it traverses the bucket using equals(): if the key matches, the value is replaced; otherwise a node is appended. Since Java 8, once a single bucket exceeds TREEIFY_THRESHOLD (8) and table capacity is at least 64, the linked list converts into a balanced Red-Black Tree, improving worst-case lookup from O(n) to O(log n).',
    keyPoints: [
      'Default initial capacity = 16, load factor = 0.75 (resizes at 12 entries -> 32)',
      'Index calculation uses bitwise (n - 1) & hash for power-of-2 table sizes',
      'Collision resolution: LinkedList (< 8 nodes) -> Red-Black Tree (>= 8 nodes & capacity >= 64)',
      'Allows one null key (always placed in bucket 0) and multiple null values',
    ],
    interviewerIntent: 'Separates surface-level learners from candidates who understand O(1) vs O(log n) data structure internals.',
    avoidMistake: 'Forgetting the MIN_TREEIFY_CAPACITY = 64 condition—when capacity < 64, HashMap resizes instead of treeifying.',
  },
  {
    id: 'tech-java-05',
    round: 'TECHNICAL',
    track: 'Core Java',
    frequency: 'Must-Know',
    question: 'Compare ArrayList vs LinkedList, and Comparable vs Comparator.',
    answer:
      'ArrayList wraps a dynamic contiguous array, giving O(1) random access via get(index) and better CPU cache locality, while middle insertions/deletions cost O(n) due to element shifting. LinkedList is a doubly-linked list with O(1) head/tail insertion/deletion once positioned, but O(n) random access and higher memory overhead per node. For sorting, Comparable (java.lang) defines a single natural ordering inside the class via compareTo(T o), whereas Comparator (java.util) defines multiple external sorting strategies via compare(T a, T b) without modifying the target class.',
    keyPoints: [
      'Prefer ArrayList in 90% of real apps due to O(1) index lookup and cache friendliness',
      'Use LinkedList/ArrayDeque when implementing queues or frequent head/tail removals',
      'Comparable: natural order inside class (e.g., String, Integer, LocalDate)',
      'Comparator: flexible lambda-friendly sorting (e.g., Comparator.comparing(Student::getScore).reversed())',
    ],
    interviewerIntent: 'Evaluates practical collection selection and sorting fluency in Java 8+.',
    avoidMistake: 'Claiming LinkedList is always faster for insertion—finding an arbitrary index still takes O(n) traversal.',
  },
  {
    id: 'tech-java-06',
    round: 'TECHNICAL',
    track: 'Core Java',
    frequency: 'Must-Know',
    question: 'What is the difference between an Abstract Class and an Interface in Java 8+?',
    answer:
      'An abstract class represents an "is-a" partial blueprint: it can have instance fields, constructors, non-public methods, and both abstract and concrete methods, and a class can extend only one abstract class. An interface defines a behavioral capability contract ("can-do"): a class can implement multiple interfaces, all fields are implicitly public static final constants, and it has no constructors. Since Java 8/9, interfaces can also hold default, static, and private helper methods to evolve APIs without breaking implementations.',
    keyPoints: [
      'Abstract class supports state (instance fields) and constructors; Interface does not',
      'Single inheritance for classes vs multiple interface implementation',
      'Java 8 default methods allow backward-compatible API evolution (e.g., List.sort)',
      'Interfaces with a single abstract method are Functional Interfaces (@FunctionalInterface)',
    ],
    interviewerIntent: 'Checks OOP design judgment—when to pick composition/interfaces over class inheritance.',
    avoidMistake: 'Saying "interfaces cannot have method bodies"—Java 8 added default/static methods and Java 9 added private methods.',
  },
  {
    id: 'tech-java-07',
    round: 'TECHNICAL',
    track: 'Core Java',
    frequency: 'High Frequency',
    question: 'Explain Checked vs Unchecked Exceptions, try-with-resources, and final vs finally vs finalize.',
    answer:
      'Checked exceptions (subclasses of Exception excluding RuntimeException, e.g., IOException, SQLException) are verified at compile time and must be handled or declared with throws. Unchecked exceptions (RuntimeException subclasses like NullPointerException, IllegalArgumentException) occur due to logic bugs at runtime. try-with-resources automatically closes AutoCloseable resources (Connection, BufferedReader) safely even if an exception occurs. Finally: final is a modifier (constant variable, non-overridable method, non-inheritable class); finally is a block that always runs after try/catch; finalize() was a deprecated GC hook removed/deprecated since Java 9.',
    keyPoints: [
      'throw raises an explicit exception instance; throws declares checked exceptions in signature',
      'try-with-resources eliminates resource leaks without verbose finally close blocks',
      'Spring @Transactional rolls back on RuntimeException/Error by default, not checked exceptions unless configured',
      'Never catch generic Exception and swallow it silently—log or wrap into domain exceptions',
    ],
    interviewerIntent: 'Tests defensive coding habits and resource safety.',
    avoidMistake: 'Confusing throws (method declaration) with throw (throwing an object inside a method).',
  },
  {
    id: 'tech-java-08',
    round: 'TECHNICAL',
    track: 'Core Java',
    frequency: 'High Frequency',
    question: 'Explain Multithreading, synchronized vs volatile, and Runnable vs Callable.',
    answer:
      'Runnable defines a void run() task that cannot return a value or throw checked exceptions, whereas Callable<V> defines V call() that returns a Future<V> result and can throw checked exceptions. The volatile keyword guarantees visibility across threads by forcing reads/writes directly to main memory (preventing stale CPU cache values), but does NOT make compound actions like count++ atomic. The synchronized keyword (or Lock / AtomicInteger) enforces mutual exclusion AND memory visibility so only one thread executes a critical section at a time.',
    keyPoints: [
      'Always call thread.start() (spawns OS thread), never thread.run() (runs on caller thread)',
      'volatile = visibility + happens-before ordering, NOT atomicity',
      'synchronized = mutual exclusion (monitor lock) + visibility',
      'In production Spring services, prefer ExecutorService / CompletableFuture over raw new Thread()',
    ],
    interviewerIntent: 'Checks concurrency fundamentals for backend roles.',
    avoidMistake: 'Thinking volatile makes i++ thread-safe—use AtomicInteger or synchronized for increments.',
  },
  {
    id: 'tech-java-09',
    round: 'TECHNICAL',
    track: 'Core Java',
    frequency: 'High Frequency',
    question: 'How do Java 8 Stream API, map() vs flatMap(), and Optional work?',
    answer:
      'Streams provide a declarative, lazy pipeline (source -> intermediate ops -> terminal op) to process collections without mutating the original collection. Intermediate operations like filter() and map() only execute when a terminal operation (collect, count, forEach) runs. map() transforms one element to one element (1-to-1), whereas flatMap() transforms each element into a stream and flattens nested collections into a single stream (1-to-many). Optional<T> explicitly models a possibly absent return value, replacing brittle null checks with safe chaining like orElseThrow().',
    keyPoints: [
      'Streams are single-use and lazy—intermediate ops do not run without a terminal op',
      'map(): Stream<List<String>> -> flatMap(Collection::stream): Stream<String>',
      'Use Optional as a method return type, never as a class field or method parameter',
      'Prefer Collectors.toMap(k, v, (a, b) -> a) merge functions when duplicate keys might appear',
    ],
    codeSnippet: `List<String> topEmails = users.stream()
    .filter(u -> u.getXpPoints() >= 1000)
    .sorted(Comparator.comparingInt(User::getXpPoints).reversed())
    .map(User::getEmail)
    .limit(5)
    .toList();`,
    codeLanguage: 'java',
    interviewerIntent: 'Almost every Java fresher/junior coding round includes a Stream API transformation question.',
    avoidMistake: 'Calling .get() on an Optional without checking isPresent()—use orElse(), orElseGet(), or orElseThrow().',
  },
  {
    id: 'tech-java-10',
    round: 'TECHNICAL',
    track: 'Core Java',
    frequency: 'Tricky Follow-up',
    question: 'Explain Stack vs Heap memory and how Garbage Collection works in Java.',
    answer:
      'Each thread has its own JVM Stack storing method call frames, local primitive variables, and object references (LIFO). Exceeding stack depth (e.g., infinite recursion) throws StackOverflowError. The Heap is shared across all threads and stores all object instances and arrays; exhausting heap space throws OutOfMemoryError. Garbage Collection automatically reclaims unreachable objects from Heap using Generational GC: new objects allocate in Young Generation (Eden + Survivor spaces S0/S1), surviving objects promote to Old Generation, and collectors like G1GC reclaim dead objects with short pause times.',
    keyPoints: [
      'Stack: thread-private, fast, stores primitives & references; StackOverflowError on deep recursion',
      'Heap: shared, stores objects; OutOfMemoryError when live objects exceed -Xmx',
      'Young Gen (Minor GC) collects short-lived objects quickly; Old Gen (Major/Mixed GC) holds long-lived beans',
      'G1GC is the default collector in modern LTS JDKs (Java 11, 17, 21)',
    ],
    interviewerIntent: 'Assesses debugging readiness when production apps throw OOM or StackOverflowError.',
    avoidMistake: 'Saying System.gc() guarantees immediate garbage collection—it is only a hint to the JVM.',
  },

  // =========================================================================
  // TECHNICAL ROUND — SPRING BOOT & ADVANCED JAVA (8 Questions)
  // =========================================================================
  {
    id: 'tech-spring-01',
    round: 'TECHNICAL',
    track: 'Spring Boot & Adv. Java',
    frequency: 'Must-Know',
    question: 'What is Inversion of Control (IoC) and Dependency Injection, and why is constructor injection preferred?',
    answer:
      'Inversion of Control means the Spring IoC Container creates, configures, and wires application objects (Beans) instead of classes instantiating dependencies with new. Dependency Injection (DI) supplies those dependencies into a class. Constructor injection is preferred over field (@Autowired) injection because dependencies can be declared final (immutable), required dependencies cannot be null, circular dependencies fail fast at startup, and classes become effortless to unit test with Mockito without booting Spring.',
    keyPoints: [
      'Spring ApplicationContext is the IoC container managing Bean lifecycle',
      'Constructor injection enables final fields and plain JUnit/Mockito tests',
      'Field injection hides coupling and makes unit testing harder',
      'If a class has a single constructor, @Autowired is optional since Spring 4.3',
    ],
    codeSnippet: `@Service
public class QuizService {
    private final QuizRepository quizRepo;
    private final GamificationService xpService;

    public QuizService(QuizRepository quizRepo, GamificationService xpService) {
        this.quizRepo = quizRepo;
        this.xpService = xpService;
    }
}`,
    codeLanguage: 'java',
    interviewerIntent: 'Core Spring Boot fundamentals—interviewers immediately check if you still blindly use field @Autowired.',
    avoidMistake: 'Using field injection on everything and being unable to explain how to unit-test it.',
  },
  {
    id: 'tech-spring-02',
    round: 'TECHNICAL',
    track: 'Spring Boot & Adv. Java',
    frequency: 'High Frequency',
    question: 'What does @SpringBootApplication do internally?',
    answer:
      '@SpringBootApplication is a convenience meta-annotation combining three annotations: @SpringBootConfiguration (marks the class as a Spring @Configuration source), @EnableAutoConfiguration (inspects classpath JARs and auto-configures beans like DataSource, DispatcherServlet, and Jackson via AutoConfiguration imports), and @ComponentScan (scans the current package and sub-packages for @Component, @Service, @Repository, and @Controller classes). Placing the main class in the root package ensures all sub-packages are discovered automatically.',
    keyPoints: [
      '@SpringBootConfiguration = specialized @Configuration',
      '@EnableAutoConfiguration = conditional bean wiring based on classpath + properties',
      '@ComponentScan = discovers components in root package and subpackages',
      'Starter POMs (e.g., spring-boot-starter-web) bundle compatible dependency versions',
    ],
    interviewerIntent: 'Verifies you understand Spring Boot auto-configuration instead of treating it as magic.',
    avoidMistake: 'Putting controllers outside the main application root package and wondering why endpoints return 404.',
  },
  {
    id: 'tech-spring-03',
    round: 'TECHNICAL',
    track: 'Spring Boot & Adv. Java',
    frequency: 'Must-Know',
    question: 'Explain @Controller vs @RestController, and which HTTP status codes your REST APIs return.',
    answer:
      '@Controller returns view names (like Thymeleaf HTML templates) by default unless methods are annotated with @ResponseBody. @RestController combines @Controller + @ResponseBody, automatically serializing returned Java DTOs into JSON via Jackson. For REST API status codes: 200 OK for reads/updates, 201 Created for successful POST creation, 400 Bad Request for validation failures, 401 Unauthorized when JWT is missing/expired, 403 Forbidden when authenticated user lacks role permissions, 404 Not Found for missing IDs, and 409 Conflict for duplicate unique keys.',
    keyPoints: [
      '@RestController = @Controller + @ResponseBody',
      '401 = Unauthenticated (who are you?); 403 = Unauthorized/Forbidden (you lack permission)',
      '201 Created for resource creation; 409 Conflict for duplicate email/roll number',
      'Use ResponseEntity<T> for explicit status codes and headers',
    ],
    interviewerIntent: 'Checks whether your REST APIs follow real industry HTTP semantics.',
    avoidMistake: 'Mixing up 401 and 403, or returning 200 OK with an error string inside the JSON body.',
  },
  {
    id: 'tech-spring-04',
    round: 'TECHNICAL',
    track: 'Spring Boot & Adv. Java',
    frequency: 'High Frequency',
    question: 'Walk through how Stateless JWT Authentication works in Spring Security.',
    answer:
      'In stateless JWT security, SessionCreationPolicy.STATELESS is enabled so Spring creates no HTTP session. On login, the server verifies the BCrypt password, signs a JWT containing subject (email/userId), role claims, and expiration using an HMAC secret, and returns it to React. On every protected request, React sends Authorization: Bearer <token>. Our custom OncePerRequestFilter (JwtAuthenticationFilter) extracts the token, verifies its signature and expiry, loads UserDetails, sets the SecurityContextHolder authentication, and lets @PreAuthorize or SecurityFilterChain rules allow or reject the request.',
    keyPoints: [
      'Passwords are ALWAYS hashed with BCryptPasswordEncoder—never stored in plaintext',
      'JWT is signed (tamper-proof), NOT encrypted—never put passwords inside JWT payload',
      'OncePerRequestFilter runs before UsernamePasswordAuthenticationFilter',
      'SecurityContextHolder is thread-local and cleared after each stateless request completes',
    ],
    interviewerIntent: 'Crucial full-stack security question—tests if you truly built JWT auth in your projects.',
    avoidMistake: 'Saying "JWT encrypts the user password"—JWT uses Base64Url encoding + cryptographic signature.',
  },
  {
    id: 'tech-spring-05',
    round: 'TECHNICAL',
    track: 'Spring Boot & Adv. Java',
    frequency: 'Tricky Follow-up',
    question: 'What is the Hibernate/JPA N+1 Query Problem, and how do you fix it?',
    answer:
      'The N+1 problem happens when fetching N parent entities (e.g., 20 Quizzes in 1 query) triggers N extra lazy-load SQL queries to fetch a child collection (e.g., questions or enrollments) for each parent—resulting in 21 queries instead of 1. You fix it by fetching associations eagerly in a single query using JPQL JOIN FETCH, @EntityGraph(attributePaths = ...), or returning flat DTO projections via custom @Query methods, combined with Pageable pagination.',
    keyPoints: [
      '1 query for parent list + N queries inside a loop/serialization = N+1 database bottleneck',
      'Fix 1: @Query("SELECT q FROM Quiz q JOIN FETCH q.questions")',
      'Fix 2: @EntityGraph on JpaRepository finder methods',
      'Fix 3: Direct DTO constructor projection in JPQL when only specific columns are needed',
    ],
    interviewerIntent: 'Shows real database performance awareness beyond basic CRUD.',
    avoidMistake: 'Setting FetchType.EAGER globally on @OneToMany—it triggers cartesian explosions and still hurts pagination.',
  },
  {
    id: 'tech-spring-06',
    round: 'TECHNICAL',
    track: 'Spring Boot & Adv. Java',
    frequency: 'High Frequency',
    question: 'How does @Transactional work, and how do you handle validation & errors globally in Spring Boot?',
    answer:
      '@Transactional wraps a service method in a database transaction via a Spring AOP proxy: if all operations succeed, it commits; if an unchecked RuntimeException or Error is thrown, it automatically rolls back every SQL write so partial data is never persisted (e.g., deducting product stock and creating an order). For global error handling, annotate DTO fields with Jakarta Bean Validation (@NotBlank, @Email, @Min), add @Valid on controller @RequestBody parameters, and handle MethodArgumentNotValidException and custom exceptions centrally inside a @RestControllerAdvice class.',
    keyPoints: [
      'AOP proxy caveat: calling a @Transactional method from inside the same class (this.foo()) bypasses the proxy',
      'Default rollback occurs on RuntimeException/Error; use rollbackFor = Exception.class for checked exceptions',
      '@RestControllerAdvice returns uniform JSON { timestamp, status, error, fieldErrors } across all endpoints',
    ],
    interviewerIntent: 'Tests transactional integrity and clean API error contracts.',
    avoidMistake: 'Repeating try/catch blocks in every controller method instead of using @RestControllerAdvice.',
  },
  {
    id: 'tech-spring-07',
    round: 'TECHNICAL',
    track: 'Spring Boot & Adv. Java',
    frequency: 'Must-Know',
    question: 'What are Spring Bean Scopes and why should singleton beans remain stateless?',
    answer:
      'The default Spring Bean scope is singleton—one shared instance per Spring IoC container. Other scopes include prototype (new instance every time requested), request (one per HTTP request in web apps), and session (one per HTTP session). Because Controllers and Services are singletons shared simultaneously by hundreds of concurrent HTTP request threads, storing mutable per-user data in instance fields causes race conditions and cross-user data leaks. Keep singleton beans stateless by passing request data via method parameters and local variables.',
    keyPoints: [
      'Default scope = singleton (shared across all threads)',
      'prototype = new bean created per injection/getBean() call',
      'Mutable instance variables inside @Service/@RestController cause concurrency bugs',
    ],
    interviewerIntent: 'Checks thread-safety awareness in Spring Boot web applications.',
    avoidMistake: 'Storing currentUser as a field on a @Service class.',
  },
  {
    id: 'tech-spring-08',
    round: 'TECHNICAL',
    track: 'Spring Boot & Adv. Java',
    frequency: 'Must-Know',
    question: 'Compare JDBC vs JPA/Hibernate, and what does Spring Data JPA JpaRepository give you?',
    answer:
      'JDBC is Java’s low-level API requiring manual SQL strings, PreparedStatement parameter binding, ResultSet-to-object mapping, and connection handling. JPA is the ORM specification (with Hibernate as default implementation) that maps Java @Entity classes directly to relational tables and manages dirty checking and caching. Spring Data JPA builds on top of JPA via JpaRepository<Entity, ID>, providing instant CRUD, Pageable/Sort pagination, and derived query methods (findByEmailIgnoreCase) with zero boilerplate SQL.',
    keyPoints: [
      'JDBC = full SQL control, more boilerplate; JPA/Hibernate = object-relational mapping',
      'JpaRepository extends ListCrudRepository & PagingAndSortingRepository',
      'HikariCP is Spring Boot’s default high-performance JDBC connection pool',
    ],
    interviewerIntent: 'Checks full-stack Java persistence fluency.',
    avoidMistake: 'Thinking Spring Data JPA replaces SQL knowledge—you still need SQL/indexes for tuning and custom @Query.',
  },

  // =========================================================================
  // TECHNICAL ROUND — SQL & MYSQL (7 Questions)
  // =========================================================================
  {
    id: 'tech-sql-01',
    round: 'TECHNICAL',
    track: 'SQL & MySQL',
    frequency: 'Must-Know',
    question: 'Explain INNER JOIN, LEFT JOIN, RIGHT JOIN, and SELF JOIN with a practical example.',
    answer:
      'INNER JOIN returns only rows that have matching keys in both tables. LEFT JOIN returns all rows from the left table plus matching rows from the right table (filling NULLs when no right match exists—great for finding students with zero quiz attempts). RIGHT JOIN is the mirror of LEFT JOIN. A SELF JOIN joins a table to itself using table aliases—commonly used for employee-to-manager hierarchies in an employees table.',
    keyPoints: [
      'INNER JOIN = intersection of matching rows',
      'LEFT JOIN + WHERE right.id IS NULL finds orphan/unmatched records cleanly',
      'SELF JOIN requires two distinct aliases (e.g., e.manager_id = m.id)',
    ],
    codeSnippet: `-- Find all students and their total quiz attempts (including 0 attempts)
SELECT u.id, u.full_name, COUNT(qa.id) AS attempts
FROM users u
LEFT JOIN quiz_attempts qa ON qa.user_id = u.id
GROUP BY u.id, u.full_name;`,
    codeLanguage: 'sql',
    interviewerIntent: 'Every full-stack interview asks at least one JOIN query—LEFT JOIN with NULL filtering is a classic.',
    avoidMistake: 'Putting a right-table filter in the WHERE clause after a LEFT JOIN—it silently converts it into an INNER JOIN.',
  },
  {
    id: 'tech-sql-02',
    round: 'TECHNICAL',
    track: 'SQL & MySQL',
    frequency: 'High Frequency',
    question: 'How do you find the 2nd highest (or Nth highest) score/salary in MySQL?',
    answer:
      'The cleanest modern MySQL 8 solution uses the DENSE_RANK() window function, which handles ties properly (two top scorers both rank 1, so the next distinct score ranks 2). Alternatively, for simple distinct values without ties, you can use SELECT MAX(xp_points) FROM users WHERE xp_points < (SELECT MAX(xp_points) FROM users), or ORDER BY DISTINCT xp_points DESC LIMIT 1 OFFSET 1.',
    keyPoints: [
      'DENSE_RANK() handles ties without skipping rank numbers (1, 1, 2)',
      'RANK() skips numbers after ties (1, 1, 3)',
      'ROW_NUMBER() assigns unique sequential numbers even on ties',
    ],
    codeSnippet: `WITH RankedUsers AS (
  SELECT full_name, xp_points,
         DENSE_RANK() OVER (ORDER BY xp_points DESC) AS rnk
  FROM users
)
SELECT full_name, xp_points
FROM RankedUsers
WHERE rnk = 2;`,
    codeLanguage: 'sql',
    interviewerIntent: 'Classic SQL screening question across campus and product placements.',
    avoidMistake: 'Using LIMIT 1 OFFSET 1 without DISTINCT or DENSE_RANK—if two students tie for 1st place, it returns 1st place again.',
  },
  {
    id: 'tech-sql-03',
    round: 'TECHNICAL',
    track: 'SQL & MySQL',
    frequency: 'Must-Know',
    question: 'What is the difference between WHERE and HAVING clauses in SQL?',
    answer:
      'WHERE filters individual rows BEFORE grouping (GROUP BY) and cannot reference aggregate functions like COUNT() or AVG(). HAVING filters aggregated groups AFTER GROUP BY has executed. SQL logical execution order is: FROM / JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY -> LIMIT. Filtering early in WHERE improves performance because fewer rows enter the grouping step.',
    keyPoints: [
      'WHERE = row-level filter before GROUP BY',
      'HAVING = group-level filter after GROUP BY using aggregates (COUNT, SUM, AVG)',
      'Always push non-aggregate conditions into WHERE for better index usage',
    ],
    interviewerIntent: 'Tests SQL execution order and query optimization basics.',
    avoidMistake: 'Writing WHERE COUNT(*) > 3 instead of HAVING COUNT(*) > 3.',
  },
  {
    id: 'tech-sql-04',
    round: 'TECHNICAL',
    track: 'SQL & MySQL',
    frequency: 'High Frequency',
    question: 'How do MySQL B-Tree Indexes speed up queries, and when does an index NOT get used?',
    answer:
      'A B-Tree index stores sorted key values in a balanced tree structure pointing to table rows, turning an O(n) full table scan into an O(log n) tree lookup. In composite indexes (colA, colB), MySQL follows the leftmost-prefix rule. Indexes are skipped when you wrap the indexed column in a function (WHERE LOWER(email) = ...), use a leading wildcard (LIKE "%mehta"), have high data duplication on low-cardinality booleans, or query a tiny table where a scan is cheaper. Note that indexes speed up SELECTs but slightly slow down INSERT/UPDATE/DELETE because the tree must also update.',
    keyPoints: [
      'B-Tree provides O(log n) point lookups and fast ORDER BY / range scans',
      'Leftmost prefix rule: index(dept, roll_no) helps queries on (dept) and (dept, roll_no), NOT (roll_no) alone',
      'LIKE "Aarav%" uses index; LIKE "%Aarav%" triggers full table scan',
      'Inspect query plans with EXPLAIN SELECT ...',
    ],
    interviewerIntent: 'Shows you know how to keep MySQL fast as data grows from 100 rows to 1M rows.',
    avoidMistake: 'Thinking you should index every single column—extra indexes waste disk/RAM and slow down writes.',
  },
  {
    id: 'tech-sql-05',
    round: 'TECHNICAL',
    track: 'SQL & MySQL',
    frequency: 'Must-Know',
    question: 'Explain Normalization (1NF, 2NF, 3NF) and Foreign Keys.',
    answer:
      'Normalization organizes tables to remove duplicate data and prevent insert/update/delete anomalies. 1NF requires atomic column values with no repeating groups or comma-separated lists. 2NF requires 1NF plus no partial dependency (every non-key column depends on the entire primary key). 3NF requires 2NF plus no transitive dependency (non-key columns depend only on the primary key, not another non-key column—e.g., storing department_name in a separate departments table referenced by department_id FK). Foreign keys enforce referential integrity so child rows cannot point to nonexistent parents.',
    keyPoints: [
      '1NF: Atomic columns, unique rows (Primary Key)',
      '2NF: No partial dependency on composite PK',
      '3NF: No transitive dependency (non-key -> non-key)',
      'Foreign Keys guarantee valid parent-child links across tables',
    ],
    interviewerIntent: 'Verifies clean schema design ability before writing @Entity classes.',
    avoidMistake: 'Storing comma-separated IDs like "1,4,7" in a single column—violates 1NF; use a junction table instead.',
  },
  {
    id: 'tech-sql-06',
    round: 'TECHNICAL',
    track: 'SQL & MySQL',
    frequency: 'Must-Know',
    question: 'What are ACID properties in relational databases?',
    answer:
      'ACID guarantees reliable database transactions: Atomicity ensures all SQL statements in a transaction succeed together or roll back completely (all-or-nothing). Consistency ensures every transaction leaves the database in a valid state honoring constraints, foreign keys, and invariants. Isolation ensures concurrent transactions do not corrupt each other’s intermediate state (controlled via isolation levels like READ COMMITTED or MySQL InnoDB’s default REPEATABLE READ). Durability guarantees committed data survives power loss or server crashes via write-ahead redo logs.',
    keyPoints: [
      'Atomicity: All-or-nothing rollback',
      'Consistency: Constraints & invariants remain valid',
      'Isolation: Concurrent transactions isolated (InnoDB default: REPEATABLE READ)',
      'Durability: Committed writes persisted to non-volatile redo log/disk',
    ],
    interviewerIntent: 'Standard CS/SQL placement question for backend and full-stack roles.',
    avoidMistake: 'Confusing Consistency in ACID (constraint validity) with Consistency in CAP theorem (all nodes read latest write).',
  },
  {
    id: 'tech-sql-07',
    round: 'TECHNICAL',
    track: 'SQL & MySQL',
    frequency: 'Must-Know',
    question: 'Compare DELETE, TRUNCATE, and DROP, plus PRIMARY KEY vs UNIQUE KEY.',
    answer:
      'DELETE is a DML command that removes specific rows using a WHERE clause, fires triggers, logs each row deletion, and can be rolled back inside a transaction. TRUNCATE is a DDL command that rapidly deallocates all rows from a table, resets AUTO_INCREMENT, and usually cannot be rolled back in MySQL. DROP removes the entire table structure, data, and indexes permanently. For keys: a table has at most one PRIMARY KEY (cannot be NULL, uniquely identifies each row, and acts as InnoDB’s clustered index), whereas a table can have multiple UNIQUE keys (and MySQL allows multiple NULLs unless NOT NULL is set).',
    keyPoints: [
      'DELETE = DML, row-by-row with WHERE, rollback-safe',
      'TRUNCATE = DDL, wipes all rows fast, resets AUTO_INCREMENT',
      'DROP = DDL, deletes table definition + data completely',
      '1 Primary Key (NOT NULL) vs multiple Unique Keys',
    ],
    interviewerIntent: 'Quick precision check in technical screening rounds.',
    avoidMistake: 'Saying TRUNCATE supports a WHERE clause—only DELETE supports WHERE.',
  },

  // =========================================================================
  // TECHNICAL ROUND — REACT JS & INTEGRATION (7 Questions)
  // =========================================================================
  {
    id: 'tech-react-01',
    round: 'TECHNICAL',
    track: 'React JS',
    frequency: 'Must-Know',
    question: 'How does React’s Virtual DOM work, and why should you avoid array index as a list key?',
    answer:
      'The Virtual DOM is a lightweight JavaScript representation of the real DOM. When state changes, React renders a new Virtual DOM tree, diffs it against the previous tree (Reconciliation), and batches only the minimal real DOM updates needed. Each list item needs a stable, unique key (like student.id) so React tracks which item was added, removed, or reordered. Using the array index breaks when items are inserted, sorted, or deleted—React mismatches component state and input values to the wrong row.',
    keyPoints: [
      'Virtual DOM diffing avoids expensive full-page DOM repaints',
      'Stable keys (database IDs) preserve component state across sorting/filtering/deletes',
      'Array index keys are only safe for purely static, non-reordered lists',
    ],
    interviewerIntent: 'Fundamental React rendering check.',
    avoidMistake: 'Saying "Virtual DOM is always faster than raw DOM"—its value is declarative UI + batched minimal updates.',
  },
  {
    id: 'tech-react-02',
    round: 'TECHNICAL',
    track: 'React JS',
    frequency: 'High Frequency',
    question: 'Explain useState vs useRef, and why functional updates matter in useState.',
    answer:
      'useState stores reactive UI state: calling its setter schedules a re-render with the new value. useRef returns a mutable { current } container that persists across renders WITHOUT triggering a re-render when mutated—making it ideal for DOM element references (focus/scroll), WebSocket handles, or interval timer IDs. When new state depends on previous state (e.g., rapid clicks or timers), always pass a functional updater setCount(prev => prev + 1) instead of setCount(count + 1) so React reads the latest queued state rather than a stale closure.',
    keyPoints: [
      'useState change -> triggers component re-render',
      'useRef change -> persists across renders with ZERO re-render',
      'Functional updater prev => ... prevents stale closure bugs inside async callbacks/timers',
    ],
    interviewerIntent: 'Tests real React hooks mastery beyond basic counter tutorials.',
    avoidMistake: 'Mutating state objects directly (e.g., list.push(item)) instead of returning a new array/object reference.',
  },
  {
    id: 'tech-react-03',
    round: 'TECHNICAL',
    track: 'React JS',
    frequency: 'High Frequency',
    question: 'How does useEffect work with its dependency array and cleanup function?',
    answer:
      'useEffect synchronizes a component with external systems (API fetches, WebSocket subscriptions, timers, event listeners) after React commits the render. With no dependency array, it runs after every render; with [], it runs once on mount; with [id], it runs on mount and whenever id changes. Returning a cleanup function cancels timers, closes WebSockets, or aborts in-flight fetches right before the effect re-runs or the component unmounts—preventing memory leaks and race conditions.',
    keyPoints: [
      '[] = run once on mount; [dep] = run when dep changes',
      'Cleanup function prevents memory leaks (clearInterval, socket.close, AbortController)',
      'Never mutate state unconditionally inside an effect without deps—it causes an infinite render loop',
    ],
    codeSnippet: `useEffect(() => {
  let active = true;
  api.get('/topics').then(({ data }) => {
    if (active) setTopics(data);
  });
  return () => { active = false; };
}, []);`,
    codeLanguage: 'tsx',
    interviewerIntent: 'Checks whether you can prevent infinite fetch loops and memory leaks in SPAs.',
    avoidMistake: 'Making the useEffect callback itself async (useEffect(async () => ...))—define an async helper inside instead.',
  },
  {
    id: 'tech-react-04',
    round: 'TECHNICAL',
    track: 'React JS',
    frequency: 'Must-Know',
    question: 'Compare Props vs State, Lifting State Up, and avoiding Prop Drilling with Context.',
    answer:
      'Props are read-only inputs passed from parent to child, whereas State is mutable data owned and updated within a component. When two sibling components need to stay in sync (such as a filter bar and a results list), you lift state up to their nearest common parent and pass values + callbacks down as props. When global data like the authenticated user, JWT session, or toast notifications is needed across many nested pages, React Context (AuthContext) prevents passing props through intermediate components that do not use them.',
    keyPoints: [
      'Props are immutable from the child’s perspective; State is locally managed',
      'Lift state up for shared sibling state; use Context for app-wide cross-cutting state (Auth, Theme)',
      'Keep derived values computed during render (useMemo if heavy) rather than duplicating into extra state',
    ],
    interviewerIntent: 'Evaluates clean React state architecture.',
    avoidMistake: 'Copying props into useState unnecessarily and causing synchronization bugs.',
  },
  {
    id: 'tech-react-05',
    round: 'TECHNICAL',
    track: 'React JS',
    frequency: 'Must-Know',
    question: 'What are Controlled vs Uncontrolled components, and how do you handle forms cleanly in React?',
    answer:
      'In a Controlled component, React state owns the input’s value via value={email} and onChange={e => setEmail(e.target.value)}, enabling instant validation, character limits, and submit button disabling. In an Uncontrolled component, the DOM manages the input value internally and React reads it on submit via a ref (useRef). Controlled inputs are standard for production forms because validation errors, reset actions, and loading/disabled states stay predictable and synchronized.',
    keyPoints: [
      'Controlled = single source of truth in React state (value + onChange)',
      'Uncontrolled = DOM holds value, accessed via ref (useful for file inputs <input type="file">)',
      'Always disable the submit button while submitting=true to avoid duplicate POST requests',
    ],
    interviewerIntent: 'Checks practical React form handling and UX safety.',
    avoidMistake: 'Leaving value={email} without an onChange handler, which freezes the input as read-only.',
  },
  {
    id: 'tech-react-06',
    round: 'TECHNICAL',
    track: 'React JS',
    frequency: 'High Frequency',
    question: 'How do you connect a React Vite frontend (:5173) to a Spring Boot backend (:8080) without CORS or auth issues?',
    answer:
      'In full-stack development, browsers block cross-origin requests from http://localhost:5173 to http://localhost:8080 unless configured. We solve this cleanly in two ways: (1) configure CorsConfigurationSource in Spring SecurityConfig allowing origin http://localhost:5173, methods GET/POST/PUT/DELETE/OPTIONS, and Authorization/Content-Type headers, and (2) configure a Vite dev proxy for /api in vite.config.ts. On the client, a centralized Axios instance (api.ts) reads VITE_API_BASE_URL and uses a request interceptor to attach Authorization: Bearer <jwt> automatically before every API call.',
    keyPoints: [
      'CORS OPTIONS preflight requests must be permitted in Spring SecurityConfig',
      'Centralized Axios request interceptor injects Bearer JWT automatically',
      'Vite env vars must start with VITE_ to be exposed via import.meta.env',
    ],
    interviewerIntent: 'Directly tests real full-stack integration experience from your projects.',
    avoidMistake: 'Adding @CrossOrigin("*") on one controller while forgetting Spring Security’s .cors(Customizer.withDefaults()), which still blocks preflight OPTIONS with 403.',
  },
  {
    id: 'tech-react-07',
    round: 'TECHNICAL',
    track: 'React JS',
    frequency: 'Must-Know',
    question: 'How do you protect routes and handle expired JWT tokens in a React SPA?',
    answer:
      'In React Router, protected pages check auth state from AuthContext: while authLoading is true, wait cleanly; if unauthenticated, redirect to /auth?mode=register&next=<currentPath> so the user returns to their target page after signing up or signing in. Simultaneously, an Axios response interceptor watches for 401 Unauthorized responses on authenticated requests, clears the stale token, resets AuthContext user state, and prompts re-login. Critically, UI route guards are only for UX—actual security enforcement always lives in Spring Security on the server.',
    keyPoints: [
      'Client route protection improves UX; server-side JWT + @PreAuthorize enforces real security',
      'Axios response interceptor handles 401 globally instead of duplicating checks in every page',
      'Preserve ?next= redirect URLs so users return cleanly after sign-up/login',
    ],
    interviewerIntent: 'Checks full-stack authentication lifecycle mastery.',
    avoidMistake: 'Believing hiding a React button or route is enough security without backend authorization checks.',
  },

  // =========================================================================
  // HR & BEHAVIORAL ROUND (14 Placement-Critical Questions)
  // =========================================================================
  {
    id: 'hr-01',
    round: 'HR',
    track: 'HR & Behavioral',
    frequency: 'Must-Know',
    question: 'Tell me about yourself.',
    answer:
      'Use a crisp 60-second Past -> Present -> Future structure: "I am a final-year Computer Science graduate / aspiring Java Full-Stack Developer with strong hands-on experience in Core Java, Spring Boot, MySQL, and React JS. Recently, I built end-to-end applications including a Student Management System and an Online Quiz Platform with stateless JWT security, paginated REST APIs, and normalized MySQL schemas. I enjoy turning complex backend workflows into clean, reliable APIs and responsive interfaces, and I am excited to bring this problem-solving mindset and strong engineering fundamentals to your software engineering team."',
    keyPoints: [
      'Keep it under 60–75 seconds—highlight technical stack + 1–2 concrete built projects',
      'Avoid reciting family background, school marks, or hobbies unless asked',
      'End by connecting your skills directly to the developer role you are interviewing for',
    ],
    interviewerIntent: 'Sets the first impression, evaluates communication clarity, and lets you steer the interview toward your strengths.',
    avoidMistake: 'Rambling for 4 minutes about childhood/school details or simply reading your resume line-by-line.',
  },
  {
    id: 'hr-02',
    round: 'HR',
    track: 'HR & Behavioral',
    frequency: 'High Frequency',
    question: 'Why should we hire you over other candidates?',
    answer:
      '"While many candidates know Java syntax theoretically, I have applied Java 21, Spring Boot, MySQL, and React end-to-end across full-stack projects—writing normalized database schemas, implementing JWT authentication and role-based access, handling edge cases with @RestControllerAdvice, and testing APIs in Postman. Because I already know how frontend, backend, and database layers fit together, I can onboard quickly onto your codebase, write clean maintainable code, and take ownership of features from day one."',
    keyPoints: [
      'Back every claim with concrete proof (full-stack stack, Postman testing, JWT, MySQL)',
      'Emphasize fast onboarding, ownership, and willingness to learn production standards',
      'Sound confident and factual, never arrogant against other applicants',
    ],
    interviewerIntent: 'Looks for self-awareness and proof that you add value faster than an average fresher.',
    avoidMistake: 'Generic clichés like "Because I am hardworking and a quick learner" without any concrete example.',
  },
  {
    id: 'hr-03',
    round: 'HR',
    track: 'HR & Behavioral',
    frequency: 'High Frequency',
    question: 'Walk me through your main project and what YOU personally built.',
    answer:
      'Structure your pitch in 4 steps: (1) Problem Statement (what pain point it solves), (2) Architecture & Tech Stack (React 19 + Axios -> Spring Boot 3.4 REST + Spring Security JWT -> MySQL 8), (3) Your Specific Ownership (e.g., designing the 3-table schema, building JwtAuthenticationFilter, implementing Pageable search with B-Tree indexes, and wiring React forms with validation), and (4) Measurable Outcome (e.g., reduced search latency, prevented duplicate entries with UNIQUE constraints + 409 Conflict handling, and verified every flow via Postman).',
    keyPoints: [
      'Speak in "I built / I designed" for your parts instead of vague "we did everything"',
      'Mention one specific technical trade-off you made (e.g., DTOs vs Entities, B-Tree index)',
      'Connect it directly to the Project Defense Q&A tab in DevSpace',
    ],
    interviewerIntent: 'Verifies genuine hands-on ownership versus copying a template project.',
    avoidMistake: 'Being unable to explain how login, database tables, or API error handling work in your own project.',
  },
  {
    id: 'hr-04',
    round: 'HR',
    track: 'HR & Behavioral',
    frequency: 'Must-Know',
    question: 'What are your greatest strengths and one real weakness you are working on?',
    answer:
      'Strength: "Structured debugging and end-to-end ownership—when an issue crosses React, Spring Boot, and MySQL, I inspect Network payloads, server logs, and SQL queries systematically rather than guessing." Weakness (real + actively improved): "Earlier, I used to spend too much time trying to perfect minor UI details or figure out a bug alone before asking for feedback. Now I set a 30-minute timebox for independent debugging, document what I tested, and then ask a mentor or peer—which made my delivery much faster and more collaborative."',
    keyPoints: [
      'Pair strength with a concrete engineering habit',
      'Pick a real, non-fatal weakness and spend 70% of your answer on the system you built to fix it',
    ],
    interviewerIntent: 'Tests honesty, maturity, and coachability.',
    avoidMistake: 'Fake humble-brag weaknesses like "I am a perfectionist" or "I work too hard", or fatal flaws like "I miss deadlines".',
  },
  {
    id: 'hr-05',
    round: 'HR',
    track: 'HR & Behavioral',
    frequency: 'High Frequency',
    question: 'Tell me about a tough bug or technical challenge you faced and how you solved it (STAR Method).',
    answer:
      'Situation: While connecting my React frontend on port 5173 to my Spring Boot API on port 8080, authenticated POST requests failed with 403 CORS errors even after adding @CrossOrigin. Task: Identify why browser preflight OPTIONS requests were blocked before reaching the controller. Action: I inspected the browser Network tab, traced Spring Security’s filter chain, added .cors(Customizer.withDefaults()) with an explicit CorsConfigurationSource bean allowing OPTIONS and Authorization headers, and verified preflight + JWT flow in Postman and Chrome DevTools. Result: All CRUD endpoints worked reliably across origins with zero security bypasses.',
    keyPoints: [
      'Use STAR: Situation -> Task -> Action -> Result',
      'Show methodical root-cause debugging (DevTools, logs, isolation)',
      'Mention the final verified result and what you learned',
    ],
    interviewerIntent: 'Evaluates composure under pressure and real engineering problem-solving.',
    avoidMistake: 'Saying "I never faced major bugs" or "I just copied code from StackOverflow until it worked".',
  },
  {
    id: 'hr-06',
    round: 'HR',
    track: 'HR & Behavioral',
    frequency: 'Must-Know',
    question: 'Why do you want to join our company?',
    answer:
      '"I researched your recent engineering work in [mention company domain: fintech/enterprise SaaS/cloud platforms] and noticed your focus on scalable backend services and reliable customer-facing products. As someone who enjoys Java, Spring Boot, SQL, and modern React development, joining a team with strong code-review culture and real production scale aligns directly with my goal of growing into a dependable full-stack engineer."',
    keyPoints: [
      'Always reference 1–2 genuine facts about the company’s products, tech stack, or engineering culture',
      'Connect what the company builds with the skills you bring',
    ],
    interviewerIntent: 'Checks whether you genuinely researched the company or mass-applied blindly.',
    avoidMistake: 'Only talking about salary, brand name, or location perks.',
  },
  {
    id: 'hr-07',
    round: 'HR',
    track: 'Situational & Career',
    frequency: 'High Frequency',
    question: 'If assigned to a project using a language or framework outside Java/React, how would you adapt?',
    answer:
      '"Core engineering principles—REST API design, authentication, relational modeling, clean code, and debugging—transfer across stacks. Even while learning Java and React, I had to pick up Spring Security, MySQL indexing, and TypeScript from documentation and hands-on building. I would ramp up quickly by reading the existing codebase, studying official docs, building a small proof-of-concept ticket first, and asking targeted questions during code reviews."',
    keyPoints: [
      'Emphasize transferable fundamentals (HTTP, SQL, Git, testing, debugging)',
      'Show enthusiasm without sounding unfocused',
    ],
    interviewerIntent: 'Service & product companies often allocate freshers based on live project demand.',
    avoidMistake: 'Saying "No, I only want to code in Java" — rigidity is an instant HR red flag.',
  },
  {
    id: 'hr-08',
    round: 'HR',
    track: 'HR & Behavioral',
    frequency: 'High Frequency',
    question: 'Tell me about a time you disagreed with a teammate and how you resolved it.',
    answer:
      'Situation: During a group project, a teammate wanted to return raw JPA entities directly from controllers to save time, while I recommended DTOs. Action: Instead of arguing opinions, I showed a concrete example where returning the entity exposed the passwordHash field and caused an infinite JSON recursion loop, and offered to write the first DTO mapper myself so it wouldn’t slow us down. Result: We adopted DTOs across all endpoints, kept our API clean, and finished ahead of demo day.',
    keyPoints: [
      'Focus on data, user impact, and shared project goals—never ego',
      'Show empathy and willingness to do the extra work to prove a cleaner approach',
    ],
    interviewerIntent: 'Screens for teamwork maturity and conflict resolution.',
    avoidMistake: 'Blaming teammates or saying "I always get my way because I know more".',
  },
  {
    id: 'hr-09',
    round: 'HR',
    track: 'Situational & Career',
    frequency: 'Must-Know',
    question: 'How do you handle tight deadlines or multiple tasks competing for your attention?',
    answer:
      '"I break the work into must-have core deliverables versus nice-to-have polish, estimate realistically, and tackle high-risk integration blockers (like database schema and authentication) first. I track tasks on a checklist, communicate early if scope risks slipping, and avoid cutting corners on input validation or error handling so we don’t create bigger bugs right before submission."',
    keyPoints: [
      'Prioritization (critical path first) + transparent early communication',
      'Maintaining code quality under time pressure',
    ],
    interviewerIntent: 'Checks sprint discipline and communication reliability.',
    avoidMistake: 'Saying "I just pull all-nighters and skip testing".',
  },
  {
    id: 'hr-10',
    round: 'HR',
    track: 'Situational & Career',
    frequency: 'Tricky Follow-up',
    question: 'How do you explain an academic gap, lower GPA, or transition from a non-CS branch?',
    answer:
      '"During that phase, I realized my strongest interest and aptitude lie in software engineering rather than rote theory. I took ownership of the transition by committing to structured daily coding—completing Core Java, Spring Boot, MySQL, and React projects end-to-end, testing APIs, and practicing problem-solving consistently. My recent projects and technical performance reflect where my skills stand today."',
    keyPoints: [
      'Be 100% honest, brief, and non-defensive—never fabricate excuses',
      'Pivot immediately to measurable proof of current technical readiness',
    ],
    interviewerIntent: 'Looks for accountability and growth mindset rather than perfection.',
    avoidMistake: 'Blaming professors, college curriculum, or luck.',
  },
  {
    id: 'hr-11',
    round: 'HR',
    track: 'HR & Behavioral',
    frequency: 'Must-Know',
    question: 'Where do you see yourself in the next 3 to 5 years?',
    answer:
      '"In the first 1–2 years, I want to become a reliable contributor who deeply understands your codebase, writes production-quality backend and frontend code, and learns system design, CI/CD, and cloud deployments from senior engineers. By year 3–5, I aim to grow into a senior full-stack / backend engineer capable of owning end-to-end architecture decisions and mentoring incoming junior developers."',
    keyPoints: [
      'Show commitment to mastering craft inside the company first',
      'Balance ambition with realistic engineering progression',
    ],
    interviewerIntent: 'Checks stability and alignment with long-term company career paths.',
    avoidMistake: 'Saying "In 2 years I will leave for an MBA / start my own company" or "I want to be CEO".',
  },
  {
    id: 'hr-12',
    round: 'HR',
    track: 'Situational & Career',
    frequency: 'Must-Know',
    question: 'Are you open to relocation, hybrid/on-site work, or flexible shifts if required by the project?',
    answer:
      '"Yes, I am flexible with relocation and hybrid or on-site collaboration—especially early in my career, working closely with teammates accelerates learning and code reviews. I am also open to occasional shift overlap when supporting critical releases or global client teams."',
    keyPoints: [
      'Give a clear, positive answer if you genuinely are flexible; clarify constraints politely if any exist',
      'Frame on-site collaboration as a learning advantage',
    ],
    interviewerIntent: 'Operational eligibility check before releasing the offer letter.',
    avoidMistake: 'Giving vague "maybe / I’ll have to ask later" responses after passing all technical rounds.',
  },
  {
    id: 'hr-13',
    round: 'HR',
    track: 'Situational & Career',
    frequency: 'Must-Know',
    question: 'What are your salary expectations?',
    answer:
      'For campus/fresher roles with fixed bands: "My priority right now is joining a strong engineering team where I can contribute and grow rapidly; I am comfortable with your standard compensation band for this role." If pushed for a range (after researching market rates): "Based on my full-stack project experience and market benchmarks for this role in this city, I am looking at a range around [X–Y], though I am open to discussing total compensation and growth opportunities."',
    keyPoints: [
      'Research realistic role benchmarks beforehand (AmbitionBox, Glassdoor, Levels.fyi)',
      'Stay polite, flexible, and value-oriented',
    ],
    interviewerIntent: 'Assesses expectation alignment with role budget.',
    avoidMistake: 'Naming an uninformed extreme figure or saying "Give me whatever you want" unprofessionally.',
  },
  {
    id: 'hr-14',
    round: 'HR',
    track: 'HR & Behavioral',
    frequency: 'Must-Know',
    question: 'Do you have any questions for us?',
    answer:
      'ALWAYS ask 1–2 thoughtful questions—never say "No, I have no questions." Great options: (1) "What does the first 90 days look like for a new developer on your team, and what makes someone succeed early?" (2) "Which tech stack or architectural challenge is the team focusing on most right now?" (3) "How are code reviews and mentorship structured for junior engineers?"',
    keyPoints: [
      'Asking thoughtful questions signals genuine curiosity and maturity',
      'Avoid asking about leaves, lunch timings, or appraisal hikes in the first round',
    ],
    interviewerIntent: 'Final check on enthusiasm and cultural fit.',
    avoidMistake: 'Saying "No, everything is clear" and ending the conversation flatly.',
  },
];
