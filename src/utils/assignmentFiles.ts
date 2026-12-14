import { AssignmentFileItem, AssignmentSubmission } from '../types/domain';

const TEXT_EXTENSIONS = new Set([
  'java',
  'sql',
  'ts',
  'tsx',
  'js',
  'jsx',
  'json',
  'xml',
  'html',
  'htm',
  'css',
  'scss',
  'md',
  'txt',
  'csv',
  'yml',
  'yaml',
  'properties',
  'gradle',
  'kt',
  'kts',
  'sh',
  'bat',
  'ps1',
  'py',
  'c',
  'cpp',
  'h',
  'hpp',
  'env',
  'gitignore',
  'log',
]);

export function getFileExtension(filename: string): string {
  const base = filename.split('/').pop() ?? filename;
  const idx = base.lastIndexOf('.');
  if (idx < 0) return '';
  return base.slice(idx + 1).toLowerCase();
}

export function isLikelyTextFile(file: { name: string; type?: string }): boolean {
  const mime = (file.type || '').toLowerCase();
  if (
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    mime === 'application/xml' ||
    mime === 'application/javascript' ||
    mime === 'application/x-javascript' ||
    mime === 'application/sql'
  ) {
    return true;
  }
  const ext = getFileExtension(file.name);
  if (TEXT_EXTENSIONS.has(ext)) return true;
  const baseLower = (file.name.split('/').pop() ?? file.name).toLowerCase();
  return baseLower === 'dockerfile' || baseLower === 'makefile' || baseLower === 'pom.xml' || baseLower === '.gitignore';
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

const IGNORED_FOLDER_SEGMENTS = new Set(['node_modules', '.git', 'target', 'dist', 'build', '.next', '.idea', '__pycache__']);
const IGNORED_FILE_NAMES = new Set(['.ds_store', 'thumbs.db']);

export async function readBrowserFilesForSubmission(
  fileList: FileList | File[]
): Promise<{ files: AssignmentFileItem[]; folderName?: string }> {
  const allArr = Array.from(fileList);
  const filteredArr = allArr.filter((file) => {
    const rel = ((file as File & { webkitRelativePath?: string }).webkitRelativePath?.trim() || file.name).toLowerCase();
    const parts = rel.split('/');
    const base = parts[parts.length - 1] ?? '';
    if (IGNORED_FILE_NAMES.has(base)) return false;
    return !parts.some((seg) => IGNORED_FOLDER_SEGMENTS.has(seg));
  });
  const rawArr = filteredArr.length > 0 ? filteredArr : allArr;

  if (rawArr.length === 0) {
    throw new Error('Please choose at least one file or folder.');
  }
  if (rawArr.length > 80) {
    throw new Error('Maximum 80 files allowed per assignment submission.');
  }

  let totalBytes = 0;
  let detectedFolder: string | undefined;
  const result: AssignmentFileItem[] = [];

  for (let i = 0; i < rawArr.length; i++) {
    const file = rawArr[i];
    totalBytes += file.size;
    if (totalBytes > 15 * 1024 * 1024) {
      throw new Error('Total selected files exceed the 15 MB upload limit.');
    }
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath?.trim() || file.name;
    if (!detectedFolder && rel.includes('/')) {
      detectedFolder = rel.split('/')[0];
    }

    const isText = isLikelyTextFile({ name: file.name, type: file.type });
    if (isText) {
      const content = await file.text();
      result.push({
        id: `local-${Date.now()}-${i}`,
        name: file.name,
        relativePath: rel,
        mimeType: file.type || 'text/plain',
        sizeBytes: file.size,
        isBinary: false,
        content,
      });
    } else {
      const buf = await file.arrayBuffer();
      result.push({
        id: `local-${Date.now()}-${i}`,
        name: file.name,
        relativePath: rel,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        isBinary: true,
        content: arrayBufferToBase64(buf),
      });
    }
  }

  return { files: result, folderName: detectedFolder };
}

export function createFileBlobUrl(file: AssignmentFileItem): string {
  if (file.isBinary) {
    const bytes = base64ToUint8Array(file.content);
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: file.mimeType || 'application/octet-stream' });
    return URL.createObjectURL(blob);
  }
  const blob = new Blob([file.content], { type: file.mimeType || 'text/plain;charset=utf-8' });
  return URL.createObjectURL(blob);
}

export function downloadAssignmentFile(file: AssignmentFileItem) {
  const url = createFileBlobUrl(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name || 'submission-file.txt';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Pure TypeScript CRC32 + STORE ZIP builder so Faculty/Students can download an entire folder as .zip
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildSubmissionZipBytes(submission: AssignmentSubmission): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of submission.files) {
    const cleanPath = (file.relativePath || file.name).replace(/^\/+/, '');
    const nameBytes = encoder.encode(cleanPath);
    const dataBytes = file.isBinary ? base64ToUint8Array(file.content) : encoder.encode(file.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, submission.files.length, true);
  ev.setUint16(10, submission.files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const chunks = [...localParts, ...centralParts, endRecord];
  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const merged = new Uint8Array(totalLen);
  let cursor = 0;
  for (const chunk of chunks) {
    merged.set(chunk, cursor);
    cursor += chunk.length;
  }
  return merged;
}

export function downloadSubmissionAsZip(submission: AssignmentSubmission) {
  const zipBytes = buildSubmissionZipBytes(submission);
  const blob = new Blob([zipBytes.buffer.slice(zipBytes.byteOffset, zipBytes.byteOffset + zipBytes.byteLength) as ArrayBuffer], {
    type: 'application/zip',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeStudent = submission.studentUsername.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeAssign = submission.assignmentId.replace(/[^a-zA-Z0-9_-]/g, '_');
  a.href = url;
  a.download = `${safeStudent}-${safeAssign}-v${submission.attemptNumber}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
