import type { ProgrammingAssignmentItem } from '../practicePrograms.ts';

export const EXTRA_CORE_JAVA_ASSIGNMENTS: ProgrammingAssignmentItem[] = [
  {
    id: 'assign-java-11',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-2', 'core-java-3'],
    title: 'Temperature & BMI Health Metric Converter',
    difficulty: 'EASY',
    estimatedMinutes: 15,
    problemStatement:
      'Write a Java program that converts a body temperature from Celsius to Fahrenheit, calculates a patient BMI from weight (kg) and height (m), and prints the clinical category.',
    sampleInput: 'celsius = 37.5, weightKg = 68.0, heightM = 1.75',
    expectedOutput: `Temp: 37.5 C = 99.5 F (Mild Fever)
BMI: 22.2 -> Normal`,
    stepByStepPlan: [
      'Convert Celsius to Fahrenheit using (celsius * 9.0 / 5.0) + 32.0.',
      'Classify temperature above 99.0 F as "Mild Fever" and otherwise "Normal".',
      'Compute BMI using weightKg / (heightM * heightM) and map < 18.5 Underweight, < 25.0 Normal, else Overweight.',
      'Round formatted values cleanly to 1 decimal place using Math.round(v * 10.0) / 10.0.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class HealthMetrics {
    public static void main(String[] args) {
        double celsius = 37.5;
        double fahrenheit = Math.round(((celsius * 9.0 / 5.0) + 32.0) * 10.0) / 10.0;
        String tempNote = fahrenheit > 99.0 ? "Mild Fever" : "Normal";
        System.out.println("Temp: " + celsius + " C = " + fahrenheit + " F (" + tempNote + ")");

        double weightKg = 68.0;
        double heightM = 1.75;
        double bmi = Math.round((weightKg / (heightM * heightM)) * 10.0) / 10.0;
        String category = bmi < 18.5 ? "Underweight" : bmi < 25.0 ? "Normal" : "Overweight";
        System.out.println("BMI: " + bmi + " -> " + category);
    }
}`,
    solutionExplanation:
      'Uses double floating-point division (9.0 / 5.0 instead of integer 9 / 5) to preserve decimal precision, then applies ternary branching for concise threshold categorization.',
  },
  {
    id: 'assign-java-12',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-5', 'core-java-6'],
    title: 'Calendar Days-in-Month & Leap Year Switch Evaluator',
    difficulty: 'EASY',
    estimatedMinutes: 15,
    problemStatement:
      'Write a Java method getDaysInMonth(int month, int year) using a switch statement and leap-year validation rule to return the exact number of days for any given month and year.',
    sampleInput: 'Pairs: (2, 2024), (2, 2025), (4, 2026), (12, 2026)',
    expectedOutput: `2/2024 -> 29 days (Leap)
2/2025 -> 28 days (Standard)
4/2026 -> 30 days (Standard)
12/2026 -> 31 days (Standard)`,
    stepByStepPlan: [
      'Implement isLeapYear(year): true if (year % 400 == 0) || (year % 4 == 0 && year % 100 != 0).',
      'Switch on month: cases 1,3,5,7,8,10,12 return 31.',
      'Cases 4,6,9,11 return 30; case 2 returns isLeapYear(year) ? 29 : 28.',
      'Print formatted results for multiple sample month-year inputs.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class CalendarDaysEvaluator {
    static boolean isLeapYear(int year) {
        return (year % 400 == 0) || (year % 4 == 0 && year % 100 != 0);
    }

    static int getDaysInMonth(int month, int year) {
        switch (month) {
            case 1: case 3: case 5: case 7: case 8: case 10: case 12:
                return 31;
            case 4: case 6: case 9: case 11:
                return 30;
            case 2:
                return isLeapYear(year) ? 29 : 28;
            default:
                return -1;
        }
    }

    public static void main(String[] args) {
        int[] months = {2, 2, 4, 12};
        int[] years = {2024, 2025, 2026, 2026};
        for (int i = 0; i < months.length; i++) {
            int days = getDaysInMonth(months[i], years[i]);
            String tag = isLeapYear(years[i]) ? "Leap" : "Standard";
            System.out.println(months[i] + "/" + years[i] + " -> " + days + " days (" + tag + ")");
        }
    }
}`,
    solutionExplanation:
      'Groups fall-through switch cases sharing 31 or 30 days while isolating February (case 2) to consult the Gregorian leap-year condition.',
  },
  {
    id: 'assign-java-13',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-7', 'core-java-8'],
    title: 'Multiplication Table & Power Series Generator',
    difficulty: 'EASY',
    estimatedMinutes: 15,
    problemStatement:
      'Generate a formatted multiplication table from 1 to 5 for a given base number, and compute the alternating geometric sum 2^0 + 2^1 + ... + 2^4.',
    sampleInput: 'base = 7, terms = 5',
    expectedOutput: `7 x 1 = 7
7 x 2 = 14
7 x 3 = 21
7 x 4 = 28
7 x 5 = 35
Power Sum (2^0..2^4): 31`,
    stepByStepPlan: [
      'Loop i from 1 to 5 printing base + " x " + i + " = " + (base * i).',
      'Track a running power variable starting at 1, multiplying by 2 each step.',
      'Accumulate sum += power across 5 iterations.',
      'Print the final power sum after the loop terminates.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class MultiplicationAndPowers {
    public static void main(String[] args) {
        int base = 7;
        for (int i = 1; i <= 5; i++) {
            System.out.println(base + " x " + i + " = " + (base * i));
        }

        int power = 1;
        int sum = 0;
        for (int p = 0; p < 5; p++) {
            sum += power;
            power *= 2;
        }
        System.out.println("Power Sum (2^0..2^4): " + sum);
    }
}`,
    solutionExplanation:
      'Demonstrates deterministic single-loop accumulation: updating `power *= 2` on each iteration computes 2^p in O(1) extra work per step.',
  },
  {
    id: 'assign-java-14',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-8', 'core-java-9'],
    title: 'Euclidean GCD, LCM & Co-Prime Verifier',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Implement Euclid’s algorithm to calculate the Greatest Common Divisor (GCD) and Least Common Multiple (LCM) of two integers, and verify whether two numbers are co-prime (GCD == 1).',
    sampleInput: 'Pair 1: (36, 48), Pair 2: (15, 28)',
    expectedOutput: `Pair (36, 48) -> GCD: 12, LCM: 144, Co-Prime: false
Pair (15, 28) -> GCD: 1, LCM: 420, Co-Prime: true`,
    stepByStepPlan: [
      'Write gcd(a, b) with a while loop: while (b != 0) { int temp = b; b = a % b; a = temp; }.',
      'Compute lcm(a, b) safely as (a / gcd(a, b)) * b to avoid multiplication overflow.',
      'Determine co-prime status simply via gcd(a, b) == 1.',
      'Test both (36, 48) and (15, 28).',
    ],
    codeLanguage: 'java',
    solutionCode: `public class GcdLcmSolver {
    static int gcd(int a, int b) {
        a = Math.abs(a);
        b = Math.abs(b);
        while (b != 0) {
            int rem = a % b;
            a = b;
            b = rem;
        }
        return a;
    }

    static int lcm(int a, int b) {
        return (a / gcd(a, b)) * b;
    }

    public static void main(String[] args) {
        int[][] pairs = {{36, 48}, {15, 28}};
        for (int[] p : pairs) {
            int g = gcd(p[0], p[1]);
            int l = lcm(p[0], p[1]);
            System.out.println("Pair (" + p[0] + ", " + p[1] + ") -> GCD: " + g + ", LCM: " + l + ", Co-Prime: " + (g == 1));
        }
    }
}`,
    solutionExplanation:
      'Euclidean division reduces (a, b) to (b, a % b) in logarithmic O(log(min(a, b))) steps. Dividing before multiplying in lcm protects against intermediate integer overflow.',
  },
  {
    id: 'assign-java-15',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-4', 'core-java-13'],
    title: 'Binary-to-Decimal & Decimal-to-Hexadecimal Converter',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Write custom conversion methods without using library radix helpers: convert a binary string into a base-10 integer, and convert a decimal integer into an uppercase hexadecimal string.',
    sampleInput: 'binary = "101101", decimal = 254',
    expectedOutput: `Binary "101101" -> Decimal: 45
Decimal 254 -> Hex: FE`,
    stepByStepPlan: [
      'For binaryToDecimal: scan left to right, multiplying accumulator by 2 and adding (ch - \'0\').',
      'For decimalToHex: keep a String lookup "0123456789ABCDEF".',
      'Repeatedly take rem = n % 16, prepend lookup.charAt(rem) to StringBuilder, and divide n /= 16.',
      'Reverse the StringBuilder before returning.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class BaseConverter {
    static int binaryToDecimal(String bin) {
        int val = 0;
        for (int i = 0; i < bin.length(); i++) {
            val = val * 2 + (bin.charAt(i) - '0');
        }
        return val;
    }

    static String decimalToHex(int n) {
        if (n == 0) return "0";
        String digits = "0123456789ABCDEF";
        StringBuilder sb = new StringBuilder();
        while (n > 0) {
            sb.append(digits.charAt(n % 16));
            n /= 16;
        }
        return sb.reverse().toString();
    }

    public static void main(String[] args) {
        String bin = "101101";
        int dec = 254;
        System.out.println("Binary \\"" + bin + "\\" -> Decimal: " + binaryToDecimal(bin));
        System.out.println("Decimal " + dec + " -> Hex: " + decimalToHex(dec));
    }
}`,
    solutionExplanation:
      'Horner’s method (`val = val * 2 + bit`) converts base-2 digits in a single left-to-right pass, while modulo-16 extraction builds hex digits in reverse order.',
  },
  {
    id: 'assign-java-16',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-10', 'core-java-11'],
    title: 'In-Place Array Left & Right Rotation by K Steps',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Rotate an integer array in-place using O(1) extra memory via the three-step reversal algorithm. Support both right rotation and left rotation by k steps (even when k > length).',
    sampleInput: 'arr = [1, 2, 3, 4, 5, 6, 7], k = 3',
    expectedOutput: `Original: [1, 2, 3, 4, 5, 6, 7]
Right Rotate by 3: [5, 6, 7, 1, 2, 3, 4]
Left Rotate back by 3: [1, 2, 3, 4, 5, 6, 7]`,
    stepByStepPlan: [
      'Normalize k = ((k % n) + n) % n to handle large or zero shifts cleanly.',
      'Write helper reverse(arr, left, right) swapping elements inward.',
      'Right rotate by k: reverse(0, n-1), reverse(0, k-1), reverse(k, n-1).',
      'Left rotate by k: reverse(0, k-1), reverse(k, n-1), reverse(0, n-1).',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.Arrays;

public class ArrayRotation {
    static void reverse(int[] arr, int l, int r) {
        while (l < r) {
            int tmp = arr[l];
            arr[l] = arr[r];
            arr[r] = tmp;
            l++;
            r--;
        }
    }

    static void rotateRight(int[] arr, int k) {
        int n = arr.length;
        k = ((k % n) + n) % n;
        reverse(arr, 0, n - 1);
        reverse(arr, 0, k - 1);
        reverse(arr, k, n - 1);
    }

    static void rotateLeft(int[] arr, int k) {
        int n = arr.length;
        k = ((k % n) + n) % n;
        reverse(arr, 0, k - 1);
        reverse(arr, k, n - 1);
        reverse(arr, 0, n - 1);
    }

    public static void main(String[] args) {
        int[] nums = {1, 2, 3, 4, 5, 6, 7};
        System.out.println("Original: " + Arrays.toString(nums));
        rotateRight(nums, 3);
        System.out.println("Right Rotate by 3: " + Arrays.toString(nums));
        rotateLeft(nums, 3);
        System.out.println("Left Rotate back by 3: " + Arrays.toString(nums));
    }
}`,
    solutionExplanation:
      'Three array reversals move a block of length k across the array boundary in O(N) time and strictly O(1) auxiliary space without allocating a second array.',
  },
  {
    id: 'assign-java-17',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-10', 'core-java-11'],
    title: 'Second Largest & Second Smallest (Distinct Single Pass)',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Find both the second largest and second smallest distinct values in an integer array in a single O(N) scan without sorting.',
    sampleInput: 'nums = [14, 9, 32, 32, 5, 19, 5]',
    expectedOutput: `Array: [14, 9, 32, 32, 5, 19, 5]
Second Smallest: 9
Second Largest: 19`,
    stepByStepPlan: [
      'Initialize firstMax, secondMax = Integer.MIN_VALUE and firstMin, secondMin = Integer.MAX_VALUE.',
      'For each number x: if x > firstMax, shift firstMax to secondMax and update firstMax = x.',
      'Else if x > secondMax && x != firstMax, update secondMax = x (handles duplicate maxes).',
      'Apply symmetric logic to track firstMin and secondMin.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.Arrays;

public class SecondOrderElements {
    public static void main(String[] args) {
        int[] nums = {14, 9, 32, 32, 5, 19, 5};
        int firstMax = Integer.MIN_VALUE, secondMax = Integer.MIN_VALUE;
        int firstMin = Integer.MAX_VALUE, secondMin = Integer.MAX_VALUE;

        for (int x : nums) {
            if (x > firstMax) {
                secondMax = firstMax;
                firstMax = x;
            } else if (x > secondMax && x != firstMax) {
                secondMax = x;
            }

            if (x < firstMin) {
                secondMin = firstMin;
                firstMin = x;
            } else if (x < secondMin && x != firstMin) {
                secondMin = x;
            }
        }

        System.out.println("Array: " + Arrays.toString(nums));
        System.out.println("Second Smallest: " + secondMin);
        System.out.println("Second Largest: " + secondMax);
    }
}`,
    solutionExplanation:
      'Guarding `x != firstMax` and `x != firstMin` prevents duplicate extremes (like two 32s or two 5s) from overwriting the second-best value.',
  },
  {
    id: 'assign-java-18',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-10', 'core-java-11'],
    title: 'Dutch National Flag 0/1/2 In-Place Sort',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Given an array containing only priority codes 0 (Low), 1 (Medium), and 2 (Critical), sort them in ascending order in a single linear pass using three pointers (low, mid, high).',
    sampleInput: 'arr = [2, 0, 2, 1, 1, 0, 1, 2, 0]',
    expectedOutput: `Before: [2, 0, 2, 1, 1, 0, 1, 2, 0]
Sorted: [0, 0, 0, 1, 1, 1, 2, 2, 2]`,
    stepByStepPlan: [
      'Initialize low = 0, mid = 0, high = arr.length - 1.',
      'While mid <= high: if arr[mid] == 0 swap(low, mid) and increment both low and mid.',
      'If arr[mid] == 1, simply increment mid.',
      'If arr[mid] == 2, swap(mid, high) and decrement high only (since swapped value at mid is unexamined).',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.Arrays;

public class DutchFlagPartition {
    static void swap(int[] a, int i, int j) {
        int tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
    }

    public static void main(String[] args) {
        int[] arr = {2, 0, 2, 1, 1, 0, 1, 2, 0};
        System.out.println("Before: " + Arrays.toString(arr));

        int low = 0, mid = 0, high = arr.length - 1;
        while (mid <= high) {
            if (arr[mid] == 0) {
                swap(arr, low++, mid++);
            } else if (arr[mid] == 1) {
                mid++;
            } else {
                swap(arr, mid, high--);
            }
        }
        System.out.println("Sorted: " + Arrays.toString(arr));
    }
}`,
    solutionExplanation:
      'Maintains invariants: [0..low-1] are 0s, [low..mid-1] are 1s, and [high+1..n-1] are 2s. Every element is inspected at most once in O(N) time and O(1) space.',
  },
  {
    id: 'assign-java-19',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-10', 'core-java-11'],
    title: 'Majority Element Finder (Boyer-Moore Voting)',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Find the element appearing strictly more than N/2 times in an array using O(1) extra space with Boyer-Moore Voting, and verify the candidate count in a second pass.',
    sampleInput: 'votes = [2, 2, 1, 1, 1, 2, 2]',
    expectedOutput: `Candidate: 2
Occurrences: 4 / 7 (> 3) -> Majority Confirmed: 2`,
    stepByStepPlan: [
      'Initialize candidate = 0 and count = 0.',
      'Loop through votes: if count == 0, set candidate = v; then add +1 if v == candidate else -1.',
      'Run a second linear pass to count actual frequency of candidate.',
      'Confirm freq > votes.length / 2 before reporting majority.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class BoyerMooreMajority {
    public static void main(String[] args) {
        int[] votes = {2, 2, 1, 1, 1, 2, 2};
        int candidate = 0, count = 0;

        for (int v : votes) {
            if (count == 0) candidate = v;
            count += (v == candidate) ? 1 : -1;
        }

        int freq = 0;
        for (int v : votes) {
            if (v == candidate) freq++;
        }

        System.out.println("Candidate: " + candidate);
        System.out.println("Occurrences: " + freq + " / " + votes.length + " (> " + (votes.length / 2) + ") -> Majority Confirmed: " + (freq > votes.length / 2 ? candidate : -1));
    }
}`,
    solutionExplanation:
      'Pairing every non-majority vote against a majority vote leaves the true majority element standing as the sole survivor when count drops to zero and resets.',
  },
  {
    id: 'assign-java-20',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-10', 'core-java-11'],
    title: 'Binary Search & First/Last Occurrence Bounds',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Given a sorted array with duplicate values, implement binary search to find both the first index and the last index of a target number in O(log N) time.',
    sampleInput: 'arr = [2, 4, 4, 4, 7, 9, 12], target = 4',
    expectedOutput: `Array: [2, 4, 4, 4, 7, 9, 12]
Target 4 -> First Index: 1, Last Index: 3, Count: 3`,
    stepByStepPlan: [
      'Write findBound(arr, target, findFirst): keep ans = -1, low = 0, high = n - 1.',
      'When arr[mid] == target, record ans = mid, then keep searching left (high = mid - 1) if findFirst else right (low = mid + 1).',
      'Compute total count as (last - first + 1) when first != -1.',
      'Print both boundary indices and total duplicate count.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.Arrays;

public class BinarySearchBounds {
    static int findBound(int[] arr, int target, boolean findFirst) {
        int low = 0, high = arr.length - 1, ans = -1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (arr[mid] == target) {
                ans = mid;
                if (findFirst) high = mid - 1;
                else low = mid + 1;
            } else if (arr[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return ans;
    }

    public static void main(String[] args) {
        int[] arr = {2, 4, 4, 4, 7, 9, 12};
        int target = 4;
        int first = findBound(arr, target, true);
        int last = findBound(arr, target, false);
        int count = first == -1 ? 0 : (last - first + 1);

        System.out.println("Array: " + Arrays.toString(arr));
        System.out.println("Target " + target + " -> First Index: " + first + ", Last Index: " + last + ", Count: " + count);
    }
}`,
    solutionExplanation:
      'Instead of returning immediately upon matching `target`, recording `ans = mid` and tightening `high` or `low` locates exact left/right occurrence boundaries in O(log N).',
  },
  {
    id: 'assign-java-21',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-10', 'core-java-11'],
    title: 'Insertion Sort with Shift Telemetry Counter',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Sort an integer array using Insertion Sort and count how many element shifts were performed so you can verify why Insertion Sort excels on nearly sorted data.',
    sampleInput: 'arr = [12, 11, 13, 5, 6]',
    expectedOutput: `Before: [12, 11, 13, 5, 6]
Sorted: [5, 6, 11, 12, 13] (Shifts: 7)`,
    stepByStepPlan: [
      'Loop i from 1 to n - 1, picking key = arr[i] and j = i - 1.',
      'While j >= 0 && arr[j] > key, shift arr[j + 1] = arr[j], decrement j, and increment shifts.',
      'Insert arr[j + 1] = key.',
      'Print the sorted array along with the total shift count.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.Arrays;

public class InsertionSortLab {
    public static void main(String[] args) {
        int[] arr = {12, 11, 13, 5, 6};
        System.out.println("Before: " + Arrays.toString(arr));

        int shifts = 0;
        for (int i = 1; i < arr.length; i++) {
            int key = arr[i];
            int j = i - 1;
            while (j >= 0 && arr[j] > key) {
                arr[j + 1] = arr[j];
                j--;
                shifts++;
            }
            arr[j + 1] = key;
        }
        System.out.println("Sorted: " + Arrays.toString(arr) + " (Shifts: " + shifts + ")");
    }
}`,
    solutionExplanation:
      'Maintains a sorted prefix `[0..i-1]` and slides larger values one slot right to insert `key` cleanly—performing O(N) work on almost-sorted arrays.',
  },
  {
    id: 'assign-java-22',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-11', 'core-java-26'],
    title: 'Merge Overlapping Meeting Intervals',
    difficulty: 'HARD',
    estimatedMinutes: 35,
    problemStatement:
      'Given a collection of meeting time intervals [start, end], merge all overlapping intervals and return the consolidated non-overlapping schedule sorted by start time.',
    sampleInput: '[[1, 3], [8, 10], [2, 6], [15, 18]]',
    expectedOutput: `Merged Schedule: [1, 6], [8, 10], [15, 18]`,
    stepByStepPlan: [
      'Store intervals in a List<int[]> and sort them by start time using a Comparator lambda.',
      'Initialize a merged list starting with the first interval.',
      'For each next interval, compare next[0] <= lastMerged[1]. If overlapping, set lastMerged[1] = Math.max(lastMerged[1], next[1]).',
      'Otherwise append next as a separate disjoint interval.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.ArrayList;
import java.util.List;

public class MergeIntervals {
    public static void main(String[] args) {
        List<int[]> intervals = new ArrayList<>();
        intervals.add(new int[]{1, 3});
        intervals.add(new int[]{8, 10});
        intervals.add(new int[]{2, 6});
        intervals.add(new int[]{15, 18});

        intervals.sort((a, b) -> a[0] - b[0]);

        List<int[]> merged = new ArrayList<>();
        for (int[] cur : intervals) {
            if (merged.isEmpty() || merged.get(merged.size() - 1)[1] < cur[0]) {
                merged.add(new int[]{cur[0], cur[1]});
            } else {
                int[] last = merged.get(merged.size() - 1);
                last[1] = Math.max(last[1], cur[1]);
            }
        }

        StringBuilder out = new StringBuilder("Merged Schedule: ");
        for (int i = 0; i < merged.size(); i++) {
            int[] iv = merged.get(i);
            out.append("[").append(iv[0]).append(", ").append(iv[1]).append("]");
            if (i < merged.size() - 1) out.append(", ");
        }
        System.out.println(out.toString());
    }
}`,
    solutionExplanation:
      'Sorting by start time ensures any overlapping intervals appear adjacently, enabling a single linear sweep to collapse overlapping end bounds.',
  },
  {
    id: 'assign-java-23',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-10', 'core-java-26'],
    title: 'Count Subarrays with Sum Equal to K (Prefix Sum + HashMap)',
    difficulty: 'HARD',
    estimatedMinutes: 35,
    problemStatement:
      'Count the total number of contiguous subarrays whose sum equals target K (supporting negative numbers too) in O(N) time using a Prefix Sum frequency HashMap.',
    sampleInput: 'nums = [3, 4, 7, 2, -3, 1, 4, 2], k = 7',
    expectedOutput: `Subarrays summing to 7: 4`,
    stepByStepPlan: [
      'Create HashMap<Integer, Integer> prefixCount and seed prefixCount.put(0, 1) for subarrays starting at index 0.',
      'Maintain running sum += x as you iterate.',
      'Check if prefixCount contains (sum - k); if so, add prefixCount.get(sum - k) to totalCount.',
      'Increment prefixCount for the current running sum.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.HashMap;

public class SubarraySumEqualsK {
    public static void main(String[] args) {
        int[] nums = {3, 4, 7, 2, -3, 1, 4, 2};
        int k = 7;

        HashMap<Integer, Integer> prefixFreq = new HashMap<>();
        prefixFreq.put(0, 1);

        int runningSum = 0;
        int count = 0;
        for (int x : nums) {
            runningSum += x;
            int needed = runningSum - k;
            if (prefixFreq.containsKey(needed)) {
                count += prefixFreq.get(needed);
            }
            prefixFreq.put(runningSum, prefixFreq.getOrDefault(runningSum, 0) + 1);
        }
        System.out.println("Subarrays summing to " + k + ": " + count);
    }
}`,
    solutionExplanation:
      'Because `sum(i..j) = prefix[j] - prefix[i - 1]`, counting prior prefix sums equal to `runningSum - k` detects every ending subarray in O(1) lookup per step.',
  },
  {
    id: 'assign-java-24',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-12', 'core-java-26'],
    title: 'Longest Substring Without Repeating Characters (Sliding Window)',
    difficulty: 'MEDIUM',
    estimatedMinutes: 30,
    problemStatement:
      'Find the length and substring value of the longest substring with all unique characters using a dynamic two-pointer sliding window and a HashMap of last-seen character positions.',
    sampleInput: 's = "abcabcbb"',
    expectedOutput: `Input: "abcabcbb"
Longest Unique Substring: "abc" (length = 3)`,
    stepByStepPlan: [
      'Maintain HashMap<String, Integer> lastSeen and window start left = 0.',
      'For each right index, extract ch = s.substring(right, right + 1).',
      'If ch was seen inside the current window (>= left), jump left = lastSeen.get(ch) + 1.',
      'Update lastSeen.put(ch, right) and track bestLen and bestStart.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.HashMap;

public class LongestUniqueWindow {
    public static void main(String[] args) {
        String s = "abcabcbb";
        HashMap<String, Integer> lastSeen = new HashMap<>();
        int left = 0, bestLen = 0, bestStart = 0;

        for (int right = 0; right < s.length(); right++) {
            String ch = s.substring(right, right + 1);
            if (lastSeen.containsKey(ch) && lastSeen.get(ch) >= left) {
                left = lastSeen.get(ch) + 1;
            }
            lastSeen.put(ch, right);
            int winLen = right - left + 1;
            if (winLen > bestLen) {
                bestLen = winLen;
                bestStart = left;
            }
        }
        String bestSub = s.substring(bestStart, bestStart + bestLen);
        System.out.println("Input: \\"" + s + "\\"");
        System.out.println("Longest Unique Substring: \\"" + bestSub + "\\" (length = " + bestLen + ")");
    }
}`,
    solutionExplanation:
      'Each character enters and advances the window without backtracking `right`, achieving linear O(N) runtime while capturing the exact longest slice.',
  },
  {
    id: 'assign-java-25',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-10', 'core-java-11'],
    title: '2D Matrix Spiral Clockwise Traversal',
    difficulty: 'HARD',
    estimatedMinutes: 35,
    problemStatement:
      'Traverse a 3x4 2D integer matrix in clockwise spiral order (top row, right column, bottom row, left column) using four shrinking boundary pointers.',
    sampleInput: '[[1,2,3,4], [5,6,7,8], [9,10,11,12]]',
    expectedOutput: `Spiral Order: [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]`,
    stepByStepPlan: [
      'Define top = 0, bottom = rows - 1, left = 0, right = cols - 1.',
      'While top <= bottom && left <= right: traverse top row left..right, then increment top.',
      'Traverse right column top..bottom, then decrement right.',
      'Guard top <= bottom before bottom row (right..left) and left <= right before left column (bottom..top).',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.ArrayList;
import java.util.List;

public class SpiralMatrix {
    public static void main(String[] args) {
        int[][] m = {
            {1, 2, 3, 4},
            {5, 6, 7, 8},
            {9, 10, 11, 12}
        };

        int top = 0, bottom = m.length - 1;
        int left = 0, right = m[0].length - 1;
        List<Integer> order = new ArrayList<>();

        while (top <= bottom && left <= right) {
            for (int c = left; c <= right; c++) order.add(m[top][c]);
            top++;

            for (int r = top; r <= bottom; r++) order.add(m[r][right]);
            right--;

            if (top <= bottom) {
                for (int c = right; c >= left; c--) order.add(m[bottom][c]);
                bottom--;
            }

            if (left <= right) {
                for (int r = bottom; r >= top; r--) order.add(m[r][left]);
                left++;
            }
        }
        System.out.println("Spiral Order: " + order);
    }
}`,
    solutionExplanation:
      'Boundary checks `if (top <= bottom)` and `if (left <= right)` after shrinking top/right prevent duplicate visits on non-square matrices like 3x4.',
  },
  {
    id: 'assign-java-26',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-10', 'core-java-11'],
    title: 'Set Matrix Zeroes (Row & Column Marker)',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Given an MxN grid, whenever an element is 0, set its entire row and entire column to 0 without corrupting subsequent checks.',
    sampleInput: '[[1, 1, 1], [1, 0, 1], [1, 1, 1]]',
    expectedOutput: `[1, 0, 1]
[0, 0, 0]
[1, 0, 1]`,
    stepByStepPlan: [
      'Allocate boolean[] zeroRow and boolean[] zeroCol so original zeroes do not cascade prematurely.',
      'First pass: mark zeroRow[r] = true and zeroCol[c] = true wherever grid[r][c] == 0.',
      'Second pass: set grid[r][c] = 0 if zeroRow[r] || zeroCol[c].',
      'Print each formatted row using Arrays.toString.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.Arrays;

public class SetMatrixZeroes {
    public static void main(String[] args) {
        int[][] grid = {
            {1, 1, 1},
            {1, 0, 1},
            {1, 1, 1}
        };
        int rows = grid.length, cols = grid[0].length;
        boolean[] zeroRow = new boolean[rows];
        boolean[] zeroCol = new boolean[cols];

        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == 0) {
                    zeroRow[r] = true;
                    zeroCol[c] = true;
                }
            }
        }

        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (zeroRow[r] || zeroCol[c]) grid[r][c] = 0;
            }
            System.out.println(Arrays.toString(grid[r]));
        }
    }
}`,
    solutionExplanation:
      'Separating detection (pass 1) from mutation (pass 2) stops newly written zeroes from falsely zeroing out adjacent healthy cells.',
  },
  {
    id: 'assign-java-27',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-12', 'core-java-13'],
    title: 'Longest Common Prefix & Sentence Title-Case Formatter',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Compute the longest common prefix across an array of route strings, and convert an irregular lowercase/uppercase phrase into clean Title Case.',
    sampleInput: 'routes = ["/api/v1/users", "/api/v1/orders", "/api/v1/auth"], phrase = "java FULL stack engineer"',
    expectedOutput: `Common Prefix: "/api/v1/"
Title Case: "Java Full Stack Engineer"`,
    stepByStepPlan: [
      'Initialize prefix = routes[0]; for each route, shorten prefix while !route.startsWith(prefix).',
      'Split phrase on spaces, skip empty tokens, and capitalize first character + lowercase rest.',
      'Rejoin formatted words cleanly with single spaces.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class StringPrefixAndTitleCase {
    static String longestPrefix(String[] words) {
        String prefix = words[0];
        for (int i = 1; i < words.length; i++) {
            while (!words[i].startsWith(prefix)) {
                prefix = prefix.substring(0, prefix.length() - 1);
            }
        }
        return prefix;
    }

    static String toTitleCase(String input) {
        String[] parts = input.trim().split(" ");
        StringBuilder out = new StringBuilder();
        for (String w : parts) {
            if (w.isEmpty()) continue;
            if (out.length() > 0) out.append(" ");
            out.append(w.substring(0, 1).toUpperCase())
               .append(w.substring(1).toLowerCase());
        }
        return out.toString();
    }

    public static void main(String[] args) {
        String[] routes = {"/api/v1/users", "/api/v1/orders", "/api/v1/auth"};
        String phrase = "java FULL stack engineer";
        System.out.println("Common Prefix: \\"" + longestPrefix(routes) + "\\"");
        System.out.println("Title Case: \\"" + toTitleCase(phrase) + "\\"");
    }
}`,
    solutionExplanation:
      'Horizontal prefix shrinking trims characters from the tail until every string shares the prefix. Word normalization splits on whitespace and re-cases each token independently.',
  },
  {
    id: 'assign-java-28',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-12', 'core-java-26'],
    title: 'Group Anagrams by Canonical Frequency Key',
    difficulty: 'MEDIUM',
    estimatedMinutes: 30,
    problemStatement:
      'Group a list of words into buckets of anagrams using a canonical frequency signature key so words with identical letter counts map together.',
    sampleInput: '["eat", "tea", "tan", "ate", "nat", "bat"]',
    expectedOutput: `eat -> [eat, tea, ate]
tan -> [tan, nat]
bat -> [bat]`,
    stepByStepPlan: [
      'Write signature(word) counting frequencies across 26 letters and building a deterministic key string.',
      'Use a HashMap<String, List<String>> (and keep insertion order of unique keys in a List<String>).',
      'For each word, insert it into its canonical key bucket.',
      'Print each bucket using its first word as the group label.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

public class GroupAnagramsLab {
    static String buildKey(String word) {
        int[] freq = new int[26];
        for (int i = 0; i < word.length(); i++) {
            freq[word.charAt(i) - 'a']++;
        }
        StringBuilder sb = new StringBuilder();
        for (int count : freq) {
            sb.append('#').append(count);
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        String[] words = {"eat", "tea", "tan", "ate", "nat", "bat"};
        HashMap<String, List<String>> groups = new HashMap<>();
        List<String> keyOrder = new ArrayList<>();

        for (String w : words) {
            String key = buildKey(w);
            if (!groups.containsKey(key)) {
                groups.put(key, new ArrayList<>());
                keyOrder.add(key);
            }
            groups.get(key).add(w);
        }

        for (String k : keyOrder) {
            List<String> bucket = groups.get(k);
            System.out.println(bucket.get(0) + " -> " + bucket);
        }
    }
}`,
    solutionExplanation:
      'Counting 26 lowercase letters per word creates an O(K) hash key without sorting characters (O(K log K)), preserving deterministic bucket order via `keyOrder`.',
  },
  {
    id: 'assign-java-29',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-9', 'core-java-14'],
    title: 'Recursive Tower of Hanoi & Move Counter',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Solve the Tower of Hanoi puzzle recursively for N = 3 disks moving from rod A to rod C using auxiliary rod B, printing every legal disk transfer and verifying the total 2^N - 1 move count.',
    sampleInput: 'disks = 3 (A -> C via B)',
    expectedOutput: `Move disk 1: A -> C
Move disk 2: A -> B
Move disk 1: C -> B
Move disk 3: A -> C
Move disk 1: B -> A
Move disk 2: B -> C
Move disk 1: A -> C
Total moves: 7`,
    stepByStepPlan: [
      'Base case: when n == 1, print moving disk 1 from src to dest and return 1.',
      'Recursive step 1: move (n - 1) disks from src to aux using dest.',
      'Move bottom disk n directly from src to dest (+1 move).',
      'Recursive step 2: move (n - 1) disks from aux to dest using src.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class TowerOfHanoi {
    static int solve(int n, String src, String aux, String dest) {
        if (n == 1) {
            System.out.println("Move disk 1: " + src + " -> " + dest);
            return 1;
        }
        int moves = 0;
        moves += solve(n - 1, src, dest, aux);
        System.out.println("Move disk " + n + ": " + src + " -> " + dest);
        moves++;
        moves += solve(n - 1, aux, src, dest);
        return moves;
    }

    public static void main(String[] args) {
        int total = solve(3, "A", "B", "C");
        System.out.println("Total moves: " + total);
    }
}`,
    solutionExplanation:
      'Decomposes moving N disks into three smaller subproblems, automatically satisfying the rule that no larger disk rests on a smaller one; total moves always equal 2^N - 1.',
  },
  {
    id: 'assign-java-30',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-15', 'core-java-25'],
    title: 'MinStack Data Structure in O(1) Time',
    difficulty: 'MEDIUM',
    estimatedMinutes: 30,
    problemStatement:
      'Design a MinStack class supporting push(x), pop(), top(), and getMin() all in constant O(1) time by maintaining a synchronized shadow minimum stack.',
    sampleInput: 'Operations: push(5), push(2), push(8), push(1), pop(), getMin(), top()',
    expectedOutput: `Min after pushes: 1
After 1 pop -> Top: 8, Current Min: 2`,
    stepByStepPlan: [
      'Store values in mainStack (ArrayList<Integer>) and running minimums in minStack.',
      'On push(x): push x to mainStack; push Math.min(x, minStack top) to minStack.',
      'On pop(): remove the top element from both mainStack and minStack in lockstep.',
      'getMin() simply reads the top of minStack in O(1).',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.ArrayList;
import java.util.List;

public class MinStackDemo {
    static class MinStack {
        private final List<Integer> data = new ArrayList<>();
        private final List<Integer> mins = new ArrayList<>();

        void push(int x) {
            data.add(x);
            int curMin = mins.isEmpty() ? x : Math.min(x, mins.get(mins.size() - 1));
            mins.add(curMin);
        }

        int pop() {
            mins.remove(mins.size() - 1);
            return data.remove(data.size() - 1);
        }

        int top() {
            return data.get(data.size() - 1);
        }

        int getMin() {
            return mins.get(mins.size() - 1);
        }
    }

    public static void main(String[] args) {
        MinStack stack = new MinStack();
        stack.push(5);
        stack.push(2);
        stack.push(8);
        stack.push(1);
        System.out.println("Min after pushes: " + stack.getMin());
        stack.pop();
        System.out.println("After 1 pop -> Top: " + stack.top() + ", Current Min: " + stack.getMin());
    }
}`,
    solutionExplanation:
      'Pairing every pushed value with the minimum-so-far at that depth ensures popping automatically restores the previous minimum in O(1) without rescanning.',
  },
  {
    id: 'assign-java-31',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-10', 'core-java-25'],
    title: 'Next Greater Element Using Monotonic Stack',
    difficulty: 'HARD',
    estimatedMinutes: 30,
    problemStatement:
      'For each element in an array, find the first strictly greater element to its right (or -1 if none exists) in linear O(N) time using a monotonic decreasing stack of indices.',
    sampleInput: 'arr = [4, 5, 2, 10, 8]',
    expectedOutput: `Input: [4, 5, 2, 10, 8]
Next Greater: [5, 10, 10, -1, -1]`,
    stepByStepPlan: [
      'Pre-fill result array with -1 and maintain a stack (ArrayList) storing unresolved indices.',
      'For each index i: while stack is non-empty and arr[i] > arr[stackTop], pop idx and set res[idx] = arr[i].',
      'Push index i onto the stack.',
      'Print input and result arrays side by side.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class NextGreaterElement {
    public static void main(String[] args) {
        int[] arr = {4, 5, 2, 10, 8};
        int[] res = new int[arr.length];
        for (int i = 0; i < res.length; i++) res[i] = -1;

        List<Integer> stack = new ArrayList<>();
        for (int i = 0; i < arr.length; i++) {
            while (!stack.isEmpty() && arr[i] > arr[stack.get(stack.size() - 1)]) {
                int idx = stack.remove(stack.size() - 1);
                res[idx] = arr[i];
            }
            stack.add(i);
        }

        System.out.println("Input: " + Arrays.toString(arr));
        System.out.println("Next Greater: " + Arrays.toString(res));
    }
}`,
    solutionExplanation:
      'Every index is pushed and popped at most once, keeping total time complexity strictly O(N) instead of O(N^2) nested loops.',
  },
  {
    id: 'assign-java-32',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-17', 'core-java-19'],
    title: 'Polymorphic Payment Strategy Engine (Interfaces)',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Model a checkout engine using a PaymentMethod interface implemented by UpiPayment and CardPayment classes, applying channel-specific processing fees via runtime polymorphism.',
    sampleInput: 'amount = 1000 via UPI (0% fee) and Card (2% fee)',
    expectedOutput: `UPI Payment: Base 1000 + Fee 0 = Total 1000
Card Payment: Base 1000 + Fee 20 = Total 1020`,
    stepByStepPlan: [
      'Define interface PaymentMethod with pay(int amount) and label().',
      'Implement UpiPayment (0% fee) and CardPayment (2% fee).',
      'Write a polymorphic processCheckout(PaymentMethod method, int amount) helper.',
      'Store multiple PaymentMethod objects in a List and run checkout for each.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.ArrayList;
import java.util.List;

public class PaymentStrategyEngine {
    interface PaymentMethod {
        int calculateFee(int amount);
        String label();
    }

    static class UpiPayment implements PaymentMethod {
        public int calculateFee(int amount) { return 0; }
        public String label() { return "UPI Payment"; }
    }

    static class CardPayment implements PaymentMethod {
        public int calculateFee(int amount) { return (amount * 2) / 100; }
        public String label() { return "Card Payment"; }
    }

    static void checkout(PaymentMethod method, int amount) {
        int fee = method.calculateFee(amount);
        System.out.println(method.label() + ": Base " + amount + " + Fee " + fee + " = Total " + (amount + fee));
    }

    public static void main(String[] args) {
        List<PaymentMethod> methods = new ArrayList<>();
        methods.add(new UpiPayment());
        methods.add(new CardPayment());
        for (PaymentMethod m : methods) {
            checkout(m, 1000);
        }
    }
}`,
    solutionExplanation:
      'Demonstrates the Strategy pattern: `checkout()` depends only on the `PaymentMethod` interface, so adding Wallet or NetBanking later requires zero edits to checkout logic.',
  },
  {
    id: 'assign-java-33',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-21', 'core-java-22'],
    title: 'Loan Underwriting Custom Exception Validator',
    difficulty: 'EASY',
    estimatedMinutes: 20,
    problemStatement:
      'Create a custom LoanRejectedException and validate loan applications checking minimum credit score (>= 680) and debt-to-income limit (<= 45%), catching rejections cleanly.',
    sampleInput: 'Applicant 1 (score 740, dti 30), Applicant 2 (score 610, dti 40)',
    expectedOutput: `Approved: Asha (Score 740)
Rejected: Vikram -> Credit score 610 below minimum 680`,
    stepByStepPlan: [
      'Define static class LoanRejectedException extends RuntimeException storing clear reason message.',
      'Implement evaluate(name, score, dti) throwing LoanRejectedException when score < 680 or dti > 45.',
      'Wrap calls in try/catch blocks in main() so failed applications log rejection without crashing.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class LoanUnderwritingLab {
    static class LoanRejectedException extends RuntimeException {
        LoanRejectedException(String message) {
            super(message);
        }
    }

    static void evaluate(String name, int score, int dti) {
        if (score < 680) {
            throw new LoanRejectedException("Credit score " + score + " below minimum 680");
        }
        if (dti > 45) {
            throw new LoanRejectedException("Debt ratio " + dti + "% exceeds 45%");
        }
        System.out.println("Approved: " + name + " (Score " + score + ")");
    }

    public static void main(String[] args) {
        String[] names = {"Asha", "Vikram"};
        int[] scores = {740, 610};
        int[] dtis = {30, 40};

        for (int i = 0; i < names.length; i++) {
            try {
                evaluate(names[i], scores[i], dtis[i]);
            } catch (LoanRejectedException ex) {
                System.out.println("Rejected: " + names[i] + " -> " + ex.getMessage());
            }
        }
    }
}`,
    solutionExplanation:
      'Domain-specific exceptions turn silent magic error codes into explicit, catchable business validation errors with rich diagnostic messages.',
  },
  {
    id: 'assign-java-34',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-25', 'core-java-29'],
    title: 'Multi-Key Student Leaderboard Comparator Sort',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Sort student records by XP descending; when two students tie on XP, break ties alphabetically by username using a lambda Comparator.',
    sampleInput: '[("rohan", 420), ("aanya", 580), ("meera", 420)]',
    expectedOutput: `1. aanya (580 XP)
2. meera (420 XP)
3. rohan (420 XP)`,
    stepByStepPlan: [
      'Create a Student class holding username and xp.',
      'Sort list with (a, b) -> a.xp != b.xp ? (b.xp - a.xp) : a.username.compareTo(b.username).',
      'Print ranked leaderboard rows from 1 to N.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.ArrayList;
import java.util.List;

public class MultiKeyLeaderboardSort {
    static class Student {
        String username;
        int xp;
        Student(String username, int xp) {
            this.username = username;
            this.xp = xp;
        }
    }

    public static void main(String[] args) {
        List<Student> list = new ArrayList<>();
        list.add(new Student("rohan", 420));
        list.add(new Student("aanya", 580));
        list.add(new Student("meera", 420));

        list.sort((a, b) -> {
            if (b.xp != a.xp) return b.xp - a.xp;
            return a.username.compareTo(b.username);
        });

        for (int i = 0; i < list.size(); i++) {
            Student s = list.get(i);
            System.out.println((i + 1) + ". " + s.username + " (" + s.xp + " XP)");
        }
    }
}`,
    solutionExplanation:
      'Returning `b.xp - a.xp` orders scores descending, and falling back to `compareTo` guarantees deterministic alphabetical tie-breaking.',
  },
  {
    id: 'assign-java-35',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-31', 'core-java-32'],
    title: 'Streams API: Active Staff Payroll & Department Count',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Use Java Streams (`filter`, `map`, `collect(Collectors.groupingBy(..., Collectors.counting()))`) to compute total active payroll and department headcount.',
    sampleInput: 'Staff across Engineering, Design, and QA (with 1 inactive record)',
    expectedOutput: `Total Active Payroll: 270000
Engineering Headcount: 2
Design Headcount: 1`,
    stepByStepPlan: [
      'Define Staff(name, dept, salary, active).',
      'Stream active employees, filter(s -> s.active), and sum salaries using mapToInt/reduce or loop.',
      'Group active staff by dept using Collectors.groupingBy(s -> s.dept, Collectors.counting()).',
      'Print total payroll and department counts.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class StreamDepartmentAnalytics {
    static class Staff {
        String name;
        String dept;
        int salary;
        boolean active;
        Staff(String name, String dept, int salary, boolean active) {
            this.name = name;
            this.dept = dept;
            this.salary = salary;
            this.active = active;
        }
    }

    public static void main(String[] args) {
        List<Staff> team = new ArrayList<>();
        team.add(new Staff("Ananya", "Engineering", 95000, true));
        team.add(new Staff("Kabir", "Engineering", 105000, true));
        team.add(new Staff("Tara", "Design", 70000, true));
        team.add(new Staff("Rishi", "QA", 60000, false));

        int totalPayroll = team.stream()
            .filter(s -> s.active)
            .map(s -> s.salary)
            .reduce(0, (a, b) -> a + b);

        Map<String, Long> deptCounts = team.stream()
            .filter(s -> s.active)
            .collect(Collectors.groupingBy(s -> s.dept, Collectors.counting()));

        System.out.println("Total Active Payroll: " + totalPayroll);
        System.out.println("Engineering Headcount: " + deptCounts.get("Engineering"));
        System.out.println("Design Headcount: " + deptCounts.get("Design"));
    }
}`,
    solutionExplanation:
      'Declarative stream pipelines separate filtering, projection, and grouping cleanly without mutating the source list.',
  },
  {
    id: 'assign-java-36',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-33'],
    title: 'Null-Safe Profile Email Extractor Using Optional',
    difficulty: 'EASY',
    estimatedMinutes: 15,
    problemStatement:
      'Safely normalize an optional user email address (trim + lowercase) using Java Optional.ofNullable, map(), filter(), and orElse() without explicit null-pointer if statements.',
    sampleInput: 'Inputs: "  PRITI@JavaMastery.in ", null, "   "',
    expectedOutput: `User 1 -> priti@javamastery.in
User 2 -> support@javamastery.in
User 3 -> support@javamastery.in`,
    stepByStepPlan: [
      'Wrap nullable string in Optional.ofNullable(rawEmail).',
      'Chain .map(s -> s.trim().toLowerCase()) and .filter(s -> !s.isEmpty()).',
      'Supply fallback via .orElse("support@javamastery.in").',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.Optional;

public class OptionalEmailSanitizer {
    static String resolveEmail(String raw) {
        return Optional.ofNullable(raw)
            .map(s -> s.trim().toLowerCase())
            .filter(s -> !s.isEmpty())
            .orElse("support@javamastery.in");
    }

    public static void main(String[] args) {
        System.out.println("User 1 -> " + resolveEmail("  PRITI@JavaMastery.in "));
        System.out.println("User 2 -> " + resolveEmail(null));
        System.out.println("User 3 -> " + resolveEmail("   "));
    }
}`,
    solutionExplanation:
      'Chaining `map` -> `filter` -> `orElse` cleanly handles both `null` inputs and whitespace-only strings in a single null-safe expression.',
  },
  {
    id: 'assign-java-37',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-34'],
    title: 'Invoice Due-Date & SLA Window Calculator (LocalDate)',
    difficulty: 'EASY',
    estimatedMinutes: 15,
    problemStatement:
      'Use java.time.LocalDate to compute a Net-30 invoice due date from an issue date and verify whether a payment date fell within the grace window.',
    sampleInput: 'issueDate = 2026-03-01, paymentDate = 2026-03-28',
    expectedOutput: `Issued: 2026-03-01
Due (Net-30): 2026-03-31
Paid 2026-03-28 -> On Time? true`,
    stepByStepPlan: [
      'Construct issueDate with LocalDate.of(2026, 3, 1).',
      'Add 30 days via issueDate.plusDays(30) (immutable return value).',
      'Check !paidDate.isAfter(dueDate) to confirm on-time settlement.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.time.LocalDate;

public class InvoiceDueCalculator {
    public static void main(String[] args) {
        LocalDate issued = LocalDate.of(2026, 3, 1);
        LocalDate due = issued.plusDays(30);
        LocalDate paid = LocalDate.of(2026, 3, 28);

        System.out.println("Issued: " + issued);
        System.out.println("Due (Net-30): " + due);
        System.out.println("Paid " + paid + " -> On Time? " + !paid.isAfter(due));
    }
}`,
    solutionExplanation:
      '`java.time.LocalDate` is immutable and thread-safe; `plusDays(30)` always returns a new `LocalDate` instance across month boundaries without mutating `issued`.',
  },
  {
    id: 'assign-java-38',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-20', 'core-java-21'],
    title: 'Order Fulfillment State Machine with Transition Guard',
    difficulty: 'MEDIUM',
    estimatedMinutes: 25,
    problemStatement:
      'Build an Order workflow enforcing strict transitions: CREATED -> PAID -> SHIPPED -> DELIVERED. Reject illegal jumps (like CREATED directly to DELIVERED) with clear status messages.',
    sampleInput: 'Transitions: CREATED->PAID, PAID->SHIPPED, then invalid PAID reset attempt',
    expectedOutput: `Order ORD-101: CREATED -> PAID
Order ORD-101: PAID -> SHIPPED
Blocked: Cannot move SHIPPED -> CREATED`,
    stepByStepPlan: [
      'Represent valid lifecycle states clearly (CREATED, PAID, SHIPPED, DELIVERED).',
      'Implement transitionTo(nextState) checking allowed next steps from currentState.',
      'Log valid state advances and safely reject invalid backward/skip transitions.',
    ],
    codeLanguage: 'java',
    solutionCode: `public class OrderStateMachine {
    static class Order {
        String id;
        String status = "CREATED";
        Order(String id) { this.id = id; }

        void advanceTo(String next) {
            boolean allowed =
                (status.equals("CREATED") && next.equals("PAID")) ||
                (status.equals("PAID") && next.equals("SHIPPED")) ||
                (status.equals("SHIPPED") && next.equals("DELIVERED"));

            if (!allowed) {
                System.out.println("Blocked: Cannot move " + status + " -> " + next);
                return;
            }
            System.out.println("Order " + id + ": " + status + " -> " + next);
            status = next;
        }
    }

    public static void main(String[] args) {
        Order order = new Order("ORD-101");
        order.advanceTo("PAID");
        order.advanceTo("SHIPPED");
        order.advanceTo("CREATED");
    }
}`,
    solutionExplanation:
      'Centralizing state transition rules inside the `Order` entity prevents illegal workflow states anywhere in the application.',
  },
  {
    id: 'assign-java-39',
    courseSlug: 'core-java',
    relatedTopicIds: ['core-java-25', 'core-java-26'],
    title: 'Fixed-Capacity LRU Cache Simulator',
    difficulty: 'HARD',
    estimatedMinutes: 35,
    problemStatement:
      'Implement a fixed-capacity (capacity = 2) Least Recently Used (LRU) Cache supporting get(key) and put(key, value) that evicts the least recently accessed key when capacity is exceeded.',
    sampleInput: 'cap=2: put(1,10), put(2,20), get(1), put(3,30) -> evicts key 2',
    expectedOutput: `get(1) -> 10
put(3,30) evicted key: 2
get(2) -> -1, get(3) -> 30
Cache Keys (MRU->LRU): [3, 1]`,
    stepByStepPlan: [
      'Maintain a HashMap<Integer, Integer> store plus an ArrayList<Integer> order tracking recency (index 0 = LRU, end = MRU).',
      'Helper touch(key) removes key from order if present and appends it to the end.',
      'On put(key, val): update map, touch(key); if order.size() > capacity, remove order.remove(0) and delete from map.',
      'On get(key): if absent return -1; otherwise touch(key) and return value.',
    ],
    codeLanguage: 'java',
    solutionCode: `import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

public class LruCacheSimulator {
    static class LruCache {
        private final int capacity;
        private final HashMap<Integer, Integer> map = new HashMap<>();
        private final List<Integer> order = new ArrayList<>();

        LruCache(int capacity) {
            this.capacity = capacity;
        }

        private void touch(int key) {
            for (int i = 0; i < order.size(); i++) {
                if (order.get(i) == key) {
                    order.remove(i);
                    break;
                }
            }
            order.add(key);
        }

        int get(int key) {
            if (!map.containsKey(key)) return -1;
            touch(key);
            return map.get(key);
        }

        Integer put(int key, int value) {
            map.put(key, value);
            touch(key);
            if (order.size() > capacity) {
                int evicted = order.remove(0);
                map.remove(evicted);
                return evicted;
            }
            return null;
        }

        List<Integer> mruKeys() {
            List<Integer> res = new ArrayList<>();
            for (int i = order.size() - 1; i >= 0; i--) res.add(order.get(i));
            return res;
        }
    }

    public static void main(String[] args) {
        LruCache cache = new LruCache(2);
        cache.put(1, 10);
        cache.put(2, 20);
        System.out.println("get(1) -> " + cache.get(1));
        Integer evicted = cache.put(3, 30);
        System.out.println("put(3,30) evicted key: " + evicted);
        System.out.println("get(2) -> " + cache.get(2) + ", get(3) -> " + cache.get(3));
        System.out.println("Cache Keys (MRU->LRU): " + cache.mruKeys());
    }
}`,
    solutionExplanation:
      'Accessing key 1 moves it to the Most Recently Used tail, so when key 3 arrives and exceeds capacity 2, stale key 2 at the head is evicted first.',
  },
];
