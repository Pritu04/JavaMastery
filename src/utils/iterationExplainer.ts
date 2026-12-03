import {
  LogicProgramItem,
  PatternProgramItem,
  ProgrammingAssignmentItem,
} from '../data/curriculum/practicePrograms';
import { LoopTraceBlock, runJavaProgram } from './javaRunner';
import { buildCompleteCodeLineNotes } from './detailedNotes';

export interface PatternIterationRow {
  rowLabel: string;
  outerVar: string;
  spacesNote: string;
  innerNote: string;
  outputPreview: string;
}

export interface PatternIterationGuide {
  formulaSummary: string;
  outerLoopRule: string;
  innerLoopRule: string;
  rows: PatternIterationRow[];
}

export function buildPatternIterationGuide(
  pattern: PatternProgramItem,
  n: number
): PatternIterationGuide {
  const previewLines = pattern.generatePreview(n).split('\n');
  const rows: PatternIterationRow[] = [];

  switch (pattern.id) {
    case 'pat-right-triangle': {
      for (let i = 1; i <= n; i++) {
        rows.push({
          rowLabel: `Iter ${i}`,
          outerVar: `i = ${i} (<= ${n})`,
          spacesNote: '0 leading spaces',
          innerNote: `j runs 1..${i} (${i} star${i > 1 ? 's' : ''})`,
          outputPreview: previewLines[i - 1] ?? '',
        });
      }
      return {
        formulaSummary: `Outer loop runs ${n} times (i = 1..${n}). On each row i, the inner loop repeats exactly i times.`,
        outerLoopRule: `for (int i = 1; i <= ${n}; i++) controls which row we are building.`,
        innerLoopRule: `for (int j = 1; j <= i; j++) prints "* " on that row, then println() moves to the next line.`,
        rows,
      };
    }
    case 'pat-inverted-triangle': {
      for (let idx = 0; idx < n; idx++) {
        const i = n - idx;
        rows.push({
          rowLabel: `Iter ${idx + 1}`,
          outerVar: `i = ${i} (>= 1)`,
          spacesNote: '0 leading spaces',
          innerNote: `j runs 1..${i} (${i} star${i > 1 ? 's' : ''})`,
          outputPreview: previewLines[idx] ?? '',
        });
      }
      return {
        formulaSummary: `Outer loop counts DOWN from i = ${n} to 1, shrinking the inner loop limit each pass.`,
        outerLoopRule: `for (int i = ${n}; i >= 1; i--) starts wide and decreases by 1 per row.`,
        innerLoopRule: `for (int j = 1; j <= i; j++) prints i stars before moving down.`,
        rows,
      };
    }
    case 'pat-pyramid': {
      for (let i = 1; i <= n; i++) {
        const spaces = n - i;
        rows.push({
          rowLabel: `Iter ${i}`,
          outerVar: `i = ${i} (<= ${n})`,
          spacesNote: `n - i = ${n} - ${i} = ${spaces} space${spaces === 1 ? '' : 's'}`,
          innerNote: `j runs 1..${i} (${i} spaced star${i > 1 ? 's' : ''})`,
          outputPreview: previewLines[i - 1] ?? '',
        });
      }
      return {
        formulaSummary: `Two sequential inner loops run per row i: first print (n - i) spaces to push stars right, then print i "* " tokens.`,
        outerLoopRule: `for (int i = 1; i <= ${n}; i++) walks top-to-bottom across ${n} rows.`,
        innerLoopRule: `Spaces shrink (${n - 1} -> 0) as stars grow (1 -> ${n}), keeping the pyramid centered.`,
        rows,
      };
    }
    case 'pat-inverted-pyramid': {
      for (let idx = 0; idx < n; idx++) {
        const i = n - idx;
        const spaces = n - i;
        rows.push({
          rowLabel: `Iter ${idx + 1}`,
          outerVar: `i = ${i} (>= 1)`,
          spacesNote: `n - i = ${n} - ${i} = ${spaces} space${spaces === 1 ? '' : 's'}`,
          innerNote: `j runs 1..${i} (${i} spaced star${i > 1 ? 's' : ''})`,
          outputPreview: previewLines[idx] ?? '',
        });
      }
      return {
        formulaSummary: `Outer loop decrements i from ${n} down to 1. As i shrinks, (n - i) spaces increase from 0 to ${n - 1}.`,
        outerLoopRule: `for (int i = ${n}; i >= 1; i--) reverses the pyramid growth.`,
        innerLoopRule: `Leading spaces keep every shorter star row centered under the top edge.`,
        rows,
      };
    }
    case 'pat-diamond': {
      let turn = 1;
      for (let i = 1; i <= n; i++) {
        rows.push({
          rowLabel: `Upper ${turn}`,
          outerVar: `i = ${i}`,
          spacesNote: `${n - i} space${n - i === 1 ? '' : 's'} (n - i)`,
          innerNote: `2*${i} - 1 = ${2 * i - 1} stars`,
          outputPreview: previewLines[turn - 1] ?? '',
        });
        turn++;
      }
      for (let i = n - 1; i >= 1; i--) {
        rows.push({
          rowLabel: `Lower ${turn - n}`,
          outerVar: `i = ${i}`,
          spacesNote: `${n - i} space${n - i === 1 ? '' : 's'} (n - i)`,
          innerNote: `2*${i} - 1 = ${2 * i - 1} stars`,
          outputPreview: previewLines[turn - 1] ?? '',
        });
        turn++;
      }
      return {
        formulaSummary: `Phase 1 builds rows 1..${n} widening by 2 stars per row; Phase 2 mirrors rows ${n - 1}..1 narrowing back to 1 star.`,
        outerLoopRule: `Two separate outer loops prevent repeating the widest middle row twice.`,
        innerLoopRule: `Odd star counts (2*i - 1 = 1, 3, 5, ...) ensure perfect symmetry around a center column.`,
        rows,
      };
    }
    case 'pat-hollow-square': {
      for (let i = 1; i <= n; i++) {
        const isBorderRow = i === 1 || i === n;
        rows.push({
          rowLabel: `Row ${i}`,
          outerVar: `i = ${i}`,
          spacesNote: isBorderRow ? 'Border row -> 0 inner gaps' : `${Math.max(0, n - 2)} inner empty columns`,
          innerNote: isBorderRow
            ? `i==${i === 1 ? '1' : 'n'} is true for all j=1..${n} -> prints ${n} stars`
            : `Prints "* " only at j=1 and j=${n}; prints "  " for j=2..${n - 1}`,
          outputPreview: previewLines[i - 1] ?? '',
        });
      }
      return {
        formulaSummary: `Runs full ${n} x ${n} grid (${n * n} cells). An if/else inside the inner loop checks whether (i, j) touches any boundary edge.`,
        outerLoopRule: `Outer loop walks rows i = 1..${n}; inner loop walks columns j = 1..${n}.`,
        innerLoopRule: `Edge check: (i == 1 || i == n || j == 1 || j == n) prints "* ", otherwise prints two spaces "  ".`,
        rows,
      };
    }
    case 'pat-number-triangle': {
      for (let i = 1; i <= n; i++) {
        rows.push({
          rowLabel: `Iter ${i}`,
          outerVar: `i = ${i}`,
          spacesNote: '0 leading spaces',
          innerNote: `j resets to 1 each row and loops 1..${i}`,
          outputPreview: previewLines[i - 1] ?? '',
        });
      }
      return {
        formulaSummary: `Column counter j starts fresh at 1 on every outer iteration, printing 1 up to i.`,
        outerLoopRule: `for (int i = 1; i <= ${n}; i++) controls maximum number printed on that row.`,
        innerLoopRule: `for (int j = 1; j <= i; j++) prints the current value of j.`,
        rows,
      };
    }
    case 'pat-floyd': {
      let nextVal = 1;
      for (let i = 1; i <= n; i++) {
        const startVal = nextVal;
        const endVal = nextVal + i - 1;
        nextVal = endVal + 1;
        rows.push({
          rowLabel: `Iter ${i}`,
          outerVar: `i = ${i}`,
          spacesNote: `num enters at ${startVal}`,
          innerNote: `j runs ${i} time${i > 1 ? 's' : ''}; prints ${startVal}..${endVal} (num becomes ${nextVal})`,
          outputPreview: previewLines[i - 1] ?? '',
        });
      }
      return {
        formulaSummary: `Unlike Number Triangle, "num" is declared OUTSIDE the outer loop so it keeps counting upward across every row without resetting.`,
        outerLoopRule: `for (int i = 1; i <= ${n}; i++) prints i numbers per line.`,
        innerLoopRule: `Inner loop prints current num and increments num++ after each print.`,
        rows,
      };
    }
    case 'pat-pascal': {
      for (let i = 0; i < n; i++) {
        rows.push({
          rowLabel: `Iter ${i + 1}`,
          outerVar: `i = ${i} (0-indexed)`,
          spacesNote: `${n - i - 1} leading spaces`,
          innerNote: `val starts at 1; updated via val = val * (${i} - j) / (j + 1) across j = 0..${i}`,
          outputPreview: previewLines[i] ?? '',
        });
      }
      return {
        formulaSummary: `Computes binomial coefficients C(i, j) on the fly without arrays by multiplying val * (i - j) / (j + 1) each inner step.`,
        outerLoopRule: `for (int i = 0; i < ${n}; i++) resets val = 1 at the start of every row.`,
        innerLoopRule: `Each j iteration prints val, then calculates the next coefficient from the current val.`,
        rows,
      };
    }
    case 'pat-alphabet': {
      for (let i = 0; i < n; i++) {
        rows.push({
          rowLabel: `Iter ${i + 1}`,
          outerVar: `i = ${i}`,
          spacesNote: '0 leading spaces',
          innerNote: `j runs 0..${i}; ASCII 65 ('A') + j gives '${'A'}'..'${String.fromCharCode(65 + i)}'`,
          outputPreview: previewLines[i] ?? '',
        });
      }
      return {
        formulaSummary: `Characters in Java have numeric Unicode values ('A' = 65). Adding j and casting (char) turns 0, 1, 2 into 'A', 'B', 'C'.`,
        outerLoopRule: `for (int i = 0; i < ${n}; i++) controls row length (i + 1 letters).`,
        innerLoopRule: `for (int j = 0; j <= i; j++) computes (char) ('A' + j).`,
        rows,
      };
    }
    case 'pat-binary': {
      for (let i = 1; i <= n; i++) {
        rows.push({
          rowLabel: `Iter ${i}`,
          outerVar: `i = ${i}`,
          spacesNote: `${i % 2 === 1 ? 'Starts with 1' : 'Starts with 0'} (because i+1 is ${i % 2 === 1 ? 'even' : 'odd'})`,
          innerNote: `j runs 1..${i}; prints 1 if (i + j) % 2 == 0 else 0`,
          outputPreview: previewLines[i - 1] ?? '',
        });
      }
      return {
        formulaSummary: `Whether a cell prints 1 or 0 depends on the parity of (row + column). Adding 1 each column flips even <-> odd every step!`,
        outerLoopRule: `for (int i = 1; i <= ${n}; i++) starts odd rows on 1 and even rows on 0.`,
        innerLoopRule: `((i + j) % 2 == 0 ? 1 : 0) alternates cleanly between 1 and 0.`,
        rows,
      };
    }
    case 'pat-butterfly':
    default: {
      let turn = 1;
      for (let i = 1; i <= n; i++) {
        rows.push({
          rowLabel: `Wing +${turn}`,
          outerVar: `i = ${i}`,
          spacesNote: `2*(${n} - ${i}) = ${2 * (n - i)} middle spaces`,
          innerNote: `${i} left stars + ${2 * (n - i)} spaces + ${i} right stars`,
          outputPreview: previewLines[turn - 1] ?? '',
        });
        turn++;
      }
      for (let i = n; i >= 1; i--) {
        rows.push({
          rowLabel: `Wing -${turn - n}`,
          outerVar: `i = ${i}`,
          spacesNote: `2*(${n} - ${i}) = ${2 * (n - i)} middle spaces`,
          innerNote: `${i} left stars + ${2 * (n - i)} spaces + ${i} right stars`,
          outputPreview: previewLines[turn - 1] ?? '',
        });
        turn++;
      }
      return {
        formulaSummary: `Total line width stays fixed at 2 * ${n} = ${2 * n} characters: left stars + middle spaces + right stars always equals ${2 * n}.`,
        outerLoopRule: `Top half expands wings (i = 1..${n}); bottom half folds them back (i = ${n}..1).`,
        innerLoopRule: `As wings grow by +1 star on each side, the center gap shrinks by -2 spaces.`,
        rows,
      };
    }
  }
}

export interface ProgramExplanationBundle {
  loopNotes: string;
  exitConditionNote: string;
  complexityNote: string;
  liveLoops: LoopTraceBlock[];
  lineByLine: { line: string; meaning: string }[];
}

const LOGIC_META: Record<string, { loopNotes: string; exitConditionNote: string; complexityNote: string }> = {
  'prog-even-odd': {
    loopNotes:
      'Uses an enhanced for-each loop (for (int num : testNumbers)) to inspect every sample number in testNumbers = {12, 27, 0, -8} one by one.',
    exitConditionNote:
      'Stops automatically after visiting all 4 elements in the array (0 manual index counter needed).',
    complexityNote: 'Time: O(N) across N numbers (O(1) per single check) · Space: O(1) extra memory.',
  },
  'prog-fibonacci': {
    loopNotes:
      'Uses a counted for loop (for (int i = 1; i <= terms; i++)) keeping a sliding window of two variables: first and second. On every turn, it prints first, calculates next = first + second, and shifts both variables one step right.',
    exitConditionNote:
      'Stops when i increments to 11 (since 11 <= 10 is false)—guaranteeing exact count of 10 terms.',
    complexityNote: 'Time: O(N) — computes 10 terms in 10 turns · Space: O(1) — only 3 int variables used.',
  },
  'prog-prime': {
    loopNotes:
      'Uses two nested loops conceptually: main() loops i = 1..30, calling isPrime(i), which runs for (int d = 2; d * d <= n; d++) to test divisors up to √n.',
    exitConditionNote:
      'Inner loop stops early the moment n % d == 0 (proving composite), OR when d * d > n (proving Prime!).',
    complexityNote: 'Single isPrime(n): O(√n) time · Range 1..N: O(N √N) time · Space: O(1).',
  },
  'prog-palindrome': {
    loopNotes:
      'Number check uses while (num > 0) to peel digits from right to left (digit = num % 10; reversed = reversed * 10 + digit; num /= 10). String check uses two pointers (left moving right, right moving left) while left < right.',
    exitConditionNote:
      'Number loop stops when num becomes 0 after integer division. String loop stops as soon as characters mismatch or pointers meet in the middle.',
    complexityNote: 'Time: O(digits) or O(length / 2) · Space: O(1) extra memory.',
  },
  'prog-factorial': {
    loopNotes:
      'Iterative version multiplies result *= i from i = 2 up to n. Recursive version pushes n frames onto the call stack until base case n <= 1 returns 1, then multiplies back up.',
    exitConditionNote:
      'Loop stops when i reaches n + 1. Recursion stops at base case if (n <= 1) return 1.',
    complexityNote: 'Loop: O(N) time, O(1) space · Recursion: O(N) time, O(N) stack frames.',
  },
  'prog-armstrong': {
    loopNotes:
      'For each sample number, while (num > 0) extracts the rightmost digit (d = num % 10), raises it to total digit count (Math.pow(d, digits)), adds to sum, and drops the last digit (num /= 10).',
    exitConditionNote:
      'Stops when all digits have been processed and num drops to 0.',
    complexityNote: 'Time: O(D) per number where D = number of digits · Space: O(1).',
  },
  'prog-reverse-sum': {
    loopNotes:
      'Single while (temp > 0) pass processes 4829 right-to-left: digit 9 -> 2 -> 8 -> 4, updating BOTH digitSum and reversed simultaneously.',
    exitConditionNote:
      'Stops after dividing temp by 10 four times (4829 -> 482 -> 48 -> 4 -> 0).',
    complexityNote: 'Time: O(log10 N) (one step per digit) · Space: O(1).',
  },
  'prog-swap': {
    loopNotes:
      'Straight-line sequential execution (no loop): shows how a = a + b combines both values temporarily before subtracting b and a in order.',
    exitConditionNote:
      'Executes once per swap block in constant time.',
    complexityNote: 'Time: O(1) · Space: O(1).',
  },
  'prog-second-largest': {
    loopNotes:
      'Single enhanced for-each pass over {12, 45, 7, 45, 32, 19}. Notice how seeing 45 twice does NOT overwrite second with 45 because of "&& num != first"!',
    exitConditionNote:
      'Stops automatically after examining all 6 array elements once.',
    complexityNote: 'Time: O(N) single pass (faster than O(N log N) sorting) · Space: O(1).',
  },
  'prog-gcd-lcm': {
    loopNotes:
      'Euclid’s while (b != 0) loop replaces (a, b) with (b, a % b) on every turn—shrinking numbers rapidly until the remainder hits 0.',
    exitConditionNote:
      'Stops immediately when b == 0; at that instant, a holds the Greatest Common Divisor.',
    complexityNote: 'Time: O(log(min(a, b))) · Space: O(1).',
  },
  'prog-vowels-reverse-str': {
    loopNotes:
      'Reverse for loop (for (int i = word.length() - 1; i >= 0; i--)) starts at the last character index and steps backward to index 0, reversing and counting vowels in one pass.',
    exitConditionNote:
      'Stops when i decrements to -1 (i >= 0 becomes false).',
    complexityNote: 'Time: O(N) characters (StringBuilder avoids O(N²) string copying) · Space: O(N).',
  },
  'prog-bubble-binary': {
    loopNotes:
      'Bubble Sort runs nested loops: each outer pass i pushes the next largest number to the right end (length - 1 - i) and breaks early if a full pass does zero swaps. Binary Search then halves [low..high] each step.',
    exitConditionNote:
      'Bubble Sort stops after N-1 passes OR early when swapped == false. Binary Search stops as soon as arr[mid] == target OR low > high.',
    complexityNote: 'Bubble Sort: O(N²) worst / O(N) already-sorted · Binary Search: O(log N).',
  },
};

const programTraceCache = new Map<string, ProgramExplanationBundle>();

export function getLogicProgramExplanation(prog: LogicProgramItem): ProgramExplanationBundle {
  const cached = programTraceCache.get(prog.id);
  if (cached) return cached;

  const meta = LOGIC_META[prog.id] ?? {
    loopNotes: 'Executes loop passes sequentially, updating loop state until the stop condition evaluates to false.',
    exitConditionNote: 'Exits cleanly when all inputs/iterations are complete.',
    complexityNote: 'Optimal iterative execution.',
  };

  const run = runJavaProgram(prog.code);
  const bundle: ProgramExplanationBundle = {
    loopNotes: meta.loopNotes,
    exitConditionNote: meta.exitConditionNote,
    complexityNote: meta.complexityNote,
    liveLoops: run.iterationTraces ?? [],
    lineByLine: buildCompleteCodeLineNotes(prog.code, 'java', prog.title),
  };

  programTraceCache.set(prog.id, bundle);
  return bundle;
}

const assignmentTraceCache = new Map<
  string,
  { liveLoops: LoopTraceBlock[]; lineByLine: { line: string; meaning: string }[] }
>();

export function getAssignmentExplanation(assignment: ProgrammingAssignmentItem) {
  const cached = assignmentTraceCache.get(assignment.id);
  if (cached) return cached;

  let liveLoops: LoopTraceBlock[] = [];
  if (assignment.codeLanguage === 'java') {
    const res = runJavaProgram(assignment.solutionCode);
    liveLoops = res.iterationTraces ?? [];
  }

  const result = {
    liveLoops,
    lineByLine: buildCompleteCodeLineNotes(
      assignment.solutionCode,
      assignment.codeLanguage,
      assignment.title
    ),
  };
  assignmentTraceCache.set(assignment.id, result);
  return result;
}

const topicTraceCache = new Map<string, LoopTraceBlock[]>();

export function getTopicLiveLoopTraces(topicId: string, code: string, language: string): LoopTraceBlock[] {
  if (language !== 'java') return [];
  const cached = topicTraceCache.get(topicId);
  if (cached) return cached;

  // Quick guard: only execute topics that actually contain loop syntax in main/methods
  if (!/\b(for|while)\s*\(/.test(code)) {
    topicTraceCache.set(topicId, []);
    return [];
  }

  const res = runJavaProgram(code);
  const traces = res.ok && res.iterationTraces ? res.iterationTraces : [];
  topicTraceCache.set(topicId, traces);
  return traces;
}
