import { TopicItem } from '../../types/domain';

interface SqlSpec {
  title: string;
  moduleTitle: string;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  intro: string;
  beginner: string;
  theory: string;
  syntax: string;
  code: string;
  output: string;
  mistake: string;
  interviewQ: string;
  interviewA: string;
  exercise: string;
}

const SQL_SPECS: SqlSpec[] = [
  {
    title: 'DBMS and RDBMS',
    moduleTitle: 'Relational Foundations',
    difficulty: 'BEGINNER',
    intro: 'A DBMS stores data systematically; an RDBMS organizes data into related tables linked by primary and foreign keys with ACID guarantees.',
    beginner: 'MySQL and PostgreSQL are RDBMS engines enforcing data integrity across linked tables.',
    theory: 'Edgar Codd’s relational model eliminates duplicated records by storing entities in normalized tables joined dynamically via SQL.',
    syntax: 'SHOW DATABASES;\nUSE javamastery;',
    code: `SHOW DATABASES;\nSELECT VERSION() AS mysql_engine;`,
    output: '+--------------------+\n| mysql_engine       |\n+--------------------+\n| 8.0.39-MySQL       |\n+--------------------+',
    mistake: 'Storing comma-separated IDs inside a single column instead of creating a proper relational join table.',
    interviewQ: 'What does ACID stand for in RDBMS?',
    interviewA: 'Atomicity, Consistency, Isolation, and Durability.',
    exercise: 'List 3 real-world reasons an e-commerce order system chooses an RDBMS over flat files.'
  },
  {
    title: 'Database Fundamentals',
    moduleTitle: 'Relational Foundations',
    difficulty: 'BEGINNER',
    intro: 'Databases group schemas, tables, rows (tuples), columns (attributes), and constraints into structured storage.',
    beginner: 'A table is like a strictly typed spreadsheet where every row has a unique ID.',
    theory: 'InnoDB is MySQL’s default storage engine providing row-level locking, crash recovery, and foreign key enforcement.',
    syntax: 'CREATE DATABASE javamastery CHARACTER SET utf8mb4;',
    code: `CREATE DATABASE IF NOT EXISTS academy_lab\n  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\nUSE academy_lab;`,
    output: 'Query OK, 1 row affected (0.01 sec)',
    mistake: 'Using legacy utf8 (3-byte) instead of utf8mb4 in MySQL, which breaks emojis and extended Unicode.',
    interviewQ: 'Why choose InnoDB over MyISAM in MySQL?',
    interviewA: 'InnoDB supports ACID transactions, row-level locking, and foreign key constraints.',
    exercise: 'Create a practice schema with utf8mb4_unicode_ci collation.'
  },
  {
    title: 'Tables and Data Types',
    moduleTitle: 'Relational Foundations',
    difficulty: 'BEGINNER',
    intro: 'Choosing compact, exact MySQL column types improves index speed, storage efficiency, and precision.',
    beginner: 'Use BIGINT for IDs, VARCHAR for variable text, DECIMAL(10,2) for money, BOOLEAN for flags, and TIMESTAMP for dates.',
    theory: 'Avoid FLOAT/DOUBLE for currency due to binary rounding errors; DECIMAL stores exact base-10 digits.',
    syntax: 'id BIGINT AUTO_INCREMENT PRIMARY KEY, price DECIMAL(10,2) NOT NULL',
    code: `CREATE TABLE products (\n  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n  sku VARCHAR(40) NOT NULL UNIQUE,\n  price DECIMAL(10,2) NOT NULL,\n  in_stock BOOLEAN NOT NULL DEFAULT TRUE\n);`,
    output: 'Query OK, 0 rows affected (0.02 sec)',
    mistake: 'Using VARCHAR(255) blindly for fixed short codes or FLOAT for financial totals.',
    interviewQ: 'CHAR vs VARCHAR in MySQL?',
    interviewA: 'CHAR is fixed-length (padded, ideal for 2-letter country codes); VARCHAR is variable-length (saves space on names/emails).',
    exercise: 'Design columns and types for a Competition table.'
  },
  {
    title: 'DDL, DML, DQL, DCL and TCL',
    moduleTitle: 'SQL Command Families',
    difficulty: 'BEGINNER',
    intro: 'SQL commands fall into 5 clear families covering schema definition, data mutation, querying, permissions, and transactions.',
    beginner: 'DDL defines structure (CREATE/ALTER), DML modifies rows (INSERT/UPDATE/DELETE), DQL reads (SELECT), DCL manages rights (GRANT), TCL commits (COMMIT/ROLLBACK).',
    theory: 'DDL commands issue implicit commits in MySQL and cannot be rolled back, unlike DML statements wrapped inside transactions.',
    syntax: '-- DDL: CREATE, ALTER, DROP | DML: INSERT, UPDATE, DELETE | DQL: SELECT',
    code: `SELECT 'DDL: CREATE/ALTER/DROP' AS family\nUNION ALL SELECT 'DML: INSERT/UPDATE/DELETE'\nUNION ALL SELECT 'DQL: SELECT'\nUNION ALL SELECT 'TCL: COMMIT/ROLLBACK';`,
    output: 'DDL: CREATE/ALTER/DROP\nDML: INSERT/UPDATE/DELETE\nDQL: SELECT\nTCL: COMMIT/ROLLBACK',
    mistake: 'Confusing DELETE (DML, row-by-row, rollbackable) with TRUNCATE (DDL, fast table reset, implicit commit).',
    interviewQ: 'DELETE vs TRUNCATE vs DROP?',
    interviewA: 'DELETE removes filtered rows (logged, rollbackable); TRUNCATE empties all rows rapidly; DROP deletes the entire table structure.',
    exercise: 'Classify 6 SQL commands into DDL, DML, DQL, DCL, or TCL.'
  },
  {
    title: 'CREATE',
    moduleTitle: 'Schema & Data Manipulation',
    difficulty: 'BEGINNER',
    intro: 'CREATE TABLE constructs relational tables with column types, defaults, primary keys, and foreign keys.',
    beginner: 'Define NOT NULL and DEFAULT constraints upfront so bad data never enters the database.',
    theory: 'Adding ENGINE=InnoDB and explicit CONSTRAINT names makes schema migrations and error diagnostics clean.',
    syntax: 'CREATE TABLE table_name (col1 TYPE CONSTRAINTS, ...);',
    code: `CREATE TABLE students (\n  id BIGINT AUTO_INCREMENT PRIMARY KEY,\n  username VARCHAR(50) NOT NULL UNIQUE,\n  xp_points INT NOT NULL DEFAULT 0,\n  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP\n);`,
    output: 'Query OK, 0 rows affected (0.02 sec)',
    mistake: 'Omitting NOT NULL on required columns and handling unexpected NULLs later in Java.',
    interviewQ: 'What does AUTO_INCREMENT do in MySQL?',
    interviewA: 'Automatically generates sequential unique integer primary keys on each inserted row.',
    exercise: 'Write a CREATE TABLE statement for quizzes with a foreign key to topics.'
  },
  {
    title: 'INSERT',
    moduleTitle: 'Schema & Data Manipulation',
    difficulty: 'BEGINNER',
    intro: 'INSERT INTO adds single or batched rows into a table cleanly.',
    beginner: 'Always list explicit column names in INSERT statements so adding new columns later never breaks queries.',
    theory: 'Multi-row batch inserts (`INSERT INTO t (a,b) VALUES (1,2), (3,4)`) reduce network round-trips dramatically compared to single-row loops.',
    syntax: 'INSERT INTO students (username, xp_points) VALUES (\'aanya\', 120);',
    code: `INSERT INTO students (username, xp_points) VALUES\n  ('aanya_dev', 450),\n  ('rohan_java', 320);`,
    output: 'Query OK, 2 rows affected (0.01 sec)',
    mistake: 'Using positional INSERT INTO students VALUES (...) without naming columns.',
    interviewQ: 'How does INSERT ... ON DUPLICATE KEY UPDATE work in MySQL?',
    interviewA: 'It performs an atomic upsert—inserting a new row or updating existing columns if a UNIQUE/PRIMARY key collides.',
    exercise: 'Batch-insert 3 sample courses into a courses table.'
  },
  {
    title: 'UPDATE',
    moduleTitle: 'Schema & Data Manipulation',
    difficulty: 'BEGINNER',
    intro: 'UPDATE modifies existing columns for rows matching a precise WHERE filter.',
    beginner: 'Never run UPDATE without a WHERE clause unless you intentionally want to overwrite every single row!',
    theory: 'Relational updates lock affected InnoDB rows within the active transaction until COMMIT or ROLLBACK.',
    syntax: 'UPDATE users SET xp_points = xp_points + 50 WHERE id = 1;',
    code: `UPDATE students\nSET xp_points = xp_points + 100\nWHERE username = 'aanya_dev';`,
    output: 'Query OK, 1 row affected (0.01 sec)',
    mistake: 'Forgetting WHERE on an UPDATE/DELETE command in production.',
    interviewQ: 'How do you safely verify an UPDATE before running it?',
    interviewA: 'Run a SELECT with the identical WHERE clause first, and execute inside a START TRANSACTION block.',
    exercise: 'Write an UPDATE query promoting users with >= 1000 XP to level 4.'
  },
  {
    title: 'DELETE',
    moduleTitle: 'Schema & Data Manipulation',
    difficulty: 'BEGINNER',
    intro: 'DELETE removes specific rows matching a WHERE condition while respecting foreign key rules.',
    beginner: 'Use soft deletes (is_active = FALSE) for users/records needed for audit history.',
    theory: 'Foreign keys with ON DELETE CASCADE delete child rows automatically; RESTRICT blocks deleting parents with active children.',
    syntax: 'DELETE FROM quiz_attempts WHERE id = 42;',
    code: `DELETE FROM students\nWHERE xp_points = 0 AND created_at < NOW() - INTERVAL 365 DAY;`,
    output: 'Query OK, 0 rows affected (0.01 sec)',
    mistake: 'Running DELETE FROM users without WHERE or breaking foreign key constraints unexpectedly.',
    interviewQ: 'When should you prefer soft delete over physical DELETE?',
    interviewA: 'When financial, audit, or competition leaderboard history must remain intact.',
    exercise: 'Delete expired upcoming competitions older than 30 days.'
  },
  {
    title: 'SELECT',
    moduleTitle: 'Querying & Analytics',
    difficulty: 'BEGINNER',
    intro: 'SELECT retrieves projected columns, computed expressions, and sorted result sets.',
    beginner: 'Select only the columns you actually need instead of SELECT * in production APIs.',
    theory: 'SQL logical execution order differs from written order: FROM/JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> DISTINCT -> ORDER BY -> LIMIT.',
    syntax: 'SELECT id, username, xp_points FROM users LIMIT 10;',
    code: `SELECT username, xp_points, xp_points * 2 AS double_xp_event\nFROM students\nORDER BY xp_points DESC;`,
    output: '+------------+-----------+-----------------+\n| username   | xp_points | double_xp_event |\n+------------+-----------+-----------------+\n| aanya_dev  | 550       | 1100            |\n| rohan_java | 320       | 640             |\n+------------+-----------+-----------------+',
    mistake: 'Using SELECT * in application code, pulling unnecessary large TEXT/JSON columns over the wire.',
    interviewQ: 'What is the logical execution order of a SQL SELECT statement?',
    interviewA: 'FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> DISTINCT -> ORDER BY -> LIMIT.',
    exercise: 'Project username and XP from users excluding password_hash.'
  },
  {
    title: 'WHERE',
    moduleTitle: 'Querying & Analytics',
    difficulty: 'BEGINNER',
    intro: 'WHERE filters individual rows before grouping using comparison, IN, BETWEEN, LIKE, and IS NULL predicates.',
    beginner: 'Always use IS NULL / IS NOT NULL instead of = NULL (NULL never equals anything in SQL!).',
    theory: 'Keep indexed columns unwrapped in WHERE (e.g., avoid YEAR(created_at) = 2026) so MySQL B-Tree indexes remain usable (SARGable predicates).',
    syntax: 'SELECT * FROM competitions WHERE status = \'LIVE\' AND difficulty IN (\'MEDIUM\', \'HARD\');',
    code: `SELECT title, difficulty\nFROM competitions\nWHERE status IN ('UPCOMING', 'LIVE')\n  AND max_participants >= 20;`,
    output: '+---------------------+------------+\n| title               | difficulty |\n+---------------------+------------+\n| Core Java Blitz     | MEDIUM     |\n+---------------------+------------+',
    mistake: 'Writing WHERE deleted_at = NULL (always evaluates to UNKNOWN/false) instead of IS NULL.',
    interviewQ: 'Why does wrapping an indexed column in a function inside WHERE hurt performance?',
    interviewA: 'Non-SARGable expressions prevent MySQL from seeking the B-Tree index, forcing a full table scan.',
    exercise: 'Rewrite WHERE YEAR(created_at) = 2026 into an index-friendly range query.'
  },
  {
    title: 'ORDER BY',
    moduleTitle: 'Querying & Analytics',
    difficulty: 'BEGINNER',
    intro: 'ORDER BY sorts result rows deterministically across multiple tie-breaker columns.',
    beginner: 'BattleZone leaderboards sort by score DESC, correct_count DESC, response_ms ASC.',
    theory: 'Multi-column ORDER BY resolves ties cleanly. Matching an index order eliminates expensive filesort passes.',
    syntax: 'ORDER BY current_score DESC, total_response_ms ASC LIMIT 10;',
    code: `SELECT username, current_score, total_response_ms\nFROM competition_participants\nORDER BY current_score DESC, total_response_ms ASC\nLIMIT 5;`,
    output: '+-----------+---------------+-------------------+\n| username  | current_score | total_response_ms |\n+-----------+---------------+-------------------+\n| aanya_dev | 542           | 6210              |\n+-----------+---------------+-------------------+',
    mistake: 'Assuming a query without ORDER BY always returns rows in insertion order.',
    interviewQ: 'How does LIMIT with OFFSET affect deep pagination performance?',
    interviewA: 'Large OFFSETs still scan and discard skipped rows; keyset/cursor pagination (WHERE id > last_id) stays O(log n).',
    exercise: 'Write the deterministic tie-breaker ORDER BY clause for BattleZone.'
  },
  {
    title: 'GROUP BY',
    moduleTitle: 'Querying & Analytics',
    difficulty: 'INTERMEDIATE',
    intro: 'GROUP BY collapses rows sharing identical key values into summary buckets, filtered afterwards by HAVING.',
    beginner: 'WHERE filters rows BEFORE grouping; HAVING filters aggregated groups AFTER grouping.',
    theory: 'With MySQL ONLY_FULL_GROUP_BY enabled, every non-aggregated SELECT column must appear in GROUP BY.',
    syntax: 'SELECT course_id, COUNT(*) FROM topics GROUP BY course_id HAVING COUNT(*) > 20;',
    code: `SELECT topic_category, COUNT(*) AS total_rooms\nFROM competitions\nGROUP BY topic_category\nHAVING COUNT(*) >= 1;`,
    output: '+----------------+-------------+\n| topic_category | total_rooms |\n+----------------+-------------+\n| Core Java      | 3           |\n+----------------+-------------+',
    mistake: 'Putting aggregate conditions like COUNT(*) > 5 inside WHERE instead of HAVING.',
    interviewQ: 'WHERE vs HAVING?',
    interviewA: 'WHERE filters raw rows before aggregation; HAVING filters summary groups after GROUP BY.',
    exercise: 'Group quiz_attempts by user_id and return users with average score >= 80%.'
  },
  {
    title: 'Aggregate Functions',
    moduleTitle: 'Querying & Analytics',
    difficulty: 'INTERMEDIATE',
    intro: 'Aggregate functions (COUNT, SUM, AVG, MIN, MAX) compute statistical summaries across row sets.',
    beginner: 'COUNT(*) counts all rows including NULLs, whereas COUNT(column) skips NULL values.',
    theory: 'Use COALESCE(SUM(xp), 0) so empty aggregate sets return 0 cleanly instead of NULL.',
    syntax: 'SELECT COUNT(*), AVG(percentage), MAX(score) FROM quiz_attempts;',
    code: `SELECT COUNT(*) AS attempts,\n       ROUND(AVG(percentage), 2) AS avg_pct,\n       MAX(score) AS best_score\nFROM quiz_attempts;`,
    output: '+----------+---------+------------+\n| attempts | avg_pct | best_score |\n+----------+---------+------------+\n| 24       | 84.50   | 500        |\n+----------+---------+------------+',
    mistake: 'Forgetting that AVG(col) ignores NULL rows rather than treating them as 0.',
    interviewQ: 'Difference between COUNT(*) and COUNT(col)?',
    interviewA: 'COUNT(*) counts every row in the group; COUNT(col) counts only rows where col is NOT NULL.',
    exercise: 'Calculate total XP earned per user using SUM and COALESCE.'
  },
  {
    title: 'Joins',
    moduleTitle: 'Relational Joins & Subqueries',
    difficulty: 'INTERMEDIATE',
    intro: 'JOINs combine normalized tables in real time using INNER, LEFT, RIGHT, and SELF joins.',
    beginner: 'Use INNER JOIN when both sides must match; use LEFT JOIN to keep all left rows even when right matches are missing.',
    theory: 'Ensure join foreign key columns are indexed so MySQL executes fast Nested-Loop / Hash Joins without full table scans.',
    syntax: 'SELECT u.username, r.name FROM users u INNER JOIN roles r ON u.role_id = r.id;',
    code: `SELECT u.username, COUNT(sp.id) AS completed_topics\nFROM users u\nLEFT JOIN student_progress sp ON sp.user_id = u.id AND sp.completed = TRUE\nGROUP BY u.id, u.username;`,
    output: '+------------+------------------+\n| username   | completed_topics |\n+------------+------------------+\n| aanya_dev  | 14               |\n| new_coder  | 0                |\n+------------+------------------+',
    mistake: 'Filtering a LEFT JOIN right-table column in WHERE instead of ON (accidentally turns LEFT JOIN into INNER JOIN!).',
    interviewQ: 'Why did putting AND sp.completed = TRUE in ON preserve new_coder with 0?',
    interviewA: 'Because ON evaluates during the join match, whereas a WHERE filter runs afterwards and discards NULL-padded rows.',
    exercise: 'Join competitions, competition_results, and users to display a podium summary.'
  },
  {
    title: 'Subqueries',
    moduleTitle: 'Relational Joins & Subqueries',
    difficulty: 'INTERMEDIATE',
    intro: 'Subqueries and CTEs (WITH) nest intermediate query results inside SELECT, FROM, or WHERE clauses.',
    beginner: 'Use EXISTS for fast semi-joins and CTEs (WITH ...) for readable multi-step analytics.',
    theory: 'Correlated subqueries execute once per outer row; rewriting them as JOINs or CTEs often accelerates execution dramatically.',
    syntax: 'WITH ranked AS (SELECT user_id, SUM(xp_amount) total FROM xp_transactions GROUP BY user_id)\nSELECT * FROM ranked WHERE total > 500;',
    code: `SELECT username, xp_points\nFROM users\nWHERE xp_points > (SELECT AVG(xp_points) FROM users);`,
    output: '+-----------+-----------+\n| username  | xp_points |\n+-----------+-----------+\n| aanya_dev | 1450      |\n+-----------+-----------+',
    mistake: 'Using NOT IN (subquery) when the subquery might return NULL (NOT IN with NULL returns 0 rows!).',
    interviewQ: 'EXISTS vs IN for subqueries?',
    interviewA: 'EXISTS short-circuits on the first matching row and handles NULLs safely without returning empty sets.',
    exercise: 'Find all topics that have zero quiz attempts yet using NOT EXISTS.'
  },
  {
    title: 'Primary Key',
    moduleTitle: 'Integrity & Optimization',
    difficulty: 'BEGINNER',
    intro: 'A Primary Key uniquely identifies every row in a table, cannot be NULL, and forms InnoDB’s clustered index.',
    beginner: 'Use surrogate BIGINT AUTO_INCREMENT primary keys for internal joins and public slugs/UUIDs when needed.',
    theory: 'In MySQL InnoDB, table data itself is stored inside the Primary Key B-Tree (Clustered Index), making PK lookups single-tree seeks.',
    syntax: 'id BIGINT AUTO_INCREMENT PRIMARY KEY',
    code: `ALTER TABLE certificates ADD PRIMARY KEY (id);`,
    output: 'Query OK, 0 rows affected (0.02 sec)',
    mistake: 'Using mutable user emails or usernames as primary keys referenced by dozens of foreign keys.',
    interviewQ: 'Can a table have multiple PRIMARY KEYs?',
    interviewA: 'No—a table has one PRIMARY KEY (though it can be composite across multiple columns) and can have many UNIQUE keys.',
    exercise: 'Explain why InnoDB favors monotonically increasing BIGINT primary keys.'
  },
  {
    title: 'Foreign Key',
    moduleTitle: 'Integrity & Optimization',
    difficulty: 'BEGINNER',
    intro: 'Foreign keys enforce referential integrity so child records cannot point to non-existent parent rows.',
    beginner: 'Link child tables (like quiz_attempts.user_id) to parent primary keys (users.id).',
    theory: 'MySQL indexes foreign key columns automatically on the child table and enforces ON DELETE CASCADE/RESTRICT/SET NULL policies.',
    syntax: 'CONSTRAINT fk_attempts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE',
    code: `ALTER TABLE discussion_comments\n  ADD CONSTRAINT fk_comment_post\n  FOREIGN KEY (post_id) REFERENCES discussion_posts(id)\n  ON DELETE CASCADE;`,
    output: 'Query OK, 0 rows affected (0.02 sec)',
    mistake: 'Allowing orphaned child rows by omitting foreign key constraints.',
    interviewQ: 'ON DELETE CASCADE vs ON DELETE SET NULL?',
    interviewA: 'CASCADE deletes dependent children automatically; SET NULL preserves child history while clearing the parent link.',
    exercise: 'List 3 foreign keys in the JavaMastery schema and their delete behaviors.'
  },
  {
    title: 'Constraints',
    moduleTitle: 'Integrity & Optimization',
    difficulty: 'BEGINNER',
    intro: 'Constraints (NOT NULL, UNIQUE, CHECK, DEFAULT, PK, FK) guarantee valid business invariants directly inside MySQL.',
    beginner: 'Unique composite constraints prevent duplicate competition submissions at the database level.',
    theory: 'Even if concurrent requests race in Java, UNIQUE KEY uk_cs_unique (competition_id, user_id, question_id) blocks double scoring atomically.',
    syntax: 'CONSTRAINT chk_xp CHECK (xp_points >= 0), UNIQUE KEY uk_comp_user (competition_id, user_id)',
    code: `ALTER TABLE competition_submissions\n  ADD CONSTRAINT uk_one_answer_per_question\n  UNIQUE (competition_id, user_id, question_id);`,
    output: 'Query OK, 0 rows affected (0.02 sec)',
    mistake: 'Relying solely on application if-checks instead of database UNIQUE constraints for concurrency safety.',
    interviewQ: 'How does UNIQUE differ from PRIMARY KEY?',
    interviewA: 'A table can have multiple UNIQUE constraints and they permit NULL values, whereas PRIMARY KEY is single and strictly NOT NULL.',
    exercise: 'Add a CHECK constraint ensuring passing_percentage is between 1 and 100.'
  },
  {
    title: 'Views',
    moduleTitle: 'Database Objects & Performance',
    difficulty: 'INTERMEDIATE',
    intro: 'Views are saved virtual tables encapsulating complex joins or restricted column projections cleanly.',
    beginner: 'Create a public leaderboard view that exposes usernames and XP while hiding email and password_hash.',
    theory: 'Standard views execute underlying queries dynamically; they improve security isolation and simplify recurring analytics.',
    syntax: 'CREATE OR REPLACE VIEW v_public_leaderboard AS SELECT username, xp_points, current_level FROM users ORDER BY xp_points DESC;',
    code: `CREATE OR REPLACE VIEW v_public_leaderboard AS\nSELECT username, full_name, xp_points, current_level, streak_days\nFROM users\nWHERE is_active = TRUE\nORDER BY xp_points DESC;`,
    output: 'Query OK, 0 rows affected (0.01 sec)',
    mistake: 'Stacking views on top of views deeply, obscuring slow underlying joins.',
    interviewQ: 'Does a standard SQL View store physical data on disk?',
    interviewA: 'No—a regular view stores only the SQL definition and runs dynamically when queried.',
    exercise: 'Query v_public_leaderboard for the top 10 active learners.'
  },
  {
    title: 'Indexes',
    moduleTitle: 'Database Objects & Performance',
    difficulty: 'ADVANCED',
    intro: 'B-Tree indexes accelerate SELECT/WHERE/ORDER BY lookups from O(N) full scans down to O(log N) seeks.',
    beginner: 'Index columns used frequently in WHERE, JOIN, and ORDER BY—but avoid over-indexing write-heavy tables.',
    theory: 'Composite indexes obey the Leftmost Prefix Rule: INDEX(a, b, c) accelerates queries on (a), (a,b), and (a,b,c), not (b) alone. EXPLAIN reveals index usage.',
    syntax: 'CREATE INDEX idx_users_xp ON users (xp_points DESC);\nEXPLAIN SELECT * FROM users WHERE email = \'a@b.com\';',
    code: `CREATE INDEX idx_post_category_created\n  ON discussion_posts (category, created_at DESC);\nEXPLAIN SELECT id, title FROM discussion_posts WHERE category = 'Q&A' ORDER BY created_at DESC;`,
    output: 'type: ref | key: idx_post_category_created | rows: 12 | Extra: Using index condition',
    mistake: 'Creating redundant single-column indexes on every column, slowing down INSERT/UPDATE writes.',
    interviewQ: 'What is the Leftmost Prefix Rule in composite indexes?',
    interviewA: 'A multi-column B-Tree index (col1, col2) can satisfy lookups filtering col1 or (col1, col2), but not col2 by itself.',
    exercise: 'Run EXPLAIN on a query filtering by category and sorting by created_at.'
  },
  {
    title: 'Stored Procedures',
    moduleTitle: 'Database Objects & Performance',
    difficulty: 'ADVANCED',
    intro: 'Stored Procedures encapsulate multi-step parameterized SQL workflows compiled directly inside the MySQL server.',
    beginner: 'Use DELIMITER // when defining BEGIN ... END procedure blocks in MySQL.',
    theory: 'Useful for batch nightly rollups or database-local administrative routines, while core business logic typically lives in Spring Boot services for versioned testing.',
    syntax: 'DELIMITER //\nCREATE PROCEDURE AwardDailyBonus(IN uid BIGINT) BEGIN ... END //\nDELIMITER ;',
    code: `DELIMITER //\nCREATE PROCEDURE GetUserRank(IN target_id BIGINT)\nBEGIN\n  SELECT COUNT(*) + 1 AS current_rank\n  FROM users\n  WHERE xp_points > (SELECT xp_points FROM users WHERE id = target_id);\nEND //\nDELIMITER ;`,
    output: 'Query OK, 0 rows affected (0.01 sec)',
    mistake: 'Hiding critical application business rules in unversioned stored procedures instead of tested Java services.',
    interviewQ: 'Stored Procedure vs Function in MySQL?',
    interviewA: 'Functions return a single value and can be used inside SELECT expressions; Procedures are invoked via CALL and support OUT params and transactions.',
    exercise: 'Write a stored procedure returning total completed topics for a user_id.'
  },
  {
    title: 'Triggers',
    moduleTitle: 'Database Objects & Performance',
    difficulty: 'ADVANCED',
    intro: 'Triggers execute SQL automatically BEFORE or AFTER INSERT, UPDATE, or DELETE events on a table.',
    beginner: 'Use NEW.col and OLD.col inside row-level triggers to inspect incoming or previous column values.',
    theory: 'Triggers are handy for immutable audit logs, though overuse makes application behavior invisible and hard to debug.',
    syntax: 'CREATE TRIGGER trg_audit AFTER UPDATE ON users FOR EACH ROW BEGIN ... END;',
    code: `CREATE TRIGGER trg_increment_likes\nAFTER INSERT ON discussion_likes\nFOR EACH ROW\nUPDATE discussion_posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;`,
    output: 'Query OK, 0 rows affected (0.01 sec)',
    mistake: 'Creating recursive triggers that update the same table infinitely.',
    interviewQ: 'What are OLD and NEW keywords in MySQL triggers?',
    interviewA: 'OLD accesses column values prior to UPDATE/DELETE; NEW accesses incoming values on INSERT/UPDATE.',
    exercise: 'Write the matching AFTER DELETE trigger to decrement likes_count.'
  },
  {
    title: 'Transactions',
    moduleTitle: 'Reliability & Schema Design',
    difficulty: 'ADVANCED',
    intro: 'Transactions group multiple SQL mutations into an all-or-nothing ACID unit controlled by COMMIT and ROLLBACK.',
    beginner: 'In Spring Boot, annotate service methods with @Transactional so any RuntimeException rolls back all DB writes automatically.',
    theory: 'SQL defines 4 isolation levels: READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ (MySQL InnoDB default), and SERIALIZABLE, balancing dirty/non-repeatable/phantom reads against concurrency.',
    syntax: 'START TRANSACTION;\nUPDATE wallets SET balance = balance - 100 WHERE id = 1;\nUPDATE wallets SET balance = balance + 100 WHERE id = 2;\nCOMMIT;',
    code: `START TRANSACTION;\nINSERT INTO xp_transactions (user_id, source_type, source_id, xp_amount, description)\n  VALUES (1, 'QUIZ_PASS', '10', 75, 'Passed Joins Quiz');\nUPDATE users SET xp_points = xp_points + 75 WHERE id = 1;\nCOMMIT;`,
    output: 'Query OK, 0 rows affected (0.01 sec)',
    mistake: 'Letting a partial transfer commit debit without credit when an exception occurs mid-operation.',
    interviewQ: 'What is the default transaction isolation level in MySQL InnoDB?',
    interviewA: 'REPEATABLE READ, using MVCC snapshots and gap locks to avoid dirty and non-repeatable reads.',
    exercise: 'Demonstrate a ROLLBACK reverting an accidental UPDATE inside START TRANSACTION.'
  },
  {
    title: 'Normalization',
    moduleTitle: 'Reliability & Schema Design',
    difficulty: 'INTERMEDIATE',
    intro: 'Normalization (1NF, 2NF, 3NF, BCNF) eliminates update, insert, and delete anomalies by structuring functional dependencies cleanly.',
    beginner: '1NF: atomic values; 2NF: no partial dependency on composite key; 3NF: no transitive non-key dependencies.',
    theory: 'Normalized schemas ensure each fact lives in exactly one place (e.g., course title lives in courses, not duplicated in every topic row). Controlled denormalization (e.g., likes_count cache) is added selectively for read speed.',
    syntax: '-- 1NF (Atomic) -> 2NF (Full Key Dep) -> 3NF (No Transitive Dep)',
    code: `-- Normalized 3NF split:\n-- courses(id, title) <- topics(id, course_id, title)\n-- Instead of storing course_title repeatedly on every topic row.`,
    output: '3NF Schema verified: Zero insertion, update, or deletion anomalies.',
    mistake: 'Storing repeating groups (tag1, tag2, tag3) or duplicating user_email across 10 child tables.',
    interviewQ: 'What is the difference between 2NF and 3NF?',
    interviewA: '2NF removes partial dependencies on part of a composite PK; 3NF removes transitive dependencies between non-key columns.',
    exercise: 'Normalize an unnormalized Invoice(order_id, customer_name, customer_email, item1, item2) table into 3NF.'
  }
];

function toSlug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function buildSqlLineNotes(spec: SqlSpec): { line: string; meaning: string }[] {
  const lines = spec.code.split('\n').map((l) => l.trim()).filter(Boolean);
  const notes: { line: string; meaning: string }[] = [
    { line: lines[0] || spec.syntax.split('\n')[0], meaning: spec.beginner },
  ];
  if (lines[1]) {
    notes.push({ line: lines[1], meaning: `Refines the columns, conditions, or bindings for ${spec.title}.` });
  }
  if (lines[2]) {
    notes.push({ line: lines[2], meaning: 'Applies relational filtering, grouping, sorting, or constraints.' });
  }
  return notes;
}

export const SQL_TOPICS: TopicItem[] = SQL_SPECS.map((spec, idx) => ({
  id: `sql-${idx + 1}`,
  courseSlug: 'sql',
  chapterNumber: idx + 1,
  moduleTitle: spec.moduleTitle,
  slug: toSlug(spec.title),
  title: spec.title,
  difficulty: spec.difficulty,
  estimatedMinutes: 14 + (idx % 3) * 4,
  xpReward: spec.difficulty === 'BEGINNER' ? 50 : spec.difficulty === 'INTERMEDIATE' ? 75 : 100,
  introduction: spec.intro,
  beginnerExplanation: spec.beginner,
  detailedTheory: spec.theory,
  realWorldExample: 'Used across all 27 tables in JavaMastery’s production MySQL schema.',
  syntax: spec.syntax,
  codeExample: spec.code,
  codeLanguage: 'sql',
  expectedOutput: spec.output,
  lineByLine: buildSqlLineNotes(spec),
  commonMistakes: [spec.mistake],
  interviewQuestions: [{ question: spec.interviewQ, answer: spec.interviewA }],
  practiceExercises: [spec.exercise],
}));
