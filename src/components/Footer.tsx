import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#050811] text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <span className="font-display text-lg font-bold text-white">JavaMastery</span>
            <p className="text-sm leading-relaxed text-slate-400">
              Don&apos;t Just Learn Code. Live the Developer Life. Learn Core Java, Spring Boot, SQL, and React through real projects and live competitions.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Learning Tracks</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/learn/core-java" className="hover:text-cyan-400 transition-colors">Core Java (35 Chapters)</Link></li>
              <li><Link to="/learn/advanced-java" className="hover:text-cyan-400 transition-colors">Advanced Java & Spring Boot</Link></li>
              <li><Link to="/learn/sql" className="hover:text-cyan-400 transition-colors">SQL & MySQL Schema Design</Link></li>
              <li><Link to="/learn/react-js" className="hover:text-cyan-400 transition-colors">React JS & Integration</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Platform</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/arena" className="hover:text-cyan-400 transition-colors">BattleZone Coding Arena</Link></li>
              <li><Link to="/projects" className="hover:text-cyan-400 transition-colors">DevSpace Industry Projects</Link></li>
              <li><Link to="/leaderboard" className="hover:text-cyan-400 transition-colors">Global Leaderboard & Hall of Fame</Link></li>
              <li><Link to="/community" className="hover:text-cyan-400 transition-colors">Developer Community</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Backend & Stack</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/dashboard" className="hover:text-cyan-400 transition-colors">Student Dashboard</Link></li>
              <li><Link to="/achievements" className="hover:text-cyan-400 transition-colors">Achievement Vault</Link></li>
              <li><Link to="/admin" className="hover:text-cyan-400 transition-colors">Admin Console</Link></li>
              <li className="text-xs text-slate-500 pt-1">Spring Boot 3.4 + MySQL 8 project located in /backend</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} JavaMastery Academy. Built with React, Spring Boot &amp; MySQL.</p>
          <p>LEARN → PRACTICE → COMPETE → BUILD → BECOME INDUSTRY READY</p>
        </div>
      </div>
    </footer>
  );
}
