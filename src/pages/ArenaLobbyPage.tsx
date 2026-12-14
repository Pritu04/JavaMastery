import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Copy,
  Dice5,
  KeyRound,
  PlusCircle,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { CompetitionSummary } from '../types/domain';
import { api, ensureArray, extractApiError, setInMemoryToken } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ALL_TOPICS } from '../data/curriculum';
import {
  CharacterAvatar,
  FUNNY_CHARACTERS,
  pickRandomFunnyNickname,
} from '../components/FunnyCharacters';
import { playArenaChime } from '../services/announcer';
import { buildInviteLinks, computeHostKeyHash, getHostKeyForRoom } from '../utils/inviteLink';
import { MobileSheetModal, useIsMobileViewport } from '../components/MobileSheetModal';
import promoBattlezoneImg from '../assets/images/promo_battlezone_arena_1796191730698.jpg';

export function ArenaLobbyPage() {
  const [competitions, setCompetitions] = useState<CompetitionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [roomCode, setRoomCode] = useState('');

  // Host a Fun Quiz Party Drawer
  const [showHostDrawer, setShowHostDrawer] = useState(false);
  const [partyTitle, setPartyTitle] = useState('Java Daily Quiz — All The Best!');
  const [partyTopicId, setPartyTopicId] = useState('core-java-1');
  const [partyDifficulty, setPartyDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD'>('MEDIUM');
  const [partyTimer, setPartyTimer] = useState(18);
  const [partyQCount, setPartyQCount] = useState(5);
  const [hostNickname, setHostNickname] = useState(() => pickRandomFunnyNickname());
  const [hostCharacterId, setHostCharacterId] = useState(FUNNY_CHARACTERS[0].id);
  const [hostPlays, setHostPlays] = useState(false);
  const [creatingParty, setCreatingParty] = useState(false);
  const [reattemptingId, setReattemptingId] = useState<number | null>(null);
  const isMobile = useIsMobileViewport(1024);

  const { user, setUser, isAdmin, notify } = useAuth();
  const navigate = useNavigate();

  const loadCompetitions = async (isRetry = false) => {
    try {
      const { data } = await api.get<CompetitionSummary[]>('/competitions');
      const list = ensureArray<CompetitionSummary>(data);
      if (list.length === 0 && !Array.isArray(data) && !isRetry) {
        window.setTimeout(() => loadCompetitions(true), 1200);
        return;
      }
      setCompetitions(list);
    } catch (err) {
      if (!isRetry) {
        window.setTimeout(() => loadCompetitions(true), 1200);
      } else {
        notify(extractApiError(err, 'Unable to load competitions'), 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompetitions();
  }, []);

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = roomCode.trim();
    if (!raw) return;

    // Support pasting full invite URLs like https://.../arena/4 or /arena/join/JM-CORE01
    const arenaIdMatch = raw.match(/\/arena\/(\d+)(?:[/?#]|$)/i);
    if (arenaIdMatch) {
      navigate(`/arena/${arenaIdMatch[1]}`);
      return;
    }

    const joinCodeMatch = raw.match(/\/arena\/join\/([A-Za-z0-9_-]+)/i);
    const cleaned = (joinCodeMatch ? joinCodeMatch[1] : raw).toUpperCase();

    if (/^\d+$/.test(cleaned)) {
      navigate(`/arena/${cleaned}`);
      return;
    }

    try {
      const { data } = await api.get(`/competitions/by-code/${encodeURIComponent(cleaned)}`);
      navigate(`/arena/${data.id}`);
    } catch (err) {
      notify(extractApiError(err, 'Room code not found'), 'error');
    }
  };

  const handleCopyInviteLink = async (comp: CompetitionSummary) => {
    const hostKeyHash = await computeHostKeyHash(getHostKeyForRoom(comp.roomCode));
    const links = buildInviteLinks(comp.id, comp.roomCode, comp.title, {
      title: comp.title,
      topicId: comp.topicId,
      difficulty: comp.difficulty,
      timerSeconds: comp.questionTimerSeconds,
      questionCount: comp.totalQuestions,
      hostKeyHash: hostKeyHash || undefined,
    });
    try {
      await navigator.clipboard.writeText(links.whatsappMessage);
      notify(
        links.isPrivateDevHost
          ? `WhatsApp invite copied (${comp.roomCode}). Open the Shared App Host tab inside the room before starting so WhatsApp students connect.`
          : `WhatsApp invite message copied for "${comp.title}"! Paste it directly in WhatsApp.`,
        'success'
      );
    } catch {
      notify(`Share this link: ${links.studentInviteUrl}`, 'info');
    }
  };

  const handleCreateParty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (partyTitle.trim().length < 3) {
      notify('Enter a quiz party title (at least 3 characters)', 'error');
      return;
    }
    setCreatingParty(true);
    try {
      const { data } = await api.post('/competitions/party', {
        title: partyTitle.trim(),
        topicId: partyTopicId,
        difficulty: partyDifficulty,
        questionTimerSeconds: partyTimer,
        questionCount: partyQCount,
        hostNickname: hostNickname.trim() || user?.fullName || 'TeacherHost',
        hostCharacterId,
        hostPlays,
      });

      if (data.token && data.user) {
        setInMemoryToken(data.token);
        setUser(data.user);
      }

      playArenaChime('join');
      const hostKeyHash = await computeHostKeyHash(getHostKeyForRoom(data.roomCode));
      const links = buildInviteLinks(data.id, data.roomCode, partyTitle.trim(), {
        title: partyTitle.trim(),
        topicId: partyTopicId,
        difficulty: partyDifficulty,
        timerSeconds: partyTimer,
        questionCount: partyQCount,
        hostKeyHash: hostKeyHash || undefined,
      });
      if (!links.isPrivateDevHost) {
        navigator.clipboard?.writeText(links.whatsappMessage).catch(() => {});
        notify(`Quiz Room ready! WhatsApp invite message copied (${data.roomCode}).`, 'success');
      } else {
        notify(`Quiz Room ready (${data.roomCode})! Click "Open Live Teacher Host Room (Shared App)" on the next screen first.`, 'success');
      }
      navigate(`/arena/${data.id}`);
    } catch (err) {
      notify(extractApiError(err, 'Could not create quiz party'), 'error');
    } finally {
      setCreatingParty(false);
    }
  };

  const handleGenerateNewQuizLink = async (comp: CompetitionSummary) => {
    if (reattemptingId !== null) return;
    setReattemptingId(comp.id);
    try {
      const { data } = await api.post(`/competitions/${comp.id}/rematch`, {
        nickname: hostNickname.trim() || user?.fullName || undefined,
        characterId: hostCharacterId,
      });
      notify(`New quiz room created (${data.roomCode})! Share the new link with students.`, 'success');
      navigate(`/arena/${data.id}`);
    } catch (err) {
      notify(extractApiError(err, 'Could not generate a new quiz link'), 'error');
    } finally {
      setReattemptingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      {/* Arena Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-white/10 dark:bg-[#0D111A]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <p className="text-xs font-medium text-lime-700 dark:text-lime-400 mb-2">BattleZone · Live Quiz Arena</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight text-balance">
              Share a quiz link, pick a funny avatar, battle live
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Anyone can join directly via your invite link—choose a funny nickname and character, hear live voice announcements as players join or leave, and crown the champion aloud.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setShowHostDrawer((v) => !v)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-lime-500 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:hover:bg-lime-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PlusCircle className="h-4 w-4" />
                <span>{showHostDrawer ? 'Close Quiz Builder' : 'Host a Quiz (Teacher)'}</span>
              </button>

              {/* Join by Room Code */}
              <form onSubmit={handleJoinByCode} className="flex flex-1 min-w-0 sm:min-w-[260px] max-w-md gap-2">
                <div className="relative flex-1">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="arena-room-code-input"
                    name="roomCode"
                    aria-label="Room Code"
                    type="text"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    placeholder="Room Code (e.g. JM-CORE01)"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 py-2.5 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-lime-600 focus:outline-none dark:border-white/15 dark:bg-[#07090E] dark:text-white dark:placeholder-slate-500 dark:focus:border-lime-400"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg border border-slate-300 bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-900 hover:border-lime-600 dark:border-white/15 dark:bg-[#07090E] dark:text-white dark:hover:border-lime-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Link
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[220px]">
            <img
              src={promoBattlezoneImg}
              alt="BattleZone Coding Arena Stage"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/40 to-transparent dark:from-[#0D111A] dark:via-[#0D111A]/40 dark:to-transparent" />
          </div>
        </div>
      </div>

      {/* Host a Fun Quiz Party Drawer (Desktop Inline) */}
      {showHostDrawer && !isMobile && (
        <form
          onSubmit={handleCreateParty}
          className="rounded-2xl border border-violet-300 bg-white shadow-xs dark:shadow-none dark:border-violet-500/40 dark:bg-[#0B1120] p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs font-semibold text-violet-700 dark:text-violet-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                <span>INSTANT SHAREABLE QUIZ LINK</span>
              </p>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-1">
                Create a Fun Multiplayer Quiz Party
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Creates a live room and copies the invite link so every student can join with a funny name and avatar.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHostDrawer(false)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              aria-label="Close party builder"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <label htmlFor="party-title-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Quiz Party Title</label>
              <input
                id="party-title-input"
                name="partyTitle"
                type="text"
                required
                value={partyTitle}
                onChange={(e) => setPartyTitle(e.target.value)}
                placeholder="e.g. Core Java Pizza Friday Showdown"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:focus:border-cyan-400"
              />
            </div>

            <div>
              <label htmlFor="party-topic-select" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Curriculum Topic</label>
              <select
                id="party-topic-select"
                name="partyTopicId"
                value={partyTopicId}
                onChange={(e) => setPartyTopicId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:focus:border-cyan-400"
              >
                {ALL_TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.courseSlug})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="party-questions-select" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Questions</label>
                <select
                  id="party-questions-select"
                  name="partyQuestionCount"
                  value={partyQCount}
                  onChange={(e) => setPartyQCount(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:focus:border-cyan-400"
                >
                  {[3, 5, 7, 10].map((n) => (
                    <option key={n} value={n}>{n} Qs</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="party-timer-select" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Timer</label>
                <select
                  id="party-timer-select"
                  name="partyTimer"
                  value={partyTimer}
                  onChange={(e) => setPartyTimer(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:focus:border-cyan-400"
                >
                  {[12, 15, 18, 25, 30].map((s) => (
                    <option key={s} value={s}>{s}s/Q</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
            <div className="lg:col-span-5 space-y-3">
              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Host Role</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setHostPlays(false)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                      !hostPlays
                        ? 'border-cyan-500 bg-cyan-50 text-cyan-800 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-200'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-[#060913] dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    Teacher Host (Watch &amp; Control)
                  </button>
                  <button
                    type="button"
                    onClick={() => setHostPlays(true)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                      hostPlays
                        ? 'border-cyan-500 bg-cyan-50 text-cyan-800 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-200'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-[#060913] dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    Play Along Too
                  </button>
                </div>
              </div>

              {hostPlays && (
                <div>
                  <label htmlFor="host-nickname-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Your Funny Host Nickname</label>
                  <div className="flex gap-2">
                    <input
                      id="host-nickname-input"
                      name="hostNickname"
                      type="text"
                      value={hostNickname}
                      onChange={(e) => setHostNickname(e.target.value)}
                      maxLength={28}
                      placeholder="Pick a funny nickname"
                      className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={() => setHostNickname(pickRandomFunnyNickname())}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-xs font-medium text-cyan-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-300 dark:hover:border-cyan-400 whitespace-nowrap shrink-0 cursor-pointer"
                      title="Generate random funny nickname"
                    >
                      <Dice5 className="h-4 w-4" />
                      <span>Random</span>
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Difficulty</label>
                <div className="flex gap-2">
                  {(['EASY', 'MEDIUM', 'HARD'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setPartyDifficulty(lvl)}
                      className={`flex-1 rounded-lg border py-2 text-xs font-semibold cursor-pointer ${
                        partyDifficulty === lvl
                          ? 'border-cyan-500 bg-cyan-50 text-cyan-800 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-200'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-[#060913] dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {hostPlays ? (
              <div className="lg:col-span-7">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">Pick Your Funny Character</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {FUNNY_CHARACTERS.map((ch) => {
                    const selected = hostCharacterId === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setHostCharacterId(ch.id)}
                        className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-cyan-500 bg-blue-50 text-slate-900 dark:border-cyan-400 dark:bg-blue-600/20 dark:text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#060913] dark:text-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <CharacterAvatar characterId={ch.id} size={36} />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{ch.name}</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{ch.tagline}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#060913] p-5 flex flex-col justify-center space-y-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Teacher Host &amp; Announcer Mode</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Students join your WhatsApp invite link, pick funny nicknames &amp; characters, and compete on the live scoreboard while your screen announces entrances, departures, and the final winner aloud.
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="submit"
              disabled={creatingParty}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>{creatingParty ? 'Creating Quiz Room...' : 'Create Quiz & Get WhatsApp Link'}</span>
            </button>
          </div>
        </form>
      )}

      <MobileSheetModal
        open={showHostDrawer && isMobile}
        onClose={() => setShowHostDrawer(false)}
        badge="Instant Shareable Quiz Link"
        title="Create a Fun Multiplayer Quiz Party"
        subtitle="Creates a live room and copies the invite link so students join with a funny avatar."
      >
        <form onSubmit={handleCreateParty} className="space-y-4">
          <div>
            <label htmlFor="mob-party-title-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Quiz Party Title</label>
            <input
              id="mob-party-title-input"
              type="text"
              required
              value={partyTitle}
              onChange={(e) => setPartyTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="mob-party-topic-select" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Curriculum Topic</label>
            <select
              id="mob-party-topic-select"
              value={partyTopicId}
              onChange={(e) => setPartyTopicId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
            >
              {ALL_TOPICS.map((t) => (
                <option key={t.id} value={t.id}>{t.title} ({t.courseSlug})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="mob-party-q" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Questions</label>
              <select
                id="mob-party-q"
                value={partyQCount}
                onChange={(e) => setPartyQCount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
              >
                {[3, 5, 7, 10].map((n) => (
                  <option key={n} value={n}>{n} Qs</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mob-party-timer" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Timer</label>
              <select
                id="mob-party-timer"
                value={partyTimer}
                onChange={(e) => setPartyTimer(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
              >
                {[12, 15, 18, 25, 30].map((s) => (
                  <option key={s} value={s}>{s}s/Q</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mob-party-diff" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Level</label>
              <select
                id="mob-party-diff"
                value={partyDifficulty}
                onChange={(e) => setPartyDifficulty(e.target.value as 'EASY' | 'MEDIUM' | 'HARD')}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
              >
                {(['EASY', 'MEDIUM', 'HARD'] as const).map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setHostPlays(false)}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                !hostPlays
                  ? 'border-cyan-500 bg-cyan-50 text-cyan-800 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-[#060913] dark:text-slate-400'
              }`}
            >
              Teacher Host
            </button>
            <button
              type="button"
              onClick={() => setHostPlays(true)}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                hostPlays
                  ? 'border-cyan-500 bg-cyan-50 text-cyan-800 dark:border-cyan-400 dark:bg-cyan-950/50 dark:text-cyan-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-[#060913] dark:text-slate-400'
              }`}
            >
              Play Along Too
            </button>
          </div>
          <button
            type="submit"
            disabled={creatingParty}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>{creatingParty ? 'Creating Quiz Room...' : 'Create Quiz & Get WhatsApp Link'}</span>
          </button>
        </form>
      </MobileSheetModal>

      {/* Rules & Host Shortcut */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#080C18] p-5 text-xs text-slate-600 dark:text-slate-300">
        <div>
          <strong className="text-slate-900 dark:text-white block mb-1">Link Join &amp; Funny Avatars</strong>
          No signup friction: open any invite link, pick a hilarious name and character avatar, and enter immediately.
        </div>
        <div>
          <strong className="text-slate-900 dark:text-white block mb-1">Live Voice Announcements</strong>
          Hear everyone's name announced when they join or leave the quiz—and hear the final winner crowned aloud.
        </div>
        <div className="flex flex-col justify-between items-start md:items-end">
          <span className="text-slate-500 dark:text-slate-400 mb-2">
            {isAdmin ? 'Admin Controls Active' : 'Quiz hosts & admins can launch matches'}
          </span>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 font-semibold text-cyan-700 hover:text-cyan-800 dark:text-cyan-400 dark:hover:text-cyan-300"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>{isAdmin ? 'Manage Platform Competitions →' : 'Open Admin Console →'}</span>
          </Link>
        </div>
      </div>

      {/* Competition List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Active &amp; Upcoming Rooms</h2>
          <button
            type="button"
            onClick={() => loadCompetitions(false)}
            className="text-xs font-medium text-cyan-700 hover:text-cyan-800 dark:text-cyan-400 dark:hover:text-cyan-300 cursor-pointer"
          >
            Refresh Lobby
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1120]" />
            ))}
          </div>
        ) : competitions.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-8 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">No competition rooms loaded yet.</p>
            <button
              type="button"
              onClick={() => loadCompetitions(false)}
              className="rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-xs font-semibold text-cyan-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-300 dark:hover:border-cyan-400 cursor-pointer"
            >
              Retry Loading Rooms
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(Array.isArray(competitions) ? competitions : []).map((comp) => (
              <div
                key={comp.id}
                className="rounded-xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="font-mono text-cyan-700 dark:text-cyan-400">{comp.roomCode}</span>
                    <span
                      className={`font-semibold ${
                        comp.status === 'LIVE'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : comp.status === 'UPCOMING'
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {comp.status}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">{comp.title}</h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {comp.topicCategory} · {comp.difficulty} · {comp.totalQuestions} Questions · {comp.questionTimerSeconds}s/Q
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    <Users className="h-3.5 w-3.5" />
                    {comp.participantCount}/{comp.maxParticipants}
                  </span>

                  <div className="flex items-center gap-2">
                    {comp.status !== 'ENDED' && (
                      <button
                        type="button"
                        onClick={() => handleCopyInviteLink(comp)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-medium text-slate-700 hover:border-cyan-500 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:border-cyan-400 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                        title="Copy WhatsApp invite link for students"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Link</span>
                      </button>
                    )}

                    {comp.status === 'ENDED' ? (
                      <>
                        {(isAdmin || (user && comp.hostUserId === user.id)) ? (
                          <button
                            type="button"
                            disabled={reattemptingId === comp.id}
                            onClick={() => handleGenerateNewQuizLink(comp)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span>{reattemptingId === comp.id ? 'Creating...' : 'New Quiz Link'}</span>
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-rose-600 dark:text-rose-300">Quiz Ended</span>
                        )}
                        <Link
                          to={`/arena/${comp.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:text-slate-200 dark:hover:border-slate-500 whitespace-nowrap shrink-0"
                        >
                          <span>Results</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </>
                    ) : (
                      <Link
                        to={`/arena/${comp.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap shrink-0"
                      >
                        <Swords className="h-3.5 w-3.5" />
                        <span>{comp.status === 'LIVE' ? 'Enter Live' : 'Enter Room'}</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
