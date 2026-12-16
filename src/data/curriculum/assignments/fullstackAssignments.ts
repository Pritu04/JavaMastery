import type { ProgrammingAssignmentItem } from '../practicePrograms.ts';

export const EXTRA_FULLSTACK_ASSIGNMENTS: ProgrammingAssignmentItem[] = [
  // =========================================================================
  // ADVANCED JAVA & SPRING BOOT (17 assignments: assign-adv-5 .. assign-adv-21)
  // =========================================================================
  {
    id: 'assign-adv-5',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-1', 'advanced-java-2'],
    title: 'JDBC PreparedStatement Batch Insert & Transaction Commit',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Write a JDBC service method that inserts multiple Student rows inside a manual transaction (`setAutoCommit(false)`), executes a batch via PreparedStatement, and rolls back safely on SQLException.',
    sampleInput: 'List of 3 Student records -> single atomic commit',
    expectedOutput: 'Batch committed 3 rows atomically (or rolled back cleanly on SQL error).',
    stepByStepPlan: [
      'Disable auto-commit via conn.setAutoCommit(false) before opening PreparedStatement.',
      'Bind positional ? parameters in a loop and call ps.addBatch().',
      'Execute ps.executeBatch() then conn.commit(); rollback in catch(SQLException).',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.List;

public class StudentBatchDao {
    public int[] insertBatch(Connection conn, List<String[]> students) throws SQLException {
        String sql = "INSERT INTO students (username, email) VALUES (?, ?)";
        conn.setAutoCommit(false);
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            for (String[] row : students) {
                ps.setString(1, row[0]);
                ps.setString(2, row[1]);
                ps.addBatch();
            }
            int[] counts = ps.executeBatch();
            conn.commit();
            return counts;
        } catch (SQLException ex) {
            conn.rollback();
            throw ex;
        } finally {
            conn.setAutoCommit(true);
        }
    }
}`,
    solutionExplanation:
      'PreparedStatement batching cuts database network round-trips, while explicit commit/rollback ensures partial failures never leave corrupt half-saved data.',
  },
  {
    id: 'assign-adv-6',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-6', 'advanced-java-7'],
    title: 'HikariCP DataSource Configuration Bean',
    difficulty: 'EASY',
    estimatedMinutes: 15,
    problemStatement:
      'Configure a production-tuned HikariCP connection pool in Spring JavaConfig setting maxPoolSize, minimumIdle, connectionTimeout, and leakDetectionThreshold.',
    sampleInput: 'JDBC URL + MySQL pool limits (max 20, idle 5)',
    expectedOutput: 'HikariDataSource bean initialized with pool sizing and 2s leak detection.',
    stepByStepPlan: [
      'Create a @Configuration class with a @Bean method returning DataSource.',
      'Populate HikariConfig with JDBC URL, credentials, maxPoolSize(20), and minIdle(5).',
      'Set leakDetectionThreshold(2000) to flag unclosed connections early.',
    ],
    codeLanguage: 'java',
    solutionCode: `import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import javax.sql.DataSource;

@Configuration
public class DataSourceConfig {
    @Bean
    public DataSource dataSource() {
        HikariConfig cfg = new HikariConfig();
        cfg.setJdbcUrl("jdbc:mysql://localhost:3306/javamastery");
        cfg.setMaximumPoolSize(20);
        cfg.setMinimumIdle(5);
        cfg.setConnectionTimeout(30000);
        cfg.setLeakDetectionThreshold(2000);
        return new HikariDataSource(cfg);
    }
}`,
    solutionExplanation:
      'Connection pooling reuses open TCP sockets across requests, cutting millisecond connection handshakes down to microseconds.',
  },
  {
    id: 'assign-adv-7',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-11', 'advanced-java-12'],
    title: 'Spring Core Constructor Injection & @Qualifier Routing',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Resolve a Spring bean ambiguity where two implementations of NotificationSender (`EmailSender` and `SmsSender`) exist, wiring the SMS channel explicitly via `@Qualifier`.',
    sampleInput: 'NotificationSender beans: emailSender, smsSender',
    expectedOutput: 'OrderAlertService dispatches alert cleanly via smsSender.',
    stepByStepPlan: [
      'Define NotificationSender interface with send(String to, String msg).',
      'Annotate two @Service beans with explicit bean names ("emailSender", "smsSender").',
      'Inject @Qualifier("smsSender") into the OrderAlertService constructor.',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

public interface NotificationSender {
    void send(String target, String message);
}

@Service("emailSender")
class EmailSender implements NotificationSender {
    public void send(String target, String message) { /* SMTP send */ }
}

@Service("smsSender")
class SmsSender implements NotificationSender {
    public void send(String target, String message) { /* SMS gateway */ }
}

@Service
class OrderAlertService {
    private final NotificationSender sender;

    public OrderAlertService(@Qualifier("smsSender") NotificationSender sender) {
        this.sender = sender;
    }

    public void notifyDispatch(String phone) {
        sender.send(phone, "Your order is out for delivery.");
    }
}`,
    solutionExplanation:
      'Constructor injection guarantees required dependencies are immutable (`final`) and testable without reflection, while `@Qualifier` disambiguates multiple beans.',
  },
  {
    id: 'assign-adv-8',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-14', 'advanced-java-15'],
    title: 'RESTful CRUD Controller with ResponseEntity Status Codes',
    difficulty: 'EASY',
    estimatedMinutes: 25,
    problemStatement:
      'Build a Spring Boot `@RestController` supporting GET by ID, POST create returning `201 Created` with Location header, PUT update, and DELETE returning `204 No Content`.',
    sampleInput: 'POST /api/courses -> 201 Created; DELETE /api/courses/4 -> 204 No Content',
    expectedOutput: 'Proper HTTP semantics returned for GET 200, POST 201, DELETE 204.',
    stepByStepPlan: [
      'Annotate class with @RestController and @RequestMapping("/api/courses").',
      'Inject CourseService via constructor.',
      'Return ResponseEntity.created(uri).body(saved) on POST and ResponseEntity.noContent().build() on DELETE.',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.net.URI;

@RestController
@RequestMapping("/api/courses")
public class CourseApiController {
    private final CourseService courseService;

    public CourseApiController(CourseService courseService) {
        this.courseService = courseService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<CourseDto> findOne(@PathVariable Long id) {
        return ResponseEntity.ok(courseService.getById(id));
    }

    @PostMapping
    public ResponseEntity<CourseDto> create(@RequestBody CourseDto dto) {
        CourseDto created = courseService.create(dto);
        return ResponseEntity.created(URI.create("/api/courses/" + created.id())).body(created);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> remove(@PathVariable Long id) {
        courseService.delete(id);
        return ResponseEntity.noContent().build();
    }
}`,
    solutionExplanation:
      'Explicit `ResponseEntity` builders ensure REST clients receive accurate semantic HTTP status codes (`201`, `204`, `200`) rather than generic 200 OK for every route.',
  },
  {
    id: 'assign-adv-9',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-16', 'advanced-java-17'],
    title: 'Jakarta Bean Validation DTO (@Valid, @NotBlank, @Min, @Email)',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Create an immutable Java record DTO `SignupRequest` annotated with Jakarta Validation constraints and enforce validation automatically inside a Spring Boot POST endpoint.',
    sampleInput: 'username="", email="bad-email", age=14 -> triggers 400 Bad Request',
    expectedOutput: 'ConstraintViolation triggers structured field error map before service layer runs.',
    stepByStepPlan: [
      'Define record SignupRequest with @NotBlank username, @Email email, @Min(16) age.',
      'Apply @Valid before @RequestBody in the controller method signature.',
      'Pair with @RestControllerAdvice to collect field errors into JSON.',
    ],
    codeLanguage: 'java',
    solutionCode: `import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

public record SignupRequest(
    @NotBlank(message = "Username is required")
    @Size(min = 3, max = 30)
    String username,

    @NotBlank @Email(message = "Provide a valid email")
    String email,

    @Min(value = 16, message = "Minimum age is 16")
    int age
) {}

@RestController
@RequestMapping("/api/users")
class SignupController {
    @PostMapping("/register")
    public ResponseEntity<String> register(@Valid @RequestBody SignupRequest req) {
        return ResponseEntity.ok("Validated user: " + req.username());
    }
}`,
    solutionExplanation:
      'Adding `@Valid` stops malformed payloads at the controller boundary so business services only handle verified input.',
  },
  {
    id: 'assign-adv-10',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-19', 'advanced-java-20'],
    title: 'Spring Data JPA One-to-Many Mapping & @EntityGraph Fix',
    difficulty: 'MEDIUM',
    estimatedMinutes: 30,
    problemStatement:
      'Prevent the Hibernate N+1 query problem when loading Courses together with their Topic children by adding `@EntityGraph(attributePaths = "topics")` on the JPA Repository.',
    sampleInput: 'Load 10 Courses with 12 Topics each',
    expectedOutput: 'Executes 1 LEFT JOIN query instead of 1 + 10 = 11 SQL queries.',
    stepByStepPlan: [
      'Map @OneToMany(mappedBy = "course", fetch = FetchType.LAZY) on Course.',
      'Keep FetchType.LAZY as default so lightweight endpoints remain fast.',
      'Add @EntityGraph(attributePaths = "topics") on the specialized repository method.',
    ],
    codeLanguage: 'java',
    solutionCode: `import jakarta.persistence.*;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

@Entity
class CourseEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String slug;

    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL)
    private List<TopicEntity> topics;
}

@Entity
class TopicEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id")
    private CourseEntity course;
}

public interface CourseGraphRepository extends JpaRepository<CourseEntity, Long> {
    @EntityGraph(attributePaths = "topics")
    List<CourseEntity> findAllWithTopicsBy();
}`,
    solutionExplanation:
      'Lazy associations avoid loading huge object graphs globally, while `@EntityGraph` selectively issues a single JOIN fetch for screens that need children immediately.',
  },
  {
    id: 'assign-adv-11',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-21', 'advanced-java-22'],
    title: 'Atomic Wallet Transfer with @Transactional & Rollback Rules',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Implement a bank wallet transfer method annotated with `@Transactional(rollbackFor = Exception.class)` that debits sender, credits receiver, and guarantees rollback if balance is insufficient.',
    sampleInput: 'transfer(fromId=1, toId=2, amount=500)',
    expectedOutput: 'Either both accounts update atomically or zero balances change.',
    stepByStepPlan: [
      'Annotate service method with @Transactional(rollbackFor = Exception.class).',
      'Load both accounts; throw InsufficientFundsException if sender.balance < amount.',
      'Debit sender and credit receiver, persisting both via repository.',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;

@Service
public class WalletTransferService {
    private final AccountRepository repo;

    public WalletTransferService(AccountRepository repo) {
        this.repo = repo;
    }

    @Transactional(rollbackFor = Exception.class)
    public void transfer(Long fromId, Long toId, BigDecimal amount) {
        Account from = repo.findById(fromId).orElseThrow();
        Account to = repo.findById(toId).orElseThrow();

        if (from.getBalance().compareTo(amount) < 0) {
            throw new IllegalStateException("Insufficient balance");
        }
        from.debit(amount);
        to.credit(amount);
        repo.save(from);
        repo.save(to);
    }
}`,
    solutionExplanation:
      'Spring AOP wraps `@Transactional` methods in a database transaction proxy: any uncaught exception rolls back the debit so money is never lost in transit.',
  },
  {
    id: 'assign-adv-12',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-23', 'advanced-java-24'],
    title: 'Spring Security Stateless JWT Filter & SecurityFilterChain',
    difficulty: 'HARD',
    estimatedMinutes: 35,
    problemStatement:
      'Configure a Spring Security 6 `SecurityFilterChain` bean with stateless sessions (`SessionCreationPolicy.STATELESS`), public `/api/auth/**` routes, role-protected `/api/admin/**`, and a custom `OncePerRequestFilter`.',
    sampleInput: 'GET /api/admin/users without Bearer JWT -> 401/403; with ADMIN JWT -> 200',
    expectedOutput: 'Stateless filter chain authenticates SecurityContext per request.',
    stepByStepPlan: [
      'Disable CSRF for stateless REST APIs and set SessionCreationPolicy.STATELESS.',
      'Authorize /api/auth/** permitAll, /api/admin/** hasRole("ADMIN"), others authenticated.',
      'Register jwtFilter before UsernamePasswordAuthenticationFilter.',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class ApiSecurityConfig {
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthFilter jwtFilter) throws Exception {
        return http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
            .build();
    }
}`,
    solutionExplanation:
      'Stateless JWT APIs never store HTTP session cookies on the server, allowing horizontal scaling across multiple backend nodes effortlessly.',
  },
  {
    id: 'assign-adv-13',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-24', 'advanced-java-25'],
    title: 'Method-Level RBAC with @PreAuthorize & Ownership Guard',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Protect a service method using `@PreAuthorize` so either a `SUPER_ADMIN` or the resource owner (`#username == authentication.name`) can edit a student profile.',
    sampleInput: 'Edit attempt by "rohan" on "aanya" profile -> AccessDeniedException',
    expectedOutput: 'Authorization checked declaratively before method body executes.',
    stepByStepPlan: [
      'Enable @EnableMethodSecurity on SecurityConfig.',
      'Annotate service method with @PreAuthorize("hasRole(\'SUPER_ADMIN\') or #username == authentication.name").',
      'Pass target username cleanly as a named parameter.',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.stereotype.Service;

@EnableMethodSecurity
@Service
public class ProfileSecurityService {
    @PreAuthorize("hasRole('SUPER_ADMIN') or #username == authentication.name")
    public void updateBio(String username, String newBio) {
        // Safe to persist update: caller is either SUPER_ADMIN or owns the account
    }
}`,
    solutionExplanation:
      'SpEL expressions inside `@PreAuthorize` stop horizontal privilege escalation (IDOR attacks) cleanly at the service layer.',
  },
  {
    id: 'assign-adv-14',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-26', 'advanced-java-27'],
    title: 'Spring Cache Abstraction (@Cacheable & @CacheEvict)',
    difficulty: 'MEDIUM',
    estimatedMinutes: 20,
    problemStatement:
      'Cache expensive course catalog lookups with `@Cacheable("courses")` and evict stale cache entries automatically whenever an admin updates a course with `@CacheEvict`.',
    sampleInput: 'First GET hits DB; second GET serves from cache; PUT evicts key',
    expectedOutput: 'Read latency drops while stale reads after updates are prevented.',
    stepByStepPlan: [
      'Enable caching via @EnableCaching on configuration.',
      'Annotate read method with @Cacheable(value = "courses", key = "#slug").',
      'Annotate write method with @CacheEvict(value = "courses", key = "#slug").',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.stereotype.Service;

@EnableCaching
@Service
public class CachedCourseCatalogService {
    @Cacheable(value = "courses", key = "#slug")
    public CourseDto loadCourse(String slug) {
        return fetchFromDatabase(slug);
    }

    @CacheEvict(value = "courses", key = "#slug")
    public void updateCourse(String slug, CourseDto dto) {
        saveToDatabase(slug, dto);
    }

    private CourseDto fetchFromDatabase(String slug) { return null; }
    private void saveToDatabase(String slug, CourseDto dto) {}
}`,
    solutionExplanation:
      'Proxy-based caching keeps cache invalidation rules aligned next to the read and write methods that mutate underlying state.',
  },
  {
    id: 'assign-adv-15',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-28', 'advanced-java-29'],
    title: 'Entity-to-DTO Mapper Isolating Sensitive Fields',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Write a clean mapper component that converts `UserEntity` (containing `passwordHash`) into a public `UserResponse` Java record so secrets never leak over REST responses.',
    sampleInput: 'UserEntity(id=7, username="aanya", passwordHash="$2a$10...", role="STUDENT")',
    expectedOutput: 'UserResponse(id=7, username="aanya", role="STUDENT") — zero password field.',
    stepByStepPlan: [
      'Create a UserResponse record containing only safe public fields.',
      'Implement toResponse(UserEntity entity) and map lists via streams.',
      'Return UserResponse directly from REST controllers instead of JPA entities.',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.springframework.stereotype.Component;
import java.util.List;

record UserPublicDto(Long id, String username, String role, int xpPoints) {}

@Component
public class UserDtoMapper {
    public UserPublicDto toDto(UserEntity entity) {
        return new UserPublicDto(
            entity.getId(),
            entity.getUsername(),
            entity.getRoleName(),
            entity.getXpPoints()
        );
    }

    public List<UserPublicDto> toDtoList(List<UserEntity> entities) {
        return entities.stream().map(this::toDto).toList();
    }
}`,
    solutionExplanation:
      'Separating persistence entities from API contracts blocks accidental password hash exposure and avoids Jackson infinite recursion on bidirectional JPA graphs.',
  },
  {
    id: 'assign-adv-16',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-30', 'advanced-java-31'],
    title: 'Spring @Scheduled Cron Leaderboard Refresh & @Async Dispatch',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Create a background scheduler running every night at 02:00 AM via `@Scheduled(cron = "0 0 2 * * *")` and an asynchronous email sender annotated with `@Async`.',
    sampleInput: 'Cron trigger at 02:00 AM; non-blocking welcome email dispatch',
    expectedOutput: 'Scheduled job executes independently of HTTP request threads.',
    stepByStepPlan: [
      'Enable @EnableScheduling and @EnableAsync on configuration.',
      'Define @Scheduled(cron = "0 0 2 * * *") void rebuildDailySnapshots().',
      'Return CompletableFuture<Void> from @Async notification method.',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import java.util.concurrent.CompletableFuture;

@EnableScheduling
@EnableAsync
@Service
public class BackgroundJobsService {
    @Scheduled(cron = "0 0 2 * * *")
    public void rebuildDailyLeaderboard() {
        // Recompute daily XP rank snapshots off-peak
    }

    @Async
    public CompletableFuture<Void> sendCertificateEmailAsync(String email) {
        // Non-blocking SMTP call runs on task executor pool
        return CompletableFuture.completedFuture(null);
    }
}`,
    solutionExplanation:
      'Moving slow I/O jobs onto `@Async` executor threads and nightly `@Scheduled` workers keeps user-facing API latency fast.',
  },
  {
    id: 'assign-adv-17',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-32', 'advanced-java-33'],
    title: 'Spring AOP Controller Latency Logger (@Aspect & @Around)',
    difficulty: 'HARD',
    estimatedMinutes: 30,
    problemStatement:
      'Write a Spring AOP `@Aspect` with `@Around` advice targeting `@RestController` endpoints to measure execution time in milliseconds and flag slow calls exceeding 300ms.',
    sampleInput: 'Controller endpoint runs in 420ms',
    expectedOutput: 'AOP logs: "SLOW API CourseController.listAll took 420 ms".',
    stepByStepPlan: [
      'Annotate class with @Aspect and @Component.',
      'Define @Around("within(@org.springframework.web.bind.annotation.RestController *)").',
      'Record System.nanoTime() before and after pjp.proceed() inside try/finally.',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Aspect
@Component
public class ApiTimingAspect {
    private static final Logger log = LoggerFactory.getLogger(ApiTimingAspect.class);

    @Around("within(@org.springframework.web.bind.annotation.RestController *)")
    public Object measureEndpoint(ProceedingJoinPoint pjp) throws Throwable {
        long startNs = System.nanoTime();
        try {
            return pjp.proceed();
        } finally {
            long ms = (System.nanoTime() - startNs) / 1_000_000;
            if (ms > 300) {
                log.warn("SLOW API {} took {} ms", pjp.getSignature().toShortString(), ms);
            }
        }
    }
}`,
    solutionExplanation:
      'AOP cross-cutting concerns keep performance instrumentation in one reusable aspect rather than duplicating timers across dozens of controllers.',
  },
  {
    id: 'assign-adv-18',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-33', 'advanced-java-34'],
    title: 'Spring Boot 3 RestClient External Microservice Integration',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Use Spring Framework 6 / Spring Boot 3 synchronous `RestClient` with base URL, bearer auth header, and `.onStatus(...)` error mapping to fetch student certificates from an external service.',
    sampleInput: 'GET /certificates/STU-99 -> JSON CertificatePayload',
    expectedOutput: 'Cleanly deserializes response or throws domain exception on 4xx/5xx.',
    stepByStepPlan: [
      'Build RestClient via RestClient.builder().baseUrl(...).build().',
      'Call .get().uri("/certificates/{id}", id).retrieve().',
      'Attach .onStatus(HttpStatusCode::isError, ...) before .body(CertificatePayload.class).',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

record CertificatePayload(String certificateId, String studentName, String course) {}

@Service
public class CertificateClient {
    private final RestClient client;

    public CertificateClient(RestClient.Builder builder) {
        this.client = builder.baseUrl("https://verify.javamastery.local").build();
    }

    public CertificatePayload fetchCertificate(String id) {
        return client.get()
            .uri("/certificates/{id}", id)
            .retrieve()
            .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> {
                throw new IllegalArgumentException("Certificate not found: " + id);
            })
            .body(CertificatePayload.class);
    }
}`,
    solutionExplanation:
      '`RestClient` replaces legacy `RestTemplate` with a fluent, immutable API while integrating seamlessly with Spring Boot HTTP message converters.',
  },
  {
    id: 'assign-adv-19',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-35', 'advanced-java-36'],
    title: 'WebSocket STOMP Live Arena Score Broadcaster',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Use Spring `SimpMessagingTemplate` inside a `@MessageMapping` controller to validate a live coding submission and broadcast updated scoreboard state to `/topic/arena/{roomCode}`.',
    sampleInput: 'Client sends submission to /app/arena/JV99/submit',
    expectedOutput: 'All subscribed players receive ScoreEvent on /topic/arena/JV99.',
    stepByStepPlan: [
      'Inject SimpMessagingTemplate into CompetitionWsController.',
      'Annotate handler with @MessageMapping("/arena/{roomCode}/submit").',
      'Persist submission server-side and push authoritative ScoreEvent via convertAndSend.',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

record ScoreUpdateEvent(String roomCode, String username, int totalXp) {}

@Controller
public class ArenaBroadcastController {
    private final SimpMessagingTemplate messaging;

    public ArenaBroadcastController(SimpMessagingTemplate messaging) {
        this.messaging = messaging;
    }

    @MessageMapping("/arena/{roomCode}/submit")
    public void handleAnswer(@DestinationVariable String roomCode, String username) {
        ScoreUpdateEvent event = new ScoreUpdateEvent(roomCode, username, 150);
        messaging.convertAndSend("/topic/arena/" + roomCode, event);
    }
}`,
    solutionExplanation:
      'Server-authoritative broadcasts prevent clients from spoofing scores while keeping every room participant synchronized in real time.',
  },
  {
    id: 'assign-adv-20',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-36', 'advanced-java-37'],
    title: 'MockMvc Slice Test with @WebMvcTest & Mockito',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Write a fast JUnit 5 `@WebMvcTest` unit test for `CourseApiController` mocking `CourseService` with `@MockitoBean` and asserting HTTP 200 JSON payload structure via `MockMvc`.',
    sampleInput: 'GET /api/courses/1 mocked returning Core Java',
    expectedOutput: 'Test asserts status 200 OK and $.slug == "core-java" in < 200ms.',
    stepByStepPlan: [
      'Annotate test class with @WebMvcTest(CourseApiController.class).',
      'Autowire MockMvc and mock CourseService using @MockitoBean.',
      'Stub service response with when(...).thenReturn(...) and verify jsonPath assertions.',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(CourseApiController.class)
class CourseApiControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CourseService courseService;

    @Test
    void returnsCourseJsonOnValidId() throws Exception {
        when(courseService.getById(1L)).thenReturn(new CourseDto(1L, "core-java", "Core Java"));

        mockMvc.perform(get("/api/courses/1"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.slug").value("core-java"));
    }
}`,
    solutionExplanation:
      '`@WebMvcTest` boots only the web MVC slice without starting a database or full context, keeping controller validation and serialization tests lightning fast.',
  },
  {
    id: 'assign-adv-21',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-37'],
    title: 'Custom Spring Boot Actuator HealthIndicator',
    difficulty: 'EASY',
    estimatedMinutes: 15,
    problemStatement:
      'Implement a custom `HealthIndicator` for `/actuator/health` that verifies an external Judge Sandbox process status and reports `Health.up()` or `Health.down()` with diagnostic details.',
    sampleInput: 'GET /actuator/health -> sandbox status UP + queueDepth',
    expectedOutput: '{"status":"UP","components":{"codeSandbox":{"status":"UP","details":{"workers":4}}}}',
    stepByStepPlan: [
      'Create a @Component implementing HealthIndicator.',
      'Override health() to inspect sandbox reachability and queue depth.',
      'Return Health.up().withDetail("workers", 4).build() or Health.down().withException(ex).build().',
    ],
    codeLanguage: 'java',
    solutionCode: `import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

@Component("codeSandbox")
public class SandboxHealthIndicator implements HealthIndicator {
    @Override
    public Health health() {
        boolean workersReady = checkWorkerPool();
        if (workersReady) {
            return Health.up().withDetail("workers", 4).withDetail("mode", "isolated").build();
        }
        return Health.down().withDetail("reason", "Worker pool exhausted").build();
    }

    private boolean checkWorkerPool() {
        return true;
    }
}`,
    solutionExplanation:
      'Custom `HealthIndicator` beans expose downstream dependency status to Kubernetes readiness probes and uptime monitors.',
  },

  // =========================================================================
  // SQL & MYSQL (14 assignments: assign-sql-4 .. assign-sql-17)
  // =========================================================================
  {
    id: 'assign-sql-4',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-3', 'sql-4'],
    title: 'Pattern Matching Filtering (LIKE, IN, BETWEEN & NULL Check)',
    difficulty: 'EASY',
    estimatedMinutes: 15,
    problemStatement:
      'Query active students in the `core-java` or `sql` tracks whose `xp_points` sit between 250 and 600, whose username starts with `a` or `r`, and whose bio is not NULL.',
    sampleInput: 'students(id, username, track, xp_points, is_active, bio)',
    expectedOutput: 'Filtered student rows ordered alphabetically by username.',
    stepByStepPlan: [
      'Filter is_active = TRUE and bio IS NOT NULL.',
      'Restrict track with IN (\'Core Java\', \'SQL\') and xp_points BETWEEN 250 AND 600.',
      'Match prefix patterns with (username LIKE \'a%\' OR username LIKE \'r%\').',
    ],
    codeLanguage: 'sql',
    solutionCode: `SELECT id, username, track, xp_points
FROM students
WHERE is_active = TRUE
  AND bio IS NOT NULL
  AND track IN ('Core Java', 'SQL')
  AND xp_points BETWEEN 250 AND 600
  AND (username LIKE 'a%' OR username LIKE 'r%')
ORDER BY username ASC;`,
    solutionExplanation:
      'Parentheses around `OR` conditions ensure operator precedence does not accidentally bypass the `is_active` and `BETWEEN` filters.',
  },
  {
    id: 'assign-sql-5',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-7', 'sql-8'],
    title: 'Track Revenue & Enrollment Summary (GROUP BY + HAVING)',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Aggregate total enrollments, average score, and max score per `course_slug`, returning only tracks that have at least 5 completed attempts and an average score >= 75.',
    sampleInput: 'quiz_attempts(id, course_slug, student_id, score_pct, status)',
    expectedOutput: 'Per-course aggregates filtered post-grouping by HAVING.',
    stepByStepPlan: [
      'Filter raw COMPLETED rows first with WHERE status = \'COMPLETED\'.',
      'Group by course_slug and compute COUNT(*), ROUND(AVG(score_pct), 1), MAX(score_pct).',
      'Apply HAVING COUNT(*) >= 5 AND AVG(score_pct) >= 75.',
    ],
    codeLanguage: 'sql',
    solutionCode: `SELECT
    course_slug,
    COUNT(*) AS total_attempts,
    ROUND(AVG(score_pct), 1) AS avg_score,
    MAX(score_pct) AS top_score
FROM quiz_attempts
WHERE status = 'COMPLETED'
GROUP BY course_slug
HAVING COUNT(*) >= 5
   AND AVG(score_pct) >= 75
ORDER BY avg_score DESC;`,
    solutionExplanation:
      '`WHERE` prunes individual rows before aggregation, whereas `HAVING` filters the grouped summary buckets afterward.',
  },
  {
    id: 'assign-sql-6',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-9', 'sql-10'],
    title: 'LEFT JOIN Anti-Join: Find Zero-Submission Students',
    difficulty: 'MEDIUM',
    estimatedMinutes: 20,
    problemStatement:
      'Identify all registered students who have never submitted a single quiz attempt using a `LEFT JOIN ... WHERE child.id IS NULL` anti-join.',
    sampleInput: 'students + quiz_attempts',
    expectedOutput: 'List of inactive registered learners needing onboarding reminders.',
    stepByStepPlan: [
      'Start FROM students s and LEFT JOIN quiz_attempts qa ON qa.student_id = s.id.',
      'Keep rows where qa.id IS NULL (meaning zero matching child rows).',
      'Sort by s.created_at ASC to highlight oldest dormant signups first.',
    ],
    codeLanguage: 'sql',
    solutionCode: `SELECT s.id, s.username, s.email, s.created_at
FROM students s
LEFT JOIN quiz_attempts qa
       ON qa.student_id = s.id
WHERE qa.id IS NULL
ORDER BY s.created_at ASC;`,
    solutionExplanation:
      'A `LEFT JOIN` retains every student row even when no attempt exists; filtering `qa.id IS NULL` isolates students with zero attempts cleanly.',
  },
  {
    id: 'assign-sql-7',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-10', 'sql-11'],
    title: 'Self-Join Organizational Manager Hierarchy Query',
    difficulty: 'MEDIUM',
    estimatedMinutes: 20,
    problemStatement:
      'Display every employee together with their direct manager’s full name (including top-level executives whose `manager_id` is NULL) using a table self-join.',
    sampleInput: 'employees(id, full_name, role_title, manager_id)',
    expectedOutput: 'Employee name, title, and resolved manager name ("Top Executive" if NULL).',
    stepByStepPlan: [
      'Alias employees twice: e for employee and m for manager.',
      'LEFT JOIN employees m ON e.manager_id = m.id so root nodes remain visible.',
      'Use COALESCE(m.full_name, \'Top Executive\') for clean output.',
    ],
    codeLanguage: 'sql',
    solutionCode: `SELECT
    e.id,
    e.full_name AS employee_name,
    e.role_title,
    COALESCE(m.full_name, 'Top Executive') AS manager_name
FROM employees e
LEFT JOIN employees m
       ON e.manager_id = m.id
ORDER BY e.id;`,
    solutionExplanation:
      'Self-joins treat a single hierarchical table as two logical roles, letting parent-child relationships resolve in one query.',
  },
  {
    id: 'assign-sql-8',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-12', 'sql-13'],
    title: 'Correlated EXISTS Subquery: High-Performing Cohort',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Find all students who passed at least one `HARD` Arena round with score >= 90 using an `EXISTS` subquery (avoiding duplicate student rows from raw joins).',
    sampleInput: 'students + competition_results',
    expectedOutput: 'Distinct high-scoring students with zero duplicate rows.',
    stepByStepPlan: [
      'Query FROM students s.',
      'Filter WHERE EXISTS (SELECT 1 FROM competition_results cr WHERE cr.user_id = s.id AND cr.difficulty = \'HARD\' AND cr.score >= 90).',
      'Order by s.xp_points DESC.',
    ],
    codeLanguage: 'sql',
    solutionCode: `SELECT s.id, s.username, s.xp_points
FROM students s
WHERE EXISTS (
    SELECT 1
    FROM competition_results cr
    WHERE cr.user_id = s.id
      AND cr.difficulty = 'HARD'
      AND cr.score >= 90
)
ORDER BY s.xp_points DESC;`,
    solutionExplanation:
      '`EXISTS` short-circuits as soon as the first matching row is found and never multiplies parent rows, eliminating the need for `SELECT DISTINCT`.',
  },
  {
    id: 'assign-sql-9',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-14', 'sql-15'],
    title: 'Conditional CASE Pivot Report by Track & Difficulty',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Pivot quiz attempts into columns showing `easy_count`, `medium_count`, and `hard_count` side by side per `course_slug` using `SUM(CASE WHEN ...)`.',
    sampleInput: 'quiz_attempts(course_slug, difficulty)',
    expectedOutput: 'Single-row summary matrix per course with difficulty breakdown columns.',
    stepByStepPlan: [
      'Group rows by course_slug.',
      'For each difficulty column, evaluate SUM(CASE WHEN difficulty = \'...\' THEN 1 ELSE 0 END).',
      'Include COUNT(*) as total_attempts.',
    ],
    codeLanguage: 'sql',
    solutionCode: `SELECT
    course_slug,
    SUM(CASE WHEN difficulty = 'EASY' THEN 1 ELSE 0 END) AS easy_count,
    SUM(CASE WHEN difficulty = 'MEDIUM' THEN 1 ELSE 0 END) AS medium_count,
    SUM(CASE WHEN difficulty = 'HARD' THEN 1 ELSE 0 END) AS hard_count,
    COUNT(*) AS total_attempts
FROM quiz_attempts
GROUP BY course_slug
ORDER BY total_attempts DESC;`,
    solutionExplanation:
      'Conditional aggregation turns row-based category values into wide dashboard columns in standard ANSI SQL without vendor-specific PIVOT syntax.',
  },
  {
    id: 'assign-sql-10',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-15', 'sql-16'],
    title: 'Daily Cumulative XP Running Total (Window SUM OVER)',
    difficulty: 'HARD',
    estimatedMinutes: 25,
    problemStatement:
      'Calculate each student’s daily XP earned alongside their cumulative lifetime XP progression across dates using `SUM(...) OVER (PARTITION BY ... ORDER BY ...)`.',
    sampleInput: 'xp_transactions(student_id, earned_date, xp_amount)',
    expectedOutput: 'Ordered timeline showing both daily delta and running balance per student.',
    stepByStepPlan: [
      'Group first or sum daily transactions inside a CTE.',
      'Compute SUM(daily_xp) OVER (PARTITION BY student_id ORDER BY earned_date ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW).',
    ],
    codeLanguage: 'sql',
    solutionCode: `WITH daily_xp AS (
    SELECT
        student_id,
        DATE(created_at) AS earned_date,
        SUM(xp_amount) AS xp_today
    FROM xp_transactions
    GROUP BY student_id, DATE(created_at)
)
SELECT
    student_id,
    earned_date,
    xp_today,
    SUM(xp_today) OVER (
        PARTITION BY student_id
        ORDER BY earned_date
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS cumulative_xp
FROM daily_xp
ORDER BY student_id, earned_date;`,
    solutionExplanation:
      'Explicit frame specification `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` prevents tie-date summing surprises and computes running totals cleanly.',
  },
  {
    id: 'assign-sql-11',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-16', 'sql-17'],
    title: 'Month-over-Month Growth Delta with LAG() Window Function',
    difficulty: 'HARD',
    estimatedMinutes: 30,
    problemStatement:
      'Compute monthly platform signups and compare each month against the immediately preceding month using `LAG()` to report absolute signup change.',
    sampleInput: 'students(id, created_at)',
    expectedOutput: 'Month bucket, signups, previous_month, and mom_delta.',
    stepByStepPlan: [
      'Aggregate signups per month using DATE_FORMAT(created_at, \'%Y-%m\') inside a CTE.',
      'Apply LAG(signups) OVER (ORDER BY signup_month) for prior month value.',
      'Subtract prev_month from current signups for mom_delta.',
    ],
    codeLanguage: 'sql',
    solutionCode: `WITH monthly_signups AS (
    SELECT
        DATE_FORMAT(created_at, '%Y-%m') AS signup_month,
        COUNT(*) AS signups
    FROM students
    GROUP BY DATE_FORMAT(created_at, '%Y-%m')
)
SELECT
    signup_month,
    signups,
    LAG(signups, 1, 0) OVER (ORDER BY signup_month) AS prev_month,
    signups - LAG(signups, 1, 0) OVER (ORDER BY signup_month) AS mom_delta
FROM monthly_signups
ORDER BY signup_month;`,
    solutionExplanation:
      '`LAG(col, 1, 0)` looks back 1 ordered row (defaulting the very first month to 0 instead of NULL) without requiring an expensive self-join.',
  },
  {
    id: 'assign-sql-12',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-17', 'sql-18'],
    title: 'ROW_NUMBER() Deduplication of Latest Student Profiles',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Given an audit table containing multiple profile updates per `email`, select only the single most recent record per email using `ROW_NUMBER()`.',
    sampleInput: 'profile_audit(audit_id, email, display_name, updated_at)',
    expectedOutput: 'Exactly 1 row per unique email reflecting latest display_name.',
    stepByStepPlan: [
      'Assign ROW_NUMBER() OVER (PARTITION BY email ORDER BY updated_at DESC, audit_id DESC) AS rn.',
      'Wrap inside a CTE and filter WHERE rn = 1.',
    ],
    codeLanguage: 'sql',
    solutionCode: `WITH ranked_profiles AS (
    SELECT
        audit_id,
        email,
        display_name,
        updated_at,
        ROW_NUMBER() OVER (
            PARTITION BY email
            ORDER BY updated_at DESC, audit_id DESC
        ) AS rn
    FROM profile_audit
)
SELECT audit_id, email, display_name, updated_at
FROM ranked_profiles
WHERE rn = 1;`,
    solutionExplanation:
      'Including `audit_id DESC` as a deterministic tie-breaker guarantees reproducible deduplication even if two updates share an identical timestamp.',
  },
  {
    id: 'assign-sql-13',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-18', 'sql-19'],
    title: 'Multi-CTE Cohort Completion Funnel Report',
    difficulty: 'HARD',
    estimatedMinutes: 30,
    problemStatement:
      'Chain two CTEs (`enrolled` and `certified`) to calculate conversion percentage from signup to course completion per track.',
    sampleInput: 'enrollments + certificates',
    expectedOutput: 'Track, enrolled_users, certified_users, and completion_rate_pct.',
    stepByStepPlan: [
      'CTE 1 counts distinct enrolled students per track.',
      'CTE 2 counts distinct certified students per track.',
      'Join CTEs and compute ROUND(100.0 * cert / NULLIF(enrolled, 0), 2).',
    ],
    codeLanguage: 'sql',
    solutionCode: `WITH enrolled AS (
    SELECT course_slug, COUNT(DISTINCT student_id) AS total_enrolled
    FROM enrollments
    GROUP BY course_slug
),
certified AS (
    SELECT course_slug, COUNT(DISTINCT student_id) AS total_certified
    FROM certificates
    GROUP BY course_slug
)
SELECT
    e.course_slug,
    e.total_enrolled,
    COALESCE(c.total_certified, 0) AS total_certified,
    ROUND(100.0 * COALESCE(c.total_certified, 0) / NULLIF(e.total_enrolled, 0), 2) AS completion_rate_pct
FROM enrolled e
LEFT JOIN certified c ON c.course_slug = e.course_slug
ORDER BY completion_rate_pct DESC;`,
    solutionExplanation:
      '`NULLIF(denominator, 0)` prevents division-by-zero SQL errors if any empty bucket ever enters the calculation.',
  },
  {
    id: 'assign-sql-14',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-19', 'sql-20'],
    title: 'UNION vs UNION ALL: Combined Activity Feed Stream',
    difficulty: 'EASY',
    estimatedMinutes: 15,
    problemStatement:
      'Merge quiz completions and arena participations into a single chronological student activity timeline sorted by timestamp.',
    sampleInput: 'quiz_attempts + competition_participants',
    expectedOutput: 'Unified feed with event_type, student_id, title, and occurred_at.',
    stepByStepPlan: [
      'Align column count and types in both SELECT queries (\'QUIZ\' vs \'ARENA\').',
      'Use UNION ALL because rows represent distinct events and need no expensive deduplication sort.',
      'Apply ORDER BY occurred_at DESC LIMIT 20 at the outer query level.',
    ],
    codeLanguage: 'sql',
    solutionCode: `SELECT 'QUIZ' AS event_type, student_id, course_slug AS detail, submitted_at AS occurred_at
FROM quiz_attempts
UNION ALL
SELECT 'ARENA' AS event_type, user_id AS student_id, room_code AS detail, joined_at AS occurred_at
FROM competition_participants
ORDER BY occurred_at DESC
LIMIT 20;`,
    solutionExplanation:
      '`UNION ALL` avoids unnecessary duplicate-removal sorting overhead when combining disjoint event streams.',
  },
  {
    id: 'assign-sql-15',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-21', 'sql-22'],
    title: 'Composite B-Tree Index Design & Covering Lookup',
    difficulty: 'MEDIUM',
    estimatedMinutes: 20,
    problemStatement:
      'Design an optimal composite B-Tree index for queries filtering on `(course_slug, status)` and sorting by `submitted_at DESC`, plus verify query plan selectivity.',
    sampleInput: 'High-traffic leaderboard query filtering course_slug + status + ORDER BY submitted_at DESC',
    expectedOutput: 'Index eliminates full table scan and avoids external filesort.',
    stepByStepPlan: [
      'Put equality predicates (course_slug, status) leftmost in the composite index.',
      'Append the range/sort column (submitted_at DESC) last.',
      'Inspect index usage via EXPLAIN before deploying.',
    ],
    codeLanguage: 'sql',
    solutionCode: `CREATE INDEX idx_attempts_course_status_date
ON quiz_attempts (course_slug, status, submitted_at DESC);

EXPLAIN
SELECT student_id, score_pct, submitted_at
FROM quiz_attempts
WHERE course_slug = 'core-java'
  AND status = 'COMPLETED'
ORDER BY submitted_at DESC
LIMIT 25;`,
    solutionExplanation:
      'Following the Equality -> Sort -> Range index column ordering rule allows MySQL to filter and return sorted rows directly in a single index range scan.',
  },
  {
    id: 'assign-sql-16',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-22', 'sql-23'],
    title: 'ACID Transaction with SAVEPOINT & Partial Rollback',
    difficulty: 'MEDIUM',
    estimatedMinutes: 20,
    problemStatement:
      'Write a SQL transaction script that creates an invoice header, sets a `SAVEPOINT` before inserting an optional coupon line, rolls back only the coupon on validation failure, and commits the invoice.',
    sampleInput: 'Invoice #901 valid; coupon "EXPIRED50" rejected mid-transaction',
    expectedOutput: 'Invoice row persists while rejected coupon change is rolled back cleanly.',
    stepByStepPlan: [
      'Start START TRANSACTION; insert invoice row.',
      'Create SAVEPOINT before_coupon; attempt coupon deduction.',
      'Execute ROLLBACK TO SAVEPOINT before_coupon then COMMIT.',
    ],
    codeLanguage: 'sql',
    solutionCode: `START TRANSACTION;

INSERT INTO invoices (id, student_id, amount_inr, status)
VALUES (901, 42, 999.00, 'PENDING');

SAVEPOINT before_coupon;

UPDATE coupons SET uses_remaining = uses_remaining - 1 WHERE code = 'WELCOME50';
-- Suppose validation detects expired coupon -> undo only post-savepoint change:
ROLLBACK TO SAVEPOINT before_coupon;

COMMIT;`,
    solutionExplanation:
      '`SAVEPOINT` lets complex transactions recover partially from non-fatal sub-steps without discarding earlier valid work.',
  },
  {
    id: 'assign-sql-17',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-23', 'sql-24'],
    title: 'Relational Schema Normalization (3NF) with Foreign Keys',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Design normalized `orders` and `order_items` tables enforcing `NOT NULL`, `CHECK (quantity > 0)`, `UNIQUE` order code, and cascading foreign key integrity.',
    sampleInput: 'Orders -> 1:N OrderItems referencing Products',
    expectedOutput: 'Referential integrity rejects orphan items and negative quantities at the DB layer.',
    stepByStepPlan: [
      'Create parent orders table with primary key and unique order_code.',
      'Create child order_items with FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE.',
      'Add CHECK (quantity > 0 AND unit_price >= 0) constraints.',
    ],
    codeLanguage: 'sql',
    solutionCode: `CREATE TABLE orders (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    order_code VARCHAR(32) NOT NULL UNIQUE,
    student_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    order_id BIGINT NOT NULL,
    product_sku VARCHAR(40) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10, 2) NOT NULL CHECK (unit_price >= 0),
    CONSTRAINT fk_order_items_order
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);`,
    solutionExplanation:
      'Database-level `CHECK` and `FOREIGN KEY` constraints guarantee data validity even when accessed from scripts, migrations, or multiple microservices.',
  },

  // =========================================================================
  // REACT JS (12 assignments: assign-react-4 .. assign-react-15)
  // =========================================================================
  {
    id: 'assign-react-4',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-5', 'react-js-6'],
    title: 'Step Counter with Bounds Guard & Undo History',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Build a React counter component clamped between 0 and 20 that tracks previous values in state so clicking "Undo" steps backward reliably.',
    sampleInput: 'Click +5, +5, Undo -> returns cleanly to 5',
    expectedOutput: 'Interactive counter enforcing [0..20] bounds with single-click undo.',
    stepByStepPlan: [
      'Store value and history array in React state.',
      'Clamp next value using Math.max(0, Math.min(20, next)).',
      'On Undo, pop previous value from history and disable Undo when empty.',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useState } from 'react';

export function BoundedUndoCounter() {
  const [count, setCount] = useState(0);
  const [history, setHistory] = useState<number[]>([]);

  const applyDelta = (delta: number) => {
    const next = Math.max(0, Math.min(20, count + delta));
    if (next === count) return;
    setHistory((prev) => [...prev, count]);
    setCount(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prevValue = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setCount(prevValue);
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-5">
      <p className="font-mono text-2xl font-bold text-white tabular-nums">Value: {count} / 20</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => applyDelta(-1)} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-white">-1</button>
        <button type="button" onClick={() => applyDelta(1)} className="rounded-lg bg-lime-400 px-3 py-1.5 text-xs font-bold text-slate-950">+1</button>
        <button type="button" onClick={() => applyDelta(5)} className="rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-bold text-slate-950">+5</button>
        <button type="button" disabled={history.length === 0} onClick={handleUndo} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 disabled:opacity-40">
          Undo ({history.length})
        </button>
      </div>
    </div>
  );
}`,
    solutionExplanation:
      'Functional state updates (`prev => ...`) avoid stale closures, and storing snapshots immutably powers instant undo.',
  },
  {
    id: 'assign-react-5',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-7', 'react-js-8'],
    title: 'Accessible Tab Panel Switcher with Keyboard Support',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Implement a reusable multi-tab UI panel with `role="tablist"`, `aria-selected`, and clean active underline/surface contrast without page reload.',
    sampleInput: 'Tabs: Overview | Curriculum | FAQ',
    expectedOutput: 'Clicking or keyboard-activating any tab swaps panel content cleanly.',
    stepByStepPlan: [
      'Define typed TAB_ITEMS config array outside the component.',
      'Hold activeTabId in useState.',
      'Render accessible <button role="tab" aria-selected={...}> buttons and matching panel body.',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useState } from 'react';

const TABS = [
  { id: 'overview', label: 'Overview', body: 'Learn Core Java, Spring Boot, SQL, and React in one track.' },
  { id: 'syllabus', label: 'Syllabus', body: '126 chapters with live code runner and IntelliJ IDEA export.' },
  { id: 'faq', label: 'FAQ', body: 'Includes placement interview Q&As and downloadable PDF study sheets.' },
] as const;

export function AccessibleTabs() {
  const [activeId, setActiveId] = useState<(typeof TABS)[number]['id']>('overview');
  const activeTab = TABS.find((t) => t.id === activeId) ?? TABS[0];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-5 space-y-4">
      <div role="tablist" className="flex gap-2 border-b border-slate-800 pb-2">
        {TABS.map((tab) => {
          const selected = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveId(tab.id)}
              className={\`rounded-md px-3 py-1.5 text-xs font-semibold \${selected ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'}\`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <p role="tabpanel" className="text-sm text-slate-200">{activeTab.body}</p>
    </div>
  );
}`,
    solutionExplanation:
      'Using `role="tablist"`, `role="tab"`, and `aria-selected` communicates active tab state cleanly to screen readers and automated accessibility checks.',
  },
  {
    id: 'assign-react-6',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-9', 'react-js-10'],
    title: 'Debounced Search Input with useEffect Cleanup',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Prevent excessive API calls on every keystroke by debouncing a search input by 350ms using `useEffect` and returning `clearTimeout` in the cleanup function.',
    sampleInput: 'User types "spring" rapidly -> triggers 1 lookup after 350ms idle',
    expectedOutput: 'debouncedQuery updates only after typing pauses for 350ms.',
    stepByStepPlan: [
      'Track raw query in input state and debouncedQuery in synced state.',
      'Start a 350ms setTimeout inside useEffect([query]).',
      'Return () => clearTimeout(timerId) so every keystroke cancels pending timers.',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useEffect, useState } from 'react';

export function DebouncedTopicSearch() {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(query.trim());
    }, 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-5">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Type quickly to test 350ms debounce..."
        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
      />
      <p className="text-xs text-slate-300">
        Live input: <span className="text-white">{query || '(empty)'}</span> · Debounced query:{' '}
        <span className="font-mono text-lime-300">{debounced || '(empty)'}</span>
      </p>
    </div>
  );
}`,
    solutionExplanation:
      'Returning `clearTimeout` cancels earlier timers whenever `query` changes before 350ms elapses, preventing race conditions and redundant network traffic.',
  },
  {
    id: 'assign-react-7',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-11', 'react-js-12'],
    title: 'Memoized Multi-Filter Catalog with useMemo',
    difficulty: 'MEDIUM',
    estimatedMinutes: 20,
    problemStatement:
      'Combine search text, difficulty filter, and sort order on a course dataset using `useMemo` so unrelated parent re-renders never recompute filtering unnecessarily.',
    sampleInput: 'Filter "java" + Sort by XP descending',
    expectedOutput: 'Instant derived list recomputing only when dependencies change.',
    stepByStepPlan: [
      'Keep raw catalog immutable outside component.',
      'Compute visibleItems inside useMemo(..., [search, level, sortDesc]).',
      'Clone array before .sort() to avoid mutating source data.',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useMemo, useState } from 'react';

const ITEMS = [
  { id: 1, title: 'Java Collections', level: 'MEDIUM', xp: 120 },
  { id: 2, title: 'SQL Window Functions', level: 'HARD', xp: 180 },
  { id: 3, title: 'React Hooks Basics', level: 'EASY', xp: 80 },
];

export function MemoizedCatalogFilter() {
  const [level, setLevel] = useState<'ALL' | 'EASY' | 'MEDIUM' | 'HARD'>('ALL');
  const [sortDesc, setSortDesc] = useState(true);

  const visible = useMemo(() => {
    const filtered = level === 'ALL' ? ITEMS : ITEMS.filter((i) => i.level === level);
    return [...filtered].sort((a, b) => (sortDesc ? b.xp - a.xp : a.xp - b.xp));
  }, [level, sortDesc]);

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-5">
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'EASY', 'MEDIUM', 'HARD'] as const).map((lvl) => (
          <button key={lvl} type="button" onClick={() => setLevel(lvl)} className="rounded border border-slate-700 px-3 py-1 text-xs text-white">
            {lvl}
          </button>
        ))}
        <button type="button" onClick={() => setSortDesc((s) => !s)} className="rounded bg-sky-500 px-3 py-1 text-xs font-bold text-slate-950">
          Sort XP: {sortDesc ? 'High -> Low' : 'Low -> High'}
        </button>
      </div>
      <ul className="space-y-1 text-sm text-slate-200">
        {visible.map((item) => (
          <li key={item.id}>{item.title} — {item.xp} XP</li>
        ))}
      </ul>
    </div>
  );
}`,
    solutionExplanation:
      'Copying `[...filtered]` before calling `.sort()` keeps React pure, while `useMemo` caches the derived array across unrelated renders.',
  },
  {
    id: 'assign-react-8',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-13', 'react-js-14'],
    title: 'OTP Input Focus Auto-Advance with useRef Array',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Build a 4-digit OTP verification input that automatically advances DOM focus to the next box upon typing a digit and steps backward on Backspace.',
    sampleInput: 'Type "4", "8", "2", "9" -> auto-focuses box 1 -> 2 -> 3 -> 4',
    expectedOutput: 'Smooth 4-digit OTP entry without clicking between boxes.',
    stepByStepPlan: [
      'Hold refs to all 4 input elements in useRef<(HTMLInputElement | null)[]>([]).',
      'Accept single numeric characters with regex /^\\d?$/.',
      'Focus refs.current[idx + 1] on digit entry and refs.current[idx - 1] on empty Backspace.',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useRef, useState } from 'react';

export function OtpFocusInput() {
  const [digits, setDigits] = useState(['', '', '', '']);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (idx: number, raw: string) => {
    const val = raw.slice(-1);
    if (val && !/\\d/.test(val)) return;
    const next = [...digits];
    next[idx] = val;
    setDigits(next);
    if (val && idx < 3) refs.current[idx + 1]?.focus();
  };

  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 p-5">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          value={d}
          maxLength={1}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !digits[i] && i > 0) {
              refs.current[i - 1]?.focus();
            }
          }}
          className="h-11 w-11 rounded-lg border border-slate-700 bg-slate-900 text-center font-mono text-lg text-white"
        />
      ))}
    </div>
  );
}`,
    solutionExplanation:
      'Callback refs populate a stable array of DOM handles without forcing extra re-renders when focus shifts between inputs.',
  },
  {
    id: 'assign-react-9',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-15', 'react-js-16'],
    title: 'Reusable useLocalStorage Custom Hook with Type Safety',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Create a generic `useLocalStorage<T>(key, initialValue)` custom hook that lazily parses persisted JSON on mount, catches corrupted storage safely, and syncs updates.',
    sampleInput: 'useLocalStorage("preferred-track", "core-java")',
    expectedOutput: 'User preference survives browser reloads without crashing on bad JSON.',
    stepByStepPlan: [
      'Use lazy useState(() => ...) initializer so localStorage is read only once.',
      'Wrap JSON.parse and localStorage.setItem inside try/catch blocks.',
      'Return [value, setValue] as const so TypeScript preserves tuple types.',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useState } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [stored, setStored] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = (next: T | ((prev: T) => T)) => {
    setStored((prev) => {
      const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
      try {
        window.localStorage.setItem(key, JSON.stringify(resolved));
      } catch {
        // Ignore private browsing quota errors
      }
      return resolved;
    });
  };

  return [stored, setValue] as const;
}`,
    solutionExplanation:
      'Lazy initialization avoids reading `localStorage` on every render, and defensive `try/catch` guards against strict privacy modes.',
  },
  {
    id: 'assign-react-10',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-17', 'react-js-18'],
    title: 'Shopping Cart State Machine with useReducer',
    difficulty: 'MEDIUM',
    estimatedMinutes: 30,
    problemStatement:
      'Manage a course bundle shopping cart using `useReducer` supporting `ADD_ITEM`, `DECREMENT_ITEM`, `REMOVE_ITEM`, and `CLEAR_CART` actions with derived subtotal calculation.',
    sampleInput: 'Add 2x Pro Pass ($49) + 1x Mock Interview ($19) -> Subtotal $117',
    expectedOutput: 'Predictable reducer transitions with zero direct state mutation.',
    stepByStepPlan: [
      'Define discriminated union CartAction type.',
      'Handle ADD_ITEM (increment qty if present, else push) and DECREMENT_ITEM (remove at qty 0).',
      'Compute totalPrice directly from cart items during render.',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useReducer } from 'react';

interface CartItem { id: string; title: string; price: number; qty: number; }
type Action =
  | { type: 'ADD'; item: Omit<CartItem, 'qty'> }
  | { type: 'DEC'; id: string }
  | { type: 'CLEAR' };

function cartReducer(state: CartItem[], action: Action): CartItem[] {
  if (action.type === 'CLEAR') return [];
  if (action.type === 'DEC') {
    return state
      .map((i) => (i.id === action.id ? { ...i, qty: i.qty - 1 } : i))
      .filter((i) => i.qty > 0);
  }
  const exists = state.some((i) => i.id === action.item.id);
  if (exists) {
    return state.map((i) => (i.id === action.item.id ? { ...i, qty: i.qty + 1 } : i));
  }
  return [...state, { ...action.item, qty: 1 }];
}

export function CourseCartWidget() {
  const [items, dispatch] = useReducer(cartReducer, []);
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-5">
      <div className="flex gap-2">
        <button type="button" onClick={() => dispatch({ type: 'ADD', item: { id: 'pro', title: 'Pro Pass', price: 49 } })} className="rounded bg-lime-400 px-3 py-1.5 text-xs font-bold text-slate-950">
          Add Pro Pass ($49)
        </button>
        <button type="button" onClick={() => dispatch({ type: 'CLEAR' })} className="rounded border border-slate-700 px-3 py-1.5 text-xs text-slate-300">
          Clear
        </button>
      </div>
      <p className="font-mono text-sm text-white tabular-nums">Items: {items.length} · Subtotal: \${total}</p>
    </div>
  );
}`,
    solutionExplanation:
      'Pure reducer functions isolate complex multi-field cart logic so transitions can be unit-tested independently from UI components.',
  },
  {
    id: 'assign-react-11',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-19', 'react-js-20'],
    title: 'Typed Context Provider with Consumer Guard Hook',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Create a typed `StudyModeContext` (`"dark" | "high-contrast"`) paired with a custom `useStudyMode()` hook that throws a clear developer error if called outside its Provider.',
    sampleInput: 'Component toggles study mode via useStudyMode()',
    expectedOutput: 'TypeScript narrows context value cleanly without null checks everywhere.',
    stepByStepPlan: [
      'Create context initialized to undefined.',
      'Wrap children in StudyModeProvider memoizing value.',
      'Guard useStudyMode() by throwing Error when context is undefined.',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { createContext, useContext, useState, type ReactNode } from 'react';

type Mode = 'dark' | 'high-contrast';
interface StudyCtx { mode: Mode; toggleMode: () => void; }

const StudyModeContext = createContext<StudyCtx | undefined>(undefined);

export function StudyModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>('dark');
  const toggleMode = () => setMode((m) => (m === 'dark' ? 'high-contrast' : 'dark'));

  return (
    <StudyModeContext.Provider value={{ mode, toggleMode }}>
      {children}
    </StudyModeContext.Provider>
  );
}

export function useStudyMode() {
  const ctx = useContext(StudyModeContext);
  if (!ctx) throw new Error('useStudyMode must be used inside StudyModeProvider');
  return ctx;
}`,
    solutionExplanation:
      'Throwing inside `useStudyMode()` catches missing Providers immediately in development and eliminates `?.` optional chaining across consumer components.',
  },
  {
    id: 'assign-react-12',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-21', 'react-js-22'],
    title: 'AbortController Fetch Hook Preventing Stale Race Conditions',
    difficulty: 'HARD',
    estimatedMinutes: 30,
    problemStatement:
      'Fetch user profile data when `userId` changes while attaching an `AbortController` signal inside `useEffect` cleanup so slower older responses never overwrite newer selections.',
    sampleInput: 'Switch userId 1 -> 2 rapidly while request 1 is still pending',
    expectedOutput: 'Request 1 aborts immediately; UI strictly renders User 2.',
    stepByStepPlan: [
      'Instantiate new AbortController() inside useEffect.',
      'Pass { signal: controller.signal } to fetch() and ignore AbortError.',
      'Call controller.abort() in useEffect cleanup.',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useEffect, useState } from 'react';

export function SafeUserLoader({ userId }: { userId: number }) {
  const [name, setName] = useState<string>('Loading...');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    setName('Loading...');

    fetch(\`/api/users/\${userId}\`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
        return res.json();
      })
      .then((data: { username: string }) => setName(data.username))
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setError(err.message);
      });

    return () => controller.abort();
  }, [userId]);

  return <p className="text-sm text-white">{error ? \`Error: \${error}\` : name}</p>;
}`,
    solutionExplanation:
      'Aborting in-flight network calls on dependency change prevents memory leaks on unmounted components and stops out-of-order response bugs.',
  },
  {
    id: 'assign-react-13',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-23', 'react-js-24'],
    title: 'Optimistic Bookmark Toggle with Automatic Error Rollback',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Update a chapter bookmark button instantaneously on click (optimistic UI) while calling an async API, rolling back automatically and alerting if the server rejects the request.',
    sampleInput: 'Click Bookmark -> toggles immediately; if API throws -> reverts state',
    expectedOutput: 'Snappy 0ms visual feedback paired with safe server consistency.',
    stepByStepPlan: [
      'Save previous saved state before flipping optimistic state.',
      'Await async saveBookmark(next) inside try/catch.',
      'In catch block, restore previous state and show inline error feedback.',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useState } from 'react';

export function OptimisticBookmarkButton({ onPersist }: { onPersist: (saved: boolean) => Promise<void> }) {
  const [bookmarked, setBookmarked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = async () => {
    const prev = bookmarked;
    const next = !prev;
    setError(null);
    setBookmarked(next);
    try {
      await onPersist(next);
    } catch {
      setBookmarked(prev);
      setError('Could not save bookmark. Reverted.');
    }
  };

  return (
    <div className="space-y-1.5">
      <button type="button" onClick={toggle} className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white">
        {bookmarked ? 'Bookmarked' : 'Save Bookmark'}
      </button>
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}`,
    solutionExplanation:
      'Optimistic updates deliver instant responsiveness while preserving correctness via deterministic catch-block rollback.',
  },
  {
    id: 'assign-react-14',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-25', 'react-js-26'],
    title: 'Accessible Modal Dialog with Escape Key & Backdrop Close',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Build a reusable accessible confirmation modal (`role="dialog"`, `aria-modal="true"`) that closes on Escape keypress or clicking outside the dialog card.',
    sampleInput: 'Open Modal -> Press Escape or click backdrop -> closes cleanly',
    expectedOutput: 'Keyboard-friendly dialog with clean event listener cleanup.',
    stepByStepPlan: [
      'Register window keydown listener for Escape only when isOpen is true.',
      'Stop click propagation inside dialog body so backdrop click triggers close.',
      'Include aria-modal="true" and role="dialog".',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function ConfirmDialog({ open, title, onClose, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950 p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">{title}</h2>
          <button type="button" onClick={onClose} className="text-xs text-slate-400 hover:text-white">Close</button>
        </div>
        {children}
      </div>
    </div>
  );
}`,
    solutionExplanation:
      'Listening to `Escape` only while `open` is true keeps idle listeners off the window object, and `e.stopPropagation()` isolates interior clicks from backdrop close.',
  },
  {
    id: 'assign-react-15',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-27', 'react-js-28'],
    title: 'Sortable & Paginated Student Leaderboard Table',
    difficulty: 'MEDIUM',
    estimatedMinutes: 30,
    problemStatement:
      'Render a sortable, paginated data table with tabular numeric columns, column-header sort direction toggles, and Previous/Next page navigation.',
    sampleInput: 'Rows sorted by XP ascending/descending, 5 rows per page',
    expectedOutput: 'Aligned tabular numerals with zero layout shift across pages.',
    stepByStepPlan: [
      'Hold sortAsc and page index in state; reset page to 1 whenever sort order changes.',
      'Slice sorted array cleanly with rows.slice((page - 1) * pageSize, page * pageSize).',
      'Style numeric cells with font-mono tabular-nums for vertical column alignment.',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useMemo, useState } from 'react';

interface Row { id: number; name: string; xp: number; }
const DATA: Row[] = [
  { id: 1, name: 'Aanya', xp: 940 },
  { id: 2, name: 'Rohan', xp: 710 },
  { id: 3, name: 'Meera', xp: 880 },
  { id: 4, name: 'Kabir', xp: 620 },
  { id: 5, name: 'Tara', xp: 790 },
  { id: 6, name: 'Dev', xp: 530 },
];

export function PaginatedScoreTable() {
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 3;

  const sorted = useMemo(
    () => [...DATA].sort((a, b) => (sortAsc ? a.xp - b.xp : b.xp - a.xp)),
    [sortAsc]
  );
  const totalPages = Math.ceil(sorted.length / pageSize);
  const slice = sorted.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-5">
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => { setSortAsc((s) => !s); setPage(1); }} className="rounded bg-slate-800 px-3 py-1 text-xs font-semibold text-cyan-300">
          XP Order: {sortAsc ? 'Ascending' : 'Descending'}
        </button>
        <span className="font-mono text-xs text-slate-400 tabular-nums">Page {page} / {totalPages}</span>
      </div>
      <table className="w-full text-left text-xs text-slate-200">
        <tbody>
          {slice.map((row) => (
            <tr key={row.id} className="border-t border-slate-800">
              <td className="py-2 font-medium">{row.name}</td>
              <td className="py-2 text-right font-mono tabular-nums text-lime-300">{row.xp} XP</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex gap-2">
        <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded border border-slate-700 px-3 py-1 text-xs disabled:opacity-40">Prev</button>
        <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded border border-slate-700 px-3 py-1 text-xs disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}`,
    solutionExplanation:
      'Resetting `page` back to `1` on sort flips guarantees the user always views the top of the newly ordered dataset instead of landing on an unexpected tail page.',
  },
];
