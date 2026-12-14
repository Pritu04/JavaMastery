<?php
declare(strict_types=1);

/**
 * JavaMastery PHP 8+ API Controller for Hostinger PHP/HTML Subdomains.
 * Mirrors the Express + WebSocket API routes in server.ts using file-locked JSON persistence
 * and stateless BattleZone timer progression synced via HTTP polling.
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Cache-Control: no-store, no-cache, must-revalidate');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

define('DATA_DIR', __DIR__ . '/data');
define('STATE_FILE', DATA_DIR . '/state.json');
define('LOCK_FILE', DATA_DIR . '/state.lock');
define('CURRICULUM_FILE', __DIR__ . '/curriculum-data.json');

if (!is_dir(DATA_DIR)) {
    @mkdir(DATA_DIR, 0755, true);
}

$ALLOWED_CHARACTERS = [
    'turbo-duck',
    'cyber-cat',
    'sir-compile',
    'prof-bug',
    'java-cup',
    'pixel-alien',
    'ninja-panda',
    'dj-byte',
];

function respondJson(int $status, $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function nowMs(): int
{
    return (int) floor(microtime(true) * 1000);
}

function base64UrlEncode(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode(string $data): string
{
    $remainder = strlen($data) % 4;
    if ($remainder > 0) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    $decoded = base64_decode(strtr($data, '-_', '+/'), true);
    return $decoded === false ? '' : $decoded;
}

function resolveJwtSecret(array &$state): string
{
    $env = getenv('JWT_SECRET');
    if (is_string($env) && strlen(trim($env)) >= 16) {
        return trim($env);
    }
    if (!empty($state['jwtSecret']) && is_string($state['jwtSecret'])) {
        return $state['jwtSecret'];
    }
    $state['jwtSecret'] = bin2hex(random_bytes(32));
    return $state['jwtSecret'];
}

function signJwt(array $payload, string $secret, int $expiresInSec = 86400): string
{
    $header = base64UrlEncode(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $now = time();
    $payload['iat'] = $now;
    $payload['exp'] = $now + $expiresInSec;
    $body = base64UrlEncode(json_encode($payload));
    $sig = base64UrlEncode(hash_hmac('sha256', $header . '.' . $body, $secret, true));
    return $header . '.' . $body . '.' . $sig;
}

function verifyJwt(string $token, string $secret): ?array
{
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        return null;
    }
    [$header, $body, $sig] = $parts;
    $expected = base64UrlEncode(hash_hmac('sha256', $header . '.' . $body, $secret, true));
    if (!hash_equals($expected, $sig)) {
        return null;
    }
    $decoded = json_decode(base64UrlDecode($body), true);
    if (!is_array($decoded)) {
        return null;
    }
    if (isset($decoded['exp']) && is_numeric($decoded['exp']) && (int) $decoded['exp'] < time()) {
        return null;
    }
    return $decoded;
}

function getBearerToken(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!$header && function_exists('getallheaders')) {
        $headers = getallheaders();
        foreach ($headers as $k => $v) {
            if (strtolower((string) $k) === 'authorization') {
                $header = (string) $v;
                break;
            }
        }
    }
    if (!is_string($header) || stripos($header, 'Bearer ') !== 0) {
        return null;
    }
    $token = trim(substr($header, 7));
    if ($token === '' || $token === 'null' || $token === 'undefined') {
        return null;
    }
    return $token;
}

function normalizeRole(?string $role): string
{
    if ($role === 'ROLE_SUPER_ADMIN') {
        return 'ROLE_SUPER_ADMIN';
    }
    if ($role === 'ROLE_ADMIN') {
        return 'ROLE_ADMIN';
    }
    return 'ROLE_USER';
}

function isAdminRole(?string $role): bool
{
    return $role === 'ROLE_ADMIN' || $role === 'ROLE_SUPER_ADMIN';
}

function isSuperAdminRole(?string $role): bool
{
    return $role === 'ROLE_SUPER_ADMIN';
}

function sanitizeCharacterId($id, array $allowed): string
{
    $s = trim((string) ($id ?? ''));
    return in_array($s, $allowed, true) ? $s : 'turbo-duck';
}

function normalizeNick(string $raw): string
{
    return strtolower(trim((string) preg_replace('/\s+/', ' ', $raw)));
}

function loadCurriculum(): array
{
    if (!file_exists(CURRICULUM_FILE)) {
        return [
            'topics' => [],
            'achievements' => [],
            'levelThresholds' => [['level' => 1, 'title' => 'Code Beginner', 'minXp' => 0]],
            'projectsCount' => 7,
            'quizzesByTopic' => [],
        ];
    }
    $data = json_decode((string) file_get_contents(CURRICULUM_FILE), true);
    return is_array($data) ? $data : [
        'topics' => [],
        'achievements' => [],
        'levelThresholds' => [['level' => 1, 'title' => 'Code Beginner', 'minXp' => 0]],
        'projectsCount' => 7,
        'quizzesByTopic' => [],
    ];
}

function computeLevel(int $xp, array $thresholds): array
{
    $matched = $thresholds[0] ?? ['level' => 1, 'title' => 'Code Beginner', 'minXp' => 0];
    foreach ($thresholds as $t) {
        if ($xp >= (int) ($t['minXp'] ?? 0)) {
            $matched = $t;
        }
    }
    return ['level' => (int) $matched['level'], 'title' => (string) $matched['title']];
}

function pickQuestionsForTopic(array $curriculum, array $state, string $topicId, int $count = 5): array
{
    $base = $curriculum['quizzesByTopic'][$topicId] ?? [];
    if (empty($base) && !empty($curriculum['topics'])) {
        $firstTopicId = $curriculum['topics'][0]['id'] ?? '';
        $base = $curriculum['quizzesByTopic'][$firstTopicId] ?? [];
    }
    $custom = $state['customQuestionsByTopic'][$topicId] ?? [];
    return array_slice(array_merge($base, $custom), 0, $count);
}

function createInitialState(array $curriculum): array
{
    $today = gmdate('Y-m-d');
    $nowIso = gmdate('c');
    $thresholds = $curriculum['levelThresholds'];

    $makeUser = function (
        int $id,
        string $username,
        string $email,
        string $fullName,
        string $password,
        string $role,
        int $xp,
        int $streak,
        ?string $planTier = null
    ) use ($today, $nowIso, $thresholds): array {
        $lvl = computeLevel($xp, $thresholds);
        $norm = normalizeRole($role);
        return [
            'id' => $id,
            'username' => $username,
            'email' => strtolower($email),
            'fullName' => $fullName,
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'role' => $norm,
            'status' => 'ACTIVE',
            'planTier' => $planTier ?? (isAdminRole($norm) ? 'PRO' : 'FREE'),
            'xpPoints' => $xp,
            'currentLevel' => $lvl['level'],
            'streakDays' => $streak,
            'completedTopicIds' => [],
            'completedProjectSteps' => [],
            'unlockedAchievementCodes' => [],
            'xpTxKeys' => [],
            'activeDates' => [$today],
            'createdAt' => $nowIso,
        ];
    };

    $demoStudent = $makeUser(1, 'aarav_dev', 'aarav@javamastery.dev', 'Aarav Mehta', 'StudentDemo123!', 'ROLE_USER', 720, 7);
    $demoStudent['completedTopicIds'] = ['core-java-1', 'core-java-2', 'core-java-3', 'sql-1'];
    $demoStudent['completedProjectSteps'] = ['proj-1:1', 'proj-1:2'];
    $demoStudent['unlockedAchievementCodes'] = ['FIRST_CODE', 'SEVEN_DAY_STREAK'];
    $demoStudent['activeDates'] = array_values(array_unique(array_merge(
        $demoStudent['activeDates'],
        ['2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30']
    )));

    $peer1 = $makeUser(2, 'kavya_spring', 'kavya@javamastery.dev', 'Kavya Nair', 'PeerPass123!', 'ROLE_USER', 2840, 14);
    $peer1['unlockedAchievementCodes'] = ['FIRST_CODE', 'COMPETITION_CHAMPION', 'QUIZ_MASTER'];

    $peer2 = $makeUser(3, 'rohan_jvm', 'rohan@javamastery.dev', 'Rohan Kulkarni', 'PeerPass123!', 'ROLE_USER', 2190, 9);
    $peer2['unlockedAchievementCodes'] = ['FIRST_CODE', 'CODE_WARRIOR'];

    $peer3 = $makeUser(4, 'diya_react', 'diya@javamastery.dev', 'Diya Sharma', 'PeerPass123!', 'ROLE_USER', 1650, 6);

    $emptyState = ['customQuestionsByTopic' => []];
    $nowSec = time();

    $comp1 = [
        'id' => 1,
        'roomCode' => 'JM-CORE01',
        'title' => 'Core Java OOP & Streams Blitz',
        'topicCategory' => 'Core Java',
        'topicId' => 'core-java-17',
        'difficulty' => 'MEDIUM',
        'status' => 'UPCOMING',
        'questionTimerSeconds' => 18,
        'maxParticipants' => 50,
        'hostUserId' => null,
        'scheduledStart' => gmdate('c', $nowSec + 900),
        'questions' => pickQuestionsForTopic($curriculum, $emptyState, 'core-java-17', 5),
        'participants' => [
            '2' => [
                'userId' => 2,
                'username' => 'kavya_spring',
                'fullName' => 'Kavya Nair',
                'nickname' => 'LambdaLlama',
                'characterId' => 'cyber-cat',
                'joinedAtMs' => nowMs() - 60000,
                'currentScore' => 0,
                'correctCount' => 0,
                'totalResponseMs' => 0,
            ],
            '3' => [
                'userId' => 3,
                'username' => 'rohan_jvm',
                'fullName' => 'Rohan Kulkarni',
                'nickname' => 'NullPointerNinja',
                'characterId' => 'ninja-panda',
                'joinedAtMs' => nowMs() - 45000,
                'currentScore' => 0,
                'correctCount' => 0,
                'totalResponseMs' => 0,
            ],
        ],
        'submissions' => [],
        'activeQuestionIndex' => -1,
        'roundStartedAtMs' => 0,
        'activeQuestionStartedAtMs' => 0,
        'activeQuestionClosesAtMs' => 0,
        'lastRevealedAnswer' => null,
        'hostTransferHash' => null,
        'endedAt' => null,
        'results' => [],
    ];

    $comp2 = [
        'id' => 2,
        'roomCode' => 'JM-SPRING',
        'title' => 'Spring Boot & JWT Security Duel',
        'topicCategory' => 'Advanced Java',
        'topicId' => 'advanced-java-29',
        'difficulty' => 'HARD',
        'status' => 'UPCOMING',
        'questionTimerSeconds' => 20,
        'maxParticipants' => 40,
        'hostUserId' => null,
        'scheduledStart' => gmdate('c', $nowSec + 2100),
        'questions' => pickQuestionsForTopic($curriculum, $emptyState, 'advanced-java-29', 5),
        'participants' => [
            '2' => [
                'userId' => 2,
                'username' => 'kavya_spring',
                'fullName' => 'Kavya Nair',
                'nickname' => 'BeanInjector',
                'characterId' => 'turbo-duck',
                'joinedAtMs' => nowMs() - 30000,
                'currentScore' => 0,
                'correctCount' => 0,
                'totalResponseMs' => 0,
            ],
        ],
        'submissions' => [],
        'activeQuestionIndex' => -1,
        'roundStartedAtMs' => 0,
        'activeQuestionStartedAtMs' => 0,
        'activeQuestionClosesAtMs' => 0,
        'lastRevealedAnswer' => null,
        'hostTransferHash' => null,
        'endedAt' => null,
        'results' => [],
    ];

    $comp3 = [
        'id' => 3,
        'roomCode' => 'JM-SQL808',
        'title' => 'MySQL Joins & Indexing Showdown',
        'topicCategory' => 'SQL & MySQL',
        'topicId' => 'sql-14',
        'difficulty' => 'MEDIUM',
        'status' => 'ENDED',
        'questionTimerSeconds' => 15,
        'maxParticipants' => 60,
        'hostUserId' => null,
        'scheduledStart' => gmdate('c', $nowSec - 3600),
        'questions' => pickQuestionsForTopic($curriculum, $emptyState, 'sql-14', 5),
        'participants' => [],
        'submissions' => [],
        'activeQuestionIndex' => 5,
        'roundStartedAtMs' => 0,
        'activeQuestionStartedAtMs' => 0,
        'activeQuestionClosesAtMs' => 0,
        'lastRevealedAnswer' => null,
        'hostTransferHash' => null,
        'endedAt' => gmdate('c', $nowSec - 3000),
        'results' => [
            ['rank' => 1, 'userId' => 2, 'username' => 'kavya_spring', 'fullName' => 'Kavya Nair', 'nickname' => 'QueryGoblin', 'characterId' => 'sir-compile', 'totalPoints' => 685, 'correctAnswers' => 5, 'incorrectAnswers' => 0, 'accuracyPct' => 100, 'completionTimeMs' => 11240],
            ['rank' => 2, 'userId' => 3, 'username' => 'rohan_jvm', 'fullName' => 'Rohan Kulkarni', 'nickname' => 'NullPointerNinja', 'characterId' => 'ninja-panda', 'totalPoints' => 540, 'correctAnswers' => 4, 'incorrectAnswers' => 1, 'accuracyPct' => 80, 'completionTimeMs' => 14890],
            ['rank' => 3, 'userId' => 4, 'username' => 'diya_react', 'fullName' => 'Diya Sharma', 'nickname' => 'CaffeineCompiler', 'characterId' => 'java-cup', 'totalPoints' => 410, 'correctAnswers' => 3, 'incorrectAnswers' => 2, 'accuracyPct' => 60, 'completionTimeMs' => 18400],
        ],
    ];

    $posts = [
        [
            'id' => 1,
            'userId' => 2,
            'username' => 'kavya_spring',
            'fullName' => 'Kavya Nair',
            'category' => 'Q&A',
            'topicSlug' => 'stream-api',
            'title' => 'When should we prefer Collectors.toMap vs groupingBy in Spring services?',
            'body' => 'I am building the Online Quiz project in DevSpace and mapping questionId -> Question. Which collector prevents duplicate key IllegalStateException best?',
            'likedUserIds' => [3, 1],
            'comments' => [
                [
                    'id' => 1,
                    'userId' => 3,
                    'username' => 'rohan_jvm',
                    'fullName' => 'Rohan Kulkarni',
                    'body' => 'Pass a merge function as the 3rd arg to Collectors.toMap(Question::getId, Function.identity(), (a, b) -> a) for 1:1 maps, and groupingBy when keys map to a List.',
                    'createdAt' => gmdate('c', $nowSec - 7200),
                ],
            ],
            'createdAt' => gmdate('c', $nowSec - 10800),
        ],
        [
            'id' => 2,
            'userId' => 3,
            'username' => 'rohan_jvm',
            'fullName' => 'Rohan Kulkarni',
            'category' => 'Project Showcase',
            'topicSlug' => null,
            'title' => 'Completed Student Management System with Pageable MySQL search!',
            'body' => 'Finished all 33 steps in DevSpace. Adding the B-Tree index on roll_no dropped search latency from 48ms down to 4ms on 10k seeded rows.',
            'likedUserIds' => [2],
            'comments' => [],
            'createdAt' => gmdate('c', $nowSec - 5400),
        ],
        [
            'id' => 3,
            'userId' => 4,
            'username' => 'diya_react',
            'fullName' => 'Diya Sharma',
            'category' => 'Study Group',
            'topicSlug' => null,
            'title' => 'Weekend Spring Security + JWT Study Squad — Joining JM-SPRING',
            'body' => 'Going through Chapter 27-29 of Advanced Java tonight before entering the BattleZone Spring Boot duel. Drop questions below!',
            'likedUserIds' => [1],
            'comments' => [],
            'createdAt' => gmdate('c', $nowSec - 2400),
        ],
    ];

    return [
        'jwtSecret' => bin2hex(random_bytes(32)),
        'nextUserId' => 5,
        'nextAttemptId' => 1,
        'nextCompId' => 4,
        'nextPostId' => 4,
        'nextCommentId' => 2,
        'nextAuditId' => 1,
        'adminClaimedHash' => null,
        'adminClaimEmail' => null,
        'superAdminClaimedHash' => null,
        'superAdminClaimEmail' => null,
        'users' => [
            '1' => $demoStudent,
            '2' => $peer1,
            '3' => $peer2,
            '4' => $peer3,
        ],
        'quizAttempts' => [],
        'customQuestionsByTopic' => [],
        'customTopicOverrides' => [],
        'competitions' => [
            '1' => $comp1,
            '2' => $comp2,
            '3' => $comp3,
        ],
        'communityPosts' => $posts,
        'auditLogs' => [],
    ];
}

function findUserByEmail(array $state, string $email): ?array
{
    $clean = strtolower(trim($email));
    foreach ($state['users'] as $u) {
        if (strtolower((string) $u['email']) === $clean) {
            return $u;
        }
    }
    return null;
}

function findUserByUsername(array $state, string $username): ?array
{
    $clean = strtolower(trim($username));
    foreach ($state['users'] as $u) {
        if (strtolower((string) $u['username']) === $clean) {
            return $u;
        }
    }
    return null;
}

function createUser(
    array &$state,
    array $curriculum,
    string $username,
    string $email,
    string $fullName,
    string $password,
    string $role,
    int $xp = 0,
    int $streak = 1,
    ?string $planTier = null
): array {
    $id = (int) $state['nextUserId']++;
    $lvl = computeLevel($xp, $curriculum['levelThresholds']);
    $norm = normalizeRole($role);
    $user = [
        'id' => $id,
        'username' => $username,
        'email' => strtolower(trim($email)),
        'fullName' => $fullName,
        'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
        'role' => $norm,
        'status' => 'ACTIVE',
        'planTier' => $planTier ?? (isAdminRole($norm) ? 'PRO' : 'FREE'),
        'xpPoints' => $xp,
        'currentLevel' => $lvl['level'],
        'streakDays' => $streak,
        'completedTopicIds' => [],
        'completedProjectSteps' => [],
        'unlockedAchievementCodes' => [],
        'xpTxKeys' => [],
        'activeDates' => [gmdate('Y-m-d')],
        'createdAt' => gmdate('c'),
    ];
    $state['users'][(string) $id] = $user;
    return $user;
}

function awardXpIdempotent(array &$user, array $curriculum, string $sourceType, string $sourceId, int $amount): int
{
    $key = $sourceType . ':' . $sourceId;
    if ($amount <= 0 || in_array($key, $user['xpTxKeys'], true)) {
        return 0;
    }
    $user['xpTxKeys'][] = $key;
    $user['xpPoints'] = (int) $user['xpPoints'] + $amount;
    $lvl = computeLevel((int) $user['xpPoints'], $curriculum['levelThresholds']);
    $user['currentLevel'] = $lvl['level'];
    if ($user['currentLevel'] >= 4 && !in_array('CODE_WARRIOR', $user['unlockedAchievementCodes'], true)) {
        $user['unlockedAchievementCodes'][] = 'CODE_WARRIOR';
    }
    $today = gmdate('Y-m-d');
    if (!in_array($today, $user['activeDates'], true)) {
        $user['activeDates'][] = $today;
    }
    return $amount;
}

function serializeUser(array $u, array $state, array $curriculum): array
{
    $lvl = computeLevel((int) $u['xpPoints'], $curriculum['levelThresholds']);
    $attempts = array_values(array_filter($state['quizAttempts'], fn ($a) => (int) $a['userId'] === (int) $u['id']));
    $avgScore = 0;
    if (count($attempts) > 0) {
        $sum = array_sum(array_map(fn ($a) => (float) $a['percentage'], $attempts));
        $avgScore = (int) round($sum / count($attempts));
    }
    $played = 0;
    $won = 0;
    foreach ($state['competitions'] as $c) {
        if (($c['status'] ?? '') === 'ENDED') {
            foreach ($c['results'] ?? [] as $r) {
                if ((int) $r['userId'] === (int) $u['id']) {
                    $played++;
                    if ((int) $r['rank'] === 1) {
                        $won++;
                    }
                }
            }
        }
    }
    $norm = normalizeRole($u['role'] ?? 'ROLE_USER');
    return [
        'id' => (int) $u['id'],
        'username' => (string) $u['username'],
        'email' => (string) $u['email'],
        'fullName' => (string) $u['fullName'],
        'role' => $norm,
        'status' => $u['status'] ?? 'ACTIVE',
        'planTier' => $u['planTier'] ?? (isAdminRole($norm) ? 'PRO' : 'FREE'),
        'xpPoints' => (int) $u['xpPoints'],
        'currentLevel' => $lvl['level'],
        'levelTitle' => $lvl['title'],
        'streakDays' => (int) ($u['streakDays'] ?? 1),
        'completedTopicIds' => array_values($u['completedTopicIds'] ?? []),
        'completedProjectSteps' => array_values($u['completedProjectSteps'] ?? []),
        'unlockedAchievementCodes' => array_values($u['unlockedAchievementCodes'] ?? []),
        'quizAttemptCount' => count($attempts),
        'averageQuizScore' => $avgScore,
        'competitionsPlayed' => $played,
        'competitionsWon' => $won,
        'createdAt' => $u['createdAt'] ?? gmdate('c'),
    ];
}

function appendAuditLog(array &$state, array $entry): void
{
    $entry['id'] = (int) $state['nextAuditId']++;
    $entry['createdAt'] = gmdate('c');
    array_unshift($state['auditLogs'], $entry);
    if (count($state['auditLogs']) > 200) {
        $state['auditLogs'] = array_slice($state['auditLogs'], 0, 200);
    }
}

function countActiveSuperAdmins(array $state): int
{
    $count = 0;
    foreach ($state['users'] as $u) {
        if (isSuperAdminRole($u['role'] ?? '') && ($u['status'] ?? 'ACTIVE') !== 'SUSPENDED') {
            $count++;
        }
    }
    return $count;
}

function computeCompetitionLeaderboard(array $comp): array
{
    $list = array_values($comp['participants'] ?? []);
    usort($list, function ($a, $b) {
        if ((int) $b['currentScore'] !== (int) $a['currentScore']) {
            return (int) $b['currentScore'] <=> (int) $a['currentScore'];
        }
        if ((int) $b['correctCount'] !== (int) $a['correctCount']) {
            return (int) $b['correctCount'] <=> (int) $a['correctCount'];
        }
        if ((int) $a['totalResponseMs'] !== (int) $b['totalResponseMs']) {
            return (int) $a['totalResponseMs'] <=> (int) $b['totalResponseMs'];
        }
        return (int) $a['joinedAtMs'] <=> (int) $b['joinedAtMs'];
    });
    $out = [];
    foreach ($list as $idx => $p) {
        $out[] = [
            'rank' => $idx + 1,
            'userId' => (int) $p['userId'],
            'username' => (string) $p['username'],
            'fullName' => (string) $p['fullName'],
            'nickname' => (string) (($p['nickname'] ?? '') ?: $p['fullName']),
            'characterId' => (string) (($p['characterId'] ?? '') ?: 'turbo-duck'),
            'score' => (int) $p['currentScore'],
            'correctCount' => (int) $p['correctCount'],
            'totalResponseMs' => (int) $p['totalResponseMs'],
        ];
    }
    return $out;
}

function finishCompetition(array &$state, array $curriculum, array &$comp): void
{
    $comp['status'] = 'ENDED';
    $comp['endedAt'] = gmdate('c');
    $comp['activeQuestionIndex'] = count($comp['questions']);
    $comp['lastRevealedAnswer'] = null;
    $board = computeCompetitionLeaderboard($comp);
    $totalQ = count($comp['questions']);
    $results = [];

    foreach ($board as $entry) {
        $incorrect = max(0, $totalQ - $entry['correctCount']);
        $accuracy = $totalQ > 0 ? round(($entry['correctCount'] * 100) / $totalQ, 2) : 0;
        $uidKey = (string) $entry['userId'];
        if (isset($state['users'][$uidKey])) {
            if ($entry['rank'] === 1) {
                awardXpIdempotent($state['users'][$uidKey], $curriculum, 'ARENA_WIN', (string) $comp['id'], 250);
                if (!in_array('COMPETITION_CHAMPION', $state['users'][$uidKey]['unlockedAchievementCodes'], true)) {
                    $state['users'][$uidKey]['unlockedAchievementCodes'][] = 'COMPETITION_CHAMPION';
                }
            } else {
                awardXpIdempotent($state['users'][$uidKey], $curriculum, 'ARENA_PLAY', (string) $comp['id'], 60);
            }
        }
        $results[] = [
            'rank' => $entry['rank'],
            'userId' => $entry['userId'],
            'username' => $entry['username'],
            'fullName' => $entry['fullName'],
            'nickname' => $entry['nickname'],
            'characterId' => $entry['characterId'],
            'totalPoints' => $entry['score'],
            'correctAnswers' => $entry['correctCount'],
            'incorrectAnswers' => $incorrect,
            'accuracyPct' => $accuracy,
            'completionTimeMs' => $entry['totalResponseMs'],
        ];
    }
    $comp['results'] = $results;
}

function syncCompetitionTimers(array &$state, array $curriculum, array &$comp): bool
{
    if (($comp['status'] ?? '') !== 'LIVE') {
        return false;
    }
    $questions = $comp['questions'] ?? [];
    $totalQ = count($questions);
    if ($totalQ === 0) {
        finishCompetition($state, $curriculum, $comp);
        return true;
    }

    $roundStart = (int) ($comp['roundStartedAtMs'] ?? 0);
    if ($roundStart <= 0) {
        $roundStart = nowMs();
        $comp['roundStartedAtMs'] = $roundStart;
    }

    $qMs = max(10, (int) ($comp['questionTimerSeconds'] ?? 18)) * 1000;
    $revealMs = 3000;
    $slotMs = $qMs + $revealMs;
    $elapsed = max(0, nowMs() - $roundStart);
    $targetIdx = (int) floor($elapsed / $slotMs);

    if ($targetIdx >= $totalQ) {
        finishCompetition($state, $curriculum, $comp);
        return true;
    }

    $changed = false;
    $qStart = $roundStart + ($targetIdx * $slotMs);
    $qClose = $qStart + $qMs;
    if ((int) ($comp['activeQuestionIndex'] ?? -1) !== $targetIdx) {
        $comp['activeQuestionIndex'] = $targetIdx;
        $comp['activeQuestionStartedAtMs'] = $qStart;
        $comp['activeQuestionClosesAtMs'] = $qClose;
        $comp['lastRevealedAnswer'] = null;
        $changed = true;
    }

    $q = $questions[$targetIdx];
    if (nowMs() >= $qClose) {
        if (empty($comp['lastRevealedAnswer']) || ($comp['lastRevealedAnswer']['questionId'] ?? '') !== $q['id']) {
            $comp['lastRevealedAnswer'] = [
                'questionId' => $q['id'],
                'correctOptionId' => $q['correctOptionId'],
                'explanation' => $q['explanation'],
            ];
            $changed = true;
        }
    } elseif (!empty($comp['lastRevealedAnswer'])) {
        $comp['lastRevealedAnswer'] = null;
        $changed = true;
    }

    return $changed;
}

function findTopic(array $curriculum, string $topicId): ?array
{
    foreach ($curriculum['topics'] as $t) {
        if (($t['id'] ?? '') === $topicId) {
            return $t;
        }
    }
    return null;
}

function courseSlugToCategory(string $slug): string
{
    if ($slug === 'core-java') return 'Core Java';
    if ($slug === 'advanced-java') return 'Advanced Java';
    if ($slug === 'sql') return 'SQL & MySQL';
    return 'React JS';
}

function maskEmailForDemo(string $email): string
{
    $clean = strtolower(trim($email));
    if ($clean === '' || !str_contains($clean, '@')) {
        return '***';
    }
    if (str_ends_with($clean, '@javamastery.dev')) {
        return $clean;
    }
    [$local, $domain] = explode('@', $clean, 2);
    $first = substr($local, 0, 1) ?: '*';
    return $first . '***@' . $domain;
}

function isPasscodeConfigured(string $envName): bool
{
    $val = getenv($envName);
    return is_string($val) && trim($val) !== '';
}

function requireLiveMutation(array $actor, string $scope): void
{
    if (empty($actor['_isDemoPreview'])) {
        return;
    }
    if ($scope === 'admin' && isPasscodeConfigured('ADMIN_PASSCODE')) {
        respondJson(403, [
            'error' => 'Demo Preview Mode is read-only while ADMIN_PASSCODE is configured. Unlock with your server passcode to save live changes.',
        ]);
    }
    if ($scope === 'super-admin' && isPasscodeConfigured('SUPER_ADMIN_PASSCODE')) {
        respondJson(403, [
            'error' => 'Demo Preview Mode is read-only while SUPER_ADMIN_PASSCODE is configured. Unlock with your server passcode to modify live accounts.',
        ]);
    }
}

function requireAuthUser(array $state, string $secret): array
{
    $token = getBearerToken();
    if ($token === null) {
        respondJson(401, ['error' => 'Authentication required']);
    }
    $claims = verifyJwt($token, $secret);
    if (!$claims || !isset($claims['userId']) || !is_numeric($claims['userId'])) {
        respondJson(401, ['error' => 'Invalid or expired token']);
    }
    $uidKey = (string) ((int) $claims['userId']);
    if (!isset($state['users'][$uidKey])) {
        respondJson(401, ['error' => 'Account not found']);
    }
    $user = $state['users'][$uidKey];
    if (($user['status'] ?? 'ACTIVE') === 'SUSPENDED') {
        respondJson(403, ['error' => 'Your account is suspended. Contact a Super Admin.']);
    }
    $user['_isDemoPreview'] = !empty($claims['demoPreview']);
    return $user;
}

// --- Acquire Exclusive File Lock & Load State ---
$curriculum = loadCurriculum();
$lockFp = fopen(LOCK_FILE, 'c');
if ($lockFp === false) {
    respondJson(500, ['error' => 'Unable to open data lock file']);
}
flock($lockFp, LOCK_EX);

$state = null;
if (file_exists(STATE_FILE)) {
    $decoded = json_decode((string) file_get_contents(STATE_FILE), true);
    if (is_array($decoded) && isset($decoded['users'])) {
        $state = $decoded;
    }
}
if ($state === null) {
    $state = createInitialState($curriculum);
    file_put_contents(STATE_FILE, json_encode($state, JSON_UNESCAPED_SLASHES));
}

$jwtSecret = resolveJwtSecret($state);
$dirty = false;

$saveState = function () use (&$state, &$dirty): void {
    file_put_contents(STATE_FILE, json_encode($state, JSON_UNESCAPED_SLASHES));
    $dirty = false;
};

register_shutdown_function(function () use ($lockFp, &$dirty, &$state): void {
    if ($dirty && is_array($state)) {
        file_put_contents(STATE_FILE, json_encode($state, JSON_UNESCAPED_SLASHES));
    }
    flock($lockFp, LOCK_UN);
    fclose($lockFp);
});

// --- Parse Route & Body ---
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$rawUri = $_SERVER['REQUEST_URI'] ?? '/';
$path = parse_url($rawUri, PHP_URL_PATH) ?: '/';
if (preg_match('#(?:^|/)api(/.*)$#', $path, $m)) {
    $path = $m[1];
} elseif (preg_match('#(?:^|/)api$#', $path)) {
    $path = '/';
} elseif (!empty($_SERVER['PATH_INFO'])) {
    $path = (string) $_SERVER['PATH_INFO'];
}

$rawBody = file_get_contents('php://input');
$body = [];
if (is_string($rawBody) && trim($rawBody) !== '') {
    $parsedBody = json_decode($rawBody, true);
    if (!is_array($parsedBody) && json_last_error() !== JSON_ERROR_NONE) {
        respondJson(400, ['error' => 'Malformed JSON request body']);
    }
    $body = is_array($parsedBody) ? $parsedBody : [];
}

// --- Routes ---

if ($method === 'GET' && $path === '/health') {
    respondJson(200, ['ok' => true, 'status' => 'UP', 'runtime' => 'php']);
}

if ($method === 'GET' && $path === '/shared-app-status') {
    respondJson(200, ['isDevPreview' => false, 'sharedAppLive' => true, 'sharedOrigin' => null]);
}

// Auth Routes
if ($method === 'POST' && $path === '/auth/register') {
    $username = trim((string) ($body['username'] ?? ''));
    $email = strtolower(trim((string) ($body['email'] ?? '')));
    $password = (string) ($body['password'] ?? '');
    $fullName = trim((string) ($body['fullName'] ?? ''));

    if ($username === '' || $email === '' || $fullName === '' || strlen($password) < 6) {
        respondJson(400, ['error' => 'Username, email, full name, and 6+ char password are required']);
    }
    if (findUserByEmail($state, $email) !== null) {
        respondJson(409, ['error' => 'Email is already registered']);
    }
    if (findUserByUsername($state, $username) !== null) {
        respondJson(409, ['error' => 'Username is already taken']);
    }
    $user = createUser($state, $curriculum, $username, $email, $fullName, $password, 'ROLE_USER', 0, 1);
    $saveState();
    $token = signJwt(['userId' => $user['id'], 'role' => $user['role']], $jwtSecret);
    respondJson(201, ['token' => $token, 'user' => serializeUser($user, $state, $curriculum)]);
}

if ($method === 'POST' && $path === '/auth/login') {
    $email = strtolower(trim((string) ($body['email'] ?? '')));
    $password = (string) ($body['password'] ?? '');
    if ($email === '' || $password === '') {
        respondJson(400, ['error' => 'Email and password are required']);
    }
    $user = findUserByEmail($state, $email);
    if (!$user || !password_verify($password, (string) $user['passwordHash'])) {
        respondJson(401, ['error' => 'Invalid email or password']);
    }
    if (($user['status'] ?? 'ACTIVE') === 'SUSPENDED') {
        respondJson(403, ['error' => 'This account is suspended. Contact a Super Admin.']);
    }
    $token = signJwt(['userId' => $user['id'], 'role' => $user['role']], $jwtSecret);
    respondJson(200, ['token' => $token, 'user' => serializeUser($user, $state, $curriculum)]);
}

if ($method === 'POST' && $path === '/auth/demo-student') {
    $demo = findUserByEmail($state, 'aarav@javamastery.dev') ?? ($state['users']['1'] ?? null);
    if (!$demo) {
        respondJson(404, ['error' => 'Demo student not found']);
    }
    if (($demo['status'] ?? 'ACTIVE') === 'SUSPENDED') {
        respondJson(403, ['error' => 'Demo account is currently suspended.']);
    }
    $token = signJwt(['userId' => $demo['id'], 'role' => $demo['role']], $jwtSecret);
    respondJson(200, ['token' => $token, 'user' => serializeUser($demo, $state, $curriculum)]);
}

if ($method === 'POST' && $path === '/auth/demo-faculty') {
    $passcodeActive = isPasscodeConfigured('ADMIN_PASSCODE');
    $demoEmail = 'faculty.demo@javamastery.dev';
    $demo = findUserByEmail($state, $demoEmail);
    if (!$demo) {
        $demo = createUser($state, $curriculum, 'faculty_demo', $demoEmail, 'Prof. Kavita Rao (Demo)', bin2hex(random_bytes(16)), 'ROLE_ADMIN', 1200, 10, 'PRO');
        $saveState();
    }
    if (($demo['status'] ?? 'ACTIVE') === 'SUSPENDED') {
        respondJson(403, ['error' => 'Demo Faculty account is currently suspended.']);
    }
    $claims = ['userId' => $demo['id'], 'role' => $demo['role']];
    if ($passcodeActive) {
        $claims['demoPreview'] = true;
    }
    $token = signJwt($claims, $jwtSecret);
    $serialized = serializeUser($demo, $state, $curriculum);
    if ($passcodeActive) {
        $serialized['isDemoPreview'] = true;
    }
    respondJson(200, ['token' => $token, 'user' => $serialized]);
}

if ($method === 'POST' && $path === '/auth/demo-super-admin') {
    $passcodeActive = isPasscodeConfigured('SUPER_ADMIN_PASSCODE');
    $demoEmail = 'superadmin.demo@javamastery.dev';
    $demo = findUserByEmail($state, $demoEmail);
    if (!$demo) {
        $demo = createUser($state, $curriculum, 'superadmin_demo', $demoEmail, 'Platform Governance (Demo)', bin2hex(random_bytes(16)), 'ROLE_SUPER_ADMIN', 2500, 30, 'PRO');
        $saveState();
    }
    if (($demo['status'] ?? 'ACTIVE') === 'SUSPENDED') {
        respondJson(403, ['error' => 'Demo Super Admin account is currently suspended.']);
    }
    $claims = ['userId' => $demo['id'], 'role' => $demo['role']];
    if ($passcodeActive) {
        $claims['demoPreview'] = true;
    }
    $token = signJwt($claims, $jwtSecret);
    $serialized = serializeUser($demo, $state, $curriculum);
    if ($passcodeActive) {
        $serialized['isDemoPreview'] = true;
    }
    respondJson(200, ['token' => $token, 'user' => $serialized]);
}

if ($method === 'GET' && $path === '/auth/me') {
    $user = requireAuthUser($state, $jwtSecret);
    $serialized = serializeUser($user, $state, $curriculum);
    if (!empty($user['_isDemoPreview'])) {
        $serialized['isDemoPreview'] = true;
    }
    respondJson(200, ['user' => $serialized]);
}

// Admin & Super Admin Bootstrap
if ($method === 'GET' && $path === '/admin/bootstrap-status') {
    $envPass = getenv('ADMIN_PASSCODE');
    respondJson(200, [
        'envPasscodeConfigured' => is_string($envPass) && trim($envPass) !== '',
        'adminClaimed' => !empty($state['adminClaimedHash']),
        'superAdminClaimed' => !empty($state['superAdminClaimedHash']),
    ]);
}

if ($method === 'POST' && $path === '/admin/register') {
    $envPass = trim((string) (getenv('ADMIN_PASSCODE') ?: ''));
    $username = trim((string) ($body['username'] ?? ''));
    $email = strtolower(trim((string) ($body['email'] ?? '')));
    $fullName = trim((string) ($body['fullName'] ?? ''));
    $password = (string) ($body['password'] ?? '');
    $passcode = (string) ($body['passcode'] ?? '');

    if ($username === '' || $email === '' || $fullName === '' || strlen($password) < 8) {
        respondJson(400, ['error' => 'Full name, username, email, and 8+ char password are required']);
    }
    if (!str_contains($email, '@')) {
        respondJson(400, ['error' => 'A valid email address is required']);
    }
    if (findUserByEmail($state, $email) !== null) {
        respondJson(409, ['error' => 'Email is already registered']);
    }
    if (findUserByUsername($state, $username) !== null) {
        respondJson(409, ['error' => 'Username is already taken']);
    }

    if ($envPass !== '') {
        if ($passcode === '' || !hash_equals($envPass, $passcode)) {
            respondJson(401, ['error' => 'Invalid server ADMIN_PASSCODE']);
        }
    } elseif (!empty($state['adminClaimedHash']) || !empty($state['superAdminClaimedHash'])) {
        $valid = (!empty($state['adminClaimedHash']) && password_verify($passcode, (string) $state['adminClaimedHash']))
            || (!empty($state['superAdminClaimedHash']) && password_verify($passcode, (string) $state['superAdminClaimedHash']));
        if ($passcode === '' || !$valid) {
            respondJson(401, ['error' => 'Valid Admin or Super Admin authorization passcode is required']);
        }
    }

    $adminUser = createUser($state, $curriculum, $username, $email, $fullName, $password, 'ROLE_ADMIN', 1200, 1, 'PRO');
    $isInitialClaim = ($envPass === '' && empty($state['adminClaimedHash']));
    if ($isInitialClaim) {
        $state['adminClaimedHash'] = $adminUser['passwordHash'];
        $state['adminClaimEmail'] = $adminUser['email'];
    }
    appendAuditLog($state, [
        'actorUserId' => $adminUser['id'],
        'actorEmail' => $adminUser['email'],
        'actorRole' => $adminUser['role'],
        'action' => $isInitialClaim ? 'ADMIN_CLAIMED' : 'USER_CREATED',
        'targetUserId' => $adminUser['id'],
        'targetEmail' => $adminUser['email'],
        'detail' => $isInitialClaim ? 'Initial Admin account registered and claimed' : 'Registered Admin account (@' . $adminUser['username'] . ')',
    ]);
    $saveState();
    $token = signJwt(['userId' => $adminUser['id'], 'role' => $adminUser['role']], $jwtSecret);
    respondJson(201, ['token' => $token, 'user' => serializeUser($adminUser, $state, $curriculum)]);
}

if ($method === 'POST' && $path === '/admin/bootstrap-claim') {
    $envPass = trim((string) (getenv('ADMIN_PASSCODE') ?: ''));
    $email = strtolower(trim((string) ($body['email'] ?? 'admin@javamastery.dev')));
    $fullName = trim((string) ($body['fullName'] ?? 'Platform Administrator'));
    $password = (string) ($body['password'] ?? '');

    if (strlen($password) < 8) {
        respondJson(400, ['error' => 'Admin password must be at least 8 characters']);
    }

    if ($envPass !== '') {
        if (!hash_equals($envPass, $password)) {
            respondJson(401, ['error' => 'Invalid server ADMIN_PASSCODE']);
        }
        $adminUser = findUserByEmail($state, $email);
        if (!$adminUser) {
            $adminUser = createUser($state, $curriculum, 'jm_admin', $email, $fullName ?: 'Platform Admin', $password, 'ROLE_ADMIN', 1200, 10, 'PRO');
        } else {
            if (($adminUser['status'] ?? 'ACTIVE') === 'SUSPENDED') {
                respondJson(403, ['error' => 'This administrator account is suspended.']);
            }
            if (!isSuperAdminRole($adminUser['role'])) {
                $state['users'][(string) $adminUser['id']]['role'] = 'ROLE_ADMIN';
            }
            $state['users'][(string) $adminUser['id']]['planTier'] = 'PRO';
            $adminUser = $state['users'][(string) $adminUser['id']];
        }
        $saveState();
        $token = signJwt(['userId' => $adminUser['id'], 'role' => $adminUser['role']], $jwtSecret);
        respondJson(200, ['token' => $token, 'user' => serializeUser($adminUser, $state, $curriculum)]);
    }

    if (!empty($state['adminClaimedHash'])) {
        if (!password_verify($password, (string) $state['adminClaimedHash'])) {
            respondJson(401, ['error' => 'Invalid admin password']);
        }
        $targetEmail = $state['adminClaimEmail'] ?: $email;
        $existing = findUserByEmail($state, (string) $targetEmail);
        if (!$existing) {
            $existing = createUser($state, $curriculum, 'jm_admin', (string) $targetEmail, $fullName ?: 'Platform Administrator', $password, 'ROLE_ADMIN', 1200, 10, 'PRO');
            $state['users'][(string) $existing['id']]['passwordHash'] = $state['adminClaimedHash'];
            $state['adminClaimEmail'] = $existing['email'];
            $saveState();
        } elseif (($existing['status'] ?? 'ACTIVE') === 'SUSPENDED') {
            respondJson(403, ['error' => 'This administrator account is suspended.']);
        }
        $token = signJwt(['userId' => $existing['id'], 'role' => $existing['role']], $jwtSecret);
        respondJson(200, ['token' => $token, 'user' => serializeUser($existing, $state, $curriculum)]);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $state['adminClaimedHash'] = $hash;
    $state['adminClaimEmail'] = $email;
    $adminUser = findUserByEmail($state, $email);
    if (!$adminUser) {
        $adminUser = createUser($state, $curriculum, 'jm_admin', $email, $fullName ?: 'Platform Administrator', $password, 'ROLE_ADMIN', 1200, 10, 'PRO');
    }
    $uidKey = (string) $adminUser['id'];
    if (!isSuperAdminRole($state['users'][$uidKey]['role'])) {
        $state['users'][$uidKey]['role'] = 'ROLE_ADMIN';
    }
    $state['users'][$uidKey]['passwordHash'] = $hash;
    $state['users'][$uidKey]['planTier'] = 'PRO';
    $adminUser = $state['users'][$uidKey];

    appendAuditLog($state, [
        'actorUserId' => $adminUser['id'],
        'actorEmail' => $adminUser['email'],
        'actorRole' => $adminUser['role'],
        'action' => 'ADMIN_CLAIMED',
        'targetUserId' => $adminUser['id'],
        'targetEmail' => $adminUser['email'],
        'detail' => 'Initial Admin access claimed',
    ]);
    $saveState();
    $token = signJwt(['userId' => $adminUser['id'], 'role' => $adminUser['role']], $jwtSecret);
    respondJson(201, ['token' => $token, 'user' => serializeUser($adminUser, $state, $curriculum)]);
}

if ($method === 'GET' && $path === '/super-admin/bootstrap-status') {
    $envPass = getenv('SUPER_ADMIN_PASSCODE');
    respondJson(200, [
        'envPasscodeConfigured' => is_string($envPass) && trim($envPass) !== '',
        'superAdminClaimed' => !empty($state['superAdminClaimedHash']),
    ]);
}

if ($method === 'POST' && $path === '/super-admin/register') {
    $envPass = trim((string) (getenv('SUPER_ADMIN_PASSCODE') ?: ''));
    $username = trim((string) ($body['username'] ?? ''));
    $email = strtolower(trim((string) ($body['email'] ?? '')));
    $fullName = trim((string) ($body['fullName'] ?? ''));
    $password = (string) ($body['password'] ?? '');
    $passcode = (string) ($body['passcode'] ?? '');

    if ($username === '' || $email === '' || $fullName === '' || strlen($password) < 8) {
        respondJson(400, ['error' => 'Full name, username, email, and 8+ char password are required']);
    }
    if (!str_contains($email, '@')) {
        respondJson(400, ['error' => 'A valid email address is required']);
    }
    if (findUserByEmail($state, $email) !== null) {
        respondJson(409, ['error' => 'Email is already registered']);
    }
    if (findUserByUsername($state, $username) !== null) {
        respondJson(409, ['error' => 'Username is already taken']);
    }

    if ($envPass !== '') {
        if ($passcode === '' || !hash_equals($envPass, $passcode)) {
            respondJson(401, ['error' => 'Invalid server SUPER_ADMIN_PASSCODE']);
        }
    } elseif (!empty($state['superAdminClaimedHash'])) {
        if ($passcode === '' || !password_verify($passcode, (string) $state['superAdminClaimedHash'])) {
            respondJson(401, ['error' => 'Valid Super Admin authorization passcode is required']);
        }
    }

    $saUser = createUser($state, $curriculum, $username, $email, $fullName, $password, 'ROLE_SUPER_ADMIN', 2500, 1, 'PRO');
    $isInitialClaim = ($envPass === '' && empty($state['superAdminClaimedHash']));
    if ($isInitialClaim) {
        $state['superAdminClaimedHash'] = $saUser['passwordHash'];
        $state['superAdminClaimEmail'] = $saUser['email'];
    }
    appendAuditLog($state, [
        'actorUserId' => $saUser['id'],
        'actorEmail' => $saUser['email'],
        'actorRole' => $saUser['role'],
        'action' => $isInitialClaim ? 'SUPER_ADMIN_CLAIMED' : 'USER_CREATED',
        'targetUserId' => $saUser['id'],
        'targetEmail' => $saUser['email'],
        'detail' => $isInitialClaim ? 'Initial Super Admin account registered and claimed' : 'Registered Super Admin account (@' . $saUser['username'] . ')',
    ]);
    $saveState();
    $token = signJwt(['userId' => $saUser['id'], 'role' => $saUser['role']], $jwtSecret);
    respondJson(201, ['token' => $token, 'user' => serializeUser($saUser, $state, $curriculum)]);
}

if ($method === 'POST' && $path === '/super-admin/bootstrap-claim') {
    $envPass = trim((string) (getenv('SUPER_ADMIN_PASSCODE') ?: ''));
    $email = strtolower(trim((string) ($body['email'] ?? 'superadmin@javamastery.dev')));
    $fullName = trim((string) ($body['fullName'] ?? 'Super Administrator'));
    $password = (string) ($body['password'] ?? '');

    if (strlen($password) < 8) {
        respondJson(400, ['error' => 'Super Admin password must be at least 8 characters']);
    }

    if ($envPass !== '') {
        if (!hash_equals($envPass, $password)) {
            respondJson(401, ['error' => 'Invalid server SUPER_ADMIN_PASSCODE']);
        }
        $saUser = findUserByEmail($state, $email);
        if (!$saUser) {
            $saUser = createUser($state, $curriculum, 'jm_superadmin', $email, $fullName ?: 'Super Administrator', $password, 'ROLE_SUPER_ADMIN', 2500, 30, 'PRO');
        } else {
            if (($saUser['status'] ?? 'ACTIVE') === 'SUSPENDED') {
                respondJson(403, ['error' => 'This Super Admin account is suspended.']);
            }
            $state['users'][(string) $saUser['id']]['role'] = 'ROLE_SUPER_ADMIN';
            $state['users'][(string) $saUser['id']]['planTier'] = 'PRO';
            $saUser = $state['users'][(string) $saUser['id']];
        }
        $saveState();
        $token = signJwt(['userId' => $saUser['id'], 'role' => $saUser['role']], $jwtSecret);
        respondJson(200, ['token' => $token, 'user' => serializeUser($saUser, $state, $curriculum)]);
    }

    if (!empty($state['superAdminClaimedHash'])) {
        if (!password_verify($password, (string) $state['superAdminClaimedHash'])) {
            respondJson(401, ['error' => 'Invalid Super Admin password']);
        }
        $targetEmail = $state['superAdminClaimEmail'] ?: $email;
        $existing = findUserByEmail($state, (string) $targetEmail);
        if (!$existing) {
            $existing = createUser($state, $curriculum, 'jm_superadmin', (string) $targetEmail, $fullName ?: 'Super Administrator', $password, 'ROLE_SUPER_ADMIN', 2500, 30, 'PRO');
            $state['users'][(string) $existing['id']]['passwordHash'] = $state['superAdminClaimedHash'];
            $state['superAdminClaimEmail'] = $existing['email'];
            $saveState();
        } elseif (($existing['status'] ?? 'ACTIVE') === 'SUSPENDED') {
            respondJson(403, ['error' => 'This Super Admin account is suspended.']);
        }
        $token = signJwt(['userId' => $existing['id'], 'role' => $existing['role']], $jwtSecret);
        respondJson(200, ['token' => $token, 'user' => serializeUser($existing, $state, $curriculum)]);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $state['superAdminClaimedHash'] = $hash;
    $state['superAdminClaimEmail'] = $email;
    $saUser = findUserByEmail($state, $email);
    if (!$saUser) {
        $saUser = createUser($state, $curriculum, 'jm_superadmin', $email, $fullName ?: 'Super Administrator', $password, 'ROLE_SUPER_ADMIN', 2500, 30, 'PRO');
    }
    $uidKey = (string) $saUser['id'];
    $state['users'][$uidKey]['role'] = 'ROLE_SUPER_ADMIN';
    $state['users'][$uidKey]['passwordHash'] = $hash;
    $state['users'][$uidKey]['planTier'] = 'PRO';
    $saUser = $state['users'][$uidKey];

    appendAuditLog($state, [
        'actorUserId' => $saUser['id'],
        'actorEmail' => $saUser['email'],
        'actorRole' => $saUser['role'],
        'action' => 'SUPER_ADMIN_CLAIMED',
        'targetUserId' => $saUser['id'],
        'targetEmail' => $saUser['email'],
        'detail' => 'Initial Super Admin access claimed',
    ]);
    $saveState();
    $token = signJwt(['userId' => $saUser['id'], 'role' => $saUser['role']], $jwtSecret);
    respondJson(201, ['token' => $token, 'user' => serializeUser($saUser, $state, $curriculum)]);
}

// Super Admin Governance Routes
if ($method === 'GET' && $path === '/super-admin/overview') {
    $actor = requireAuthUser($state, $jwtSecret);
    if (!isSuperAdminRole($actor['role'])) {
        respondJson(403, ['error' => 'Super Admin privileges required']);
    }
    $maskDemo = !empty($actor['_isDemoPreview']) && isPasscodeConfigured('SUPER_ADMIN_PASSCODE');
    $allUsers = array_map(function ($u) use ($state, $curriculum, $maskDemo) {
        $s = serializeUser($u, $state, $curriculum);
        if ($maskDemo) {
            $s['email'] = maskEmailForDemo($s['email']);
        }
        return $s;
    }, array_values($state['users']));
    $safeLogs = array_map(function ($entry) use ($maskDemo) {
        if (!$maskDemo) {
            return $entry;
        }
        $entry['actorEmail'] = maskEmailForDemo((string) ($entry['actorEmail'] ?? ''));
        if (!empty($entry['targetEmail'])) {
            $entry['targetEmail'] = maskEmailForDemo((string) $entry['targetEmail']);
        }
        return $entry;
    }, array_slice($state['auditLogs'], 0, 50));
    respondJson(200, [
        'stats' => [
            'totalAccounts' => count($allUsers),
            'superAdmins' => count(array_filter($allUsers, fn ($u) => $u['role'] === 'ROLE_SUPER_ADMIN')),
            'admins' => count(array_filter($allUsers, fn ($u) => $u['role'] === 'ROLE_ADMIN')),
            'users' => count(array_filter($allUsers, fn ($u) => $u['role'] === 'ROLE_USER')),
            'proAccounts' => count(array_filter($allUsers, fn ($u) => $u['planTier'] === 'PRO')),
            'suspendedAccounts' => count(array_filter($allUsers, fn ($u) => $u['status'] === 'SUSPENDED')),
            'totalCompetitions' => count($state['competitions']),
            'totalQuizAttempts' => count($state['quizAttempts']),
        ],
        'users' => $allUsers,
        'auditLogs' => $safeLogs,
    ]);
}

if ($method === 'POST' && $path === '/super-admin/users') {
    $actor = requireAuthUser($state, $jwtSecret);
    if (!isSuperAdminRole($actor['role'])) {
        respondJson(403, ['error' => 'Super Admin privileges required']);
    }
    requireLiveMutation($actor, 'super-admin');
    $fullName = trim((string) ($body['fullName'] ?? ''));
    $username = trim((string) ($body['username'] ?? ''));
    $email = strtolower(trim((string) ($body['email'] ?? '')));
    $password = (string) ($body['password'] ?? '');
    $role = (string) ($body['role'] ?? '');
    $planTier = (string) ($body['planTier'] ?? '');

    if ($fullName === '' || $username === '' || $email === '' || $password === '') {
        respondJson(400, ['error' => 'Full name, username, email, and password are required']);
    }
    if (!in_array($role, ['ROLE_USER', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN'], true)) {
        respondJson(400, ['error' => 'Role must be ROLE_USER, ROLE_ADMIN, or ROLE_SUPER_ADMIN']);
    }
    $minLen = $role === 'ROLE_USER' ? 6 : 8;
    if (strlen($password) < $minLen) {
        respondJson(400, ['error' => "Password must be at least {$minLen} characters for {$role}"]);
    }
    if (!str_contains($email, '@')) {
        respondJson(400, ['error' => 'A valid email address is required']);
    }
    if (findUserByEmail($state, $email) !== null) {
        respondJson(409, ['error' => 'Email is already registered']);
    }
    if (findUserByUsername($state, $username) !== null) {
        respondJson(409, ['error' => 'Username is already taken']);
    }
    $safePlan = ($planTier === 'PRO' || $role !== 'ROLE_USER') ? 'PRO' : 'FREE';
    $created = createUser($state, $curriculum, $username, $email, $fullName, $password, $role, 0, 1, $safePlan);
    appendAuditLog($state, [
        'actorUserId' => $actor['id'],
        'actorEmail' => $actor['email'],
        'actorRole' => $actor['role'],
        'action' => 'USER_CREATED',
        'targetUserId' => $created['id'],
        'targetEmail' => $created['email'],
        'detail' => "Created {$created['role']} account (@{$created['username']}) with {$safePlan} plan",
    ]);
    $saveState();
    respondJson(201, ['user' => serializeUser($created, $state, $curriculum)]);
}

if ($method === 'PATCH' && preg_match('#^/super-admin/users/(\d+)/role$#', $path, $m)) {
    $actor = requireAuthUser($state, $jwtSecret);
    if (!isSuperAdminRole($actor['role'])) {
        respondJson(403, ['error' => 'Super Admin privileges required']);
    }
    requireLiveMutation($actor, 'super-admin');
    $uidKey = $m[1];
    if (!isset($state['users'][$uidKey])) {
        respondJson(404, ['error' => 'User not found']);
    }
    $target = &$state['users'][$uidKey];
    $nextRole = (string) ($body['role'] ?? '');
    if (!in_array($nextRole, ['ROLE_USER', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN'], true)) {
        respondJson(400, ['error' => 'Role must be ROLE_USER, ROLE_ADMIN, or ROLE_SUPER_ADMIN']);
    }
    if ((int) $target['id'] === (int) $actor['id'] && $nextRole !== 'ROLE_SUPER_ADMIN') {
        respondJson(400, ['error' => 'You cannot demote your own Super Admin account']);
    }
    if (isSuperAdminRole($target['role']) && $nextRole !== 'ROLE_SUPER_ADMIN' && countActiveSuperAdmins($state) <= 1) {
        respondJson(409, ['error' => 'At least one active Super Admin must remain on the platform']);
    }
    $prevRole = $target['role'];
    $target['role'] = $nextRole;
    if (isAdminRole($nextRole)) {
        $target['planTier'] = 'PRO';
    }
    appendAuditLog($state, [
        'actorUserId' => $actor['id'],
        'actorEmail' => $actor['email'],
        'actorRole' => $actor['role'],
        'action' => 'ROLE_UPDATED',
        'targetUserId' => $target['id'],
        'targetEmail' => $target['email'],
        'detail' => "Changed role from {$prevRole} to {$nextRole} for @{$target['username']}",
    ]);
    $saveState();
    respondJson(200, ['user' => serializeUser($target, $state, $curriculum)]);
}

if ($method === 'PATCH' && preg_match('#^/super-admin/users/(\d+)/plan$#', $path, $m)) {
    $actor = requireAuthUser($state, $jwtSecret);
    if (!isSuperAdminRole($actor['role'])) {
        respondJson(403, ['error' => 'Super Admin privileges required']);
    }
    requireLiveMutation($actor, 'super-admin');
    $uidKey = $m[1];
    if (!isset($state['users'][$uidKey])) {
        respondJson(404, ['error' => 'User not found']);
    }
    $target = &$state['users'][$uidKey];
    $nextPlan = (string) ($body['planTier'] ?? '');
    if ($nextPlan !== 'FREE' && $nextPlan !== 'PRO') {
        respondJson(400, ['error' => 'planTier must be FREE or PRO']);
    }
    $target['planTier'] = $nextPlan;
    appendAuditLog($state, [
        'actorUserId' => $actor['id'],
        'actorEmail' => $actor['email'],
        'actorRole' => $actor['role'],
        'action' => 'PLAN_UPDATED',
        'targetUserId' => $target['id'],
        'targetEmail' => $target['email'],
        'detail' => "Updated plan tier to {$nextPlan} for @{$target['username']}",
    ]);
    $saveState();
    respondJson(200, ['user' => serializeUser($target, $state, $curriculum)]);
}

if ($method === 'PATCH' && preg_match('#^/super-admin/users/(\d+)/status$#', $path, $m)) {
    $actor = requireAuthUser($state, $jwtSecret);
    if (!isSuperAdminRole($actor['role'])) {
        respondJson(403, ['error' => 'Super Admin privileges required']);
    }
    requireLiveMutation($actor, 'super-admin');
    $uidKey = $m[1];
    if (!isset($state['users'][$uidKey])) {
        respondJson(404, ['error' => 'User not found']);
    }
    $target = &$state['users'][$uidKey];
    $nextStatus = (string) ($body['status'] ?? '');
    if ($nextStatus !== 'ACTIVE' && $nextStatus !== 'SUSPENDED') {
        respondJson(400, ['error' => 'status must be ACTIVE or SUSPENDED']);
    }
    if ((int) $target['id'] === (int) $actor['id'] && $nextStatus === 'SUSPENDED') {
        respondJson(400, ['error' => 'You cannot suspend your own active session']);
    }
    if (isSuperAdminRole($target['role']) && $nextStatus === 'SUSPENDED' && countActiveSuperAdmins($state) <= 1) {
        respondJson(409, ['error' => 'Cannot suspend the last active Super Admin']);
    }
    $target['status'] = $nextStatus;
    appendAuditLog($state, [
        'actorUserId' => $actor['id'],
        'actorEmail' => $actor['email'],
        'actorRole' => $actor['role'],
        'action' => 'STATUS_UPDATED',
        'targetUserId' => $target['id'],
        'targetEmail' => $target['email'],
        'detail' => ($nextStatus === 'SUSPENDED' ? 'Suspended' : 'Reactivated') . " account @{$target['username']}",
    ]);
    $saveState();
    respondJson(200, ['user' => serializeUser($target, $state, $curriculum)]);
}

if ($method === 'DELETE' && preg_match('#^/super-admin/users/(\d+)$#', $path, $m)) {
    $actor = requireAuthUser($state, $jwtSecret);
    if (!isSuperAdminRole($actor['role'])) {
        respondJson(403, ['error' => 'Super Admin privileges required']);
    }
    requireLiveMutation($actor, 'super-admin');
    $uidKey = $m[1];
    if (!isset($state['users'][$uidKey])) {
        respondJson(404, ['error' => 'User not found']);
    }
    $target = $state['users'][$uidKey];
    if ((int) $target['id'] === (int) $actor['id']) {
        respondJson(400, ['error' => 'You cannot delete your own account']);
    }
    if (isSuperAdminRole($target['role']) && countActiveSuperAdmins($state) <= 1) {
        respondJson(409, ['error' => 'Cannot delete the last active Super Admin']);
    }
    unset($state['users'][$uidKey]);
    appendAuditLog($state, [
        'actorUserId' => $actor['id'],
        'actorEmail' => $actor['email'],
        'actorRole' => $actor['role'],
        'action' => 'USER_DELETED',
        'targetUserId' => $target['id'],
        'targetEmail' => $target['email'],
        'detail' => "Deleted {$target['role']} account @{$target['username']}",
    ]);
    $saveState();
    respondJson(200, ['deleted' => true, 'userId' => (int) $target['id']]);
}

// Topics & Student Progress
if ($method === 'GET' && $path === '/topics') {
    $merged = array_map(function ($t) use ($state) {
        $over = $state['customTopicOverrides'][$t['id']] ?? null;
        return is_array($over) ? array_merge($t, $over) : $t;
    }, $curriculum['topics']);
    respondJson(200, $merged);
}

if ($method === 'POST' && preg_match('#^/student/topics/([^/]+)/complete$#', $path, $m)) {
    $auth = requireAuthUser($state, $jwtSecret);
    $uidKey = (string) $auth['id'];
    $topicId = rawurldecode($m[1]);
    $topic = findTopic($curriculum, $topicId);
    if (!$topic) {
        respondJson(404, ['error' => 'Topic not found']);
    }
    $user = &$state['users'][$uidKey];
    if (!in_array($topic['id'], $user['completedTopicIds'], true)) {
        $user['completedTopicIds'][] = $topic['id'];
    }
    $xpAwarded = awardXpIdempotent($user, $curriculum, 'TOPIC_COMPLETE', $topic['id'], (int) ($topic['xpReward'] ?? 50));
    if (count($user['completedTopicIds']) >= 1 && !in_array('FIRST_CODE', $user['unlockedAchievementCodes'], true)) {
        $user['unlockedAchievementCodes'][] = 'FIRST_CODE';
    }
    $coreCount = count(array_filter($user['completedTopicIds'], fn ($id) => str_starts_with((string) $id, 'core-java-')));
    if ($coreCount >= 5 && !in_array('JAVA_ROOKIE', $user['unlockedAchievementCodes'], true)) {
        $user['unlockedAchievementCodes'][] = 'JAVA_ROOKIE';
    }
    $saveState();
    respondJson(200, ['xpAwarded' => $xpAwarded, 'user' => serializeUser($user, $state, $curriculum)]);
}

if ($method === 'POST' && preg_match('#^/student/projects/([^/]+)/steps/([^/]+)/complete$#', $path, $m)) {
    $auth = requireAuthUser($state, $jwtSecret);
    $uidKey = (string) $auth['id'];
    $projectId = rawurldecode($m[1]);
    $stepNum = rawurldecode($m[2]);
    $user = &$state['users'][$uidKey];
    $key = $projectId . ':' . $stepNum;
    if (!in_array($key, $user['completedProjectSteps'], true)) {
        $user['completedProjectSteps'][] = $key;
    }
    $xpAwarded = awardXpIdempotent($user, $curriculum, 'PROJECT_STEP', $key, 25);
    if (!in_array('FULL_STACK_HERO', $user['unlockedAchievementCodes'], true)) {
        $user['unlockedAchievementCodes'][] = 'FULL_STACK_HERO';
    }
    $saveState();
    respondJson(200, ['xpAwarded' => $xpAwarded, 'user' => serializeUser($user, $state, $curriculum)]);
}

if ($method === 'POST' && $path === '/student/upgrade-plan') {
    $auth = requireAuthUser($state, $jwtSecret);
    $uidKey = (string) $auth['id'];
    $billingCycle = ($body['billingCycle'] ?? '') === 'lifetime' ? 'lifetime' : 'monthly';
    $state['users'][$uidKey]['planTier'] = 'PRO';
    $saveState();
    respondJson(200, [
        'upgraded' => true,
        'billingCycle' => $billingCycle,
        'planTier' => 'PRO',
        'user' => serializeUser($state['users'][$uidKey], $state, $curriculum),
    ]);
}

// Quizzes
if ($method === 'GET' && preg_match('#^/quizzes/([^/]+)$#', $path, $m)) {
    $topicId = rawurldecode($m[1]);
    $topic = findTopic($curriculum, $topicId);
    if (!$topic) {
        respondJson(404, ['error' => 'Topic quiz not found']);
    }
    $bank = array_merge(
        $curriculum['quizzesByTopic'][$topic['id']] ?? [],
        $state['customQuestionsByTopic'][$topic['id']] ?? []
    );
    $safeQuestions = array_map(fn ($q) => [
        'id' => $q['id'],
        'prompt' => $q['prompt'],
        'codeSnippet' => $q['codeSnippet'] ?? null,
        'difficulty' => $q['difficulty'] ?? 'MEDIUM',
        'options' => $q['options'],
    ], $bank);
    respondJson(200, [
        'topicId' => $topic['id'],
        'title' => ($topic['title'] ?? 'Topic') . ' Assessment',
        'timeLimitSeconds' => count($safeQuestions) * 45,
        'passingPercentage' => 60,
        'xpReward' => 75,
        'questions' => $safeQuestions,
    ]);
}

if ($method === 'POST' && preg_match('#^/quizzes/([^/]+)/submit$#', $path, $m)) {
    $auth = requireAuthUser($state, $jwtSecret);
    $uidKey = (string) $auth['id'];
    $topicId = rawurldecode($m[1]);
    $topic = findTopic($curriculum, $topicId);
    if (!$topic) {
        respondJson(404, ['error' => 'Topic quiz not found']);
    }
    $answers = $body['answers'] ?? null;
    if (!is_array($answers)) {
        respondJson(400, ['error' => 'Answers map is required']);
    }
    $fullBank = array_merge(
        $curriculum['quizzesByTopic'][$topic['id']] ?? [],
        $state['customQuestionsByTopic'][$topic['id']] ?? []
    );
    $qIds = is_array($body['questionIds'] ?? null) && count($body['questionIds']) > 0
        ? array_map('strval', $body['questionIds'])
        : null;
    $bank = $fullBank;
    if ($qIds !== null) {
        $filtered = array_values(array_filter($fullBank, fn ($q) => in_array((string) $q['id'], $qIds, true)));
        if (count($filtered) > 0) {
            $bank = $filtered;
        }
    }

    $correctCount = 0;
    $breakdown = [];
    foreach ($bank as $q) {
        $qid = (string) $q['id'];
        $selected = (string) ($answers[$qid] ?? '');
        $isCorrect = $selected !== '' && $selected === (string) $q['correctOptionId'];
        if ($isCorrect) {
            $correctCount++;
        }
        $breakdown[] = [
            'questionId' => $qid,
            'selectedOptionId' => $selected !== '' ? $selected : null,
            'correctOptionId' => $q['correctOptionId'],
            'isCorrect' => $isCorrect,
            'explanation' => $q['explanation'] ?? '',
        ];
    }

    $totalQ = max(1, count($bank));
    $percentage = round(($correctCount * 100) / $totalQ, 2);
    $passed = $percentage >= 60;
    $score = $correctCount * 100;
    $user = &$state['users'][$uidKey];
    $xpAwarded = $passed ? awardXpIdempotent($user, $curriculum, 'QUIZ_PASS', $topic['id'], 75) : 0;

    if ($percentage == 100.0 && !in_array('BUG_HUNTER', $user['unlockedAchievementCodes'], true)) {
        $user['unlockedAchievementCodes'][] = 'BUG_HUNTER';
    }
    $priorPassed = count(array_filter($state['quizAttempts'], fn ($a) => (int) $a['userId'] === (int) $user['id'] && !empty($a['passed'])));
    if (($priorPassed + ($passed ? 1 : 0)) >= 5 && !in_array('QUIZ_MASTER', $user['unlockedAchievementCodes'], true)) {
        $user['unlockedAchievementCodes'][] = 'QUIZ_MASTER';
    }

    $attempt = [
        'id' => (int) $state['nextAttemptId']++,
        'userId' => (int) $user['id'],
        'topicId' => $topic['id'],
        'topicTitle' => $topic['title'],
        'score' => $score,
        'totalQuestions' => count($bank),
        'correctCount' => $correctCount,
        'percentage' => $percentage,
        'passed' => $passed,
        'xpAwarded' => $xpAwarded,
        'durationSeconds' => max(1, (int) ($body['durationSeconds'] ?? 30)),
        'submittedAt' => gmdate('c'),
    ];
    array_unshift($state['quizAttempts'], $attempt);
    $saveState();

    respondJson(200, [
        'attemptId' => $attempt['id'],
        'score' => $score,
        'totalQuestions' => count($bank),
        'correctCount' => $correctCount,
        'percentage' => $percentage,
        'passed' => $passed,
        'xpAwarded' => $xpAwarded,
        'breakdown' => $breakdown,
        'user' => serializeUser($user, $state, $curriculum),
    ]);
}

if ($method === 'GET' && $path === '/quiz-attempts/history') {
    $user = requireAuthUser($state, $jwtSecret);
    $mine = array_values(array_filter($state['quizAttempts'], fn ($a) => (int) $a['userId'] === (int) $user['id']));
    respondJson(200, $mine);
}

if ($method === 'GET' && $path === '/student/dashboard') {
    $user = requireAuthUser($state, $jwtSecret);
    $attempts = array_values(array_filter($state['quizAttempts'], fn ($a) => (int) $a['userId'] === (int) $user['id']));
    $serialized = serializeUser($user, $state, $curriculum);
    $today = gmdate('Y-m-d');
    $completedToday = in_array($today, $user['activeDates'] ?? [], true) ? count($user['completedTopicIds'] ?? []) : 0;
    $passedCount = count(array_filter($attempts, fn ($a) => !empty($a['passed'])));

    $missions = [
        [
            'id' => 'm1',
            'title' => 'Complete one Java or SQL topic',
            'target' => 1,
            'progress' => min(1, count($user['completedTopicIds'] ?? [])),
            'xpReward' => 50,
            'completed' => count($user['completedTopicIds'] ?? []) >= 1,
        ],
        [
            'id' => 'm2',
            'title' => 'Pass a topic-wise assessment',
            'target' => 1,
            'progress' => min(1, $passedCount),
            'xpReward' => 75,
            'completed' => $passedCount >= 1,
        ],
        [
            'id' => 'm3',
            'title' => 'Complete 2 DevSpace project steps',
            'target' => 2,
            'progress' => min(2, count($user['completedProjectSteps'] ?? [])),
            'xpReward' => 100,
            'completed' => count($user['completedProjectSteps'] ?? []) >= 2,
        ],
        [
            'id' => 'm4',
            'title' => 'Join a live BattleZone arena',
            'target' => 1,
            'progress' => min(1, $serialized['competitionsPlayed']),
            'xpReward' => 80,
            'completed' => $serialized['competitionsPlayed'] >= 1,
        ],
    ];
    $dates = array_values($user['activeDates'] ?? []);
    sort($dates);

    respondJson(200, [
        'user' => $serialized,
        'attempts' => $attempts,
        'missions' => $missions,
        'streakCalendar' => $dates,
        'completedToday' => $completedToday,
        'achievements' => $curriculum['achievements'],
    ]);
}

if ($method === 'GET' && $path === '/leaderboard') {
    $usersList = array_values($state['users']);
    usort($usersList, fn ($a, $b) => (int) $b['xpPoints'] <=> (int) $a['xpPoints']);
    $global = [];
    foreach ($usersList as $idx => $u) {
        $global[] = array_merge(['rank' => $idx + 1], serializeUser($u, $state, $curriculum));
    }
    $hall = [];
    foreach ($state['competitions'] as $c) {
        if (($c['status'] ?? '') === 'ENDED' && !empty($c['results'])) {
            $hall[] = [
                'competitionId' => (int) $c['id'],
                'title' => $c['title'],
                'topicCategory' => $c['topicCategory'],
                'champion' => $c['results'][0],
                'podium' => array_slice($c['results'], 0, 3),
            ];
        }
    }
    respondJson(200, ['global' => $global, 'hallOfFame' => $hall]);
}

// BattleZone Competitions
if ($method === 'GET' && $path === '/competitions') {
    $changed = false;
    foreach ($state['competitions'] as &$c) {
        if (syncCompetitionTimers($state, $curriculum, $c)) {
            $changed = true;
        }
    }
    unset($c);
    if ($changed) {
        $saveState();
    }
    $list = array_values($state['competitions']);
    usort($list, fn ($a, $b) => (int) $b['id'] <=> (int) $a['id']);
    $out = array_map(fn ($c) => [
        'id' => (int) $c['id'],
        'roomCode' => $c['roomCode'],
        'title' => $c['title'],
        'topicId' => $c['topicId'],
        'topicCategory' => $c['topicCategory'],
        'difficulty' => $c['difficulty'],
        'status' => $c['status'],
        'questionTimerSeconds' => (int) $c['questionTimerSeconds'],
        'maxParticipants' => (int) $c['maxParticipants'],
        'participantCount' => count($c['participants'] ?? []),
        'totalQuestions' => count($c['questions'] ?? []),
        'scheduledStart' => $c['scheduledStart'],
        'hostUserId' => $c['hostUserId'] ?? null,
    ], $list);
    respondJson(200, $out);
}

if ($method === 'GET' && preg_match('#^/competitions/by-code/([^/]+)$#', $path, $m)) {
    $code = strtoupper(trim(rawurldecode($m[1])));
    $compIdKey = null;
    foreach ($state['competitions'] as $k => $c) {
        if (strtoupper((string) $c['roomCode']) === $code) {
            $compIdKey = (string) $k;
            break;
        }
    }

    $suppliedKey = trim((string) ($_GET['k'] ?? ''));
    $suppliedKeyHash = $suppliedKey !== '' ? substr(hash('sha256', $suppliedKey), 0, 16) : '';
    $hostParam = (string) ($_GET['host'] ?? '');
    $specParam = trim((string) ($_GET['s'] ?? ''));

    if ($compIdKey === null && $hostParam === '1' && $suppliedKeyHash !== '' && $specParam !== '') {
        $parsed = json_decode(base64UrlDecode($specParam), true);
        if (is_array($parsed) && ($parsed['h'] ?? '') === $suppliedKeyHash) {
            $topic = findTopic($curriculum, (string) ($parsed['top'] ?? '')) ?? ($curriculum['topics'][0] ?? ['id' => 'core-java-1', 'courseSlug' => 'core-java']);
            $cleanTitle = trim(str_replace(['<', '>'], '', (string) ($parsed['t'] ?? 'JavaMastery Live Quiz')));
            $cleanTitle = mb_substr($cleanTitle ?: 'JavaMastery Live Quiz', 0, 80);
            $qCount = min(10, max(3, (int) ($parsed['qc'] ?? 5)));
            $timerSec = min(45, max(10, (int) ($parsed['tm'] ?? 18)));
            $diff = in_array($parsed['d'] ?? '', ['EASY', 'HARD'], true) ? $parsed['d'] : 'MEDIUM';

            $newId = (int) $state['nextCompId']++;
            $compIdKey = (string) $newId;
            $state['competitions'][$compIdKey] = [
                'id' => $newId,
                'roomCode' => $code,
                'title' => $cleanTitle,
                'topicCategory' => courseSlugToCategory((string) ($topic['courseSlug'] ?? 'core-java')),
                'topicId' => $topic['id'],
                'difficulty' => $diff,
                'status' => 'UPCOMING',
                'questionTimerSeconds' => $timerSec,
                'maxParticipants' => 100,
                'hostUserId' => 0,
                'hostTransferHash' => $parsed['h'],
                'scheduledStart' => gmdate('c'),
                'questions' => pickQuestionsForTopic($curriculum, $state, $topic['id'], $qCount),
                'participants' => [],
                'submissions' => [],
                'activeQuestionIndex' => -1,
                'roundStartedAtMs' => 0,
                'activeQuestionStartedAtMs' => 0,
                'activeQuestionClosesAtMs' => 0,
                'lastRevealedAnswer' => null,
                'endedAt' => null,
                'results' => [],
            ];
            $dirty = true;
        }
    }

    if ($compIdKey === null) {
        respondJson(410, [
            'closed' => true,
            'error' => 'This quiz link has ended or is no longer active. Please ask your teacher for a new quiz link.',
        ]);
    }

    $comp = &$state['competitions'][$compIdKey];
    if (syncCompetitionTimers($state, $curriculum, $comp)) {
        $dirty = true;
    }

    $issuedHostToken = null;
    $hostUserObj = null;
    $validKeyMatch = !empty($comp['hostTransferHash']) && $suppliedKeyHash !== '' && $suppliedKeyHash === $comp['hostTransferHash'];

    if ($hostParam === '1' && (empty($comp['hostUserId']) || (int) $comp['hostUserId'] === 0 || $validKeyMatch)) {
        $hostUser = !empty($comp['hostUserId']) ? ($state['users'][(string) $comp['hostUserId']] ?? null) : null;
        $bearer = getBearerToken();
        if (!$hostUser && $bearer !== null) {
            $claims = verifyJwt($bearer, $jwtSecret);
            if ($claims && isset($claims['userId'])) {
                $hostUser = $state['users'][(string) ((int) $claims['userId'])] ?? null;
            }
        }
        if (!$hostUser) {
            $suffix = bin2hex(random_bytes(3));
            $hostUser = createUser($state, $curriculum, "host_{$suffix}", "host_{$suffix}@party.javamastery.local", 'Teacher Host', bin2hex(random_bytes(12)), 'ROLE_USER', 0, 1);
        }
        $comp['hostUserId'] = $hostUser['id'];
        if (empty($comp['hostTransferHash']) && $suppliedKeyHash !== '') {
            $comp['hostTransferHash'] = $suppliedKeyHash;
        }
        $issuedHostToken = signJwt(['userId' => $hostUser['id'], 'username' => $hostUser['username'], 'role' => $hostUser['role']], $jwtSecret);
        $hostUserObj = serializeUser($hostUser, $state, $curriculum);
        $dirty = true;
    }

    if ($dirty) {
        $saveState();
    }

    $resp = [
        'id' => (int) $comp['id'],
        'roomCode' => $comp['roomCode'],
        'title' => $comp['title'],
        'status' => $comp['status'],
        'hostUserId' => $comp['hostUserId'],
    ];
    if ($issuedHostToken !== null) {
        $resp['token'] = $issuedHostToken;
        $resp['user'] = $hostUserObj;
    }
    respondJson(200, $resp);
}

if ($method === 'POST' && $path === '/competitions/party') {
    $cleanTitle = mb_substr(trim((string) ($body['title'] ?? '')), 0, 80);
    if (mb_strlen($cleanTitle) < 3) {
        respondJson(400, ['error' => 'Quiz party title must be at least 3 characters']);
    }
    $topic = findTopic($curriculum, (string) ($body['topicId'] ?? '')) ?? ($curriculum['topics'][0] ?? ['id' => 'core-java-1', 'courseSlug' => 'core-java']);
    $cleanNick = mb_substr(trim(str_replace(['<', '>'], '', (string) ($body['hostNickname'] ?? ''))), 0, 28) ?: 'QuizMaster';
    $cleanChar = sanitizeCharacterId($body['hostCharacterId'] ?? null, $ALLOWED_CHARACTERS);

    $hostUser = null;
    $issuedToken = null;
    $bearer = getBearerToken();
    if ($bearer !== null) {
        $claims = verifyJwt($bearer, $jwtSecret);
        if ($claims && isset($claims['userId'])) {
            $hostUser = $state['users'][(string) ((int) $claims['userId'])] ?? null;
        }
    }
    if (!$hostUser) {
        $suffix = bin2hex(random_bytes(3));
        $hostUser = createUser($state, $curriculum, "party_{$suffix}", "party_{$suffix}@party.javamastery.local", $cleanNick, bin2hex(random_bytes(12)), 'ROLE_USER', 0, 1);
        $issuedToken = signJwt(['userId' => $hostUser['id'], 'username' => $hostUser['username'], 'role' => $hostUser['role']], $jwtSecret);
    }

    $qCount = min(10, max(3, (int) ($body['questionCount'] ?? 5)));
    $roomCode = 'JM-' . strtoupper(bin2hex(random_bytes(3)));
    $participants = [];
    if (($body['hostPlays'] ?? true) !== false) {
        $participants[(string) $hostUser['id']] = [
            'userId' => (int) $hostUser['id'],
            'username' => $hostUser['username'],
            'fullName' => $hostUser['fullName'],
            'nickname' => $cleanNick,
            'characterId' => $cleanChar,
            'joinedAtMs' => nowMs(),
            'currentScore' => 0,
            'correctCount' => 0,
            'totalResponseMs' => 0,
        ];
    }

    $compId = (int) $state['nextCompId']++;
    $questions = pickQuestionsForTopic($curriculum, $state, $topic['id'], $qCount);
    $comp = [
        'id' => $compId,
        'roomCode' => $roomCode,
        'title' => $cleanTitle,
        'topicCategory' => courseSlugToCategory((string) ($topic['courseSlug'] ?? 'core-java')),
        'topicId' => $topic['id'],
        'difficulty' => in_array($body['difficulty'] ?? '', ['EASY', 'HARD'], true) ? $body['difficulty'] : 'MEDIUM',
        'status' => 'UPCOMING',
        'questionTimerSeconds' => min(45, max(10, (int) ($body['questionTimerSeconds'] ?? 18))),
        'maxParticipants' => 100,
        'hostUserId' => (int) $hostUser['id'],
        'scheduledStart' => gmdate('c'),
        'questions' => $questions,
        'participants' => $participants,
        'submissions' => [],
        'activeQuestionIndex' => -1,
        'roundStartedAtMs' => 0,
        'activeQuestionStartedAtMs' => 0,
        'activeQuestionClosesAtMs' => 0,
        'lastRevealedAnswer' => null,
        'hostTransferHash' => null,
        'endedAt' => null,
        'results' => [],
    ];
    $state['competitions'][(string) $compId] = $comp;
    $saveState();

    $resp = [
        'id' => $compId,
        'roomCode' => $roomCode,
        'title' => $cleanTitle,
        'topicId' => $comp['topicId'],
        'difficulty' => $comp['difficulty'],
        'questionTimerSeconds' => $comp['questionTimerSeconds'],
        'totalQuestions' => count($questions),
        'hostUserId' => (int) $hostUser['id'],
    ];
    if ($issuedToken !== null) {
        $resp['token'] = $issuedToken;
        $resp['user'] = serializeUser($hostUser, $state, $curriculum);
    }
    respondJson(201, $resp);
}

if ($method === 'GET' && preg_match('#^/competitions/([^/]+)$#', $path, $m)) {
    $rawParam = trim(rawurldecode($m[1]));
    $compIdKey = null;
    if (ctype_digit($rawParam) && (int) $rawParam > 0 && isset($state['competitions'][$rawParam])) {
        $compIdKey = $rawParam;
    } else {
        $upper = strtoupper($rawParam);
        foreach ($state['competitions'] as $k => $c) {
            if (strtoupper((string) $c['roomCode']) === $upper) {
                $compIdKey = (string) $k;
                break;
            }
        }
    }
    if ($compIdKey === null) {
        respondJson(404, ['error' => 'Competition not found']);
    }
    $comp = &$state['competitions'][$compIdKey];
    if (syncCompetitionTimers($state, $curriculum, $comp)) {
        $saveState();
    }

    $activeQ = null;
    $idx = (int) ($comp['activeQuestionIndex'] ?? -1);
    if ($comp['status'] === 'LIVE' && $idx >= 0 && $idx < count($comp['questions'])) {
        $activeQ = $comp['questions'][$idx];
    }

    respondJson(200, [
        'id' => (int) $comp['id'],
        'roomCode' => $comp['roomCode'],
        'title' => $comp['title'],
        'topicId' => $comp['topicId'],
        'topicCategory' => $comp['topicCategory'],
        'difficulty' => $comp['difficulty'],
        'status' => $comp['status'],
        'questionTimerSeconds' => (int) $comp['questionTimerSeconds'],
        'maxParticipants' => (int) $comp['maxParticipants'],
        'hostUserId' => $comp['hostUserId'] ?? null,
        'totalQuestions' => count($comp['questions']),
        'endedAt' => $comp['endedAt'] ?? null,
        'leaderboard' => computeCompetitionLeaderboard($comp),
        'results' => $comp['results'] ?? [],
        'revealedAnswer' => ($activeQ && !empty($comp['lastRevealedAnswer']) && ($comp['lastRevealedAnswer']['questionId'] ?? '') === $activeQ['id'])
            ? [
                'correctOptionId' => $comp['lastRevealedAnswer']['correctOptionId'],
                'explanation' => $comp['lastRevealedAnswer']['explanation'],
            ]
            : null,
        'activeQuestion' => $activeQ ? [
            'questionIndex' => $idx + 1,
            'totalQuestions' => count($comp['questions']),
            'question' => [
                'id' => $activeQ['id'],
                'prompt' => $activeQ['prompt'],
                'codeSnippet' => $activeQ['codeSnippet'] ?? null,
                'difficulty' => $activeQ['difficulty'] ?? 'MEDIUM',
                'options' => $activeQ['options'],
            ],
            'closesAtEpochMs' => (int) $comp['activeQuestionClosesAtMs'],
        ] : null,
    ]);
}

if ($method === 'POST' && preg_match('#^/competitions/(\d+)/guest-join$#', $path, $m)) {
    $compIdKey = $m[1];
    if (!isset($state['competitions'][$compIdKey])) {
        respondJson(404, ['error' => 'Quiz room not found']);
    }
    $comp = &$state['competitions'][$compIdKey];
    if ($comp['status'] === 'ENDED') {
        respondJson(400, ['error' => 'This quiz has ended. Please join using a new link generated by your teacher.']);
    }
    $cleanNick = mb_substr(trim((string) preg_replace('/\s+/', ' ', str_replace(['<', '>'], '', (string) ($body['nickname'] ?? '')))), 0, 28);
    if (mb_strlen($cleanNick) < 2) {
        respondJson(400, ['error' => 'Pick a funny nickname (at least 2 characters)']);
    }
    $cleanChar = sanitizeCharacterId($body['characterId'] ?? null, $ALLOWED_CHARACTERS);

    $user = null;
    $issuedToken = null;
    $bearer = getBearerToken();
    if ($bearer !== null) {
        $claims = verifyJwt($bearer, $jwtSecret);
        if ($claims && isset($claims['userId'])) {
            $user = $state['users'][(string) ((int) $claims['userId'])] ?? null;
        }
    }

    $normNick = normalizeNick($cleanNick);
    foreach ($comp['participants'] as $p) {
        $pNick = normalizeNick((string) (($p['nickname'] ?? '') ?: $p['fullName']));
        if ($pNick === $normNick && (!$user || (int) $p['userId'] !== (int) $user['id'])) {
            respondJson(409, ['error' => "The name \"{$cleanNick}\" is already taken in this quiz room. Please choose a different name!"]);
        }
    }

    if (!$user) {
        $suffix = bin2hex(random_bytes(3));
        $user = createUser($state, $curriculum, "player_{$suffix}", "player_{$suffix}@party.javamastery.local", $cleanNick, bin2hex(random_bytes(12)), 'ROLE_USER', 0, 1);
        $issuedToken = signJwt(['userId' => $user['id'], 'username' => $user['username'], 'role' => $user['role']], $jwtSecret);
    }

    $uidKey = (string) $user['id'];
    $existing = $comp['participants'][$uidKey] ?? null;
    if (!$existing && count($comp['participants']) >= (int) $comp['maxParticipants']) {
        respondJson(409, ['error' => 'Quiz room is full']);
    }

    $participant = $existing
        ? array_merge($existing, ['nickname' => $cleanNick, 'characterId' => $cleanChar])
        : [
            'userId' => (int) $user['id'],
            'username' => $user['username'],
            'fullName' => $user['fullName'],
            'nickname' => $cleanNick,
            'characterId' => $cleanChar,
            'joinedAtMs' => nowMs(),
            'currentScore' => 0,
            'correctCount' => 0,
            'totalResponseMs' => 0,
        ];
    $comp['participants'][$uidKey] = $participant;
    $saveState();

    $resp = [
        'joined' => true,
        'competitionId' => (int) $comp['id'],
        'participant' => [
            'userId' => (int) $user['id'],
            'nickname' => $participant['nickname'],
            'characterId' => $participant['characterId'],
        ],
        'leaderboard' => computeCompetitionLeaderboard($comp),
    ];
    if ($issuedToken !== null) {
        $resp['token'] = $issuedToken;
        $resp['user'] = serializeUser($user, $state, $curriculum);
    }
    respondJson(200, $resp);
}

if ($method === 'POST' && preg_match('#^/competitions/(\d+)/leave$#', $path, $m)) {
    $user = requireAuthUser($state, $jwtSecret);
    $compIdKey = $m[1];
    if (!isset($state['competitions'][$compIdKey])) {
        respondJson(404, ['error' => 'Competition not found']);
    }
    $comp = &$state['competitions'][$compIdKey];
    $uidKey = (string) $user['id'];
    $existing = $comp['participants'][$uidKey] ?? null;
    if (!$existing) {
        respondJson(200, ['left' => true]);
    }
    if ($comp['status'] === 'UPCOMING' || (int) $existing['currentScore'] === 0) {
        unset($comp['participants'][$uidKey]);
        $saveState();
    }
    respondJson(200, ['left' => true, 'leaderboard' => computeCompetitionLeaderboard($comp)]);
}

if ($method === 'POST' && preg_match('#^/competitions/(\d+)/start$#', $path, $m)) {
    $user = requireAuthUser($state, $jwtSecret);
    $compIdKey = $m[1];
    if (!isset($state['competitions'][$compIdKey])) {
        respondJson(404, ['error' => 'Competition not found']);
    }
    $comp = &$state['competitions'][$compIdKey];
    if ((int) $user['id'] !== (int) ($comp['hostUserId'] ?? -1) && !isAdminRole($user['role'])) {
        respondJson(403, ['error' => 'Only the quiz host or an admin can start this room']);
    }
    if ($comp['status'] !== 'UPCOMING') {
        respondJson(400, ['error' => 'Competition already started or ended']);
    }
    $now = nowMs();
    $comp['status'] = 'LIVE';
    $comp['roundStartedAtMs'] = $now;
    $comp['activeQuestionIndex'] = 0;
    $comp['activeQuestionStartedAtMs'] = $now;
    $comp['activeQuestionClosesAtMs'] = $now + ((int) $comp['questionTimerSeconds'] * 1000);
    $comp['lastRevealedAnswer'] = null;
    $saveState();
    respondJson(200, ['started' => true]);
}

if ($method === 'POST' && preg_match('#^/competitions/(\d+)/end$#', $path, $m)) {
    $user = requireAuthUser($state, $jwtSecret);
    $compIdKey = $m[1];
    if (!isset($state['competitions'][$compIdKey])) {
        respondJson(404, ['error' => 'Competition not found']);
    }
    $comp = &$state['competitions'][$compIdKey];
    if ((int) $user['id'] !== (int) ($comp['hostUserId'] ?? -1) && !isAdminRole($user['role'])) {
        respondJson(403, ['error' => 'Only the quiz host or an admin can end this room']);
    }
    finishCompetition($state, $curriculum, $comp);
    $saveState();
    respondJson(200, ['ended' => true, 'results' => $comp['results']]);
}

if ($method === 'POST' && preg_match('#^/competitions/(\d+)/reattempt$#', $path, $m)) {
    $user = requireAuthUser($state, $jwtSecret);
    $compIdKey = $m[1];
    if (!isset($state['competitions'][$compIdKey])) {
        respondJson(404, ['error' => 'Competition not found']);
    }
    $comp = &$state['competitions'][$compIdKey];
    if ($comp['status'] === 'ENDED') {
        respondJson(400, ['error' => 'This quiz has ended and cannot be reopened. Generate a new quiz link so students can join the next round.']);
    }
    if ((int) $user['id'] !== (int) ($comp['hostUserId'] ?? -1) && !isAdminRole($user['role'])) {
        respondJson(403, ['error' => 'Only the quiz host or an admin can reset this room']);
    }
    $comp['status'] = 'UPCOMING';
    $comp['endedAt'] = null;
    $comp['activeQuestionIndex'] = -1;
    $comp['roundStartedAtMs'] = 0;
    $comp['activeQuestionStartedAtMs'] = 0;
    $comp['activeQuestionClosesAtMs'] = 0;
    $comp['lastRevealedAnswer'] = null;
    $comp['results'] = [];
    $comp['submissions'] = [];
    $comp['questions'] = pickQuestionsForTopic($curriculum, $state, $comp['topicId'], max(3, count($comp['questions'])));
    foreach ($comp['participants'] as &$p) {
        $p['currentScore'] = 0;
        $p['correctCount'] = 0;
        $p['totalResponseMs'] = 0;
    }
    unset($p);
    $saveState();
    respondJson(200, [
        'reopened' => true,
        'id' => (int) $comp['id'],
        'status' => $comp['status'],
        'totalQuestions' => count($comp['questions']),
        'leaderboard' => computeCompetitionLeaderboard($comp),
    ]);
}

if ($method === 'POST' && preg_match('#^/competitions/(\d+)/rematch$#', $path, $m)) {
    $caller = requireAuthUser($state, $jwtSecret);
    $source = $state['competitions'][$m[1]] ?? null;
    if (!$source) {
        respondJson(404, ['error' => 'Competition not found']);
    }
    if ((int) $caller['id'] !== (int) ($source['hostUserId'] ?? -1) && !isAdminRole($caller['role'])) {
        respondJson(403, ['error' => 'Only the teacher host can generate a new quiz link after a quiz ends.']);
    }
    $uidKey = (string) $caller['id'];
    $existingPart = $source['participants'][$uidKey] ?? null;
    $cleanNick = mb_substr(trim(str_replace(['<', '>'], '', (string) ($body['nickname'] ?? $existingPart['nickname'] ?? $caller['fullName']))), 0, 28) ?: 'TeacherHost';
    $cleanChar = sanitizeCharacterId($body['characterId'] ?? $existingPart['characterId'] ?? null, $ALLOWED_CHARACTERS);

    $roomCode = 'JM-' . strtoupper(bin2hex(random_bytes(3)));
    $participants = [];
    if ($existingPart) {
        $participants[$uidKey] = [
            'userId' => (int) $caller['id'],
            'username' => $caller['username'],
            'fullName' => $caller['fullName'],
            'nickname' => $cleanNick,
            'characterId' => $cleanChar,
            'joinedAtMs' => nowMs(),
            'currentScore' => 0,
            'correctCount' => 0,
            'totalResponseMs' => 0,
        ];
    }

    $baseTitle = preg_replace('/\s*\((New Round|Reattempt)\)$/i', '', (string) $source['title']);
    $newId = (int) $state['nextCompId']++;
    $questions = pickQuestionsForTopic($curriculum, $state, $source['topicId'], max(3, count($source['questions'])));
    $comp = [
        'id' => $newId,
        'roomCode' => $roomCode,
        'title' => $baseTitle . ' (New Round)',
        'topicCategory' => $source['topicCategory'],
        'topicId' => $source['topicId'],
        'difficulty' => $source['difficulty'],
        'status' => 'UPCOMING',
        'questionTimerSeconds' => (int) $source['questionTimerSeconds'],
        'maxParticipants' => (int) $source['maxParticipants'],
        'hostUserId' => (int) $caller['id'],
        'scheduledStart' => gmdate('c'),
        'questions' => $questions,
        'participants' => $participants,
        'submissions' => [],
        'activeQuestionIndex' => -1,
        'roundStartedAtMs' => 0,
        'activeQuestionStartedAtMs' => 0,
        'activeQuestionClosesAtMs' => 0,
        'lastRevealedAnswer' => null,
        'hostTransferHash' => null,
        'endedAt' => null,
        'results' => [],
    ];
    $state['competitions'][(string) $newId] = $comp;
    $saveState();
    respondJson(201, [
        'id' => $newId,
        'roomCode' => $roomCode,
        'title' => $comp['title'],
        'topicId' => $comp['topicId'],
        'difficulty' => $comp['difficulty'],
        'questionTimerSeconds' => $comp['questionTimerSeconds'],
        'totalQuestions' => count($questions),
        'hostUserId' => (int) $caller['id'],
    ]);
}

if ($method === 'POST' && preg_match('#^/competitions/(\d+)/join$#', $path, $m)) {
    $user = requireAuthUser($state, $jwtSecret);
    $compIdKey = $m[1];
    if (!isset($state['competitions'][$compIdKey])) {
        respondJson(404, ['error' => 'Competition not found']);
    }
    $comp = &$state['competitions'][$compIdKey];
    if ($comp['status'] === 'ENDED') {
        respondJson(400, ['error' => 'This quiz has ended. Please join using a new link generated by your teacher.']);
    }
    $cleanNick = mb_substr(trim((string) preg_replace('/\s+/', ' ', str_replace(['<', '>'], '', (string) ($body['nickname'] ?? $user['fullName'])))), 0, 28) ?: $user['fullName'];
    $cleanChar = sanitizeCharacterId($body['characterId'] ?? null, $ALLOWED_CHARACTERS);
    $normNick = normalizeNick($cleanNick);
    foreach ($comp['participants'] as $p) {
        if (normalizeNick((string) (($p['nickname'] ?? '') ?: $p['fullName'])) === $normNick && (int) $p['userId'] !== (int) $user['id']) {
            respondJson(409, ['error' => "The name \"{$cleanNick}\" is already taken in this quiz room. Please choose a different name!"]);
        }
    }
    $uidKey = (string) $user['id'];
    if (!isset($comp['participants'][$uidKey])) {
        if (count($comp['participants']) >= (int) $comp['maxParticipants']) {
            respondJson(409, ['error' => 'Competition room is full']);
        }
        $comp['participants'][$uidKey] = [
            'userId' => (int) $user['id'],
            'username' => $user['username'],
            'fullName' => $user['fullName'],
            'nickname' => $cleanNick,
            'characterId' => $cleanChar,
            'joinedAtMs' => nowMs(),
            'currentScore' => 0,
            'correctCount' => 0,
            'totalResponseMs' => 0,
        ];
        $saveState();
    }
    respondJson(200, ['joined' => true, 'competitionId' => (int) $comp['id'], 'leaderboard' => computeCompetitionLeaderboard($comp)]);
}

if ($method === 'POST' && $path === '/competitions/join-by-code') {
    $user = requireAuthUser($state, $jwtSecret);
    $code = strtoupper(trim((string) ($body['roomCode'] ?? '')));
    $compIdKey = null;
    foreach ($state['competitions'] as $k => $c) {
        if (strtoupper((string) $c['roomCode']) === $code) {
            $compIdKey = (string) $k;
            break;
        }
    }
    if ($compIdKey === null) {
        respondJson(404, ['error' => "No competition room found for code {$code}"]);
    }
    $comp = &$state['competitions'][$compIdKey];
    if ($comp['status'] === 'ENDED') {
        respondJson(400, ['error' => 'This quiz has ended. Please join using a new link generated by your teacher.']);
    }
    $cleanNick = mb_substr(trim((string) preg_replace('/\s+/', ' ', str_replace(['<', '>'], '', (string) $user['fullName']))), 0, 28) ?: $user['username'];
    $normNick = normalizeNick($cleanNick);
    foreach ($comp['participants'] as $p) {
        if (normalizeNick((string) (($p['nickname'] ?? '') ?: $p['fullName'])) === $normNick && (int) $p['userId'] !== (int) $user['id']) {
            respondJson(409, ['error' => "The name \"{$cleanNick}\" is already taken in this quiz room. Please use a different name!"]);
        }
    }
    $uidKey = (string) $user['id'];
    if (!isset($comp['participants'][$uidKey])) {
        $comp['participants'][$uidKey] = [
            'userId' => (int) $user['id'],
            'username' => $user['username'],
            'fullName' => $user['fullName'],
            'nickname' => $cleanNick,
            'characterId' => 'turbo-duck',
            'joinedAtMs' => nowMs(),
            'currentScore' => 0,
            'correctCount' => 0,
            'totalResponseMs' => 0,
        ];
        $saveState();
    }
    respondJson(200, ['competitionId' => (int) $comp['id'], 'roomCode' => $comp['roomCode']]);
}

if ($method === 'POST' && preg_match('#^/competitions/(\d+)/submit$#', $path, $m)) {
    $user = requireAuthUser($state, $jwtSecret);
    $compIdKey = $m[1];
    if (!isset($state['competitions'][$compIdKey])) {
        respondJson(404, ['error' => 'Competition not found']);
    }
    $comp = &$state['competitions'][$compIdKey];
    syncCompetitionTimers($state, $curriculum, $comp);

    if ($comp['status'] !== 'LIVE') {
        respondJson(400, ['error' => 'Competition is not live']);
    }
    $idx = (int) ($comp['activeQuestionIndex'] ?? -1);
    $activeQ = $comp['questions'][$idx] ?? null;
    $questionId = (string) ($body['questionId'] ?? '');
    $selectedOptionId = (string) ($body['selectedOptionId'] ?? '');

    if (!$activeQ || $activeQ['id'] !== $questionId) {
        respondJson(400, ['error' => 'Question window is not active']);
    }
    $now = nowMs();
    if ($now > (int) $comp['activeQuestionClosesAtMs']) {
        respondJson(400, ['error' => 'Submission arrived after timer closed']);
    }
    $subKey = $user['id'] . ':' . $questionId;
    if (in_array($subKey, $comp['submissions'], true)) {
        respondJson(400, ['error' => 'Duplicate submission rejected']);
    }
    $uidKey = (string) $user['id'];
    if (!isset($comp['participants'][$uidKey])) {
        respondJson(400, ['error' => 'Join the competition room before answering']);
    }

    $comp['submissions'][] = $subKey;
    $responseMs = max(50, $now - (int) $comp['activeQuestionStartedAtMs']);
    $isCorrect = $activeQ['correctOptionId'] === $selectedOptionId;
    $basePoints = $isCorrect ? 100 : 0;
    $speedBonus = 0;
    if ($isCorrect) {
        $windowMs = (int) $comp['questionTimerSeconds'] * 1000;
        $ratio = max(0, ($windowMs - $responseMs) / max(1, $windowMs));
        $speedBonus = (int) round($ratio * 50);
    }
    $totalPoints = $basePoints + $speedBonus;
    $comp['participants'][$uidKey]['currentScore'] += $totalPoints;
    if ($isCorrect) {
        $comp['participants'][$uidKey]['correctCount'] += 1;
    }
    $comp['participants'][$uidKey]['totalResponseMs'] += $responseMs;
    $saveState();

    respondJson(200, [
        'accepted' => true,
        'isCorrect' => $isCorrect,
        'basePoints' => $basePoints,
        'speedBonus' => $speedBonus,
        'pointsEarned' => $totalPoints,
        'responseMs' => $responseMs,
    ]);
}

// Faculty / Admin Routes
if ($method === 'POST' && $path === '/admin/competitions') {
    $actor = requireAuthUser($state, $jwtSecret);
    if (!isAdminRole($actor['role'])) {
        respondJson(403, ['error' => 'Administrator privileges required']);
    }
    requireLiveMutation($actor, 'admin');
    $title = trim((string) ($body['title'] ?? ''));
    if (strlen($title) < 3) {
        respondJson(400, ['error' => 'Competition title is required']);
    }
    $topic = findTopic($curriculum, (string) ($body['topicId'] ?? '')) ?? ($curriculum['topics'][0] ?? ['id' => 'core-java-1', 'courseSlug' => 'core-java']);
    $roomCode = 'JM-' . strtoupper(bin2hex(random_bytes(3)));
    $compId = (int) $state['nextCompId']++;
    $state['competitions'][(string) $compId] = [
        'id' => $compId,
        'roomCode' => $roomCode,
        'title' => $title,
        'topicCategory' => courseSlugToCategory((string) ($topic['courseSlug'] ?? 'core-java')),
        'topicId' => $topic['id'],
        'difficulty' => in_array($body['difficulty'] ?? '', ['EASY', 'HARD'], true) ? $body['difficulty'] : 'MEDIUM',
        'status' => 'UPCOMING',
        'questionTimerSeconds' => min(45, max(10, (int) ($body['questionTimerSeconds'] ?? 18))),
        'maxParticipants' => min(500, max(2, (int) ($body['maxParticipants'] ?? 50))),
        'hostUserId' => (int) $actor['id'],
        'scheduledStart' => gmdate('c'),
        'questions' => pickQuestionsForTopic($curriculum, $state, $topic['id'], 5),
        'participants' => [],
        'submissions' => [],
        'activeQuestionIndex' => -1,
        'roundStartedAtMs' => 0,
        'activeQuestionStartedAtMs' => 0,
        'activeQuestionClosesAtMs' => 0,
        'lastRevealedAnswer' => null,
        'hostTransferHash' => null,
        'endedAt' => null,
        'results' => [],
    ];
    $saveState();
    respondJson(201, ['id' => $compId, 'roomCode' => $roomCode, 'title' => $title]);
}

if ($method === 'POST' && preg_match('#^/admin/competitions/(\d+)/start$#', $path, $m)) {
    $actor = requireAuthUser($state, $jwtSecret);
    if (!isAdminRole($actor['role'])) {
        respondJson(403, ['error' => 'Administrator privileges required']);
    }
    requireLiveMutation($actor, 'admin');
    $compIdKey = $m[1];
    if (!isset($state['competitions'][$compIdKey])) {
        respondJson(404, ['error' => 'Competition not found']);
    }
    $comp = &$state['competitions'][$compIdKey];
    if ($comp['status'] !== 'UPCOMING') {
        respondJson(400, ['error' => 'Competition already started or ended']);
    }
    $now = nowMs();
    $comp['status'] = 'LIVE';
    $comp['roundStartedAtMs'] = $now;
    $comp['activeQuestionIndex'] = 0;
    $comp['activeQuestionStartedAtMs'] = $now;
    $comp['activeQuestionClosesAtMs'] = $now + ((int) $comp['questionTimerSeconds'] * 1000);
    $comp['lastRevealedAnswer'] = null;
    $saveState();
    respondJson(200, ['started' => true]);
}

if ($method === 'POST' && preg_match('#^/admin/competitions/(\d+)/end$#', $path, $m)) {
    $actor = requireAuthUser($state, $jwtSecret);
    if (!isAdminRole($actor['role'])) {
        respondJson(403, ['error' => 'Administrator privileges required']);
    }
    requireLiveMutation($actor, 'admin');
    $compIdKey = $m[1];
    if (!isset($state['competitions'][$compIdKey])) {
        respondJson(404, ['error' => 'Competition not found']);
    }
    $comp = &$state['competitions'][$compIdKey];
    finishCompetition($state, $curriculum, $comp);
    $saveState();
    respondJson(200, ['ended' => true, 'results' => $comp['results']]);
}

if ($method === 'GET' && $path === '/admin/overview') {
    $actor = requireAuthUser($state, $jwtSecret);
    if (!isAdminRole($actor['role'])) {
        respondJson(403, ['error' => 'Administrator privileges required']);
    }
    $maskDemo = !empty($actor['_isDemoPreview']) && isPasscodeConfigured('ADMIN_PASSCODE');
    $safeUsers = array_map(function ($u) use ($state, $curriculum, $maskDemo) {
        $s = serializeUser($u, $state, $curriculum);
        if ($maskDemo) {
            $s['email'] = maskEmailForDemo($s['email']);
        }
        return $s;
    }, array_values($state['users']));
    respondJson(200, [
        'stats' => [
            'totalStudents' => count($state['users']),
            'totalTutorials' => count($curriculum['topics']),
            'totalQuizzes' => count($curriculum['topics']),
            'totalCompetitions' => count($state['competitions']),
            'totalProjects' => (int) ($curriculum['projectsCount'] ?? 7),
            'totalQuizAttempts' => count($state['quizAttempts']),
        ],
        'users' => $safeUsers,
        'recentAttempts' => array_slice($state['quizAttempts'], 0, 20),
    ]);
}

if ($method === 'POST' && $path === '/admin/questions') {
    $actor = requireAuthUser($state, $jwtSecret);
    if (!isAdminRole($actor['role'])) {
        respondJson(403, ['error' => 'Administrator privileges required']);
    }
    requireLiveMutation($actor, 'admin');
    $topicId = (string) ($body['topicId'] ?? '');
    $topic = findTopic($curriculum, $topicId);
    $prompt = trim((string) ($body['prompt'] ?? ''));
    $optA = trim((string) ($body['optionA'] ?? ''));
    $optB = trim((string) ($body['optionB'] ?? ''));
    $optC = trim((string) ($body['optionC'] ?? ''));
    $optD = trim((string) ($body['optionD'] ?? ''));

    if (!$topic || $prompt === '' || $optA === '' || $optB === '' || $optC === '' || $optD === '') {
        respondJson(400, ['error' => 'Topic, prompt, and all 4 options are required']);
    }
    $qId = $topic['id'] . '-custom-' . nowMs();
    $labelMap = ['A' => $qId . '-a', 'B' => $qId . '-b', 'C' => $qId . '-c', 'D' => $qId . '-d'];
    $safeLabel = in_array((string) ($body['correctLabel'] ?? 'A'), ['A', 'B', 'C', 'D'], true) ? (string) $body['correctLabel'] : 'A';
    $q = [
        'id' => $qId,
        'prompt' => $prompt,
        'difficulty' => in_array($body['difficulty'] ?? '', ['EASY', 'HARD'], true) ? $body['difficulty'] : 'MEDIUM',
        'options' => [
            ['id' => $labelMap['A'], 'label' => 'A', 'text' => $optA],
            ['id' => $labelMap['B'], 'label' => 'B', 'text' => $optB],
            ['id' => $labelMap['C'], 'label' => 'C', 'text' => $optC],
            ['id' => $labelMap['D'], 'label' => 'D', 'text' => $optD],
        ],
        'correctOptionId' => $labelMap[$safeLabel],
        'explanation' => trim((string) ($body['explanation'] ?? '')) ?: 'Verified by JavaMastery Admin.',
    ];
    if (!isset($state['customQuestionsByTopic'][$topic['id']])) {
        $state['customQuestionsByTopic'][$topic['id']] = [];
    }
    $state['customQuestionsByTopic'][$topic['id']][] = $q;
    $saveState();
    respondJson(201, ['added' => true, 'questionId' => $qId]);
}

if ($method === 'PATCH' && preg_match('#^/admin/topics/([^/]+)$#', $path, $m)) {
    $actor = requireAuthUser($state, $jwtSecret);
    if (!isAdminRole($actor['role'])) {
        respondJson(403, ['error' => 'Administrator privileges required']);
    }
    requireLiveMutation($actor, 'admin');
    $topicId = rawurldecode($m[1]);
    $topic = findTopic($curriculum, $topicId);
    if (!$topic) {
        respondJson(404, ['error' => 'Topic not found']);
    }
    $state['customTopicOverrides'][$topic['id']] = [
        'title' => !empty($body['title']) ? trim((string) $body['title']) : $topic['title'],
        'introduction' => !empty($body['introduction']) ? trim((string) $body['introduction']) : $topic['introduction'],
        'difficulty' => in_array($body['difficulty'] ?? '', ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'], true)
            ? $body['difficulty']
            : $topic['difficulty'],
    ];
    $saveState();
    respondJson(200, ['updated' => true]);
}

// Community Discussions
if ($method === 'GET' && $path === '/community/posts') {
    $viewerId = -1;
    $bearer = getBearerToken();
    if ($bearer !== null) {
        $claims = verifyJwt($bearer, $jwtSecret);
        if ($claims && isset($claims['userId'])) {
            $viewerId = (int) $claims['userId'];
        }
    }
    $out = array_map(fn ($p) => [
        'id' => (int) $p['id'],
        'userId' => (int) $p['userId'],
        'username' => $p['username'],
        'fullName' => $p['fullName'],
        'category' => $p['category'],
        'topicSlug' => $p['topicSlug'] ?? null,
        'title' => $p['title'],
        'body' => $p['body'],
        'likesCount' => count($p['likedUserIds'] ?? []),
        'likedByMe' => in_array($viewerId, $p['likedUserIds'] ?? [], true),
        'comments' => $p['comments'] ?? [],
        'createdAt' => $p['createdAt'],
    ], $state['communityPosts']);
    respondJson(200, $out);
}

if ($method === 'POST' && $path === '/community/posts') {
    $user = requireAuthUser($state, $jwtSecret);
    $title = trim((string) ($body['title'] ?? ''));
    $postBody = trim((string) ($body['body'] ?? ''));
    if (strlen($title) < 4 || $postBody === '') {
        respondJson(400, ['error' => 'Post title and description are required']);
    }
    $allowedCats = ['Discussion', 'Q&A', 'Study Group', 'Arena', 'Project Showcase'];
    $cat = in_array((string) ($body['category'] ?? ''), $allowedCats, true) ? (string) $body['category'] : 'Discussion';
    $post = [
        'id' => (int) $state['nextPostId']++,
        'userId' => (int) $user['id'],
        'username' => $user['username'],
        'fullName' => $user['fullName'],
        'category' => $cat,
        'topicSlug' => !empty($body['topicSlug']) ? (string) $body['topicSlug'] : null,
        'title' => $title,
        'body' => $postBody,
        'likedUserIds' => [],
        'comments' => [],
        'createdAt' => gmdate('c'),
    ];
    array_unshift($state['communityPosts'], $post);
    $saveState();
    respondJson(201, [
        'id' => $post['id'],
        'userId' => $post['userId'],
        'username' => $post['username'],
        'fullName' => $post['fullName'],
        'category' => $post['category'],
        'topicSlug' => $post['topicSlug'],
        'title' => $post['title'],
        'body' => $post['body'],
        'likesCount' => 0,
        'likedByMe' => false,
        'comments' => [],
        'createdAt' => $post['createdAt'],
    ]);
}

if ($method === 'POST' && preg_match('#^/community/posts/(\d+)/like$#', $path, $m)) {
    $user = requireAuthUser($state, $jwtSecret);
    $postId = (int) $m[1];
    $uid = (int) $user['id'];
    foreach ($state['communityPosts'] as &$p) {
        if ((int) $p['id'] === $postId) {
            $liked = $p['likedUserIds'] ?? [];
            if (in_array($uid, $liked, true)) {
                $p['likedUserIds'] = array_values(array_filter($liked, fn ($x) => (int) $x !== $uid));
                $likedByMe = false;
            } else {
                $p['likedUserIds'][] = $uid;
                $likedByMe = true;
            }
            $count = count($p['likedUserIds']);
            $saveState();
            respondJson(200, ['likesCount' => $count, 'likedByMe' => $likedByMe]);
        }
    }
    unset($p);
    respondJson(404, ['error' => 'Post not found']);
}

if ($method === 'POST' && preg_match('#^/community/posts/(\d+)/comments$#', $path, $m)) {
    $user = requireAuthUser($state, $jwtSecret);
    $postId = (int) $m[1];
    $commentBody = trim((string) ($body['body'] ?? ''));
    if ($commentBody === '') {
        respondJson(400, ['error' => 'Comment text is required']);
    }
    foreach ($state['communityPosts'] as &$p) {
        if ((int) $p['id'] === $postId) {
            $comment = [
                'id' => (int) $state['nextCommentId']++,
                'userId' => (int) $user['id'],
                'username' => $user['username'],
                'fullName' => $user['fullName'],
                'body' => $commentBody,
                'createdAt' => gmdate('c'),
            ];
            $p['comments'][] = $comment;
            $saveState();
            respondJson(201, $comment);
        }
    }
    unset($p);
    respondJson(404, ['error' => 'Post not found']);
}

if ($method === 'DELETE' && preg_match('#^/community/posts/(\d+)$#', $path, $m)) {
    $actor = requireAuthUser($state, $jwtSecret);
    $postId = (int) $m[1];
    foreach ($state['communityPosts'] as $idx => $p) {
        if ((int) $p['id'] === $postId) {
            if ((int) $p['userId'] !== (int) $actor['id'] && !isAdminRole($actor['role'])) {
                respondJson(403, ['error' => 'Only the post author or an administrator can delete this discussion']);
            }
            array_splice($state['communityPosts'], $idx, 1);
            $saveState();
            respondJson(200, ['deleted' => true, 'id' => $postId]);
        }
    }
    respondJson(404, ['error' => 'Post not found']);
}

respondJson(404, ['error' => 'API endpoint not found']);
