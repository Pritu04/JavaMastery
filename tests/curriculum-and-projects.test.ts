import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACHIEVEMENTS,
  ALL_TOPICS,
  buildTopicQuizBank,
  COURSES,
  getCourseTopics,
  getTopicBySlugs,
  LEVEL_THRESHOLDS,
} from '../src/data/curriculum/index.ts';
import {
  LOGIC_PROGRAMS,
  PATTERN_PROGRAMS,
  PROGRAMMING_ASSIGNMENTS,
} from '../src/data/curriculum/practicePrograms.ts';
import {
  BATCH_TRACKS,
  DAILY_METHODOLOGY,
  EVALUATION_RUBRIC,
  FINAL_DELIVERABLES,
  INDUSTRY_READY_HABITS,
  INTERNSHIP_OVERVIEW,
  INTERNSHIP_PHASES,
  TRAINER_RECOMMENDATIONS,
} from '../src/data/curriculum/internshipSyllabus.ts';
import { DEVSPACE_PROJECTS } from '../src/data/projects/devspaceProjects.ts';
import { PLACEMENT_INTERVIEW_QUESTIONS } from '../src/data/interview/placementQuestions.ts';
import { buildProjectInterviewQuestions } from '../src/data/interview/projectInterviewQuestions.ts';
import { buildProjectErSchema } from '../src/components/ErDiagramView.tsx';

test('Curriculum courses, topics, levels, achievements, and quizzes are consistent', () => {
  assert.equal(COURSES.length, 4, 'Expected 4 core courses');
  assert.ok(ALL_TOPICS.length >= 120, 'Expected full multi-course curriculum');

  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();

  for (const course of COURSES) {
    const courseTopics = getCourseTopics(course.slug);
    assert.equal(courseTopics.length, course.totalTopics, `Topic count mismatch for ${course.slug}`);
    assert.ok(courseTopics.length > 0, `Course ${course.slug} should have topics`);
  }

  for (const topic of ALL_TOPICS) {
    assert.ok(!seenIds.has(topic.id), `Duplicate topic ID: ${topic.id}`);
    seenIds.add(topic.id);

    const slugKey = `${topic.courseSlug}/${topic.slug}`;
    assert.ok(!seenSlugs.has(slugKey), `Duplicate course/topic slug: ${slugKey}`);
    seenSlugs.add(slugKey);

    assert.equal(getTopicBySlugs(topic.courseSlug, topic.slug)?.id, topic.id);
    assert.ok(topic.xpReward > 0, `Topic ${topic.id} must grant positive XP`);
    assert.ok(topic.beginnerExplanation.trim().length > 10);
    assert.ok(topic.detailedTheory.trim().length > 10);
    assert.ok(topic.codeExample.trim().length > 5);
    assert.ok(topic.expectedOutput.trim().length > 0);

    const quiz = buildTopicQuizBank(topic);
    assert.equal(quiz.length, 5, `Topic ${topic.id} quiz must contain 5 questions`);
    for (const q of quiz) {
      assert.equal(q.options.length, 4);
      const optionIds = new Set(q.options.map((o) => o.id));
      assert.equal(optionIds.size, 4);
      assert.ok(optionIds.has(q.correctOptionId), `Missing correct option for ${q.id}`);
      assert.ok(q.explanation.trim().length > 0);
    }
  }

  // Ascending level thresholds
  for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
    assert.ok(
      LEVEL_THRESHOLDS[i].minXp > LEVEL_THRESHOLDS[i - 1].minXp,
      'LEVEL_THRESHOLDS must strictly increase'
    );
  }
  assert.ok(ACHIEVEMENTS.length >= 8);
});

test('Logic programs, pattern labs, and programming assignments are valid', () => {
  assert.ok(LOGIC_PROGRAMS.length >= 10);
  const logicIds = new Set<string>();
  for (const prog of LOGIC_PROGRAMS) {
    assert.ok(!logicIds.has(prog.id), `Duplicate logic program ID: ${prog.id}`);
    logicIds.add(prog.id);
    assert.ok(prog.code.includes('public static void main'));
    assert.ok(prog.howItWorks.length > 0);
  }

  assert.ok(PATTERN_PROGRAMS.length >= 8);
  const patternIds = new Set<string>();
  for (const pat of PATTERN_PROGRAMS) {
    assert.ok(!patternIds.has(pat.id), `Duplicate pattern ID: ${pat.id}`);
    patternIds.add(pat.id);
    const preview = pat.generatePreview(5);
    const nonEmptyLines = preview.split('\n').filter((l) => l.length > 0);
    assert.ok(nonEmptyLines.length >= 5, `Pattern ${pat.id} preview should render at least 5 rows`);
  }

  assert.ok(PROGRAMMING_ASSIGNMENTS.length >= 25);
  const assignIds = new Set<string>();
  for (const item of PROGRAMMING_ASSIGNMENTS) {
    assert.ok(!assignIds.has(item.id), `Duplicate assignment ID: ${item.id}`);
    assignIds.add(item.id);
    assert.ok(item.solutionCode.trim().length > 10);
    assert.ok(item.stepByStepPlan.length >= 2);
  }
});

test('12-Week Internship syllabus metadata, phases, and rubric are balanced', () => {
  assert.ok(INTERNSHIP_OVERVIEW.techStack.length >= 10);
  assert.equal(BATCH_TRACKS.length, 4);
  assert.ok(INTERNSHIP_PHASES.length >= 5);
  assert.ok(DAILY_METHODOLOGY.length >= 3);
  assert.ok(INDUSTRY_READY_HABITS.length >= 4);
  assert.ok(TRAINER_RECOMMENDATIONS.length >= 3);
  assert.ok(FINAL_DELIVERABLES.length >= 4);

  const totalWeight = EVALUATION_RUBRIC.reduce((sum, item) => sum + item.weightPct, 0);
  assert.equal(totalWeight, 100, 'Evaluation rubric weights must sum to 100%');
});

test('DevSpace 7 projects x 33 steps, ER schemas, and interview Q&A are complete', () => {
  assert.equal(DEVSPACE_PROJECTS.length, 7, 'Expected 7 DevSpace projects');
  const seenSlugs = new Set<string>();

  for (const project of DEVSPACE_PROJECTS) {
    assert.ok(!seenSlugs.has(project.slug), `Duplicate project slug: ${project.slug}`);
    seenSlugs.add(project.slug);
    assert.equal(project.steps.length, 33, `${project.id} must have 33 steps`);
    assert.equal(project.erEntities.length, 3, `${project.id} must expose 3 ER entities`);

    project.steps.forEach((step, idx) => {
      assert.equal(step.stepNumber, idx + 1, `${project.id} step numbering mismatch`);
      assert.ok(step.files.length >= 1, `${project.id} step ${step.stepNumber} needs at least one file`);
      assert.ok(step.expectedOutput.trim().length > 0);
    });

    // Step 11 ER diagram & Step 12 3-table MySQL schema checks
    const step11 = project.steps[10];
    assert.ok(step11.files[0].path.endsWith('.mmd'), `${project.id} Step 11 should provide .mmd ER file`);
    assert.ok(step11.files[0].content.includes('erDiagram'), `${project.id} Step 11 missing erDiagram syntax`);

    const step12 = project.steps[11];
    const fkCount = (step12.files[0].content.match(/FOREIGN KEY/gi) || []).length;
    assert.ok(fkCount >= 2, `${project.id} Step 12 schema should define relational FOREIGN KEY constraints`);

    // Step 20 Exception Handling & Step 26 React CRUD checks
    const step20 = project.steps[19];
    assert.ok(
      step20.files[0].content.includes('DataIntegrityViolationException') &&
        step20.files[0].content.includes('AccessDeniedException'),
      `${project.id} Step 20 missing security/data-integrity handlers`
    );

    const step26 = project.steps[25];
    assert.ok(
      step26.files[0].content.includes('useEffect') && step26.files[0].content.includes('.delete('),
      `${project.id} Step 26 should implement full React CRUD UI`
    );

    // Interactive ER schema builder verification
    const erSchema = buildProjectErSchema(project);
    assert.equal(erSchema.tables.length, 3);
    assert.equal(erSchema.relations.length, 2);
    const tableNames = new Set(erSchema.tables.map((t) => t.name));
    for (const rel of erSchema.relations) {
      assert.ok(tableNames.has(rel.fromTable), `${project.id} ER relation unknown fromTable ${rel.fromTable}`);
      assert.ok(tableNames.has(rel.toTable), `${project.id} ER relation unknown toTable ${rel.toTable}`);
    }

    // Project interview questions verification
    const projectQuestions = buildProjectInterviewQuestions({
      id: project.id,
      title: project.title,
      pkg: 'demo',
      tableName: project.erEntities[1].name,
      entityName: 'Entity',
      endpoint: '/api/items',
      codeLabel: 'referenceCode',
      sampleCode: 'REF-001',
      sampleTitle: 'Sample Item',
      sampleCategory: 'General',
    });
    assert.ok(projectQuestions.length >= 6, `${project.id} should generate comprehensive interview prep questions`);
  }

  // Placement interview prep verification
  const techCount = PLACEMENT_INTERVIEW_QUESTIONS.filter((q) => q.round === 'TECHNICAL').length;
  const hrCount = PLACEMENT_INTERVIEW_QUESTIONS.filter((q) => q.round === 'HR').length;
  assert.ok(techCount >= 20, 'Expected comprehensive technical placement Q&A');
  assert.ok(hrCount >= 8, 'Expected comprehensive HR round Q&A');
});
