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

  const lbRes = await apiRequest(baseUrl, '/api/leaderboard');
  assert.equal(lbRes.status, 200);
  assert.ok(Array.isArray(lbRes.json.global) && lbRes.json.global.length >= 3);

  // 5. BattleZone Real-Time Arena + WebSocket Lifecycle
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

  // 6. Community Posts, Likes & Comments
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
  const postId = postCreate.json.id as number;

  const likeToggle = await apiRequest(baseUrl, `/api/community/posts/${postId}/like`, {
    method: 'POST',
    token: studentToken,
  });
  assert.equal(likeToggle.status, 200);
  assert.equal(likeToggle.json.likesCount, 1);
  assert.equal(likeToggle.json.likedByMe, true);

  const commentRes = await apiRequest(baseUrl, `/api/community/posts/${postId}/comments`, {
    method: 'POST',
    token: adminToken,
    body: { body: 'By default only unchecked RuntimeExceptions trigger rollback unless rollbackFor is specified.' },
  });
  assert.equal(commentRes.status, 201);
  assert.ok(studentId > 0);
});
