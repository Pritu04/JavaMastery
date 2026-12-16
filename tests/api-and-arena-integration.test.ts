import assert from 'node:assert/strict';
import test from 'node:test';
import { WebSocket } from 'ws';
import {
  bootstrapServer,
  computeLevel,
  hashPassword,
  normalizeRole,
  resolveSmtpTransportOptions,
  safeEqualSecrets,
  setRecoveryEmailSenderForTest,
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

  // 2. Auth lifecycle (register -> pending approval -> Super Admin approval -> login, demo routes removed)
  const shortPwd = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: { username: 'shorty', email: 'short@test.dev', fullName: 'Short Pass', password: '123' },
  });
  assert.equal(shortPwd.status, 400);

  // Claim initial Super Admin first so we can inspect credentials and approve pending users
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
  assert.equal(reg.json.pendingApproval, true);
  assert.equal(reg.json.token, undefined, 'Pending registration must not issue an auth token');
  assert.equal(reg.json.user.role, 'ROLE_USER');
  assert.equal(reg.json.user.status, 'PENDING');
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

  const pendingLogin = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'learner@javamastery.test', password: 'Password123!' },
  });
  assert.equal(pendingLogin.status, 403, 'Pending account cannot sign in until Super Admin approves');

  // Super Admin can see registered email and password before and after approval
  const superPreOverview = await apiRequest(baseUrl, '/api/super-admin/overview', { token: superToken });
  assert.equal(superPreOverview.status, 200);
  const pendingRow = superPreOverview.json.users.find((u: any) => u.id === studentId);
  assert.ok(pendingRow);
  assert.equal(pendingRow.email, 'learner@javamastery.test');
  assert.equal(pendingRow.registeredPassword, 'Password123!');

  // Approve the student account
  const approveStu = await apiRequest(baseUrl, `/api/super-admin/users/${studentId}/approve`, {
    method: 'POST',
    token: superToken,
  });
  assert.equal(approveStu.status, 200);
  assert.equal(approveStu.json.user.status, 'ACTIVE');

  const okLogin = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'learner@javamastery.test', password: 'Password123!' },
  });
  assert.equal(okLogin.status, 200);
  const studentToken = okLogin.json.token as string;

  const meRes = await apiRequest(baseUrl, '/api/auth/me', { token: studentToken });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.json.user.email, 'learner@javamastery.test');

  const unauthMe = await apiRequest(baseUrl, '/api/auth/me');
  assert.equal(unauthMe.status, 401);

  // All 3 demo login routes are removed
  for (const demoPath of ['/api/auth/demo-student', '/api/auth/demo-faculty', '/api/auth/demo-super-admin']) {
    const demoRes = await apiRequest(baseUrl, demoPath, { method: 'POST' });
    assert.equal(demoRes.status, 404, `${demoPath} must be removed`);
  }

  // 3. RBAC, Faculty Registration Approval, Credential Privacy & Super Admin Governance
  const blockedAdmin = await apiRequest(baseUrl, '/api/admin/overview', { token: studentToken });
  assert.equal(blockedAdmin.status, 403);
  const blockedSuper = await apiRequest(baseUrl, '/api/super-admin/overview', { token: studentToken });
  assert.equal(blockedSuper.status, 403);

  const adminReg = await apiRequest(baseUrl, '/api/admin/register', {
    method: 'POST',
    body: {
      username: 'mentor_admin',
      email: 'admin@javamastery.test',
      fullName: 'Mentor Admin',
      password: 'AdminSecret99!',
    },
  });
  assert.equal(adminReg.status, 201);
  assert.equal(adminReg.json.pendingApproval, true);
  assert.equal(adminReg.json.token, undefined);
  assert.equal(adminReg.json.user.role, 'ROLE_ADMIN');
  assert.equal(adminReg.json.user.status, 'PENDING');
  const adminId = adminReg.json.user.id as number;

  const pendingAdminLogin = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@javamastery.test', password: 'AdminSecret99!' },
  });
  assert.equal(pendingAdminLogin.status, 403);

  const approveAdmin = await apiRequest(baseUrl, `/api/super-admin/users/${adminId}/approve`, {
    method: 'POST',
    token: superToken,
  });
  assert.equal(approveAdmin.status, 200);

  const adminLogin = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@javamastery.test', password: 'AdminSecret99!' },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.json.token as string;

  // Admin can access admin overview, but cannot see other users' emails/passwords or Super Admin routes
  const adminOk = await apiRequest(baseUrl, '/api/admin/overview', { token: adminToken });
  assert.equal(adminOk.status, 200);
  const studentInAdmin = adminOk.json.users.find((u: any) => u.id === studentId);
  assert.ok(studentInAdmin);
  assert.equal(studentInAdmin.email, 'Hidden (Super Admin only)');
  assert.equal(studentInAdmin.registeredPassword, undefined);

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
  const peerCreated = await apiRequest(baseUrl, '/api/super-admin/users', {
    method: 'POST',
    token: superToken,
    body: {
      fullName: 'Peer Student',
      username: 'peer_student_2',
      email: 'peer2@javamastery.test',
      password: 'PeerPassword123!',
      role: 'ROLE_USER',
      planTier: 'FREE',
    },
  });
  assert.equal(peerCreated.status, 201);
  const peerLogin = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'peer2@javamastery.test', password: 'PeerPassword123!' },
  });
  assert.equal(peerLogin.status, 200);
  const peerStudentToken = peerLogin.json.token as string;
  const forbiddenDelete = await apiRequest(baseUrl, `/api/community/posts/${postId}`, {
    method: 'DELETE',
    token: peerStudentToken,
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

  // 1. Claim Super Admin, register a fresh learner account, and approve it
  const superReg = await apiRequest(baseUrl, '/api/super-admin/register', {
    method: 'POST',
    body: {
      username: 'ux_super',
      email: 'ux.super@javamastery.dev',
      fullName: 'UX Super Admin',
      password: 'UxSuperPass@2026',
      passcode: 'SuperSecret99!',
    },
  });
  assert.equal(superReg.status, 201);
  const superToken = superReg.json.token as string;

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
  assert.equal(reg.json.pendingApproval, true);
  assert.equal(reg.json.user.xpPoints, 0);

  const approveLearner = await apiRequest(baseUrl, `/api/super-admin/users/${reg.json.user.id}/approve`, {
    method: 'POST',
    token: superToken,
  });
  assert.equal(approveLearner.status, 200);

  const loginLearner = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'learner.ux@javamastery.dev', password: 'UserFlow@2026' },
  });
  assert.equal(loginLearner.status, 200);
  const token = loginLearner.json.token as string;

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
  const learnerLbEntry = lb.json.global.find((entry: any) => entry.username === 'learner_ux');
  assert.ok(learnerLbEntry);
  assert.equal(learnerLbEntry.email, 'Hidden (Super Admin only)', 'Public leaderboard must not expose user email');
  assert.equal(learnerLbEntry.registeredPassword, undefined, 'Public leaderboard must not expose passwords');

  const dashAfter = await apiRequest(baseUrl, '/api/student/dashboard', { token });
  assert.equal(dashAfter.status, 200);
  assert.ok(Array.isArray(dashAfter.json.achievements) && dashAfter.json.achievements.length >= 8);
  assert.ok(dashAfter.json.user.xpPoints > 0);
});

test('Demo login endpoints remain removed, pending approvals gate login, and credentials are strictly visible to Super Admin only', async (t) => {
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

  // Demo endpoints return 404 even when server passcodes are set
  for (const demoPath of ['/api/auth/demo-student', '/api/auth/demo-faculty', '/api/auth/demo-super-admin']) {
    const res = await apiRequest(baseUrl, demoPath, { method: 'POST' });
    assert.equal(res.status, 404);
  }

  // Self-register a Student and a Faculty member -> both are PENDING and cannot sign in
  const studentReg = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      username: 'private_student',
      email: 'private.user@example.com',
      fullName: 'Private Student',
      password: 'Password123!',
      role: 'ROLE_USER',
    },
  });
  assert.equal(studentReg.status, 201);
  assert.equal(studentReg.json.pendingApproval, true);
  assert.equal(studentReg.json.token, undefined);

  const facultyReg = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      username: 'private_faculty',
      email: 'private.faculty@example.com',
      fullName: 'Private Faculty',
      password: 'FacultyPass123!',
      role: 'ROLE_ADMIN',
    },
  });
  assert.equal(facultyReg.status, 201);
  assert.equal(facultyReg.json.pendingApproval, true);
  assert.equal(facultyReg.json.user.role, 'ROLE_ADMIN');

  // Cannot escalate to Super Admin via public registration
  const escalateReg = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      username: 'escalate_try',
      email: 'escalate@example.com',
      fullName: 'Escalate Try',
      password: 'Password123!',
      role: 'ROLE_SUPER_ADMIN',
    },
  });
  assert.equal(escalateReg.status, 403);

  // Super Admin unlocks with SUPER_ADMIN_PASSCODE (even with surrounding whitespace) and inspects pending email + password
  const superClaim = await apiRequest(baseUrl, '/api/super-admin/bootstrap-claim', {
    method: 'POST',
    body: { email: 'root@javamastery.dev', fullName: 'Root Super Admin', password: ' test-super-secret-456 ' },
  });
  assert.equal(superClaim.status, 200);
  const superToken = superClaim.json.token as string;

  const saStatusAfter = await apiRequest(baseUrl, '/api/super-admin/bootstrap-status');
  assert.equal(saStatusAfter.status, 200);
  assert.equal(saStatusAfter.json.superAdminExists, true);

  // Registering another Super Admin with trimmed SUPER_ADMIN_PASSCODE succeeds and signs in with own password
  const secondSa = await apiRequest(baseUrl, '/api/super-admin/register', {
    method: 'POST',
    body: {
      fullName: 'Second Super',
      username: 'second_super',
      email: 'second.super@example.com',
      password: 'OwnSuperPassword99!',
      passcode: ' test-super-secret-456 ',
    },
  });
  assert.equal(secondSa.status, 201);
  const secondSaLogin = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'second.super@example.com', password: 'OwnSuperPassword99!' },
  });
  assert.equal(secondSaLogin.status, 200);
  assert.equal(secondSaLogin.json.user.role, 'ROLE_SUPER_ADMIN');

  const superOverview = await apiRequest(baseUrl, '/api/super-admin/overview', { token: superToken });
  assert.equal(superOverview.status, 200);
  const stuEntry = superOverview.json.users.find((u: any) => u.username === 'private_student');
  const facEntry = superOverview.json.users.find((u: any) => u.username === 'private_faculty');
  assert.equal(stuEntry.email, 'private.user@example.com');
  assert.equal(stuEntry.registeredPassword, 'Password123!');
  assert.equal(facEntry.email, 'private.faculty@example.com');
  assert.equal(facEntry.registeredPassword, 'FacultyPass123!');

  // Super Admin declines student, approves faculty, and creates & deletes a new student & faculty
  const rejectStu = await apiRequest(baseUrl, `/api/super-admin/users/${stuEntry.id}/status`, {
    method: 'PATCH',
    token: superToken,
    body: { status: 'REJECTED' },
  });
  assert.equal(rejectStu.status, 200);
  const rejectedLogin = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'private.user@example.com', password: 'Password123!' },
  });
  assert.equal(rejectedLogin.status, 403);

  const approveFac = await apiRequest(baseUrl, `/api/super-admin/users/${facEntry.id}/approve`, {
    method: 'POST',
    token: superToken,
  });
  assert.equal(approveFac.status, 200);
  const facLogin = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'private.faculty@example.com', password: 'FacultyPass123!' },
  });
  assert.equal(facLogin.status, 200);
  const facToken = facLogin.json.token as string;

  // Approved Faculty cannot see other accounts' email IDs or passwords
  const facOverview = await apiRequest(baseUrl, '/api/admin/overview', { token: facToken });
  assert.equal(facOverview.status, 200);
  const stuFromFac = facOverview.json.users.find((u: any) => u.username === 'private_student');
  assert.ok(stuFromFac);
  assert.equal(stuFromFac.email, 'Hidden (Super Admin only)');
  assert.equal(stuFromFac.registeredPassword, undefined);

  // Super Admin directly adds & deletes both a Student and a Faculty account
  const addedFaculty = await apiRequest(baseUrl, '/api/super-admin/users', {
    method: 'POST',
    token: superToken,
    body: {
      fullName: 'Added Faculty',
      username: 'added_faculty',
      email: 'added.faculty@example.com',
      password: 'AddedFacPass123!',
      role: 'ROLE_ADMIN',
      planTier: 'PRO',
    },
  });
  assert.equal(addedFaculty.status, 201);
  assert.equal(addedFaculty.json.user.registeredPassword, 'AddedFacPass123!');

  const delFac = await apiRequest(baseUrl, `/api/super-admin/users/${addedFaculty.json.user.id}`, {
    method: 'DELETE',
    token: superToken,
  });
  assert.equal(delFac.status, 200);
});

test('Assignment file/folder submissions, faculty resubmission workflow, student records matrix, and certificates CRUD', async (t) => {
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

  // Claim Super Admin, register students & Faculty Admin, approve pending users, and sign in
  const superReg = await apiRequest(baseUrl, '/api/super-admin/register', {
    method: 'POST',
    body: {
      username: 'super_reviewer',
      email: 'super.rev@javamastery.test',
      fullName: 'Super Reviewer',
      password: 'SuperSecret99!',
      passcode: 'SuperSecret99!',
    },
  });
  assert.equal(superReg.status, 201);
  const superToken = superReg.json.token as string;

  const studentReg = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      username: 'assign_student',
      email: 'assign.student@javamastery.test',
      fullName: 'Ananya Student',
      password: 'Password123!',
    },
  });
  assert.equal(studentReg.status, 201);
  const studentUserId = studentReg.json.user.id as number;

  const otherStudentReg = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      username: 'other_student',
      email: 'other.student@javamastery.test',
      fullName: 'Other Student',
      password: 'Password123!',
    },
  });
  assert.equal(otherStudentReg.status, 201);

  const facultyReg = await apiRequest(baseUrl, '/api/admin/register', {
    method: 'POST',
    body: {
      username: 'faculty_reviewer',
      email: 'faculty.rev@javamastery.test',
      fullName: 'Prof. Sharma',
      password: 'FacultyPassword99!',
    },
  });
  assert.equal(facultyReg.status, 201);

  for (const uid of [studentUserId, otherStudentReg.json.user.id, facultyReg.json.user.id]) {
    const appRes = await apiRequest(baseUrl, `/api/super-admin/users/${uid}/approve`, {
      method: 'POST',
      token: superToken,
    });
    assert.equal(appRes.status, 200);
  }

  const studentToken = (
    await apiRequest(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'assign.student@javamastery.test', password: 'Password123!' },
    })
  ).json.token as string;
  const otherStudentToken = (
    await apiRequest(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'other.student@javamastery.test', password: 'Password123!' },
    })
  ).json.token as string;
  const facultyToken = (
    await apiRequest(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'faculty.rev@javamastery.test', password: 'FacultyPassword99!' },
    })
  ).json.token as string;

  // 1. Student submits a multi-file folder for assign-java-1
  const submit1 = await apiRequest(baseUrl, '/api/student/assignments/assign-java-1/submit', {
    method: 'POST',
    token: studentToken,
    body: {
      folderName: 'two-sum-project',
      notes: 'Initial HashMap submission folder',
      files: [
        {
          name: 'Main.java',
          relativePath: 'two-sum-project/src/Main.java',
          mimeType: 'text/x-java-source',
          isBinary: false,
          content: 'public class Main { public static void main(String[] args) { System.out.println("0,1"); } }',
          sizeBytes: 88,
        },
        {
          name: 'README.md',
          relativePath: 'two-sum-project/README.md',
          mimeType: 'text/markdown',
          isBinary: false,
          content: '# Two Sum\nTime O(n)',
          sizeBytes: 19,
        },
      ],
    },
  });
  assert.equal(submit1.status, 201);
  assert.equal(submit1.json.submission.status, 'SUBMITTED');
  assert.equal(submit1.json.submission.attemptNumber, 1);
  assert.equal(submit1.json.submission.folderName, 'two-sum-project');
  assert.equal(submit1.json.submission.files.length, 2);
  assert.equal(submit1.json.xpAwarded, 30);

  const submissionId = submit1.json.submission.id as number;
  const firstFileId = submit1.json.submission.files[0].id as string;

  // 2. Download permission check: owning student & faculty allowed, other student forbidden
  const studentDownload = await fetch(
    `${baseUrl}/api/assignments/submissions/${submissionId}/files/${encodeURIComponent(firstFileId)}/download`,
    { headers: { Authorization: `Bearer ${studentToken}` } }
  );
  assert.equal(studentDownload.status, 200);
  assert.ok((await studentDownload.text()).includes('public class Main'));

  const facultyDownload = await fetch(
    `${baseUrl}/api/assignments/submissions/${submissionId}/files/${encodeURIComponent(firstFileId)}/download`,
    { headers: { Authorization: `Bearer ${facultyToken}` } }
  );
  assert.equal(facultyDownload.status, 200);

  const otherDownload = await fetch(
    `${baseUrl}/api/assignments/submissions/${submissionId}/files/${encodeURIComponent(firstFileId)}/download`,
    { headers: { Authorization: `Bearer ${otherStudentToken}` } }
  );
  assert.equal(otherDownload.status, 403);

  // 3. Student assignment records matrix reflects submitted vs not submitted
  const recordsBefore = await apiRequest(baseUrl, '/api/admin/assignments/records', { token: facultyToken });
  assert.equal(recordsBefore.status, 200);
  assert.ok(recordsBefore.json.assignments.length >= 28);
  const studentRow = recordsBefore.json.students.find((s: any) => s.studentUserId === studentUserId);
  assert.ok(studentRow);
  assert.equal(studentRow.byAssignment['assign-java-1'].status, 'SUBMITTED');
  assert.equal(studentRow.byAssignment['assign-java-2'].status, 'NOT_SUBMITTED');

  // 4. Faculty rejects / requests resubmission with feedback
  const reviewResubmit = await apiRequest(baseUrl, `/api/admin/assignments/submissions/${submissionId}/review`, {
    method: 'PATCH',
    token: facultyToken,
    body: {
      status: 'NEEDS_RESUBMISSION',
      feedback: 'Please handle negative numbers and include unit tests.',
    },
  });
  assert.equal(reviewResubmit.status, 200);
  assert.equal(reviewResubmit.json.submission.status, 'NEEDS_RESUBMISSION');

  // 5. Student resubmits fixed folder -> attemptNumber increments to 2 and history keeps attempt 1
  const resubmit = await apiRequest(baseUrl, '/api/student/assignments/assign-java-1/submit', {
    method: 'POST',
    token: studentToken,
    body: {
      folderName: 'two-sum-project-v2',
      notes: 'Added unit tests and negative number edge case.',
      files: [
        {
          name: 'Solution.java',
          relativePath: 'two-sum-project-v2/src/Solution.java',
          mimeType: 'text/x-java-source',
          isBinary: false,
          content: 'public class Solution { int[] twoSum(int[] nums, int target) { return new int[]{0,1}; } }',
          sizeBytes: 91,
        },
      ],
    },
  });
  assert.equal(resubmit.status, 201);
  assert.equal(resubmit.json.submission.status, 'SUBMITTED');
  assert.equal(resubmit.json.submission.attemptNumber, 2);
  assert.equal(resubmit.json.submission.history.length, 1);
  assert.equal(resubmit.json.xpAwarded, 0, 'Resubmission must not double-award initial submit XP');

  // 6. Super Admin approves resubmitted assignment
  const reviewApprove = await apiRequest(baseUrl, `/api/admin/assignments/submissions/${submissionId}/review`, {
    method: 'PATCH',
    token: superToken,
    body: {
      status: 'APPROVED',
      feedback: 'Clean O(n) implementation and verified edge cases.',
      gradeLabel: 'A+ (100/100)',
    },
  });
  assert.equal(reviewApprove.status, 200);
  assert.equal(reviewApprove.json.submission.status, 'APPROVED');
  assert.equal(reviewApprove.json.submission.gradeLabel, 'A+ (100/100)');

  // 7. Faculty issues certificate -> Super Admin edits it -> Student views it -> Super Admin deletes test cert
  const issueCert = await apiRequest(baseUrl, '/api/admin/certificates', {
    method: 'POST',
    token: facultyToken,
    body: {
      studentUserId,
      recipientName: 'Ananya Student',
      programTitle: 'CORE JAVA & ALGORITHMS TRACK',
      gradeOrScore: 'Grade A+',
      remarks: 'Approved all assignments.',
    },
  });
  assert.equal(issueCert.status, 201);
  const certId = issueCert.json.certificate.id as number;
  assert.ok(issueCert.json.certificate.certificateCode.startsWith('JM-CERT-'));

  const editCert = await apiRequest(baseUrl, `/api/admin/certificates/${certId}`, {
    method: 'PATCH',
    token: superToken,
    body: {
      bannerTitle: 'HONORS JAVA FELLOW',
      gradeOrScore: 'With Distinction · 100%',
    },
  });
  assert.equal(editCert.status, 200);
  assert.equal(editCert.json.certificate.bannerTitle, 'HONORS JAVA FELLOW');
  assert.equal(editCert.json.certificate.gradeOrScore, 'With Distinction · 100%');

  const studentCerts = await apiRequest(baseUrl, '/api/student/certificates', { token: studentToken });
  assert.equal(studentCerts.status, 200);
  assert.ok(studentCerts.json.some((c: any) => c.id === certId && c.bannerTitle === 'HONORS JAVA FELLOW'));

  const deleteCert = await apiRequest(baseUrl, `/api/admin/certificates/${certId}`, {
    method: 'DELETE',
    token: superToken,
  });
  assert.equal(deleteCert.status, 200);
  assert.equal(deleteCert.json.deleted, true);
});

test('4-Persona E2E QA: Visitor/User -> Student -> Faculty -> Super Admin workflows, permissions, and records sync', async (t) => {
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

  // =========================================================================
  // PERSONA 1: Visitor / Newly Registered Free User
  // =========================================================================
  for (const protectedPath of [
    '/api/student/dashboard',
    '/api/student/assignments/submissions',
    '/api/student/certificates',
    '/api/admin/overview',
    '/api/admin/assignments/records',
    '/api/admin/certificates',
    '/api/super-admin/overview',
  ]) {
    const unauth = await apiRequest(baseUrl, protectedPath);
    assert.equal(unauth.status, 401, `Unauthenticated ${protectedPath} must return 401`);
  }

  // Public curriculum, leaderboard, competitions, and community remain browsable
  assert.equal((await apiRequest(baseUrl, '/api/topics')).status, 200);
  assert.equal((await apiRequest(baseUrl, '/api/leaderboard')).status, 200);
  assert.equal((await apiRequest(baseUrl, '/api/competitions')).status, 200);
  assert.equal((await apiRequest(baseUrl, '/api/community/posts')).status, 200);

  const superLogin = await apiRequest(baseUrl, '/api/super-admin/register', {
    method: 'POST',
    body: {
      username: 'qa_super_admin',
      email: 'qa.super@javamastery.test',
      fullName: 'QA Super Admin',
      password: 'SuperSecret99!',
      passcode: 'SuperSecret99!',
    },
  });
  assert.equal(superLogin.status, 201);
  const superToken = superLogin.json.token as string;

  const userReg = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      username: 'qa_fresh_student',
      email: 'qa.student@javamastery.test',
      fullName: 'QA Fresh Student',
      password: 'QaPassword123!',
    },
  });
  assert.equal(userReg.status, 201);
  assert.equal(userReg.json.pendingApproval, true);
  assert.equal(userReg.json.user.role, 'ROLE_USER');
  assert.equal(userReg.json.user.planTier, 'FREE');
  const studentUserId = userReg.json.user.id as number;

  assert.equal(
    (await apiRequest(baseUrl, `/api/super-admin/users/${studentUserId}/approve`, { method: 'POST', token: superToken })).status,
    200
  );
  const studentLoginRes = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'qa.student@javamastery.test', password: 'QaPassword123!' },
  });
  assert.equal(studentLoginRes.status, 200);
  const studentToken = studentLoginRes.json.token as string;

  // Student/User cannot access Faculty or Super Admin APIs
  assert.equal((await apiRequest(baseUrl, '/api/admin/assignments/records', { token: studentToken })).status, 403);
  assert.equal((await apiRequest(baseUrl, '/api/admin/certificates', { token: studentToken })).status, 403);
  assert.equal((await apiRequest(baseUrl, '/api/super-admin/overview', { token: studentToken })).status, 403);

  // =========================================================================
  // PERSONA 2: Student (Binary/folder upload & security)
  // =========================================================================

  // Fresh student cannot submit to an unknown assignment or empty file list
  const badAssign = await apiRequest(baseUrl, '/api/student/assignments/unknown-assign-999/submit', {
    method: 'POST',
    token: studentToken,
    body: {
      files: [{ name: 'Main.java', relativePath: 'Main.java', mimeType: 'text/plain', isBinary: false, content: 'class A{}', sizeBytes: 9 }],
    },
  });
  assert.equal(badAssign.status, 404);

  const emptyFiles = await apiRequest(baseUrl, '/api/student/assignments/assign-java-2/submit', {
    method: 'POST',
    token: studentToken,
    body: { files: [] },
  });
  assert.equal(emptyFiles.status, 400);

  // Fresh student uploads nested folder containing both Java source & binary PNG, plus traversal path test
  const pngBase64 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).toString('base64');
  const studentSubmit = await apiRequest(baseUrl, '/api/student/assignments/assign-java-2/submit', {
    method: 'POST',
    token: studentToken,
    body: {
      folderName: 'matrix-folder',
      notes: 'Binary diagram + clean Java code',
      files: [
        {
          name: 'MatrixSpiral.java',
          relativePath: '../escape/matrix-folder/src/MatrixSpiral.java',
          mimeType: 'text/x-java-source',
          isBinary: false,
          content: 'public class MatrixSpiral { public static void main(String[] a) { System.out.println("Spiral"); } }',
          sizeBytes: 96,
        },
        {
          name: 'trace.png',
          relativePath: 'matrix-folder/trace.png',
          mimeType: 'image/png',
          isBinary: true,
          content: pngBase64,
          sizeBytes: 8,
        },
      ],
    },
  });
  assert.equal(studentSubmit.status, 201);
  const subId = studentSubmit.json.submission.id as number;
  const javaFileObj = studentSubmit.json.submission.files[0];
  const pngFileObj = studentSubmit.json.submission.files[1];
  assert.ok(!javaFileObj.relativePath.includes('..'), 'Server must strip path traversal segments');

  // Student can download own binary file intact
  const binRes = await fetch(
    `${baseUrl}/api/assignments/submissions/${subId}/files/${encodeURIComponent(pngFileObj.id)}/download`,
    { headers: { Authorization: `Bearer ${studentToken}` } }
  );
  assert.equal(binRes.status, 200);
  assert.ok((binRes.headers.get('content-disposition') || '').includes('attachment'));
  const binArr = new Uint8Array(await binRes.arrayBuffer());
  assert.deepEqual(Array.from(binArr.slice(0, 4)), [0x89, 0x50, 0x4e, 0x47]);

  // Student cannot review own submission or issue certificates
  assert.equal(
    (
      await apiRequest(baseUrl, `/api/admin/assignments/submissions/${subId}/review`, {
        method: 'PATCH',
        token: studentToken,
        body: { status: 'APPROVED', feedback: 'Self-approve attempt' },
      })
    ).status,
    403
  );
  assert.equal(
    (
      await apiRequest(baseUrl, '/api/admin/certificates', {
        method: 'POST',
        token: studentToken,
        body: { studentUserId, programTitle: 'Self Cert' },
      })
    ).status,
    403
  );

  // =========================================================================
  // PERSONA 3: Faculty / Admin (Review, Reject w/ Grade Cleanup, Approve, Certs, Blocked from Super Admin)
  // =========================================================================
  const facultyReg = await apiRequest(baseUrl, '/api/admin/register', {
    method: 'POST',
    body: {
      username: 'qa_faculty',
      email: 'qa.faculty@javamastery.test',
      fullName: 'Prof. QA Faculty',
      password: 'FacultyQaPass99!',
    },
  });
  assert.equal(facultyReg.status, 201);
  assert.equal(facultyReg.json.pendingApproval, true);
  assert.equal(
    (await apiRequest(baseUrl, `/api/super-admin/users/${facultyReg.json.user.id}/approve`, { method: 'POST', token: superToken })).status,
    200
  );
  const facultyLoginRes = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'qa.faculty@javamastery.test', password: 'FacultyQaPass99!' },
  });
  assert.equal(facultyLoginRes.status, 200);
  const facultyToken = facultyLoginRes.json.token as string;

  // Faculty is blocked from Super Admin governance routes
  assert.equal((await apiRequest(baseUrl, '/api/super-admin/overview', { token: facultyToken })).status, 403);
  assert.equal(
    (
      await apiRequest(baseUrl, '/api/super-admin/users', {
        method: 'POST',
        token: facultyToken,
        body: { fullName: 'X', username: 'x123', email: 'x@test.dev', password: 'Password123!' },
      })
    ).status,
    403
  );

  // Faculty opens single submission detail inside same window
  const singleSub = await apiRequest(baseUrl, `/api/admin/assignments/submissions/${subId}`, { token: facultyToken });
  assert.equal(singleSub.status, 200);
  assert.equal(singleSub.json.files.length, 2);

  // Faculty approves first with Grade A, then realizes edge case is missing and requests resubmission -> stale grade clears!
  const approveFirst = await apiRequest(baseUrl, `/api/admin/assignments/submissions/${subId}/review`, {
    method: 'PATCH',
    token: facultyToken,
    body: { status: 'APPROVED', feedback: 'Initial pass', gradeLabel: 'A (92/100)' },
  });
  assert.equal(approveFirst.status, 200);
  assert.equal(approveFirst.json.submission.gradeLabel, 'A (92/100)');

  // Resubmission without meaningful feedback is rejected (400)
  const missingFeedbackReject = await apiRequest(baseUrl, `/api/admin/assignments/submissions/${subId}/review`, {
    method: 'PATCH',
    token: facultyToken,
    body: { status: 'NEEDS_RESUBMISSION', feedback: 'no' },
  });
  assert.equal(missingFeedbackReject.status, 400);

  const rejectWithFeedback = await apiRequest(baseUrl, `/api/admin/assignments/submissions/${subId}/review`, {
    method: 'PATCH',
    token: facultyToken,
    body: { status: 'NEEDS_RESUBMISSION', feedback: 'Please handle 1xN rectangular matrices and resubmit.' },
  });
  assert.equal(rejectWithFeedback.status, 200);
  assert.equal(rejectWithFeedback.json.submission.status, 'NEEDS_RESUBMISSION');
  assert.equal(rejectWithFeedback.json.submission.gradeLabel, undefined, 'Stale passing grade must clear on NEEDS_RESUBMISSION');

  // Student sees feedback and resubmits v2
  const studentResub = await apiRequest(baseUrl, '/api/student/assignments/assign-java-2/submit', {
    method: 'POST',
    token: studentToken,
    body: {
      folderName: 'matrix-folder-v2',
      notes: 'Fixed 1xN and Mx1 rectangular bounds',
      files: [
        {
          name: 'MatrixSpiral.java',
          relativePath: 'matrix-folder-v2/src/MatrixSpiral.java',
          mimeType: 'text/x-java-source',
          isBinary: false,
          content: 'public class MatrixSpiral { /* fixed bounds */ }',
          sizeBytes: 45,
        },
      ],
    },
  });
  assert.equal(studentResub.status, 201);
  assert.equal(studentResub.json.submission.attemptNumber, 2);
  assert.equal(studentResub.json.submission.history.length, 1);
  assert.equal(studentResub.json.submission.history[0].statusAtClose, 'NEEDS_RESUBMISSION');

  // Faculty issues certificate to student
  const facCert = await apiRequest(baseUrl, '/api/admin/certificates', {
    method: 'POST',
    token: facultyToken,
    body: {
      studentUserId,
      recipientName: 'QA Fresh Student',
      programTitle: 'CORE JAVA ALGORITHMS',
      gradeOrScore: 'Grade A',
    },
  });
  assert.equal(facCert.status, 201);
  const certId = facCert.json.certificate.id as number;

  // =========================================================================
  // PERSONA 4: Super Admin (Governance + Records Sync + Submission Review + Cert Edit + Cleanup)
  // =========================================================================

  // Super Admin creates a brand new student account and checks it immediately shows in All-Student Records matrix
  const createdStu = await apiRequest(baseUrl, '/api/super-admin/users', {
    method: 'POST',
    token: superToken,
    body: {
      fullName: 'Matrix Sync Student',
      username: 'matrix_sync_stu',
      email: 'matrix.sync@javamastery.test',
      password: 'SyncPass123!',
      role: 'ROLE_USER',
      planTier: 'FREE',
    },
  });
  assert.equal(createdStu.status, 201);
  const syncStuId = createdStu.json.user.id as number;

  const recordsAfterCreate = await apiRequest(baseUrl, '/api/admin/assignments/records', { token: superToken });
  assert.equal(recordsAfterCreate.status, 200);
  const syncRow = recordsAfterCreate.json.students.find((s: any) => s.studentUserId === syncStuId);
  assert.ok(syncRow, 'Newly created student must appear immediately in All Student Records matrix');
  assert.equal(syncRow.submittedCount, 0);
  assert.equal(syncRow.notSubmittedCount, recordsAfterCreate.json.assignments.length);
  assert.equal(syncRow.byAssignment['assign-java-1'].status, 'NOT_SUBMITTED');

  // Super Admin reviews and approves student's resubmission and edits Faculty's certificate
  const superApprove = await apiRequest(baseUrl, `/api/admin/assignments/submissions/${subId}/review`, {
    method: 'PATCH',
    token: superToken,
    body: {
      status: 'APPROVED',
      feedback: 'Rectangular matrix bounds verified by Super Admin.',
      gradeLabel: 'A+ (100/100)',
    },
  });
  assert.equal(superApprove.status, 200);
  assert.equal(superApprove.json.submission.reviewedByRole, 'ROLE_SUPER_ADMIN');

  const superEditCert = await apiRequest(baseUrl, `/api/admin/certificates/${certId}`, {
    method: 'PATCH',
    token: superToken,
    body: {
      bannerTitle: 'SUPER ADMIN HONORS AWARD',
      gradeOrScore: 'With Distinction · 100%',
    },
  });
  assert.equal(superEditCert.status, 200);
  assert.equal(superEditCert.json.certificate.issuedByRole, 'ROLE_SUPER_ADMIN');

  // Student sees updated certificate in their own portal
  const studentViewCerts = await apiRequest(baseUrl, '/api/student/certificates', { token: studentToken });
  assert.equal(studentViewCerts.status, 200);
  assert.equal(studentViewCerts.json[0].bannerTitle, 'SUPER ADMIN HONORS AWARD');

  // Super Admin deletes QA Fresh Student -> submissions & certificates for that user are cleaned up cleanly
  const deleteQaStu = await apiRequest(baseUrl, `/api/super-admin/users/${studentUserId}`, {
    method: 'DELETE',
    token: superToken,
  });
  assert.equal(deleteQaStu.status, 200);

  const recordsAfterDelete = await apiRequest(baseUrl, '/api/admin/assignments/records', { token: superToken });
  assert.equal(recordsAfterDelete.status, 200);
  assert.equal(recordsAfterDelete.json.students.some((s: any) => s.studentUserId === studentUserId), false);
  assert.equal(recordsAfterDelete.json.submissions.some((s: any) => s.studentUserId === studentUserId), false);
  assert.equal(recordsAfterDelete.json.certificates.some((c: any) => c.studentUserId === studentUserId), false);
});

test('Forgot password, authenticated change password, and Super Admin recovery flows across all roles', async (t) => {
  const prevSuperPass = process.env.SUPER_ADMIN_PASSCODE;
  process.env.SUPER_ADMIN_PASSCODE = 'ResetPasscode#2026';

  const runtime = await bootstrapServer({
    port: 0,
    host: '127.0.0.1',
    enableVite: false,
    persistState: false,
  });
  const baseUrl = `http://127.0.0.1:${runtime.port}`;
  t.after(async () => {
    await runtime.close();
    if (prevSuperPass === undefined) delete process.env.SUPER_ADMIN_PASSCODE;
    else process.env.SUPER_ADMIN_PASSCODE = prevSuperPass;
  });

  // Register a Super Admin, Student, and Faculty account
  const saReg = await apiRequest(baseUrl, '/api/super-admin/register', {
    method: 'POST',
    body: {
      fullName: 'Recovery Super',
      username: 'recovery_sa',
      email: 'recovery.sa@javamastery.test',
      password: 'OldSuperPassword1!',
      passcode: 'ResetPasscode#2026',
    },
  });
  assert.equal(saReg.status, 201);
  const superToken = saReg.json.token as string;

  const stuCreated = await apiRequest(baseUrl, '/api/super-admin/users', {
    method: 'POST',
    token: superToken,
    body: {
      fullName: 'Recovery Student',
      username: 'recovery_stu',
      email: 'recovery.stu@javamastery.test',
      password: 'OldStudentPass1!',
      role: 'ROLE_USER',
      planTier: 'FREE',
    },
  });
  assert.equal(stuCreated.status, 201);
  const stuId = stuCreated.json.user.id as number;

  const facCreated = await apiRequest(baseUrl, '/api/super-admin/users', {
    method: 'POST',
    token: superToken,
    body: {
      fullName: 'Recovery Faculty',
      username: 'recovery_fac',
      email: 'recovery.fac@javamastery.test',
      password: 'OldFacultyPass1!',
      role: 'ROLE_ADMIN',
      planTier: 'PRO',
    },
  });
  assert.equal(facCreated.status, 201);
  const facId = facCreated.json.user.id as number;

  // 1. Authenticated Student changes their own password
  const stuLogin1 = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'recovery.stu@javamastery.test', password: 'OldStudentPass1!' },
  });
  assert.equal(stuLogin1.status, 200);
  const stuToken = stuLogin1.json.token as string;

  const badChange = await apiRequest(baseUrl, '/api/auth/change-password', {
    method: 'POST',
    token: stuToken,
    body: { currentPassword: 'WrongCurrentPassword', newPassword: 'NewStudentPass2!' },
  });
  assert.equal(badChange.status, 401);

  const okChange = await apiRequest(baseUrl, '/api/auth/change-password', {
    method: 'POST',
    token: stuToken,
    body: { currentPassword: 'OldStudentPass1!', newPassword: 'NewStudentPass2!' },
  });
  assert.equal(okChange.status, 200);

  const stuLoginNew = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'recovery.stu@javamastery.test', password: 'NewStudentPass2!' },
  });
  assert.equal(stuLoginNew.status, 200);

  // 2. Unauthenticated Forgot Password for Student: request -> recoveryCode never leaked publicly -> Super Admin sees code -> reset succeeds (single-use)
  const fpReq = await apiRequest(baseUrl, '/api/auth/forgot-password/request', {
    method: 'POST',
    body: { email: 'recovery.stu@javamastery.test' },
  });
  assert.equal(fpReq.status, 200);
  assert.equal(fpReq.json.recoveryCode, undefined, 'Public forgot-password response must never leak recoveryCode');

  const saOverview = await apiRequest(baseUrl, '/api/super-admin/overview', { token: superToken });
  assert.equal(saOverview.status, 200);
  const stuResetReq = saOverview.json.passwordResetRequests.find((r: any) => r.email === 'recovery.stu@javamastery.test');
  assert.ok(stuResetReq && typeof stuResetReq.recoveryCode === 'string' && stuResetReq.recoveryCode.length === 8);

  const badOtpReset = await apiRequest(baseUrl, '/api/auth/forgot-password/reset', {
    method: 'POST',
    body: {
      email: 'recovery.stu@javamastery.test',
      recoveryCode: 'WRONGCODE',
      newPassword: 'RecoveredPass3!',
    },
  });
  assert.equal(badOtpReset.status, 401);

  const okOtpReset = await apiRequest(baseUrl, '/api/auth/forgot-password/reset', {
    method: 'POST',
    body: {
      email: 'recovery.stu@javamastery.test',
      recoveryCode: stuResetReq.recoveryCode,
      newPassword: 'RecoveredPass3!',
    },
  });
  assert.equal(okOtpReset.status, 200);

  // Code is single-use
  const reuseOtp = await apiRequest(baseUrl, '/api/auth/forgot-password/reset', {
    method: 'POST',
    body: {
      email: 'recovery.stu@javamastery.test',
      recoveryCode: stuResetReq.recoveryCode,
      newPassword: 'AnotherPass4!',
    },
  });
  assert.equal(reuseOtp.status, 401);

  const stuLoginRecovered = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'recovery.stu@javamastery.test', password: 'RecoveredPass3!' },
  });
  assert.equal(stuLoginRecovered.status, 200);

  // 3. Super Admin Forgot Password using server SUPER_ADMIN_PASSCODE
  const saReset = await apiRequest(baseUrl, '/api/auth/forgot-password/reset', {
    method: 'POST',
    body: {
      email: 'recovery.sa@javamastery.test',
      recoveryCode: 'ResetPasscode#2026',
      newPassword: 'NewSuperPassword2!',
    },
  });
  assert.equal(saReset.status, 200);
  const saLoginNew = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'recovery.sa@javamastery.test', password: 'NewSuperPassword2!' },
  });
  assert.equal(saLoginNew.status, 200);

  // 4. Super Admin directly resets Faculty password & generates recovery code
  const directReset = await apiRequest(baseUrl, `/api/super-admin/users/${facId}/password`, {
    method: 'PATCH',
    token: superToken,
    body: { newPassword: 'DirectFacultyPass2!' },
  });
  assert.equal(directReset.status, 200);
  assert.equal(directReset.json.user.registeredPassword, 'DirectFacultyPass2!');

  const facLoginNew = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'recovery.fac@javamastery.test', password: 'DirectFacultyPass2!' },
  });
  assert.equal(facLoginNew.status, 200);

  const genCode = await apiRequest(baseUrl, `/api/super-admin/users/${stuId}/reset-code`, {
    method: 'POST',
    token: superToken,
  });
  assert.equal(genCode.status, 200);
  assert.equal(typeof genCode.json.recoveryCode, 'string');

  // 5. Email delivery verification: Super Admin gets code emailed directly; Faculty & Student get emailed AND appear in Super Admin Console
  const sentEmails: Array<{ to: string; role: string; recoveryCode: string }> = [];
  setRecoveryEmailSenderForTest(async ({ to, role, recoveryCode }) => {
    sentEmails.push({ to, role, recoveryCode });
    return { sent: true, configured: true };
  });

  try {
    const statusRes = await apiRequest(baseUrl, '/api/auth/forgot-password/status');
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.json.emailConfigured, true);

    const missingEmailReq = await apiRequest(baseUrl, '/api/auth/forgot-password/request', {
      method: 'POST',
      body: { email: 'notregistered@javamastery.test', roleHint: 'super-admin' },
    });
    assert.equal(missingEmailReq.status, 404);
    assert.equal(sentEmails.length, 0, 'Unregistered email must not claim or trigger email delivery');

    const saEmailReq = await apiRequest(baseUrl, '/api/auth/forgot-password/request', {
      method: 'POST',
      body: { email: 'recovery.sa@javamastery.test', roleHint: 'super-admin' },
    });
    assert.equal(saEmailReq.status, 200);
    assert.equal(saEmailReq.json.recoveryCode, undefined, 'Super Admin forgot-password must not leak recoveryCode publicly');
    assert.equal(saEmailReq.json.emailSent, true);

    const saSent = sentEmails.find((m) => m.to === 'recovery.sa@javamastery.test');
    assert.ok(saSent && saSent.role === 'ROLE_SUPER_ADMIN' && saSent.recoveryCode.length === 8);

    const saEmailReset = await apiRequest(baseUrl, '/api/auth/forgot-password/reset', {
      method: 'POST',
      body: {
        email: 'recovery.sa@javamastery.test',
        recoveryCode: saSent.recoveryCode,
        newPassword: 'SuperEmailReset9!',
      },
    });
    assert.equal(saEmailReset.status, 200);

    const saEmailLogin = await apiRequest(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'recovery.sa@javamastery.test', password: 'SuperEmailReset9!' },
    });
    assert.equal(saEmailLogin.status, 200);

    // Faculty forgot-password: emailed to registered email AND visible in Super Admin Console
    const facEmailReq = await apiRequest(baseUrl, '/api/auth/forgot-password/request', {
      method: 'POST',
      body: { email: 'recovery.fac@javamastery.test', roleHint: 'admin' },
    });
    assert.equal(facEmailReq.status, 200);
    assert.equal(facEmailReq.json.recoveryCode, undefined);
    assert.equal(facEmailReq.json.emailSent, true);
    assert.equal(facEmailReq.json.superAdminRecoveryAvailable, true);

    const facSent = sentEmails.find((m) => m.to === 'recovery.fac@javamastery.test');
    assert.ok(facSent && facSent.role === 'ROLE_ADMIN' && facSent.recoveryCode.length === 8);

    const saOverviewAfterFac = await apiRequest(baseUrl, '/api/super-admin/overview', { token: superToken });
    assert.equal(saOverviewAfterFac.status, 200);
    assert.equal(saOverviewAfterFac.json.emailConfigured, true);
    const facReqInConsole = saOverviewAfterFac.json.passwordResetRequests.find(
      (r: any) => r.email === 'recovery.fac@javamastery.test'
    );
    assert.ok(facReqInConsole);
    assert.equal(facReqInConsole.recoveryCode, facSent.recoveryCode);
    assert.equal(facReqInConsole.emailSent, true);
  } finally {
    setRecoveryEmailSenderForTest(null);
  }

  // 6. SMTP option normalization: quoted ports, blocked port 25 upgrade, embedded host:port, incoming mail host rejection
  const prevEnv = {
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_SECURE: process.env.SMTP_SECURE,
    SMTP_SERVICE: process.env.SMTP_SERVICE,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    SMTP_FROM: process.env.SMTP_FROM,
  };
  try {
    process.env.SMTP_HOST = 'smtp.gmail.com';
    process.env.SMTP_PORT = '"465"';
    process.env.SMTP_SECURE = '"false"';
    process.env.SMTP_SERVICE = '';
    process.env.SMTP_USER = 'tester@gmail.com';
    process.env.SMTP_PASS = 'abcd efgh ijkl mnop';
    process.env.SMTP_FROM = '';

    const quoted465 = resolveSmtpTransportOptions();
    assert.equal(quoted465.valid, true);
    if (quoted465.valid) {
      assert.equal(quoted465.port, 465);
      assert.equal(quoted465.secure, true);
      assert.equal(quoted465.transportConfig.auth.pass, 'abcdefghijklmnop');
    }

    process.env.SMTP_PORT = '25';
    const upgraded25 = resolveSmtpTransportOptions();
    assert.equal(upgraded25.valid, true);
    if (upgraded25.valid) {
      assert.equal(upgraded25.port, 587);
      assert.equal(upgraded25.secure, false);
    }

    process.env.SMTP_HOST = 'imap.gmail.com';
    process.env.SMTP_PORT = '587';
    const imapRejected = resolveSmtpTransportOptions();
    assert.equal(imapRejected.valid, false);
  } finally {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }

  // 7. Secret-free inbuilt Email ID & Mobile Number recovery + duplicate mobile conflict + rate-limit + leaderboard privacy
  const mobileStuReg = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Mobile Recovery Student',
      username: 'mobile_stu',
      email: 'mobile.stu@javamastery.test',
      mobileNumber: '+91 98765 43210',
      password: 'MobileInitPass1!',
    },
  });
  assert.equal(mobileStuReg.status, 201);
  assert.equal(mobileStuReg.json.user.mobileNumber, '+919876543210');
  const mobileStuId = mobileStuReg.json.user.id as number;

  const approveMobileStu = await apiRequest(baseUrl, `/api/super-admin/users/${mobileStuId}/approve`, {
    method: 'POST',
    token: superToken,
  });
  assert.equal(approveMobileStu.status, 200);

  const mobileStuLogin = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'mobile.stu@javamastery.test', password: 'MobileInitPass1!' },
  });
  assert.equal(mobileStuLogin.status, 200);
  const mobileStuToken = mobileStuLogin.json.token as string;

  // Duplicate mobile number (even formatted differently) must be rejected with 409
  const dupMobileReg = await apiRequest(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Duplicate Mobile Student',
      username: 'dup_mobile_stu',
      email: 'dup.mobile@javamastery.test',
      mobileNumber: '9876543210',
      password: 'DupMobilePass1!',
    },
  });
  assert.equal(dupMobileReg.status, 409);

  // Authenticated user updates recovery profile with a new mobile number and personal Recovery PIN
  const patchRecovery = await apiRequest(baseUrl, '/api/auth/recovery-profile', {
    method: 'PATCH',
    token: mobileStuToken,
    body: {
      mobileNumber: '+91 91234 56789',
      recoveryPin: '7391',
    },
  });
  assert.equal(patchRecovery.status, 200);
  assert.equal(patchRecovery.json.user.mobileNumber, '+919123456789');
  assert.equal(patchRecovery.json.user.hasRecoveryPin, true);

  // Status advertises inbuiltRecoveryAvailable without requiring secrets
  const inbuiltStatus = await apiRequest(baseUrl, '/api/auth/forgot-password/status');
  assert.equal(inbuiltStatus.status, 200);
  assert.equal(inbuiltStatus.json.inbuiltRecoveryAvailable, true);

  // Forgot-password request using formatted mobile number (last 10 digits match) never leaks recoveryCode
  const reqByMobile = await apiRequest(baseUrl, '/api/auth/forgot-password/request', {
    method: 'POST',
    body: { identifier: '9123456789' },
  });
  assert.equal(reqByMobile.status, 200);
  assert.equal(reqByMobile.json.recoveryCode, undefined);
  assert.equal(reqByMobile.json.inbuiltVerifyAvailable, true);
  assert.equal(reqByMobile.json.hasMobileOnFile, true);
  assert.equal(reqByMobile.json.hasRecoveryPin, true);

  // Mismatched mobile number returns 401
  const badInbuiltMobile = await apiRequest(baseUrl, '/api/auth/forgot-password/reset', {
    method: 'POST',
    body: {
      identifier: '9123456789',
      email: 'mobile.stu@javamastery.test',
      username: 'mobile_stu',
      mobileNumber: '9999999999',
      verificationMethod: 'inbuilt',
      newPassword: 'ShouldNotWork1!',
    },
  });
  assert.equal(badInbuiltMobile.status, 401);

  // Wrong recovery PIN (when provided) returns 401
  const badInbuiltPin = await apiRequest(baseUrl, '/api/auth/forgot-password/reset', {
    method: 'POST',
    body: {
      identifier: '9123456789',
      email: 'mobile.stu@javamastery.test',
      username: 'mobile_stu',
      mobileNumber: '+91 91234 56789',
      recoveryPin: '0000',
      verificationMethod: 'inbuilt',
      newPassword: 'ShouldNotWork1!',
    },
  });
  assert.equal(badInbuiltPin.status, 401);

  // Valid inbuilt verification via Email + Mobile + Username + Recovery PIN resets password
  const okInbuiltReset = await apiRequest(baseUrl, '/api/auth/forgot-password/reset', {
    method: 'POST',
    body: {
      identifier: '9123456789',
      email: 'mobile.stu@javamastery.test',
      username: 'mobile_stu',
      mobileNumber: '9123456789',
      recoveryPin: '7391',
      verificationMethod: 'inbuilt',
      newPassword: 'InbuiltRecovered2!',
    },
  });
  assert.equal(okInbuiltReset.status, 200);

  const loginAfterInbuilt = await apiRequest(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'mobile.stu@javamastery.test', password: 'InbuiltRecovered2!' },
  });
  assert.equal(loginAfterInbuilt.status, 200);

  // 5 invalid inbuilt attempts trigger 429 lockout
  for (let attempt = 1; attempt <= 4; attempt++) {
    const failRes = await apiRequest(baseUrl, '/api/auth/forgot-password/reset', {
      method: 'POST',
      body: {
        identifier: 'mobile.stu@javamastery.test',
        email: 'mobile.stu@javamastery.test',
        username: 'wrong_user',
        mobileNumber: '9123456789',
        verificationMethod: 'inbuilt',
        newPassword: 'BlockedAttempt3!',
      },
    });
    assert.equal(failRes.status, 401);
  }
  const fifthFailRes = await apiRequest(baseUrl, '/api/auth/forgot-password/reset', {
    method: 'POST',
    body: {
      identifier: 'mobile.stu@javamastery.test',
      email: 'mobile.stu@javamastery.test',
      username: 'wrong_user',
      mobileNumber: '9123456789',
      verificationMethod: 'inbuilt',
      newPassword: 'BlockedAttempt3!',
    },
  });
  assert.equal(fifthFailRes.status, 429);

  // Leaderboard must never expose private mobileNumber, email, or hasRecoveryPin
  const publicLeaderboard = await apiRequest(baseUrl, '/api/leaderboard');
  assert.equal(publicLeaderboard.status, 200);
  const lbUsers = (publicLeaderboard.json.global ?? []) as any[];
  const mobileStuOnLb = lbUsers.find((u) => u.username === 'mobile_stu');
  assert.ok(mobileStuOnLb, 'Registered student should appear in leaderboard');
  assert.equal(mobileStuOnLb.mobileNumber, undefined, 'Leaderboard must not expose mobileNumber');
  assert.equal(mobileStuOnLb.hasRecoveryPin, undefined, 'Leaderboard must not expose hasRecoveryPin');
  assert.notEqual(mobileStuOnLb.email, 'mobile.stu@javamastery.test', 'Leaderboard must not expose user email');
});

test('Hostinger PHP production bundle, security rules, and full Student/Faculty/Super-Admin route parity', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const root = process.cwd();

  const phpApiPath = path.join(root, 'hostinger-php', 'api', 'index.php');
  const rootHtaccessPath = path.join(root, 'hostinger-php', '.htaccess');
  const apiHtaccessPath = path.join(root, 'hostinger-php', 'api', '.htaccess');
  const dataHtaccessPath = path.join(root, 'hostinger-php', 'api', 'data', '.htaccess');

  assert.equal(fs.existsSync(phpApiPath), true, 'hostinger-php/api/index.php must exist');
  assert.equal(fs.existsSync(rootHtaccessPath), true, 'hostinger-php/.htaccess must exist');
  assert.equal(fs.existsSync(apiHtaccessPath), true, 'hostinger-php/api/.htaccess must exist');
  assert.equal(fs.existsSync(dataHtaccessPath), true, 'hostinger-php/api/data/.htaccess must exist');

  const rootHtaccess = fs.readFileSync(rootHtaccessPath, 'utf8');
  assert.match(rootHtaccess, /HTTP_AUTHORIZATION/);
  assert.match(rootHtaccess, /api\/index\.php/);
  assert.match(rootHtaccess, /FilesMatch "\^\\\."/);

  const apiHtaccess = fs.readFileSync(apiHtaccessPath, 'utf8');
  assert.match(apiHtaccess, /curriculum-data\.json/);
  assert.match(apiHtaccess, /Deny from all|Require all denied/);

  const dataHtaccess = fs.readFileSync(dataHtaccessPath, 'utf8');
  assert.match(dataHtaccess, /Deny from all|Require all denied/);

  const phpSource = fs.readFileSync(phpApiPath, 'utf8');
  assert.equal(phpSource.startsWith('<?php'), true, 'PHP entry must start with <?php');

  // Verify deprecated demo auth endpoints were completely removed from PHP backend too
  for (const removedRoute of ['/auth/demo-student', '/auth/demo-faculty', '/auth/demo-super-admin']) {
    assert.equal(phpSource.includes(removedRoute), false, `PHP backend must not expose ${removedRoute}`);
  }

  // Verify no hardcoded passcodes exist in PHP backend
  assert.equal(phpSource.includes('Sadmin@1234'), false, 'Passcodes must come from env/config, never hardcoded');

  // Verify balanced braces and parentheses outside PHP strings and comments
  let braceDepth = 0;
  let parenDepth = 0;
  let inSingle = false;
  let inDouble = false;
  let inLineComment = false;
  let inBlockComment = false;
  for (let i = 0; i < phpSource.length; i++) {
    const ch = phpSource[i];
    const next = phpSource[i + 1] ?? '';
    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (inSingle) {
      if (ch === '\\') {
        i++;
      } else if (ch === "'") {
        inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      if (ch === '\\') {
        i++;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (ch === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === '#') {
      inLineComment = true;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '{') braceDepth++;
    else if (ch === '}') braceDepth--;
    else if (ch === '(') parenDepth++;
    else if (ch === ')') parenDepth--;
    assert.ok(braceDepth >= 0, `Unmatched closing brace in PHP at index ${i}`);
    assert.ok(parenDepth >= 0, `Unmatched closing paren in PHP at index ${i}`);
  }
  assert.equal(braceDepth, 0, 'All PHP curly braces must be balanced');
  assert.equal(parenDepth, 0, 'All PHP parentheses must be balanced');

  // Verify 1:1 PHP endpoint coverage for Student, Faculty/Admin, and Super Admin workflows
  const requiredPhpPatterns = [
    '/health',
    '/shared-app-status',
    '/auth/register',
    '/auth/login',
    '/auth/me',
    '/auth/change-password',
    '/auth/recovery-profile',
    '/auth/forgot-password/status',
    '/auth/forgot-password/request',
    '/auth/forgot-password/reset',
    'inbuiltVerifyAvailable',
    'Access-Control-Allow-Origin',
    '/student/dashboard',
    '/student/upgrade-plan',
    '/student/assignments/submissions',
    '/student/certificates',
    '/quiz-attempts/history',
    '/leaderboard',
    '/competitions',
    '/competitions/party',
    '/admin/bootstrap-status',
    '/admin/register',
    '/admin/bootstrap-claim',
    '/admin/overview',
    '/admin/questions',
    '/admin/competitions',
    '/admin/assignments/records',
    '/admin/certificates',
    '/super-admin/bootstrap-status',
    '/super-admin/register',
    '/super-admin/bootstrap-claim',
    '/super-admin/overview',
    '/super-admin/test-email',
    '/super-admin/users',
    '/approve',
    '/reset-code',
  ];
  for (const routeFragment of requiredPhpPatterns) {
    assert.equal(phpSource.includes(routeFragment), true, `PHP backend must handle route fragment ${routeFragment}`);
  }

  // Verify built Hostinger production artifacts (dist-hostinger/ and dist-hostinger.zip)
  const distHostinger = path.join(root, 'dist-hostinger');
  const distZip = path.join(root, 'dist-hostinger.zip');
  assert.equal(fs.existsSync(path.join(distHostinger, 'index.html')), true, 'dist-hostinger/index.html must exist');
  assert.equal(fs.existsSync(path.join(distHostinger, '.htaccess')), true, 'dist-hostinger/.htaccess must exist');
  assert.equal(fs.existsSync(path.join(distHostinger, 'hostinger-config.js')), true, 'dist-hostinger/hostinger-config.js must exist');
  assert.equal(fs.existsSync(path.join(distHostinger, 'HOSTINGER-SUBDOMAIN-DEPLOY.txt')), true, 'dist-hostinger/HOSTINGER-SUBDOMAIN-DEPLOY.txt must exist');
  assert.equal(fs.existsSync(path.join(distHostinger, 'api', 'index.php')), true, 'dist-hostinger/api/index.php must exist');
  assert.equal(fs.existsSync(path.join(distHostinger, 'api', '.htaccess')), true, 'dist-hostinger/api/.htaccess must exist');
  assert.equal(fs.existsSync(path.join(distHostinger, 'api', 'data', '.htaccess')), true, 'dist-hostinger/api/data/.htaccess must exist');

  // Verify dist-hostinger is NOT listed in .gitignore
  const gitignoreContent = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
  assert.equal(
    /^\s*dist-hostinger(\/|\.zip)?\s*$/m.test(gitignoreContent),
    false,
    '.gitignore must not ignore dist-hostinger'
  );

  const curriculumDataPath = path.join(distHostinger, 'api', 'curriculum-data.json');
  assert.equal(fs.existsSync(curriculumDataPath), true, 'dist-hostinger/api/curriculum-data.json must exist');
  const curriculumData = JSON.parse(fs.readFileSync(curriculumDataPath, 'utf8'));
  assert.ok(Array.isArray(curriculumData.topics) && curriculumData.topics.length >= 100);
  assert.ok(Array.isArray(curriculumData.assignments) && curriculumData.assignments.length >= 4);
  assert.ok(curriculumData.quizzesByTopic && Object.keys(curriculumData.quizzesByTopic).length >= 100);

  assert.equal(fs.existsSync(distZip), true, 'dist-hostinger.zip must exist');
  const zipBuf = fs.readFileSync(distZip);
  assert.ok(zipBuf.length > 100_000, 'dist-hostinger.zip must contain full production assets');
  assert.equal(zipBuf.readUInt32LE(0), 0x04034b50, 'dist-hostinger.zip must begin with valid PK ZIP header');
});

test('Production entrypoint server.ts loads cleanly under native Node.js (node server.ts / Cloud Run)', async () => {
  const { execFileSync } = await import('node:child_process');
  const out = execFileSync(
    process.execPath,
    ['--input-type=module', '-e', "const m = await import('./server.ts'); if (typeof m.bootstrapServer !== 'function') process.exit(2); console.log('OK');"],
    {
      cwd: process.cwd(),
      env: { ...process.env, NODE_ENV: 'production', JM_DISABLE_PERSISTENCE: '1' },
      encoding: 'utf8',
      timeout: 10000,
    }
  );
  assert.equal(out.trim(), 'OK');
});


