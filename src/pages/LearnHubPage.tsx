import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { ALL_TOPICS, COURSES } from '../data/curriculum';
import { CourseSlug } from '../types/domain';
import { useAuth } from '../context/AuthContext';

export function LearnHubPage() {
  const { courseSlug } = useParams<{ courseSlug?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const activeCourse: CourseSlug | 'all' =
    courseSlug === 'core-java' || courseSlug === 'advanced-java' || courseSlug === 'sql' || courseSlug === 'react-js'
      ? courseSlug
      : 'all';

  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<'ALL' | 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>('ALL');

  const completedSet = useMemo(() => new Set(user?.completedTopicIds ?? []), [user]);

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_TOPICS.filter((t) => {
      if (activeCourse !== 'all' && t.courseSlug !== activeCourse) return false;
      if (difficulty !== 'ALL' && t.difficulty !== difficulty) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.moduleTitle.toLowerCase().includes(q) ||
        t.introduction.toLowerCase().includes(q)
      );
    });
  }, [activeCourse, difficulty, query]);

  const activeCourseInfo = COURSES.find((c) => c.slug === activeCourse);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <p className="text-xs font-medium text-cyan-400 mb-2">
          Interactive Academy · {ALL_TOPICS.length} Structured Chapters
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
          {activeCourseInfo ? activeCourseInfo.title : 'Complete Full-Stack Curriculum'}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl">
          {activeCourseInfo
            ? activeCourseInfo.description
            : 'Master Core Java, Advanced Java & Spring Boot, MySQL, and React JS with line-by-line code explanations, interview prep, and topic-wise quizzes.'}
        </p>
      </div>

      {/* Course Track Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <button
          type="button"
          onClick={() => navigate('/learn')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeCourse === 'all'
              ? 'bg-blue-600 text-white'
              : 'border border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-600'
          }`}
        >
          All Tracks ({ALL_TOPICS.length})
        </button>
        {COURSES.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => navigate(`/learn/${c.slug}`)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeCourse === c.slug
                ? 'bg-blue-600 text-white'
                : 'border border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-600'
            }`}
          >
            {c.title} ({c.totalTopics})
          </button>
        ))}
      </div>

      {/* Search & Difficulty Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chapters, Spring Boot, Joins, Hooks, Streams..."
            className="w-full rounded-lg border border-slate-800 bg-[#0B1120] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B1120] p-1 overflow-x-auto">
          {(['ALL', 'BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setDifficulty(level)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                difficulty === level ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {level === 'ALL' ? 'All Levels' : level.charAt(0) + level.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Topic Grid */}
      {filteredTopics.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-10 text-center">
          <p className="text-base font-medium text-white">No chapters match your current filters.</p>
          <button
            type="button"
            onClick={() => { setQuery(''); setDifficulty('ALL'); }}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTopics.map((topic) => {
            const done = completedSet.has(topic.id);
            return (
              <Link
                key={topic.id}
                to={`/learn/${topic.courseSlug}/${topic.slug}`}
                className="group rounded-xl border border-slate-800/90 bg-[#0B1120] p-5 hover:border-blue-500/50 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-2">
                    <span className="truncate">
                      Ch. {topic.chapterNumber} · {topic.moduleTitle}
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Done
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-lg font-semibold text-white group-hover:text-cyan-300 transition-colors">
                    {topic.title}
                  </h2>
                  <p className="mt-2 text-xs sm:text-sm text-slate-400 line-clamp-2 leading-relaxed">
                    {topic.introduction}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                  <span className="tabular-nums">
                    {topic.difficulty} · {topic.estimatedMinutes}m · +{topic.xpReward} XP
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
