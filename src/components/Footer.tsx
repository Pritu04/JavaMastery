import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-100/80 text-slate-600 dark:border-slate-800/80 dark:bg-[#070A12] dark:text-slate-400 transition-colors duration-150">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <span className="font-display text-lg font-bold text-slate-900 dark:text-white">JavaMastery</span>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Code, compete, and ship real Java, Spring Boot, SQL, and React projects built for modern student developers.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Learning Tracks</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/learn/core-java" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">Core Java (35 Chapters)</Link></li>
              <li><Link to="/learn/advanced-java" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">Advanced Java &amp; Spring Boot</Link></li>
              <li><Link to="/learn/sql" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">SQL &amp; MySQL Schema Design</Link></li>
              <li><Link to="/learn/react-js" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">React JS &amp; Integration</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Platform</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/arena" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">BattleZone Coding Arena</Link></li>
              <li><Link to="/projects" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">DevSpace Industry Projects</Link></li>
              <li><Link to="/interview" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">Technical &amp; HR Interview Prep</Link></li>
              <li><Link to="/interview?round=projects" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">Project Defense Q&amp;A + PDF</Link></li>
              <li><Link to="/leaderboard" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">Global Leaderboard &amp; Hall of Fame</Link></li>
              <li><Link to="/community" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">Developer Community</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Account &amp; Tools</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/dashboard" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">User Dashboard</Link></li>
              <li><Link to="/achievements" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">Achievement Vault</Link></li>
              <li><Link to="/admin" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">Admin Console</Link></li>
              <li><Link to="/super-admin" className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors">Super Admin Governance</Link></li>
              <li className="text-xs text-slate-500 pt-1">Spring Boot 3.4 + MySQL 8 source in /backend</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 dark:border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} JavaMastery Academy. Built with React, Spring Boot &amp; MySQL.</p>
          <p>Learn · Practice · Compete · Build · Get Hired</p>
        </div>
      </div>
    </footer>
  );
}
