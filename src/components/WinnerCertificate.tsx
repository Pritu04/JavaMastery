import React, { useRef, useState } from 'react';
import { Award, Download, Printer } from 'lucide-react';

interface WinnerCertificateProps {
  winnerName: string;
  dateText?: string;
  canDownloadOrPrint?: boolean;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function formatCertificateDate(input?: string | Date | null): string {
  const parsed = input ? new Date(input) : new Date();
  const safeDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  return safeDate.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function WinnerCertificate({
  winnerName,
  dateText,
  canDownloadOrPrint = false,
}: WinnerCertificateProps) {
  const resolvedDateText = dateText?.trim() || formatCertificateDate();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [exportingPng, setExportingPng] = useState(false);

  const safeWinnerName = winnerName.trim() || 'Quiz Champion';
  const nameFontSize =
    safeWinnerName.length > 26
      ? 72
      : safeWinnerName.length > 20
        ? 86
        : safeWinnerName.length > 14
          ? 100
          : 114;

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
    a.download = `Winner-Certificate-${safeWinnerName.replace(/[^a-zA-Z0-9_-]+/g, '_')}.svg`;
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

      // Render vector artwork without text onto an A4 300-DPI canvas (3508 x 2480),
      // then paint loaded Cinzel & Playfair Display serif typography directly on canvas
      // so exported PNG has true 300-DPI crisp web fonts without external-font canvas loss.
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

      // Coding symbol </> flanking top-right crest
      ctx.fillStyle = '#B8891E';
      ctx.font = `700 54px ${serifCrest}`;
      ctx.fillText('</>', 2365, 379);

      // Subtle Java badge label on left crest
      ctx.fillStyle = '#1B4793';
      ctx.font = `700 22px ${serifCrest}`;
      ctx.fillText('JAVA', 605, 444);

      // Header: CERTIFICATE OF ACHIEVEMENT
      ctx.fillStyle = '#0A1E3F';
      ctx.font = `700 44px ${serifCrest}`;
      drawTrackedText(ctx, 'CERTIFICATE OF ACHIEVEMENT', 1485, 588, 9);

      // Gold Banner Text: WINNER CERTIFICATE
      ctx.fillStyle = '#071731';
      ctx.font = `700 54px ${serifCrest}`;
      drawTrackedText(ctx, 'WINNER CERTIFICATE', 1485, 709, 6);

      // Presentation lead-in
      ctx.fillStyle = '#2A4066';
      ctx.font = `italic 400 42px ${serifDisplay}`;
      ctx.fillText('This certificate is proudly presented to', 1485, 868);

      // Student / Winner Name
      ctx.fillStyle = '#091A38';
      ctx.font = `700 ${nameFontSize}px ${serifDisplay}`;
      ctx.fillText(safeWinnerName, 1485, 1022, 2100);

      // Context line
      ctx.fillStyle = '#2A4066';
      ctx.font = `italic 400 40px ${serifDisplay}`;
      ctx.fillText('for outstanding performance in the', 1485, 1175);

      // Competition Title
      ctx.fillStyle = '#0B1E3D';
      ctx.font = `700 66px ${serifCrest}`;
      drawTrackedText(ctx, 'JAVA QUIZ COMPETITION', 1485, 1288, 4.5);

      // Organizer & Date
      ctx.fillStyle = '#143263';
      ctx.font = `600 40px ${serifDisplay}`;
      ctx.fillText('Organized by Priti Gaikwad', 1485, 1388);

      ctx.fillStyle = '#7D5C12';
      ctx.font = `600 34px ${serifDisplay}`;
      ctx.fillText(`Date: ${resolvedDateText}`, 1485, 1456);

      // Official Seal Text (bottom left)
      ctx.fillStyle = '#091B3A';
      ctx.font = `700 21px ${serifCrest}`;
      ctx.fillText('OFFICIAL', 555, 1720);
      ctx.fillStyle = '#8A6310';
      ctx.font = `700 24px ${serifCrest}`;
      ctx.fillText('WINNER', 555, 1753);
      ctx.fillStyle = '#1B4793';
      ctx.font = `700 18px ${serifCrest}`;
      ctx.fillText('JAVA', 555, 1782);

      // Bottom-right signature label
      ctx.fillStyle = '#0A1E3F';
      ctx.font = `600 34px ${serifDisplay}`;
      ctx.fillText('Organizer Signature', 2375, 1824);

      ctx.restore();

      const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
      if (!pngBlob) throw new Error('PNG generation failed');
      const pngUrl = URL.createObjectURL(pngBlob);
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `Winner-Certificate-${safeWinnerName.replace(/[^a-zA-Z0-9_-]+/g, '_')}-300DPI.png`;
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
                Official Winner Certificate · {safeWinnerName}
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

      {/* Landscape A4 (297 x 210 mm) Print-Ready Certificate Sheet */}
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
            aria-label={`Certificate of Achievement - Winner Certificate presented to ${escapeXml(safeWinnerName)}`}
          >
            <defs>
              {/* Metallic Gold Gradients */}
              <linearGradient id="certGoldH" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9C7315" />
                <stop offset="22%" stopColor="#E6C767" />
                <stop offset="48%" stopColor="#FFF0B8" />
                <stop offset="72%" stopColor="#D4AF37" />
                <stop offset="100%" stopColor="#8E6510" />
              </linearGradient>

              <linearGradient id="certGoldDiag" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F8E7A6" />
                <stop offset="35%" stopColor="#D4AF37" />
                <stop offset="68%" stopColor="#A67C1B" />
                <stop offset="100%" stopColor="#F4DE95" />
              </linearGradient>

              <linearGradient id="certGoldBanner" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#B98D22" />
                <stop offset="28%" stopColor="#EBD078" />
                <stop offset="50%" stopColor="#FAF0C3" />
                <stop offset="75%" stopColor="#D4AF37" />
                <stop offset="100%" stopColor="#9D7214" />
              </linearGradient>

              {/* Navy & Royal Blue Gradients */}
              <linearGradient id="certNavyFrame" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#071630" />
                <stop offset="50%" stopColor="#0E2752" />
                <stop offset="100%" stopColor="#061329" />
              </linearGradient>

              <linearGradient id="certRoyalBlue" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#173D82" />
                <stop offset="50%" stopColor="#2457B3" />
                <stop offset="100%" stopColor="#173D82" />
              </linearGradient>

              {/* Ivory White Parchment Background */}
              <radialGradient id="certIvoryBg" cx="50%" cy="46%" r="65%">
                <stop offset="0%" stopColor="#FFFDF9" />
                <stop offset="72%" stopColor="#FAF5E9" />
                <stop offset="100%" stopColor="#F2E8D2" />
              </radialGradient>

              {/* Decorative Floral Corner Ornament Symbol (Top-Left basis, mirrored 4x) */}
              <g id="floralCornerOrnament">
                {/* Corner filigree bracket */}
                <path
                  d="M0,0 L215,0 C175,26 142,32 108,32 C58,32 32,58 32,108 C32,142 26,175 0,215 Z"
                  fill="url(#certGoldDiag)"
                  opacity="0.22"
                />
                <path
                  d="M6,6 L195,6 M6,6 L6,195"
                  stroke="url(#certGoldDiag)"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                {/* Acanthus corner rosette */}
                <circle cx="48" cy="48" r="18" fill="url(#certGoldBanner)" stroke="#7D5A0D" strokeWidth="2.5" />
                <circle cx="48" cy="48" r="8" fill="#0B1E3D" />
                {/* Upper horizontal floral scroll */}
                <path
                  d="M72,30 C112,12 150,26 176,46 C152,58 122,52 102,38 C128,68 175,66 218,32"
                  fill="none"
                  stroke="url(#certGoldDiag)"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M126,28 C142,10 166,14 176,28 C158,36 140,36 126,28 Z"
                  fill="url(#certGoldBanner)"
                />
                <path
                  d="M188,26 C204,12 224,18 232,30 C215,36 200,34 188,26 Z"
                  fill="url(#certGoldDiag)"
                />
                {/* Left vertical floral scroll */}
                <path
                  d="M30,72 C12,112 26,150 46,176 C58,152 52,122 38,102 C68,128 66,175 32,218"
                  fill="none"
                  stroke="url(#certGoldDiag)"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M28,126 C10,142 14,166 28,176 C36,158 36,140 28,126 Z"
                  fill="url(#certGoldBanner)"
                />
                <path
                  d="M26,188 C12,204 18,224 30,232 C36,215 34,200 26,188 Z"
                  fill="url(#certGoldDiag)"
                />
                {/* Diagonal inner floral bloom */}
                <path
                  d="M66,66 Q104,78 122,122 Q78,104 66,66 Z"
                  fill="url(#certGoldBanner)"
                  stroke="#8A6412"
                  strokeWidth="2"
                />
                <circle cx="136" cy="136" r="5" fill="#1B4793" />
                <circle cx="242" cy="24" r="4.5" fill="url(#certGoldBanner)" />
                <circle cx="24" cy="242" r="4.5" fill="url(#certGoldBanner)" />
              </g>
            </defs>

            {/* Outer Navy Matte Frame */}
            <rect width="2970" height="2100" fill="url(#certNavyFrame)" />

            {/* Subtle Diagonal Royal Blue Framing Corner Facets */}
            <polygon points="0,0 440,0 0,440" fill="#16397A" opacity="0.45" />
            <polygon points="2970,0 2530,0 2970,440" fill="#16397A" opacity="0.45" />
            <polygon points="0,2100 440,2100 0,1660" fill="#16397A" opacity="0.45" />
            <polygon points="2970,2100 2530,2100 2970,1660" fill="#16397A" opacity="0.45" />

            {/* Outer Gold Edge Line */}
            <rect
              x="54"
              y="54"
              width="2862"
              height="1992"
              fill="none"
              stroke="url(#certGoldH)"
              strokeWidth="12"
              rx="6"
            />

            {/* Royal Blue Architectural Mat Band */}
            <rect
              x="82"
              y="82"
              width="2806"
              height="1936"
              fill="none"
              stroke="url(#certRoyalBlue)"
              strokeWidth="8"
              rx="4"
            />

            {/* Ivory White Parchment Sheet */}
            <rect x="106" y="106" width="2758" height="1888" fill="url(#certIvoryBg)" rx="4" />

            {/* Elegant Double-Line Metallic Gold Border Inside Ivory Sheet */}
            <rect
              x="146"
              y="146"
              width="2678"
              height="1808"
              fill="none"
              stroke="url(#certGoldH)"
              strokeWidth="7"
              rx="2"
            />
            <rect
              x="170"
              y="170"
              width="2630"
              height="1760"
              fill="none"
              stroke="url(#certGoldDiag)"
              strokeWidth="2.5"
              rx="2"
            />

            {/* Symmetrical 4-Corner Floral Ornaments */}
            <use href="#floralCornerOrnament" transform="translate(182, 182)" />
            <use href="#floralCornerOrnament" transform="translate(2788, 182) scale(-1, 1)" />
            <use href="#floralCornerOrnament" transform="translate(182, 1918) scale(1, -1)" />
            <use href="#floralCornerOrnament" transform="translate(2788, 1918) scale(-1, -1)" />

            {/* Subtle Java Coffee Cup Crest Emblem (Left Header Balance) */}
            <g transform="translate(605, 360)" opacity="0.9">
              <circle cx="0" cy="0" r="98" fill="none" stroke="url(#certGoldDiag)" strokeWidth="2.5" opacity="0.55" />
              <circle cx="0" cy="0" r="88" fill="#0E2752" fillOpacity="0.04" />
              {/* Steam swirls */}
              <path
                d="M-16,-34 C-26,-48 -4,-58 -14,-74 M6,-36 C-4,-52 18,-62 8,-78 M26,-32 C18,-46 36,-54 28,-68"
                fill="none"
                stroke="url(#certGoldDiag)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              {/* Coffee Cup Body */}
              <path
                d="M-36,-22 L34,-22 L26,22 C24,35 12,42 0,42 C-14,42 -26,35 -28,22 Z"
                fill="url(#certGoldBanner)"
                stroke="#7D5A0D"
                strokeWidth="2.5"
              />
              {/* Cup Handle */}
              <path
                d="M32,-14 C52,-14 54,14 30,18"
                fill="none"
                stroke="url(#certGoldDiag)"
                strokeWidth="6"
                strokeLinecap="round"
              />
              {/* Saucer */}
              <ellipse cx="0" cy="48" rx="48" ry="8" fill="#1B4793" opacity="0.85" />
              <ellipse cx="0" cy="46" rx="44" ry="5" fill="url(#certGoldH)" />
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

            {/* Subtle Golden Coding Symbol Emblem </> (Right Header Balance) */}
            <g transform="translate(2365, 360)" opacity="0.9">
              <circle cx="0" cy="0" r="98" fill="none" stroke="url(#certGoldDiag)" strokeWidth="2.5" opacity="0.55" />
              <circle cx="0" cy="0" r="88" fill="#0E2752" fillOpacity="0.04" />
              <circle cx="0" cy="0" r="66" fill="none" stroke="#1B4793" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.45" />
              <text
                data-canvas-text="true"
                x="0"
                y="19"
                textAnchor="middle"
                fill="url(#certGoldDiag)"
                stroke="#7D5A0D"
                strokeWidth="1"
                fontSize="54"
                fontWeight="700"
                style={{ fontFamily: serifCrest }}
              >
                &lt;/&gt;
              </text>
            </g>

            {/* Top Center Golden Trophy & Laurel Wreath */}
            <g transform="translate(1485, 330)">
              {/* Laurel Wreath Left Arc */}
              <g fill="url(#certGoldDiag)" stroke="#7D5A0D" strokeWidth="1.4">
                <path d="M-12,150 C-95,135 -162,72 -166,-18" fill="none" stroke="#8E6510" strokeWidth="4" />
                <ellipse cx="-54" cy="134" rx="22" ry="10" transform="rotate(-24 -54 134)" />
                <ellipse cx="-92" cy="112" rx="22" ry="10" transform="rotate(-38 -92 112)" />
                <ellipse cx="-124" cy="80" rx="22" ry="10" transform="rotate(-52 -124 80)" />
                <ellipse cx="-148" cy="42" rx="21" ry="9.5" transform="rotate(-68 -148 42)" />
                <ellipse cx="-160" cy="0" rx="20" ry="9" transform="rotate(-84 -160 0)" />
                <ellipse cx="-154" cy="-44" rx="18" ry="8.5" transform="rotate(-102 -154 -44)" />
                <ellipse cx="-134" cy="-82" rx="16" ry="8" transform="rotate(-122 -134 -82)" />
                {/* Inner leaves */}
                <ellipse cx="-66" cy="96" rx="17" ry="8" transform="rotate(14 -66 96)" />
                <ellipse cx="-102" cy="64" rx="17" ry="8" transform="rotate(-4 -102 64)" />
                <ellipse cx="-126" cy="24" rx="16" ry="8" transform="rotate(-22 -126 24)" />
                <ellipse cx="-132" cy="-20" rx="15" ry="7.5" transform="rotate(-40 -132 -20)" />
              </g>

              {/* Laurel Wreath Right Arc (Mirror) */}
              <g transform="scale(-1, 1)" fill="url(#certGoldDiag)" stroke="#7D5A0D" strokeWidth="1.4">
                <path d="M-12,150 C-95,135 -162,72 -166,-18" fill="none" stroke="#8E6510" strokeWidth="4" />
                <ellipse cx="-54" cy="134" rx="22" ry="10" transform="rotate(-24 -54 134)" />
                <ellipse cx="-92" cy="112" rx="22" ry="10" transform="rotate(-38 -92 112)" />
                <ellipse cx="-124" cy="80" rx="22" ry="10" transform="rotate(-52 -124 80)" />
                <ellipse cx="-148" cy="42" rx="21" ry="9.5" transform="rotate(-68 -148 42)" />
                <ellipse cx="-160" cy="0" rx="20" ry="9" transform="rotate(-84 -160 0)" />
                <ellipse cx="-154" cy="-44" rx="18" ry="8.5" transform="rotate(-102 -154 -44)" />
                <ellipse cx="-134" cy="-82" rx="16" ry="8" transform="rotate(-122 -134 -82)" />
                {/* Inner leaves */}
                <ellipse cx="-66" cy="96" rx="17" ry="8" transform="rotate(14 -66 96)" />
                <ellipse cx="-102" cy="64" rx="17" ry="8" transform="rotate(-4 -102 64)" />
                <ellipse cx="-126" cy="24" rx="16" ry="8" transform="rotate(-22 -126 24)" />
                <ellipse cx="-132" cy="-20" rx="15" ry="7.5" transform="rotate(-40 -132 -20)" />
              </g>

              {/* Summit Star Above Trophy */}
              <polygon
                points="0,-130 7,-110 28,-110 11,-97 17,-77 0,-89 -17,-77 -11,-97 -28,-110 -7,-110"
                fill="url(#certGoldBanner)"
                stroke="#7D5A0D"
                strokeWidth="2"
              />

              {/* Trophy Handles */}
              <path
                d="M-66,-56 C-112,-56 -112,18 -56,28"
                fill="none"
                stroke="url(#certGoldBanner)"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <path
                d="M66,-56 C112,-56 112,18 56,28"
                fill="none"
                stroke="url(#certGoldBanner)"
                strokeWidth="10"
                strokeLinecap="round"
              />

              {/* Trophy Chalice Bowl */}
              <path
                d="M-74,-72 L74,-72 C72,4 44,50 0,58 C-44,50 -72,4 -74,-72 Z"
                fill="url(#certGoldBanner)"
                stroke="#7D5A0D"
                strokeWidth="3"
              />
              <ellipse cx="0" cy="-72" rx="74" ry="12" fill="url(#certGoldH)" stroke="#7D5A0D" strokeWidth="2.5" />
              {/* Cup shine highlight */}
              <path d="M-42,-52 C-38,-12 -24,22 -6,38" fill="none" stroke="#FFF8DC" strokeWidth="6" strokeLinecap="round" opacity="0.65" />

              {/* Trophy Stem & Pedestal Base */}
              <rect x="-14" y="56" width="28" height="44" fill="url(#certGoldDiag)" stroke="#7D5A0D" strokeWidth="2" />
              <ellipse cx="0" cy="78" rx="22" ry="7" fill="url(#certGoldBanner)" />
              <path d="M-42,100 L42,100 L54,120 L-54,120 Z" fill="url(#certGoldH)" stroke="#7D5A0D" strokeWidth="2.5" />
              <rect x="-64" y="120" width="128" height="22" rx="4" fill="#0B1E3D" stroke="url(#certGoldH)" strokeWidth="3" />
              <rect x="-36" y="127" width="72" height="8" rx="2" fill="url(#certGoldH)" />
            </g>

            {/* Primary Heading: CERTIFICATE OF ACHIEVEMENT */}
            <text
              data-canvas-text="true"
              x="1485"
              y="588"
              textAnchor="middle"
              fill="#0A1E3F"
              fontSize="44"
              fontWeight="700"
              letterSpacing="9"
              style={{ fontFamily: serifCrest }}
            >
              CERTIFICATE OF ACHIEVEMENT
            </text>

            {/* Prominent Metallic Gold Banner for WINNER CERTIFICATE */}
            <g transform="translate(1485, 690)">
              {/* Swallowtail ribbon ends */}
              <polygon points="-565,-26 -645,-26 -608,16 -645,58 -565,58" fill="#8B6310" />
              <polygon points="565,-26 645,-26 608,16 645,58 565,58" fill="#8B6310" />
              {/* Main banner plate */}
              <rect
                x="-585"
                y="-54"
                width="1170"
                height="104"
                rx="8"
                fill="url(#certGoldBanner)"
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
                y="19"
                textAnchor="middle"
                fill="#071731"
                fontSize="54"
                fontWeight="700"
                letterSpacing="6"
                style={{ fontFamily: serifCrest }}
              >
                WINNER CERTIFICATE
              </text>
            </g>

            {/* Lead-in Text */}
            <text
              data-canvas-text="true"
              x="1485"
              y="868"
              textAnchor="middle"
              fill="#2A4066"
              fontSize="42"
              fontStyle="italic"
              style={{ fontFamily: serifDisplay }}
            >
              This certificate is proudly presented to
            </text>

            {/* Prominent Winner Student Name */}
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
              {safeWinnerName}
            </text>

            {/* Ornate Gold Name Divider with Center Diamond */}
            <g transform="translate(1485, 1068)">
              <line x1="-680" y1="0" x2="-28" y2="0" stroke="url(#certGoldH)" strokeWidth="4" />
              <line x1="28" y1="0" x2="680" y2="0" stroke="url(#certGoldH)" strokeWidth="4" />
              <polygon points="0,-12 14,0 0,12 -14,0" fill="url(#certGoldBanner)" stroke="#7D5A0D" strokeWidth="2" />
              <circle cx="-680" cy="0" r="4" fill="#9C7315" />
              <circle cx="680" cy="0" r="4" fill="#9C7315" />
            </g>

            {/* Context Text */}
            <text
              data-canvas-text="true"
              x="1485"
              y="1175"
              textAnchor="middle"
              fill="#2A4066"
              fontSize="40"
              fontStyle="italic"
              style={{ fontFamily: serifDisplay }}
            >
              for outstanding performance in the
            </text>

            {/* Bold Centered Competition Title */}
            <text
              data-canvas-text="true"
              x="1485"
              y="1288"
              textAnchor="middle"
              fill="#0B1E3D"
              fontSize="66"
              fontWeight="700"
              letterSpacing="4.5"
              style={{ fontFamily: serifCrest }}
            >
              JAVA QUIZ COMPETITION
            </text>

            {/* Organizer and Date Beneath Title */}
            <text
              data-canvas-text="true"
              x="1485"
              y="1388"
              textAnchor="middle"
              fill="#143263"
              fontSize="40"
              fontWeight="600"
              style={{ fontFamily: serifDisplay }}
            >
              Organized by Priti Gaikwad
            </text>

            <text
              data-canvas-text="true"
              x="1485"
              y="1456"
              textAnchor="middle"
              fill="#7D5C12"
              fontSize="34"
              fontWeight="600"
              style={{ fontFamily: serifDisplay }}
            >
              Date: {resolvedDateText}
            </text>

            {/* Bottom Left Official Medallion Seal */}
            <g transform="translate(555, 1742)">
              {/* Dual royal blue ribbon tails */}
              <polygon points="-38,68 -66,158 -24,136 6,162 20,68" fill="#173D82" />
              <polygon points="-14,68 -20,148 16,132 48,158 38,68" fill="#2457B3" />
              {/* Starburst gold seal ring */}
              <circle cx="0" cy="0" r="88" fill="url(#certGoldBanner)" stroke="#7A560B" strokeWidth="3.5" />
              <circle cx="0" cy="0" r="72" fill="#FAF5E9" stroke="#8E6510" strokeWidth="2.5" />
              <circle cx="0" cy="0" r="62" fill="none" stroke="#1B4793" strokeWidth="1.5" strokeDasharray="5 5" />
              <text
                data-canvas-text="true"
                x="0"
                y="-22"
                textAnchor="middle"
                fill="#091B3A"
                fontSize="21"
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
                fontSize="24"
                fontWeight="700"
                style={{ fontFamily: serifCrest }}
              >
                WINNER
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

            {/* Bottom Right Dedicated Signature Line */}
            <g transform="translate(2375, 1766)">
              {/* Decorative subtle ink signature flourish above rule */}
              <path
                d="M-120,-34 C-96,-64 -76,-14 -48,-40 C-22,-60 -10,-16 14,-38 C42,-58 58,-22 92,-30"
                fill="none"
                stroke="#143263"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.72"
              />
              <line x1="-255" y1="0" x2="255" y2="0" stroke="url(#certGoldH)" strokeWidth="4" />
              <line x1="-255" y1="6" x2="255" y2="6" stroke="#0B1E3D" strokeWidth="1.2" opacity="0.4" />
              <text
                data-canvas-text="true"
                x="0"
                y="58"
                textAnchor="middle"
                fill="#0A1E3F"
                fontSize="34"
                fontWeight="600"
                style={{ fontFamily: serifDisplay }}
              >
                Organizer Signature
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
