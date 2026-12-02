// Generates valid uncompressed (.zip) IntelliJ IDEA starter projects and .java source downloads.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntryInput {
  path: string;
  content: string;
}

function buildZipBlob(entries: ZipEntryInput[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0xf) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.path);
    const dataBytes = encoder.encode(entry.content);
    const crc = crc32(dataBytes);

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const ldv = new DataView(localHeader.buffer);
    ldv.setUint32(0, 0x04034b50, true);
    ldv.setUint16(4, 20, true);
    ldv.setUint16(6, 0x0800, true); // UTF-8
    ldv.setUint16(8, 0, true); // STORE
    ldv.setUint16(10, dosTime, true);
    ldv.setUint16(12, dosDate, true);
    ldv.setUint32(14, crc, true);
    ldv.setUint32(18, dataBytes.length, true);
    ldv.setUint32(22, dataBytes.length, true);
    ldv.setUint16(26, nameBytes.length, true);
    ldv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cdv = new DataView(centralHeader.buffer);
    cdv.setUint32(0, 0x02014b50, true);
    cdv.setUint16(4, 20, true);
    cdv.setUint16(6, 20, true);
    cdv.setUint16(8, 0x0800, true);
    cdv.setUint16(10, 0, true);
    cdv.setUint16(12, dosTime, true);
    cdv.setUint16(14, dosDate, true);
    cdv.setUint32(16, crc, true);
    cdv.setUint32(20, dataBytes.length, true);
    cdv.setUint32(24, dataBytes.length, true);
    cdv.setUint16(28, nameBytes.length, true);
    cdv.setUint16(30, 0, true);
    cdv.setUint16(32, 0, true);
    cdv.setUint16(34, 0, true);
    cdv.setUint16(36, 0, true);
    cdv.setUint32(38, 0, true);
    cdv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const endRecord = new Uint8Array(22);
  const edv = new DataView(endRecord.buffer);
  edv.setUint32(0, 0x06054b50, true);
  edv.setUint16(4, 0, true);
  edv.setUint16(6, 0, true);
  edv.setUint16(8, entries.length, true);
  edv.setUint16(10, entries.length, true);
  edv.setUint32(12, centralSize, true);
  edv.setUint32(16, offset, true);
  edv.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts.map((u) => new Uint8Array(u)),
    ...centralParts.map((u) => new Uint8Array(u)),
    new Uint8Array(endRecord),
  ];
  return new Blob(blobParts, { type: 'application/zip' });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function extractJavaClassName(code: string): string {
  const publicMatch = code.match(/\bpublic\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/);
  if (publicMatch) return publicMatch[1];
  const anyMatch = code.match(/\bclass\s+([A-Za-z_][A-Za-z0-9_]*)/);
  if (anyMatch) return anyMatch[1];
  return 'Main';
}

export function downloadSingleSourceFile(code: string, language: string, fallbackName = 'Program') {
  if (language === 'java') {
    const className = extractJavaClassName(code);
    triggerDownload(new Blob([code], { type: 'text/plain;charset=utf-8' }), `${className}.java`);
    return `${className}.java`;
  }
  const ext = language === 'sql' ? 'sql' : language === 'tsx' ? 'tsx' : 'txt';
  const safeBase = fallbackName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'snippet';
  triggerDownload(new Blob([code], { type: 'text/plain;charset=utf-8' }), `${safeBase}.${ext}`);
  return `${safeBase}.${ext}`;
}

export function downloadIntelliJProjectZip(code: string, title: string, language = 'java') {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'java-practice';

  const isEnterpriseMaven =
    /\b(SpringApplication|@SpringBootApplication|@RestController|@Entity|JpaRepository|SecurityFilterChain|HttpServlet|DriverManager|Jwts\.)\b/.test(
      code
    );

  const className = language === 'java' ? extractJavaClassName(code) : 'Main';
  const sourceRelativePath = isEnterpriseMaven
    ? `src/main/java/com/javamastery/${className}.java`
    : `src/${className}.java`;

  const wrappedJavaCode =
    language === 'java'
      ? isEnterpriseMaven && !code.trimStart().startsWith('package ')
        ? `package com.javamastery;\n\n${code}`
        : code
      : `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Practice file: ${title.replace(/"/g, '\\"')}");\n    }\n}\n`;

  const imlXml = `<?xml version="1.0" encoding="UTF-8"?>
<module type="JAVA_MODULE" version="4">
  <component name="NewModuleRootManager" inherit-compiler-output="true">
    <exclude-output />
    <content url="file://$MODULE_DIR$">
      <sourceFolder url="file://$MODULE_DIR$/${isEnterpriseMaven ? 'src/main/java' : 'src'}" isTestSource="false" />
    </content>
    <orderEntry type="inheritedJdk" />
    <orderEntry type="sourceFolder" forTests="false" />
  </component>
</module>
`;

  const miscXml = `<?xml version="1.0" encoding="UTF-8"?>
<project version="4">
  <component name="ProjectRootManager" version="2" languageLevel="JDK_21" project-jdk-name="21" project-jdk-type="JavaSDK">
    <output url="file://$PROJECT_DIR$/out" />
  </component>
</project>
`;

  const modulesXml = `<?xml version="1.0" encoding="UTF-8"?>
<project version="4">
  <component name="ProjectModuleManager">
    <modules>
      <module fileurl="file://$PROJECT_DIR$/javamastery-lab.iml" filepath="$PROJECT_DIR$/javamastery-lab.iml" />
    </modules>
  </component>
</project>
`;

  const readme = `JavaMastery - IntelliJ IDEA Practice Project
Topic: ${title}
Main File: ${sourceRelativePath}

HOW TO OPEN AND RUN IN INTELLIJ IDEA:
1. Extract this ZIP folder completely.
2. Open IntelliJ IDEA -> click "Open" (or File -> Open) -> select the extracted folder.
3. If prompted for Project SDK:
   Open File -> Project Structure (Ctrl+Alt+Shift+S) -> Project SDK -> Download JDK -> Eclipse Temurin 21.
4. Open ${sourceRelativePath} and click the green Play icon next to main() (or press Shift+F10).

USEFUL INTELLIJ SHORTCUTS FOR JAVA:
- psvm + Tab        -> generates public static void main(String[] args)
- sout + Tab        -> generates System.out.println()
- fori + Tab        -> generates indexed for-loop
- Ctrl + Alt + L    -> formats Java code cleanly (Cmd + Option + L on macOS)
- Shift + F10       -> runs the active Java file (Ctrl + R on macOS)
`;

  const entries: ZipEntryInput[] = [
    { path: `${slug}-intellij/.idea/.name`, content: 'javamastery-lab\n' },
    { path: `${slug}-intellij/.idea/misc.xml`, content: miscXml },
    { path: `${slug}-intellij/.idea/modules.xml`, content: modulesXml },
    { path: `${slug}-intellij/javamastery-lab.iml`, content: imlXml },
    { path: `${slug}-intellij/${sourceRelativePath}`, content: wrappedJavaCode },
    { path: `${slug}-intellij/README-INTELLIJ.txt`, content: readme },
  ];

  if (isEnterpriseMaven) {
    entries.push({
      path: `${slug}-intellij/pom.xml`,
      content: `<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.3.5</version>
  </parent>
  <groupId>com.javamastery</groupId>
  <artifactId>${slug}</artifactId>
  <version>1.0.0</version>
  <properties>
    <java.version>21</java.version>
  </properties>
  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-security</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
      <groupId>com.mysql</groupId>
      <artifactId>mysql-connector-j</artifactId>
      <scope>runtime</scope>
    </dependency>
  </dependencies>
</project>
`,
    });
  }

  const blob = buildZipBlob(entries);
  const zipFilename = `${slug}-intellij.zip`;
  triggerDownload(blob, zipFilename);
  return zipFilename;
}
