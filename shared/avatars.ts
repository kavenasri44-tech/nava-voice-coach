export type AvatarOrigin = 'iran' | 'world';

export interface AvatarMeta {
  id: string;
  name: string;
  subtitle: string;
  origin: AvatarOrigin;
  col: number;
  row: number;
  requiredXp: number;
  requiredStreak: number;
  accent: string;
}

export const AVATAR_SPRITE_URL = '/avatars-sprite.jpg';

export const AVATAR_CATALOG: readonly AvatarMeta[] = [
  // Row 0: Persian Classical Icons (1)
  {
    id: 'hafez',
    name: 'حافظ',
    subtitle: 'لسان‌الغیب شیراز',
    origin: 'iran',
    col: 0,
    row: 0,
    requiredXp: 0,
    requiredStreak: 0,
    accent: '#E9BE82',
  },
  {
    id: 'saadi',
    name: 'سعدی',
    subtitle: 'استاد سخن',
    origin: 'iran',
    col: 1,
    row: 0,
    requiredXp: 0,
    requiredStreak: 0,
    accent: '#D8B98B',
  },
  {
    id: 'rumi',
    name: 'مولانا',
    subtitle: 'خداوندگار عشق و سماع',
    origin: 'iran',
    col: 2,
    row: 0,
    requiredXp: 0,
    requiredStreak: 0,
    accent: '#E0A46C',
  },
  {
    id: 'ferdowsi',
    name: 'فردوسی',
    subtitle: 'حماسه‌سرای توس',
    origin: 'iran',
    col: 3,
    row: 0,
    requiredXp: 0,
    requiredStreak: 0,
    accent: '#C996E8',
  },

  // Row 1: Persian Classical & Mystic Icons (2)
  {
    id: 'khayyam',
    name: 'خیام',
    subtitle: 'حکیم و شاعر نیشابور',
    origin: 'iran',
    col: 0,
    row: 1,
    requiredXp: 0,
    requiredStreak: 0,
    accent: '#C9A86A',
  },
  {
    id: 'parvin',
    name: 'پروین اعتصامی',
    subtitle: 'شمع شبستان ادب',
    origin: 'iran',
    col: 1,
    row: 1,
    requiredXp: 0,
    requiredStreak: 0,
    accent: '#F0B6C2',
  },
  {
    id: 'babataher',
    name: 'باباطاهر',
    subtitle: 'دوبیتی‌سرای همدان',
    origin: 'iran',
    col: 2,
    row: 1,
    requiredXp: 0,
    requiredStreak: 0,
    accent: '#D4A58E',
  },
  {
    id: 'attar',
    name: 'عطار',
    subtitle: 'رهبر منطق‌الطیر',
    origin: 'iran',
    col: 3,
    row: 1,
    requiredXp: 60,
    requiredStreak: 2,
    accent: '#68B8A8',
  },

  // Row 2: Persian Modern Poetry Icons
  {
    id: 'nima',
    name: 'نیما یوشیج',
    subtitle: 'پدر شعر نو ایران',
    origin: 'iran',
    col: 0,
    row: 2,
    requiredXp: 0,
    requiredStreak: 0,
    accent: '#B5A8C7',
  },
  {
    id: 'sohrab',
    name: 'سهراب سپهری',
    subtitle: 'شاعر و نقاش آب و آینه',
    origin: 'iran',
    col: 1,
    row: 2,
    requiredXp: 0,
    requiredStreak: 0,
    accent: '#88C9A1',
  },
  {
    id: 'forough',
    name: 'فروغ فرخزاد',
    subtitle: 'صدای ماندگار شعر معاصر',
    origin: 'iran',
    col: 2,
    row: 2,
    requiredXp: 100,
    requiredStreak: 3,
    accent: '#E2859B',
  },
  {
    id: 'shamlou',
    name: 'احمد شاملو',
    subtitle: 'شاعر آزادی و سپید',
    origin: 'iran',
    col: 3,
    row: 2,
    requiredXp: 160,
    requiredStreak: 4,
    accent: '#9CB4D8',
  },

  // Row 3: Global Music & Art Icons
  {
    id: 'beethoven',
    name: 'بتهوون',
    subtitle: 'استاد سمفونی و اراده',
    origin: 'world',
    col: 0,
    row: 3,
    requiredXp: 0,
    requiredStreak: 0,
    accent: '#C4B5E0',
  },
  {
    id: 'mozart',
    name: 'موتزارت',
    subtitle: 'نبوغ جاودان موسیقی',
    origin: 'world',
    col: 1,
    row: 3,
    requiredXp: 120,
    requiredStreak: 3,
    accent: '#E89B96',
  },
  {
    id: 'chopin',
    name: 'شوپن',
    subtitle: 'شاعر پیانوی رومانتیک',
    origin: 'world',
    col: 2,
    row: 3,
    requiredXp: 200,
    requiredStreak: 5,
    accent: '#C96F88',
  },
  {
    id: 'vangogh',
    name: 'ونگوگ',
    subtitle: 'نقاش شب‌های پرستاره',
    origin: 'world',
    col: 3,
    row: 3,
    requiredXp: 250,
    requiredStreak: 7,
    accent: '#E5BE5C',
  },
] as const;

const AVATAR_MAP = new Map<string, AvatarMeta>(AVATAR_CATALOG.map((item) => [item.id, item]));

export function getAvatarMeta(id: string | null | undefined): AvatarMeta | null {
  if (!id || typeof id !== 'string') return null;
  return AVATAR_MAP.get(id.trim()) ?? null;
}

export function sanitizeAvatarId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  return AVATAR_MAP.has(trimmed) ? trimmed : '';
}

export function isAvatarUnlocked(
  avatar: AvatarMeta,
  totalXp: number,
  longestStreak: number
): boolean {
  if (avatar.requiredXp <= 0 && avatar.requiredStreak <= 0) return true;
  if (avatar.requiredXp > 0 && totalXp >= avatar.requiredXp) return true;
  if (avatar.requiredStreak > 0 && longestStreak >= avatar.requiredStreak) return true;
  return false;
}

export function getAvatarSpriteStyle(avatar: AvatarMeta) {
  return {
    backgroundImage: `url('${AVATAR_SPRITE_URL}')`,
    backgroundSize: '400% 400%',
    backgroundPosition: `${(avatar.col / 3) * 100}% ${(avatar.row / 3) * 100}%`,
    backgroundRepeat: 'no-repeat',
  };
}

export function formatUnlockHint(avatar: AvatarMeta): string {
  if (avatar.requiredXp <= 0 && avatar.requiredStreak <= 0) return 'رایگان';
  const parts: string[] = [];
  if (avatar.requiredXp > 0) parts.push(`${avatar.requiredXp} امتیاز`);
  if (avatar.requiredStreak > 0) parts.push(`${avatar.requiredStreak} روز استمرار`);
  return parts.join(' یا ');
}
