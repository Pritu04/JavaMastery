import { CourseSlug } from '../../types/domain';

export interface LogicProgramItem {
  id: string;
  title: string;
  category: 'Number Logic' | 'Series & Math' | 'Array & Search' | 'String Logic';
  difficulty: 'EASY' | 'MEDIUM';
  simpleSummary: string;
  howItWorks: string[];
  dryRun: string;
  code: string;
  output: string;
}

export interface PatternProgramItem {
  id: string;
  title: string;
  category: 'Star Patterns' | 'Number Patterns' | 'Alphabet & Symmetrical';
  difficulty: 'EASY' | 'MEDIUM';
  simpleRule: string;
  loopBreakdown: string[];
  code: string;
  generatePreview: (rows: number) => string;
}

export interface ProgrammingAssignmentItem {
  id: string;
  courseSlug: CourseSlug;
  relatedTopicIds: string[];
  title: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  estimatedMinutes: number;
  problemStatement: string;
  sampleInput: string;
  expectedOutput: string;
  stepByStepPlan: string[];
  codeLanguage: 'java' | 'sql' | 'tsx';
  solutionCode: string;
  solutionExplanation: string;
}

export const LOGIC_PROGRAMS: LogicProgramItem[] = [
  {
    id: 'prog-even-odd',
    title: 'Even or Odd Number Check',
    category: 'Number Logic',
    difficulty: 'EASY',
    simpleSummary:
      'Any whole number cleanly divisible by 2 (remainder 0) is Even; otherwise it is Odd. You can check with modulo (%) or bitwise AND (& 1).',
    howItWorks: [
      'Take an integer n (for example, n = 27).',
      'Compute n % 2 (the remainder after dividing n by 2).',
      'If n % 2 == 0, print "Even"; otherwise print "Odd".',
      'Bonus bitwise trick: (n & 1) == 0 checks the last binary bit directly, which is also Even.',
    ],
    dryRun: 'n = 24 -> 24 % 2 = 0 -> Even | n = 27 -> 27 % 2 = 1 -> Odd',
    code: `import java.util.Scanner;

public class EvenOddProgram {
    public static void main(String[] args) {
        int[] testNumbers = {12, 27, 0, -8};

        for (int num : testNumbers) {
            if (num % 2 == 0) {
                System.out.println(num + " is EVEN (remainder = 0)");
            } else {
                System.out.println(num + " is ODD (remainder = " + (num % 2) + ")");
            }
        }

        // Fast bitwise check (checks the last binary bit)
        int sample = 42;
        System.out.println(sample + " bitwise check: " + ((sample & 1) == 0 ? "EVEN" : "ODD"));
    }
}`,
    output: `12 is EVEN (remainder = 0)
27 is ODD (remainder = 1)
0 is EVEN (remainder = 0)
-8 is EVEN (remainder = 0)
42 bitwise check: EVEN`,
  },
  {
    id: 'prog-fibonacci',
    title: 'Fibonacci Series (First N Terms)',
    category: 'Series & Math',
    difficulty: 'EASY',
    simpleSummary:
      'In a Fibonacci sequence, every next number is the sum of the previous two numbers: 0, 1, 1, 2, 3, 5, 8, 13, 21...',
    howItWorks: [
      'Start with two variables: first = 0 and second = 1.',
      'Loop i from 1 to N (e.g., N = 8 terms).',
      'Print first, compute next = first + second, then shift: first = second and second = next.',
      'Iterative loop runs in O(N) time and O(1) memory — much faster than naive recursion!',
    ],
    dryRun: 'Step 1: print 0, next=0+1=1 | Step 2: print 1, next=1+1=2 | Step 3: print 1, next=1+2=3 | Step 4: print 2, next=2+3=5',
    code: `public class FibonacciSeries {
    public static void main(String[] args) {
        int terms = 10;
        int first = 0, second = 1;

        System.out.print("Fibonacci Series (" + terms + " terms): ");
        for (int i = 1; i <= terms; i++) {
            System.out.print(first + (i < terms ? ", " : ""));
            int next = first + second;
            first = second;
            second = next;
        }
        System.out.println();
    }
}`,
    output: 'Fibonacci Series (10 terms): 0, 1, 1, 2, 3, 5, 8, 13, 21, 34',
  },
  {
    id: 'prog-prime',
    title: 'Prime Number Checker & Range (1 to N)',
    category: 'Series & Math',
    difficulty: 'EASY',
    simpleSummary:
      'A prime number is greater than 1 and has only two positive divisors: 1 and itself (e.g., 2, 3, 5, 7, 11, 13).',
    howItWorks: [
      'Numbers <= 1 are NOT prime.',
      'Check divisors d starting from 2 up to d * d <= n (square root optimization).',
      'If n % d == 0 for any d, return false immediately.',
      'If the loop finishes without dividing evenly, the number is Prime!',
    ],
    dryRun: 'n = 29 -> check d = 2, 3, 4, 5 (since 6*6=36 > 29). None divide 29 -> Prime!',
    code: `public class PrimeNumberProgram {
    static boolean isPrime(int n) {
        if (n <= 1) return false;
        for (int d = 2; d * d <= n; d++) {
            if (n % d == 0) return false;
        }
        return true;
    }

    public static void main(String[] args) {
        int n = 29;
        System.out.println(n + " is Prime? " + isPrime(n));

        System.out.print("Primes from 1 to 30: ");
        for (int i = 1; i <= 30; i++) {
            if (isPrime(i)) System.out.print(i + " ");
        }
        System.out.println();
    }
}`,
    output: `29 is Prime? true
Primes from 1 to 30: 2 3 5 7 11 13 17 19 23 29 `,
  },
  {
    id: 'prog-palindrome',
    title: 'Palindrome Number & String',
    category: 'Number Logic',
    difficulty: 'EASY',
    simpleSummary:
      'A palindrome reads identically forward and backward — like 121, 1331, or "MADAM".',
    howItWorks: [
      'Save a copy of the original number (original = num).',
      'Extract the last digit with digit = num % 10 and build reversed = reversed * 10 + digit.',
      'Shrink num with num /= 10 until num == 0, then compare original == reversed.',
      'For Strings, compare characters from left=0 and right=len-1 moving inward.',
    ],
    dryRun: 'num=121 -> rev=1 (12) -> rev=12 (1) -> rev=121 (0). 121 == 121 -> Palindrome!',
    code: `public class PalindromeProgram {
    static boolean isNumberPalindrome(int num) {
        if (num < 0) return false;
        int original = num, reversed = 0;
        while (num > 0) {
            int digit = num % 10;
            reversed = reversed * 10 + digit;
            num /= 10;
        }
        return original == reversed;
    }

    static boolean isTextPalindrome(String text) {
        String clean = text.replaceAll("\\\\s+", "").toLowerCase();
        int left = 0, right = clean.length() - 1;
        while (left < right) {
            if (clean.charAt(left++) != clean.charAt(right--)) return false;
        }
        return true;
    }

    public static void main(String[] args) {
        System.out.println("12321 palindrome? " + isNumberPalindrome(12321));
        System.out.println("Madam palindrome? " + isTextPalindrome("Madam"));
    }
}`,
    output: `12321 palindrome? true
Madam palindrome? true`,
  },
  {
    id: 'prog-factorial',
    title: 'Factorial of a Number (Loop & Recursion)',
    category: 'Series & Math',
    difficulty: 'EASY',
    simpleSummary:
      'Factorial of n (written n!) is the product of all positive integers from 1 up to n. By definition, 0! = 1.',
    howItWorks: [
      'Use long result = 1 so larger factorials (up to 20!) do not overflow int.',
      'Multiply result *= i for i = 1..n.',
      'Recursive version: base case if (n <= 1) return 1; else return n * factorial(n - 1).',
    ],
    dryRun: '5! = 1 * 2 * 3 * 4 * 5 = 120',
    code: `public class FactorialProgram {
    static long factorialLoop(int n) {
        long result = 1;
        for (int i = 2; i <= n; i++) {
            result *= i;
        }
        return result;
    }

    static long factorialRecursive(int n) {
        if (n <= 1) return 1;
        return n * factorialRecursive(n - 1);
    }

    public static void main(String[] args) {
        int n = 6;
        System.out.println(n + "! (Loop) = " + factorialLoop(n));
        System.out.println(n + "! (Recursive) = " + factorialRecursive(n));
    }
}`,
    output: `6! (Loop) = 720
6! (Recursive) = 720`,
  },
  {
    id: 'prog-armstrong',
    title: 'Armstrong Number Checker',
    category: 'Number Logic',
    difficulty: 'EASY',
    simpleSummary:
      'An Armstrong (narcissistic) number equals the sum of its own digits each raised to the total number of digits (e.g., 153 = 1³ + 5³ + 3³).',
    howItWorks: [
      'Count how many digits exist in n (e.g., 153 has 3 digits; 1634 has 4 digits).',
      'Extract each digit using n % 10 and add Math.pow(digit, digitsCount) to sum.',
      'Compare sum with the original number.',
    ],
    dryRun: '153 -> 1^3 (1) + 5^3 (125) + 3^3 (27) = 153 -> Armstrong!',
    code: `public class ArmstrongNumber {
    static boolean isArmstrong(int num) {
        int original = num;
        int digits = String.valueOf(num).length();
        int sum = 0;

        while (num > 0) {
            int d = num % 10;
            sum += (int) Math.pow(d, digits);
            num /= 10;
        }
        return sum == original;
    }

    public static void main(String[] args) {
        int[] samples = {153, 370, 1634, 125};
        for (int s : samples) {
            System.out.println(s + " -> " + (isArmstrong(s) ? "Armstrong" : "Not Armstrong"));
        }
    }
}`,
    output: `153 -> Armstrong
370 -> Armstrong
1634 -> Armstrong
125 -> Not Armstrong`,
  },
  {
    id: 'prog-reverse-sum',
    title: 'Reverse a Number & Sum of Digits',
    category: 'Number Logic',
    difficulty: 'EASY',
    simpleSummary:
      'Use % 10 to peel off the last digit and / 10 to drop it, letting you both reverse digits and compute their sum in one loop.',
    howItWorks: [
      'While n > 0: digit = n % 10.',
      'Add digit to digitSum += digit.',
      'Append digit to reversed = reversed * 10 + digit, then n /= 10.',
    ],
    dryRun: 'n=482 -> d=2 (sum=2, rev=2) -> d=8 (sum=10, rev=28) -> d=4 (sum=14, rev=284)',
    code: `public class ReverseAndDigitSum {
    public static void main(String[] args) {
        int num = 4829;
        int temp = num;
        int reversed = 0;
        int digitSum = 0;

        while (temp > 0) {
            int digit = temp % 10;
            digitSum += digit;
            reversed = reversed * 10 + digit;
            temp /= 10;
        }

        System.out.println("Original: " + num);
        System.out.println("Reversed: " + reversed);
        System.out.println("Sum of Digits: " + digitSum);
    }
}`,
    output: `Original: 4829
Reversed: 9284
Sum of Digits: 23`,
  },
  {
    id: 'prog-swap',
    title: 'Swap Two Numbers (With & Without Temp)',
    category: 'Number Logic',
    difficulty: 'EASY',
    simpleSummary:
      'Swapping exchanges values between two variables — either cleanly via a 3rd temp variable or in-place using arithmetic/XOR.',
    howItWorks: [
      'With temp: temp = a; a = b; b = temp; (easiest to read and zero overflow risk).',
      'Without temp (arithmetic): a = a + b; b = a - b; a = a - b;',
      'Without temp (bitwise XOR): a = a ^ b; b = a ^ b; a = a ^ b;',
    ],
    dryRun: 'a=10, b=25 -> a=10+25=35 -> b=35-25=10 -> a=35-10=25',
    code: `public class SwapNumbers {
    public static void main(String[] args) {
        int a = 10, b = 25;
        System.out.println("Before: a=" + a + ", b=" + b);

        // Method 1: Without 3rd variable (Arithmetic)
        a = a + b;
        b = a - b;
        a = a - b;
        System.out.println("After Arithmetic Swap: a=" + a + ", b=" + b);

        // Method 2: Bitwise XOR Swap (Swaps back)
        a = a ^ b;
        b = a ^ b;
        a = a ^ b;
        System.out.println("After XOR Swap back: a=" + a + ", b=" + b);
    }
}`,
    output: `Before: a=10, b=25
After Arithmetic Swap: a=25, b=10
After XOR Swap back: a=10, b=25`,
  },
  {
    id: 'prog-second-largest',
    title: 'Largest & Second Largest in Array',
    category: 'Array & Search',
    difficulty: 'EASY',
    simpleSummary:
      'Find both the maximum and second-maximum elements in a single O(N) pass without sorting the whole array.',
    howItWorks: [
      'Initialize first = Integer.MIN_VALUE and second = Integer.MIN_VALUE.',
      'If num > first: demote second = first, then update first = num.',
      'Else if num > second && num != first: update second = num.',
    ],
    dryRun: '[12, 45, 7, 45, 32] -> first=45, second=32 (handles duplicate 45 safely!)',
    code: `public class SecondLargestElement {
    public static void main(String[] args) {
        int[] scores = {12, 45, 7, 45, 32, 19};
        int first = Integer.MIN_VALUE;
        int second = Integer.MIN_VALUE;

        for (int num : scores) {
            if (num > first) {
                second = first;
                first = num;
            } else if (num > second && num != first) {
                second = num;
            }
        }

        System.out.println("Largest: " + first);
        System.out.println("Second Largest: " + second);
    }
}`,
    output: `Largest: 45
Second Largest: 32`,
  },
  {
    id: 'prog-gcd-lcm',
    title: 'GCD (HCF) & LCM Using Euclid Algorithm',
    category: 'Series & Math',
    difficulty: 'MEDIUM',
    simpleSummary:
      'The Euclidean algorithm finds the Greatest Common Divisor (GCD) by repeatedly replacing (a, b) with (b, a % b), and LCM = (a * b) / GCD.',
    howItWorks: [
      'While b != 0: store rem = a % b, set a = b, b = rem.',
      'When b hits 0, a is the GCD.',
      'Compute LCM safely as (origA / gcd) * origB to avoid overflow.',
    ],
    dryRun: 'gcd(24, 36): 24%36=24 -> gcd(36,24): 36%24=12 -> gcd(24,12): 24%12=0 -> GCD=12, LCM=(24/12)*36=72',
    code: `public class GcdAndLcm {
    static int gcd(int a, int b) {
        while (b != 0) {
            int rem = a % b;
            a = b;
            b = rem;
        }
        return Math.abs(a);
    }

    public static void main(String[] args) {
        int x = 24, y = 36;
        int hcf = gcd(x, y);
        int lcm = (x / hcf) * y;
        System.out.println("GCD(" + x + ", " + y + ") = " + hcf);
        System.out.println("LCM(" + x + ", " + y + ") = " + lcm);
    }
}`,
    output: `GCD(24, 36) = 12
LCM(24, 36) = 72`,
  },
  {
    id: 'prog-vowels-reverse-str',
    title: 'Reverse String & Count Vowels',
    category: 'String Logic',
    difficulty: 'EASY',
    simpleSummary:
      'Walk characters cleanly using StringBuilder or index loops to reverse text and tally vowels/consonants.',
    howItWorks: [
      'Iterate from i = str.length() - 1 down to 0 and append into StringBuilder.',
      'Convert characters to lowercase and check if "aeiou".indexOf(ch) != -1.',
    ],
    dryRun: '"Java" -> reversed "avaJ" | vowels: a, a (count = 2)',
    code: `public class StringLogicDemo {
    public static void main(String[] args) {
        String word = "JavaMastery";
        StringBuilder reversed = new StringBuilder();
        int vowels = 0;

        for (int i = word.length() - 1; i >= 0; i--) {
            char ch = word.charAt(i);
            reversed.append(ch);
            if ("aeiou".indexOf(Character.toLowerCase(ch)) != -1) {
                vowels++;
            }
        }

        System.out.println("Original: " + word);
        System.out.println("Reversed: " + reversed);
        System.out.println("Vowel Count: " + vowels);
    }
}`,
    output: `Original: JavaMastery
Reversed: yretsaMavaJ
Vowel Count: 4`,
  },
  {
    id: 'prog-bubble-binary',
    title: 'Bubble Sort & Binary Search',
    category: 'Array & Search',
    difficulty: 'MEDIUM',
    simpleSummary:
      'Bubble Sort swaps adjacent out-of-order elements until sorted; Binary Search halves the sorted search range in O(log N) steps.',
    howItWorks: [
      'Bubble Sort: nested loop comparing arr[j] > arr[j + 1] and swapping; stops early if a pass makes zero swaps.',
      'Binary Search: set low = 0, high = arr.length - 1, mid = low + (high - low) / 2.',
      'If arr[mid] == target return mid; if target > arr[mid] move low = mid + 1; else high = mid - 1.',
    ],
    dryRun: '[42, 15, 8, 23] -> sorted [8, 15, 23, 42] -> Binary search for 23 finds index 2',
    code: `import java.util.Arrays;

public class SortAndSearch {
    static void bubbleSort(int[] arr) {
        for (int i = 0; i < arr.length - 1; i++) {
            boolean swapped = false;
            for (int j = 0; j < arr.length - 1 - i; j++) {
                if (arr[j] > arr[j + 1]) {
                    int temp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = temp;
                    swapped = true;
                }
            }
            if (!swapped) break;
        }
    }

    static int binarySearch(int[] arr, int target) {
        int low = 0, high = arr.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) return mid;
            if (arr[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1;
    }

    public static void main(String[] args) {
        int[] nums = {42, 15, 8, 23, 91, 4};
        bubbleSort(nums);
        System.out.println("Sorted: " + Arrays.toString(nums));
        System.out.println("Index of 23: " + binarySearch(nums, 23));
    }
}`,
    output: `Sorted: [4, 8, 15, 23, 42, 91]
Index of 23: 3`,
  },
];

export const PATTERN_PROGRAMS: PatternProgramItem[] = [
  {
    id: 'pat-right-triangle',
    title: 'Right-Angled Star Triangle',
    category: 'Star Patterns',
    difficulty: 'EASY',
    simpleRule: 'Row i prints exactly i stars: Row 1 -> 1 star, Row 2 -> 2 stars ... Row N -> N stars.',
    loopBreakdown: [
      'Outer loop (rows): for (int i = 1; i <= n; i++)',
      'Inner loop (stars): for (int j = 1; j <= i; j++) prints "* "',
      'Print System.out.println() at the end of each row to move down.',
    ],
    code: `public class RightStarTriangle {
    public static void main(String[] args) {
        int n = 5;
        for (int i = 1; i <= n; i++) {
            for (int j = 1; j <= i; j++) {
                System.out.print("* ");
            }
            System.out.println();
        }
    }
}`,
    generatePreview: (rows) =>
      Array.from({ length: rows }, (_, i) => '* '.repeat(i + 1).trimEnd()).join('\n'),
  },
  {
    id: 'pat-inverted-triangle',
    title: 'Inverted Right-Angled Star Triangle',
    category: 'Star Patterns',
    difficulty: 'EASY',
    simpleRule: 'Start from N stars on Row 1 and decrease by 1 star each row down to 1.',
    loopBreakdown: [
      'Outer loop (rows): for (int i = n; i >= 1; i--)',
      'Inner loop (stars): for (int j = 1; j <= i; j++) prints "* "',
    ],
    code: `public class InvertedStarTriangle {
    public static void main(String[] args) {
        int n = 5;
        for (int i = n; i >= 1; i--) {
            for (int j = 1; j <= i; j++) {
                System.out.print("* ");
            }
            System.out.println();
        }
    }
}`,
    generatePreview: (rows) =>
      Array.from({ length: rows }, (_, i) => '* '.repeat(rows - i).trimEnd()).join('\n'),
  },
  {
    id: 'pat-pyramid',
    title: 'Centered Full Star Pyramid',
    category: 'Star Patterns',
    difficulty: 'EASY',
    simpleRule: 'Each row i prints (N - i) leading spaces first, followed by i spaced stars (or 2*i - 1 stars).',
    loopBreakdown: [
      'Outer loop: for (int i = 1; i <= n; i++)',
      'Space loop: for (int s = 1; s <= n - i; s++) prints " "',
      'Star loop: for (int j = 1; j <= i; j++) prints "* "',
    ],
    code: `public class FullStarPyramid {
    public static void main(String[] args) {
        int n = 5;
        for (int i = 1; i <= n; i++) {
            for (int s = 1; s <= n - i; s++) {
                System.out.print(" ");
            }
            for (int j = 1; j <= i; j++) {
                System.out.print("* ");
            }
            System.out.println();
        }
    }
}`,
    generatePreview: (rows) =>
      Array.from({ length: rows }, (_, idx) => {
        const i = idx + 1;
        return ' '.repeat(rows - i) + '* '.repeat(i).trimEnd();
      }).join('\n'),
  },
  {
    id: 'pat-inverted-pyramid',
    title: 'Inverted Star Pyramid',
    category: 'Star Patterns',
    difficulty: 'EASY',
    simpleRule: 'Run outer loop from i = N down to 1 while printing (N - i) leading spaces before i stars.',
    loopBreakdown: [
      'Outer loop: for (int i = n; i >= 1; i--)',
      'Spaces: (n - i) spaces to center each shrinking row',
      'Stars: i stars separated by spaces',
    ],
    code: `public class InvertedStarPyramid {
    public static void main(String[] args) {
        int n = 5;
        for (int i = n; i >= 1; i--) {
            for (int s = 1; s <= n - i; s++) {
                System.out.print(" ");
            }
            for (int j = 1; j <= i; j++) {
                System.out.print("* ");
            }
            System.out.println();
        }
    }
}`,
    generatePreview: (rows) =>
      Array.from({ length: rows }, (_, idx) => {
        const i = rows - idx;
        return ' '.repeat(rows - i) + '* '.repeat(i).trimEnd();
      }).join('\n'),
  },
  {
    id: 'pat-diamond',
    title: 'Diamond Star Pattern',
    category: 'Star Patterns',
    difficulty: 'MEDIUM',
    simpleRule: 'Combine an upper pyramid (1..N) with a mirrored lower inverted pyramid (N-1..1).',
    loopBreakdown: [
      'Upper half: i goes 1 to n, prints (n - i) spaces and (2 * i - 1) stars.',
      'Lower half: i goes n - 1 down to 1, prints (n - i) spaces and (2 * i - 1) stars.',
    ],
    code: `public class DiamondPattern {
    public static void main(String[] args) {
        int n = 5;
        // Upper half
        for (int i = 1; i <= n; i++) {
            System.out.print(" ".repeat(n - i));
            System.out.println("*".repeat(2 * i - 1));
        }
        // Lower half
        for (int i = n - 1; i >= 1; i--) {
            System.out.print(" ".repeat(n - i));
            System.out.println("*".repeat(2 * i - 1));
        }
    }
}`,
    generatePreview: (rows) => {
      const lines: string[] = [];
      for (let i = 1; i <= rows; i++) {
        lines.push(' '.repeat(rows - i) + '*'.repeat(2 * i - 1));
      }
      for (let i = rows - 1; i >= 1; i--) {
        lines.push(' '.repeat(rows - i) + '*'.repeat(2 * i - 1));
      }
      return lines.join('\n');
    },
  },
  {
    id: 'pat-hollow-square',
    title: 'Hollow Square Frame',
    category: 'Star Patterns',
    difficulty: 'EASY',
    simpleRule: 'Print "*" only on the outer boundary (first/last row OR first/last column); print spaces inside.',
    loopBreakdown: [
      'Loop i from 1..n (rows) and j from 1..n (columns).',
      'Condition: if (i == 1 || i == n || j == 1 || j == n) print "* "; else print "  ";',
    ],
    code: `public class HollowSquare {
    public static void main(String[] args) {
        int n = 5;
        for (int i = 1; i <= n; i++) {
            for (int j = 1; j <= n; j++) {
                if (i == 1 || i == n || j == 1 || j == n) {
                    System.out.print("* ");
                } else {
                    System.out.print("  ");
                }
            }
            System.out.println();
        }
    }
}`,
    generatePreview: (rows) =>
      Array.from({ length: rows }, (_, rIdx) => {
        const i = rIdx + 1;
        return Array.from({ length: rows }, (_, cIdx) => {
          const j = cIdx + 1;
          return i === 1 || i === rows || j === 1 || j === rows ? '* ' : '  ';
        })
          .join('')
          .trimEnd();
      }).join('\n'),
  },
  {
    id: 'pat-number-triangle',
    title: 'Number Half Pyramid (1 / 1 2 / 1 2 3)',
    category: 'Number Patterns',
    difficulty: 'EASY',
    simpleRule: 'Instead of printing "*", print the column counter j on each row i.',
    loopBreakdown: [
      'Outer loop i goes 1..n.',
      'Inner loop j goes 1..i and prints j + " ".',
    ],
    code: `public class NumberHalfPyramid {
    public static void main(String[] args) {
        int n = 5;
        for (int i = 1; i <= n; i++) {
            for (int j = 1; j <= i; j++) {
                System.out.print(j + " ");
            }
            System.out.println();
        }
    }
}`,
    generatePreview: (rows) =>
      Array.from({ length: rows }, (_, rIdx) =>
        Array.from({ length: rIdx + 1 }, (_, cIdx) => cIdx + 1).join(' ')
      ).join('\n'),
  },
  {
    id: 'pat-floyd',
    title: "Floyd's Triangle (Continuous Numbers)",
    category: 'Number Patterns',
    difficulty: 'EASY',
    simpleRule: 'Keep a single counter variable (num = 1) outside the loops and increment it every time you print.',
    loopBreakdown: [
      'Declare int num = 1 before the outer loop.',
      'Row i prints i numbers, doing System.out.print(num++ + " ").',
    ],
    code: `public class FloydsTriangle {
    public static void main(String[] args) {
        int n = 5;
        int num = 1;
        for (int i = 1; i <= n; i++) {
            for (int j = 1; j <= i; j++) {
                System.out.print(num + " ");
                num++;
            }
            System.out.println();
        }
    }
}`,
    generatePreview: (rows) => {
      let num = 1;
      const out: string[] = [];
      for (let i = 1; i <= rows; i++) {
        const row: number[] = [];
        for (let j = 1; j <= i; j++) row.push(num++);
        out.push(row.join(' '));
      }
      return out.join('\n');
    },
  },
  {
    id: 'pat-pascal',
    title: "Pascal's Triangle",
    category: 'Number Patterns',
    difficulty: 'MEDIUM',
    simpleRule: 'Each number is the sum of the two directly above it. Use val = val * (i - j) / (j + 1) to compute each row cleanly.',
    loopBreakdown: [
      'For row i (0-indexed), start with int val = 1.',
      'Print leading spaces for centering.',
      'For j from 0..i: print val, then update val = val * (i - j) / (j + 1).',
    ],
    code: `public class PascalsTriangle {
    public static void main(String[] args) {
        int n = 5;
        for (int i = 0; i < n; i++) {
            for (int s = 0; s < n - i - 1; s++) {
                System.out.print(" ");
            }
            int val = 1;
            for (int j = 0; j <= i; j++) {
                System.out.print(val + " ");
                val = val * (i - j) / (j + 1);
            }
            System.out.println();
        }
    }
}`,
    generatePreview: (rows) => {
      const out: string[] = [];
      for (let i = 0; i < rows; i++) {
        const pad = ' '.repeat(rows - i - 1);
        let val = 1;
        const vals: number[] = [];
        for (let j = 0; j <= i; j++) {
          vals.push(val);
          val = Math.round((val * (i - j)) / (j + 1));
        }
        out.push(pad + vals.join(' '));
      }
      return out.join('\n');
    },
  },
  {
    id: 'pat-alphabet',
    title: 'Alphabet Triangle (A / A B / A B C)',
    category: 'Alphabet & Symmetrical',
    difficulty: 'EASY',
    simpleRule: "Start each row at char ch = 'A' (or cast (char) ('A' + j)) and increment to the next letter.",
    loopBreakdown: [
      "On row i (0..n-1), loop j from 0..i.",
      "Print (char) ('A' + j) + \" \".",
    ],
    code: `public class AlphabetTriangle {
    public static void main(String[] args) {
        int n = 5;
        for (int i = 0; i < n; i++) {
            for (int j = 0; j <= i; j++) {
                System.out.print((char) ('A' + j) + " ");
            }
            System.out.println();
        }
    }
}`,
    generatePreview: (rows) =>
      Array.from({ length: rows }, (_, i) =>
        Array.from({ length: i + 1 }, (_, j) => String.fromCharCode(65 + j)).join(' ')
      ).join('\n'),
  },
  {
    id: 'pat-binary',
    title: '0-1 Binary Alternating Triangle',
    category: 'Number Patterns',
    difficulty: 'EASY',
    simpleRule: 'Whenever (i + j) is even, print 1; whenever (i + j) is odd, print 0.',
    loopBreakdown: [
      'Loop i from 1..n and j from 1..i.',
      'Check ((i + j) % 2 == 0) ? "1 " : "0 ".',
    ],
    code: `public class BinaryTriangle {
    public static void main(String[] args) {
        int n = 5;
        for (int i = 1; i <= n; i++) {
            for (int j = 1; j <= i; j++) {
                System.out.print(((i + j) % 2 == 0 ? 1 : 0) + " ");
            }
            System.out.println();
        }
    }
}`,
    generatePreview: (rows) =>
      Array.from({ length: rows }, (_, rIdx) => {
        const i = rIdx + 1;
        return Array.from({ length: i }, (_, cIdx) => ((i + cIdx + 1) % 2 === 0 ? '1' : '0')).join(' ');
      }).join('\n'),
  },
  {
    id: 'pat-butterfly',
    title: 'Butterfly Star Pattern',
    category: 'Alphabet & Symmetrical',
    difficulty: 'MEDIUM',
    simpleRule: 'On each row i, print i left stars, then 2*(N - i) middle spaces, then i right stars; then mirror downward.',
    loopBreakdown: [
      'Upper wing (1..n): i stars + 2*(n - i) spaces + i stars.',
      'Lower wing (n..1): i stars + 2*(n - i) spaces + i stars.',
    ],
    code: `public class ButterflyPattern {
    public static void main(String[] args) {
        int n = 4;
        for (int i = 1; i <= n; i++) {
            System.out.println("*".repeat(i) + " ".repeat(2 * (n - i)) + "*".repeat(i));
        }
        for (int i = n; i >= 1; i--) {
            System.out.println("*".repeat(i) + " ".repeat(2 * (n - i)) + "*".repeat(i));
        }
    }
}`,
    generatePreview: (rows) => {
      const lines: string[] = [];
      for (let i = 1; i <= rows; i++) {
        lines.push('*'.repeat(i) + ' '.repeat(2 * (rows - i)) + '*'.repeat(i));
      }
      for (let i = rows; i >= 1; i--) {
        lines.push('*'.repeat(i) + ' '.repeat(2 * (rows - i)) + '*'.repeat(i));
      }
      return lines.join('\n');
    },
  },
];

export const PROGRAMMING_ASSIGNMENTS: ProgrammingAssignmentItem[] = [
  {
    id: 'assign-java-1',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-9', 'core-java-10', 'core-java-11'],
    title: 'Assignment 1: Even/Odd, Prime & Fibonacci Number Analyzer',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Write a Java program that takes an integer N (e.g., 7) and prints: (1) whether N is Even or Odd, (2) whether N is Prime, and (3) the first N terms of the Fibonacci series.',
    sampleInput: 'N = 7',
    expectedOutput: `7 is ODD
7 is PRIME
Fibonacci (7 terms): 0 1 1 2 3 5 8`,
    stepByStepPlan: [
      'Check Even/Odd using (n % 2 == 0).',
      'Write a helper method isPrime(int n) checking divisors up to Math.sqrt(n).',
      'Use two variables first = 0, second = 1 inside a for-loop of N iterations for Fibonacci.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class NumberAnalyzerAssignment {
    static boolean isPrime(int n) {
        if (n <= 1) return false;
        for (int d = 2; d * d <= n; d++) {
            if (n % d == 0) return false;
        }
        return true;
    }

    public static void main(String[] args) {
        int n = 7;
        System.out.println(n + " is " + (n % 2 == 0 ? "EVEN" : "ODD"));
        System.out.println(n + " is " + (isPrime(n) ? "PRIME" : "NOT PRIME"));

        System.out.print("Fibonacci (" + n + " terms): ");
        int a = 0, b = 1;
        for (int i = 1; i <= n; i++) {
            System.out.print(a + " ");
            int next = a + b;
            a = b;
            b = next;
        }
    }
}`,
    solutionExplanation:
      'Separating isPrime into its own helper keeps main() clean and demonstrates modular methods, conditionals, and loops together.',
  },
  {
    id: 'assign-java-2',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-11'],
    title: 'Assignment 2: Star Pyramid & Number Pattern Generator',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Build a PatternPrinter class with two methods: printPyramid(int rows) for a centered star pyramid and printFloydsTriangle(int rows) for continuous numbers.',
    sampleInput: 'rows = 4',
    expectedOutput: `   *
  ***
 *****
*******
---
1
2 3
4 5 6
7 8 9 10`,
    stepByStepPlan: [
      'For the pyramid, print (rows - i) leading spaces followed by (2 * i - 1) stars.',
      'For Floyd’s Triangle, declare int counter = 1 outside the loops and increment after printing.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class PatternAssignment {
    static void printPyramid(int rows) {
        for (int i = 1; i <= rows; i++) {
            for (int s = 1; s <= rows - i; s++) System.out.print(" ");
            for (int j = 1; j <= 2 * i - 1; j++) System.out.print("*");
            System.out.println();
        }
    }

    static void printFloydsTriangle(int rows) {
        int num = 1;
        for (int i = 1; i <= rows; i++) {
            for (int j = 1; j <= i; j++) {
                System.out.print(num++ + " ");
            }
            System.out.println();
        }
    }

    public static void main(String[] args) {
        printPyramid(4);
        System.out.println("---");
        printFloydsTriangle(4);
    }
}`,
    solutionExplanation:
      'Understanding outer loop (rows) vs inner loop (spaces and columns) unlocks every pattern question asked in campus interviews.',
  },
  {
    id: 'assign-java-3',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-12', 'core-java-13', 'core-java-14'],
    title: 'Assignment 3: Palindrome & Array Second-Largest Toolkit',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Given an array of student scores and a string, write methods to (1) find the second largest unique score in one pass and (2) verify whether the string is a palindrome ignoring case.',
    sampleInput: 'scores = {72, 95, 88, 95, 64}, word = "Level"',
    expectedOutput: `Second Largest Score: 88
"Level" is Palindrome: true`,
    stepByStepPlan: [
      'Track first and second initialized to Integer.MIN_VALUE.',
      'Handle duplicate top values using else if (num > second && num != first).',
      'Check palindrome with two pointers from start and end of lowercase String.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class ArrayAndPalindromeAssignment {
    static int secondLargest(int[] arr) {
        int first = Integer.MIN_VALUE, second = Integer.MIN_VALUE;
        for (int v : arr) {
            if (v > first) {
                second = first;
                first = v;
            } else if (v > second && v != first) {
                second = v;
            }
        }
        return second;
    }

    static boolean isPalindrome(String s) {
        String clean = s.toLowerCase();
        int l = 0, r = clean.length() - 1;
        while (l < r) {
            if (clean.charAt(l++) != clean.charAt(r--)) return false;
        }
        return true;
    }

    public static void main(String[] args) {
        int[] scores = {72, 95, 88, 95, 64};
        System.out.println("Second Largest Score: " + secondLargest(scores));
        System.out.println("\\"Level\\" is Palindrome: " + isPalindrome("Level"));
    }
}`,
    solutionExplanation:
      'Single-pass O(N) tracking avoids sorting overhead, while two-pointer comparison checks palindromes in O(N) time and O(1) extra space.',
  },
  {
    id: 'assign-java-4',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-15', 'core-java-16', 'core-java-17', 'core-java-18', 'core-java-19'],
    title: 'Assignment 4: Encapsulated Bank Account with Custom Exception',
    difficulty: 'MEDIUM',
    estimatedMinutes: 30,
    problemStatement:
      'Design a BankAccount class with private balance, deposit(double), and withdraw(double). Throw a custom InsufficientBalanceException if withdrawal exceeds balance.',
    sampleInput: 'deposit(1000), withdraw(400), withdraw(800)',
    expectedOutput: `Deposited 1000.0 | Balance: 1000.0
Withdrew 400.0 | Balance: 600.0
Error: Insufficient balance (available: 600.0)`,
    stepByStepPlan: [
      'Create class InsufficientBalanceException extends RuntimeException.',
      'Keep balance private in BankAccount.',
      'Validate amount > 0 on deposit and amount <= balance on withdraw.',
    ],
    codeLanguage: 'java',
    solutionCode: `class InsufficientBalanceException extends RuntimeException {
    InsufficientBalanceException(String msg) { super(msg); }
}

class BankAccount {
    private double balance;

    public void deposit(double amount) {
        if (amount <= 0) throw new IllegalArgumentException("Deposit must be positive");
        balance += amount;
        System.out.println("Deposited " + amount + " | Balance: " + balance);
    }

    public void withdraw(double amount) {
        if (amount > balance) {
            throw new InsufficientBalanceException("Insufficient balance (available: " + balance + ")");
        }
        balance -= amount;
        System.out.println("Withdrew " + amount + " | Balance: " + balance);
    }
}

public class BankAssignment {
    public static void main(String[] args) {
        BankAccount acc = new BankAccount();
        acc.deposit(1000);
        acc.withdraw(400);
        try {
            acc.withdraw(800);
        } catch (InsufficientBalanceException ex) {
            System.out.println("Error: " + ex.getMessage());
        }
    }
}`,
    solutionExplanation:
      'Combines OOP encapsulation, domain validation, and custom exception handling — exactly how real Spring service classes guard transactions.',
  },
  {
    id: 'assign-java-5',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-25', 'core-java-32', 'core-java-33'],
    title: 'Assignment 5: Word Frequency & Top Scorers via HashMap & Streams',
    difficulty: 'HARD',
    estimatedMinutes: 30,
    problemStatement:
      'Using Java 8 Streams and Collections, count the frequency of each word in a sentence and filter students who scored >= 80 sorted from highest to lowest.',
    sampleInput: '"java spring java sql react java"',
    expectedOutput: `Word Counts: {spring=1, java=3, sql=1, react=1}
Top Scorers: [Aarav (94), Kavya (88)]`,
    stepByStepPlan: [
      'Split the sentence on whitespace and collect with Collectors.groupingBy(w -> w, Collectors.counting()).',
      'Use .stream().filter(s -> s.score() >= 80).sorted(...).toList() on student records.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.*;
import java.util.stream.Collectors;

public class StreamsAssignment {
    record Student(String name, int score) {}

    public static void main(String[] args) {
        String text = "java spring java sql react java";
        Map<String, Long> counts = Arrays.stream(text.split("\\\\s+"))
                .collect(Collectors.groupingBy(w -> w, Collectors.counting()));
        System.out.println("Word Counts: " + counts);

        List<Student> list = List.of(
                new Student("Rohan", 74),
                new Student("Kavya", 88),
                new Student("Aarav", 94)
        );
        List<String> top = list.stream()
                .filter(s -> s.score() >= 80)
                .sorted((a, b) -> Integer.compare(b.score(), a.score()))
                .map(s -> s.name() + " (" + s.score() + ")")
                .toList();
        System.out.println("Top Scorers: " + top);
    }
}`,
    solutionExplanation:
      'Demonstrates Collectors.groupingBy, Java 17+ records, Stream filtering, sorting, and immutable .toList().',
  },
  {
    id: 'assign-adv-1',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-1', 'advanced-java-4', 'advanced-java-5'],
    title: 'Assignment 6: Safe JDBC PreparedStatement Student Search & Update',
    difficulty: 'MEDIUM',
    estimatedMinutes: 30,
    problemStatement:
      'Write a JDBC method findByCourseAndAwardBonus(Connection con, String course, int xpBonus) using PreparedStatement inside try-with-resources to prevent SQL injection and connection leaks.',
    sampleInput: 'course = "Core Java", xpBonus = 50',
    expectedOutput: 'Updated 3 students with +50 XP safely via PreparedStatement.',
    stepByStepPlan: [
      'Define parameterized SQL with ? placeholders.',
      'Open PreparedStatement inside try (...) so it closes automatically.',
      'Bind parameters using setInt(1, xpBonus) and setString(2, course).',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.sql.*;

public class JdbcAssignment {
    public static int awardCourseBonus(Connection con, String course, int xpBonus) throws SQLException {
        String sql = "UPDATE students SET xp_points = xp_points + ? WHERE track = ?";
        try (PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, xpBonus);
            ps.setString(2, course);
            return ps.executeUpdate();
        }
    }
}`,
    solutionExplanation:
      'PreparedStatement escapes parameters cleanly on the driver/DB side and try-with-resources guarantees deterministic cleanup.',
  },
  {
    id: 'assign-adv-2',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-21', 'advanced-java-22', 'advanced-java-23'],
    title: 'Assignment 7: Spring Boot REST Task Controller with Validation',
    difficulty: 'MEDIUM',
    estimatedMinutes: 35,
    problemStatement:
      'Implement a Spring Boot @RestController exposing GET /api/tasks and POST /api/tasks that validates a DTO (@NotBlank title, @Min(10) xpReward) and returns HTTP 201 Created.',
    sampleInput: 'POST /api/tasks { "title": "Build Streams Lab", "xpReward": 50 }',
    expectedOutput: 'HTTP 201 Created -> { "id": 1, "title": "Build Streams Lab", "xpReward": 50 }',
    stepByStepPlan: [
      'Create TaskDto record with @NotBlank and @Min annotations.',
      'Inject TaskService via constructor injection.',
      'Annotate POST parameter with @Valid @RequestBody and return ResponseEntity.status(201).',
    ],
    codeLanguage: 'java',
    solutionCode: `import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

record CreateTaskDto(@NotBlank String title, @Min(10) int xpReward) {}

@RestController
@RequestMapping("/api/tasks")
public class TaskController {
    private final List<Map<String, Object>> tasks = new ArrayList<>();

    @GetMapping
    public List<Map<String, Object>> list() {
        return tasks;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> create(@Valid @RequestBody CreateTaskDto dto) {
        Map<String, Object> item = Map.of(
                "id", tasks.size() + 1,
                "title", dto.title().trim(),
                "xpReward", dto.xpReward()
        );
        tasks.add(item);
        return ResponseEntity.status(HttpStatus.CREATED).body(item);
    }
}`,
    solutionExplanation:
      'Illustrates Spring MVC routing, Java record DTOs, Jakarta Bean Validation (@Valid), and explicit HTTP status responses.',
  },
  {
    id: 'assign-sql-1',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-5', 'sql-12', 'sql-14'],
    title: 'Assignment 8: Student Scores Report with JOIN, GROUP BY & HAVING',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Write a MySQL query joining users and quiz_attempts to list each student’s username, total attempts, and average score—filtering only students with at least 2 attempts, sorted highest average first.',
    sampleInput: 'Tables: users(id, username), quiz_attempts(id, user_id, percentage)',
    expectedOutput: `+-----------+----------+-----------+
| username  | attempts | avg_score |
+-----------+----------+-----------+
| kavya_dev | 4        | 92.50     |
| aarav_dev | 3        | 84.00     |
+-----------+----------+-----------+`,
    stepByStepPlan: [
      'Start FROM users u INNER JOIN quiz_attempts qa ON qa.user_id = u.id.',
      'GROUP BY u.id, u.username.',
      'Use HAVING COUNT(*) >= 2 and ORDER BY avg_score DESC.',
    ],
    codeLanguage: 'sql',
    solutionCode: `SELECT u.username,
       COUNT(qa.id) AS attempts,
       ROUND(AVG(qa.percentage), 2) AS avg_score
FROM users u
INNER JOIN quiz_attempts qa ON qa.user_id = u.id
GROUP BY u.id, u.username
HAVING COUNT(qa.id) >= 2
ORDER BY avg_score DESC;`,
    solutionExplanation:
      'Demonstrates relational joining, aggregation with ROUND/AVG/COUNT, post-group filtering with HAVING, and deterministic sorting.',
  },
  {
    id: 'assign-sql-2',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-14', 'sql-23'],
    title: 'Assignment 9: Atomic XP Wallet Transfer Transaction',
    difficulty: 'HARD',
    estimatedMinutes: 25,
    problemStatement:
      'Write a MySQL transaction block that safely deducts 100 bonus XP from user #1 and credits 100 XP to user #2, preventing partial updates.',
    sampleInput: 'sender = 1, receiver = 2, amount = 100',
    expectedOutput: 'Both rows update atomically on COMMIT (or neither changes on ROLLBACK).',
    stepByStepPlan: [
      'Begin with START TRANSACTION;.',
      'Deduct only WHERE id = 1 AND xp_points >= 100.',
      'Credit user #2 and finalize with COMMIT;.',
    ],
    codeLanguage: 'sql',
    solutionCode: `START TRANSACTION;

UPDATE users
SET xp_points = xp_points - 100
WHERE id = 1 AND xp_points >= 100;

UPDATE users
SET xp_points = xp_points + 100
WHERE id = 2;

COMMIT;`,
    solutionExplanation:
      'InnoDB row locks and START TRANSACTION guarantee Atomicity and Isolation so concurrent updates never corrupt balances.',
  },
  {
    id: 'assign-react-1',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-6', 'react-js-9', 'react-js-11'],
    title: 'Assignment 10: Interactive Quiz Filter & Live Counter Component',
    difficulty: 'EASY',
    estimatedMinutes: 25,
    problemStatement:
      'Build a React TypeScript component showing a list of Java topics with a live search box, difficulty filter buttons, and a completion toggle counter.',
    sampleInput: 'Search: "Stream" or Difficulty: "INTERMEDIATE"',
    expectedOutput: 'Renders matching topics dynamically with accurate completed count.',
    stepByStepPlan: [
      'Keep searchText, difficulty, and completedIds[] in React useState.',
      'Compute filtered list directly during render (no duplicate filtered state!).',
      'Toggle IDs immutably using prev.includes(id) ? prev.filter(...) : [...prev, id].',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useState } from 'react';

interface Topic { id: string; title: string; level: 'EASY' | 'MEDIUM'; }

export function TopicPracticeWidget({ topics }: { topics: Topic[] }) {
  const [query, setQuery] = useState('');
  const [completed, setCompleted] = useState<string[]>([]);

  const visible = topics.filter(t =>
    t.title.toLowerCase().includes(query.trim().toLowerCase())
  );

  const toggleDone = (id: string) => {
    setCompleted(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  return (
    <div className="space-y-3">
      <p>Completed: {completed.length} / {topics.length}</p>
      <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search..." />
      {visible.map(t => (
        <button key={t.id} onClick={() => toggleDone(t.id)}>
          {completed.includes(t.id) ? '[Done] ' : ''}{t.title}
        </button>
      ))}
    </div>
  );
}`,
    solutionExplanation:
      'Follows React best practices: derived filtering during render, stable key={t.id}, and immutable array updates.',
  },
  {
    id: 'assign-react-2',
    courseSlug: 'react-js',
    relatedTopicIds: ['react-js-12', 'react-js-17', 'react-js-18'],
    title: 'Assignment 11: Fetch Leaderboard with Loading, Error & Abort Cleanup',
    difficulty: 'MEDIUM',
    estimatedMinutes: 30,
    problemStatement:
      'Write a React component that fetches /api/leaderboard inside useEffect, handles loading and error states cleanly, and cancels in-flight fetch on unmount.',
    sampleInput: 'GET /api/leaderboard',
    expectedOutput: 'Displays loading state -> sorted player list (or clean error retry alert).',
    stepByStepPlan: [
      'Create AbortController inside useEffect and pass controller.signal to fetch.',
      'Check if (!res.ok) throw new Error(...) before calling res.json().',
      'Return () => controller.abort() from useEffect cleanup.',
    ],
    codeLanguage: 'tsx',
    solutionCode: `import { useEffect, useState } from 'react';

export function LeaderboardFetcher() {
  const [rows, setRows] = useState<{ rank: number; username: string; xpPoints: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/leaderboard', { signal: controller.signal })
      .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(data => setRows(data.global ?? []))
      .catch(err => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  if (loading) return <p>Loading leaderboard...</p>;
  if (error) return <p>Error: {error}</p>;
  return <ul>{rows.map(r => <li key={r.username}>#{r.rank} {r.username} ({r.xpPoints} XP)</li>)}</ul>;
}`,
    solutionExplanation:
      'Prevents memory-leak warnings on fast route switches using AbortController and explicit response.ok checks.',
  },
  {
    id: 'assign-ind-salary',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-6', 'core-java-7', 'core-java-8', 'core-java-9'],
    title: 'Assignment 12: Employee Salary & Payroll Calculator (Phase 1)',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Compute gross salary and net take-home pay from Basic Salary by adding HRA (20%), DA (10%), and subtracting Provident Fund (12% of Basic).',
    sampleInput: 'employee = "Rohan Kulkarni", basic = 40000',
    expectedOutput: `Employee: Rohan Kulkarni
Gross Salary: Rs.52000.0
PF Deduction: Rs.4800.0
Net Salary: Rs.47200.0`,
    stepByStepPlan: [
      'Store basic as a double and calculate hra = basic * 0.20 and da = basic * 0.10.',
      'Compute gross = basic + hra + da and pf = basic * 0.12.',
      'Subtract pf from gross to print the final net salary.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class EmployeeSalaryCalculator {
    public static void main(String[] args) {
        String name = "Rohan Kulkarni";
        double basic = 40000;
        double hra = basic * 0.20;
        double da = basic * 0.10;
        double gross = basic + hra + da;
        double pf = basic * 0.12;
        double netSalary = gross - pf;

        System.out.println("Employee: " + name);
        System.out.println("Gross Salary: Rs." + gross);
        System.out.println("PF Deduction: Rs." + pf);
        System.out.println("Net Salary: Rs." + netSalary);
    }
}`,
    solutionExplanation:
      'Practices double arithmetic, percentage operators, and clean console salary slip formatting.',
  },
  {
    id: 'assign-ind-electricity',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-9', 'core-java-10'],
    title: 'Assignment 13: Slab-Based Electricity Bill Generator (Phase 1)',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Calculate an electricity bill for consumed units using progressive slabs: first 100 units @ Rs.3/unit, next 100 units @ Rs.5/unit, above 200 units @ Rs.8/unit, plus Rs.50 meter charge.',
    sampleInput: 'units = 260',
    expectedOutput: `Units Consumed: 260
Energy Charge: Rs.1280.0
Total Bill (+Rs.50 meter fee): Rs.1330.0`,
    stepByStepPlan: [
      'Use if / else if slabs checking units <= 100, units <= 200, and units > 200.',
      'Accumulate only the incremental units in each tier rather than multiplying all units by the top rate.',
      'Add fixed meterFee = 50 at the end.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class ElectricityBillGenerator {
    static double calculateEnergyCharge(int units) {
        if (units <= 100) {
            return units * 3.0;
        } else if (units <= 200) {
            return (100 * 3.0) + ((units - 100) * 5.0);
        } else {
            return (100 * 3.0) + (100 * 5.0) + ((units - 200) * 8.0);
        }
    }

    public static void main(String[] args) {
        int units = 260;
        double energy = calculateEnergyCharge(units);
        double total = energy + 50.0;
        System.out.println("Units Consumed: " + units);
        System.out.println("Energy Charge: Rs." + energy);
        System.out.println("Total Bill (+Rs.50 meter fee): Rs." + total);
    }
}`,
    solutionExplanation:
      'Models real utility slab calculations using multi-branch if-else decision logic and reusable static methods.',
  },
  {
    id: 'assign-ind-atm',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-10', 'core-java-11'],
    title: 'Assignment 14: ATM Banking Menu Simulation (Phase 1)',
    difficulty: 'EASY',
    estimatedMinutes: 25,
    problemStatement:
      'Simulate an ATM menu using switch-case and a transaction loop supporting: 1 (Check Balance), 2 (Deposit), 3 (Withdraw with insufficient-funds guard).',
    sampleInput: 'actions = {1, 2 (deposit 2500), 3 (withdraw 4000), 3 (withdraw 9000)}',
    expectedOutput: `Balance: Rs.5000.0
Deposited Rs.2500.0 -> Balance: Rs.7500.0
Withdrew Rs.4000.0 -> Balance: Rs.3500.0
Declined: Insufficient balance for Rs.9000.0`,
    stepByStepPlan: [
      'Initialize double balance = 5000.0.',
      'Loop over queued ATM choice codes and dispatch with switch (choice).',
      'Check amount > 0 on deposit and amount <= balance before withdrawing.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class AtmSimulation {
    public static void main(String[] args) {
        double balance = 5000.0;
        int[] choices = {1, 2, 3, 3};
        double[] amounts = {0, 2500, 4000, 9000};

        for (int i = 0; i < choices.length; i++) {
            switch (choices[i]) {
                case 1 -> System.out.println("Balance: Rs." + balance);
                case 2 -> {
                    balance += amounts[i];
                    System.out.println("Deposited Rs." + amounts[i] + " -> Balance: Rs." + balance);
                }
                case 3 -> {
                    if (amounts[i] <= balance) {
                        balance -= amounts[i];
                        System.out.println("Withdrew Rs." + amounts[i] + " -> Balance: Rs." + balance);
                    } else {
                        System.out.println("Declined: Insufficient balance for Rs." + amounts[i]);
                    }
                }
                default -> System.out.println("Invalid option");
            }
        }
    }
}`,
    solutionExplanation:
      'Combines loops, arrays, Java 21 switch expressions, and defensive balance checking.',
  },
  {
    id: 'assign-ind-result-inventory',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-11', 'core-java-12', 'core-java-14'],
    title: 'Assignment 15: Student Result & Inventory Stock Calculator (Phase 1)',
    difficulty: 'EASY',
    estimatedMinutes: 25,
    problemStatement:
      'Process an array of 5 subject marks (compute total, percentage, Pass/Fail if all subjects >= 40, and Grade) AND compute remaining warehouse inventory after sales with a reorder alert.',
    sampleInput: 'marks = {78, 84, 91, 69, 88}; openingStock = 50, sold = 44',
    expectedOutput: `Student Total: 410 / 500 | 82.0% | Grade: A | PASS
Inventory Remaining: 6 units -> REORDER ALERT (below 10)`,
    stepByStepPlan: [
      'Sum all marks in a for-each loop while tracking boolean allPassed = mark >= 40.',
      'Compute percentage = total / (double) marks.length and assign letter grade.',
      'Subtract sold from openingStock and print REORDER ALERT if remaining < 10.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class ResultAndInventoryApp {
    public static void main(String[] args) {
        int[] marks = {78, 84, 91, 69, 88};
        int total = 0;
        boolean allPassed = true;
        for (int m : marks) {
            total += m;
            if (m < 40) allPassed = false;
        }
        double pct = total / (double) marks.length;
        String grade = !allPassed ? "F" : pct >= 80 ? "A" : pct >= 60 ? "B" : "C";
        System.out.println("Student Total: " + total + " / 500 | " + pct + "% | Grade: " + grade + " | " + (allPassed ? "PASS" : "FAIL"));

        int openingStock = 50, sold = 44, minThreshold = 10;
        int remaining = openingStock - sold;
        String alert = remaining < minThreshold ? "REORDER ALERT (below " + minThreshold + ")" : "Stock Healthy";
        System.out.println("Inventory Remaining: " + remaining + " units -> " + alert);
    }
}`,
    solutionExplanation:
      'Demonstrates array aggregation, boolean pass flags, type-safe division, and business threshold checks.',
  },
  {
    id: 'assign-ind-oop-emp',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-16', 'core-java-17', 'core-java-18', 'core-java-20', 'core-java-36'],
    title: 'Assignment 16: OOP Employee Management App (Developer, Manager, HR)',
    difficulty: 'MEDIUM',
    estimatedMinutes: 35,
    problemStatement:
      'Implement an abstract Employee base class with Developer, Manager, and HR subclasses overriding calculateBonus(), stored polymorphically in an Employee[] roster.',
    sampleInput: 'Developer(base=60000), Manager(base=85000), HR(base=50000)',
    expectedOutput: `Aanya [Developer] -> Total Pay: Rs.69000.0
Rohan [Manager] -> Total Pay: Rs.102000.0
Meera [HR] -> Total Pay: Rs.55000.0`,
    stepByStepPlan: [
      'Create abstract class Employee with protected name, baseSalary, and abstract double calculateBonus().',
      'Override calculateBonus() in Developer (15%), Manager (20%), and HR (10%).',
      'Iterate over Employee[] array using runtime polymorphism.',
    ],
    codeLanguage: 'java',
    solutionCode: `abstract class StaffMember {
    protected final String name;
    protected final double baseSalary;

    StaffMember(String name, double baseSalary) {
        this.name = name;
        this.baseSalary = baseSalary;
    }

    abstract String roleName();
    abstract double calculateBonus();

    double totalPay() { return baseSalary + calculateBonus(); }
}

class Developer extends StaffMember {
    Developer(String name, double baseSalary) { super(name, baseSalary); }
    @Override String roleName() { return "Developer"; }
    @Override double calculateBonus() { return baseSalary * 0.15; }
}

class Manager extends StaffMember {
    Manager(String name, double baseSalary) { super(name, baseSalary); }
    @Override String roleName() { return "Manager"; }
    @Override double calculateBonus() { return baseSalary * 0.20; }
}

class HR extends StaffMember {
    HR(String name, double baseSalary) { super(name, baseSalary); }
    @Override String roleName() { return "HR"; }
    @Override double calculateBonus() { return baseSalary * 0.10; }
}

public class OopEmployeeApp {
    public static void main(String[] args) {
        StaffMember[] team = {
            new Developer("Aanya", 60000),
            new Manager("Rohan", 85000),
            new HR("Meera", 50000)
        };
        for (StaffMember emp : team) {
            System.out.println(emp.name + " [" + emp.roleName() + "] -> Total Pay: Rs." + emp.totalPay());
        }
    }
}`,
    solutionExplanation:
      'Applies all four OOP pillars together—abstraction, inheritance, encapsulation, and polymorphic dynamic method dispatch.',
  },
  {
    id: 'assign-ind-collections',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-24', 'core-java-25', 'core-java-32', 'core-java-33', 'core-java-37'],
    title: 'Assignment 17: Employee Salary Filter, Duplicate Removal & Product Sort',
    difficulty: 'MEDIUM',
    estimatedMinutes: 30,
    problemStatement:
      'Given employee records and duplicate department tags, remove duplicates with LinkedHashSet, filter employees earning >= 60,000 via Stream API, and sort products by price.',
    sampleInput: 'Departments = ["Eng", "HR", "Eng", "QA"]',
    expectedOutput: `Unique Departments: [Eng, HR, QA]
High Earners: [Rohan (85000), Aanya (72000)]`,
    stepByStepPlan: [
      'Wrap the tag list inside new LinkedHashSet<>(...) to preserve order while removing duplicates.',
      'Use .stream().filter(e -> e.salary() >= 60000).sorted(...).toList() for employee filtering.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.*;

public class CollectionsAndStreamsLab {
    record Emp(String name, String dept, int salary) {}

    public static void main(String[] args) {
        List<String> rawDepts = List.of("Eng", "HR", "Eng", "QA");
        Set<String> uniqueDepts = new LinkedHashSet<>(rawDepts);
        System.out.println("Unique Departments: " + uniqueDepts);

        List<Emp> staff = List.of(
                new Emp("Aanya", "Eng", 72000),
                new Emp("Kiran", "QA", 48000),
                new Emp("Rohan", "Eng", 85000)
        );
        List<String> highEarners = staff.stream()
                .filter(e -> e.salary() >= 60000)
                .sorted((a, b) -> Integer.compare(b.salary(), a.salary()))
                .map(e -> e.name() + " (" + e.salary() + ")")
                .toList();
        System.out.println("High Earners: " + highEarners);
    }
}`,
    solutionExplanation:
      'Demonstrates real-world deduplication with LinkedHashSet and declarative filtering + sorting using Java Streams.',
  },
  {
    id: 'assign-ind-sql-empdb',
    courseSlug: 'sql',
    relatedTopicIds: ['sql-5', 'sql-10', 'sql-12', 'sql-14', 'sql-16'],
    title: 'Assignment 18: Employee Management Database & 30 Industry SQL Queries (Phase 4)',
    difficulty: 'HARD',
    estimatedMinutes: 45,
    problemStatement:
      'Design a 5-table Employee Management Database (Department, Designation, Employee, Salary, Attendance) with foreign keys and run analytical JOIN, GROUP BY, and Subquery reports.',
    sampleInput: 'Tables: department, designation, employee, salary, attendance',
    expectedOutput: `Department payroll totals, 2nd highest salary, attendance summary, and employee master joins executed cleanly.`,
    stepByStepPlan: [
      'Create parent lookup tables first (department, designation) before employee, salary, and attendance.',
      'Enforce FOREIGN KEY constraints linking employee.dept_id and salary.emp_id.',
      'Practice SELECT, WHERE, LIKE, BETWEEN, GROUP BY, HAVING, INNER/LEFT JOIN, Subqueries, and Window Functions.',
    ],
    codeLanguage: 'sql',
    solutionCode: `CREATE TABLE department (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE designation (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE employee (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  dept_id BIGINT NOT NULL,
  designation_id BIGINT NOT NULL,
  FOREIGN KEY (dept_id) REFERENCES department(id),
  FOREIGN KEY (designation_id) REFERENCES designation(id)
);

CREATE TABLE salary (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  emp_id BIGINT NOT NULL,
  net_amount DECIMAL(10,2) NOT NULL,
  pay_month CHAR(7) NOT NULL,
  FOREIGN KEY (emp_id) REFERENCES employee(id)
);

-- Query Examples (from the 30-query lab pack):
-- 1. Department-wise headcount & average salary
SELECT d.name AS department, COUNT(e.id) AS headcount, ROUND(AVG(s.net_amount), 2) AS avg_pay
FROM department d
LEFT JOIN employee e ON e.dept_id = d.id
LEFT JOIN salary s ON s.emp_id = e.id
GROUP BY d.id, d.name
ORDER BY avg_pay DESC;

-- 2. Employees earning above company average (Subquery)
SELECT e.full_name, s.net_amount
FROM employee e
JOIN salary s ON s.emp_id = e.id
WHERE s.net_amount > (SELECT AVG(net_amount) FROM salary);`,
    solutionExplanation:
      'Normalizes Employee, Department, Designation, Salary, and Attendance into 5 clean relational tables ready for Spring Data JPA.',
  },
  {
    id: 'assign-ind-jdbc-console',
    courseSlug: 'advanced-java',
    relatedTopicIds: ['advanced-java-4', 'advanced-java-5', 'advanced-java-31'],
    title: 'Assignment 19: Console Employee Management System (JDBC + Batch + Tx)',
    difficulty: 'HARD',
    estimatedMinutes: 45,
    problemStatement:
      'Build a JDBC DAO class that inserts multiple employees inside a batch transaction (setAutoCommit(false)) and queries department employees with PreparedStatement.',
    sampleInput: 'Department = "Engineering", Bulk Import = 2 Employees',
    expectedOutput: 'Inserted 2 employees atomically | Listed Engineering employees via ResultSet',
    stepByStepPlan: [
      'Open Connection via DriverManager or HikariDataSource inside try-with-resources.',
      'Set con.setAutoCommit(false), batch insert with addBatch()/executeBatch(), then con.commit().',
      'Call con.rollback() inside catch(SQLException) to protect partial writes.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.sql.*;
import java.util.List;

public class EmployeeJdbcDao {
    public void bulkRegister(Connection con, List<String[]> rows) throws SQLException {
        String sql = "INSERT INTO employee(full_name, email, dept_id) VALUES (?, ?, ?)";
        con.setAutoCommit(false);
        try (PreparedStatement ps = con.prepareStatement(sql)) {
            for (String[] row : rows) {
                ps.setString(1, row[0]);
                ps.setString(2, row[1]);
                ps.setLong(3, Long.parseLong(row[2]));
                ps.addBatch();
            }
            ps.executeBatch();
            con.commit();
            System.out.println("Committed " + rows.size() + " employee records.");
        } catch (SQLException ex) {
            con.rollback();
            throw ex;
        }
    }
}`,
    solutionExplanation:
      'Combines parameterized PreparedStatements, batch processing, and atomic rollback protection — the Phase 5 console capstone.',
  }
];
