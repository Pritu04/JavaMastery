import { useRef, useState } from 'react';
import { Award, Download, Printer } from 'lucide-react';
import { formatCertificateDate } from './WinnerCertificate';

export interface OfficialCertificateProps {
  recipientName: string;
  certificateHeading?: string;
  bannerTitle?: string;
  contextLine?: string;
  programTitle?: string;
  gradeOrScore?: string;
  organizerLine?: string;
  signatureLabel?: string;
  issueDate?: string;
  certificateCode?: string;
  canDownloadOrPrint?: boolean;
}

export function OfficialCertificate({
  recipientName,
  certificateHeading = 'CERTIFICATE OF COMPLETION',
  bannerTitle = 'JAVA MASTERY GRADUATE',
  contextLine = 'for successfully completing required assignments and assessments in',
  programTitle = 'FULL-STACK JAVA & SPRING BOOT PROGRAM',
  gradeOrScore = 'With Distinction · Grade A+',
  organizerLine = 'Issued by JavaMastery Academy',
  signatureLabel = 'Faculty / Program Director',
  issueDate,
  certificateCode,
  canDownloadOrPrint = true,
}: OfficialCertificateProps) {
  const resolvedDateText = issueDate?.trim() ? formatCertificateDate(issueDate) : formatCertificateDate();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [exportingPng, setExportingPng] = useState(false);

  const safeRecipientName = recipientName.trim() || 'JavaMastery Student';
  const nameFontSize =
    safeRecipientName.length > 28
      ? 68
      : safeRecipientName.length > 22
        ? 82
        : safeRecipientName.length > 15
          ? 96
          : 110;

  const safeHeading = certificateHeading.trim().toUpperCase() || 'CERTIFICATE OF COMPLETION';
  const safeBanner = bannerTitle.trim().toUpperCase() || 'JAVA MASTERY GRADUATE';
  const safeContext = contextLine.trim() || 'for successfully completing required assignments and assessments in';
  const safeProgram = programTitle.trim().toUpperCase() || 'FULL-STACK JAVA & SPRING BOOT PROGRAM';
  const safeGrade = gradeOrScore.trim();
  const safeOrganizer = organizerLine.trim() || 'Issued by JavaMastery Academy';
  const safeSignature = signatureLabel.trim() || 'Faculty / Program Director';

  const serifDisplay = `'Playfair Display', 'Cinzel', Georgia, 'Times New Roman', serif`;
  const serifCrest = `'Cinzel', 'Playfair Display', Georgia, 'Times New Roman', serif`;

  const handlePrintPdf = () => {
    window.print();
  };

  const handleDownloadSvg = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '297mm');
    clone.setAttribute('height', '210mm');
    const serialized = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Certificate-${safeRecipientName.replace(/[^a-zA-Z0-9_-]+/g, '_')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadHighResPng = async () => {
    const svgEl = svgRef.current;
    if (!svgEl || exportingPng) return;
    setExportingPng(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      const artworkClone = svgEl.cloneNode(true) as SVGSVGElement;
      artworkClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      artworkClone.setAttribute('width', '3508');
      artworkClone.setAttribute('height', '2480');
      artworkClone.querySelectorAll('[data-canvas-text="true"]').forEach((node) => node.remove());

      const svgString = new XMLSerializer().serializeToString(artworkClone);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to render certificate graphics'));
        img.src = svgUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = 3508;
      canvas.height = 2480;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.drawImage(img, 0, 0, 3508, 2480);
      URL.revokeObjectURL(svgUrl);

      const scaleX = 3508 / 2970;
      const scaleY = 2480 / 2100;
      ctx.save();
      ctx.scale(scaleX, scaleY);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';

      ctx.fillStyle = '#B8891E';
      ctx.font = `700 54px ${serifCrest}`;
      ctx.fillText('</>', 2365, 379);

      ctx.fillStyle = '#1B4793';
      ctx.font = `700 22px ${serifCrest}`;
      ctx.fillText('JAVA', 605, 444);

      ctx.fillStyle = '#0A1E3F';
      ctx.font = `700 42px ${serifCrest}`;
      drawTrackedText(ctx, safeHeading, 1485, 588, 7);

      ctx.fillStyle = '#071731';
      ctx.font = `700 48px ${serifCrest}`;
      drawTrackedText(ctx, safeBanner, 1485, 709, 5);

      ctx.fillStyle = '#2A4066';
      ctx.font = `italic 400 40px ${serifDisplay}`;
      ctx.fillText('This certificate is proudly presented to', 1485, 868);

      ctx.fillStyle = '#091A38';
      ctx.font = `700 ${nameFontSize}px ${serifDisplay}`;
      ctx.fillText(safeRecipientName, 1485, 1022, 2100);

      ctx.fillStyle = '#2A4066';
      ctx.font = `italic 400 38px ${serifDisplay}`;
      ctx.fillText(safeContext, 1485, 1175, 2200);

      ctx.fillStyle = '#0B1E3D';
      ctx.font = `700 54px ${serifCrest}`;
      ctx.fillText(safeProgram, 1485, 1280, 2260);

      if (safeGrade) {
        ctx.fillStyle = '#8A6310';
        ctx.font = `700 34px ${serifDisplay}`;
        ctx.fillText(safeGrade, 1485, 1345, 2000);
      }

      ctx.fillStyle = '#143263';
      ctx.font = `600 36px ${serifDisplay}`;
      ctx.fillText(safeOrganizer, 1485, 1425, 2100);

      ctx.fillStyle = '#7D5C12';
      ctx.font = `600 32px ${serifDisplay}`;
      ctx.fillText(`Date: ${resolvedDateText}`, 1485, 1490);

      if (certificateCode) {
        ctx.fillStyle = '#475569';
        ctx.font = `600 22px monospace`;
        ctx.fillText(`Credential ID: ${certificateCode}`, 1485, 1824);
      }

      ctx.fillStyle = '#091B3A';
      ctx.font = `700 20px ${serifCrest}`;
      ctx.fillText('OFFICIAL', 555, 1720);
      ctx.fillStyle = '#8A6310';
      ctx.font = `700 22px ${serifCrest}`;
      ctx.fillText('VERIFIED', 555, 1753);
      ctx.fillStyle = '#1B4793';
      ctx.font = `700 18px ${serifCrest}`;
      ctx.fillText('JAVA', 555, 1782);

      ctx.fillStyle = '#0A1E3F';
      ctx.font = `600 32px ${serifDisplay}`;
      ctx.fillText(safeSignature, 2375, 1824, 520);

      ctx.restore();

      const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
      if (!pngBlob) throw new Error('PNG generation failed');
      const pngUrl = URL.createObjectURL(pngBlob);
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `Certificate-${safeRecipientName.replace(/[^a-zA-Z0-9_-]+/g, '_')}-300DPI.png`;
      a.click();
      URL.revokeObjectURL(pngUrl);
    } catch {
      handleDownloadSvg();
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <div className="space-y-4">
      {canDownloadOrPrint && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-3 dark:border-amber-500/30 dark:bg-[#060913] print:hidden">
          <div className="flex items-center gap-2.5 text-left">
            <Award className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                Official Certificate · {safeRecipientName}
                {certificateCode ? ` (${certificateCode})` : ''}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Landscape A4 (297 × 210 mm) · 300 DPI Print-Ready Edition
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save A4 PDF</span>
            </button>
            <button
              type="button"
              disabled={exportingPng}
              onClick={handleDownloadHighResPng}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-400/50 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/20 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exportingPng ? 'Rendering 300 DPI...' : 'Download PNG (300 DPI)'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-cyan-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>SVG</span>
            </button>
          </div>
        </div>
      )}

      <div
        id="printable-winner-certificate"
        className="mx-auto w-full max-w-5xl overflow-hidden rounded-xl border border-amber-500/40 bg-[#FAF7F0] shadow-2xl"
      >
        <div className="aspect-[297/210] w-full">
          <svg
            ref={svgRef}
            viewBox="0 0 2970 2100"
            className="h-full w-full block"
            role="img"
            aria-label={`${safeHeading} presented to ${safeRecipientName}`}
          >
            <defs>
              <linearGradient id="ocCertGoldH" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9C7315" />
                <stop offset="22%" stopColor="#E6C767" />
                <stop offset="48%" stopColor="#FFF0B8" />
                <stop offset="72%" stopColor="#D4AF37" />
                <stop offset="100%" stopColor="#8E6510" />
              </linearGradient>

              <linearGradient id="ocCertGoldDiag" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F8E7A6" />
                <stop offset="35%" stopColor="#D4AF37" />
                <stop offset="68%" stopColor="#A67C1B" />
                <stop offset="100%" stopColor="#F4DE95" />
              </linearGradient>

              <linearGradient id="ocCertGoldBanner" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#B98D22" />
                <stop offset="28%" stopColor="#EBD078" />
                <stop offset="50%" stopColor="#FAF0C3" />
                <stop offset="75%" stopColor="#D4AF37" />
                <stop offset="100%" stopColor="#9D7214" />
              </linearGradient>

              <linearGradient id="ocCertNavyFrame" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#071630" />
                <stop offset="50%" stopColor="#0E2752" />
                <stop offset="100%" stopColor="#061329" />
              </linearGradient>

              <linearGradient id="ocCertRoyalBlue" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#173D82" />
                <stop offset="50%" stopColor="#2457B3" />
                <stop offset="100%" stopColor="#173D82" />
              </linearGradient>

              <radialGradient id="ocCertIvoryBg" cx="50%" cy="46%" r="65%">
                <stop offset="0%" stopColor="#FFFDF9" />
                <stop offset="72%" stopColor="#FAF5E9" />
                <stop offset="100%" stopColor="#F2E8D2" />
              </radialGradient>

              <g id="ocFloralCornerOrnament">
                <path
                  d="M0,0 L215,0 C175,26 142,32 108,32 C58,32 32,58 32,108 C32,142 26,175 0,215 Z"
                  fill="url(#ocCertGoldDiag)"
                  opacity="0.22"
                />
                <path d="M6,6 L195,6 M6,6 L6,195" stroke="url(#ocCertGoldDiag)" strokeWidth="7" strokeLinecap="round" />
                <circle cx="48" cy="48" r="18" fill="url(#ocCertGoldBanner)" stroke="#7D5A0D" strokeWidth="2.5" />
                <circle cx="48" cy="48" r="8" fill="#0B1E3D" />
                <path
                  d="M72,30 C112,12 150,26 176,46 C152,58 122,52 102,38 C128,68 175,66 218,32"
                  fill="none"
                  stroke="url(#ocCertGoldDiag)"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path d="M126,28 C142,10 166,14 176,28 C158,36 140,36 126,28 Z" fill="url(#ocCertGoldBanner)" />
                <path d="M188,26 C204,12 224,18 232,30 C215,36 200,34 188,26 Z" fill="url(#ocCertGoldDiag)" />
                <path
                  d="M30,72 C12,112 26,150 46,176 C58,152 52,122 38,102 C68,128 66,175 32,218"
                  fill="none"
                  stroke="url(#ocCertGoldDiag)"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path d="M28,126 C10,142 14,166 28,176 C36,158 36,140 28,126 Z" fill="url(#ocCertGoldBanner)" />
                <path d="M26,188 C12,204 18,224 30,232 C36,215 34,200 26,188 Z" fill="url(#ocCertGoldDiag)" />
                <path
                  d="M66,66 Q104,78 122,122 Q78,104 66,66 Z"
                  fill="url(#ocCertGoldBanner)"
                  stroke="#8A6412"
                  strokeWidth="2"
                />
                <circle cx="136" cy="136" r="5" fill="#1B4793" />
                <circle cx="242" cy="24" r="4.5" fill="url(#ocCertGoldBanner)" />
                <circle cx="24" cy="242" r="4.5" fill="url(#ocCertGoldBanner)" />
              </g>
            </defs>

            <rect width="2970" height="2100" fill="url(#ocCertNavyFrame)" />
            <polygon points="0,0 440,0 0,440" fill="#16397A" opacity="0.45" />
            <polygon points="2970,0 2530,0 2970,440" fill="#16397A" opacity="0.45" />
            <polygon points="0,2100 440,2100 0,1660" fill="#16397A" opacity="0.45" />
            <polygon points="2970,2100 2530,2100 2970,1660" fill="#16397A" opacity="0.45" />

            <rect x="54" y="54" width="2862" height="1992" fill="none" stroke="url(#ocCertGoldH)" strokeWidth="12" rx="6" />
            <rect x="82" y="82" width="2806" height="1936" fill="none" stroke="url(#ocCertRoyalBlue)" strokeWidth="8" rx="4" />
            <rect x="106" y="106" width="2758" height="1888" fill="url(#ocCertIvoryBg)" rx="4" />
            <rect x="146" y="146" width="2678" height="1808" fill="none" stroke="url(#ocCertGoldH)" strokeWidth="7" rx="2" />
            <rect x="170" y="170" width="2630" height="1760" fill="none" stroke="url(#ocCertGoldDiag)" strokeWidth="2.5" rx="2" />

            <use href="#ocFloralCornerOrnament" transform="translate(182, 182)" />
            <use href="#ocFloralCornerOrnament" transform="translate(2788, 182) scale(-1, 1)" />
            <use href="#ocFloralCornerOrnament" transform="translate(182, 1918) scale(1, -1)" />
            <use href="#ocFloralCornerOrnament" transform="translate(2788, 1918) scale(-1, -1)" />

            <g transform="translate(605, 360)" opacity="0.9">
              <circle cx="0" cy="0" r="98" fill="none" stroke="url(#ocCertGoldDiag)" strokeWidth="2.5" opacity="0.55" />
              <circle cx="0" cy="0" r="88" fill="#0E2752" fillOpacity="0.04" />
              <path
                d="M-16,-34 C-26,-48 -4,-58 -14,-74 M6,-36 C-4,-52 18,-62 8,-78 M26,-32 C18,-46 36,-54 28,-68"
                fill="none"
                stroke="url(#ocCertGoldDiag)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M-36,-22 L34,-22 L26,22 C24,35 12,42 0,42 C-14,42 -26,35 -28,22 Z"
                fill="url(#ocCertGoldBanner)"
                stroke="#7D5A0D"
                strokeWidth="2.5"
              />
              <path d="M32,-14 C52,-14 54,14 30,18" fill="none" stroke="url(#ocCertGoldDiag)" strokeWidth="6" strokeLinecap="round" />
              <ellipse cx="0" cy="48" rx="48" ry="8" fill="#1B4793" opacity="0.85" />
              <ellipse cx="0" cy="46" rx="44" ry="5" fill="url(#ocCertGoldH)" />
              <text
                data-canvas-text="true"
                x="0"
                y="84"
                textAnchor="middle"
                fill="#1B4793"
                fontSize="22"
                fontWeight="700"
                letterSpacing="3"
                style={{ fontFamily: serifCrest }}
              >
                JAVA
              </text>
            </g>

            <g transform="translate(2365, 360)" opacity="0.9">
              <circle cx="0" cy="0" r="98" fill="none" stroke="url(#ocCertGoldDiag)" strokeWidth="2.5" opacity="0.55" />
              <circle cx="0" cy="0" r="88" fill="#0E2752" fillOpacity="0.04" />
              <circle cx="0" cy="0" r="66" fill="none" stroke="#1B4793" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.45" />
              <text
                data-canvas-text="true"
                x="0"
                y="19"
                textAnchor="middle"
                fill="url(#ocCertGoldDiag)"
                stroke="#7D5A0D"
                strokeWidth="1"
                fontSize="54"
                fontWeight="700"
                style={{ fontFamily: serifCrest }}
              >
                &lt;/&gt;
              </text>
            </g>

            <g transform="translate(1485, 330)">
              <g fill="url(#ocCertGoldDiag)" stroke="#7D5A0D" strokeWidth="1.4">
                <path d="M-12,150 C-95,135 -162,72 -166,-18" fill="none" stroke="#8E6510" strokeWidth="4" />
                <ellipse cx="-54" cy="134" rx="22" ry="10" transform="rotate(-24 -54 134)" />
                <ellipse cx="-92" cy="112" rx="22" ry="10" transform="rotate(-38 -92 112)" />
                <ellipse cx="-124" cy="80" rx="22" ry="10" transform="rotate(-52 -124 80)" />
                <ellipse cx="-148" cy="42" rx="21" ry="9.5" transform="rotate(-68 -148 42)" />
                <ellipse cx="-160" cy="0" rx="20" ry="9" transform="rotate(-84 -160 0)" />
                <ellipse cx="-154" cy="-44" rx="18" ry="8.5" transform="rotate(-102 -154 -44)" />
                <ellipse cx="-134" cy="-82" rx="16" ry="8" transform="rotate(-122 -134 -82)" />
              </g>
              <g transform="scale(-1, 1)" fill="url(#ocCertGoldDiag)" stroke="#7D5A0D" strokeWidth="1.4">
                <path d="M-12,150 C-95,135 -162,72 -166,-18" fill="none" stroke="#8E6510" strokeWidth="4" />
                <ellipse cx="-54" cy="134" rx="22" ry="10" transform="rotate(-24 -54 134)" />
                <ellipse cx="-92" cy="112" rx="22" ry="10" transform="rotate(-38 -92 112)" />
                <ellipse cx="-124" cy="80" rx="22" ry="10" transform="rotate(-52 -124 80)" />
                <ellipse cx="-148" cy="42" rx="21" ry="9.5" transform="rotate(-68 -148 42)" />
                <ellipse cx="-160" cy="0" rx="20" ry="9" transform="rotate(-84 -160 0)" />
                <ellipse cx="-154" cy="-44" rx="18" ry="8.5" transform="rotate(-102 -154 -44)" />
                <ellipse cx="-134" cy="-82" rx="16" ry="8" transform="rotate(-122 -134 -82)" />
              </g>
              <polygon
                points="0,-130 7,-110 28,-110 11,-97 17,-77 0,-89 -17,-77 -11,-97 -28,-110 -7,-110"
                fill="url(#ocCertGoldBanner)"
                stroke="#7D5A0D"
                strokeWidth="2"
              />
              <path d="M-66,-56 C-112,-56 -112,18 -56,28" fill="none" stroke="url(#ocCertGoldBanner)" strokeWidth="10" strokeLinecap="round" />
              <path d="M66,-56 C112,-56 112,18 56,28" fill="none" stroke="url(#ocCertGoldBanner)" strokeWidth="10" strokeLinecap="round" />
              <path
                d="M-74,-72 L74,-72 C72,4 44,50 0,58 C-44,50 -72,4 -74,-72 Z"
                fill="url(#ocCertGoldBanner)"
                stroke="#7D5A0D"
                strokeWidth="3"
              />
              <ellipse cx="0" cy="-72" rx="74" ry="12" fill="url(#ocCertGoldH)" stroke="#7D5A0D" strokeWidth="2.5" />
              <rect x="-14" y="56" width="28" height="44" fill="url(#ocCertGoldDiag)" stroke="#7D5A0D" strokeWidth="2" />
              <path d="M-42,100 L42,100 L54,120 L-54,120 Z" fill="url(#ocCertGoldH)" stroke="#7D5A0D" strokeWidth="2.5" />
              <rect x="-64" y="120" width="128" height="22" rx="4" fill="#0B1E3D" stroke="url(#ocCertGoldH)" strokeWidth="3" />
            </g>

            <text
              data-canvas-text="true"
              x="1485"
              y="588"
              textAnchor="middle"
              fill="#0A1E3F"
              fontSize="42"
              fontWeight="700"
              letterSpacing="7"
              style={{ fontFamily: serifCrest }}
            >
              {safeHeading}
            </text>

            <g transform="translate(1485, 690)">
              <polygon points="-565,-26 -645,-26 -608,16 -645,58 -565,58" fill="#8B6310" />
              <polygon points="565,-26 645,-26 608,16 645,58 565,58" fill="#8B6310" />
              <rect
                x="-585"
                y="-54"
                width="1170"
                height="104"
                rx="8"
                fill="url(#ocCertGoldBanner)"
                stroke="#7A560B"
                strokeWidth="3.5"
              />
              <rect
                x="-573"
                y="-42"
                width="1146"
                height="80"
                rx="4"
                fill="none"
                stroke="#FFF7D6"
                strokeWidth="2"
                opacity="0.7"
              />
              <text
                data-canvas-text="true"
                x="0"
                y="18"
                textAnchor="middle"
                fill="#071731"
                fontSize="48"
                fontWeight="700"
                letterSpacing="5"
                style={{ fontFamily: serifCrest }}
              >
                {safeBanner}
              </text>
            </g>

            <text
              data-canvas-text="true"
              x="1485"
              y="868"
              textAnchor="middle"
              fill="#2A4066"
              fontSize="40"
              fontStyle="italic"
              style={{ fontFamily: serifDisplay }}
            >
              This certificate is proudly presented to
            </text>

            <text
              data-canvas-text="true"
              x="1485"
              y="1022"
              textAnchor="middle"
              fill="#091A38"
              fontSize={nameFontSize}
              fontWeight="700"
              style={{ fontFamily: serifDisplay }}
            >
              {safeRecipientName}
            </text>

            <g transform="translate(1485, 1068)">
              <line x1="-680" y1="0" x2="-28" y2="0" stroke="url(#ocCertGoldH)" strokeWidth="4" />
              <line x1="28" y1="0" x2="680" y2="0" stroke="url(#ocCertGoldH)" strokeWidth="4" />
              <polygon points="0,-12 14,0 0,12 -14,0" fill="url(#ocCertGoldBanner)" stroke="#7D5A0D" strokeWidth="2" />
              <circle cx="-680" cy="0" r="4" fill="#9C7315" />
              <circle cx="680" cy="0" r="4" fill="#9C7315" />
            </g>

            <text
              data-canvas-text="true"
              x="1485"
              y="1175"
              textAnchor="middle"
              fill="#2A4066"
              fontSize="38"
              fontStyle="italic"
              style={{ fontFamily: serifDisplay }}
            >
              {safeContext}
            </text>

            <text
              data-canvas-text="true"
              x="1485"
              y="1280"
              textAnchor="middle"
              fill="#0B1E3D"
              fontSize="54"
              fontWeight="700"
              letterSpacing="3"
              style={{ fontFamily: serifCrest }}
            >
              {safeProgram}
            </text>

            {safeGrade && (
              <text
                data-canvas-text="true"
                x="1485"
                y="1345"
                textAnchor="middle"
                fill="#8A6310"
                fontSize="34"
                fontWeight="700"
                style={{ fontFamily: serifDisplay }}
              >
                {safeGrade}
              </text>
            )}

            <text
              data-canvas-text="true"
              x="1485"
              y="1425"
              textAnchor="middle"
              fill="#143263"
              fontSize="36"
              fontWeight="600"
              style={{ fontFamily: serifDisplay }}
            >
              {safeOrganizer}
            </text>

            <text
              data-canvas-text="true"
              x="1485"
              y="1490"
              textAnchor="middle"
              fill="#7D5C12"
              fontSize="32"
              fontWeight="600"
              style={{ fontFamily: serifDisplay }}
            >
              Date: {resolvedDateText}
            </text>

            {certificateCode && (
              <text
                data-canvas-text="true"
                x="1485"
                y="1824"
                textAnchor="middle"
                fill="#475569"
                fontSize="22"
                fontWeight="600"
                style={{ fontFamily: 'monospace' }}
              >
                Credential ID: {certificateCode}
              </text>
            )}

            <g transform="translate(555, 1742)">
              <polygon points="-38,68 -66,158 -24,136 6,162 20,68" fill="#173D82" />
              <polygon points="-14,68 -20,148 16,132 48,158 38,68" fill="#2457B3" />
              <circle cx="0" cy="0" r="88" fill="url(#ocCertGoldBanner)" stroke="#7A560B" strokeWidth="3.5" />
              <circle cx="0" cy="0" r="72" fill="#FAF5E9" stroke="#8E6510" strokeWidth="2.5" />
              <circle cx="0" cy="0" r="62" fill="none" stroke="#1B4793" strokeWidth="1.5" strokeDasharray="5 5" />
              <text
                data-canvas-text="true"
                x="0"
                y="-22"
                textAnchor="middle"
                fill="#091B3A"
                fontSize="20"
                fontWeight="700"
                style={{ fontFamily: serifCrest }}
              >
                OFFICIAL
              </text>
              <text
                data-canvas-text="true"
                x="0"
                y="11"
                textAnchor="middle"
                fill="#8A6310"
                fontSize="22"
                fontWeight="700"
                style={{ fontFamily: serifCrest }}
              >
                VERIFIED
              </text>
              <text
                data-canvas-text="true"
                x="0"
                y="40"
                textAnchor="middle"
                fill="#1B4793"
                fontSize="18"
                fontWeight="700"
                style={{ fontFamily: serifCrest }}
              >
                JAVA
              </text>
            </g>

            <g transform="translate(2375, 1766)">
              <path
                d="M-120,-34 C-96,-64 -76,-14 -48,-40 C-22,-60 -10,-16 14,-38 C42,-58 58,-22 92,-30"
                fill="none"
                stroke="#143263"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.72"
              />
              <line x1="-255" y1="0" x2="255" y2="0" stroke="url(#ocCertGoldH)" strokeWidth="4" />
              <line x1="-255" y1="6" x2="255" y2="6" stroke="#0B1E3D" strokeWidth="1.2" opacity="0.4" />
              <text
                data-canvas-text="true"
                x="0"
                y="58"
                textAnchor="middle"
                fill="#0A1E3F"
                fontSize="32"
                fontWeight="600"
                style={{ fontFamily: serifDisplay }}
              >
                {safeSignature}
              </text>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  trackingPx: number
) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + Math.max(0, chars.length - 1) * trackingPx;
  let cursor = centerX - totalWidth / 2;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + trackingPx;
  }
  ctx.textAlign = prevAlign;
}
