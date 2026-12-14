import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  Clock,
  Copy,
  Dice5,
  ExternalLink,
  LogOut,
  Megaphone,
  MessageCircle,
  Play,
  PlusCircle,
  Sparkles,
  StopCircle,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CompetitionLeaderboardEntry,
  CompetitionWinnerEntry,
  QuizQuestion,
} from '../types/domain';
import {
  api,
  ensureArray,
  extractApiError,
  getInMemoryToken,
  setInMemoryToken,
} from '../services/api';
import { connectArenaSocket } from '../services/arenaSocket';
import { useAuth } from '../context/AuthContext';
import { CodeBlock } from '../components/CodeBlock';
import { formatCertificateDate, WinnerCertificate } from '../components/WinnerCertificate';
import {
  CharacterAvatar,
  FUNNY_CHARACTERS,
  getFunnyCharacter,
  pickRandomFunnyNickname,
} from '../components/FunnyCharacters';
import championTrophyImg from '../assets/images/champion_trophy_badge_1796105553214.jpg';
import {
  announceJoin,
  announceLeave,
  announceWinner,
  playArenaChime,
} from '../services/announcer';
import {
  buildInviteLinks,
  computeHostKeyHash,
  getHostKeyForRoom,
  setLockedStudentRoomCode,
} from '../utils/inviteLink';

interface ActiveQuestionPayload {
  questionIndex: number;
  totalQuestions: number;
  question: QuizQuestion;
  closesAtEpochMs: number;
}

interface RoomAnnouncement {
  id: string;
  kind: 'join' | 'leave' | 'start' | 'winner';
  text: string;
  characterId?: string;
  timestamp: string;
}

export function ArenaRoomPage({ studentLocked = false }: { studentLocked?: boolean }) {
  const { id, roomCode } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, setUser, isAdmin, notify, refreshUser } = useAuth();

  const [resolvedCompId, setResolvedCompId] = useState<number | null>(() => {
    const parsed = Number(id);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  });
  const [roomInfo, setRoomInfo] = useState<any>(null);
  const [status, setStatus] = useState<'UPCOMING' | 'LIVE' | 'ENDED'>('UPCOMING');
  const [hostUserId, setHostUserId] = useState<number | undefined>(undefined);
  const [wsConnected, setWsConnected] = useState(false);
  const [leaderboard, setLeaderboard] = useState<CompetitionLeaderboardEntry[]>([]);
  const [activeQ, setActiveQ] = useState<ActiveQuestionPayload | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);
  const [submissionFeedback, setSubmissionFeedback] = useState<string | null>(null);
  const [revealedAnswer, setRevealedAnswer] = useState<{ correctOptionId: string; explanation: string } | null>(null);
  const [results, setResults] = useState<CompetitionWinnerEntry[]>([]);
  const [endedAt, setEndedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [roomClosedByLink, setRoomClosedByLink] = useState<boolean>(false);

  // Fun Party Join & Audible Announcer State
  const [nicknameInput, setNicknameInput] = useState(() => pickRandomFunnyNickname());
  const [selectedCharId, setSelectedCharId] = useState<string>(FUNNY_CHARACTERS[0].id);
  const [joiningParty, setJoiningParty] = useState(false);
  const [socketToken, setSocketToken] = useState<string | null>(() => getInMemoryToken());
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [announcements, setAnnouncements] = useState<RoomAnnouncement[]>([]);
  const [showHostJoinForm, setShowHostJoinForm] = useState<boolean>(false);
  const [reattempting, setReattempting] = useState<boolean>(false);
  const [hostKeyHash, setHostKeyHash] = useState<string>('');
  const [showPreviewControls, setShowPreviewControls] = useState<boolean>(false);
  const [sharedAppLive, setSharedAppLive] = useState<boolean | null>(null);
  const [checkingSharedApp, setCheckingSharedApp] = useState<boolean>(false);
  const [sharedCheckNote, setSharedCheckNote] = useState<string | null>(null);

  const confettiFiredRef = useRef(false);
  const winnerSpokenRef = useRef(false);
  const nicknameDirtyRef = useRef(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const userIdRef = useRef<number | undefined>(user?.id);
  userIdRef.current = user?.id;

  const knownRosterRef = useRef<Map<number, { nickname: string; characterId: string }>>(new Map());
  const rosterSyncedRef = useRef(false);
  const lastStatusRef = useRef<'UPCOMING' | 'LIVE' | 'ENDED'>('UPCOMING');
  const lastQuestionIdRef = useRef<string | null>(null);

  // Keep socketToken synced if user logs in, switches roles, or signs out
  useEffect(() => {
    setSocketToken(getInMemoryToken());
  }, [user]);

  // Compute deterministic SHA-256 host key hash for dev -> Shared App host handoff
  useEffect(() => {
    const code = roomInfo?.roomCode;
    if (!code || typeof window === 'undefined' || !window.location.hostname.startsWith('ais-dev-')) return;
    const key = getHostKeyForRoom(code);
    if (!key) return;
    let active = true;
    computeHostKeyHash(key).then((h) => {
      if (active && h) setHostKeyHash(h);
    });
    return () => {
      active = false;
    };
  }, [roomInfo?.roomCode]);

  const checkSharedAppStatus = async (manual = false) => {
    if (typeof window === 'undefined' || !window.location.hostname.startsWith('ais-dev-')) return;
    setCheckingSharedApp(true);
    try {
      const { data } = await api.get(`/shared-app-status?_t=${Date.now()}`);
      const live = Boolean(data?.sharedAppLive);
      setSharedAppLive(live);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (live) {
        setShowPreviewControls(false);
        setSharedCheckNote(`Checked at ${timeStr} — Shared App is live! Open the Shared App Host tab below before starting and inviting students.`);
        if (manual) notify('Shared App is live! Click Open Live Teacher Host Room (Shared App).', 'success');
      } else {
        setShowPreviewControls(true);
        setSharedCheckNote(`Checked at ${timeStr} — Shared App still returned 404. Click Share (top-right of AI Studio) and enable sharing first.`);
        if (manual) notify('Shared App (ais-pre-...) still returns 404. Click Share in the top-right AI Studio bar first.', 'error');
      }
    } catch {
      setSharedAppLive(false);
      setShowPreviewControls(true);
      setSharedCheckNote('Could not reach Shared App yet (404). Click Share in the top-right AI Studio bar first.');
      if (manual) notify('Shared App (ais-pre-...) is not reachable yet.', 'error');
    } finally {
      setCheckingSharedApp(false);
    }
  };

  useEffect(() => {
    checkSharedAppStatus(false);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.hostname.startsWith('ais-dev-')) return;
    if (sharedAppLive !== false) return;
    const timer = window.setInterval(() => {
      checkSharedAppStatus(false);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [sharedAppLive]);

  // Update browser tab title cleanly for shared quiz room links
  useEffect(() => {
    const prev = document.title;
    if (roomInfo?.title) {
      document.title = /all the best/i.test(roomInfo.title)
        ? `${roomInfo.title} | JavaMastery`
        : `${roomInfo.title} — All The Best! | JavaMastery`;
    } else {
      document.title = 'Java Daily Quiz — All The Best! | JavaMastery';
    }
    return () => {
      document.title = prev;
    };
  }, [roomInfo?.title]);

  // Resolve /arena/join/:roomCode or /arena/:id (supporting numeric ID or room code)
  useEffect(() => {
    let active = true;
    const resolveRoute = async () => {
      const parsed = Number(id);
      if (Number.isFinite(parsed) && parsed > 0) {
        if (resolvedCompId !== parsed) {
          setLoading(true);
          setRoomError(null);
          setSelectedOptId(null);
          setSubmissionFeedback(null);
          setRevealedAnswer(null);
          setActiveQ(null);
          setResults([]);
          setEndedAt(null);
          setAnnouncements([]);
          confettiFiredRef.current = false;
          winnerSpokenRef.current = false;
          knownRosterRef.current = new Map();
          rosterSyncedRef.current = false;
          lastStatusRef.current = 'UPCOMING';
          lastQuestionIdRef.current = null;
          setResolvedCompId(parsed);
        } else {
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setRoomError(null);
      setSelectedOptId(null);
      setSubmissionFeedback(null);
      setRevealedAnswer(null);
      setActiveQ(null);
      setResults([]);
      setEndedAt(null);
      setAnnouncements([]);
      confettiFiredRef.current = false;
      winnerSpokenRef.current = false;
      knownRosterRef.current = new Map();
      rosterSyncedRef.current = false;
      lastStatusRef.current = 'UPCOMING';
      lastQuestionIdRef.current = null;

      const lookupCode = (roomCode || id || '').trim();
      const specParam = searchParams.get('s')?.trim();
      const hostParam = searchParams.get('host')?.trim();
      const keyParam = searchParams.get('k')?.trim();
      if (lookupCode) {
        try {
          const qs = new URLSearchParams();
          if (specParam) qs.set('s', specParam);
          if (hostParam) qs.set('host', hostParam);
          if (keyParam) qs.set('k', keyParam);
          const suffix = qs.toString() ? `?${qs.toString()}` : '';
          const { data } = await api.get(`/competitions/by-code/${encodeURIComponent(lookupCode)}${suffix}`);
          setRoomClosedByLink(false);
          if (data.token && data.user) {
            setInMemoryToken(data.token);
            setUser(data.user);
            setSocketToken(data.token);
          }
          if (active) {
            if (data.status === 'UPCOMING' || data.status === 'LIVE' || data.status === 'ENDED') {
              lastStatusRef.current = data.status;
              setStatus(data.status);
            }
            setResolvedCompId(data.id);
            if (hostParam === '1') {
              navigate(`/arena/${data.id}`, { replace: true });
            }
          }
        } catch (err: any) {
          if (active) {
            const isClosed = err?.response?.status === 410 || Boolean(err?.response?.data?.closed);
            setRoomClosedByLink(isClosed);
            const msg = extractApiError(err, 'Quiz invite link not found');
            setRoomError(msg);
            if (!isClosed) notify(msg, 'error');
            setLoading(false);
          }
        }
      } else if (active) {
        setRoomError('Invalid quiz room link');
        setLoading(false);
      }
    };
    resolveRoute();
    return () => {
      active = false;
    };
  }, [id, roomCode]);

  const pushAnnouncement = (
    kind: RoomAnnouncement['kind'],
    text: string,
    characterId?: string
  ) => {
    const entry: RoomAnnouncement = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind,
      text,
      characterId,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
    setAnnouncements((prev) => [entry, ...prev].slice(0, 20));
  };

  const reconcileRoster = (nextList: CompetitionLeaderboardEntry[]) => {
    setLeaderboard(nextList);
    const nextMap = new Map<number, { nickname: string; characterId: string }>();
    for (const entry of nextList) {
      nextMap.set(entry.userId, {
        nickname: entry.nickname || entry.fullName || 'Challenger',
        characterId: entry.characterId || 'turbo-duck',
      });
    }

    if (!rosterSyncedRef.current) {
      rosterSyncedRef.current = true;
      knownRosterRef.current = nextMap;
      return;
    }

    // Detect newly joined students not yet announced
    for (const [uid, info] of nextMap.entries()) {
      if (!knownRosterRef.current.has(uid)) {
        const char = getFunnyCharacter(info.characterId);
        pushAnnouncement('join', `${info.nickname} joined as ${char.name}!`, char.id);
        announceJoin(info.nickname, char.name, voiceEnabledRef.current);
      }
    }

    // Detect departed students not yet announced
    for (const [uid, info] of knownRosterRef.current.entries()) {
      if (!nextMap.has(uid)) {
        pushAnnouncement('leave', `${info.nickname} left the quiz.`, info.characterId);
        announceLeave(info.nickname, voiceEnabledRef.current);
      }
    }

    knownRosterRef.current = nextMap;
  };

  const loadSnapshot = async (compId: number, isBackgroundPoll = false) => {
    try {
      const qs = new URLSearchParams();
      if (userIdRef.current) qs.set('uid', String(userIdRef.current));
      qs.set('_t', String(Date.now()));
      const { data } = await api.get(`/competitions/${compId}?${qs.toString()}`);
      setRoomInfo(data);
      setRoomError(null);
      setHostUserId(data.hostUserId);

      const nextList = ensureArray<CompetitionLeaderboardEntry>(data.leaderboard);
      reconcileRoster(nextList);

      const prevStatus = lastStatusRef.current;
      const nextStatus = data.status as 'UPCOMING' | 'LIVE' | 'ENDED';
      lastStatusRef.current = nextStatus;
      setStatus(nextStatus);

      if (nextStatus === 'LIVE') {
        if (prevStatus !== 'LIVE' && isBackgroundPoll) {
          setResults([]);
          confettiFiredRef.current = false;
          winnerSpokenRef.current = false;
          pushAnnouncement('start', 'The BattleZone Quiz has started!');
          if (voiceEnabledRef.current) playArenaChime('start');
          notify('Quiz Party Started! Lock in your answers fast!', 'success');
        }
        const incomingQ = data.activeQuestion as ActiveQuestionPayload | null;
        if (incomingQ) {
          if (lastQuestionIdRef.current !== incomingQ.question.id) {
            lastQuestionIdRef.current = incomingQ.question.id;
            setSelectedOptId(null);
            setSubmissionFeedback(null);
            setRevealedAnswer(data.revealedAnswer ?? null);
          } else if (data.revealedAnswer) {
            setRevealedAnswer(data.revealedAnswer);
          }
          setActiveQ(incomingQ);
        } else {
          setActiveQ(null);
        }
      } else if (nextStatus === 'ENDED') {
        lastQuestionIdRef.current = null;
        setActiveQ(null);
        setResults(ensureArray<CompetitionWinnerEntry>(data.results));
        if (data.endedAt) setEndedAt(String(data.endedAt));
        if (prevStatus !== 'ENDED' && isBackgroundPoll) {
          refreshUser();
        }
      } else {
        // UPCOMING
        if (prevStatus === 'ENDED') {
          confettiFiredRef.current = false;
          winnerSpokenRef.current = false;
          setSelectedOptId(null);
          setSubmissionFeedback(null);
          setRevealedAnswer(null);
          pushAnnouncement('start', 'Host reset the quiz room for a fresh reattempt!');
        }
        lastQuestionIdRef.current = null;
        setActiveQ(null);
        setResults([]);
        setEndedAt(null);
      }
    } catch (err) {
      if (!isBackgroundPoll) {
        const msg = extractApiError(err, 'Failed to load competition room');
        setRoomError(msg);
        notify(msg, 'error');
      }
    } finally {
      if (!isBackgroundPoll) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!resolvedCompId) return;
    loadSnapshot(resolvedCompId, false);

    // Live 1.5s HTTP sync fallback guarantees teacher and students stay synced even if WebSockets drop
    const pollId = window.setInterval(() => {
      loadSnapshot(resolvedCompId, true);
    }, 1500);

    const conn = connectArenaSocket(
      resolvedCompId,
      socketToken,
      (payload) => {
        switch (payload.event) {
          case 'ROOM_SYNC':
            lastStatusRef.current = payload.status;
            setStatus(payload.status);
            if (payload.hostUserId) setHostUserId(payload.hostUserId);
            reconcileRoster(ensureArray<CompetitionLeaderboardEntry>(payload.leaderboard));
            setResults(ensureArray<CompetitionWinnerEntry>(payload.results));
            if (payload.activeQuestion) {
              lastQuestionIdRef.current = payload.activeQuestion.question?.id ?? null;
              setActiveQ(payload.activeQuestion);
            } else {
              lastQuestionIdRef.current = null;
              setActiveQ(null);
            }
            break;
          case 'PARTICIPANT_JOINED': {
            if (payload.leaderboard) {
              reconcileRoster(ensureArray<CompetitionLeaderboardEntry>(payload.leaderboard));
            }
            break;
          }
          case 'PARTICIPANT_LEFT': {
            if (payload.leaderboard) {
              reconcileRoster(ensureArray<CompetitionLeaderboardEntry>(payload.leaderboard));
            }
            break;
          }
          case 'COMPETITION_STARTED':
            lastStatusRef.current = 'LIVE';
            setStatus('LIVE');
            setResults([]);
            confettiFiredRef.current = false;
            winnerSpokenRef.current = false;
            pushAnnouncement('start', 'The BattleZone Quiz has started!');
            if (voiceEnabledRef.current) playArenaChime('start');
            notify('Quiz Party Started! Lock in your answers fast!', 'success');
            break;
          case 'QUESTION_START':
            lastStatusRef.current = 'LIVE';
            lastQuestionIdRef.current = payload.question?.id ?? null;
            setStatus('LIVE');
            setSelectedOptId(null);
            setSubmissionFeedback(null);
            setRevealedAnswer(null);
            setActiveQ({
              questionIndex: payload.questionIndex,
              totalQuestions: payload.totalQuestions,
              question: payload.question,
              closesAtEpochMs: payload.closesAtEpochMs,
            });
            break;
          case 'LEADERBOARD_UPDATE':
            reconcileRoster(ensureArray<CompetitionLeaderboardEntry>(payload.leaderboard));
            break;
          case 'QUESTION_CLOSED':
            setRevealedAnswer({
              correctOptionId: payload.correctOptionId,
              explanation: payload.explanation,
            });
            if (payload.leaderboard) {
              reconcileRoster(ensureArray<CompetitionLeaderboardEntry>(payload.leaderboard));
            }
            break;
          case 'COMPETITION_ENDED':
            lastStatusRef.current = 'ENDED';
            lastQuestionIdRef.current = null;
            setStatus('ENDED');
            setActiveQ(null);
            setEndedAt(payload.endedAt ? String(payload.endedAt) : new Date().toISOString());
            setResults(ensureArray<CompetitionWinnerEntry>(payload.results));
            refreshUser();
            break;
          case 'COMPETITION_REOPENED':
            lastStatusRef.current = 'UPCOMING';
            lastQuestionIdRef.current = null;
            setStatus('UPCOMING');
            setActiveQ(null);
            setResults([]);
            setEndedAt(null);
            setSelectedOptId(null);
            setSubmissionFeedback(null);
            setRevealedAnswer(null);
            confettiFiredRef.current = false;
            winnerSpokenRef.current = false;
            if (payload.leaderboard) {
              reconcileRoster(ensureArray<CompetitionLeaderboardEntry>(payload.leaderboard));
            }
            pushAnnouncement('start', 'Host reset the quiz room for a fresh reattempt!');
            if (voiceEnabledRef.current) playArenaChime('join');
            notify('Quiz reset for a fresh attempt! Get ready for the next round.', 'info');
            break;
        }
      },
      setWsConnected
    );

    return () => {
      window.clearInterval(pollId);
      conn.close();
    };
  }, [resolvedCompId, socketToken]);

  // Synchronized countdown timer driven by server closesAtEpochMs
  useEffect(() => {
    if (!activeQ || status !== 'LIVE') {
      setSecondsLeft(0);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((activeQ.closesAtEpochMs - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    const idTimer = window.setInterval(tick, 250);
    return () => window.clearInterval(idTimer);
  }, [activeQ, status]);

  // Trigger confetti & audible winner announcement once when results arrive
  useEffect(() => {
    if (status === 'ENDED' && results.length > 0) {
      if (!confettiFiredRef.current) {
        confettiFiredRef.current = true;
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          confetti({ particleCount: 110, spread: 80, origin: { y: 0.6 } });
        }
      }
      if (!winnerSpokenRef.current) {
        winnerSpokenRef.current = true;
        const top = results[0];
        const runner = results[1];
        const winnerName = top.nickname || top.fullName;
        const runnerName = runner ? runner.nickname || runner.fullName : undefined;
        pushAnnouncement(
          'winner',
          `WINNER: ${winnerName} took #1 with ${top.totalPoints} pts (${top.accuracyPct}% accuracy)!`,
          top.characterId
        );
        announceWinner(winnerName, top.totalPoints, top.accuracyPct, runnerName, voiceEnabledRef.current);
      }
    }
  }, [status, results]);

  const normalizeNick = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();

  // Keep auto-picked random nickname unique if someone else already claimed it before we clicked Enter
  useEffect(() => {
    if (nicknameDirtyRef.current) return;
    const norm = normalizeNick(nicknameInput);
    const conflict = leaderboard.some(
      (entry) => entry.userId !== user?.id && normalizeNick(entry.nickname || entry.fullName || '') === norm
    );
    if (conflict) {
      setNicknameInput(pickRandomFunnyNickname(leaderboard.map((e) => e.nickname || e.fullName || '')));
    }
  }, [leaderboard, nicknameInput, user?.id]);

  const handleFunGuestJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedCompId) return;
    const cleanNick = nicknameInput.trim().replace(/\s+/g, ' ');
    if (cleanNick.length < 2) {
      notify('Pick a funny nickname (at least 2 characters)', 'error');
      return;
    }
    const normNick = normalizeNick(cleanNick);
    const duplicateEntry = leaderboard.find(
      (entry) => entry.userId !== user?.id && normalizeNick(entry.nickname || entry.fullName || '') === normNick
    );
    if (duplicateEntry) {
      notify(`"${cleanNick}" is already taken in this quiz room. Choose a different name!`, 'error');
      return;
    }
    setJoiningParty(true);
    try {
      // Unlock audio context immediately on user click
      if (voiceEnabled) playArenaChime('join');

      const { data } = await api.post(`/competitions/${resolvedCompId}/guest-join`, {
        nickname: cleanNick,
        characterId: selectedCharId,
      });

      if (data.token && data.user) {
        setInMemoryToken(data.token);
        setUser(data.user);
        setSocketToken(data.token);
      }
      if (data.leaderboard) {
        reconcileRoster(ensureArray<CompetitionLeaderboardEntry>(data.leaderboard));
      }
      notify(`You entered as "${cleanNick}"!`, 'success');
    } catch (err) {
      notify(extractApiError(err, 'Unable to join quiz room'), 'error');
    } finally {
      setJoiningParty(false);
    }
  };

  const handleLeaveRoom = async () => {
    if (!resolvedCompId) return;
    try {
      await api.post(`/competitions/${resolvedCompId}/leave`);
      notify('You left the quiz roster.', 'info');
      await loadSnapshot(resolvedCompId, true);
    } catch (err) {
      notify(extractApiError(err, 'Unable to leave room cleanly'), 'error');
    }
  };

  const handleCopyInviteLink = async (usePreviewLink = false) => {
    if (!resolvedCompId || !roomInfo) return;
    const links = buildInviteLinks(resolvedCompId, roomInfo.roomCode, roomInfo.title, {
      title: roomInfo.title,
      topicId: roomInfo.topicId,
      difficulty: roomInfo.difficulty,
      timerSeconds: roomInfo.questionTimerSeconds,
      questionCount: roomInfo.totalQuestions,
      hostKeyHash: hostKeyHash || undefined,
    });
    const textToCopy = usePreviewLink ? links.previewTestUrl : links.whatsappMessage;
    try {
      await navigator.clipboard.writeText(textToCopy);
      notify(
        usePreviewLink
          ? 'Same-browser preview link copied for testing!'
          : links.isPrivateDevHost
            ? 'WhatsApp invite copied! Open the Shared App Host tab first, then paste in WhatsApp.'
            : 'WhatsApp invite copied ("Java Daily Quiz — All The Best!")! Paste in WhatsApp and tap × on any link preview banner before sending.',
        'success'
      );
    } catch {
      notify(`Share URL: ${links.studentInviteUrl}`, 'info');
    }
  };

  const handleSubmitAnswer = async (optId: string) => {
    if (!resolvedCompId || !activeQ || selectedOptId || revealedAnswer) return;
    setSelectedOptId(optId);
    try {
      const { data } = await api.post(`/competitions/${resolvedCompId}/submit`, {
        questionId: activeQ.question.id,
        selectedOptionId: optId,
      });
      setSubmissionFeedback(
        data.isCorrect
          ? `Correct! +${data.pointsEarned} pts (${data.basePoints} base + ${data.speedBonus} speed bonus)`
          : 'Submitted — 0 pts (incorrect answer)'
      );
    } catch (err) {
      setSubmissionFeedback(extractApiError(err, 'Submission rejected'));
    }
  };

  const handleStartQuiz = async () => {
    if (!resolvedCompId) return;
    try {
      await api.post(`/competitions/${resolvedCompId}/start`);
      await loadSnapshot(resolvedCompId, true);
    } catch (err) {
      notify(extractApiError(err, 'Could not start quiz'), 'error');
    }
  };

  const handleEndQuiz = async () => {
    if (!resolvedCompId) return;
    try {
      await api.post(`/competitions/${resolvedCompId}/end`);
      await loadSnapshot(resolvedCompId, true);
    } catch (err) {
      notify(extractApiError(err, 'Could not end quiz'), 'error');
    }
  };

  const handleGenerateNewQuizLink = async () => {
    if (!resolvedCompId || reattempting) return;
    setReattempting(true);
    try {
      const { data } = await api.post(`/competitions/${resolvedCompId}/rematch`, {
        nickname: nicknameInput.trim() || undefined,
        characterId: selectedCharId,
      });
      if (data.token && data.user) {
        setInMemoryToken(data.token);
        setUser(data.user);
        setSocketToken(data.token);
      }
      confettiFiredRef.current = false;
      winnerSpokenRef.current = false;

      const hostKeyHashVal = await computeHostKeyHash(getHostKeyForRoom(data.roomCode));
      const newLinks = buildInviteLinks(data.id, data.roomCode, data.title || 'Java Quiz', {
        title: data.title,
        topicId: data.topicId,
        difficulty: data.difficulty,
        timerSeconds: data.questionTimerSeconds,
        questionCount: data.totalQuestions,
        hostKeyHash: hostKeyHashVal || undefined,
      });
      if (!newLinks.isPrivateDevHost) {
        navigator.clipboard?.writeText(newLinks.studentInviteUrl).catch(() => {});
        notify(`New quiz created (${data.roomCode}) and student link copied!`, 'success');
      } else {
        notify(`New quiz created (${data.roomCode})! Open the Shared App Host tab to send the new WhatsApp link.`, 'success');
      }
      navigate(`/arena/${data.id}`);
    } catch (err) {
      notify(extractApiError(err, 'Could not generate a new quiz link'), 'error');
    } finally {
      setReattempting(false);
    }
  };

  const handleReplayWinnerVoice = () => {
    if (results.length === 0) return;
    const top = results[0];
    const runner = results[1];
    announceWinner(
      top.nickname || top.fullName,
      top.totalPoints,
      top.accuracyPct,
      runner ? runner.nickname || runner.fullName : undefined,
      true
    );
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1120]" />
      </div>
    );
  }

  if (roomError || !roomInfo) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-5">
        <div className="rounded-2xl border border-rose-300 bg-white shadow-xs dark:shadow-none dark:border-rose-500/30 dark:bg-[#0B1120] p-8 sm:p-10 space-y-4">
          {roomClosedByLink ? (
            <StopCircle className="mx-auto h-11 w-11 text-rose-600 dark:text-rose-400" />
          ) : (
            <Trophy className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400" />
          )}
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {roomClosedByLink ? 'Quiz Ended' : 'Quiz Room Unavailable'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
            {roomError || 'That quiz room link has ended or expired. Ask your teacher for the newly generated quiz link.'}
          </p>
          {!studentLocked && (
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Link
                to="/arena"
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
              >
                Back to BattleZone Lobby
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  const joined = user ? leaderboard.some((e) => e.userId === user.id) : false;
  const participatedInEndedQuiz = Boolean(user && (joined || results.some((r) => r.userId === user.id)));
  const canManageRoom = Boolean(isAdmin || (user && hostUserId && user.id === hostUserId));
  const hideSiteChrome = Boolean(studentLocked && !isAdmin);
  const champion = results[0];
  const isChampionUser = Boolean(champion && user && user.id === champion.userId);
  const canAccessWinnerCertificate = Boolean(champion && (isChampionUser || canManageRoom));
  const isDuplicateNickname = Boolean(
    normalizeNick(nicknameInput).length >= 2 &&
      leaderboard.some(
        (entry) =>
          entry.userId !== user?.id &&
          normalizeNick(entry.nickname || entry.fullName || '') === normalizeNick(nicknameInput)
      )
  );
  const inviteLinks = buildInviteLinks(resolvedCompId ?? 0, roomInfo.roomCode ?? '', roomInfo.title ?? 'JavaMastery Quiz', {
    title: roomInfo.title,
    topicId: roomInfo.topicId,
    difficulty: roomInfo.difficulty,
    timerSeconds: roomInfo.questionTimerSeconds,
    questionCount: roomInfo.totalQuestions,
    hostKeyHash: hostKeyHash || undefined,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Room Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            {!hideSiteChrome && (
              <>
                <Link to="/arena" className="text-cyan-700 hover:text-cyan-800 dark:text-cyan-400 dark:hover:text-cyan-300">← Lobby</Link>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="font-mono text-slate-900 dark:text-white">{roomInfo.roomCode}</span>
            <span aria-hidden="true">·</span>
            {/* Real WebSocket live connection telemetry */}
            <span className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${wsConnected ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-amber-500 dark:bg-amber-400'}`} />
              <span>{wsConnected ? 'WebSocket Connected' : 'Reconnecting'}</span>
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{roomInfo.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!hideSiteChrome && status !== 'ENDED' && !inviteLinks.isPrivateDevHost && (
            <button
              type="button"
              onClick={() => handleCopyInviteLink(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-cyan-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-300 dark:hover:border-cyan-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy WhatsApp Invite</span>
            </button>
          )}

          {status !== 'ENDED' && (
            <button
              type="button"
              onClick={() => {
                const next = !voiceEnabled;
                setVoiceEnabled(next);
                if (next) playArenaChime('join');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                voiceEnabled
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-300'
                  : 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{voiceEnabled ? 'Voice Announcer On' : 'Voice Muted'}</span>
            </button>
          )}

          {joined && status !== 'ENDED' && (
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-rose-600 hover:border-rose-400 dark:border-slate-700 dark:bg-slate-900 dark:text-rose-300 dark:hover:border-rose-500/60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Leave Quiz</span>
            </button>
          )}

          {canManageRoom && status === 'UPCOMING' && (
            inviteLinks.isPrivateDevHost && sharedAppLive === true && !showPreviewControls ? (
              <a
                href={inviteLinks.publicHostUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open Shared App to Host &amp; Start</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={handleStartQuiz}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Start Quiz Now</span>
              </button>
            )
          )}

          {canManageRoom && status === 'LIVE' && (
            <button
              type="button"
              onClick={handleEndQuiz}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <StopCircle className="h-3.5 w-3.5" />
              <span>End Quiz</span>
            </button>
          )}

          {status === 'ENDED' && canManageRoom && (
            <button
              type="button"
              disabled={reattempting}
              onClick={handleGenerateNewQuizLink}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>{reattempting ? 'Creating New Quiz...' : 'Generate New Quiz Link'}</span>
            </button>
          )}
        </div>
      </div>

      {/* ENDED — Dedicated Quiz Ended Lock for Non-Participants, Winner View for Participants & Teacher */}
      {status === 'ENDED' ? (
        !canManageRoom && !participatedInEndedQuiz ? (
          <div className="mx-auto max-w-2xl py-8">
            <div className="rounded-2xl border border-rose-300 bg-white shadow-xs dark:shadow-none dark:border-rose-500/30 dark:bg-[#0B1120] p-8 sm:p-10 text-center space-y-5">
              <StopCircle className="mx-auto h-12 w-12 text-rose-600 dark:text-rose-400" />
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-widest text-rose-600 dark:text-rose-400">ROOM CLOSED</p>
                <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Quiz Ended</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                  Your teacher has already ended this quiz. No new students can enter this room. Please ask your teacher for a new invite link to join the next quiz.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#060913] px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                Closed Room: <span className="font-mono text-slate-900 dark:text-white">{roomInfo.roomCode}</span> · {roomInfo.title}
              </div>
              {!hideSiteChrome && (
                <div className="pt-2">
                  <Link
                    to="/arena"
                    className="inline-flex items-center rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    Back to BattleZone Lobby
                  </Link>
                </div>
              )}
            </div>
          </div>
        ) : (
        <div className="space-y-8">
          <div className="rounded-2xl border border-amber-300 bg-white shadow-xs dark:shadow-none dark:border-amber-500/30 dark:bg-[#0B1120] p-6 sm:p-10 text-center space-y-5">
            <div className="mx-auto flex items-center justify-center gap-5">
              {champion && <CharacterAvatar characterId={champion.characterId} size={84} />}
              <div className="h-24 w-24 overflow-hidden rounded-2xl border border-amber-400 bg-slate-100 dark:border-amber-500/40 dark:bg-slate-900">
                <img
                  src={championTrophyImg}
                  alt="BattleZone Champion Golden Trophy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-widest text-amber-700 dark:text-amber-400">QUIZ ENDED · OFFICIAL WINNER ANNOUNCEMENT</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mt-2">
                {champion
                  ? `${champion.nickname || champion.fullName} Wins the Quiz!`
                  : 'Quiz Ended'}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {champion
                  ? `${getFunnyCharacter(champion.characterId).name} finished #1 with ${champion.totalPoints} points and ${champion.accuracyPct}% accuracy.`
                  : 'This quiz has been ended by the teacher.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {canManageRoom ? (
                <button
                  type="button"
                  disabled={reattempting}
                  onClick={handleGenerateNewQuizLink}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>{reattempting ? 'Generating New Quiz Link...' : 'Generate New Quiz Link for Students'}</span>
                </button>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-[#060913] px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <strong className="text-slate-900 dark:text-white">Quiz Ended.</strong> No more entries are accepted for this room—join the next quiz using a new link from your teacher.
                </div>
              )}

              {champion && (
                <button
                  type="button"
                  onClick={handleReplayWinnerVoice}
                  className="inline-flex items-center gap-2 rounded-lg border border-amber-400 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-400/50 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/20 cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Announce Winner Aloud Again</span>
                </button>
              )}
            </div>

            {/* Official Landscape A4 Winner Certificate — Exclusively for the #1 Winner */}
            {champion && (
              <div className="pt-4">
                {canAccessWinnerCertificate ? (
                  <WinnerCertificate
                    winnerName={champion.nickname || champion.fullName}
                    dateText={formatCertificateDate(endedAt)}
                    canDownloadOrPrint={true}
                  />
                ) : (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#060913] px-4 py-3 text-xs text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
                    The Official Winner Certificate has been awarded exclusively to the #1 Champion:{' '}
                    <strong className="text-amber-700 dark:text-amber-300">{champion.nickname || champion.fullName}</strong>.
                  </p>
                )}
              </div>
            )}

            {/* Podium Top 3 */}
            {results.length > 0 && (
              <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
                {results.slice(0, 3).map((w) => {
                  const char = getFunnyCharacter(w.characterId);
                  const displayName = w.nickname || w.fullName;
                  const label = w.rank === 1 ? 'First Place · Champion' : w.rank === 2 ? 'Second Place · Runner Up' : 'Third Place';
                  const accent = w.rank === 1
                    ? 'border-amber-400 bg-amber-50 dark:border-amber-500/50 dark:bg-amber-950/15'
                    : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#060913]';
                  return (
                    <div key={w.userId} className={`rounded-xl border p-5 ${accent}`}>
                      <div className="flex items-center justify-between text-xs mb-3">
                        <span className="font-semibold text-amber-700 dark:text-amber-400">{label}</span>
                        <span className="font-mono text-slate-900 dark:text-white">#{w.rank}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <CharacterAvatar characterId={w.characterId} size={48} />
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white truncate">{displayName}</h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{char.name}</p>
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80 grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                        <div>
                          <span className="text-slate-500 dark:text-slate-400 block">Points</span>
                          <span className="text-cyan-700 dark:text-cyan-400 font-bold">{w.totalPoints}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-slate-400 block">Accuracy</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold">{w.accuracyPct}%</span>
                        </div>
                      </div>
                      {w.rank === 1 && (
                        <p className="mt-3 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                          Exclusive Winner Certificate Recipient
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Complete Participant Rankings */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">Complete Participant Standings</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 pr-4">Rank</th>
                    <th className="py-2.5 pr-4">Player &amp; Character</th>
                    <th className="py-2.5 pr-4 text-right">Correct</th>
                    <th className="py-2.5 pr-4 text-right">Incorrect</th>
                    <th className="py-2.5 pr-4 text-right">Accuracy</th>
                    <th className="py-2.5 pr-4 text-right">Time (ms)</th>
                    <th className="py-2.5 text-right">Total Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70 font-mono tabular-nums">
                  {results.map((r) => {
                    const char = getFunnyCharacter(r.characterId);
                    return (
                      <tr key={r.userId}>
                        <td className="py-3 pr-4 font-bold text-amber-600 dark:text-amber-400">#{r.rank}</td>
                        <td className="py-3 pr-4 font-sans">
                          <div className="flex items-center gap-2.5">
                            <CharacterAvatar characterId={r.characterId} size={32} />
                            <div>
                              <span className="font-semibold text-slate-900 dark:text-white block">{r.nickname || r.fullName}</span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">{char.name}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-right text-emerald-700 dark:text-emerald-400">{r.correctAnswers}</td>
                        <td className="py-3 pr-4 text-right text-rose-600 dark:text-rose-400">{r.incorrectAnswers}</td>
                        <td className="py-3 pr-4 text-right text-slate-700 dark:text-slate-200">{r.accuracyPct}%</td>
                        <td className="py-3 pr-4 text-right text-slate-500 dark:text-slate-400">{r.completionTimeMs}</td>
                        <td className="py-3 text-right font-bold text-cyan-700 dark:text-cyan-400">{r.totalPoints}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        )
      ) : (
        /* UPCOMING OR LIVE SPLIT STAGE */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Stage */}
          <div className="lg:col-span-8 space-y-6">
            {/* Teacher WhatsApp Share & Invite Link Panel */}
            {canManageRoom && !hideSiteChrome && (
              <div className="rounded-2xl border border-violet-300 bg-white shadow-xs dark:shadow-none dark:border-violet-500/40 dark:bg-[#0B1120] p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-violet-700 dark:text-violet-400">
                      {inviteLinks.isPrivateDevHost
                        ? 'STEP 1 · SWITCH TO SHARED APP BEFORE STARTING'
                        : 'TEACHER INVITE PANEL · SEND ON WHATSAPP'}
                    </p>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {inviteLinks.isPrivateDevHost
                        ? 'Open Live Teacher Host Room on Shared App'
                        : 'Invite Students to Enter with Funny Names & Characters'}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!inviteLinks.isPrivateDevHost && (
                      <>
                        <a
                          href={inviteLinks.whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 whitespace-nowrap shrink-0"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Send on WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopyInviteLink(false)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-cyan-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-300 dark:hover:border-cyan-400 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy WhatsApp Invite</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {inviteLinks.isPrivateDevHost && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-950/25 px-4 py-4 text-xs text-amber-900 dark:text-amber-100 space-y-3">
                    {sharedAppLive === false ? (
                      <p className="leading-relaxed">
                        Your Shared App (<code className="font-mono text-amber-700 dark:text-amber-300">ais-pre-...</code>) is currently returning <strong>404 Page not found</strong> because this project has not been <strong>Shared</strong> or <strong>Published</strong> in AI Studio yet. Click <strong>Share</strong> (top-right toolbar in AI Studio) to turn on your Shared App link, then click <strong>Re-check Shared App Link</strong>—or start and test locally using <strong>Copy Same-Server Preview URL</strong>.
                      </p>
                    ) : (
                      <p className="leading-relaxed">
                        <strong>Important:</strong> You are inside the AI Studio Editor Preview (<code className="font-mono text-amber-700 dark:text-amber-300">ais-dev-...</code>), which is a <strong>different server</strong> from the Shared App (<code className="font-mono text-amber-700 dark:text-amber-300">ais-pre-...</code>). Always click <strong>Open Live Teacher Host Room (Shared App)</strong> below, then send the WhatsApp link and click <strong>Start Quiz Now</strong> from that Shared App tab so every student joins and starts on the exact same server.
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2.5">
                      {sharedAppLive === true ? (
                        <a
                          href={inviteLinks.publicHostUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 whitespace-nowrap"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Open Live Teacher Host Room (Shared App) →</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled={checkingSharedApp}
                          onClick={() => checkSharedAppStatus(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60 whitespace-nowrap cursor-pointer"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>{checkingSharedApp ? 'Checking Shared App...' : 'Re-check Shared App Link'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowPreviewControls((v) => !v)}
                        className="rounded-lg border border-amber-400/60 px-3 py-2 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-400/30 dark:text-amber-200 dark:hover:bg-amber-500/15 whitespace-nowrap cursor-pointer"
                      >
                        {showPreviewControls ? 'Hide Local Preview Controls' : 'Test Locally on Preview Only'}
                      </button>
                      {showPreviewControls && (
                        <button
                          type="button"
                          onClick={() => handleCopyInviteLink(true)}
                          className="rounded-lg border border-amber-400 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-400/40 dark:text-amber-200 dark:hover:bg-amber-500/20 whitespace-nowrap cursor-pointer"
                        >
                          Copy Same-Server Preview URL
                        </button>
                      )}
                    </div>
                    {sharedCheckNote && (
                      <p className="text-[11px] font-medium text-amber-800 dark:text-amber-200">{sharedCheckNote}</p>
                    )}
                  </div>
                )}

                <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#060913] px-3.5 py-2.5 space-y-1.5 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <code className="font-mono text-cyan-700 dark:text-cyan-300 break-all">
                      {inviteLinks.isPrivateDevHost && showPreviewControls
                        ? inviteLinks.previewTestUrl
                        : inviteLinks.studentInviteUrl}
                    </code>
                    <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0">Code: <strong className="text-slate-900 dark:text-white">{roomInfo.roomCode}</strong></span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    <strong>Note on WhatsApp “Cookie check” box:</strong> AI Studio’s <code className="text-slate-800 dark:text-slate-300">ais-pre-...</code> preview domain blocks WhatsApp’s link-preview bot with a Google “Cookie check” page before the app loads. Use <strong>Send on WhatsApp</strong> or <strong>Copy WhatsApp Invite</strong> (which starts with <strong>Java Daily Quiz — All The Best!</strong>), and tap the small <strong>×</strong> on WhatsApp’s preview card before hitting Send so the “Cookie check” box doesn’t appear.
                  </p>
                </div>

                {!joined && (
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 pt-1">
                    <span>You are currently hosting &amp; announcing as Teacher.</span>
                    <button
                      type="button"
                      onClick={() => setShowHostJoinForm((v) => !v)}
                      className="text-cyan-700 hover:text-cyan-800 dark:text-cyan-400 dark:hover:text-cyan-300 font-semibold cursor-pointer"
                    >
                      {showHostJoinForm ? 'Hide Student Avatar Form' : 'Also Play Along as a Student →'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Link-Based Fun Nickname + Character Join Card (Always shown to students, optional for teacher host) */}
            {!joined && (!canManageRoom || showHostJoinForm) && (
              <form
                onSubmit={handleFunGuestJoin}
                className="rounded-2xl border border-cyan-300 bg-white shadow-xs dark:shadow-none dark:border-cyan-500/40 dark:bg-[#0B1120] p-6 sm:p-8 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>STUDENT QUIZ ENTRY · NO SIGNUP REQUIRED</span>
                    </p>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-1">
                      Give Yourself a Funny Name &amp; Character
                    </h2>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Your entrance will be announced aloud to everyone
                  </span>
                </div>

                <div>
                  <label htmlFor="arena-nickname-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Funny Nickname (Must Be Unique)</label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      id="arena-nickname-input"
                      name="nickname"
                      type="text"
                      required
                      maxLength={28}
                      value={nicknameInput}
                      onChange={(e) => {
                        nicknameDirtyRef.current = true;
                        setNicknameInput(e.target.value);
                      }}
                      placeholder="e.g. NullPointerNinja or SemicolonBandit"
                      className={`flex-1 rounded-lg border bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none dark:bg-[#060913] dark:text-white dark:placeholder-slate-500 ${
                        isDuplicateNickname
                          ? 'border-rose-500 focus:border-rose-500 dark:focus:border-rose-400'
                          : 'border-slate-300 focus:border-cyan-500 dark:border-slate-700 dark:focus:border-cyan-400'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        nicknameDirtyRef.current = true;
                        setNicknameInput(
                          pickRandomFunnyNickname(leaderboard.map((e) => e.nickname || e.fullName || ''))
                        );
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-4 py-2.5 text-xs font-semibold text-cyan-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-300 dark:hover:border-cyan-400 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Dice5 className="h-4 w-4" />
                      <span>Random Funny Name</span>
                    </button>
                  </div>
                  {isDuplicateNickname && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                      That name is already taken by another student in this quiz room. Please pick a unique name!
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">Choose Your Funny Character</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {FUNNY_CHARACTERS.map((ch) => {
                      const active = selectedCharId === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => setSelectedCharId(ch.id)}
                          className={`flex flex-col items-center text-center gap-2 rounded-xl border p-3 transition-colors cursor-pointer ${
                            active
                              ? 'border-cyan-500 bg-blue-50 text-slate-900 dark:border-cyan-400 dark:bg-blue-600/20 dark:text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#060913] dark:text-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <CharacterAvatar characterId={ch.id} size={48} />
                          <div>
                            <p className="text-xs font-bold">{ch.name}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">{ch.tagline}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={joiningParty || isDuplicateNickname}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>{joiningParty ? 'Announcing Your Entry...' : 'Enter Quiz Room'}</span>
                  </button>
                </div>
              </form>
            )}

            {status === 'UPCOMING' ? (
              <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-8 sm:p-10 text-center space-y-4">
                <Trophy className="mx-auto h-10 w-10 text-cyan-600 dark:text-cyan-400" />
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {canManageRoom ? 'Waiting for Students to Join' : 'Waiting for Teacher to Start'}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
                  {canManageRoom
                    ? inviteLinks.isPrivateDevHost && !showPreviewControls
                      ? `Preview room (${leaderboard.length} joined). WhatsApp students join the Shared App server — click "Open Live Teacher Host Room (Shared App)" above so you see everyone and start on the same server!`
                      : `Students joined so far: ${leaderboard.length}. Share Room Code ${roomInfo.roomCode} or click "Send on WhatsApp" above, then click "Start Quiz Now" when ready.`
                    : roomInfo.hostUserId === 0
                      ? `You're in! Your screen updates automatically as soon as your teacher opens the Shared App host room and clicks Start Quiz Now.`
                      : `You're in! Keep sound on—you'll hear classmates join and leave, and questions will appear automatically as soon as your teacher starts the quiz.`}
                </p>
              </div>
            ) : !activeQ ? (
              <div className="rounded-2xl border border-cyan-300 bg-white shadow-xs dark:shadow-none dark:border-cyan-500/30 dark:bg-[#0B1120] p-8 sm:p-10 text-center space-y-4">
                <Clock className="mx-auto h-10 w-10 text-cyan-600 dark:text-cyan-400 animate-pulse" />
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Quiz Is Live — Syncing Question</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  Connecting to the active question stream now. Your question card will appear in a moment.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <span className="text-xs font-semibold text-cyan-700 dark:text-cyan-400">
                    Question {activeQ.questionIndex} of {activeQ.totalQuestions} · {activeQ.question.difficulty}
                  </span>
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-300 bg-cyan-50 px-3 py-1.5 font-mono text-sm font-bold text-cyan-800 dark:border-cyan-500/40 dark:bg-cyan-950/40 dark:text-cyan-300 tabular-nums">
                    <Clock className="h-4 w-4" />
                    <span>{secondsLeft}s</span>
                  </div>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white">
                  {activeQ.question.prompt}
                </h2>

                {activeQ.question.codeSnippet && (
                  <CodeBlock code={activeQ.question.codeSnippet} language="java" />
                )}

                <div className="space-y-3">
                  {activeQ.question.options.map((opt) => {
                    const isSelected = selectedOptId === opt.id;
                    const isCorrectReveal = revealedAnswer?.correctOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!joined || Boolean(selectedOptId) || Boolean(revealedAnswer)}
                        onClick={() => handleSubmitAnswer(opt.id)}
                        className={`w-full flex items-start gap-3 rounded-xl border p-4 text-left text-sm transition-colors cursor-pointer ${
                          isCorrectReveal
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/50 dark:text-emerald-100'
                            : isSelected
                              ? 'border-cyan-500 bg-blue-50 text-slate-900 dark:border-cyan-400 dark:bg-blue-600/20 dark:text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 dark:border-slate-800 dark:bg-[#060913] dark:text-slate-200 dark:hover:border-slate-600 disabled:cursor-default'
                        }`}
                      >
                        <span className="font-mono text-xs font-bold text-cyan-700 dark:text-cyan-400 mt-0.5">{opt.label}.</span>
                        <span>{opt.text}</span>
                      </button>
                    );
                  })}
                </div>

                {!joined && (
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    Pick a funny nickname &amp; character above to unlock answering!
                  </p>
                )}

                {submissionFeedback && (
                  <div className="rounded-lg border border-slate-200 bg-slate-100 px-4 py-3 text-xs font-medium text-cyan-800 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-200">
                    {submissionFeedback}
                  </div>
                )}

                {revealedAnswer && (
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-100 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Answer Revealed — Next question launching shortly</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300">{revealedAnswer.explanation}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Rail: Live Leaderboard + Voice Announcement Feed */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-5">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-4">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">Live Party Roster</h3>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  <Users className="h-3.5 w-3.5" />
                  {leaderboard.length}
                </span>
              </div>

              {leaderboard.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">Waiting for challengers to pick a funny avatar...</p>
              ) : (
                <div className="space-y-2.5">
                  {leaderboard.map((entry) => {
                    const char = getFunnyCharacter(entry.characterId);
                    const displayName = entry.nickname || entry.fullName;
                    return (
                      <div
                        key={entry.userId}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs ${
                          user?.id === entry.userId
                            ? 'border-cyan-400 bg-blue-50 dark:border-cyan-500/50 dark:bg-blue-600/10'
                            : 'border-slate-200 bg-slate-50 dark:border-slate-800/80 dark:bg-[#060913]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono font-bold text-amber-600 dark:text-amber-400 w-5 tabular-nums">#{entry.rank}</span>
                          <CharacterAvatar characterId={entry.characterId} size={34} />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-white truncate">{displayName}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{char.name}</p>
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0 pl-2">
                          <div className="font-bold text-cyan-700 dark:text-cyan-400">{entry.score}</div>
                          <div className="text-[11px] text-slate-500">{entry.correctCount} correct</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live Audible Join/Leave Announcement Log */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-5">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-3">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Live Announcements</span>
                </h3>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {voiceEnabled ? 'Voice Active' : 'Muted'}
                </span>
              </div>

              {announcements.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Entrances and exits will be announced here and spoken aloud as students join or leave.
                </p>
              ) : (
                <ul className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {announcements.map((a) => (
                    <li
                      key={a.id}
                      className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs ${
                        a.kind === 'join'
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/20 dark:text-emerald-200'
                          : a.kind === 'leave'
                            ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/20 dark:text-rose-200'
                            : a.kind === 'winner'
                              ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-200'
                              : 'border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-500/30 dark:bg-cyan-950/20 dark:text-cyan-200'
                      }`}
                    >
                      {a.characterId && <CharacterAvatar characterId={a.characterId} size={24} />}
                      <span className="flex-1">{a.text}</span>
                      <span className="font-mono text-[10px] opacity-60 shrink-0">{a.timestamp}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
