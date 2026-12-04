export interface FunnyCharacter {
  id: string;
  name: string;
  tagline: string;
  bg: string;
  accent: string;
}

export const FUNNY_CHARACTERS: FunnyCharacter[] = [
  { id: 'turbo-duck', name: 'Turbo Duck', tagline: 'Rubber-duck debugger', bg: '#0E2439', accent: '#FBBF24' },
  { id: 'cyber-cat', name: 'Cyber Cat', tagline: 'Sleeps on keyboards', bg: '#1D1836', accent: '#A855F7' },
  { id: 'sir-compile', name: 'Sir Compile', tagline: 'Zero warnings knight', bg: '#0D2926', accent: '#10B981' },
  { id: 'prof-bug', name: 'Prof. Bug', tagline: 'Lives in stack traces', bg: '#2B1421', accent: '#FB7185' },
  { id: 'java-cup', name: 'Captain Espresso', tagline: 'Runs on 5 shots', bg: '#261B12', accent: '#F97316' },
  { id: 'pixel-alien', name: 'Pixel Alien', tagline: 'Came for free Wi-Fi', bg: '#0E293B', accent: '#22D3EE' },
  { id: 'ninja-panda', name: 'Ninja Panda', tagline: 'Silent O(1) lookup', bg: '#18202F', accent: '#60A5FA' },
  { id: 'dj-byte', name: 'DJ Byte', tagline: 'Drops sick lambdas', bg: '#1E1B3A', accent: '#818CF8' },
];

export const FUNNY_NICKNAMES: string[] = [
  'NullPointerNinja',
  'SemicolonBandit',
  'CaffeineCompiler',
  '404BrainNotFound',
  'InfiniteLooper',
  'StackOverflowWizard',
  'ByteMeBro',
  'GitPushForce',
  'TryCatchHero',
  'GarbageCollector',
  'BeanInjector',
  'LambdaLlama',
  'RecursiveRaccoon',
  'QueryGoblin',
];

export function getFunnyCharacter(id?: string): FunnyCharacter {
  return FUNNY_CHARACTERS.find((c) => c.id === id) ?? FUNNY_CHARACTERS[0];
}

export function pickRandomFunnyNickname(takenNames: string[] = []): string {
  const takenSet = new Set(takenNames.map((n) => n.trim().replace(/\s+/g, ' ').toLowerCase()));
  const available = FUNNY_NICKNAMES.filter((n) => !takenSet.has(n.toLowerCase()));
  if (available.length > 0) {
    return available[Math.floor(Math.random() * available.length)];
  }
  const base = FUNNY_NICKNAMES[Math.floor(Math.random() * FUNNY_NICKNAMES.length)];
  return `${base}${Math.floor(10 + Math.random() * 89)}`;
}

export function CharacterAvatar({
  characterId,
  size = 44,
}: {
  characterId?: string;
  size?: number;
}) {
  const char = getFunnyCharacter(characterId);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-label={char.name}
      className="shrink-0 rounded-xl border border-slate-300 dark:border-slate-700/80"
    >
      <rect width="64" height="64" rx="14" fill={char.bg} />
      <circle cx="32" cy="34" r="18" fill={char.accent} fillOpacity="0.2" stroke={char.accent} strokeWidth="2.5" />

      {char.id === 'turbo-duck' && (
        <>
          <circle cx="32" cy="32" r="13" fill="#FDE047" />
          <circle cx="27" cy="28" r="2.3" fill="#0F172A" />
          <circle cx="37" cy="28" r="2.3" fill="#0F172A" />
          <ellipse cx="32" cy="35" rx="7" ry="4" fill="#F97316" />
          <path d="M22 19 L32 14 L42 19" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {char.id === 'cyber-cat' && (
        <>
          <path d="M19 24 L22 14 L30 21 Z" fill="#C084FC" />
          <path d="M45 24 L42 14 L34 21 Z" fill="#C084FC" />
          <circle cx="32" cy="34" r="13" fill="#A855F7" />
          <rect x="21" y="29" width="22" height="6" rx="3" fill="#060913" />
          <circle cx="27" cy="32" r="2" fill="#22D3EE" />
          <circle cx="37" cy="32" r="2" fill="#22D3EE" />
          <path d="M29 39 Q32 42 35 39" stroke="#060913" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {char.id === 'sir-compile' && (
        <>
          <rect x="20" y="19" width="24" height="28" rx="10" fill="#34D399" />
          <rect x="23" y="27" width="18" height="6" rx="2" fill="#060913" />
          <circle cx="28" cy="30" r="1.8" fill="#A7F3D0" />
          <circle cx="36" cy="30" r="1.8" fill="#A7F3D0" />
          <path d="M32 12 L32 19" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
        </>
      )}

      {char.id === 'prof-bug' && (
        <>
          <circle cx="32" cy="35" r="12" fill="#FB7185" />
          <circle cx="27" cy="32" r="4" fill="#FFF1F2" stroke="#0F172A" strokeWidth="2" />
          <circle cx="37" cy="32" r="4" fill="#FFF1F2" stroke="#0F172A" strokeWidth="2" />
          <circle cx="27" cy="32" r="1.5" fill="#0F172A" />
          <circle cx="37" cy="32" r="1.5" fill="#0F172A" />
          <path d="M26 22 L21 15 M38 22 L43 15" stroke="#FDA4AF" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}

      {char.id === 'java-cup' && (
        <>
          <path d="M21 28 H41 V41 C41 45 37 48 31 48 C25 48 21 45 21 41 Z" fill="#FB923C" />
          <path d="M41 31 H45 C47 31 47 39 45 39 H41" stroke="#FDBA74" strokeWidth="2.5" />
          <circle cx="27" cy="35" r="2" fill="#0F172A" />
          <circle cx="35" cy="35" r="2" fill="#0F172A" />
          <path d="M27 22 Q29 17 27 14 M34 22 Q36 17 34 14" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {char.id === 'pixel-alien' && (
        <>
          <ellipse cx="32" cy="35" rx="14" ry="12" fill="#22D3EE" />
          <ellipse cx="26" cy="33" rx="3.2" ry="4.5" fill="#060913" />
          <ellipse cx="38" cy="33" rx="3.2" ry="4.5" fill="#060913" />
          <circle cx="32" cy="17" r="3" fill="#A5F3FC" />
          <path d="M32 20 V23" stroke="#22D3EE" strokeWidth="2.5" />
          <path d="M28 41 Q32 44 36 41" stroke="#060913" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {char.id === 'ninja-panda' && (
        <>
          <circle cx="22" cy="22" r="5" fill="#1E293B" />
          <circle cx="42" cy="22" r="5" fill="#1E293B" />
          <circle cx="32" cy="35" r="13" fill="#F8FAFC" />
          <rect x="19" y="27" width="26" height="7" rx="2" fill="#3B82F6" />
          <circle cx="27" cy="30.5" r="2" fill="#FFFFFF" />
          <circle cx="37" cy="30.5" r="2" fill="#FFFFFF" />
          <ellipse cx="32" cy="38" rx="3" ry="2" fill="#0F172A" />
        </>
      )}

      {char.id === 'dj-byte' && (
        <>
          <circle cx="32" cy="35" r="12" fill="#818CF8" />
          <path d="M18 35 V30 C18 21 24 16 32 16 C40 16 46 21 46 30 V35" stroke="#22D3EE" strokeWidth="3.5" fill="none" />
          <rect x="15" y="29" width="5" height="10" rx="2" fill="#22D3EE" />
          <rect x="44" y="29" width="5" height="10" rx="2" fill="#22D3EE" />
          <circle cx="28" cy="34" r="2" fill="#060913" />
          <circle cx="36" cy="34" r="2" fill="#060913" />
          <path d="M27 40 H37" stroke="#060913" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
