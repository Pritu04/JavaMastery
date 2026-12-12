import fs from 'node:fs';
import path from 'node:path';
import {
  ACHIEVEMENTS,
  ALL_TOPICS,
  LEVEL_THRESHOLDS,
  buildTopicQuizBank,
  type InternalQuizQuestion,
} from '../src/data/curriculum/index.ts';
import { DEVSPACE_PROJECTS } from '../src/data/projects/devspaceProjects.ts';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const phpTemplateDir = path.join(rootDir, 'hostinger-php');
const outDir = path.join(rootDir, 'dist-hostinger');

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('Missing dist/index.html. Run "vite build" before assembling dist-hostinger.');
  process.exit(1);
}

const quizzesByTopic: Record<string, InternalQuizQuestion[]> = {};
for (const topic of ALL_TOPICS) {
  quizzesByTopic[topic.id] = buildTopicQuizBank(topic);
}

const curriculumJson = JSON.stringify({
  topics: ALL_TOPICS,
  achievements: ACHIEVEMENTS,
  levelThresholds: LEVEL_THRESHOLDS,
  projectsCount: DEVSPACE_PROJECTS.length,
  quizzesByTopic,
});

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.cpSync(distDir, outDir, { recursive: true });

fs.copyFileSync(path.join(phpTemplateDir, '.htaccess'), path.join(outDir, '.htaccess'));

const outApiDir = path.join(outDir, 'api');
const outDataDir = path.join(outApiDir, 'data');
fs.mkdirSync(outDataDir, { recursive: true });

fs.copyFileSync(path.join(phpTemplateDir, 'api', 'index.php'), path.join(outApiDir, 'index.php'));
fs.copyFileSync(path.join(phpTemplateDir, 'api', 'data', '.htaccess'), path.join(outDataDir, '.htaccess'));
fs.writeFileSync(path.join(outApiDir, 'curriculum-data.json'), curriculumJson, 'utf8');
fs.writeFileSync(path.join(phpTemplateDir, 'api', 'curriculum-data.json'), curriculumJson, 'utf8');

console.log(
  `Hostinger PHP/HTML bundle ready in dist-hostinger/ (${ALL_TOPICS.length} topics, ${Object.keys(quizzesByTopic).length} quiz banks, ${DEVSPACE_PROJECTS.length} projects).`
);
