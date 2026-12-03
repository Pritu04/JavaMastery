import { TopicItem } from '../../types/domain';

interface AdvSpec {
  title: string;
  moduleTitle: string;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  intro: string;
  beginner: string;
  theory: string;
  realWorld: string;
  syntax: string;
  code: string;
  output: string;
  mistake: string;
  interviewQ: string;
  interviewA: string;
  exercise: string;
}

const ADV_SPECS: AdvSpec[] = [
  {
    title: 'JDBC Introduction',
    moduleTitle: 'Database Connectivity (JDBC)',
    difficulty: 'INTERMEDIATE',
    intro: 'Java Database Connectivity (JDBC) is the standard Java API for executing SQL queries against relational databases.',
    beginner: 'JDBC lets your Java code talk to MySQL or PostgreSQL using Connection, PreparedStatement, and ResultSet.',
    theory: 'Located in java.sql and javax.sql, JDBC defines vendor-neutral interfaces implemented by database-specific drivers such as MySQL Connector/J.',
    realWorld: 'HikariCP connection pools inside Spring Boot rely on JDBC under the hood for every SQL round-trip.',
    syntax: 'try (Connection con = DriverManager.getConnection(url, user, pass)) { ... }',
    code: `import java.sql.*;
public class JdbcIntro {
    public static void main(String[] args) throws SQLException {
        String url = "jdbc:mysql://localhost:3306/javamastery";
        try (Connection con = DriverManager.getConnection(url, "app_user", System.getenv("DB_PASS"));
             Statement st = con.createStatement();
             ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM courses")) {
            if (rs.next()) System.out.println("Courses in DB: " + rs.getInt(1));
        }
    }
}`,
    output: 'Courses in DB: 4',
    mistake: 'Hardcoding DB passwords in source code instead of reading environment variables.',
    interviewQ: 'Why does JDBC use interfaces like Connection and PreparedStatement?',
    interviewA: 'So application code stays independent of vendor driver implementations (MySQL, Postgres, Oracle).',
    exercise: 'Connect to a local MySQL database and print all course titles from the courses table.'
  },
  {
    title: 'JDBC Architecture',
    moduleTitle: 'Database Connectivity (JDBC)',
    difficulty: 'INTERMEDIATE',
    intro: 'JDBC follows a two-layer architecture separating the Application JDBC API from the Driver SPI managed by DriverManager.',
    beginner: 'Your app calls DriverManager -> MySQL Driver -> TCP Socket -> MySQL Server.',
    theory: 'DriverManager discovers JDBC 4.0+ drivers automatically via META-INF/services/java.sql.Driver, while DataSource adds connection pooling and JNDI support.',
    realWorld: 'Enterprise apps replace DriverManager with HikariDataSource to reuse open TCP sockets in <1ms.',
    syntax: 'DataSource ds = new HikariDataSource(config);\nConnection conn = ds.getConnection();',
    code: `// Architecture Flow:
// App -> javax.sql.DataSource (HikariCP) -> com.mysql.cj.jdbc.Driver -> MySQL Protocol
public class ArchitectureTrace {
    public static void main(String[] args) {
        System.out.println("Layer 1: JDBC API (java.sql)");
        System.out.println("Layer 2: DriverManager / DataSource Pool");
        System.out.println("Layer 3: MySQL Type-4 Pure Java Driver");
    }
}`,
    output: 'Layer 1: JDBC API (java.sql)\nLayer 2: DriverManager / DataSource Pool\nLayer 3: MySQL Type-4 Pure Java Driver',
    mistake: 'Opening raw DriverManager connections per HTTP request instead of pooling with DataSource.',
    interviewQ: 'DataSource vs DriverManager?',
    interviewA: 'DataSource supports connection pooling, distributed transactions, and externalized config, whereas DriverManager opens a new physical connection each time.',
    exercise: 'Diagram the call sequence from Spring JdbcTemplate down to MySQL TCP packets.'
  },
  {
    title: 'JDBC Drivers',
    moduleTitle: 'Database Connectivity (JDBC)',
    difficulty: 'INTERMEDIATE',
    intro: 'JDBC defines four driver types; modern Java backends exclusively use Type-4 Thin Pure-Java drivers.',
    beginner: 'Add mysql-connector-j to pom.xml and you have a Type-4 driver that speaks MySQL wire protocol directly.',
    theory: 'Type-1 (JDBC-ODBC bridge, removed in Java 8), Type-2 (Native C API), Type-3 (Middleware Network), and Type-4 (Pure Java direct-to-DB protocol, zero native libraries needed).',
    realWorld: 'Dockerized Spring Boot apps run cleanly on Alpine Linux solely because Type-4 drivers have no native OS dependencies.',
    syntax: '<dependency><groupId>com.mysql</groupId><artifactId>mysql-connector-j</artifactId></dependency>',
    code: `public class DriverTypeCheck {
    public static void main(String[] args) throws Exception {
        Class<?> driver = Class.forName("com.mysql.cj.jdbc.Driver");
        System.out.println("Loaded Type-4 Driver: " + driver.getName());
    }
}`,
    output: 'Loaded Type-4 Driver: com.mysql.cj.jdbc.Driver',
    mistake: 'Using deprecated com.mysql.jdbc.Driver instead of com.mysql.cj.jdbc.Driver.',
    interviewQ: 'Why is Type-4 the fastest and most portable driver?',
    interviewA: 'It converts JDBC calls directly into the database network protocol in pure Java without middle-tier hops or native C bridges.',
    exercise: 'Inspect mysql-connector-j JAR contents for META-INF/services/java.sql.Driver.'
  },
  {
    title: 'Database Connectivity',
    moduleTitle: 'Database Connectivity (JDBC)',
    difficulty: 'INTERMEDIATE',
    intro: 'Establishing secure, leak-free database connectivity requires URL parameters, pooling, and try-with-resources.',
    beginner: 'Always wrap Connection, PreparedStatement, and ResultSet inside try-with-resources so connections never leak.',
    theory: 'Connection URLs specify host, port, schema, TLS flags, and timezone (serverTimezone=UTC) to prevent timestamp drift.',
    realWorld: 'Unclosed JDBC connections exhaust the MySQL max_connections limit and crash production APIs.',
    syntax: 'jdbc:mysql://localhost:3306/javamastery?useSSL=false&serverTimezone=UTC',
    code: `import java.sql.*;
public class ConnectivityCheck {
    public static boolean isHealthy(String url, String user, String pass) {
        try (Connection con = DriverManager.getConnection(url, user, pass)) {
            return con.isValid(2);
        } catch (SQLException e) {
            return false;
        }
    }
}`,
    output: 'Connection health check returns: true',
    mistake: 'Forgetting to close ResultSet/Statement/Connection inside catch/finally blocks.',
    interviewQ: 'How do you prevent connection leaks in JDBC?',
    interviewA: 'Use try-with-resources blocks and configure connection pool leak-detection thresholds in HikariCP.',
    exercise: 'Write a health-check method verifying MySQL connectivity with a 2-second timeout.'
  },
  {
    title: 'JDBC CRUD Operations',
    moduleTitle: 'Database Connectivity (JDBC)',
    difficulty: 'INTERMEDIATE',
    intro: 'Parameterized PreparedStatements execute Create, Read, Update, and Delete operations safely against SQL injection.',
    beginner: 'Never concatenate strings into SQL! Always use ? placeholders with PreparedStatement.',
    theory: 'PreparedStatement precompiles SQL templates on the database server and binds typed parameters safely, preventing SQL injection and improving repeated query execution.',
    realWorld: 'Every registration form, search bar, and score update requires parameterized PreparedStatement or JPA queries.',
    syntax: 'PreparedStatement ps = con.prepareStatement("INSERT INTO users(username, email) VALUES (?, ?)");\nps.setString(1, username);\nps.executeUpdate();',
    code: `import java.sql.*;
public class JdbcCrud {
    public static void updateXp(Connection con, long userId, int bonus) throws SQLException {
        String sql = "UPDATE users SET xp_points = xp_points + ? WHERE id = ?";
        try (PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, bonus);
            ps.setLong(2, userId);
            int rows = ps.executeUpdate();
            System.out.println("Rows updated: " + rows);
        }
    }
}`,
    output: 'Rows updated: 1',
    mistake: 'Building "SELECT * FROM users WHERE email = \'" + email + "\'" with string concatenation.',
    interviewQ: 'executeQuery() vs executeUpdate() vs execute()?',
    interviewA: 'executeQuery returns ResultSet (SELECT); executeUpdate returns affected row count (INSERT/UPDATE/DELETE); execute handles arbitrary/multiple results.',
    exercise: 'Implement insertStudent, findById, updateEmail, and deleteById using PreparedStatement.'
  },
  {
    title: 'Servlets',
    moduleTitle: 'Web Tier (Servlets & JSP)',
    difficulty: 'INTERMEDIATE',
    intro: 'Servlets are server-side Java components running inside a Servlet Container (Tomcat) to process HTTP requests.',
    beginner: 'Even when using Spring Boot, Spring MVC’s DispatcherServlet is itself a Java Servlet!',
    theory: 'Jakarta Servlets implement jakarta.servlet.http.HttpServlet, overriding doGet, doPost, doPut, and doDelete inside a multithreaded container.',
    realWorld: 'Understanding Servlets explains how Tomcat thread pools, filters, and Spring’s DispatcherServlet work.',
    syntax: '@WebServlet("/api/ping")\npublic class PingServlet extends HttpServlet { ... }',
    code: `// Conceptual HttpServlet handler
public class PingServlet {
    public String doGet(String clientIp) {
        return "{\"status\":\"ok\",\"client\":\"" + clientIp + "\"}";
    }
    public static void main(String[] args) {
        System.out.println(new PingServlet().doGet("127.0.0.1"));
    }
}`,
    output: '{"status":"ok","client":"127.0.0.1"}',
    mistake: 'Storing mutable user-specific state inside Servlet instance fields (Servlets are singletons shared by all threads!).',
    interviewQ: 'Are Servlets thread-safe by default?',
    interviewA: 'No. One Servlet instance handles concurrent requests across multiple threads, so instance fields must not hold per-request mutable state.',
    exercise: 'Explain why Spring Controllers and Servlets share the singleton concurrency model.'
  },
  {
    title: 'Servlet Lifecycle',
    moduleTitle: 'Web Tier (Servlets & JSP)',
    difficulty: 'INTERMEDIATE',
    intro: 'A Servlet follows a strict container-managed lifecycle: Loading -> init() -> service() -> destroy().',
    beginner: 'init() runs once at startup, service() runs for every HTTP request, and destroy() runs on server shutdown.',
    theory: 'The container instantiates the servlet once, calls init(ServletConfig), spawns/reuses worker threads to call service() -> doGet/doPost, and calls destroy() before unloading.',
    realWorld: 'Initializing shared lookup caches during init() and flushing resources in destroy().',
    syntax: 'init() [once] -> service() [N requests] -> destroy() [once]',
    code: `public class LifecycleTrace {
    void init() { System.out.println("1. init(): Servlet initialized once"); }
    void service(String method) { System.out.println("2. service(): Handling " + method); }
    void destroy() { System.out.println("3. destroy(): Releasing resources"); }
    public static void main(String[] args) {
        LifecycleTrace s = new LifecycleTrace();
        s.init(); s.service("GET /topics"); s.service("POST /quiz"); s.destroy();
    }
}`,
    output: '1. init(): Servlet initialized once\n2. service(): Handling GET /topics\n2. service(): Handling POST /quiz\n3. destroy(): Releasing resources',
    mistake: 'Running heavy database migrations inside service() instead of startup hooks.',
    interviewQ: 'How many times is init() called in a Servlet lifecycle?',
    interviewA: 'Exactly once when the Servlet is first loaded into memory.',
    exercise: 'Trace what happens when two simultaneous GET requests hit a single Servlet.'
  },
  {
    title: 'HTTP Request and Response',
    moduleTitle: 'Web Tier (Servlets & JSP)',
    difficulty: 'INTERMEDIATE',
    intro: 'HttpServletRequest carries headers, query params, path variables, and JSON body; HttpServletResponse writes status codes, headers, and payloads.',
    beginner: 'Every REST API call is an HTTP Request in (method + URL + headers + body) and HTTP Response out (status + JSON).',
    theory: 'Proper status codes (200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict) allow clean client handling.',
    realWorld: 'Inspecting Authorization: Bearer headers and returning 401 when JWT signatures expire.',
    syntax: 'response.setContentType("application/json");\nresponse.setStatus(HttpServletResponse.SC_CREATED);',
    code: `public class HttpContractDemo {
    public static void main(String[] args) {
        int status = 201;
        String contentType = "application/json";
        System.out.println("HTTP " + status + " | Content-Type: " + contentType);
    }
}`,
    output: 'HTTP 201 | Content-Type: application/json',
    mistake: 'Returning HTTP 200 OK with an error message instead of proper 4xx/5xx status codes.',
    interviewQ: 'Difference between GET and POST?',
    interviewA: 'GET is idempotent and carries params in URL query strings; POST carries payloads in the request body and creates/mutates server state.',
    exercise: 'Map 5 common API outcomes to their exact HTTP status codes.'
  },
  {
    title: 'Session Management',
    moduleTitle: 'Web Tier (Servlets & JSP)',
    difficulty: 'INTERMEDIATE',
    intro: 'Because HTTP is stateless, backends track authenticated users via server-side HttpSession or stateless signed JWT tokens.',
    beginner: 'Traditional monoliths use HttpSession; modern React + Spring Boot SPAs use stateless JWT Bearer tokens.',
    theory: 'HttpSession stores attributes in server memory keyed by JSESSIONID. Stateless JWT eliminates server session affinity so horizontal scaling behind load balancers becomes effortless.',
    realWorld: 'JavaMastery uses stateless JWT authentication so any microservice node can verify requests independently.',
    syntax: 'HttpSession session = request.getSession(false); // Classic\n// Modern: SecurityContextHolder with STATELESS policy',
    code: `public class SessionStrategy {
    public static void main(String[] args) {
        System.out.println("Stateful: JSESSIONID cookie + Server RAM");
        System.out.println("Stateless: Authorization: Bearer <JWT> + HMAC Signature");
    }
}`,
    output: 'Stateful: JSESSIONID cookie + Server RAM\nStateless: Authorization: Bearer <JWT> + HMAC Signature',
    mistake: 'Enabling stateful HttpSession in a stateless JWT REST API (wastes RAM and confuses auth filters).',
    interviewQ: 'Why do REST APIs prefer stateless JWT over HttpSession?',
    interviewA: 'Stateless tokens scale horizontally without sticky sessions or shared Redis session replication.',
    exercise: 'Compare memory usage for 100,000 active users under HttpSession vs JWT.'
  },
  {
    title: 'Cookies',
    moduleTitle: 'Web Tier (Servlets & JSP)',
    difficulty: 'INTERMEDIATE',
    intro: 'HTTP cookies store small browser-managed key-value pairs controlled with HttpOnly, Secure, and SameSite security flags.',
    beginner: 'Always mark auth cookies HttpOnly and Secure so JavaScript XSS cannot read them.',
    theory: 'HttpOnly blocks document.cookie access; Secure enforces HTTPS transit; SameSite controls cross-site CSRF exposure.',
    realWorld: 'Refresh token rotation frequently uses HttpOnly Secure SameSite=None cookies on HTTPS domains.',
    syntax: 'Cookie c = new Cookie("refresh_token", val);\nc.setHttpOnly(true); c.setSecure(true);',
    code: `public class CookieSecurity {
    public static void main(String[] args) {
        String header = "Set-Cookie: sid=xyz; HttpOnly; Secure; SameSite=None; Partitioned";
        System.out.println(header);
    }
}`,
    output: 'Set-Cookie: sid=xyz; HttpOnly; Secure; SameSite=None; Partitioned',
    mistake: 'Storing raw JWTs in non-HttpOnly cookies without CSRF protection.',
    interviewQ: 'What does the HttpOnly cookie flag protect against?',
    interviewA: 'It prevents client-side scripts (document.cookie) from stealing session tokens during an XSS attack.',
    exercise: 'List the three critical attributes of a hardened session cookie.'
  },
  {
    title: 'JSP',
    moduleTitle: 'Web Tier (Servlets & JSP)',
    difficulty: 'BEGINNER',
    intro: 'Jakarta Server Pages (JSP) embed dynamic Java rendering inside HTML templates compiled into Servlets at runtime.',
    beginner: 'JSP separates HTML presentation from Java Servlet controllers, though modern apps prefer React or Thymeleaf.',
    theory: 'The container translates .jsp files into Java Servlet source code, compiles them to .class, and executes them on request.',
    realWorld: 'Maintaining legacy enterprise portals before migrating their views to React + REST APIs.',
    syntax: '<%@ page contentType="text/html;charset=UTF-8" %>\n<h1>Welcome, ${user.fullName}</h1>',
    code: `// Rendered JSP Expression Language (EL) output simulation
public class JspDemo {
    public static void main(String[] args) {
        String fullName = "Rohan Sharma";
        System.out.println("<h1>Welcome, " + fullName + "</h1>");
    }
}`,
    output: '<h1>Welcome, Rohan Sharma</h1>',
    mistake: 'Writing raw SQL or business logic inside <% scriptlets %> in JSP files.',
    interviewQ: 'How does the web container execute a JSP file?',
    interviewA: 'It translates the JSP into a Java Servlet class, compiles it once, and runs it like any standard Servlet.',
    exercise: 'Compare server-side JSP rendering vs React SPA + Spring Boot JSON APIs.'
  },
  {
    title: 'JSP Lifecycle',
    moduleTitle: 'Web Tier (Servlets & JSP)',
    difficulty: 'INTERMEDIATE',
    intro: 'JSP files pass through translation, compilation, jspInit(), _jspService(), and jspDestroy().',
    beginner: 'Only the first request pays translation + compilation cost; subsequent requests run compiled bytecode.',
    theory: 'Translation converts JSP tags into a Servlet subclass; _jspService() cannot be overridden directly, while jspInit() and jspDestroy() handle setup/teardown.',
    realWorld: 'Pre-compiling JSPs during Maven builds avoids cold-start latency on the first user hit.',
    syntax: 'Translation -> Compilation -> Class Loading -> jspInit() -> _jspService() -> jspDestroy()',
    code: `public class JspLifecycle {
    public static void main(String[] args) {
        System.out.println("1. Translate .jsp -> .java");
        System.out.println("2. Compile .java -> .class");
        System.out.println("3. jspInit() -> _jspService() -> jspDestroy()");
    }
}`,
    output: '1. Translate .jsp -> .java\n2. Compile .java -> .class\n3. jspInit() -> _jspService() -> jspDestroy()',
    mistake: 'Forgetting that editing a JSP triggers recompilation on the next request.',
    interviewQ: 'Which JSP lifecycle method cannot be overridden by developers?',
    interviewA: '_jspService(), because the container generates it directly from the JSP template body.',
    exercise: 'List each phase in the JSP lifecycle in exact order.'
  },
  {
    title: 'JSP Implicit Objects',
    moduleTitle: 'Web Tier (Servlets & JSP)',
    difficulty: 'INTERMEDIATE',
    intro: 'JSP containers expose 9 implicit objects automatically inside generated _jspService() methods.',
    beginner: 'request, response, session, application, out, config, pageContext, page, and exception are ready to use without declaration.',
    theory: 'Scope hierarchy from narrowest to widest: pageContext -> request -> session -> application (ServletContext).',
    realWorld: 'Understanding request vs application scope prevents memory leaks from putting per-user data into ServletContext.',
    syntax: '${requestScope.courseTitle} | ${sessionScope.username}',
    code: `public class JspScopes {
    public static void main(String[] args) {
        System.out.println("Scopes: page < request < session < application");
    }
}`,
    output: 'Scopes: page < request < session < application',
    mistake: 'Confusing session (per user) with application (shared across all users).',
    interviewQ: 'Name the 4 JSP attribute scopes.',
    interviewA: 'page, request, session, and application.',
    exercise: 'Explain when request scope should be chosen over session scope.'
  },
  {
    title: 'JSTL',
    moduleTitle: 'Web Tier (Servlets & JSP)',
    difficulty: 'INTERMEDIATE',
    intro: 'JSP Standard Tag Library (JSTL) replaces raw Java scriptlets with clean XML tags for loops, conditions, and XSS-safe output.',
    beginner: 'Use <c:out value="${name}"/> instead of raw expressions so HTML special characters are escaped automatically.',
    theory: 'JSTL Core (<c:forEach>, <c:if>, <c:choose>, <c:out>) keeps templates clean and blocks Cross-Site Scripting when escapeXml defaults to true.',
    realWorld: 'Escaping untrusted user input in legacy templates prevents script injection.',
    syntax: '<c:forEach var="topic" items="${topics}">\n  <li><c:out value="${topic.title}"/></li>\n</c:forEach>',
    code: `public class JstlEscapeDemo {
    static String escapeHtml(String input) {
        return input.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
    public static void main(String[] args) {
        System.out.println(escapeHtml("<script>alert(1)</script>"));
    }
}`,
    output: '&lt;script&gt;alert(1)&lt;/script&gt;',
    mistake: 'Disabling escapeXml="false" on user-generated strings.',
    interviewQ: 'Why use <c:out> instead of ${var} directly in JSP?',
    interviewA: '<c:out> automatically HTML-escapes characters like < and > to prevent XSS vulnerabilities.',
    exercise: 'Write a JSTL loop snippet iterating over a list of quiz scores.'
  },
  {
    title: 'MVC Architecture',
    moduleTitle: 'Enterprise Patterns & ORM',
    difficulty: 'INTERMEDIATE',
    intro: 'Model-View-Controller separates domain state (Model), UI presentation (View), and request orchestration (Controller).',
    beginner: 'Controllers accept HTTP input, Services run business rules, Repositories talk to MySQL, and React renders the View.',
    theory: 'Clean separation improves testability: Service unit tests run without Tomcat or React, and React UI tests run against mocked REST contracts.',
    realWorld: 'Every full-stack project in DevSpace follows Controller -> Service -> Repository -> Entity -> MySQL.',
    syntax: 'Client (React) -> Controller (@RestController) -> Service (@Service) -> Repository (JPA) -> MySQL',
    code: `public class MvcFlow {
    public static void main(String[] args) {
        System.out.println("1. Controller validates DTO");
        System.out.println("2. Service enforces business rules");
        System.out.println("3. Repository persists Entity to MySQL");
    }
}`,
    output: '1. Controller validates DTO\n2. Service enforces business rules\n3. Repository persists Entity to MySQL',
    mistake: 'Injecting JpaRepository directly into Controllers and skipping the Service layer.',
    interviewQ: 'Why use a Service layer between Controller and Repository?',
    interviewA: 'To hold @Transactional boundaries, business logic, and multi-repository orchestration cleanly away from HTTP routing.',
    exercise: 'Draw the request/response path for POST /api/quizzes/{id}/submit.'
  },
  {
    title: 'Hibernate',
    moduleTitle: 'Enterprise Patterns & ORM',
    difficulty: 'INTERMEDIATE',
    intro: 'Hibernate is the industry-standard JPA provider that automates mapping Java objects to MySQL tables.',
    beginner: 'Instead of writing repetitive ResultSet-to-Object loops, Hibernate maps @Entity classes automatically.',
    theory: 'Hibernate manages dirty checking, first-level (Session) caching, lazy/eager relationship loading, and dialect-specific SQL generation.',
    realWorld: 'Spring Boot uses Hibernate 6 under Spring Data JPA by default.',
    syntax: '@Entity @Table(name = "students")\npublic class Student { @Id @GeneratedValue private Long id; }',
    code: `import jakarta.persistence.*;

@Entity
@Table(name = "students")
public class StudentEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String username;

    private int xpPoints = 0;

    public void addXp(int bonus) {
        this.xpPoints += bonus; // Hibernate dirty checking auto-saves at commit
    }
}`,
    output: 'Hibernate emits: UPDATE students SET xp_points = ? WHERE id = ?',
    mistake: 'Using ddl-auto: update in production instead of validated migrations (Flyway/Liquibase).',
    interviewQ: 'What is dirty checking in Hibernate?',
    interviewA: 'Within an active transaction, Hibernate detects field changes on managed entities and automatically emits SQL UPDATE statements at flush/commit.',
    exercise: 'Explain the difference between Transient, Persistent, and Detached entity states.'
  },
  {
    title: 'ORM',
    moduleTitle: 'Enterprise Patterns & ORM',
    difficulty: 'INTERMEDIATE',
    intro: 'Object-Relational Mapping bridges the impedance mismatch between object graphs in Java and flat relational tables in MySQL.',
    beginner: 'Classes map to tables, fields map to columns, and object references map to foreign keys.',
    theory: 'ORM resolves granularity, inheritance, identity (== vs primary key), and association mismatches while preserving ACID transactions.',
    realWorld: 'Avoids 80% of boilerplate JDBC mapping code while keeping escape hatches for native SQL reports.',
    syntax: 'Java Object (Course + List<Topic>) <==> MySQL (courses JOIN topics)',
    code: `import java.util.List;

// Object-Relational Mapping: Course -> courses table, List<Topic> -> topics table
class CourseModel {
    Long id;
    String title;
    List<String> topicTitles;

    CourseModel(Long id, String title, List<String> topicTitles) {
        this.id = id;
        this.title = title;
        this.topicTitles = topicTitles;
    }

    public static void main(String[] args) {
        CourseModel coreJava = new CourseModel(1L, "Core Java", List.of("Loops", "Arrays", "Streams"));
        System.out.println("Mapped Course: " + coreJava.title + " -> " + coreJava.topicTitles);
    }
}`,
    output: 'Mapped Course: Core Java -> [Loops, Arrays, Streams]',
    mistake: 'Triggering the N+1 select problem by iterating over lazy @OneToMany collections inside a loop.',
    interviewQ: 'What is the N+1 query problem and how do you fix it?',
    interviewA: 'Fetching 1 parent query followed by N lazy child queries; fix it using JOIN FETCH, @EntityGraph, or DTO projections.',
    exercise: 'Write a JPQL JOIN FETCH query loading a Quiz with its Questions in 1 SQL query.'
  },
  {
    title: 'Hibernate Architecture',
    moduleTitle: 'Enterprise Patterns & ORM',
    difficulty: 'INTERMEDIATE',
    intro: 'Hibernate centers around SessionFactory (thread-safe, once per DB) and Session / EntityManager (lightweight, once per unit of work).',
    beginner: 'SessionFactory is heavy and shared globally; Session is cheap and created per transaction.',
    theory: 'SessionFactory builds immutable metadata mappings and L2 cache pools. Each HTTP transaction borrows a Session/EntityManager wrapping a JDBC Connection.',
    realWorld: 'Spring’s OpenEntityManagerInView and @Transactional manage Session lifecycle cleanly per service call.',
    syntax: 'SessionFactory (Singleton) -> Session (Per Transaction) -> Transaction -> JDBC Connection',
    code: `// Hibernate Session / EntityManager flow inside a transaction
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityTransaction;

public class StudentPersistenceFlow {
    public void saveWithTransaction(EntityManager em, Object studentEntity) {
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            em.persist(studentEntity); // Placed into L1 Session cache
            tx.commit();               // Flushed to MySQL via JDBC PreparedStatement
        } catch (RuntimeException ex) {
            if (tx.isActive()) tx.rollback();
            throw ex;
        }
    }
}`,
    output: 'tx.begin() -> L1 Cache -> SQL INSERT -> tx.commit()',
    mistake: 'Leaving OSIV (open-in-view) enabled unknowingly in high-concurrency APIs, holding DB connections during JSON serialization.',
    interviewQ: 'SessionFactory vs Session?',
    interviewA: 'SessionFactory is thread-safe and heavyweight (one per database); Session is single-threaded and short-lived (one per transaction).',
    exercise: 'Configure spring.jpa.open-in-view=false in application.yml and explain why.'
  },
  {
    title: 'Entity Mapping',
    moduleTitle: 'Enterprise Patterns & ORM',
    difficulty: 'INTERMEDIATE',
    intro: 'JPA annotations (@Entity, @Table, @Id, @OneToMany, @ManyToOne) define exact relational table mappings in Java.',
    beginner: 'Put @ManyToOne on the child entity holding the foreign key column (@JoinColumn).',
    theory: 'Always set FetchType.LAZY on @ManyToOne/@OneToMany and specify @JoinColumn explicitly. Use @Enumerated(EnumType.STRING) so enum reordering never corrupts DB data.',
    realWorld: 'Mapping Competition -> CompetitionParticipant -> User cleanly in JavaMastery’s backend.',
    syntax: '@ManyToOne(fetch = FetchType.LAZY)\n@JoinColumn(name = "quiz_id", nullable = false)\nprivate Quiz quiz;',
    code: `import jakarta.persistence.*;

@Entity
@Table(name = "questions")
public class QuestionEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String prompt;

    @Enumerated(EnumType.STRING)
    private Difficulty difficulty = Difficulty.MEDIUM;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "quiz_id", nullable = false)
    private QuizEntity quiz;
}`,
    output: 'MySQL schema: questions(id BIGINT PK, prompt VARCHAR, difficulty VARCHAR, quiz_id BIGINT FK)',
    mistake: 'Using @Enumerated(EnumType.ORDINAL) — inserting a new enum constant shifts integer codes silently!',
    interviewQ: 'Why should @ManyToOne use FetchType.LAZY instead of the default EAGER?',
    interviewA: 'EAGER loads parent associations even when unused, causing cascading unnecessary SQL joins.',
    exercise: 'Model a bidirectional @OneToMany between Course and Module with mappedBy.'
  },
  {
    title: 'Spring Framework',
    moduleTitle: 'Spring & Spring Boot',
    difficulty: 'INTERMEDIATE',
    intro: 'Spring Framework provides a modular enterprise ecosystem built around Dependency Injection, AOP, Data Access, and Security.',
    beginner: 'Spring removes manual object wiring so you focus on business features instead of factory boilerplate.',
    theory: 'Spring’s ApplicationContext manages bean lifecycles, transaction proxies (@Transactional), validation, scheduling, and MVC dispatching.',
    realWorld: 'Over 60% of enterprise Java backend roles require Spring Framework and Spring Boot.',
    syntax: '@Service, @Repository, @RestController, @Configuration',
    code: `public class SpringModules {
    public static void main(String[] args) {
        System.out.println("Core IoC -> Spring MVC -> Spring Data JPA -> Spring Security -> WebSocket");
    }
}`,
    output: 'Core IoC -> Spring MVC -> Spring Data JPA -> Spring Security -> WebSocket',
    mistake: 'Instantiating Spring-managed services manually with new UserService() (bypasses @Transactional and DI!).',
    interviewQ: 'What are stereotype annotations in Spring?',
    interviewA: '@Component, @Service, @Repository (adds persistence exception translation), and @Controller/@RestController.',
    exercise: 'List which Spring stereotype annotation fits each layer of an MVC app.'
  },
  {
    title: 'Spring Core',
    moduleTitle: 'Spring & Spring Boot',
    difficulty: 'INTERMEDIATE',
    intro: 'Spring Core provides the BeanFactory and ApplicationContext IoC containers that instantiate, configure, and assemble beans.',
    beginner: 'Any class annotated with @Service or @Component becomes a singleton Bean managed by Spring.',
    theory: 'Bean scopes include singleton (default, one per container), prototype (new instance per request), request, and session. @Bean methods inside @Configuration wire third-party classes.',
    realWorld: 'Configuring a PasswordEncoder bean in SecurityConfig so AuthService receives BCrypt automatically.',
    syntax: '@Configuration public class AppConfig { @Bean PasswordEncoder encoder() { return new BCryptPasswordEncoder(12); } }',
    code: `public class BeanScopeInfo {
    public static void main(String[] args) {
        System.out.println("Default Bean Scope: singleton (thread-safe stateless services)");
    }
}`,
    output: 'Default Bean Scope: singleton (thread-safe stateless services)',
    mistake: 'Storing per-user mutable fields inside a singleton @Service bean.',
    interviewQ: 'BeanFactory vs ApplicationContext?',
    interviewA: 'ApplicationContext extends BeanFactory with eager singleton pre-loading, i18n, event publishing, and AOP integration.',
    exercise: 'Declare a custom ObjectMapper @Bean in a Spring @Configuration class.'
  },
  {
    title: 'Inversion of Control',
    moduleTitle: 'Spring & Spring Boot',
    difficulty: 'INTERMEDIATE',
    intro: 'Inversion of Control (IoC) transfers object creation and lifecycle wiring from your business classes to the Spring container.',
    beginner: 'Instead of Service creating its own Repository with new, the container creates and hands it in.',
    theory: 'IoC decouples high-level business policy from low-level implementation details, making unit testing with Mockito trivial.',
    realWorld: 'Swapping an in-memory repository for a MySQL repository without changing a single line of QuizService.',
    syntax: '// Hollywood Principle: "Don\'t call us, we\'ll call you."',
    code: `interface Repo { String find(); }
class MySqlRepo implements Repo { public String find() { return "Row from MySQL"; } }
class DemoService {
    private final Repo repo;
    DemoService(Repo repo) { this.repo = repo; }
    public static void main(String[] args) {
        DemoService svc = new DemoService(new MySqlRepo());
        System.out.println(svc.repo.find());
    }
}`,
    output: 'Row from MySQL',
    mistake: 'Tightly coupling services to concrete classes with new ConcreteImpl() inside constructors.',
    interviewQ: 'What problem does Inversion of Control solve?',
    interviewA: 'It eliminates tight coupling and global singletons, enabling modular testing and clean dependency replacement.',
    exercise: 'Create a NotificationService accepting a MessageSender interface via constructor.'
  },
  {
    title: 'Dependency Injection',
    moduleTitle: 'Spring & Spring Boot',
    difficulty: 'INTERMEDIATE',
    intro: 'Dependency Injection is the concrete pattern implementing IoC—preferring immutable constructor injection over field injection.',
    beginner: 'Use private final fields + constructor injection (or Lombok @RequiredArgsConstructor) instead of @Autowired on fields.',
    theory: 'Constructor injection guarantees required dependencies are non-null, supports final immutability, fails fast on circular dependencies, and allows plain-Java unit tests without starting Spring.',
    realWorld: 'Every service and controller in JavaMastery’s /backend uses constructor injection.',
    syntax: '@Service @RequiredArgsConstructor\npublic class AuthService { private final UserRepository repo; }',
    code: `public class ConstructorDiDemo {
    private final String dependency;
    public ConstructorDiDemo(String dependency) { this.dependency = dependency; }
    public static void main(String[] args) {
        System.out.println(new ConstructorDiDemo("JwtService").dependency + " injected safely");
    }
}`,
    output: 'JwtService injected safely',
    mistake: 'Using @Autowired directly on private fields (hides dependencies and makes unit testing harder).',
    interviewQ: 'Why is constructor injection preferred over @Autowired field injection?',
    interviewA: 'It enforces immutability (final fields), detects circular dependencies early, and works cleanly in pure JUnit tests.',
    exercise: 'Refactor a field-injected @Autowired class into constructor injection.'
  },
  {
    title: 'Spring Boot',
    moduleTitle: 'Spring & Spring Boot',
    difficulty: 'INTERMEDIATE',
    intro: 'Spring Boot eliminates XML configuration through starter POMs, opinionated auto-configuration, and embedded Tomcat.',
    beginner: 'Add spring-boot-starter-web, write @SpringBootApplication, and run mvn spring-boot:run.',
    theory: '@SpringBootApplication combines @Configuration, @EnableAutoConfiguration (inspecting META-INF/spring/AutoConfiguration.imports), and @ComponentScan.',
    realWorld: 'Launching production REST + WebSocket microservices as standalone fat JARs.',
    syntax: '@SpringBootApplication\npublic class JavaMasteryApplication { public static void main(String[] args) { SpringApplication.run(...); } }',
    code: `import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class JavaMasteryApplication {
    public static void main(String[] args) {
        SpringApplication.run(JavaMasteryApplication.class, args);
        System.out.println("Embedded Tomcat live on http://localhost:8080");
    }
}`,
    output: 'Tomcat initialized with port 8080 | Started JavaMasteryApplication in 1.8 seconds',
    mistake: 'Placing @SpringBootApplication in a subpackage instead of the root package, breaking component scanning.',
    interviewQ: 'How does Spring Boot auto-configuration work?',
    interviewA: 'Conditional annotations like @ConditionalOnClass and @ConditionalOnMissingBean inspect classpath libraries and configure defaults automatically.',
    exercise: 'Inspect application.yml to externalize port, DB host, and CORS origins.'
  },
  {
    title: 'Spring MVC',
    moduleTitle: 'Spring & Spring Boot',
    difficulty: 'INTERMEDIATE',
    intro: 'Spring MVC routes HTTP requests through DispatcherServlet to @RestController methods with automatic JSON serialization.',
    beginner: 'Use @GetMapping, @PostMapping, @PathVariable, @RequestBody, and @Valid on controllers.',
    theory: 'DispatcherServlet consults HandlerMapping, invokes HandlerAdapter (running validation and HttpMessageConverter via Jackson), and returns ResponseEntity JSON.',
    realWorld: 'Handling /api/competitions/{id}/join and returning validated DTO payloads.',
    syntax: '@RestController @RequestMapping("/api/courses")\npublic class CourseController { ... }',
    code: `import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/courses")
public class CourseController {
    @GetMapping("/{slug}")
    public ResponseEntity<CourseSummary> getCourse(@PathVariable String slug) {
        CourseSummary dto = new CourseSummary(slug, "Java & Spring Mastery", List.of("Intro", "Loops"));
        return ResponseEntity.ok(dto);
    }
}
record CourseSummary(String slug, String title, List<String> modules) {}`,
    output: 'GET /api/courses/core-java -> 200 OK { "slug": "core-java", "title": "Java & Spring Mastery" }',
    mistake: 'Exposing raw JPA @Entity objects directly in @RestController responses instead of DTOs (leaks passwordHash or lazy loops).',
    interviewQ: '@Controller vs @RestController?',
    interviewA: '@RestController combines @Controller and @ResponseBody so return values serialize directly to JSON/HTTP body.',
    exercise: 'Create a @RestController endpoint accepting a @Valid DTO and returning ResponseEntity.created().'
  },
  {
    title: 'Spring Data JPA',
    moduleTitle: 'Spring & Spring Boot',
    difficulty: 'INTERMEDIATE',
    intro: 'Spring Data JPA generates full CRUD, pagination, sorting, and derived SQL queries from repository interfaces.',
    beginner: 'Extend JpaRepository<User, Long> and declare Optional<User> findByEmail(String email) with zero implementation code.',
    theory: 'Spring derives queries from method names, supports @Query JPQL/native SQL, and provides Pageable/Sort pagination out of the box.',
    realWorld: 'Paginating 10,000 student records in the Student Management System using Page<Student> findAll(Pageable).',
    syntax: 'public interface UserRepository extends JpaRepository<User, Long> {\n    Optional<User> findByEmail(String email);\n}',
    code: `import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<StudentEntity, Long> {
    Optional<StudentEntity> findByEmail(String email);

    Page<StudentEntity> findByFullNameContainingIgnoreCase(String name, Pageable pageable);

    @Query("SELECT s FROM StudentEntity s WHERE s.xpPoints >= :minXp ORDER BY s.xpPoints DESC")
    java.util.List<StudentEntity> findTopLearners(int minXp);
}`,
    output: 'Spring auto-generates SELECT ... WHERE LOWER(full_name) LIKE %?% LIMIT ? OFFSET ?',
    mistake: 'Loading findAll() into Java memory and slicing instead of passing PageRequest.of(page, size) to MySQL.',
    interviewQ: 'CrudRepository vs JpaRepository?',
    interviewA: 'JpaRepository extends CrudRepository and ListPagingAndSortingRepository, adding batch deletes, flush(), and JPA-specific features.',
    exercise: 'Add a paginated search query findByFullNameContainingIgnoreCase(String q, Pageable pageable).'
  },
  {
    title: 'Spring Security',
    moduleTitle: 'Security & Microservices',
    difficulty: 'ADVANCED',
    intro: 'Spring Security protects endpoints using filter chains, BCrypt password hashing, and @PreAuthorize role checks.',
    beginner: 'Configure SecurityFilterChain to permit /api/auth/**, require ROLE_ADMIN on /api/admin/**, and authenticate everything else.',
    theory: 'Requests traverse SecurityContextPersistence -> JwtAuthenticationFilter -> AuthorizationFilter before reaching controllers.',
    realWorld: 'Ensuring students cannot call POST /api/admin/competitions/{id}/start even if they inspect frontend JS.',
    syntax: '.requestMatchers("/api/admin/**").hasRole("ADMIN")\n@PreAuthorize("hasRole(\'ADMIN\')")',
    code: `@Configuration
@EnableMethodSecurity
public class SecurityConfig {
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**", "/api/courses/**").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            .build();
    }
}`,
    output: 'GET /api/admin/stats without ADMIN role -> HTTP 403 Forbidden',
    mistake: 'Using Access-Control-Allow-Origin: * alongside credentials or forgetting method-level role guards.',
    interviewQ: 'Why does BCrypt outperform SHA-256 for password storage?',
    interviewA: 'BCrypt embeds a random salt and configurable computational cost factor, resisting GPU brute-force cracking.',
    exercise: 'Review SecurityConfig.java in /backend and trace how unauthorized requests are blocked.'
  },
  {
    title: 'REST API',
    moduleTitle: 'Security & Microservices',
    difficulty: 'INTERMEDIATE',
    intro: 'RESTful APIs model resources as nouns over stateless HTTP verbs with predictable status codes and DTO validation.',
    beginner: 'Use plural resource nouns (/api/courses, /api/competitions), proper HTTP verbs (GET/POST/PUT/DELETE), and clean JSON errors.',
    theory: 'Idempotency matters: GET, PUT, and DELETE should remain idempotent while POST creates new resources or triggers non-idempotent transitions.',
    realWorld: 'Designing clean OpenAPI/Postman contracts shared between React frontend and Spring Boot teams.',
    syntax: 'GET /api/projects | POST /api/quizzes/{id}/submit | DELETE /api/admin/topics/{id}',
    code: `@RestController
@RequestMapping("/api/quizzes")
public class QuizApiController {
    @PostMapping("/{id}/submit")
    public ResponseEntity<QuizScoreResponse> submitQuiz(
            @PathVariable Long id,
            @jakarta.validation.Valid @RequestBody QuizSubmitRequest req) {
        QuizScoreResponse result = new QuizScoreResponse(id, 9, 10, true, 75);
        return ResponseEntity.ok(result);
    }
}
record QuizSubmitRequest(@jakarta.validation.constraints.NotNull Long attemptId) {}
record QuizScoreResponse(Long quizId, int score, int total, boolean passed, int xpAwarded) {}`,
    output: 'POST /api/quizzes/12/submit -> 200 OK { "score": 9, "total": 10, "passed": true, "xpAwarded": 75 }',
    mistake: 'Putting verbs in URLs like /api/getAllUsers or /api/deleteStudentById.',
    interviewQ: 'Difference between PUT and PATCH?',
    interviewA: 'PUT replaces an entire resource representation; PATCH applies a partial update to specific fields.',
    exercise: 'Design the complete REST endpoints and status codes for an Order Checkout resource.'
  },
  {
    title: 'JWT Authentication',
    moduleTitle: 'Security & Microservices',
    difficulty: 'ADVANCED',
    intro: 'JSON Web Tokens (JWT) carry signed identity and role claims (Header.Payload.Signature) verified cryptographically per request.',
    beginner: 'Never store sensitive passwords inside a JWT payload—the payload is Base64URL encoded, not encrypted!',
    theory: 'After validating email + BCrypt password, the server signs a short-lived JWT with HMAC-SHA256 using an env-injected 256-bit key. Clients send Authorization: Bearer <token>.',
    realWorld: 'JavaMastery signs JWTs in JwtService.java and validates them on both REST requests and STOMP WebSocket CONNECT frames.',
    syntax: 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...',
    code: `import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import java.util.Date;

public class JwtTokenHelper {
    public String generateToken(String username, String role, String secretKey) {
        return Jwts.builder()
                .subject(username)
                .claim("role", role)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 86_400_000L))
                .signWith(Keys.hmacShaKeyFor(secretKey.getBytes()))
                .compact();
    }
}`,
    output: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhYXJhdl9kZXYiLCJyb2xlIjoiU1RVREVOVCJ9.<signature>',
    mistake: 'Hardcoding a weak JWT signing secret in source code or trusting unsigned alg:none tokens.',
    interviewQ: 'Can anyone decode a JWT payload? How is tampering prevented?',
    interviewA: 'Yes, anyone can Base64-decode the payload, so never store secrets there. Tampering is prevented by verifying the HMAC/RSA signature on the server.',
    exercise: 'Trace JwtAuthenticationFilter.java step-by-step for an expired token.'
  },
  {
    title: 'Microservices Introduction',
    moduleTitle: 'Security & Microservices',
    difficulty: 'ADVANCED',
    intro: 'Microservices decompose large monoliths into independently deployable bounded-context services communicating via REST or events.',
    beginner: 'Start with a clean modular monolith first; split into microservices when independent scaling or team autonomy demands it.',
    theory: 'Key patterns: API Gateway (routing & auth), Service Discovery (Eureka/K8s DNS), Circuit Breakers (Resilience4j), Centralized Config, Distributed Tracing, and Database-per-Service.',
    realWorld: 'Separating JavaMastery’s real-time BattleZone WebSocket Arena from the Curriculum & Billing services under high tournament load.',
    syntax: 'Client -> API Gateway -> [Auth Service | Learning Service | Arena WS Service]',
    code: `// Resilient inter-service REST client with Circuit Breaker fallback
import org.springframework.web.client.RestClient;

public class ArenaProfileClient {
    private final RestClient restClient = RestClient.create("http://user-service:8081");

    public String fetchDisplayName(Long userId) {
        try {
            return restClient.get()
                    .uri("/internal/users/{id}/name", userId)
                    .retrieve()
                    .body(String.class);
        } catch (Exception ex) {
            return "Coder #" + userId; // Graceful fallback when downstream times out
        }
    }
}`,
    output: 'Normal: "Aarav Verma" | Downstream down: Graceful fallback "Coder #12"',
    mistake: 'Sharing one monolithic database schema tightly across multiple microservices (creates a distributed monolith).',
    interviewQ: 'What is a Circuit Breaker in microservices?',
    interviewA: 'A resilience pattern (e.g., Resilience4j) that stops cascading failures by failing fast when a downstream service becomes unhealthy.',
    exercise: 'Split JavaMastery into 4 logical bounded contexts and list each service’s owned MySQL tables.'
  },
  {
    title: 'JDBC Transactions and Batch Processing',
    moduleTitle: 'Database Connectivity (JDBC)',
    difficulty: 'ADVANCED',
    intro: 'Production JDBC systems group multi-row inserts into batches and wrap financial or multi-table writes in explicit transactions.',
    beginner: 'Disable auto-commit with con.setAutoCommit(false), run executeBatch(), and call con.commit() or con.rollback() cleanly.',
    theory: 'By default JDBC auto-commits every SQL statement immediately. Calling setAutoCommit(false) opens an ACID transaction block so failed steps trigger con.rollback(). addBatch() + executeBatch() cut network round-trips dramatically for bulk payroll/attendance imports.',
    realWorld: 'Importing 500 monthly salary records in a Console Employee Management System inside one atomic transaction.',
    syntax: 'con.setAutoCommit(false);\nps.addBatch();\nps.executeBatch();\ncon.commit();',
    code: `import java.sql.*;

public class JdbcBatchTransaction {
    public static void giveDepartmentRaise(Connection con, String dept, double pct) throws SQLException {
        con.setAutoCommit(false);
        String sql = "UPDATE employee SET salary = salary * ? WHERE department = ?";
        try (PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setDouble(1, 1 + (pct / 100.0));
            ps.setString(2, dept);
            ps.addBatch();
            ps.executeBatch();
            con.commit();
            System.out.println("Committed batch raise for " + dept);
        } catch (SQLException ex) {
            con.rollback();
            throw ex;
        }
    }
}`,
    output: 'Committed batch raise for Engineering',
    mistake: 'Leaving autoCommit=true during multi-table payroll updates or forgetting con.rollback() inside catch.',
    interviewQ: 'Why does addBatch() + executeBatch() outperform executing 1,000 individual INSERT calls?',
    interviewA: 'Batching sends grouped statements over the wire in fewer TCP round-trips, cutting network and commit overhead by 10x+.',
    exercise: 'Write a JDBC batch loader inserting 5 Employee rows inside a single commit block.'
  },
  {
    title: 'DTOs, Bean Validation and Exception Handling',
    moduleTitle: 'Spring & Spring Boot',
    difficulty: 'INTERMEDIATE',
    intro: 'Clean Spring Boot APIs decouple database Entities from request/response DTOs, enforce Jakarta Validation, and centralize error JSON.',
    beginner: 'Annotate DTO fields with @NotBlank, @Email, @Positive, accept @Valid @RequestBody, and handle failures in @RestControllerAdvice.',
    theory: 'Returning JPA entities directly risks Infinite JSON Recursion and leaking passwordHash columns. Mapping inputs/outputs via Java Record DTOs + MethodArgumentNotValidException handlers guarantees safe, predictable 400 Bad Request field errors.',
    realWorld: 'Validating Employee registration payloads (@Email, @Min(15000) salary) before touching the MySQL database.',
    syntax: '@RestControllerAdvice\npublic class GlobalExceptionHandler { @ExceptionHandler(MethodArgumentNotValidException.class) ... }',
    code: `import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

record EmployeeCreateRequest(
    @NotBlank(message = "Name is required") String fullName,
    @Email(message = "Valid email required") String email,
    @Positive(message = "Salary must be positive") double salary
) {}

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<String> handleBadInput(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ex.getMessage());
    }
}`,
    output: 'Invalid salary -> HTTP 400 Bad Request { "error": "Salary must be positive" }',
    mistake: 'Forgetting @Valid before @RequestBody in the controller method (causes validation annotations on DTOs to be ignored silently).',
    interviewQ: 'Why separate Entity classes from DTOs in Spring Boot?',
    interviewA: 'Entities model database tables and lazy relationships, while DTOs define stable, minimal API contracts without exposing sensitive columns.',
    exercise: 'Create an EmployeeDto response record hiding passwordHash and returning formatted departmentName.'
  },
  {
    title: 'JPA Relationships and Pagination',
    moduleTitle: 'Enterprise Patterns & ORM',
    difficulty: 'ADVANCED',
    intro: 'Spring Data JPA models relational foreign keys cleanly with @OneToOne, @OneToMany, @ManyToOne, and @ManyToMany alongside Pageable.',
    beginner: 'Use @ManyToOne(fetch = FetchType.LAZY) on child entities like Employee -> Department, and pass PageRequest.of(page, size) to queries.',
    theory: 'Improper FetchType.EAGER relationships cause N+1 query storms in Hibernate. Combining FetchType.LAZY with JOIN FETCH JPQL queries and Spring Page<T> delivers paginated REST endpoints with exact totalPages metadata.',
    realWorld: 'Paginating Employees by Department in the Employee Management System and Orders/Products in E-Commerce.',
    syntax: '@ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "department_id")\nprivate Department department;',
    code: `import jakarta.persistence.*;
import org.springframework.data.domain.*;

@Entity
class EmployeeEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String fullName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id", nullable = false)
    private DepartmentEntity department;
}

@Entity
class DepartmentEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
}`,
    output: 'GET /api/employees?page=0&size=10&sort=fullName,asc -> 200 OK Page<EmployeeDto>',
    mistake: 'Using FetchType.EAGER on @OneToMany collections or triggering StackOverflowError in bidirectional toString()/JSON serialization.',
    interviewQ: 'What is the N+1 query problem in Hibernate and how do you solve it?',
    interviewA: 'Loading N parent entities triggers N extra SELECTs for lazy children; fix it using JPQL JOIN FETCH or @EntityGraph.',
    exercise: 'Model @OneToMany between Department and Employee and expose a paginated search endpoint.'
  },
  {
    title: 'Git, GitHub and Apache Maven',
    moduleTitle: 'Industry Engineering & DevOps',
    difficulty: 'BEGINNER',
    intro: 'Every professional Java team collaborates via Git feature branches, GitHub Pull Requests, and Apache Maven reproducible builds.',
    beginner: 'Create a feature branch per task (git checkout -b feat/employee-crud), run mvn clean test, and push clean commits to GitHub.',
    theory: 'Maven standardizes directory structure (src/main/java, src/test/java), resolves transitive JARs from pom.xml, and builds fat JARs via mvn package. Git branches isolate in-progress API changes until reviewed and merged into main.',
    realWorld: 'Shipping internship deliverables as a clean GitHub repository with .gitignore (never committing target/ or .env secrets).',
    syntax: 'git checkout -b feat/payroll-api\nmvn clean test\ngit add . && git commit -m "Add payroll REST endpoints"',
    code: `<!-- pom.xml build lifecycle commands -->
<!-- 1. Compile & run JUnit tests:  mvn clean test -->
<!-- 2. Package runnable JAR:      mvn clean package -DskipTests -->
<!-- 3. Git workflow: -->
<!--    git status -> git add src/ -> git commit -m "feat: employee API" -> git push origin feat/employee-api -->`,
    output: '[INFO] BUILD SUCCESS | Total time: 3.4s | Committed to origin/feat/employee-api',
    mistake: 'Committing target/, node_modules/, .idea/ workspace caches, or DB passwords into GitHub.',
    interviewQ: 'What is the difference between git merge and git rebase?',
    interviewA: 'git merge preserves branching history with a merge commit; git rebase replays commits linearly on top of the target branch.',
    exercise: 'Initialize a Git repo with a proper Java .gitignore, create a feature branch, and merge via Pull Request.'
  },
  {
    title: 'Postman, Swagger OpenAPI and Logging',
    moduleTitle: 'Industry Engineering & DevOps',
    difficulty: 'INTERMEDIATE',
    intro: 'Industry backend engineers verify every endpoint in Postman, publish interactive Swagger docs, and trace runtime bugs via SLF4J logs.',
    beginner: 'Replace System.out.println in Spring Boot with SLF4J Logger, export Postman collections, and visit /swagger-ui.html.',
    theory: 'Adding springdoc-openapi-starter-webmvc-ui auto-generates live OpenAPI 3 documentation from your controllers. Structured SLF4J + Logback logs support log levels (DEBUG, INFO, WARN, ERROR) and request correlation without blocking stdout.',
    realWorld: 'Submitting a complete Postman API collection alongside your Week 12 Capstone demonstration.',
    syntax: 'private static final Logger log = LoggerFactory.getLogger(EmployeeService.class);\nlog.info("Created employee id={}", saved.getId());',
    code: `import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class AuditEmployeeService {
    private static final Logger log = LoggerFactory.getLogger(AuditEmployeeService.class);

    public void logCreation(Long id, String email) {
        log.info("Employee registered successfully id={} email={}", id, email);
    }
}`,
    output: '2026-12-02 10:15:04 INFO AuditEmployeeService : Employee registered successfully id=42 email=rohan@corp.dev',
    mistake: 'Logging sensitive passwords or raw JWT tokens inside log.info() statements.',
    interviewQ: 'Why use SLF4J parameterized logging ({}) instead of string concatenation (+)?',
    interviewA: 'SLF4J skips building the formatted string entirely when that log level is disabled in production, saving CPU and Heap.',
    exercise: 'Create a Postman collection covering Register, Login (saving JWT variable), Create, List, Update, and Delete.'
  },
  {
    title: 'JUnit 5, Mockito and Docker Basics',
    moduleTitle: 'Industry Engineering & DevOps',
    difficulty: 'ADVANCED',
    intro: 'Automated unit tests with JUnit 5 + Mockito verify business rules in milliseconds, while Docker packages your JAR consistently everywhere.',
    beginner: 'Mock repositories with @Mock and inject into @InjectMocks services so tests run fast without needing a live MySQL instance.',
    theory: 'Follow the AAA pattern (Arrange, Act, Assert) in JUnit 5 (@Test, Assertions.assertEquals, assertThrows). Multi-stage Dockerfiles compile Maven artifacts in stage 1 and ship a slim eclipse-temurin:21-jre image in stage 2.',
    realWorld: 'Running automated tests on every push before deploying containerized Spring Boot APIs to cloud environments.',
    syntax: '@ExtendWith(MockitoExtension.class)\nwhen(repo.findById(1L)).thenReturn(Optional.of(emp));',
    code: `import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class SalaryCalculatorTest {
    @Test
    void calculatesNetSalaryWithPfDeduction() {
        double gross = 50_000;
        double pf = 6_000;
        assertEquals(44_000, gross - pf);
    }
}`,
    output: 'Tests run: 1, Failures: 0, Errors: 0 — BUILD SUCCESS',
    mistake: 'Writing brittle unit tests that depend on local database state or real external APIs.',
    interviewQ: 'What is the difference between @Mock and @MockBean?',
    interviewA: '@Mock is pure Mockito (fast, no Spring context); @MockBean replaces a bean inside a Spring Boot integration test context.',
    exercise: 'Write JUnit 5 tests covering happy path and ResourceNotFoundException for your EmployeeService.'
  },
  {
    title: 'SDLC, Agile Scrum and Debugging',
    moduleTitle: 'Industry Engineering & DevOps',
    difficulty: 'BEGINNER',
    intro: 'Shipping software in industry teams requires Agile Scrum habits, stack trace reading, code reviews, and clear bug reporting.',
    beginner: 'Read stack traces from the "Caused by:" root cause first, use IntelliJ breakpoints to inspect variables, and write clean PR descriptions.',
    theory: 'Agile teams break projects into 1–2 week Sprints with Sprint Planning, 15-minute Daily Stand-ups (Yesterday / Today / Blockers), Peer Code Reviews checking edge cases and security, and Sprint Demos.',
    realWorld: 'Presenting your Week 12 Final Project with clear architecture diagrams, reproducible bug fixes, and clean commit history.',
    syntax: '// Debugging Order: Read Caused by -> Check Line Number -> Set Breakpoint -> Inspect Stack Variables',
    code: `// Industry Debugging & Code Review Checklist:
// 1. Read the deepest "Caused by:" line in the Java stack trace.
// 2. Check NullPointerException line number & validate DTO inputs early.
// 3. Step through service logic in IntelliJ Debugger (F8 Step Over / F7 Step Into).
// 4. Verify SQL generated by Hibernate with spring.jpa.show-sql=true.`,
    output: 'Root cause isolated -> Breakpoint verified -> Fix covered by JUnit regression test.',
    mistake: 'Ignoring the bottom "Caused by:" section of a stack trace or changing code randomly without reproducing the bug first.',
    interviewQ: 'How do you approach debugging an unknown 500 Internal Server Error in Spring Boot?',
    interviewA: 'Reproduce with Postman/cURL, inspect the Caused by root exception and line number in server logs, attach an IntelliJ breakpoint, and verify SQL/input state.',
    exercise: 'Document a sample bug report with Steps to Reproduce, Expected Result, Actual Stack Trace, and Root Fix.'
  }
];

function toSlug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function buildLineNotes(spec: AdvSpec): { line: string; meaning: string }[] {
  const syntaxLines = spec.syntax.split('\n').map((l) => l.trim()).filter(Boolean);
  const codeLines = spec.code
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//') && !l.startsWith('import ') && l !== '{' && l !== '}');

  const notes: { line: string; meaning: string }[] = [
    { line: syntaxLines[0] || spec.title, meaning: spec.beginner },
  ];
  if (codeLines[0]) {
    notes.push({ line: codeLines[0], meaning: `Entry declaration for ${spec.title}.` });
  }
  if (codeLines[2]) {
    notes.push({ line: codeLines[2], meaning: `Core step executing ${spec.title} inside the runtime flow.` });
  }
  notes.push({ line: `Expected -> ${spec.output.split('\n')[0]}`, meaning: spec.realWorld });
  return notes;
}

export const ADVANCED_JAVA_TOPICS: TopicItem[] = ADV_SPECS.map((spec, idx) => ({
  id: `advanced-java-${idx + 1}`,
  courseSlug: 'advanced-java',
  chapterNumber: idx + 1,
  moduleTitle: spec.moduleTitle,
  slug: toSlug(spec.title),
  title: spec.title,
  difficulty: spec.difficulty,
  estimatedMinutes: 16 + (idx % 3) * 5,
  xpReward: spec.difficulty === 'BEGINNER' ? 60 : spec.difficulty === 'INTERMEDIATE' ? 85 : 110,
  introduction: spec.intro,
  beginnerExplanation: spec.beginner,
  detailedTheory: spec.theory,
  realWorldExample: spec.realWorld,
  syntax: spec.syntax,
  codeExample: spec.code,
  codeLanguage: 'java',
  expectedOutput: spec.output,
  lineByLine: buildLineNotes(spec),
  commonMistakes: [spec.mistake],
  interviewQuestions: [{ question: spec.interviewQ, answer: spec.interviewA }],
  practiceExercises: [spec.exercise],
}));
