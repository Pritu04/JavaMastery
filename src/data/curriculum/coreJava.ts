import type { TopicItem } from '../../types/domain.ts';
import { buildCompleteCodeLineNotes } from '../../utils/detailedNotes.ts';

interface CoreTopicSpec {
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
  lines: { line: string; meaning: string }[];
  mistakes: string[];
  interview: { question: string; answer: string }[];
  exercises: string[];
}

const CORE_SPECS: CoreTopicSpec[] = [
  {
    title: 'Introduction to Java',
    moduleTitle: 'Foundations & Environment',
    difficulty: 'BEGINNER',
    intro: 'Java is a strongly typed, object-oriented programming language powering enterprise backends, Android apps, and high-throughput microservices.',
    beginner: 'Write Java code once, compile it to bytecode (.class), and run that bytecode on any OS that has a Java Virtual Machine (JVM).',
    theory: 'Created by James Gosling at Sun Microsystems in 1995, Java eliminates manual pointer arithmetic and manages heap memory automatically through Garbage Collection. Source code (.java) is compiled by javac into platform-independent bytecode (.class), which the JVM executes via an interpreter and Just-In-Time (JIT) compiler.',
    realWorld: 'Payment gateways like Stripe integrations, Netflix backend microservices, and banking ledgers rely on Java for predictable concurrency and type safety.',
    syntax: 'public class ClassName {\n    public static void main(String[] args) {\n        // Statements\n    }\n}',
    code: `public class IntroductionDemo {
    public static void main(String[] args) {
        String platform = "Java 21 LTS";
        int releaseYear = 1995;
        System.out.println("Welcome to " + platform + " (since " + releaseYear + ")");
    }
}`,
    output: 'Welcome to Java 21 LTS (since 1995)',
    lines: [
      { line: 'public class IntroductionDemo', meaning: 'Declares a public class whose name matches IntroductionDemo.java.' },
      { line: 'public static void main(String[] args)', meaning: 'JVM entry point invoked when running the program.' },
      { line: 'System.out.println(...)', meaning: 'Prints formatted text followed by a newline to standard output.' }
    ],
    mistakes: ['Naming the file differently from the public class name.', 'Forgetting semicolons at the end of statements.'],
    interview: [
      { question: 'Why is Java called platform-independent?', answer: 'javac compiles source code into standard bytecode, which any platform-specific JVM can execute without recompilation.' },
      { question: 'What is the role of the JIT compiler?', answer: 'The Just-In-Time compiler converts frequently executed bytecode hot-spots directly into native machine instructions at runtime.' }
    ],
    exercises: ['Print your full name, target role, and graduation year using System.out.println.', 'Compile and inspect the generated .class file using javac and javap -c.']
  },
  {
    title: 'Features of Java',
    moduleTitle: 'Foundations & Environment',
    difficulty: 'BEGINNER',
    intro: 'Java combines simplicity, strict OOP principles, security sandboxes, portability, and native multithreading support.',
    beginner: 'Java removes dangerous C/C++ pitfalls like raw pointers while keeping C-family syntax familiarity.',
    theory: 'Key buzzwords define Java: Simple, Object-Oriented, Portable, Platform Independent, Secured, Robust, Architecture Neutral, Dynamic, High Performance (JIT), Multithreaded, and Distributed.',
    realWorld: 'High-load ticketing systems use Java multithreading and automatic memory safety to handle thousands of concurrent seat reservations without segfaults.',
    syntax: '// Buzzwords: WORA (Write Once, Run Anywhere), Automatic GC, Strong Typing',
    code: `public class JavaFeaturesDemo {
    public static void main(String[] args) {
        Runtime rt = Runtime.getRuntime();
        System.out.println("Available CPU Cores: " + rt.availableProcessors());
        System.out.println("Max JVM Heap (MB): " + (rt.maxMemory() / (1024 * 1024)));
    }
}`,
    output: 'Available CPU Cores: 8\nMax JVM Heap (MB): 4096',
    lines: [
      { line: 'Runtime.getRuntime()', meaning: 'Returns the runtime object associated with the current JVM process.' },
      { line: 'rt.availableProcessors()', meaning: 'Queries OS processor count available for thread scheduling.' }
    ],
    mistakes: ['Assuming Java is 100% pure OOP (primitive types like int and boolean are non-objects for speed).'],
    interview: [
      { question: 'What makes Java robust?', answer: 'Strong compile-time type checking, automatic garbage collection, and structured exception handling.' }
    ],
    exercises: ['Write a program that prints JVM version via System.getProperty("java.version") and OS name.']
  },
  {
    title: 'JDK, JRE and JVM',
    moduleTitle: 'Foundations & Environment',
    difficulty: 'BEGINNER',
    intro: 'Understanding the layered Java runtime architecture separates developers who merely write syntax from engineers who debug production systems.',
    beginner: 'JVM executes bytecode, JRE provides libraries + JVM to run apps, and JDK adds javac, debugger, and build tools to develop apps.',
    theory: 'Inside the JVM sit three subsystems: ClassLoader (Loading, Linking, Initialization), Runtime Data Areas (Method Area, Heap, Stack, PC Register, Native Stack), and Execution Engine (Interpreter, JIT Compiler, Garbage Collector).',
    realWorld: 'Docker production images often ship a minimal JRE built with jlink to keep container sizes under 80MB while local developer machines install the full JDK.',
    syntax: 'JDK = JRE + Development Tools (javac, jdb, jar)\nJRE = JVM + Standard Class Libraries (java.lang, java.util)',
    code: `public class RuntimeInspector {
    public static void main(String[] args) {
        System.out.println("JVM Vendor: " + System.getProperty("java.vm.vendor"));
        System.out.println("JVM Name: " + System.getProperty("java.vm.name"));
        System.out.println("ClassLoader: " + RuntimeInspector.class.getClassLoader());
    }
}`,
    output: 'JVM Vendor: Eclipse Adoptium\nJVM Name: OpenJDK 64-Bit Server VM\nClassLoader: jdk.internal.loader.ClassLoaders$AppClassLoader@2f2c9b19',
    lines: [
      { line: 'RuntimeInspector.class.getClassLoader()', meaning: 'Inspects the Application ClassLoader that loaded this compiled class into the JVM.' }
    ],
    mistakes: ['Confusing JVM (the abstract specification & execution engine) with JDK (the developer kit).'],
    interview: [
      { question: 'Where are objects and local variables stored in the JVM?', answer: 'Objects live on the shared Heap; local primitive variables and object references live in per-thread Stack frames.' }
    ],
    exercises: ['Check which ClassLoader loads String.class vs your own class (hint: Bootstrap ClassLoader prints null).']
  },
  {
    title: 'Java Installation',
    moduleTitle: 'Foundations & Environment',
    difficulty: 'BEGINNER',
    intro: 'Setting up Java 21 LTS cleanly with JAVA_HOME and PATH prepares your workstation for Maven and Spring Boot.',
    beginner: 'Install Eclipse Temurin JDK 21, point JAVA_HOME to the install folder, and verify with java -version and javac -version.',
    theory: 'Build tools like Maven and Gradle read the JAVA_HOME environment variable rather than guessing paths. Adding %JAVA_HOME%\\bin (Windows) or $JAVA_HOME/bin (macOS/Linux) to PATH exposes javac and jshell globally.',
    realWorld: 'CI/CD pipelines on GitHub Actions pin exact JDK 21 distributions using actions/setup-java so local builds match production.',
    syntax: 'export JAVA_HOME=/usr/lib/jvm/temurin-21-jdk\nexport PATH=$JAVA_HOME/bin:$PATH\njava -version',
    code: `public class EnvironmentCheck {
    public static void main(String[] args) {
        System.out.println("Java Version: " + System.getProperty("java.version"));
        System.out.println("Java Home: " + System.getProperty("java.home"));
    }
}`,
    output: 'Java Version: 21.0.5\nJava Home: /opt/java/temurin-21',
    lines: [
      { line: 'System.getProperty("java.home")', meaning: 'Reads the installation root currently executing the process.' }
    ],
    mistakes: ['Setting PATH to JRE instead of JDK, causing "javac: command not found".'],
    interview: [
      { question: 'What is JShell?', answer: 'An interactive REPL introduced in Java 9 for testing Java expressions without writing boilerplate classes.' }
    ],
    exercises: ['Launch jshell in your terminal and evaluate 10 * 25 and String.join("-", "Java", "21").']
  },
  {
    title: 'First Java Program',
    moduleTitle: 'Foundations & Environment',
    difficulty: 'BEGINNER',
    intro: 'Every Java application begins at a public static void main method inside a named class.',
    beginner: 'Save your file as HelloArena.java, run javac HelloArena.java, then execute java HelloArena.',
    theory: 'main is public so the JVM can access it from outside the package, static so the JVM invokes it without instantiating the class, void because it returns no value to the OS directly, and String[] args captures CLI arguments.',
    realWorld: 'Spring Boot applications start with SpringApplication.run(Application.class, args) inside main().',
    syntax: 'javac FileName.java\njava FileName arg1 arg2',
    code: `public class HelloArena {
    public static void main(String[] args) {
        String coder = args.length > 0 ? args[0] : "Developer";
        System.out.println("Hello, " + coder + "! Ready to compile.");
    }
}`,
    output: 'Hello, Developer! Ready to compile.',
    lines: [
      { line: 'args.length > 0 ? args[0] : "Developer"', meaning: 'Reads the first CLI argument safely if provided, otherwise falls back to "Developer".' }
    ],
    mistakes: ['Running java HelloArena.class instead of java HelloArena (no .class extension).'],
    interview: [
      { question: 'Can we overload the main method in Java?', answer: 'Yes, you can have multiple main methods with different parameters, though the JVM only invokes public static void main(String[] args).' }
    ],
    exercises: ['Pass two command-line numbers to main, parse them with Integer.parseInt, and print their sum.']
  },
  {
    title: 'Variables',
    moduleTitle: 'Syntax & Memory Basics',
    difficulty: 'BEGINNER',
    intro: 'Variables are named memory containers storing values with local, instance, or static scope.',
    beginner: 'Declare variables with a type and name: int score = 100; Local variables must be initialized before reading.',
    theory: 'Java classifies variables into three scopes: Local variables (inside methods, stored on the Stack, no default value), Instance variables (inside a class outside methods, stored on the Heap per object), and Static variables (shared across all instances in the Method Area).',
    realWorld: 'An e-commerce CartItem uses instance variables for quantity and price, while a taxRate constant can be static final.',
    syntax: 'dataType variableName = initialValue;\nfinal double PI = 3.14159;',
    code: `public class VariableScopes {
    static int totalUsers = 120;      // Static variable
    String badge = "Java Explorer";   // Instance variable

    public static void main(String[] args) {
        int sessionXp = 75;           // Local variable
        VariableScopes user = new VariableScopes();
        System.out.println(user.badge + " | XP: " + sessionXp + " | Users: " + totalUsers);
    }
}`,
    output: 'Java Explorer | XP: 75 | Users: 120',
    lines: [
      { line: 'static int totalUsers = 120;', meaning: 'Shared across every instance of VariableScopes.' },
      { line: 'int sessionXp = 75;', meaning: 'Exists only during execution of main().' }
    ],
    mistakes: ['Reading an uninitialized local variable (compile-time error).', 'Shadowing instance fields unintentionally without using this.'],
    interview: [
      { question: 'What is the difference between instance and static variables?', answer: 'Instance variables belong to each object on the Heap; static variables belong to the class itself and are shared by all instances.' }
    ],
    exercises: ['Create a StudentScore class with a static passingScore = 40 and instance marks, then verify pass status.']
  },
  {
    title: 'Data Types',
    moduleTitle: 'Syntax & Memory Basics',
    difficulty: 'BEGINNER',
    intro: 'Java enforces 8 primitive data types for high-speed numeric/boolean storage alongside reference types for objects.',
    beginner: 'Use int for whole numbers, long for huge IDs (suffix L), double for decimals, boolean for true/false, and String for text.',
    theory: 'Primitive sizes are platform-independent: byte (1B), short (2B), int (4B), long (8B), float (4B), double (8B), char (2B UTF-16), boolean (JVM-dependent). Reference variables hold pointers to Heap objects.',
    realWorld: 'Use BigDecimal instead of double for currency calculations in banking apps to avoid IEEE-754 floating-point rounding drift.',
    syntax: 'int count = 42;\nlong userId = 9_876_543_210L;\ndouble price = 49.99;\nboolean active = true;',
    code: `public class DataTypesDemo {
    public static void main(String[] args) {
        byte level = 8;
        long requestsPerDay = 2_500_000_000L;
        double accuracy = 96.75;
        char grade = 'A';
        boolean verified = true;
        System.out.printf("Level %d | Req: %d | Accuracy: %.2f%% | Grade: %c | Verified: %b%n",
                level, requestsPerDay, accuracy, grade, verified);
    }
}`,
    output: 'Level 8 | Req: 2500000000 | Accuracy: 96.75% | Grade: A | Verified: true',
    lines: [
      { line: '2_500_000_000L', meaning: 'Underscores improve readability; L suffix marks a 64-bit long literal.' },
      { line: 'System.out.printf(...)', meaning: 'Formats typed values cleanly without string concatenation.' }
    ],
    mistakes: ['Assigning a float literal without f suffix (float f = 3.14; fails because 3.14 is double).', 'Using == on float/double without tolerance.'],
    interview: [
      { question: 'Why is char 2 bytes in Java instead of 1 byte like C?', answer: 'Java uses UTF-16 encoding to represent international Unicode characters natively.' }
    ],
    exercises: ['Compute the area of a circle and test integer overflow by adding 1 to Integer.MAX_VALUE.']
  },
  {
    title: 'Type Casting',
    moduleTitle: 'Syntax & Memory Basics',
    difficulty: 'BEGINNER',
    intro: 'Type casting converts values between compatible primitive or reference types safely or explicitly.',
    beginner: 'Widening (int -> double) happens automatically. Narrowing (double -> int) requires an explicit cast like (int) value.',
    theory: 'Implicit widening follows byte -> short -> int -> long -> float -> double without data loss. Explicit narrowing risks truncation or overflow. For objects, upcasting is automatic while downcasting requires instanceof verification.',
    realWorld: 'Calculating percentage scores from integer quiz counts requires casting at least one operand to double before division.',
    syntax: 'int total = 10, correct = 7;\ndouble pct = ((double) correct / total) * 100;',
    code: `public class TypeCastingDemo {
    public static void main(String[] args) {
        int correct = 17;
        int total = 20;
        double accuracy = ((double) correct / total) * 100;
        int rounded = (int) Math.round(accuracy);
        System.out.println("Exact: " + accuracy + "% | Rounded: " + rounded + "%");
    }
}`,
    output: 'Exact: 85.0% | Rounded: 85%',
    lines: [
      { line: '(double) correct / total', meaning: 'Prevents integer division (17 / 20 == 0) by promoting correct to double.' }
    ],
    mistakes: ['Dividing two ints (17 / 20) and storing into double, which yields 0.0 instead of 0.85.'],
    interview: [
      { question: 'What happens on ClassCastException?', answer: 'It occurs at runtime when downcasting an object reference to an incompatible subclass type.' }
    ],
    exercises: ['Convert a char like \'A\' to its ASCII int value and cast back to char for \'B\'.']
  },
  {
    title: 'Operators',
    moduleTitle: 'Syntax & Memory Basics',
    difficulty: 'BEGINNER',
    intro: 'Operators compute arithmetic, bitwise masks, relational comparisons, and short-circuit boolean logic.',
    beginner: 'Use && and || for short-circuit boolean checks, == for primitives, and .equals() for String or object equality.',
    theory: 'Java evaluates expressions by strict operator precedence. Short-circuit operators (&&, ||) skip evaluating the right operand once the result is guaranteed, protecting against NullPointerException.',
    realWorld: 'Checking user != null && user.isActive() relies on short-circuiting so user.isActive() never runs on null.',
    syntax: 'boolean canEnter = (age >= 18) && (hasTicket || isAdmin);',
    code: `public class OperatorsDemo {
    public static void main(String[] args) {
        int xp = 120;
        xp += 30;
        boolean bonusEligible = (xp >= 150) && (xp % 10 == 0);
        String tier = bonusEligible ? "Gold Boost" : "Standard";
        System.out.println("XP: " + xp + " | Tier: " + tier);
    }
}`,
    output: 'XP: 150 | Tier: Gold Boost',
    lines: [
      { line: 'xp += 30;', meaning: 'Compound assignment adding 30 and storing back into xp.' },
      { line: 'bonusEligible ? "Gold Boost" : "Standard"', meaning: 'Ternary conditional expression returning a String.' }
    ],
    mistakes: ['Using = (assignment) instead of == (comparison) or comparing Strings with ==.'],
    interview: [
      { question: 'Difference between & and &&?', answer: '&& is logical short-circuit AND (skips RHS if LHS is false); & evaluates both sides and also acts as bitwise AND.' }
    ],
    exercises: ['Write a bitwise check using (num & 1) == 0 to determine whether a number is even or odd.']
  },
  {
    title: 'Conditional Statements',
    moduleTitle: 'Control Flow',
    difficulty: 'BEGINNER',
    intro: 'Control execution paths cleanly using if-else chains and modern Java 21 switch expressions.',
    beginner: 'Use if/else for ranges and complex boolean conditions; use switch expressions (->) for clean value matching.',
    theory: 'Modern Java switch expressions eliminate accidental fall-through bugs and return values directly using arrow labels and yield blocks. Java 21 also supports pattern matching in switch.',
    realWorld: 'Assigning competition medals or calculating shipping fees based on order tier uses switch expressions cleanly.',
    syntax: 'String medal = switch (rank) {\n    case 1 -> "Gold";\n    case 2 -> "Silver";\n    default -> "Participant";\n};',
    code: `public class ConditionalDemo {
    public static void main(String[] args) {
        int rank = 1;
        String reward = switch (rank) {
            case 1 -> "Champion Trophy + 250 XP";
            case 2 -> "Runner Up + 150 XP";
            case 3 -> "Podium Finish + 100 XP";
            default -> "Completion + 60 XP";
        };
        System.out.println("Rank #" + rank + ": " + reward);
    }
}`,
    output: 'Rank #1: Champion Trophy + 250 XP',
    lines: [
      { line: 'case 1 -> ...', meaning: 'Switch expression arrow label prevents fall-through and yields a value directly.' }
    ],
    mistakes: ['Forgetting break in traditional colon switch statements.', 'Putting semicolons right after if (cond);.'],
    interview: [
      { question: 'Which types work in a Java switch statement?', answer: 'byte, short, char, int (and their wrappers), String, enums, and in Java 21 pattern types.' }
    ],
    exercises: ['Build a grade calculator converting marks (0–100) into A+, A, B, C, or Fail.']
  },
  {
    title: 'Loops',
    moduleTitle: 'Control Flow',
    difficulty: 'BEGINNER',
    intro: 'Iterate over ranges, collections, and stream conditions with for, enhanced for-each, while, and do-while loops.',
    beginner: 'Use for when you know iteration count, for-each for arrays/lists, and while when waiting on a condition.',
    theory: 'break exits the innermost loop immediately; continue skips the current iteration and jumps to the next check. Labeled breaks allow exiting nested loops cleanly.',
    realWorld: 'Paginating database records in batches of 100 rows until an empty page returns uses a while/do-while loop.',
    syntax: 'for (int i = 1; i <= 5; i++) {\n    if (i == 3) continue;\n    System.out.println(i);\n}',
    code: `public class LoopsDemo {
    public static void main(String[] args) {
        int sum = 0;
        for (int i = 1; i <= 5; i++) {
            sum += i * 10;
        }
        String[] tracks = {"Core Java", "Spring Boot", "MySQL"};
        for (String track : tracks) {
            System.out.println("Track: " + track);
        }
        System.out.println("Total Bonus XP: " + sum);
    }
}`,
    output: 'Track: Core Java\nTrack: Spring Boot\nTrack: MySQL\nTotal Bonus XP: 150',
    lines: [
      { line: 'for (String track : tracks)', meaning: 'Enhanced for-each loop iterates cleanly without off-by-one index bugs.' }
    ],
    mistakes: ['Off-by-one errors (<= array.length causing ArrayIndexOutOfBoundsException).', 'Infinite while loops when forgetting to update the loop variable.'],
    interview: [
      { question: 'When should you prefer a standard for loop over enhanced for-each?', answer: 'When you need the element index, reverse iteration, or modifying array slots in-place.' }
    ],
    exercises: ['Print a Fibonacci sequence up to 10 terms and find all prime numbers below 50.']
  },
  {
    title: 'Arrays',
    moduleTitle: 'Data Structures & Text',
    difficulty: 'BEGINNER',
    intro: 'Arrays store fixed-size contiguous sequences of same-type elements with O(1) index lookup.',
    beginner: 'Declare int[] scores = {95, 88, 76}; Access elements starting at index 0 up to scores.length - 1.',
    theory: 'Java arrays are Heap-allocated objects whose length field is immutable once constructed. java.util.Arrays provides binarySearch, sort, copyOf, and toString utilities.',
    realWorld: 'Lookup tables, RGB pixel buffers, and sliding-window algorithm problems rely on primitive arrays for zero boxing overhead.',
    syntax: 'int[] scores = new int[5];\nArrays.sort(scores);',
    code: `import java.util.Arrays;

public class ArraysDemo {
    public static void main(String[] args) {
        int[] scores = {88, 95, 72, 100, 84};
        Arrays.sort(scores);
        int top = scores[scores.length - 1];
        System.out.println("Sorted: " + Arrays.toString(scores));
        System.out.println("Top Score: " + top);
    }
}`,
    output: 'Sorted: [72, 84, 88, 95, 100]\nTop Score: 100',
    lines: [
      { line: 'Arrays.sort(scores)', meaning: 'Sorts primitive arrays in-place using Dual-Pivot Quicksort.' },
      { line: 'Arrays.toString(scores)', meaning: 'Formats array contents instead of printing object hash memory address.' }
    ],
    mistakes: ['Printing an array directly (System.out.println(scores)) which prints [I@1b6d3586.', 'Accessing index scores[scores.length].'],
    interview: [
      { question: 'Why are arrays faster than ArrayList for primitives?', answer: 'int[] stores contiguous raw 32-bit ints, whereas ArrayList<Integer> boxes every number into Heap Integer objects.' }
    ],
    exercises: ['Reverse an int[] array in-place using two pointers without allocating a second array.']
  },
  {
    title: 'Strings',
    moduleTitle: 'Data Structures & Text',
    difficulty: 'BEGINNER',
    intro: 'String is an immutable character sequence backed by a JVM String Constant Pool, paired with StringBuilder for mutations.',
    beginner: 'Always compare Strings with .equals(), and use StringBuilder inside loops instead of + concatenation.',
    theory: 'Immutability makes Strings thread-safe, cacheable as HashMap keys, and safe for security credentials/URLs. Concatenating in a loop with + creates O(n^2) temporary String objects; StringBuilder appends in O(n) amortized time.',
    realWorld: 'Building dynamic SQL clauses, JSON logs, or slugifying tutorial titles uses String methods and StringBuilder.',
    syntax: 'String slug = title.trim().toLowerCase().replace(" ", "-");\nStringBuilder sb = new StringBuilder();',
    code: `public class StringsDemo {
    public static void main(String[] args) {
        String course = "  Core Java Mastery  ";
        String clean = course.trim().toUpperCase();
        StringBuilder sb = new StringBuilder();
        for (String word : clean.split(" ")) {
            sb.append("[").append(word).append("] ");
        }
        System.out.println(sb.toString().trim());
    }
}`,
    output: '[CORE] [JAVA] [MASTERY]',
    lines: [
      { line: 'course.trim().toUpperCase()', meaning: 'Returns new String instances because original Strings cannot mutate.' },
      { line: 'StringBuilder sb', meaning: 'Mutable internal char/byte buffer ideal for iterative assembly.' }
    ],
    mistakes: ['Comparing user input strings with == instead of .equals().'],
    interview: [
      { question: 'Why is String immutable in Java?', answer: 'For String Pool sharing, thread safety, hashcode caching in HashMaps, and security of classloader/DB URL parameters.' }
    ],
    exercises: ['Check whether a given String is a palindrome ignoring case and spaces.']
  },
  {
    title: 'Methods',
    moduleTitle: 'Control Flow & Modularity',
    difficulty: 'BEGINNER',
    intro: 'Methods encapsulate reusable logic, support overloading by parameter signature, and follow strict pass-by-value semantics.',
    beginner: 'Break big main() blocks into small, focused methods that accept inputs and return a clear result.',
    theory: 'Java is strictly pass-by-value: for primitives it copies the value, and for objects it copies the reference pointer. Method overloading resolves at compile time (static polymorphism) based on parameter count or types—not return type alone.',
    realWorld: 'Service layer methods like calculateQuizPercentage(int correct, int total) keep business logic testable and DRY.',
    syntax: 'public static double calculateAccuracy(int correct, int total) {\n    return total == 0 ? 0.0 : (correct * 100.0) / total;\n}',
    code: `public class MethodsDemo {
    static int calculatePoints(int correct) {
        return correct * 100;
    }

    static int calculatePoints(int correct, int speedBonus) {
        return (correct * 100) + speedBonus;
    }

    public static void main(String[] args) {
        System.out.println("Base: " + calculatePoints(4));
        System.out.println("With Speed Bonus: " + calculatePoints(4, 42));
    }
}`,
    output: 'Base: 400\nWith Speed Bonus: 442',
    lines: [
      { line: 'calculatePoints(int, int)', meaning: 'Overloaded method distinguished by arity (two parameters vs one).' }
    ],
    mistakes: ['Trying to overload methods by changing only the return type (compile error).'],
    interview: [
      { question: 'Is Java pass-by-reference or pass-by-value?', answer: 'Strictly pass-by-value. Even object references are passed by copying the pointer value.' }
    ],
    exercises: ['Write overloaded formatReward methods for XP (int) and Badge (String, int).']
  },
  {
    title: 'Classes and Objects',
    moduleTitle: 'Object-Oriented Programming',
    difficulty: 'BEGINNER',
    intro: 'Classes define blueprints of state (fields) and behavior (methods); objects are live runtime instances created on the Heap.',
    beginner: 'Think of a Class as a house blueprint and an Object (new User()) as an actual built house.',
    theory: 'When new MyClass() runs, the JVM allocates Heap memory for instance fields, initializes defaults, runs constructor code, and returns the memory reference.',
    realWorld: 'Every database row in Spring Data JPA maps directly to an Entity class instantiated as Java objects.',
    syntax: 'CourseItem item = new CourseItem("Core Java", 35);\nitem.printSummary();',
    code: `class DeveloperProfile {
    String username;
    int xp;

    void earnXp(int amount) {
        xp += amount;
    }
}

public class ClassObjectDemo {
    public static void main(String[] args) {
        DeveloperProfile dev = new DeveloperProfile();
        dev.username = "aanya_codes";
        dev.earnXp(150);
        System.out.println(dev.username + " -> " + dev.xp + " XP");
    }
}`,
    output: 'aanya_codes -> 150 XP',
    lines: [
      { line: 'new DeveloperProfile()', meaning: 'Allocates a fresh object on the Heap and binds its reference to dev.' }
    ],
    mistakes: ['Calling methods on an uninitialized object reference (causes NullPointerException).'],
    interview: [
      { question: 'Can a single .java file contain multiple classes?', answer: 'Yes, though at most one top-level class can be public, and its name must match the filename.' }
    ],
    exercises: ['Model a CompetitionRoom class with roomCode, maxPlayers, and a printStatus() method.']
  },
  {
    title: 'Constructors',
    moduleTitle: 'Object-Oriented Programming',
    difficulty: 'BEGINNER',
    intro: 'Constructors initialize new objects into a valid state the instant they are instantiated.',
    beginner: 'A constructor has the exact same name as the class, no return type, and can be overloaded with this(...).',
    theory: 'If you write zero constructors, Java supplies a no-arg default constructor. Once you define any parameterized constructor, the default disappears unless explicitly declared. Constructor chaining uses this() for same-class or super() for parent-class initialization.',
    realWorld: 'Spring Boot constructor injection passes required service dependencies into final fields cleanly.',
    syntax: 'public User(String username) { this(username, 0); }\npublic User(String username, int xp) { this.username = username; this.xp = xp; }',
    code: `class ArenaPlayer {
    private final String handle;
    private final int initialXp;

    ArenaPlayer(String handle) {
        this(handle, 100);
    }

    ArenaPlayer(String handle, int initialXp) {
        this.handle = handle;
        this.initialXp = initialXp;
    }

    public static void main(String[] args) {
        ArenaPlayer p = new ArenaPlayer("rohan_dev");
        System.out.println(p.handle + " joined with " + p.initialXp + " XP");
    }
}`,
    output: 'rohan_dev joined with 100 XP',
    lines: [
      { line: 'this(handle, 100);', meaning: 'Chains the 1-arg constructor to the 2-arg primary constructor.' }
    ],
    mistakes: ['Putting void on a constructor (turns it into a regular method instead of a constructor).'],
    interview: [
      { question: 'Why can constructors not be static or abstract?', answer: 'Constructors initialize specific object instances (requiring this), whereas static belongs to the class and abstract has no implementation.' }
    ],
    exercises: ['Create a QuizQuestion class with constructor validation throwing IllegalArgumentException if prompt is blank.']
  },
  {
    title: 'Inheritance',
    moduleTitle: 'Object-Oriented Programming',
    difficulty: 'INTERMEDIATE',
    intro: 'Inheritance establishes an IS-A hierarchy allowing subclasses to reuse and specialize parent class behavior.',
    beginner: 'Use extends so a child class inherits non-private fields and methods from a parent class.',
    theory: 'Java supports single class inheritance (to prevent the Diamond Problem) and multilevel/hierarchical inheritance. super() invokes the parent constructor and must be the first statement.',
    realWorld: 'A BaseEntity class holding id, createdAt, and updatedAt is extended by User, Course, and Quiz entities in Spring Data JPA.',
    syntax: 'class Child extends Parent {\n    Child() { super(); }\n}',
    code: `class BaseAccount {
    protected String username;
    BaseAccount(String username) { this.username = username; }
    String roleBanner() { return "Member: " + username; }
}

class AdminAccount extends BaseAccount {
    AdminAccount(String username) { super(username); }
    @Override
    String roleBanner() { return "Admin[" + username + "] · Full Access"; }

    public static void main(String[] args) {
        AdminAccount admin = new AdminAccount("priya_lead");
        System.out.println(admin.roleBanner());
    }
}`,
    output: 'Admin[priya_lead] · Full Access',
    lines: [
      { line: 'super(username);', meaning: 'Initializes parent BaseAccount state before child setup.' },
      { line: '@Override', meaning: 'Compiler check verifying the parent signature matches exactly.' }
    ],
    mistakes: ['Using inheritance merely for code sharing when Composition (HAS-A) is cleaner.'],
    interview: [
      { question: 'Why does Java disallow multiple inheritance with classes?', answer: 'To avoid method ambiguity (the Diamond Problem) when two superclasses define the same method.' }
    ],
    exercises: ['Build an Account -> Student / Recruiter hierarchy for the Job Portal project.']
  },
  {
    title: 'Polymorphism',
    moduleTitle: 'Object-Oriented Programming',
    difficulty: 'INTERMEDIATE',
    intro: 'Polymorphism lets one unified reference type execute specialized behavior at compile time or runtime.',
    beginner: 'Same method call, different runtime behavior depending on the actual object stored behind the reference.',
    theory: 'Compile-time polymorphism uses method overloading. Runtime polymorphism uses method overriding via dynamic method dispatch: the JVM checks the actual Heap object type at runtime rather than the variable reference type.',
    realWorld: 'A PaymentProcessor interface reference swaps cleanly between StripeProcessor and RazorpayProcessor without rewriting checkout code.',
    syntax: 'Parent ref = new Child();\nref.execute(); // Calls Child.execute()',
    code: `class Notification {
    void send(String msg) { System.out.println("Generic: " + msg); }
}

class WebSocketAlert extends Notification {
    @Override
    void send(String msg) { System.out.println("Live Arena Push -> " + msg); }
}

public class PolymorphismDemo {
    public static void main(String[] args) {
        Notification channel = new WebSocketAlert();
        channel.send("Question #3 is now live!");
    }
}`,
    output: 'Live Arena Push -> Question #3 is now live!',
    lines: [
      { line: 'Notification channel = new WebSocketAlert();', meaning: 'Upcasts WebSocketAlert to Notification; JVM dispatches overridden send() at runtime.' }
    ],
    mistakes: ['Expecting private, static, or final methods to be overridden polymorphically (they bind statically).'],
    interview: [
      { question: 'How does dynamic method dispatch work?', answer: 'The JVM looks up the virtual method table (vtable) of the runtime object class rather than the compile-time reference.' }
    ],
    exercises: ['Create an array of Notification[] mixing EmailAlert and WebSocketAlert and send all in one loop.']
  },
  {
    title: 'Encapsulation',
    moduleTitle: 'Object-Oriented Programming',
    difficulty: 'INTERMEDIATE',
    intro: 'Encapsulation bundles fields and invariants inside a class, exposing only validated accessors.',
    beginner: 'Keep fields private and validate mutations inside public methods instead of letting outside code mutate state directly.',
    theory: 'By hiding internal representation behind private modifiers, classes protect invariants (e.g., XP cannot drop below 0) and allow internal refactors without breaking external callers.',
    realWorld: 'BankAccount prevents negative balance withdrawals inside withdraw(amount) rather than exposing a public balance field.',
    syntax: 'private int xp;\npublic void addXp(int delta) { if (delta > 0) this.xp += delta; }',
    code: `class Wallet {
    private int balance;

    public void deposit(int amount) {
        if (amount <= 0) throw new IllegalArgumentException("Amount must be positive");
        this.balance += amount;
    }

    public int getBalance() { return balance; }

    public static void main(String[] args) {
        Wallet w = new Wallet();
        w.deposit(500);
        System.out.println("Verified Balance: " + w.getBalance());
    }
}`,
    output: 'Verified Balance: 500',
    lines: [
      { line: 'if (amount <= 0) throw ...', meaning: 'Enforces invariant rules inside the setter/mutator boundary.' }
    ],
    mistakes: ['Blindly generating setters for every private field without validation (anemic encapsulation).'],
    interview: [
      { question: 'How is encapsulation different from abstraction?', answer: 'Encapsulation hides data implementation and guards state; abstraction hides complexity by exposing high-level contracts.' }
    ],
    exercises: ['Add a withdraw(int amount) method to Wallet rejecting overdrafts with an exception.']
  },
  {
    title: 'Abstraction',
    moduleTitle: 'Object-Oriented Programming',
    difficulty: 'INTERMEDIATE',
    intro: 'Abstraction exposes essential behavior contracts while hiding implementation complexity behind abstract classes.',
    beginner: 'An abstract class can declare abstract methods without a body alongside shared concrete methods and fields.',
    theory: 'Abstract classes cannot be instantiated directly with new. Subclasses must implement all abstract methods unless also marked abstract. Useful when sharing partial state/logic across closely related classes.',
    realWorld: 'Spring’s AbstractController and template-method workflows define fixed execution steps while subclasses customize hooks.',
    syntax: 'abstract class Scorer {\n    abstract int compute(int correct, long ms);\n}',
    code: `abstract class Scorer {
    abstract int compute(int correct, long responseMs);

    void printSummary(int correct, long ms) {
        System.out.println("Final Arena Score: " + compute(correct, ms));
    }
}

class SpeedScorer extends Scorer {
    @Override
    int compute(int correct, long responseMs) {
        int bonus = responseMs < 3000 ? 40 : 10;
        return (correct * 100) + bonus;
    }

    public static void main(String[] args) {
        Scorer s = new SpeedScorer();
        s.printSummary(3, 1800);
    }
}`,
    output: 'Final Arena Score: 340',
    lines: [
      { line: 'abstract int compute(...);', meaning: 'Forces every concrete Scorer subclass to define its scoring formula.' }
    ],
    mistakes: ['Trying to instantiate an abstract class directly with new Scorer().'],
    interview: [
      { question: 'Can an abstract class have a constructor?', answer: 'Yes! Subclasses invoke it via super() to initialize shared parent fields.' }
    ],
    exercises: ['Create an abstract Exporter with export(String data) implemented by CsvExporter and JsonExporter.']
  },
  {
    title: 'Interfaces',
    moduleTitle: 'Object-Oriented Programming',
    difficulty: 'INTERMEDIATE',
    intro: 'Interfaces define pure behavioral capabilities that unrelated classes can implement, enabling loose coupling and multiple inheritance of type.',
    beginner: 'A class can extend only one parent class, but can implement multiple interfaces like Comparable and Serializable.',
    theory: 'Since Java 8, interfaces support default and static methods; since Java 9, private helper methods. All fields in an interface are implicitly public static final.',
    realWorld: 'Spring Data JPA repositories (extends JpaRepository<User, Long>) are interfaces whose runtime proxies Spring generates automatically.',
    syntax: 'interface Playable { void start(); default void ping() { System.out.println("OK"); } }',
    code: `interface CertificateIssuer {
    String generateCode(String username);
    default String issuerName() { return "JavaMastery Academy"; }
}

class ArenaCertificateIssuer implements CertificateIssuer {
    @Override
    public String generateCode(String username) {
        return "JM-" + username.toUpperCase() + "-2026";
    }

    public static void main(String[] args) {
        CertificateIssuer issuer = new ArenaCertificateIssuer();
        System.out.println(issuer.issuerName() + " :: " + issuer.generateCode("kavya"));
    }
}`,
    output: 'JavaMastery Academy :: JM-KAVYA-2026',
    lines: [
      { line: 'default String issuerName()', meaning: 'Provides backward-compatible default behavior without breaking existing implementations.' }
    ],
    mistakes: ['Lowering visibility when implementing an interface method (interface methods must be implemented as public).'],
    interview: [
      { question: 'Abstract class vs Interface in Java 8+?', answer: 'Abstract classes hold instance state and constructors for IS-A hierarchies; interfaces define contracts and allow implementing multiple types.' }
    ],
    exercises: ['Implement both Comparable<Student> and Printable on a StudentRank class.']
  },
  {
    title: 'Packages',
    moduleTitle: 'Architecture & Access Control',
    difficulty: 'INTERMEDIATE',
    intro: 'Packages organize classes into hierarchical namespaces, prevent naming collisions, and control package-level visibility.',
    beginner: 'Mirror your reverse domain name: package com.javamastery.service; matching folders src/main/java/com/javamastery/service/.',
    theory: 'The package declaration must be the very first non-comment line in a source file. java.lang is imported automatically; all other packages require explicit import statements.',
    realWorld: 'Spring Boot’s @SpringBootApplication component scan discovers beans inside the root package and all subpackages automatically.',
    syntax: 'package com.javamastery.service;\nimport java.util.List;',
    code: `// File path: com/javamastery/model/Badge.java
package com.javamastery.model;

public class Badge {
    private final String title;
    public Badge(String title) { this.title = title; }
    public String getTitle() { return title; }
}
// Output when imported and printed from Main:
// Unlocked Badge: First Code`,
    output: 'Unlocked Badge: First Code',
    lines: [
      { line: 'package com.javamastery.model;', meaning: 'Declares namespace matching directory layout.' }
    ],
    mistakes: ['Placing import statements above the package declaration.'],
    interview: [
      { question: 'Why is wildcard import (import java.util.*) discouraged in large teams?', answer: 'It hides exact class dependencies and risks ambiguous class-name clashes across packages.' }
    ],
    exercises: ['Organize a small app into model, repository, and service packages and wire them together.']
  },
  {
    title: 'Access Modifiers',
    moduleTitle: 'Architecture & Access Control',
    difficulty: 'INTERMEDIATE',
    intro: 'Access modifiers (private, package-private, protected, public) define strict encapsulation boundaries across classes and packages.',
    beginner: 'Start with the narrowest visibility (private) and widen only as required by packages or public APIs.',
    theory: 'Visibility tiers: private (same class), default/package-private (same package), protected (same package + subclasses in other packages), public (everywhere).',
    realWorld: 'Controller classes are public while internal helper methods stay private and entity constructors can be protected for JPA proxies.',
    syntax: 'private int secret;\nprotected void hook() {}\npublic void apiMethod() {}',
    code: `public class AccessScopeDemo {
    private String apiKey = "HIDDEN";
    String packageNote = "Same package only";
    protected String subclassNote = "Package + Subclasses";
    public String publicTitle = "JavaMastery";

    public static void main(String[] args) {
        AccessScopeDemo d = new AccessScopeDemo();
        System.out.println(d.publicTitle + " | Protected: " + d.subclassNote);
    }
}`,
    output: 'JavaMastery | Protected: Package + Subclasses',
    lines: [
      { line: 'private String apiKey', meaning: 'Invisible even to subclasses and classes in the same package.' }
    ],
    mistakes: ['Leaving sensitive fields package-private or public instead of private.'],
    interview: [
      { question: 'What is the difference between default and protected?', answer: 'Both allow same-package access, while protected also grants access to subclasses living in different packages.' }
    ],
    exercises: ['Test calling a protected method from a subclass inside a different package.']
  },
  {
    title: 'Exception Handling',
    moduleTitle: 'Reliability & Concurrency',
    difficulty: 'INTERMEDIATE',
    intro: 'Structured exception handling separates happy-path business code from resilient failure recovery and resource cleanup.',
    beginner: 'Use try-catch-finally or try-with-resources for auto-closing connections, and throw domain exceptions cleanly.',
    theory: 'Throwable splits into Error (JVM failures like OutOfMemoryError, never caught) and Exception. Checked exceptions (IOException, SQLException) require explicit handling/throws; Unchecked RuntimeExceptions (NullPointerException, IllegalArgumentException) signal programming or validation faults.',
    realWorld: 'Spring Boot uses @RestControllerAdvice with @ExceptionHandler to convert domain exceptions into clean 400/404/409 JSON responses.',
    syntax: 'try (BufferedReader br = new BufferedReader(reader)) {\n    ...\n} catch (IOException ex) {\n    log.error("Read failed", ex);\n}',
    code: `public class ExceptionDemo {
    static int parseQuestionCount(String raw) {
        int count = Integer.parseInt(raw);
        if (count <= 0) throw new IllegalArgumentException("Count must be > 0");
        return count;
    }

    public static void main(String[] args) {
        try {
            System.out.println("Parsed: " + parseQuestionCount("0"));
        } catch (IllegalArgumentException ex) {
            System.out.println("Handled safely: " + ex.getMessage());
        } finally {
            System.out.println("Cleanup executed.");
        }
    }
}`,
    output: 'Handled safely: Count must be > 0\nCleanup executed.',
    lines: [
      { line: 'throw new IllegalArgumentException(...)', meaning: 'Raises an explicit unchecked domain validation error.' },
      { line: 'finally', meaning: 'Always executes whether an exception occurred or not.' }
    ],
    mistakes: ['Swallowing exceptions with an empty catch (Exception e) {} block.', 'Catching generic Throwable.'],
    interview: [
      { question: 'How does try-with-resources work?', answer: 'Any resource implementing AutoCloseable is closed automatically in reverse declaration order when leaving the try block.' }
    ],
    exercises: ['Create a custom InsufficientXpException extending RuntimeException and handle it in main().']
  },
  {
    title: 'Multithreading',
    moduleTitle: 'Reliability & Concurrency',
    difficulty: 'ADVANCED',
    intro: 'Multithreading executes concurrent tasks safely using thread pools, synchronized locks, atomic types, and Java 21 Virtual Threads.',
    beginner: 'Never spawn raw new Thread() per request in production; use ExecutorService thread pools or Virtual Threads.',
    theory: 'Shared mutable state across threads suffers from race conditions and visibility bugs. volatile guarantees visibility across CPU caches; synchronized and ReentrantLock enforce mutual exclusion; AtomicInteger uses lock-free CAS operations.',
    realWorld: 'BattleZone’s live competition scheduler ticks question timers across concurrent rooms using ScheduledExecutorService.',
    syntax: 'ExecutorService pool = Executors.newVirtualThreadPerTaskExecutor();\npool.submit(() -> processSubmission());',
    code: `import java.util.concurrent.atomic.AtomicInteger;

public class MultithreadingDemo {
    public static void main(String[] args) throws InterruptedException {
        AtomicInteger submissions = new AtomicInteger(0);
        Runnable worker = () -> {
            for (int i = 0; i < 1000; i++) submissions.incrementAndGet();
        };

        Thread t1 = new Thread(worker);
        Thread t2 = new Thread(worker);
        t1.start(); t2.start();
        t1.join(); t2.join();
        System.out.println("Thread-safe submission count: " + submissions.get());
    }
}`,
    output: 'Thread-safe submission count: 2000',
    lines: [
      { line: 'AtomicInteger', meaning: 'Prevents lost updates during concurrent increments using hardware CAS.' },
      { line: 't1.join();', meaning: 'Waits for worker thread completion before reading the total.' }
    ],
    mistakes: ['Calling run() directly instead of start() (executes synchronously on main thread).', 'Deadlocking by acquiring two locks in opposite order.'],
    interview: [
      { question: 'What are Virtual Threads in Java 21?', answer: 'Lightweight JVM-managed threads that scale to hundreds of thousands of blocking I/O tasks without OS thread exhaustion.' }
    ],
    exercises: ['Simulate 2 threads incrementing a plain int vs AtomicInteger 10,000 times and observe race conditions.']
  },
  {
    title: 'Collections Framework',
    moduleTitle: 'Collections & Generics',
    difficulty: 'INTERMEDIATE',
    intro: 'The Java Collections Framework provides unified interfaces and battle-tested implementations for lists, sets, queues, and maps.',
    beginner: 'Program against Collection/List/Set/Map interfaces rather than concrete classes like ArrayList.',
    theory: 'The root Iterable -> Collection splits into List (ordered, duplicates), Set (unique), and Queue/Deque (FIFO/priority). Map sits separately for key-value pairs. Collections utility class supplies sort, unmodifiableList, and binarySearch.',
    realWorld: 'In-memory leaderboards, quiz question banks, and API DTO payloads rely daily on List and Map.',
    syntax: 'List<String> topics = List.of("OOP", "Streams", "JPA");',
    code: `import java.util.*;

public class CollectionsOverview {
    public static void main(String[] args) {
        List<String> queue = new ArrayList<>(List.of("JDBC", "Hibernate", "Spring Boot"));
        Collections.sort(queue);
        System.out.println("Sorted Modules: " + queue);
    }
}`,
    output: 'Sorted Modules: [Hibernate, JDBC, Spring Boot]',
    lines: [
      { line: 'new ArrayList<>(List.of(...))', meaning: 'Wraps an immutable List.of into a mutable ArrayList when sorting or editing is needed.' }
    ],
    mistakes: ['Calling .add() or .sort() on an immutable List.of() directly (throws UnsupportedOperationException).'],
    interview: [
      { question: 'Why does Map not extend Collection?', answer: 'Collection represents single elements, while Map stores key-value pairs with distinct entry/key/value views.' }
    ],
    exercises: ['Use PriorityQueue to always pop the lowest responseTimeMs competition entry first.']
  },
  {
    title: 'List, Set and Map',
    moduleTitle: 'Collections & Generics',
    difficulty: 'INTERMEDIATE',
    intro: 'Choosing between ArrayList, LinkedList, HashSet, TreeSet, HashMap, and LinkedHashMap determines Big-O performance.',
    beginner: 'Use ArrayList for indexed lists, HashSet for fast uniqueness checks, and HashMap for O(1) key-value lookup.',
    theory: 'HashMap hashes keys into buckets (converting long collisions into red-black trees in Java 8+) for O(1) average lookup. Always override BOTH equals() and hashCode() together for custom key objects.',
    realWorld: 'Tracking unique competition participants (Set<Long>) and mapping questionId -> selectedOptionId (Map<Long, Long>).',
    syntax: 'Map<String, Integer> xpByUser = new HashMap<>();\nxpByUser.merge("aarav", 100, Integer::sum);',
    code: `import java.util.*;

public class ListSetMapDemo {
    public static void main(String[] args) {
        Set<String> badges = new LinkedHashSet<>(List.of("First Code", "Bug Hunter", "First Code"));
        Map<String, Integer> scores = new HashMap<>();
        scores.put("aanya", 420);
        scores.put("rohan", 390);
        System.out.println("Unique Badges: " + badges);
        System.out.println("Aanya Score: " + scores.getOrDefault("aanya", 0));
    }
}`,
    output: 'Unique Badges: [First Code, Bug Hunter]\nAanya Score: 420',
    lines: [
      { line: 'LinkedHashSet', meaning: 'Removes duplicates while preserving insertion order.' },
      { line: 'scores.getOrDefault(...)', meaning: 'Avoids null pointer checks when a key is absent.' }
    ],
    mistakes: ['Mutating a list inside a for-each loop (throws ConcurrentModificationException); use Iterator.remove() or removeIf().'],
    interview: [
      { question: 'What is the contract between equals() and hashCode()?', answer: 'If two objects are equal via equals(), they MUST return the same hashCode(). Otherwise HashMap/HashSet lookups fail.' }
    ],
    exercises: ['Count word frequency in a sentence using Map<String, Integer> and map.merge().']
  },
  {
    title: 'Generics',
    moduleTitle: 'Collections & Generics',
    difficulty: 'INTERMEDIATE',
    intro: 'Generics enforce compile-time type safety across collections, services, and reusable API response wrappers.',
    beginner: 'Instead of raw List holding Object, declare List<Topic> so mistakes fail at compile time, not in production.',
    theory: 'Java implements generics using Type Erasure for backward compatibility. Bounded wildcards follow PECS (Producer Extends, Consumer Super): List<? extends Number> for reading, List<? super Integer> for writing.',
    realWorld: 'Wrapping every REST endpoint in a generic ApiResponse<T> DTO ensures uniform JSON structure across Spring Boot controllers.',
    syntax: 'public record ApiResponse<T>(boolean success, T data) {}',
    code: `record ApiResult<T>(boolean ok, T payload) {}

public class GenericsDemo {
    public static <T> void printBox(ApiResult<T> result) {
        System.out.println("ok=" + result.ok() + " | payload=" + result.payload());
    }

    public static void main(String[] args) {
        printBox(new ApiResult<>(true, "JWT Issued"));
        printBox(new ApiResult<>(true, 250));
    }
}`,
    output: 'ok=true | payload=JWT Issued\nok=true | payload=250',
    lines: [
      { line: 'public static <T> void printBox', meaning: 'Generic method infers type parameter T from the caller argument.' }
    ],
    mistakes: ['Trying to instantiate new T() directly (blocked due to type erasure).'],
    interview: [
      { question: 'What is PECS in Java Generics?', answer: 'Producer Extends (? extends T) when reading items; Consumer Super (? super T) when inserting items.' }
    ],
    exercises: ['Write a generic Pair<K, V> class and a method swapping two elements in any T[] array.']
  },
  {
    title: 'File Handling',
    moduleTitle: 'I/O & Modern Java',
    difficulty: 'INTERMEDIATE',
    intro: 'Modern Java NIO.2 (java.nio.file.Files & Path) replaces verbose FileInputStream boilerplate with concise, safe file APIs.',
    beginner: 'Use Path.of(...) and Files.writeString / Files.readString inside try-with-resources when streaming.',
    theory: 'NIO.2 provides atomic moves, UTF-8 defaults, stream-based directory walking (Files.walk), and lines() lazy streaming for gigabyte logs without loading everything into Heap.',
    realWorld: 'Storing uploaded resumes in the Job Portal project after normalizing Paths and checking base directory confinement.',
    syntax: 'Path p = Path.of("notes.txt");\nFiles.writeString(p, "Java 21");\nString content = Files.readString(p);',
    code: `import java.nio.file.*;

public class FileHandlingDemo {
    public static void main(String[] args) throws Exception {
        Path baseDir = Path.of("uploads").toAbsolutePath().normalize();
        Path target = baseDir.resolve("resume.txt").normalize();
        if (!target.startsWith(baseDir)) throw new SecurityException("Invalid path");
        System.out.println("Safe target path validated: " + target.getFileName());
    }
}`,
    output: 'Safe target path validated: resume.txt',
    lines: [
      { line: 'target.startsWith(baseDir)', meaning: 'Prevents directory traversal attacks (../../etc/passwd) when handling filenames.' }
    ],
    mistakes: ['Building file paths with raw string concatenation without normalizing against baseDir.'],
    interview: [
      { question: 'Why prefer Files.lines(path) over Files.readAllLines(path) for large files?', answer: 'Files.lines returns a lazy Stream<String> reading line by line, avoiding OutOfMemoryError.' }
    ],
    exercises: ['Read a CSV file of student scores via Files.lines and compute the average score.']
  },
  {
    title: 'Java 8 Features',
    moduleTitle: 'Modern Java 8+ Mastery',
    difficulty: 'INTERMEDIATE',
    intro: 'Java 8 transformed Java from verbose imperative code into expressive functional pipelines.',
    beginner: 'Java 8 introduced Lambda expressions, Functional Interfaces, Stream API, Optional, Default interface methods, and java.time.',
    theory: 'Functional additions allowed passing behavior as values, parallelizing collection processing cleanly, and eliminating null checks with Optional.',
    realWorld: 'Modern Spring Boot codebases write 70% less boilerplate using Streams, Lambdas, and Optional repositories.',
    syntax: '// Key pillars: Lambdas + Functional Interfaces + Streams + Optional + java.time',
    code: `import java.util.*;

public class Java8Showcase {
    public static void main(String[] args) {
        List<String> skills = List.of("Java", "Spring", "SQL", "React");
        skills.stream()
              .filter(s -> s.length() >= 4)
              .map(String::toUpperCase)
              .forEach(s -> System.out.print(s + " "));
    }
}`,
    output: 'JAVA SPRING REACT ',
    lines: [
      { line: 'String::toUpperCase', meaning: 'Method reference shorthand for lambda s -> s.toUpperCase().' }
    ],
    mistakes: ['Mutating external non-final variables inside lambda pipelines.'],
    interview: [
      { question: 'Why were default methods added to interfaces in Java 8?', answer: 'To add .stream() to Collection and List interfaces without breaking millions of existing implementations.' }
    ],
    exercises: ['Refactor an imperative for-loop filtering even numbers into a Java 8 pipeline.']
  },
  {
    title: 'Lambda Expressions',
    moduleTitle: 'Modern Java 8+ Mastery',
    difficulty: 'INTERMEDIATE',
    intro: 'Lambda expressions represent anonymous functions cleanly implementing single-abstract-method interfaces.',
    beginner: 'Instead of 6 lines of anonymous inner class boilerplate, write (a, b) -> a + b.',
    theory: 'Lambdas compile via invokedynamic rather than generating extra .class files on disk. Variables captured from enclosing scope must be final or effectively final.',
    realWorld: 'Sorting leaderboard entries dynamically: participants.sort((a, b) -> Integer.compare(b.score(), a.score())).',
    syntax: '(parameters) -> expression\n(parameters) -> { statements; return value; }',
    code: `import java.util.*;

public class LambdaDemo {
    record Player(String name, int score) {}

    public static void main(String[] args) {
        List<Player> board = new ArrayList<>(List.of(
                new Player("Rohan", 310),
                new Player("Aanya", 440),
                new Player("Vikram", 390)
        ));
        board.sort((a, b) -> Integer.compare(b.score(), a.score()));
        board.forEach(p -> System.out.println(p.name() + ": " + p.score()));
    }
}`,
    output: 'Aanya: 440\nVikram: 390\nRohan: 310',
    lines: [
      { line: '(a, b) -> Integer.compare(b.score(), a.score())', meaning: 'Implements Comparator<Player> inline in descending order.' }
    ],
    mistakes: ['Trying to reassign a local counter variable inside a lambda body.'],
    interview: [
      { question: 'Why must captured local variables be effectively final?', answer: 'Lambdas may run later or on another thread, so Java captures a copy of the variable rather than a mutable stack reference.' }
    ],
    exercises: ['Sort a list of products first by price ascending, then by name alphabetically using Comparator.comparing.']
  },
  {
    title: 'Functional Interfaces',
    moduleTitle: 'Modern Java 8+ Mastery',
    difficulty: 'INTERMEDIATE',
    intro: 'A Functional Interface has exactly one abstract method and acts as the target type for lambdas and method references.',
    beginner: 'Annotate custom functional interfaces with @FunctionalInterface and reuse built-in java.util.function types.',
    theory: 'Core built-ins: Predicate<T> (T -> boolean), Function<T, R> (T -> R), Consumer<T> (T -> void), Supplier<T> (() -> T), and BiFunction<T, U, R>.',
    realWorld: 'Spring Security filter chains, validation predicates, and retry suppliers rely directly on functional interfaces.',
    syntax: '@FunctionalInterface\npublic interface BonusRule { int apply(int baseScore); }',
    code: `import java.util.function.*;

public class FunctionalInterfacesDemo {
    public static void main(String[] args) {
        Predicate<Integer> passed = pct -> pct >= 60;
        Function<Integer, String> label = pct -> passed.test(pct) ? "PASS (" + pct + "%)" : "RETRY";
        System.out.println(label.apply(85));
        System.out.println(label.apply(45));
    }
}`,
    output: 'PASS (85%)\nRETRY',
    lines: [
      { line: 'Predicate<Integer>', meaning: 'Represents a boolean-valued test function.' },
      { line: 'Function<Integer, String>', meaning: 'Transforms an Integer score into a formatted String.' }
    ],
    mistakes: ['Adding a second abstract method to an interface tagged @FunctionalInterface.'],
    interview: [
      { question: 'Can a functional interface have default or static methods?', answer: 'Yes, as long as it has only ONE abstract method.' }
    ],
    exercises: ['Chain two Predicate<String> checks with .and() to validate password length and digit presence.']
  },
  {
    title: 'Stream API',
    moduleTitle: 'Modern Java 8+ Mastery',
    difficulty: 'INTERMEDIATE',
    intro: 'Streams process data declaratively through lazy intermediate transformations and terminal collectors.',
    beginner: 'Think of a Stream as a factory conveyor belt: source -> filter/map -> collect(Collectors.toList()).',
    theory: 'Intermediate operations (filter, map, flatMap, distinct, sorted) are lazy and execute only when a terminal operation (toList, collect, reduce, count, anyMatch) triggers traversal. A stream can be consumed only once.',
    realWorld: 'Transforming database entities into DTO lists or grouping quiz attempts by difficulty using Collectors.groupingBy.',
    syntax: 'List<String> names = users.stream().filter(User::active).map(User::name).toList();',
    code: `import java.util.*;
import java.util.stream.Collectors;

public class StreamApiDemo {
    record Attempt(String topic, int score) {}

    public static void main(String[] args) {
        List<Attempt> attempts = List.of(
                new Attempt("OOP", 90),
                new Attempt("Streams", 100),
                new Attempt("OOP", 80)
        );
        Map<String, Double> avgByTopic = attempts.stream()
                .collect(Collectors.groupingBy(Attempt::topic, Collectors.averagingInt(Attempt::score)));
        System.out.println(avgByTopic);
    }
}`,
    output: '{Streams=100.0, OOP=85.0}',
    lines: [
      { line: 'Collectors.groupingBy(...)', meaning: 'Aggregates rows into topic buckets and averages scores in one pass.' }
    ],
    mistakes: ['Reusing a Stream variable after calling a terminal operation (throws IllegalStateException).'],
    interview: [
      { question: 'Difference between map() and flatMap()?', answer: 'map() transforms 1-to-1; flatMap() flattens nested collections/streams (1-to-many) into a single stream.' }
    ],
    exercises: ['Given a list of sentences, use flatMap to extract all unique lowercase words sorted alphabetically.']
  },
  {
    title: 'Optional Class',
    moduleTitle: 'Modern Java 8+ Mastery',
    difficulty: 'INTERMEDIATE',
    intro: 'Optional<T> explicitly models potentially absent return values, eliminating silent NullPointerExceptions.',
    beginner: 'Return Optional.empty() instead of null from finder methods, then unwrap with .orElseThrow() or .map().',
    theory: 'Avoid calling .get() blindly. Prefer orElse(), orElseGet(Supplier) for lazy fallback evaluation, or orElseThrow(() -> new ApiException(...)). Never use Optional for class fields or method parameters.',
    realWorld: 'Spring Data JPA repository methods like userRepository.findByEmail(email) return Optional<User>.',
    syntax: 'User u = userRepo.findByEmail(email)\n    .orElseThrow(() -> new NotFoundException("User not found"));',
    code: `import java.util.Optional;

public class OptionalDemo {
    static Optional<String> findRoomByCode(String code) {
        return "JM-ARENA1".equals(code) ? Optional.of("Core Java Sprint") : Optional.empty();
    }

    public static void main(String[] args) {
        String room = findRoomByCode("JM-ARENA1")
                .map(String::toUpperCase)
                .orElse("ROOM NOT FOUND");
        System.out.println(room);
    }
}`,
    output: 'CORE JAVA SPRINT',
    lines: [
      { line: '.map(String::toUpperCase)', meaning: 'Transforms the contained value only if present, safely skipping if empty.' }
    ],
    mistakes: ['Using orElse(expensiveCall()) instead of orElseGet(() -> expensiveCall()) — orElse always evaluates eagerly!'],
    interview: [
      { question: 'Why choose orElseGet() over orElse()?', answer: 'orElse() executes its fallback expression even when the Optional is non-empty; orElseGet() executes lazily only when empty.' }
    ],
    exercises: ['Chain Optional.ofNullable(user).map(User::email).filter(e -> e.contains("@")) safely.']
  },
  {
    title: 'Date and Time API',
    moduleTitle: 'Modern Java 8+ Mastery',
    difficulty: 'INTERMEDIATE',
    intro: 'java.time provides immutable, thread-safe date, time, duration, and timezone-aware classes replacing legacy Date/Calendar.',
    beginner: 'Use LocalDate for dates, LocalDateTime for local timestamps, Instant for UTC server events, and Duration for elapsed ms.',
    theory: 'Legacy java.util.Date was mutable, 0-indexed for months, and thread-unsafe. java.time (JSR-310) uses clear ISO-8601 conventions, immutable value types, and clean Period/Duration arithmetic.',
    realWorld: 'Measuring BattleZone question response times with Duration.between(questionStartedAt, Instant.now()).toMillis().',
    syntax: 'Instant start = Instant.now();\nInstant deadline = start.plusSeconds(20);\nlong ms = Duration.between(start, deadline).toMillis();',
    code: `import java.time.*;
import java.time.format.DateTimeFormatter;

public class DateTimeDemo {
    public static void main(String[] args) {
        LocalDate today = LocalDate.of(2026, 11, 30);
        Instant start = Instant.parse("2026-11-30T18:00:00Z");
        Instant submitted = Instant.parse("2026-11-30T18:00:02.450Z");
        long responseMs = Duration.between(start, submitted).toMillis();

        System.out.println("Date: " + today.format(DateTimeFormatter.ISO_LOCAL_DATE));
        System.out.println("Response Speed: " + responseMs + " ms");
    }
}`,
    output: 'Date: 2026-11-30\nResponse Speed: 2450 ms',
    lines: [
      { line: 'Duration.between(start, submitted).toMillis()', meaning: 'Computes exact elapsed milliseconds for speed-bonus scoring.' }
    ],
    mistakes: ['Using LocalDateTime instead of Instant/ZonedDateTime for global backend timestamps.'],
    interview: [
      { question: 'Difference between Period and Duration?', answer: 'Period measures date-based amounts (years, months, days); Duration measures time-based amounts (seconds, nanoseconds).' }
    ],
    exercises: ['Compute the number of days remaining until a scheduled hackathon date using ChronoUnit.DAYS.between().']
  },
  {
    title: 'Static and Final Keywords',
    moduleTitle: 'Object-Oriented Programming',
    difficulty: 'BEGINNER',
    intro: 'static binds members to the class itself rather than individual objects, while final enforces immutability on constants, methods, and classes.',
    beginner: 'Use static for shared counters or utility methods, and final for constants like MAX_RETRIES = 3 or unmodifiable references.',
    theory: 'Static fields allocate once in JVM memory and are shared across all instances. Static blocks execute once when the class loads. A final variable cannot be reassigned, a final method cannot be overridden, and a final class (like String) cannot be subclassed.',
    realWorld: 'Configuration constants (public static final double PF_RATE = 0.12) and Spring utility helpers depend on static and final.',
    syntax: 'public static final double TAX_RATE = 0.18;\npublic static int nextId() { return ++counter; }',
    code: `class EmployeeIdGenerator {
    public static final String COMPANY_CODE = "JM";
    private static int sequence = 100;
    private final String empId;

    EmployeeIdGenerator() {
        sequence++;
        this.empId = COMPANY_CODE + "-" + sequence;
    }

    public String getEmpId() { return empId; }

    public static int totalIssued() { return sequence - 100; }

    public static void main(String[] args) {
        EmployeeIdGenerator e1 = new EmployeeIdGenerator();
        EmployeeIdGenerator e2 = new EmployeeIdGenerator();
        System.out.println("First ID: " + e1.getEmpId());
        System.out.println("Second ID: " + e2.getEmpId());
        System.out.println("Total Issued: " + EmployeeIdGenerator.totalIssued());
    }
}`,
    output: 'First ID: JM-101\nSecond ID: JM-102\nTotal Issued: 2',
    lines: [
      { line: 'public static final String COMPANY_CODE = "JM";', meaning: 'Shared compile-time constant across all employee instances.' },
      { line: 'private static int sequence = 100;', meaning: 'Single shared counter incremented every time a new object is created.' },
      { line: 'private final String empId;', meaning: 'Assigned once in the constructor and locked permanently for that employee.' }
    ],
    mistakes: ['Trying to access instance fields (this.empId) directly inside a static method.', 'Assuming final on a List prevents adding elements (final locks the reference, not internal mutability).'],
    interview: [
      { question: 'What is the difference between final, finally, and finalize()?', answer: 'final restricts modification (variable/method/class); finally is a try-catch cleanup block; finalize() is a deprecated pre-GC hook removed in modern Java.' }
    ],
    exercises: ['Create an AppConfig class with static final constants and a static counter tracking active sessions.']
  },
  {
    title: 'Iterator, Comparable and Comparator',
    moduleTitle: 'Collections & Generics',
    difficulty: 'INTERMEDIATE',
    intro: 'Iterator traverses collections safely during removal, while Comparable and Comparator define natural and custom sorting orders.',
    beginner: 'Implement Comparable<T> inside a class for its default sort order, and pass Comparator lambdas to sort by salary, name, or rating.',
    theory: 'Modifying an ArrayList inside a standard for-each loop triggers ConcurrentModificationException; Iterator.remove() and removeIf() update internal modification counters safely. Comparable<T> uses compareTo(other), whereas Comparator<T> uses compare(a, b) for multi-criteria sorting.',
    realWorld: 'Sorting products by price low-to-high vs rating high-to-low on an E-Commerce storefront or ranking Arena players.',
    syntax: 'list.sort(Comparator.comparing(Employee::salary).reversed());\nIterator<String> it = list.iterator();',
    code: `import java.util.*;

public class SortingAndIteratorDemo {
    record Product(String name, double price, int stock) {}

    public static void main(String[] args) {
        List<Product> catalog = new ArrayList<>(List.of(
                new Product("Mechanical Keyboard", 4200, 12),
                new Product("USB-C Hub", 1499, 0),
                new Product("4K Monitor", 22500, 5)
        ));

        // Safe removal using Iterator (avoids ConcurrentModificationException)
        Iterator<Product> it = catalog.iterator();
        while (it.hasNext()) {
            if (it.next().stock() == 0) {
                it.remove();
            }
        }

        // Custom sorting with Comparator (price ascending)
        catalog.sort((a, b) -> Double.compare(a.price(), b.price()));
        for (Product p : catalog) {
            System.out.println(p.name() + " - Rs." + p.price());
        }
    }
}`,
    output: 'Mechanical Keyboard - Rs.4200.0\n4K Monitor - Rs.22500.0',
    lines: [
      { line: 'Iterator<Product> it = catalog.iterator();', meaning: 'Obtains a cursor that supports safe removal mid-traversal.' },
      { line: 'if (it.next().stock() == 0) it.remove();', meaning: 'Safely removes out-of-stock products without ConcurrentModificationException.' },
      { line: 'catalog.sort((a, b) -> ...)', meaning: 'Applies a Comparator lambda to sort remaining products by price ascending.' }
    ],
    mistakes: ['Calling list.remove(item) inside an enhanced for-each loop.', 'Using subtraction (a.price - b.price) inside compare() instead of Integer.compare/Double.compare (causes integer overflow bugs).'],
    interview: [
      { question: 'Comparable vs Comparator?', answer: 'Comparable defines a single natural order inside the class itself (compareTo); Comparator is an external strategy allowing multiple independent sort orders.' }
    ],
    exercises: ['Sort an Employee list by department alphabetically, and break ties by salary descending.']
  }
];

function toSlug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export const CORE_JAVA_TOPICS: TopicItem[] = CORE_SPECS.map((spec, idx) => ({
  id: `core-java-${idx + 1}`,
  courseSlug: 'core-java',
  chapterNumber: idx + 1,
  moduleTitle: spec.moduleTitle,
  slug: toSlug(spec.title),
  title: spec.title,
  difficulty: spec.difficulty,
  estimatedMinutes: 12 + (idx % 4) * 4,
  xpReward: spec.difficulty === 'BEGINNER' ? 50 : spec.difficulty === 'INTERMEDIATE' ? 75 : 100,
  introduction: spec.intro,
  beginnerExplanation: spec.beginner,
  detailedTheory: spec.theory,
  realWorldExample: spec.realWorld,
  syntax: spec.syntax,
  codeExample: spec.code,
  codeLanguage: 'java',
  expectedOutput: spec.output,
  lineByLine: buildCompleteCodeLineNotes(spec.code, 'java', spec.title, spec.lines),
  commonMistakes: spec.mistakes,
  interviewQuestions: spec.interview,
  practiceExercises: spec.exercises,
}));
