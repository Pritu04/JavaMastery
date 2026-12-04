import { jsPDF } from 'jspdf';
import type {
  DevSpaceProject,
  PlacementInterviewQuestion,
  ProjectInterviewQuestion,
} from '../types/domain';

const PAGE_W = 210; // A4 portrait mm
const PAGE_H = 297;
const MARGIN_X = 16;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const TOP_Y = 22;
const BOTTOM_Y = 278;

function sanitizePdfText(input: string): string {
  // jsPDF standard Helvetica/Courier supports Latin-1; normalize smart punctuation to clean ASCII
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/\u2022/g, '*')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u00B7/g, '|')
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, ' ');
}

function drawPageHeader(doc: jsPDF, title: string, subtitle: string) {
  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, PAGE_W, 16, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(163, 230, 53); // lime-400
  doc.text('JAVAMASTERY PLACEMENT PREP', MARGIN_X, 7.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(sanitizePdfText(`${title}  |  ${subtitle}`), MARGIN_X, 12.5);
}

function applyPageFooters(doc: jsPDF, learnerLabel: string) {
  const pageCount = doc.getNumberOfPages();
  const dateStr = new Date().toISOString().slice(0, 10);
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(MARGIN_X, 284, PAGE_W - MARGIN_X, 284);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText(`Prepared for ${learnerLabel}  |  Generated ${dateStr}  |  JavaMastery Academy`),
      MARGIN_X,
      289.5
    );
    doc.text(`Page ${i} of ${pageCount}`, PAGE_W - MARGIN_X, 289.5, { align: 'right' });
  }
}

function ensureSpace(doc: jsPDF, currentY: number, neededMm: number, headerTitle: string, headerSub: string): number {
  if (currentY + neededMm <= BOTTOM_Y) return currentY;
  doc.addPage();
  drawPageHeader(doc, headerTitle, headerSub);
  return TOP_Y;
}

function writeWrappedParagraph(
  doc: jsPDF,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  headerTitle: string,
  headerSub: string
): number {
  const lines = doc.splitTextToSize(sanitizePdfText(text), maxWidth) as string[];
  let y = startY;
  for (const line of lines) {
    y = ensureSpace(doc, y, lineHeight + 1, headerTitle, headerSub);
    doc.text(line, x, y);
    y += lineHeight;
  }
  return y;
}

export function downloadPlacementInterviewPdf(options: {
  questions: PlacementInterviewQuestion[];
  title: string;
  subtitle: string;
  learnerName?: string;
  filename?: string;
}): void {
  const {
    questions,
    title,
    subtitle,
    learnerName = 'JavaMastery Student',
    filename = 'JavaMastery-Placement-Interview-Guide.pdf',
  } = options;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawPageHeader(doc, title, subtitle);

  let y = TOP_Y;

  // Cover Summary Block
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(title), MARGIN_X + 5, y + 8.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const techCount = questions.filter((q) => q.round === 'TECHNICAL').length;
  const hrCount = questions.filter((q) => q.round === 'HR').length;
  doc.text(
    sanitizePdfText(
      `${questions.length} Placement Questions (${techCount} Technical, ${hrCount} HR Round)  |  Candidate: ${learnerName}`
    ),
    MARGIN_X + 5,
    y + 15.5
  );
  doc.setFontSize(8.5);
  doc.text(sanitizePdfText(subtitle), MARGIN_X + 5, y + 20.5);

  y += 31;

  questions.forEach((q, idx) => {
    y = ensureSpace(doc, y, 28, title, subtitle);

    // Question Meta Line
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    if (q.round === 'HR') {
      doc.setTextColor(3, 105, 161);
    } else {
      doc.setTextColor(21, 128, 61);
    }
    doc.text(
      sanitizePdfText(`Q${idx + 1}  |  ${q.round} ROUND  |  ${q.track}  |  ${q.frequency}`),
      MARGIN_X,
      y
    );
    y += 5;

    // Question Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    y = writeWrappedParagraph(doc, q.question, MARGIN_X, y, CONTENT_W, 5.2, title, subtitle);
    y += 1.5;

    // Model Answer
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    y = writeWrappedParagraph(doc, `Answer: ${q.answer}`, MARGIN_X, y, CONTENT_W, 4.6, title, subtitle);
    y += 1.5;

    // Key Points
    if (q.keyPoints.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(51, 65, 85);
      y = ensureSpace(doc, y, 6, title, subtitle);
      doc.text('Key Placement Points:', MARGIN_X, y);
      y += 4.2;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      for (const kp of q.keyPoints) {
        y = writeWrappedParagraph(doc, `- ${kp}`, MARGIN_X + 3, y, CONTENT_W - 3, 4.2, title, subtitle);
      }
      y += 1.2;
    }

    // Optional Code Snippet
    if (q.codeSnippet) {
      const codeLines = doc.splitTextToSize(sanitizePdfText(q.codeSnippet), CONTENT_W - 8) as string[];
      const boxH = Math.min(80, codeLines.length * 4 + 6);
      y = ensureSpace(doc, y, boxH + 3, title, subtitle);
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(MARGIN_X, y, CONTENT_W, codeLines.length * 3.9 + 5, 1.5, 1.5, 'FD');
      doc.setFont('courier', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      let cy = y + 4.5;
      for (const cl of codeLines) {
        doc.text(cl, MARGIN_X + 4, cy);
        cy += 3.9;
      }
      y = cy + 2.5;
    }

    // Interviewer Intent & Mistake to Avoid
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 118, 110);
    y = writeWrappedParagraph(
      doc,
      `What Interviewer Checks: ${q.interviewerIntent}`,
      MARGIN_X,
      y,
      CONTENT_W,
      4.2,
      title,
      subtitle
    );
    doc.setTextColor(180, 83, 9);
    y = writeWrappedParagraph(
      doc,
      `Mistake to Avoid: ${q.avoidMistake}`,
      MARGIN_X,
      y,
      CONTENT_W,
      4.2,
      title,
      subtitle
    );

    y += 3;
    doc.setDrawColor(226, 232, 240);
    doc.line(MARGIN_X, y, PAGE_W - MARGIN_X, y);
    y += 6;
  });

  applyPageFooters(doc, learnerName);
  doc.save(filename);
}

export function downloadProjectInterviewPdf(options: {
  project: DevSpaceProject;
  questions: ProjectInterviewQuestion[];
  learnerName?: string;
}): void {
  const { project, questions, learnerName = 'JavaMastery Student' } = options;
  const title = `${project.title} - Interview Defense Pack`;
  const subtitle = `${project.techStack.join(' / ')}`;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawPageHeader(doc, title, subtitle);

  let y = TOP_Y;

  // Project Overview Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 28, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(title), MARGIN_X + 5, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const archLines = doc.splitTextToSize(
    sanitizePdfText(`Architecture: ${project.architectureSummary}`),
    CONTENT_W - 10
  ) as string[];
  doc.text(archLines.slice(0, 2), MARGIN_X + 5, y + 14.5);
  doc.setFontSize(8.5);
  doc.text(
    sanitizePdfText(`Candidate: ${learnerName}  |  ${questions.length} Project Verification Questions`),
    MARGIN_X + 5,
    y + 24.5
  );

  y += 35;

  questions.forEach((q, idx) => {
    y = ensureSpace(doc, y, 28, title, subtitle);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(21, 128, 61);
    doc.text(sanitizePdfText(`Project Q${idx + 1}  |  ${q.category.toUpperCase()}`), MARGIN_X, y);
    y += 5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    y = writeWrappedParagraph(doc, q.question, MARGIN_X, y, CONTENT_W, 5.2, title, subtitle);
    y += 1.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    y = writeWrappedParagraph(doc, `Answer: ${q.answer}`, MARGIN_X, y, CONTENT_W, 4.6, title, subtitle);
    y += 1.5;

    doc.setFont('courier', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    y = writeWrappedParagraph(
      doc,
      `Files to Mention: ${q.filesToMention.join(', ')}`,
      MARGIN_X,
      y,
      CONTENT_W,
      4.1,
      title,
      subtitle
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 118, 110);
    y = writeWrappedParagraph(
      doc,
      `What Proves You Built It: ${q.whatProvesYouBuiltIt}`,
      MARGIN_X,
      y,
      CONTENT_W,
      4.2,
      title,
      subtitle
    );

    doc.setTextColor(180, 83, 9);
    y = writeWrappedParagraph(
      doc,
      `Follow-Up Trap to Avoid: ${q.followUpTrap}`,
      MARGIN_X,
      y,
      CONTENT_W,
      4.2,
      title,
      subtitle
    );

    y += 3;
    doc.setDrawColor(226, 232, 240);
    doc.line(MARGIN_X, y, PAGE_W - MARGIN_X, y);
    y += 6;
  });

  applyPageFooters(doc, learnerName);
  doc.save(`${project.slug}-interview-questions.pdf`);
}
