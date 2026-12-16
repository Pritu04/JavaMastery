import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {
  ACHIEVEMENTS,
  ALL_TOPICS,
  LEVEL_THRESHOLDS,
  buildTopicQuizBank,
  type InternalQuizQuestion,
} from '../src/data/curriculum/index.ts';
import { DEVSPACE_PROJECTS } from '../src/data/projects/devspaceProjects.ts';
import { PROGRAMMING_ASSIGNMENTS } from '../src/data/curriculum/practicePrograms.ts';

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function collectFiles(dir: string, baseDir = dir): { relPath: string; absPath: string }[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: { relPath: string; absPath: string }[] = [];
  for (const entry of entries) {
    const absPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(absPath, baseDir));
    } else if (entry.isFile()) {
      const relPath = path.relative(baseDir, absPath).split(path.sep).join('/');
      results.push({ relPath, absPath });
    }
  }
  return results.sort((a, b) => a.relPath.localeCompare(b.relPath));
}

function writeZipArchive(sourceDir: string, outZipPath: string): void {
  const files = collectFiles(sourceDir);
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const raw = fs.readFileSync(file.absPath);
    const compressed = zlib.deflateRawSync(raw);
    const useStore = compressed.length >= raw.length;
    const method = useStore ? 0 : 8;
    const payload = useStore ? raw : compressed;
    const crc = crc32(raw);
    const nameBuf = Buffer.from(file.relPath, 'utf8');

    const localHeader = Buffer.alloc(30 + nameBuf.length);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5421, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);
    nameBuf.copy(localHeader, 30);

    localParts.push(localHeader, payload);

    const centralHeader = Buffer.alloc(46 + nameBuf.length);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    nameBuf.copy(centralHeader, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + payload.length;
  }

  const centralDirSize = centralParts.reduce((sum, b) => sum + b.length, 0);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(files.length, 8);
  endRecord.writeUInt16LE(files.length, 10);
  endRecord.writeUInt32LE(centralDirSize, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  fs.writeFileSync(outZipPath, Buffer.concat([...localParts, ...centralParts, endRecord]));
}

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const phpTemplateDir = path.join(rootDir, 'hostinger-php');
const outDir = path.join(rootDir, 'dist-hostinger');
const outZip = path.join(rootDir, 'dist-hostinger.zip');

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
  assignments: PROGRAMMING_ASSIGNMENTS.map((a) => ({
    id: a.id,
    title: a.title,
    courseSlug: a.courseSlug,
    difficulty: a.difficulty,
    solutionCode: a.solutionCode,
  })),
});

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.cpSync(distDir, outDir, {
  recursive: true,
  filter: (srcPath) => {
    const rel = path.relative(distDir, srcPath).split(path.sep).join('/');
    return rel !== 'assets/aistudio' && !rel.startsWith('assets/aistudio/');
  },
});

fs.copyFileSync(path.join(phpTemplateDir, '.htaccess'), path.join(outDir, '.htaccess'));

const outApiDir = path.join(outDir, 'api');
const outDataDir = path.join(outApiDir, 'data');
fs.mkdirSync(outDataDir, { recursive: true });

fs.copyFileSync(path.join(phpTemplateDir, 'api', 'index.php'), path.join(outApiDir, 'index.php'));
const apiHtaccessSrc = path.join(phpTemplateDir, 'api', '.htaccess');
if (fs.existsSync(apiHtaccessSrc)) {
  fs.copyFileSync(apiHtaccessSrc, path.join(outApiDir, '.htaccess'));
}
fs.copyFileSync(path.join(phpTemplateDir, 'api', 'data', '.htaccess'), path.join(outDataDir, '.htaccess'));
fs.writeFileSync(path.join(outApiDir, 'curriculum-data.json'), curriculumJson, 'utf8');
fs.writeFileSync(path.join(phpTemplateDir, 'api', 'curriculum-data.json'), curriculumJson, 'utf8');

const deployGuide = `JavaMastery — Hostinger PHP Subdomain & Domain Deployment Guide
===================================================================

Option 1: Deploy Both Frontend + PHP API on a Hostinger Subdomain (Recommended)
1. In Hostinger hPanel -> Domains -> Subdomains, create a subdomain (e.g. learn.yourdomain.com).
   Note its Document Root folder (for example: public_html/learn).
2. In Hostinger hPanel -> Advanced -> PHP Configuration, ensure PHP 8.1 / 8.2 / 8.3 is active.
3. Upload all contents inside dist-hostinger/ (or upload dist-hostinger.zip and click Extract)
   directly into that subdomain folder so index.html, .htaccess, hostinger-config.js, assets/,
   and api/ sit at the root of the subdomain folder.
4. Visit https://learn.yourdomain.com/api/health -> should return:
   {"ok":true,"status":"UP","runtime":"php"}
5. Visit https://learn.yourdomain.com/ and register your first Super Admin account!

Option 2: Separate PHP Backend Domain + Frontend Subdomain
1. Upload dist-hostinger/ to your PHP domain/subdomain (e.g. https://api.yourdomain.com).
2. On your frontend domain/subdomain, open hostinger-config.js and set:
   window.__JM_HOSTINGER_CONFIG__ = {
     apiBaseUrl: 'https://api.yourdomain.com',
     appBasePath: ''
   };
3. Optional: Restrict CORS in api/.env with:
   ALLOWED_ORIGINS=https://learn.yourdomain.com

Password Recovery on Hostinger PHP:
- Works 100% inbuilt via Email ID, Mobile Number, Username, optional Recovery PIN,
  and Super Admin Console one-time codes (no SMTP secrets required).
`;
fs.writeFileSync(path.join(outDir, 'HOSTINGER-SUBDOMAIN-DEPLOY.txt'), deployGuide, 'utf8');

writeZipArchive(outDir, outZip);

console.log(
  `Hostinger PHP/HTML bundle ready in dist-hostinger/ and dist-hostinger.zip (${ALL_TOPICS.length} topics, ${Object.keys(quizzesByTopic).length} quiz banks, ${DEVSPACE_PROJECTS.length} projects).`
);
