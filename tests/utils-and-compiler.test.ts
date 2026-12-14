import assert from 'node:assert/strict';
import test from 'node:test';
import { runJavaProgram, runPracticeSnippet } from '../src/utils/javaRunner.ts';
import {
  buildPatternIterationGuide,
  getAssignmentExplanation,
  getLogicProgramExplanation,
  getTopicLiveLoopTraces,
} from '../src/utils/iterationExplainer.ts';
import {
  buildAssignmentDeepDive,
  buildProgramDeepDive,
  buildProjectStepDeepDive,
  buildTopicDeepDive,
} from '../src/utils/deepDiveBuilder.ts';
import { buildCompleteCodeLineNotes, buildDetailedStudyGuide } from '../src/utils/detailedNotes.ts';
import {
  canAccessTopic,
  formatRoleLabel,
  FREE_LESSON_LIMIT,
  getRemainingFreeLessonCount,
  hasProAccess,
  isAdminOrHigher,
  isFreePreviewProjectStep,
  isFreePreviewTopic,
  isStandardUserRole,
  isSuperAdminRole,
  recordFreeLessonView,
} from '../src/utils/accessControl.ts';
import { getRoleTheme, resolveRoleThemeKey } from '../src/utils/roleTheme.ts';
import {
  buildInviteLinks,
  clearLockedStudentRoomCode,
  encodeRoomSpec,
  getLockedStudentRoomCode,
  setLockedStudentRoomCode,
  slugifyQuizPath,
} from '../src/utils/inviteLink.ts';
import {
  clearSavedLearnSearch,
  getSmartBackInfo,
  loadLearnState,
  performSmartBack,
  saveLearnState,
  trackRouteVisit,
} from '../src/utils/navigationHistory.ts';
import { extractJavaClassName } from '../src/utils/intellijExport.ts';
import {
  base64ToUint8Array,
  buildSubmissionZipBytes,
  formatBytes,
  isLikelyTextFile,
  readBrowserFilesForSubmission,
} from '../src/utils/assignmentFiles.ts';
import { ensureArray, extractApiError, getInMemoryToken, setInMemoryToken } from '../src/services/api.ts';
import { ALL_TOPICS } from '../src/data/curriculum/index.ts';
import { LOGIC_PROGRAMS, PATTERN_PROGRAMS, PROGRAMMING_ASSIGNMENTS } from '../src/data/curriculum/practicePrograms.ts';
import { DEVSPACE_PROJECTS } from '../src/data/projects/devspaceProjects.ts';
import type { AssignmentSubmission, UserProfile } from '../src/types/domain.ts';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

test('javaRunner executes loops, arrays, OOP, collections, streams, Scanner stdin, and catches syntax errors', () => {
  // 1. Loops + execution timeline + iteration traces
  const loopRes = runJavaProgram(`
    public class SumLoop {
      public static void main(String[] args) {
        int sum = 0;
        for (int i = 1; i <= 5; i++) {
          sum += i;
        }
        System.out.println("Sum=" + sum);
      }
    }
  `);
  assert.equal(loopRes.ok, true);
  assert.equal(loopRes.output.trim(), 'Sum=15');
  assert.ok((loopRes.executionTimeline?.length ?? 0) >= 2);
  assert.ok((loopRes.iterationTraces?.length ?? 0) >= 1);

  // 2. Recursion & methods
  const recRes = runJavaProgram(`
    public class FactDemo {
      static int fact(int n) {
        if (n <= 1) return 1;
        return n * fact(n - 1);
      }
      public static void main(String[] args) {
        System.out.println("5! = " + fact(5));
      }
    }
  `);
  assert.equal(recRes.ok, true);
  assert.equal(recRes.output.trim(), '5! = 120');

  // 3. Collections + Java 8 Streams
  const streamRes = runJavaProgram(`
    import java.util.*;
    public class StreamCheck {
      public static void main(String[] args) {
        List<Integer> nums = Arrays.asList(1, 2, 3, 4, 5, 6);
        List<Integer> evens = nums.stream().filter(n -> n % 2 == 0).map(n -> n * 10).toList();
        System.out.println(evens);
      }
    }
  `);
  assert.equal(streamRes.ok, true);
  assert.ok(streamRes.output.includes('20') && streamRes.output.includes('60'));

  // 4. Scanner stdin input
  const stdinRes = runJavaProgram(
    `
    import java.util.Scanner;
    public class InputSum {
      public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int a = sc.nextInt();
        int b = sc.nextInt();
        System.out.println("Total=" + (a + b));
      }
    }
  `,
    '14 28'
  );
  assert.equal(stdinRes.ok, true);
  assert.equal(stdinRes.output.trim(), 'Total=42');

  // 5. Try/Catch runtime error handling
  const tryRes = runJavaProgram(`
    public class SafeDiv {
      public static void main(String[] args) {
        try {
          int x = 10 / 0;
          System.out.println(x);
        } catch (ArithmeticException e) {
          System.out.println("Caught divide-by-zero");
        } finally {
          System.out.println("Cleanup done");
        }
      }
    }
  `);
  assert.equal(tryRes.ok, true);
  assert.ok(tryRes.output.includes('Caught divide-by-zero'));
  assert.ok(tryRes.output.includes('Cleanup done'));

  // 6. Syntax error reporting
  const errRes = runJavaProgram(`
    public class Broken {
      public static void main(String[] args) {
        int a = 10
        System.out.println(a);
      }
    }
  `);
  assert.equal(errRes.ok, false);
  assert.ok(errRes.error && errRes.error.length > 0);

  // 7. Practice snippet modes (SQL & TSX)
  const sqlRes = runPracticeSnippet('SELECT id, full_name FROM students;', 'sql');
  assert.equal(sqlRes.ok, true);
  assert.ok(sqlRes.output.includes('full_name') && sqlRes.output.includes('row(s) in set'));
});

test('iterationExplainer, deepDiveBuilder, and detailedNotes analyze Java, SQL, TSX, patterns, and projects', () => {
  for (const pat of PATTERN_PROGRAMS) {
    const guide = buildPatternIterationGuide(pat, 4);
    const expectedRows = pat.generatePreview(4).split('\n').length;
    assert.ok(guide.formulaSummary.length > 10);
    assert.equal(guide.rows.length, expectedRows, `Pattern guide row mismatch for ${pat.id}`);
  }

  const progBundle = getLogicProgramExplanation(LOGIC_PROGRAMS[0]);
  assert.ok(progBundle.loopNotes.length > 10);
  assert.ok(progBundle.lineByLine.length >= 2);

  const assignExplain = getAssignmentExplanation(PROGRAMMING_ASSIGNMENTS[0]);
  assert.ok(assignExplain.lineByLine.length >= 2);

  const javaTopic = ALL_TOPICS.find((t) => t.codeLanguage === 'java')!;
  const sqlTopic = ALL_TOPICS.find((t) => t.codeLanguage === 'sql')!;
  const tsxTopic = ALL_TOPICS.find((t) => t.codeLanguage === 'tsx')!;

  const javaDive = buildTopicDeepDive(javaTopic);
  const sqlDive = buildTopicDeepDive(sqlTopic);
  const tsxDive = buildTopicDeepDive(tsxTopic);
  assert.ok(javaDive.steps.length >= 1);
  assert.ok(sqlDive.steps.length >= 2);
  assert.ok(tsxDive.steps.length >= 3);

  const progDive = buildProgramDeepDive(LOGIC_PROGRAMS[1]);
  assert.ok(progDive.steps.length >= 1);

  const assignDive = buildAssignmentDeepDive(PROGRAMMING_ASSIGNMENTS[0]);
  assert.ok(assignDive.steps.length >= 1);

  const stepDive = buildProjectStepDeepDive(DEVSPACE_PROJECTS[0], DEVSPACE_PROJECTS[0].steps[10]);
  assert.equal(stepDive.steps.length, 3);

  const traces = getTopicLiveLoopTraces(
    'core-java-loops',
    'public class LoopTest { public static void main(String[] args) { for (int i = 0; i < 3; i++) { System.out.println(i); } } }',
    'java'
  );
  assert.ok(traces.length >= 1);

  const guide = buildDetailedStudyGuide(javaTopic);
  assert.ok(guide.completeLineByLine.length >= 3);
  assert.ok(guide.howItWorksSteps.length === 4);

  const sqlNotes = buildCompleteCodeLineNotes('SELECT id FROM users WHERE active = 1;', 'sql', 'SQL Filter');
  assert.ok(sqlNotes.length >= 1);
  const tsxNotes = buildCompleteCodeLineNotes('const [count, setCount] = useState(0);', 'tsx', 'State Hook');
  assert.ok(tsxNotes[0].meaning.includes('count'));
});

test('accessControl enforces RBAC roles, PRO entitlements, and free lesson limits', () => {
  const prevLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;
  const mockLocal = createMemoryStorage();
  Object.defineProperty(globalThis, 'localStorage', { value: mockLocal, configurable: true });

  try {
    assert.equal(isSuperAdminRole('ROLE_SUPER_ADMIN'), true);
    assert.equal(isSuperAdminRole('ROLE_ADMIN'), false);
    assert.equal(isAdminOrHigher('ROLE_ADMIN'), true);
    assert.equal(isAdminOrHigher('ROLE_USER'), false);
    assert.equal(isStandardUserRole('ROLE_USER'), true);
    assert.equal(isStandardUserRole('ROLE_STUDENT'), true);
    assert.equal(formatRoleLabel('ROLE_SUPER_ADMIN'), 'Super Admin');
    assert.equal(formatRoleLabel('ROLE_ADMIN'), 'Admin');
    assert.equal(formatRoleLabel('ROLE_USER'), 'User');

    const freeUser: UserProfile = {
      id: 10,
      username: 'free_user',
      email: 'free@test.dev',
      fullName: 'Free User',
      role: 'ROLE_USER',
      planTier: 'FREE',
      xpPoints: 100,
      currentLevel: 1,
      levelTitle: 'Code Beginner',
      streakDays: 1,
      completedTopicIds: [],
      completedProjectSteps: [],
      unlockedAchievementCodes: [],
      quizAttemptCount: 0,
      averageQuizScore: 0,
      competitionsPlayed: 0,
      competitionsWon: 0,
    };
    const proUser: UserProfile = { ...freeUser, id: 11, planTier: 'PRO' };
    const adminUser: UserProfile = { ...freeUser, id: 12, role: 'ROLE_ADMIN', planTier: 'FREE' };

    assert.equal(hasProAccess(freeUser), false);
    assert.equal(hasProAccess(proUser), true);
    assert.equal(hasProAccess(adminUser), true);

    assert.equal(isFreePreviewProjectStep(1, 2), true);
    assert.equal(isFreePreviewProjectStep(1, 3), false);
    assert.equal(isFreePreviewProjectStep(2, 1), false);

    const freePreviewTopics = ALL_TOPICS.filter((t) => isFreePreviewTopic(t));
    const lockedTopic = ALL_TOPICS.find((t) => !isFreePreviewTopic(t))!;
    assert.ok(freePreviewTopics.length >= 4);

    assert.deepEqual(canAccessTopic(lockedTopic, freeUser), { allowed: false, reason: 'pro-chapter' });
    assert.deepEqual(canAccessTopic(lockedTopic, proUser), { allowed: true, reason: 'pro' });

    assert.equal(getRemainingFreeLessonCount(), FREE_LESSON_LIMIT);
    recordFreeLessonView(freePreviewTopics[0].id);
    recordFreeLessonView(freePreviewTopics[1].id);
    recordFreeLessonView(freePreviewTopics[2].id);
    assert.equal(getRemainingFreeLessonCount(), 0);

    // Previously viewed topic stays accessible; new 4th free topic hits quota limit
    assert.deepEqual(canAccessTopic(freePreviewTopics[0], freeUser), { allowed: true, reason: 'free-preview' });
    assert.deepEqual(canAccessTopic(freePreviewTopics[3], freeUser), {
      allowed: false,
      reason: 'free-limit-reached',
    });
  } finally {
    if (prevLocalStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      Object.defineProperty(globalThis, 'localStorage', { value: prevLocalStorage, configurable: true });
    }
  }
});

test('roleTheme, inviteLink, navigationHistory, intellijExport, and api utilities behave cleanly', () => {
  const prevSession = (globalThis as { sessionStorage?: Storage }).sessionStorage;
  const prevWindow = (globalThis as { window?: unknown }).window;
  const mockSession = createMemoryStorage();

  Object.defineProperty(globalThis, 'sessionStorage', { value: mockSession, configurable: true });
  Object.defineProperty(globalThis, 'window', {
    value: {
      location: {
        protocol: 'https:',
        host: 'ais-dev-demo123.run.app',
        hostname: 'ais-dev-demo123.run.app',
        origin: 'https://ais-dev-demo123.run.app',
      },
      sessionStorage: mockSession,
    },
    configurable: true,
  });

  try {
    // roleTheme checks distinct color tokens per role
    assert.equal(resolveRoleThemeKey('ROLE_USER', '/dashboard'), 'student');
    assert.equal(resolveRoleThemeKey('ROLE_ADMIN', '/admin'), 'admin');
    assert.equal(resolveRoleThemeKey('ROLE_SUPER_ADMIN', '/super-admin'), 'super-admin');
    const studentTheme = getRoleTheme('student');
    const adminTheme = getRoleTheme('admin');
    const superTheme = getRoleTheme('super-admin');
    assert.ok(studentTheme.heroSection.includes('sky'));
    assert.ok(adminTheme.heroSection.includes('emerald'));
    assert.ok(superTheme.heroSection.includes('purple'));
    assert.ok(studentTheme.notificationCard.includes('amber'));
    assert.ok(adminTheme.notificationCard.includes('indigo'));
    assert.ok(superTheme.notificationCard.includes('rose'));
    assert.notEqual(studentTheme.heroSection, studentTheme.notificationCard);
    assert.notEqual(adminTheme.heroSection, adminTheme.notificationCard);
    assert.notEqual(superTheme.heroSection, superTheme.notificationCard);

    // inviteLink checks
    assert.equal(slugifyQuizPath('Core Java Daily Quiz'), 'core-java-daily-quiz-all-the-best');
    const specEncoded = encodeRoomSpec({ title: 'Stream Sprint', topicId: 'core-java-30', timerSeconds: 20 });
    assert.ok(specEncoded.length > 8);
    const links = buildInviteLinks(42, 'JM-A1B2C3', 'Stream Sprint', { title: 'Stream Sprint' });
    assert.equal(links.isPrivateDevHost, true);
    assert.ok(links.studentInviteUrl.includes('ais-pre-demo123.run.app'));
    assert.ok(links.studentInviteUrl.includes('join=JM-A1B2C3'));
    assert.ok(links.whatsappHref.startsWith('https://wa.me/?text='));

    setLockedStudentRoomCode('jm-test99');
    assert.equal(getLockedStudentRoomCode(), 'JM-TEST99');
    clearLockedStudentRoomCode();
    assert.equal(getLockedStudentRoomCode(), null);

    // navigationHistory checks
    trackRouteVisit('/', '');
    trackRouteVisit('/learn', '?q=streams');
    saveLearnState({ url: '/learn?q=streams', query: 'streams', course: 'core-java', tab: 'syllabus', difficulty: 'ALL' });
    assert.equal(loadLearnState()?.query, 'streams');
    trackRouteVisit('/learn/core-java/java-streams', '');
    const backInfo = getSmartBackInfo('/learn/core-java/java-streams', '');
    assert.equal(backInfo.target, '/learn?q=streams');
    assert.ok(backInfo.label.includes('streams'));
    let navigatedTo = '';
    performSmartBack(backInfo.target, (to) => {
      navigatedTo = to;
    });
    assert.equal(navigatedTo, '/learn?q=streams');
    clearSavedLearnSearch();
    assert.equal(loadLearnState()?.query, '');

    // intellijExport helper
    assert.equal(extractJavaClassName('public class StudentApp { }'), 'StudentApp');
    assert.equal(extractJavaClassName('class HelperOnly {}'), 'HelperOnly');
    assert.equal(extractJavaClassName('int x = 1;'), 'Main');

    // api helpers
    assert.deepEqual(ensureArray([1, 2, 3]), [1, 2, 3]);
    assert.deepEqual(ensureArray({ content: ['a', 'b'] }), ['a', 'b']);
    assert.deepEqual(ensureArray(null), []);
    assert.equal(extractApiError(new Error('Boom')), 'Boom');
    setInMemoryToken('header.payload.signature');
    assert.equal(getInMemoryToken(), 'header.payload.signature');
    setInMemoryToken(null);
    assert.equal(getInMemoryToken(), null);
  } finally {
    if (prevSession === undefined) {
      delete (globalThis as { sessionStorage?: Storage }).sessionStorage;
    } else {
      Object.defineProperty(globalThis, 'sessionStorage', { value: prevSession, configurable: true });
    }
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      Object.defineProperty(globalThis, 'window', { value: prevWindow, configurable: true });
    }
  }
});

test('assignmentFiles filters build artifacts, reads text & binary folder files, and builds valid ZIP archives', async () => {
  assert.equal(isLikelyTextFile({ name: 'Main.java', type: '' }), true);
  assert.equal(isLikelyTextFile({ name: 'pom.xml', type: '' }), true);
  assert.equal(isLikelyTextFile({ name: 'diagram.png', type: 'image/png' }), false);
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2.00 MB');

  const javaFile = new File(['public class App {}'], 'App.java', { type: 'text/x-java-source' });
  Object.defineProperty(javaFile, 'webkitRelativePath', { value: 'student-hw/src/App.java' });

  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
  const pngFile = new File([pngBytes], 'output.png', { type: 'image/png' });
  Object.defineProperty(pngFile, 'webkitRelativePath', { value: 'student-hw/docs/output.png' });

  const ignoredNodeModule = new File(['module.exports = {};'], 'index.js', { type: 'text/javascript' });
  Object.defineProperty(ignoredNodeModule, 'webkitRelativePath', { value: 'student-hw/node_modules/pkg/index.js' });

  const ignoredDsStore = new File(['junk'], '.DS_Store', { type: 'application/octet-stream' });
  Object.defineProperty(ignoredDsStore, 'webkitRelativePath', { value: 'student-hw/.DS_Store' });

  const parsed = await readBrowserFilesForSubmission([javaFile, pngFile, ignoredNodeModule, ignoredDsStore]);
  assert.equal(parsed.folderName, 'student-hw');
  assert.equal(parsed.files.length, 2);
  assert.equal(parsed.files[0].relativePath, 'student-hw/src/App.java');
  assert.equal(parsed.files[0].isBinary, false);
  assert.equal(parsed.files[0].content, 'public class App {}');
  assert.equal(parsed.files[1].relativePath, 'student-hw/docs/output.png');
  assert.equal(parsed.files[1].isBinary, true);
  assert.deepEqual(Array.from(base64ToUint8Array(parsed.files[1].content)), [0x89, 0x50, 0x4e, 0x47]);

  await assert.rejects(() => readBrowserFilesForSubmission([]), /at least one file/i);

  const mockSubmission: AssignmentSubmission = {
    id: 1,
    assignmentId: 'assign-java-1',
    assignmentTitle: 'Two-Sum HashMap Solver',
    courseSlug: 'core-java',
    studentUserId: 10,
    studentUsername: 'test_student',
    studentFullName: 'Test Student',
    studentEmail: 'test@student.dev',
    status: 'SUBMITTED',
    attemptNumber: 1,
    notes: 'Test ZIP',
    folderName: 'student-hw',
    files: parsed.files,
    submittedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    history: [],
  };

  const zipBytes = buildSubmissionZipBytes(mockSubmission);
  const dv = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  // First entry local file header signature PK\x03\x04
  assert.equal(dv.getUint32(0, true), 0x04034b50);
  // End of central directory signature PK\x05\x06 at last 22 bytes
  const eocdOffset = zipBytes.length - 22;
  assert.equal(dv.getUint32(eocdOffset, true), 0x06054b50);
  assert.equal(dv.getUint16(eocdOffset + 8, true), 2);
  assert.equal(dv.getUint16(eocdOffset + 10, true), 2);
});

