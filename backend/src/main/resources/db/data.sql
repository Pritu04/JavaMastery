USE javamastery;

INSERT INTO roles (name, description) VALUES
('ROLE_STUDENT', 'Standard learner account with access to courses, quizzes, projects, community, and BattleZone'),
('ROLE_ADMIN', 'Platform administrator with tutorial, question, competition, and user management privileges');

INSERT INTO courses (slug, title, subtitle, description, difficulty, display_order) VALUES
('core-java', 'Core Java', 'Fundamentals, OOP, Collections & Java 8+', 'Master Java from JVM internals and OOP design to Streams, Lambdas, and Multithreading.', 'BEGINNER', 1),
('advanced-java', 'Advanced Java', 'JDBC, Servlets, Hibernate & Spring Boot', 'Build enterprise backend systems with Spring Boot, Spring Data JPA, Spring Security, and JWT.', 'INTERMEDIATE', 2),
('sql', 'SQL & Relational DB', 'MySQL, Joins, Indexes & Transactions', 'Design normalized relational schemas and write fast analytical and transactional SQL queries.', 'BEGINNER', 3),
('react-js', 'React JS', 'Modern UI, Hooks, Router & Spring Integration', 'Develop responsive component-driven interfaces wired to Spring Boot REST APIs.', 'INTERMEDIATE', 4);

INSERT INTO achievements (code, title, description, xp_bonus, tier) VALUES
('FIRST_CODE', 'First Code', 'Completed your very first JavaMastery topic.', 50, 'BRONZE'),
('JAVA_ROOKIE', 'Java Rookie', 'Completed 5 Core Java fundamentals topics.', 100, 'BRONZE'),
('BUG_HUNTER', 'Bug Hunter', 'Scored 100% on a Hard difficulty topic quiz.', 150, 'SILVER'),
('QUIZ_MASTER', 'Quiz Master', 'Passed 10 topic-wise assessments.', 250, 'GOLD'),
('SEVEN_DAY_STREAK', 'Seven Day Streak', 'Maintained active learning across 7 consecutive days.', 300, 'GOLD'),
('CODE_WARRIOR', 'Code Warrior', 'Reached Level 4 through consistent practice.', 200, 'SILVER'),
('FULL_STACK_HERO', 'Full Stack Hero', 'Completed all steps of an industry DevSpace project.', 500, 'PLATINUM'),
('COMPETITION_CHAMPION', 'Competition Champion', 'Finished 1st place in a live BattleZone arena match.', 500, 'PLATINUM');
