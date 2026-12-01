import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Code2, Cpu, Database, Layers, Swords, Terminal, Trophy } from 'lucide-react';
import { COURSES, ALL_TOPICS } from '../data/curriculum';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';

export function LandingPage() {
  return (
    <div className="bg-[#060913] text-slate-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(59,130,246,0.18),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(124,58,237,0.14),transparent_55%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
            {/* Left Dominant Editorial Column */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-xs font-medium tracking-wide text-cyan-400 mb-4">
                JavaMastery Academy · Full-Stack Engineering Platform
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-white leading-[1.08] text-balance">
                STOP SCROLLING. START CODING.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                From Java beginner to full-stack developer. Learn it. Build it. Flex it.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/learn"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Start Your Journey</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/arena"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/90 px-6 py-3 text-sm font-semibold text-slate-100 hover:border-cyan-500/60 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <Swords className="h-4 w-4 text-cyan-400" />
                  <span>Enter Coding Arena</span>
                </Link>
              </div>

              <div className="mt-10 pt-6 border-t border-slate-800/80 grid grid-cols-3 gap-4 max-w-lg">
                <div>
                  <div className="font-mono text-xl font-bold text-white tabular-nums">{ALL_TOPICS.length}</div>
                  <div className="text-xs text-slate-400 mt-0.5">Interactive Chapters</div>
                </div>
                <div>
                  <div className="font-mono text-xl font-bold text-cyan-400 tabular-nums">{DEVSPACE_PROJECTS.length}</div>
                  <div className="text-xs text-slate-400 mt-0.5">Spring + MySQL Apps</div>
                </div>
                <div>
                  <div className="font-mono text-xl font-bold text-violet-400 tabular-nums">Live</div>
                  <div className="text-xs text-slate-400 mt-0.5">WebSocket Arena</div>
                </div>
              </div>
            </motion.div>

            {/* Right Developer Workstation Showcase */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="lg:col-span-6 flex flex-col gap-4"
            >
              <div className="relative flex-1 min-h-[280px] overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120]">
                <img
                  src="/src/assets/images/hero_developer_workspace_1796105551862.jpg"
                  alt="JavaMastery developer workstation running dark-mode IDE and architecture diagrams"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060913]/90 via-[#060913]/25 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 rounded-xl border border-slate-700/70 bg-[#080D1B]/90 backdrop-blur-md p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span className="font-mono text-cyan-400">BattleZoneController.java</span>
                    <span>Spring Boot 3.4 · Java 21</span>
                  </div>
                  <pre className="font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed">
{`@PostMapping("/api/competitions/{id}/submit")
public ResponseEntity<?> scoreAnswer(@AuthenticationPrincipal User user,
        @PathVariable Long id, @Valid @RequestBody SubmitAnswerRequest req) {
    return ResponseEntity.ok(engineService.submitAnswer(user, id, req));
}`}
                  </pre>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Curriculum Bento Grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-cyan-400 mb-2">Curriculum Tracks</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              Four complete tracks from syntax to microservices
            </h2>
          </div>
          <Link to="/learn" className="text-sm font-semibold text-cyan-400 hover:text-cyan-300 whitespace-nowrap shrink-0">
            Browse all {ALL_TOPICS.length} chapters →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12">
          {COURSES.map((course, index) => {
            const spanClass = index === 0 || index === 3 ? 'lg:col-span-7' : 'lg:col-span-5';
            const Icon = index === 0 ? Terminal : index === 1 ? Cpu : index === 2 ? Database : Layers;
            return (
              <Link
                key={course.slug}
                to={`/learn/${course.slug}`}
                className={`${spanClass} group rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 sm:p-8 hover:border-blue-500/50 transition-colors flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between gap-4 mb-4">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>{course.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{course.totalTopics} Chapters</span>
                      <span aria-hidden="true">·</span>
                      <span>Topic Quizzes Included</span>
                    </div>
                    <Icon className="h-5 w-5 text-cyan-400 shrink-0" />
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {course.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    {course.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-sm font-medium text-slate-300 group-hover:text-white">
                  <span>{course.subtitle}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* BattleZone & DevSpace Dual Showcase */}
      <section className="border-y border-slate-800/80 bg-[#080C18]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-stretch">
          {/* BattleZone Card */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120]">
            <div className="relative aspect-video overflow-hidden bg-slate-900">
              <img
                src="/src/assets/images/arena_battlezone_stage_1796105552892.jpg"
                alt="BattleZone multiplayer live coding competition arena"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-transparent to-transparent" />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
              <div>
                <p className="text-xs font-medium text-cyan-400 mb-2">BattleZone · Multiplayer Arena</p>
                <h3 className="font-display text-2xl font-bold text-white">
                  Compete live on synchronized WebSocket timers
                </h3>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                  Join rooms by code, answer Java, SQL, and React challenges before the clock hits zero, earn up to 50 speed-bonus points per question, and claim automated podium certificates.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  to="/arena"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors"
                >
                  <Trophy className="h-4 w-4" />
                  <span>Open Competition Lobby</span>
                </Link>
              </div>
            </div>
          </div>

          {/* DevSpace Card */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120]">
            <div className="relative aspect-video overflow-hidden bg-slate-900">
              <img
                src="/src/assets/images/devspace_architecture_lab_1796105551971.jpg"
                alt="DevSpace full-stack Spring Boot, React, and MySQL architecture diagram"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-transparent to-transparent" />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
              <div>
                <p className="text-xs font-medium text-violet-400 mb-2">DevSpace · 6 Industry Projects</p>
                <h3 className="font-display text-2xl font-bold text-white">
                  Build production React + Spring Boot + MySQL systems
                </h3>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                  Follow 33 guided engineering steps across Student Management, Employee Directory, Online Quiz Engine, E-Commerce, Job Portal, and LMS—with ER schemas, DTOs, JWT security, and Postman tests.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:border-cyan-500/50 transition-colors"
                >
                  <Code2 className="h-4 w-4 text-cyan-400" />
                  <span>Explore DevSpace Workspace</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final Vision Band */}
      <section className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8 text-center">
        <p className="text-xs font-medium tracking-wide text-cyan-400 mb-3">
          LEARN → PRACTICE → COMPETE → BUILD → BECOME INDUSTRY READY
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance">
          Don&apos;t Just Learn Code. Live the Developer Life.
        </h2>
        <p className="mt-4 text-base text-slate-300 max-w-2xl mx-auto">
          Track daily coding streaks, unlock XP ranks from Code Beginner to Coding Legend, discuss architecture with peers, and ship real Spring Boot repositories.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link
            to="/dashboard"
            className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-colors"
          >
            Open Student Dashboard
          </Link>
          <Link
            to="/leaderboard"
            className="rounded-lg border border-slate-700 bg-slate-900 px-6 py-3 text-sm font-semibold text-slate-200 hover:border-slate-500 transition-colors"
          >
            View Hall of Fame
          </Link>
        </div>
      </section>
    </div>
  );
}
