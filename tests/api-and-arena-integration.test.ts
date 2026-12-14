import assert from 'node:assert/strict';
import test from 'node:test';
import { WebSocket } from 'ws';
import {
  bootstrapServer,
  computeLevel,
  hashPassword,
  normalizeRole,
  safeEqualSecrets,
  signJwt,
  verifyJwt,
  verifyPassword,
} from '../server.ts';

async function apiRequest(
  baseUrl: string,
  path: string,
  options: { method?: string; token?: string; body?: unknown; rawBody?: string } = {}
) {
  const headers: Record<string, string> = {};
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  let payload: string | undefined;
  if (options.rawBody !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = options.rawBody;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(options.body);
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: payload,
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, headers: res.headers, json };
}

test('Server cryptography, JWT signing/verification, role normalization, and level progression helpers', () => {
  const storedHash = hashPassword('MySecretPass99!');
  assert.equal(verifyPassword('MySecretPass99!', storedHash), true);
  assert.equal(verifyPassword('WrongPass!', storedHash), false);
  assert.equal(verifyPassword('anything', 'malformed'), false);

  const jwt = signJwt({ userId: 77, role: 'ROLE_USER' }, 120);
  const claims = verifyJwt(jwt);
  assert.ok(claims);
  assert.equal(claims.userId, 77);
  assert.equal(claims.role, 'ROLE_USER');

  // Tampered token must fail verification
  const tampered = `${jwt.slice(0, -4)}AAAA`;
  assert.equal(verifyJwt(tampered), null);

  // Expired token must fail verification
  const expired = signJwt({ userId: 77 }, -10);
  assert.equal(verifyJwt(expired), null);

  assert.equal(normalizeRole('ROLE_SUPER_ADMIN'), 'ROLE_SUPER_ADMIN');
  assert.equal(normalizeRole('ROLE_ADMIN'), 'ROLE_ADMIN');
  assert.equal(normalizeRole('ROLE_STUDENT'), 'ROLE_USER');
  assert.equal(safeEqualSecrets('pass-alpha', 'pass-alpha'), true);
  assert.equal(safeEqualSecrets('pass-alpha', 'pass-beta'), false);

  assert.equal(computeLevel(0).level, 1);
  assert.equal(computeLevel(1200).level, 4);
  assert.equal(computeLevel(7000).level, 8);
});

test('Full-stack API & WebSocket integration across Auth, RBAC, Quizzes, DevSpace, Arena, and Community', async (t) => {
  const runtime = await bootstrapServer({
    port: 0,
    host: '127.0.0.1',
    enableVite: false,
    persistState: false,
  });
  const baseUrl = `http://127.0.0.1:${runtime.port}`;
  const wsBase = `ws://127.0.0.1:${runtime.port}`;

  t.after(async () => {
    await runtime.close();
  });

  // 1. Health check, security headers & malformed JSON handling
  const health = await apiRequest(baseUrl, '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.ok, true);
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(health.headers.get('x-frame-options'), null, 'Must allow AI Studio iframe');
  assert.equal(health.headers.get('cache-control'), 'no-store');

  const badJson = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    rawBody: '{"email": ',
  });
  assert.equal(badJson.status, 400);

  const missingRoute = await apiRequest(baseUrl, '/api/nonexistent-endpoint');
  assert.equal(missingRoute.status, 404);
  assert.equal(typeof missingRoute.json.error, 'string');

  // 2. Auth lifecycle (register, duplicate check, login, me, demo student)
  const shortPwd = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: { username: 'shorty', email: 'short@test.dev', fullName: 'Short Pass', password: '123' },
  });
  assert.equal(shortPwd.status, 400);

  const reg = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      username: 'test_learner',
      email: 'learner@javamastery.test',
      fullName: 'Test Learner',
      password: 'Password123!',
    },
  });
  assert.equal(reg.status, 201);
  assert.ok(reg.json.token);
  assert.equal(reg.json.user.role, 'ROLE_USER');
  const studentToken = reg.json.token as string;
  const studentId = reg.json.user.id as number;

  const dupReg = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      username: 'test_learner',
      email: 'learner@javamastery.test',
      fullName: 'Duplicate Learner',
      password: 'Password123!',
    },
  });
  assert.equal(dupReg.status, 409);

  const wrongLogin = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'learner@javamastery.test', password: 'WrongPassword!' },
  });
  assert.equal(wrongLogin.status, 401);

  const okLogin = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'learner@javamastery.test', password: 'Password123!' },
  });
  assert.equal(okLogin.status, 200);

  const meRes = await apiRequest(baseUrl, '/api/auth/me', { token: studentToken });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.json.user.email, 'learner@javamastery.test');

  const unauthMe = await apiRequest(baseUrl, '/api/auth/me');
  assert.equal(unauthMe.status, 401);

  const demoLogin = await apiRequest(baseUrl, '/api/auth/demo-student', { method: 'POST' });
  assert.equal(demoLogin.status, 200);
  assert.ok(demoLogin.json.token);

  // 3. RBAC, Admin & Super Admin Governance + Audit Logs
  const blockedAdmin = await apiRequest(baseUrl, '/api/admin/overview', { token: studentToken });
  assert.equal(blockedAdmin.status, 403);
  const blockedSuper = await apiRequest(baseUrl, '/api/super-admin/overview', { token: studentToken });
  assert.equal(blockedSuper.status, 403);

  const bootStatus = await apiRequest(baseUrl, '/api/admin/bootstrap-status');
  assert.equal(bootStatus.status, 200);
  assert.equal(bootStatus.json.superAdminClaimed, false);

  const superReg = await apiRequest(baseUrl, '/api/super-admin/register', {
    method: 'POST',
    body: {
      username: 'super_chief',
      email: 'super@javamastery.test',
      fullName: 'Super Chief',
      password: 'SuperSecret99!',
    },
  });
  assert.equal(superReg.status, 201);
  assert.equal(superReg.json.user.role, 'ROLE_SUPER_ADMIN');
  const superToken = superReg.json.token as string;

  const adminReg = await apiRequest(baseUrl, '/api/admin/register', {
    method: 'POST',
    body: {
      username: 'mentor_admin',
      email: 'admin@javamastery.test',
      fullName: 'Mentor Admin',
      password: 'AdminSecret99!',
      passcode: 'SuperSecret99!',
    },
  });
  assert.equal(adminReg.status, 201);
  assert.equal(adminReg.json.user.role, 'ROLE_ADMIN');
  const adminToken = adminReg.json.token as string;

  // Admin can access admin overview, but cannot access Super Admin governance routes
  const adminOk = await apiRequest(baseUrl, '/api/admin/overview', { token: adminToken });
  assert.equal(adminOk.status, 200);

  const adminBlockedSuper = await apiRequest(baseUrl, '/api/super-admin/overview', { token: adminToken });
  assert.equal(adminBlockedSuper.status, 403);

  const demoFaculty = await apiRequest(baseUrl, '/api/auth/demo-faculty', { method: 'POST' });
  assert.equal(demoFaculty.status, 200);
  assert.equal(demoFaculty.json.user.role, 'ROLE_ADMIN');
  const demoFacultyOverview = await apiRequest(baseUrl, '/api/admin/overview', { token: demoFaculty.json.token });
  assert.equal(demoFacultyOverview.status, 200);

  const demoSuperAdmin = await apiRequest(baseUrl, '/api/auth/demo-super-admin', { method: 'POST' });
  assert.equal(demoSuperAdmin.status, 200);
  assert.equal(demoSuperAdmin.json.user.role, 'ROLE_SUPER_ADMIN');
  const demoSuperOverview = await apiRequest(baseUrl, '/api/super-admin/overview', { token: demoSuperAdmin.json.token });
  assert.equal(demoSuperOverview.status, 200);

  // Super Admin lists users, promotes, updates plan, suspends & deletes a managed user
  const userList = await apiRequest(baseUrl, '/api/super-admin/overview', { token: superToken });
  assert.equal(userList.status, 200);
  assert.ok(Array.isArray(userList.json.users));

  const createdManaged = await apiRequest(baseUrl, '/api/super-admin/users', {
    method: 'POST',
    token: superToken,
    body: {
      username: 'managed_student',
      email: 'managed@javamastery.test',
      fullName: 'Managed Student',
      password: 'ManagedPass123!',
      role: 'ROLE_USER',
      planTier: 'FREE',
    },
  });
  assert.equal(createdManaged.status, 201);
  const managedId = createdManaged.json.user.id as number;

  const planUpd = await apiRequest(baseUrl, `/api/super-admin/users/${managedId}/plan`, {
    method: 'PATCH',
    token: superToken,
    body: { planTier: 'PRO' },
  });
  assert.equal(planUpd.status, 200);
  assert.equal(planUpd.json.user.planTier, 'PRO');

  const suspendRes = await apiRequest(baseUrl, `/api/super-admin/users/${managedId}/status`, {
    method: 'PATCH',
    token: superToken,
    body: { status: 'SUSPENDED' },
  });
  assert.equal(suspendRes.status, 200);
  assert.equal(suspendRes.json.user.status, 'SUSPENDED');

  const suspendedLogin = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'managed@javamastery.test', password: 'ManagedPass123!' },
  });
  assert.equal(suspendedLogin.status, 403);

  const deleteManaged = await apiRequest(baseUrl, `/api/super-admin/users/${managedId}`, {
    method: 'DELETE',
    token: superToken,
  });
  assert.equal(deleteManaged.status, 200);

  const auditRes = await apiRequest(baseUrl, '/api/super-admin/overview', { token: superToken });
  assert.equal(auditRes.status, 200);
  assert.ok(auditRes.json.auditLogs.length >= 3);

  // 4. Curriculum, Topic Completion Idempotency, Quiz Anti-Leak & Grading, DevSpace & Leaderboard
  const completeFirst = await apiRequest(baseUrl, '/api/student/topics/core-java-1/complete', {
    method: 'POST',
    token: studentToken,
  });
  assert.equal(completeFirst.status, 200);
  assert.ok(completeFirst.json.xpAwarded > 0);

  const completeSecond = await apiRequest(baseUrl, '/api/student/topics/core-java-1/complete', {
    method: 'POST',
    token: studentToken,
  });
  assert.equal(completeSecond.status, 200);
  assert.equal(completeSecond.json.xpAwarded, 0, 'Duplicate topic completion must be idempotent');

  const quizGet = await apiRequest(baseUrl, '/api/quizzes/core-java-1', { token: studentToken });
  assert.equal(quizGet.status, 200);
  assert.equal(quizGet.json.questions.length, 5);
  for (const q of quizGet.json.questions) {
    assert.equal(q.correctOptionId, undefined, 'Quiz GET must never expose correctOptionId');
  }

  // Known answers for generated quiz bank (`a`, `b`, `c`, `b`, `d` for questions 1..5)
  const qIds = quizGet.json.questions.map((q: any) => q.id as string);
  const submitQuiz = await apiRequest(baseUrl, '/api/quizzes/core-java-1/submit', {
    method: 'POST',
    token: studentToken,
    body: {
      durationSeconds: 32,
      answers: {
        [qIds[0]]: `${qIds[0]}-a`,
        [qIds[1]]: `${qIds[1]}-b`,
        [qIds[2]]: `${qIds[2]}-c`,
        [qIds[3]]: `${qIds[3]}-b`,
        [qIds[4]]: `${qIds[4]}-d`,
      },
    },
  });
  assert.equal(submitQuiz.status, 200);
  assert.equal(submitQuiz.json.passed, true);
  assert.equal(submitQuiz.json.percentage, 100);
  assert.ok(submitQuiz.json.user.unlockedAchievementCodes.includes('BUG_HUNTER'));

  const stepDone = await apiRequest(baseUrl, '/api/student/projects/proj-1/steps/1/complete', {
    method: 'POST',
    token: studentToken,
  });
  assert.equal(stepDone.status, 200);
  assert.ok(stepDone.json.user.completedProjectSteps.includes('proj-1:1'));

  const studentDash = await apiRequest(baseUrl, '/api/student/dashboard', { token: studentToken });
  assert.equal(studentDash.status, 200);
  assert.ok(Array.isArray(studentDash.json.missions) && studentDash.json.missions.length >= 4);
  assert.ok(Array.isArray(studentDash.json.attempts) && studentDash.json.attempts.length >= 1);
  assert.ok(Array.isArray(studentDash.json.achievements) && studentDash.json.achievements.length >= 8);

  const attemptHist = await apiRequest(baseUrl, '/api/quiz-attempts/history', { token: studentToken });
  assert.equal(attemptHist.status, 200);
  assert.ok(Array.isArray(attemptHist.json) && attemptHist.json.length >= 1);
  assert.equal(attemptHist.json[0].topicId, 'core-java-1');

  const upgradeRes = await apiRequest(baseUrl, '/api/student/upgrade-plan', {
    method: 'POST',
    token: studentToken,
    body: { billingCycle: 'monthly' },
  });
  assert.equal(upgradeRes.status, 200);
  assert.equal(upgradeRes.json.planTier, 'PRO');
  assert.equal(upgradeRes.json.user.planTier, 'PRO');

  // Admin custom question + topic override reflected in public topics/quiz endpoints
  const addCustomQ = await apiRequest(baseUrl, '/api/admin/questions', {
    method: 'POST',
    token: adminToken,
    body: {
      topicId: 'core-java-1',
      prompt: 'Which JVM component executes bytecode instructions?',
      difficulty: 'MEDIUM',
      optionA: 'Execution Engine',
      optionB: 'javac Parser',
      optionC: 'Maven POM',
      optionD: 'Servlet Filter',
      correctLabel: 'A',
      explanation: 'The JVM Execution Engine interprets and JIT-compiles bytecode.',
    },
  });
  assert.equal(addCustomQ.status, 201);
  assert.equal(addCustomQ.json.added, true);

  const quizWithCustom = await apiRequest(baseUrl, '/api/quizzes/core-java-1', { token: studentToken });
  assert.equal(quizWithCustom.status, 200);
  assert.equal(quizWithCustom.json.questions.length, 6);
  assert.equal(quizWithCustom.json.questions[5].correctOptionId, undefined);

  const patchTopic = await apiRequest(baseUrl, '/api/admin/topics/core-java-1', {
    method: 'PATCH',
    token: adminToken,
    body: { introduction: 'Updated JVM & JDK architecture overview verified by Admin.' },
  });
  assert.equal(patchTopic.status, 200);

  const topicsList = await apiRequest(baseUrl, '/api/topics');
  assert.equal(topicsList.status, 200);
  const patched = topicsList.json.find((item: any) => item.id === 'core-java-1');
  assert.equal(patched.introduction, 'Updated JVM & JDK architecture overview verified by Admin.');

  const lbRes = await apiRequest(baseUrl, '/api/leaderboard');
  assert.equal(lbRes.status, 200);
  assert.ok(Array.isArray(lbRes.json.global) && lbRes.json.global.length >= 3);
  assert.ok(Array.isArray(lbRes.json.hallOfFame) && lbRes.json.hallOfFame.length >= 1);

  // 5. BattleZone Real-Time Arena + Admin Competition + WebSocket Lifecycle
  const adminComp = await apiRequest(baseUrl, '/api/admin/competitions', {
    method: 'POST',
    token: adminToken,
    body: {
      title: 'Admin Scheduled Core Duel',
      topicId: 'core-java-2',
      difficulty: 'EASY',
      questionTimerSeconds: 15,
      maxParticipants: 30,
    },
  });
  assert.equal(adminComp.status, 201);
  assert.ok(adminComp.json.roomCode.startsWith('JM-'));

  const byCodeRes = await apiRequest(baseUrl, `/api/competitions/by-code/${adminComp.json.roomCode}`);
  assert.equal(byCodeRes.status, 200);
  assert.equal(byCodeRes.json.id, adminComp.json.id);

  const createParty = await apiRequest(baseUrl, '/api/competitions/party', {
    method: 'POST',
    body: {
      title: 'Production Test Arena',
      topicId: 'core-java-1',
      difficulty: 'MEDIUM',
      questionTimerSeconds: 18,
      questionCount: 5,
    },
  });
  assert.equal(createParty.status, 201);
  const compId = createParty.json.id as number;
  const hostToken = createParty.json.token as string;
  assert.ok(createParty.json.roomCode.startsWith('JM-'));

  const guest1 = await apiRequest(baseUrl, `/api/competitions/${compId}/guest-join`, {
    method: 'POST',
    body: { nickname: 'SpeedyDuck', characterId: 'turbo-duck' },
  });
  assert.equal(guest1.status, 200);
  const guest1Token = guest1.json.token as string;

  // Duplicate nickname rejected
  const dupGuest = await apiRequest(baseUrl, `/api/competitions/${compId}/guest-join`, {
    method: 'POST',
    body: { nickname: 'speedyduck', characterId: 'cyber-cat' },
  });
  assert.equal(dupGuest.status, 409);

  // Second distinct participant joins
  const guest2 = await apiRequest(baseUrl, `/api/competitions/${compId}/guest-join`, {
    method: 'POST',
    body: { nickname: 'CyberKitty', characterId: 'cyber-cat' },
  });
  assert.equal(guest2.status, 200);

  // Connect WebSocket client and verify ROOM_SYNC + live events
  const wsMessages: any[] = [];
  const ws = new WebSocket(`${wsBase}/ws/arena?competitionId=${compId}&token=${encodeURIComponent(guest1Token)}`);
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('WebSocket ROOM_SYNC timeout')), 4000);
    ws.on('message', (raw) => {
      const parsed = JSON.parse(raw.toString());
      wsMessages.push(parsed);
      if (parsed.event === 'ROOM_SYNC') {
        clearTimeout(timer);
        resolve();
      }
    });
    ws.on('error', reject);
  });
  assert.equal(wsMessages[0].event, 'ROOM_SYNC');
  assert.equal(wsMessages[0].status, 'UPCOMING');

  // Non-host blocked from starting match
  const nonHostStart = await apiRequest(baseUrl, `/api/competitions/${compId}/start`, {
    method: 'POST',
    token: guest1Token,
  });
  assert.equal(nonHostStart.status, 403);

  // Host starts match and triggers QUESTION_START via WebSocket
  const questionStartPromise = new Promise<any>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('QUESTION_START timeout')), 4000);
    const handler = (raw: Buffer) => {
      const parsed = JSON.parse(raw.toString());
      if (parsed.event === 'QUESTION_START') {
        clearTimeout(timer);
        ws.off('message', handler);
        resolve(parsed);
      }
    };
    ws.on('message', handler);
  });

  const hostStart = await apiRequest(baseUrl, `/api/competitions/${compId}/start`, {
    method: 'POST',
    token: hostToken,
  });
  assert.equal(hostStart.status, 200);

  const qStartEvt = await questionStartPromise;
  assert.equal(qStartEvt.question.correctOptionId, undefined, 'Arena broadcast must hide answer key');

  // Guest submits answer & duplicate submit fails
  const q1Id = qStartEvt.question.id as string;
  const arenaSub = await apiRequest(baseUrl, `/api/competitions/${compId}/submit`, {
    method: 'POST',
    token: guest1Token,
    body: { questionId: q1Id, selectedOptionId: `${q1Id}-a` },
  });
  assert.equal(arenaSub.status, 200);
  assert.equal(arenaSub.json.accepted, true);

  const dupArenaSub = await apiRequest(baseUrl, `/api/competitions/${compId}/submit`, {
    method: 'POST',
    token: guest1Token,
    body: { questionId: q1Id, selectedOptionId: `${q1Id}-a` },
  });
  assert.equal(dupArenaSub.status, 400);

  // Host can reset live room before end, then end cleanly
  const hostReattempt = await apiRequest(baseUrl, `/api/competitions/${compId}/reattempt`, {
    method: 'POST',
    token: hostToken,
  });
  assert.equal(hostReattempt.status, 200);
  assert.equal(hostReattempt.json.reopened, true);
  assert.equal(hostReattempt.json.status, 'UPCOMING');

  // Host ends match and results are tallied cleanly
  const hostEnd = await apiRequest(baseUrl, `/api/competitions/${compId}/end`, {
    method: 'POST',
    token: hostToken,
  });
  assert.equal(hostEnd.status, 200);
  assert.equal(hostEnd.json.ended, true);
  assert.ok(hostEnd.json.results.length >= 2);

  const compAfterEnd = await apiRequest(baseUrl, `/api/competitions/${compId}`);
  assert.equal(compAfterEnd.status, 200);
  assert.equal(compAfterEnd.json.status, 'ENDED');

  const endedReattempt = await apiRequest(baseUrl, `/api/competitions/${compId}/reattempt`, {
    method: 'POST',
    token: hostToken,
  });
  assert.equal(endedReattempt.status, 400);

  // Non-host blocked from creating rematch; host creates new upcoming round
  const guestRematch = await apiRequest(baseUrl, `/api/competitions/${compId}/rematch`, {
    method: 'POST',
    token: guest1Token,
  });
  assert.equal(guestRematch.status, 403);

  const hostRematch = await apiRequest(baseUrl, `/api/competitions/${compId}/rematch`, {
    method: 'POST',
    token: hostToken,
  });
  assert.equal(hostRematch.status, 201);
  assert.ok(hostRematch.json.roomCode.startsWith('JM-'));

  ws.close();

  // 6. Community Full Lifecycle: List, Validation, Clean Create DTO, Like Toggle, Comments, RBAC Delete
  const listSeed = await apiRequest(baseUrl, '/api/community/posts');
  assert.equal(listSeed.status, 200);
  assert.ok(Array.isArray(listSeed.json) && listSeed.json.length >= 3);
  assert.equal(listSeed.json[0].likedUserIds, undefined, 'Seed posts must not leak likedUserIds');

  const invalidPost = await apiRequest(baseUrl, '/api/community/posts', {
    method: 'POST',
    token: studentToken,
    body: { category: 'Q&A', title: 'Hi', body: 'Too short title' },
  });
  assert.equal(invalidPost.status, 400);

  const postCreate = await apiRequest(baseUrl, '/api/community/posts', {
    method: 'POST',
    token: studentToken,
    body: {
      category: 'Q&A',
      title: 'How does Spring @Transactional rollback work?',
      body: 'Does @Transactional roll back on checked exceptions by default or only RuntimeException?',
    },
  });
  assert.equal(postCreate.status, 201);
  assert.equal(postCreate.json.likedUserIds, undefined, 'POST response must not expose internal likedUserIds');
  assert.equal(postCreate.json.likesCount, 0);
  assert.equal(postCreate.json.likedByMe, false);
  assert.deepEqual(postCreate.json.comments, []);
  const postId = postCreate.json.id as number;

  const likeOn = await apiRequest(baseUrl, `/api/community/posts/${postId}/like`, {
    method: 'POST',
    token: studentToken,
  });
  assert.equal(likeOn.status, 200);
  assert.equal(likeOn.json.likesCount, 1);
  assert.equal(likeOn.json.likedByMe, true);

  const likeOff = await apiRequest(baseUrl, `/api/community/posts/${postId}/like`, {
    method: 'POST',
    token: studentToken,
  });
  assert.equal(likeOff.status, 200);
  assert.equal(likeOff.json.likesCount, 0);
  assert.equal(likeOff.json.likedByMe, false);

  const emptyComment = await apiRequest(baseUrl, `/api/community/posts/${postId}/comments`, {
    method: 'POST',
    token: adminToken,
    body: { body: '   ' },
  });
  assert.equal(emptyComment.status, 400);

  const commentRes = await apiRequest(baseUrl, `/api/community/posts/${postId}/comments`, {
    method: 'POST',
    token: adminToken,
    body: { body: 'By default only unchecked RuntimeExceptions trigger rollback unless rollbackFor is specified.' },
  });
  assert.equal(commentRes.status, 201);
  assert.equal(commentRes.json.username, 'mentor_admin');

  const listAfterComment = await apiRequest(baseUrl, '/api/community/posts', { token: studentToken });
  assert.equal(listAfterComment.status, 200);
  const createdEntry = listAfterComment.json.find((p: any) => p.id === postId);
  assert.ok(createdEntry);
  assert.equal(createdEntry.comments.length, 1);

  // Another student cannot delete someone else's post
  const demoStudentToken = demoLogin.json.token as string;
  const forbiddenDelete = await apiRequest(baseUrl, `/api/community/posts/${postId}`, {
    method: 'DELETE',
    token: demoStudentToken,
  });
  assert.equal(forbiddenDelete.status, 403);

  // Author can delete their own post
  const authorDelete = await apiRequest(baseUrl, `/api/community/posts/${postId}`, {
    method: 'DELETE',
    token: studentToken,
  });
  assert.equal(authorDelete.status, 200);
  assert.equal(authorDelete.json.deleted, true);

  const repeatDelete = await apiRequest(baseUrl, `/api/community/posts/${postId}`, {
    method: 'DELETE',
    token: studentToken,
  });
  assert.equal(repeatDelete.status, 404);

  // Admin can moderate/delete a post authored by a student
  const postForModeration = await apiRequest(baseUrl, '/api/community/posts', {
    method: 'POST',
    token: studentToken,
    body: {
      category: 'Discussion',
      title: 'Off-topic thread for moderation test',
      body: 'Testing admin moderation delete permissions on Community discussions.',
    },
  });
  assert.equal(postForModeration.status, 201);
  const modDelete = await apiRequest(baseUrl, `/api/community/posts/${postForModeration.json.id}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(modDelete.status, 200);
  assert.equal(modDelete.json.deleted, true);

  assert.ok(studentId > 0);
});

test('User-side end-to-end student workflow: signup -> learn -> quiz -> DevSpace -> leaderboard -> achievements', async (t) => {
  const runtime = await bootstrapServer({
    port: 0,
    host: '127.0.0.1',
    enableVite: false,
    persistState: false,
  });
  const baseUrl = `http://127.0.0.1:${runtime.port}`;
  t.after(async () => {
    await runtime.close();
  });

  // 1. User registers a fresh learner account
  const reg = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      username: 'learner_ux',
      email: 'learner.ux@javamastery.dev',
      fullName: 'Riya Learner',
      password: 'UserFlow@2026',
    },
  });
  assert.equal(reg.status, 201);
  const token = reg.json.token as string;
  assert.equal(reg.json.user.xpPoints, 0);

  // 2. Learner browses curriculum topics and opens Topic 1
  const topicsRes = await apiRequest(baseUrl, '/api/topics');
  assert.equal(topicsRes.status, 200);
  assert.ok(Array.isArray(topicsRes.json) && topicsRes.json.length >= 120);
  const firstTopic = topicsRes.json.find((item: any) => item.id === 'core-java-1');
  assert.ok(firstTopic);

  // 3. Learner completes Topic 1 and checks XP + dashboard missions
  const completeRes = await apiRequest(baseUrl, '/api/student/topics/core-java-1/complete', {
    method: 'POST',
    token,
  });
  assert.equal(completeRes.status, 200);
  assert.ok(completeRes.json.xpAwarded > 0);

  const dashBeforeQuiz = await apiRequest(baseUrl, '/api/student/dashboard', { token });
  assert.equal(dashBeforeQuiz.status, 200);
  assert.ok(Array.isArray(dashBeforeQuiz.json.missions));
  assert.ok(dashBeforeQuiz.json.user.completedTopicIds.includes('core-java-1'));

  // 4. Learner upgrades to Pro and unlocks + completes multiple DevSpace project steps
  const upgrade = await apiRequest(baseUrl, '/api/student/upgrade-plan', {
    method: 'POST',
    token,
    body: { billingCycle: 'monthly' },
  });
  assert.equal(upgrade.status, 200);
  assert.equal(upgrade.json.user.planTier, 'PRO');

  for (const stepNum of [1, 2, 7]) {
    const stepRes = await apiRequest(baseUrl, `/api/student/projects/proj-1/steps/${stepNum}/complete`, {
      method: 'POST',
      token,
    });
    assert.equal(stepRes.status, 200);
    assert.ok(stepRes.json.user.completedProjectSteps.includes(`proj-1:${stepNum}`));
  }

  // 5. Learner takes Topic 1 checkpoint quiz and submits answers
  const quizGet = await apiRequest(baseUrl, '/api/quizzes/core-java-1', { token });
  assert.equal(quizGet.status, 200);
  const questionCount = quizGet.json.questions.length;
  assert.ok(questionCount >= 5);
  const answers: Record<string, string> = {};
  for (const q of quizGet.json.questions) {
    answers[q.id] = q.options[0].id;
  }
  const quizSub = await apiRequest(baseUrl, '/api/quizzes/core-java-1/submit', {
    method: 'POST',
    token,
    body: { answers },
  });
  assert.equal(quizSub.status, 200);
  assert.equal(quizSub.json.totalQuestions, questionCount);

  // 6. Verify leaderboard and dashboard achievements reflect the learner's progression
  const lb = await apiRequest(baseUrl, '/api/leaderboard', { token });
  assert.equal(lb.status, 200);
  assert.ok(Array.isArray(lb.json.global));
  assert.ok(Array.isArray(lb.json.hallOfFame));
  assert.ok(lb.json.global.some((entry: any) => entry.username === 'learner_ux'));

  const dashAfter = await apiRequest(baseUrl, '/api/student/dashboard', { token });
  assert.equal(dashAfter.status, 200);
  assert.ok(Array.isArray(dashAfter.json.achievements) && dashAfter.json.achievements.length >= 8);
  assert.ok(dashAfter.json.user.xpPoints > 0);
});

test('Demo Faculty and Demo Super Admin stay accessible in read-only preview mode when server passcodes are configured', async (t) => {
  const prevAdminPass = process.env.ADMIN_PASSCODE;
  const prevSuperPass = process.env.SUPER_ADMIN_PASSCODE;
  process.env.ADMIN_PASSCODE = 'test-admin-secret-123';
  process.env.SUPER_ADMIN_PASSCODE = 'test-super-secret-456';

  const started = await bootstrapServer({ port: 0, host: '127.0.0.1', enableVite: false, persistState: false });
  t.after(async () => {
    await started.close();
    if (prevAdminPass === undefined) delete process.env.ADMIN_PASSCODE;
    else process.env.ADMIN_PASSCODE = prevAdminPass;
    if (prevSuperPass === undefined) delete process.env.SUPER_ADMIN_PASSCODE;
    else process.env.SUPER_ADMIN_PASSCODE = prevSuperPass;
  });

  const addr = started.httpServer.address();
  assert.ok(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  // Register a regular external user so we can verify email masking in demo preview mode
  const studentReg = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      username: 'private_student',
      email: 'private.user@example.com',
      fullName: 'Private Student',
      password: 'Password123!',
    },
  });
  assert.equal(studentReg.status, 201);

  // Demo Faculty signs in cleanly with isDemoPreview = true
  const demoFaculty = await apiRequest(baseUrl, '/api/auth/demo-faculty', { method: 'POST' });
  assert.equal(demoFaculty.status, 200);
  assert.equal(demoFaculty.json.user.role, 'ROLE_ADMIN');
  assert.equal(demoFaculty.json.user.isDemoPreview, true);

  const facultyMe = await apiRequest(baseUrl, '/api/auth/me', { token: demoFaculty.json.token });
  assert.equal(facultyMe.status, 200);
  assert.equal(facultyMe.json.user.isDemoPreview, true);

  const facultyOverview = await apiRequest(baseUrl, '/api/admin/overview', { token: demoFaculty.json.token });
  assert.equal(facultyOverview.status, 200);
  const maskedStudent = facultyOverview.json.users.find((u: any) => u.username === 'private_student');
  assert.ok(maskedStudent);
  assert.equal(maskedStudent.email, 'p***@example.com');

  // Mutating admin endpoints are blocked in demo preview mode when ADMIN_PASSCODE is active
  const blockedAddQ = await apiRequest(baseUrl, '/api/admin/questions', {
    method: 'POST',
    token: demoFaculty.json.token,
    body: {
      topicId: 'core-java-1',
      prompt: 'Test?',
      optionA: '1',
      optionB: '2',
      optionC: '3',
      optionD: '4',
      correctLabel: 'A',
    },
  });
  assert.equal(blockedAddQ.status, 403);

  // Demo Super Admin signs in cleanly with isDemoPreview = true
  const demoSuper = await apiRequest(baseUrl, '/api/auth/demo-super-admin', { method: 'POST' });
  assert.equal(demoSuper.status, 200);
  assert.equal(demoSuper.json.user.role, 'ROLE_SUPER_ADMIN');
  assert.equal(demoSuper.json.user.isDemoPreview, true);

  const superOverview = await apiRequest(baseUrl, '/api/super-admin/overview', { token: demoSuper.json.token });
  assert.equal(superOverview.status, 200);
  const maskedInSuper = superOverview.json.users.find((u: any) => u.username === 'private_student');
  assert.ok(maskedInSuper);
  assert.equal(maskedInSuper.email, 'p***@example.com');

  // Mutating super-admin endpoints are blocked in demo preview mode when SUPER_ADMIN_PASSCODE is active
  const blockedCreate = await apiRequest(baseUrl, '/api/super-admin/users', {
    method: 'POST',
    token: demoSuper.json.token,
    body: {
      fullName: 'Hacker',
      username: 'hacker_acc',
      email: 'hacker@example.com',
      password: 'Password123!',
      role: 'ROLE_SUPER_ADMIN',
      planTier: 'PRO',
    },
  });
  assert.equal(blockedCreate.status, 403);
});


