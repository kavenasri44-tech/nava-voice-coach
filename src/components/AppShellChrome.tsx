import React, { useMemo, useRef, useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Home,
  Compass,
  Users,
  Music2,
  Trophy,
  Mic,
  MessageSquare,
  Radio,
  Library,
  Search,
  Bell,
  Plus,
  User,
  SlidersHorizontal,
  Wind,
  Sparkles,
  X,
  Play,
  Flame,
  CheckCircle2,
  Megaphone,
  Menu,
} from 'lucide-react';
import NavaLogo from './NavaLogo';
import LiteraryAvatar from './LiteraryAvatar';
import PWAInstallButton from './PWAInstallButton';
import { UserProfile, RadioBroadcastTrack, PracticeText } from '../types';
import { CommunityPost } from '../../shared/community';
import { UserStreakState, getTodayDateKey } from '../../shared/streak';
import { SiteConfig } from '../../shared/siteConfig';
import { VOICE_COACHES } from '../data';
import { PlayableTrack } from '../context/AudioPlayerContext';

export type AppNavTab =
  | 'home'
  | 'discover'
  | 'community'
  | 'karaoke'
  | 'challenge'
  | 'practice'
  | 'coach'
  | 'radio'
  | 'profile'
  | 'instrument'
  | 'breath'
  | 'fun'
  | 'admin';

export const PRIMARY_NAV_ITEMS: readonly {
  id: AppNavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'خانه', icon: Home },
  { id: 'discover', label: 'کشف موسیقی', icon: Compass },
  { id: 'community', label: 'جامعه کاربران', icon: Users },
  { id: 'karaoke', label: 'کارائوکه', icon: Music2 },
  { id: 'challenge', label: 'چالش‌ها', icon: Trophy },
  { id: 'practice', label: 'استودیو', icon: Mic },
  { id: 'coach', label: 'دستیارهای هوشمند', icon: MessageSquare },
  { id: 'radio', label: 'رادیو', icon: Radio },
  { id: 'profile', label: 'کتابخانه شخصی', icon: Library },
];

const SECONDARY_TOOL_ITEMS: readonly {
  id: AppNavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'instrument', label: 'ساز و موسیقی', icon: SlidersHorizontal },
  { id: 'breath', label: 'تنفس و تیونر', icon: Wind },
  { id: 'fun', label: 'فال و هنر صدا', icon: Sparkles },
];

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  tone: 'purple' | 'pink' | 'emerald' | 'amber';
  actionLabel?: string;
  onAction?: () => void;
}

interface NotificationPanelProps {
  isOpen: boolean;
  onClose: () => void;
  items: NotificationItem[];
}

export function NotificationPanel({ isOpen, onClose, items }: NotificationPanelProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.15 }}
          role="dialog"
          aria-label="اعلان‌ها"
          className="fixed left-4 right-4 top-16 w-auto sm:absolute sm:left-0 sm:right-auto sm:top-12 sm:w-80 sm:max-w-[calc(100vw-2rem)] bg-[#211B29] border border-[#382D42] rounded-2xl shadow-2xl overflow-hidden z-50 text-right"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#382D42]">
            <h3 className="text-xs font-extrabold text-[#F7F3FA]">اعلان‌ها و یادآورها</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن اعلان‌ها"
              className="p-1 rounded-lg text-[#AAA0B4] hover:text-[#F7F3FA] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-[#382D42]/70 scrollbar-thin">
            {items.length === 0 ? (
              <div className="p-5 text-center text-xs text-[#AAA0B4]">
                در حال حاضر اعلان جدیدی نیست.
              </div>
            ) : (
              items.map((item) => {
                const iconColor =
                  item.tone === 'emerald'
                    ? 'text-emerald-300'
                    : item.tone === 'pink'
                      ? 'text-[#F0A7C8]'
                      : item.tone === 'amber'
                        ? 'text-amber-300'
                        : 'text-[#9B6BE0]';
                return (
                  <div key={item.id} className="p-3.5 space-y-1.5 hover:bg-[#292131]/60 transition">
                    <div className="flex items-start gap-2">
                      {item.tone === 'emerald' ? (
                        <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
                      ) : item.tone === 'amber' ? (
                        <Megaphone className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
                      ) : (
                        <Flame className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
                      )}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-xs font-bold text-[#F7F3FA]">{item.title}</div>
                        <p className="text-[11px] text-[#AAA0B4] leading-relaxed">{item.detail}</p>
                        {item.actionLabel && item.onAction && (
                          <button
                            type="button"
                            onClick={() => {
                              item.onAction?.();
                              onClose();
                            }}
                            className="text-[11px] font-bold text-[#F0A7C8] hover:text-[#F7F3FA] pt-1 cursor-pointer"
                          >
                            {item.actionLabel}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface AppHeaderProps {
  activeTab: AppNavTab;
  currentUser: UserProfile | null;
  streak: UserStreakState;
  siteConfig: SiteConfig;
  communityPosts: CommunityPost[];
  radioTracks: RadioBroadcastTrack[];
  practiceTexts: PracticeText[];
  onNavigate: (tab: AppNavTab) => void;
  onPublish: () => void;
  onOpenAuth: () => void;
  onSelectCoach: (coachId: string) => void;
  onSelectPracticeText: (text: PracticeText) => void;
  onPlayTrack: (track: PlayableTrack) => void;
}

export function AppHeader({
  activeTab,
  currentUser,
  streak,
  siteConfig,
  communityPosts,
  radioTracks,
  practiceTexts,
  onNavigate,
  onPublish,
  onOpenAuth,
  onSelectCoach,
  onSelectPracticeText,
  onPlayTrack,
}: AppHeaderProps) {
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const notifWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifWrapRef.current && !notifWrapRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const notifications = useMemo<NotificationItem[]>(() => {
    const items: NotificationItem[] = [];
    if (siteConfig.announcementEnabled && siteConfig.announcementText) {
      items.push({
        id: 'site-announcement',
        title: 'اطلاعیه نوا',
        detail: siteConfig.announcementText,
        tone: 'amber',
      });
    }
    const todayKey = getTodayDateKey();
    const isToday = streak.daily.dateKey === todayKey;
    if (!isToday || !streak.daily.analysisDone) {
      items.push({
        id: 'daily-practice',
        title: 'یادآور تمرین امروز',
        detail: 'یک ضبط یا تحلیل صوتی کوتاه انجام بده تا استمرار روزانه‌ات حفظ شود.',
        tone: 'purple',
        actionLabel: 'رفتن به استودیو ←',
        onAction: () => onNavigate('practice'),
      });
    } else {
      items.push({
        id: 'daily-done',
        title: 'استمرار امروز ثبت شد',
        detail: `آفرین! زنجیره فعالیت شما اکنون ${streak.currentStreak} روز است.`,
        tone: 'emerald',
      });
    }
    if (communityPosts.length > 0) {
      const latest = communityPosts[0];
      items.push({
        id: `post-${latest.id}`,
        title: 'تازه‌ترین اجرای جامعه نوا',
        detail: `«${latest.title}» از ${latest.author.displayName}`,
        tone: 'pink',
        actionLabel: 'مشاهده در جامعه ←',
        onAction: () => onNavigate('community'),
      });
    }
    return items;
  }, [siteConfig, streak, communityPosts, onNavigate]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { nav: [], coaches: [], tracks: [], posts: [], texts: [] };
    return {
      nav: PRIMARY_NAV_ITEMS.concat(SECONDARY_TOOL_ITEMS)
        .filter((item) => item.label.toLowerCase().includes(q))
        .slice(0, 3),
      coaches: VOICE_COACHES.filter(
        (c) => c.name.toLowerCase().includes(q) || c.farsiRole.toLowerCase().includes(q)
      ).slice(0, 2),
      tracks: radioTracks
        .filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.performerName.toLowerCase().includes(q) ||
            t.farsiCategory.toLowerCase().includes(q)
        )
        .slice(0, 3),
      posts: communityPosts
        .filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.author.displayName.toLowerCase().includes(q) ||
            p.caption.toLowerCase().includes(q)
        )
        .slice(0, 3),
      texts: practiceTexts
        .filter((t) => t.title.toLowerCase().includes(q) || t.author.toLowerCase().includes(q))
        .slice(0, 2),
    };
  }, [query, radioTracks, communityPosts, practiceTexts]);

  const hasAnyResult =
    searchResults.nav.length > 0 ||
    searchResults.coaches.length > 0 ||
    searchResults.tracks.length > 0 ||
    searchResults.posts.length > 0 ||
    searchResults.texts.length > 0;

  return (
    <>
    <header className="sticky top-0 z-40 h-16 bg-[#15121B]/92 backdrop-blur-md border-b border-[#382D42]">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-full flex items-center justify-between gap-3 sm:gap-5">
        {/* Brand + Mobile Menu */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="منوی بخش‌ها"
            className="lg:hidden p-2 rounded-xl bg-[#211B29] border border-[#382D42] text-[#F7F3FA] cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 whitespace-nowrap cursor-pointer hover:opacity-90 transition"
          >
            <NavaLogo size="sm" />
            <div className="text-right leading-tight">
              <span className="font-poem text-2xl font-bold text-[#F7F3FA] block leading-none">
                نوا
              </span>
              <span className="hidden sm:block text-[10px] text-[#AAA0B4] mt-0.5">
                شبکه اجتماعی موسیقی و صدا
              </span>
            </div>
          </button>
        </div>

        {/* Global Search */}
        <div ref={searchWrapRef} className="relative flex-1 max-w-md hidden sm:block">
          <Search className="w-4 h-4 text-[#AAA0B4] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جست‌وجوی اجرا، هنرمند، مربی یا شعر..."
            aria-label="جست‌وجوی سراسری"
            className="w-full h-10 bg-[#211B29] border border-[#382D42] focus:border-[#9B6BE0] rounded-full pr-10 pl-4 text-xs text-[#F7F3FA] placeholder:text-[#AAA0B4]/80 outline-none transition"
          />

          {searchFocused && query.trim().length > 0 && (
            <div className="absolute inset-x-0 top-12 bg-[#211B29] border border-[#382D42] rounded-2xl shadow-2xl overflow-hidden z-50 max-h-96 overflow-y-auto scrollbar-thin text-right">
              {!hasAnyResult ? (
                <div className="p-4 text-xs text-[#AAA0B4] text-center">
                  نتیجه‌ای برای «{query}» پیدا نشد.
                </div>
              ) : (
                <div className="divide-y divide-[#382D42]/70">
                  {searchResults.nav.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[10px] font-bold text-[#AAA0B4]">بخش‌ها</div>
                      {searchResults.nav.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              onNavigate(item.id);
                              setSearchFocused(false);
                              setQuery('');
                            }}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs text-[#F7F3FA] hover:bg-[#292131] cursor-pointer"
                          >
                            <Icon className="w-4 h-4 text-[#9B6BE0]" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {searchResults.posts.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[10px] font-bold text-[#AAA0B4]">اجراهای کاربران</div>
                      {searchResults.posts.map((post) => (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() => {
                            if (post.mediaType === 'audio') {
                              onPlayTrack({
                                id: `community-${post.id}`,
                                title: post.title,
                                artist: post.author.displayName,
                                audioUrl: post.mediaUrl,
                                avatarId: post.author.avatarId,
                                durationHint: post.durationSeconds,
                                source: 'community',
                                artistUserId: post.userId,
                              });
                            } else {
                              onNavigate('community');
                            }
                            setSearchFocused(false);
                            setQuery('');
                          }}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs text-[#F7F3FA] hover:bg-[#292131] cursor-pointer"
                        >
                          <div className="min-w-0 text-right">
                            <div className="font-semibold truncate">{post.title}</div>
                            <div className="text-[11px] text-[#AAA0B4] truncate">
                              {post.author.displayName}
                            </div>
                          </div>
                          <Play className="w-3.5 h-3.5 text-[#D66BA6] shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.tracks.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[10px] font-bold text-[#AAA0B4]">رادیو نوا</div>
                      {searchResults.tracks.map((track) => (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => {
                            onPlayTrack({
                              id: `radio-${track.id}`,
                              title: track.title,
                              artist: track.performerName,
                              categoryLabel: track.farsiCategory,
                              audioUrl: track.audioUrl || `/api/radio/audio/${encodeURIComponent(track.id)}`,
                              durationHint: track.durationSeconds,
                              source: 'radio',
                            });
                            setSearchFocused(false);
                            setQuery('');
                          }}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs text-[#F7F3FA] hover:bg-[#292131] cursor-pointer"
                        >
                          <div className="min-w-0 text-right">
                            <div className="font-semibold truncate">{track.title}</div>
                            <div className="text-[11px] text-[#AAA0B4] truncate">
                              {track.performerName}
                            </div>
                          </div>
                          <Radio className="w-3.5 h-3.5 text-[#9B6BE0] shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.coaches.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[10px] font-bold text-[#AAA0B4]">مربیان هوشمند</div>
                      {searchResults.coaches.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            onSelectCoach(c.id);
                            setSearchFocused(false);
                            setQuery('');
                          }}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs text-[#F7F3FA] hover:bg-[#292131] cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#F0A7C8]" />
                          <span className="truncate">{c.name}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.texts.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[10px] font-bold text-[#AAA0B4]">متون تمرین</div>
                      {searchResults.texts.map((txt) => (
                        <button
                          key={txt.id}
                          type="button"
                          onClick={() => {
                            onSelectPracticeText(txt);
                            setSearchFocused(false);
                            setQuery('');
                          }}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs text-[#F7F3FA] hover:bg-[#292131] cursor-pointer"
                        >
                          <Mic className="w-3.5 h-3.5 text-[#9B6BE0]" />
                          <span className="truncate">{txt.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden xl:block">
            <PWAInstallButton />
          </div>

          <div ref={notifWrapRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="اعلان‌ها"
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition cursor-pointer relative ${
                notifOpen
                  ? 'bg-[#292131] border-[#9B6BE0] text-[#F7F3FA]'
                  : 'bg-[#211B29] border-[#382D42] text-[#AAA0B4] hover:text-[#F7F3FA] hover:border-[#9B6BE0]/50'
              }`}
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-[#D66BA6] absolute top-2 left-2" />
              )}
            </button>
            <NotificationPanel
              isOpen={notifOpen}
              onClose={() => setNotifOpen(false)}
              items={notifications}
            />
          </div>

          {currentUser ? (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className={`h-10 py-1 pr-1 pl-3 rounded-full border text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                activeTab === 'profile'
                  ? 'bg-[#292131] border-[#9B6BE0] text-[#F7F3FA]'
                  : 'bg-[#211B29] border-[#382D42] hover:border-[#9B6BE0]/60 text-[#F7F3FA]'
              }`}
            >
              {currentUser.avatarId ? (
                <LiteraryAvatar
                  avatarId={currentUser.avatarId}
                  displayName={currentUser.displayName}
                  size="xs"
                />
              ) : (
                <span className="w-7 h-7 rounded-full bg-[#15121B] border border-[#382D42] flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5 text-[#F0A7C8]" />
                </span>
              )}
              <span className="hidden md:inline max-w-[92px] truncate">
                {currentUser.displayName}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-10 px-3.5 rounded-full bg-[#211B29] hover:bg-[#292131] border border-[#382D42] text-xs font-bold text-[#F7F3FA] flex items-center gap-1.5 transition cursor-pointer"
            >
              <User className="w-3.5 h-3.5 text-[#F0A7C8]" />
              <span>ورود</span>
            </button>
          )}

          <button
            type="button"
            onClick={onPublish}
            className="h-10 px-3.5 sm:px-4 rounded-full bg-[#9B6BE0] hover:bg-[#B184EE] text-[#15121B] text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden sm:inline">انتشار</span>
          </button>
        </div>
      </div>

    </header>

      {/* Mobile Drawer Menu for secondary sections — rendered outside the sticky header so its stacking context cannot clip it */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden fixed inset-x-0 top-16 z-[90] h-[calc(100dvh-4rem)] bg-black/70 backdrop-blur-sm flex"
          >
            <motion.nav
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              aria-label="منوی کامل نوا"
              className="w-72 max-w-[85vw] h-full bg-[#211B29] border-l border-[#382D42] p-4 overflow-y-auto space-y-5 text-right"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-[#F7F3FA]">بخش‌های نوا</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="بستن منو"
                  className="p-2 rounded-xl bg-[#15121B] border border-[#382D42] text-[#F7F3FA] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                {PRIMARY_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-[#9B6BE0]/18 text-[#F7F3FA] border border-[#9B6BE0]/40'
                          : 'text-[#AAA0B4] hover:text-[#F7F3FA] hover:bg-[#292131]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-[#9B6BE0]' : ''}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-[#382D42] pt-4 space-y-1">
                <div className="px-3.5 pb-1 text-[11px] font-bold text-[#AAA0B4]">
                  ابزارهای استودیو و سرگرمی
                </div>
                {SECONDARY_TOOL_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-[#D66BA6]/18 text-[#F7F3FA] border border-[#D66BA6]/40'
                          : 'text-[#AAA0B4] hover:text-[#F7F3FA] hover:bg-[#292131]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-[#D66BA6]' : ''}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-[#382D42] pt-3 space-y-3">
                <PWAInstallButton />
                <a
                  href="/?admin=1"
                  className="block px-3.5 py-2 text-xs font-semibold text-[#AAA0B4] hover:text-[#F7F3FA] transition"
                >
                  ورود مدیریت
                </a>
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

interface NavigationSidebarProps {
  activeTab: AppNavTab;
  onNavigate: (tab: AppNavTab) => void;
  onOpenShare: () => void;
}

export function NavigationSidebar({
  activeTab,
  onNavigate,
  onOpenShare,
}: NavigationSidebarProps) {
  return (
    <aside className="hidden lg:flex flex-col justify-between sticky top-20 h-[calc(100vh-6rem)] bg-[#211B29] border border-[#382D42] rounded-2xl p-3 overflow-y-auto scrollbar-thin text-right">
      <div className="space-y-5">
        <nav aria-label="ناوبری اصلی" className="space-y-1">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#9B6BE0]/18 text-[#F7F3FA] border border-[#9B6BE0]/35'
                    : 'text-[#AAA0B4] border border-transparent hover:text-[#F7F3FA] hover:bg-[#292131]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#9B6BE0]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#382D42] pt-4 space-y-1">
          <div className="px-3 pb-1 text-[10px] font-bold text-[#AAA0B4]">
            ابزارهای استودیو
          </div>
          {SECONDARY_TOOL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#D66BA6]/18 text-[#F7F3FA] border border-[#D66BA6]/35'
                    : 'text-[#AAA0B4] border border-transparent hover:text-[#F7F3FA] hover:bg-[#292131]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#D66BA6]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#382D42] pt-3 mt-4 space-y-1.5">
        <button
          type="button"
          onClick={onOpenShare}
          className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-[#F0A7C8] hover:bg-[#292131] transition text-right cursor-pointer"
        >
          معرفی نوا به دوستان
        </button>
      </div>
    </aside>
  );
}

interface MobileBottomNavProps {
  activeTab: AppNavTab;
  onNavigate: (tab: AppNavTab) => void;
  onPublish: () => void;
}

export function MobileBottomNav({ activeTab, onNavigate, onPublish }: MobileBottomNavProps) {
  return (
    <nav
      aria-label="ناوبری پایین موبایل"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-[60px] bg-[#15121B]/95 backdrop-blur-md border-t border-[#382D42] px-2 flex items-center justify-around"
    >
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] min-h-[44px] text-[10px] font-bold transition cursor-pointer ${
          activeTab === 'home' ? 'text-[#9B6BE0]' : 'text-[#AAA0B4]'
        }`}
      >
        <Home className="w-5 h-5" />
        <span>خانه</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('discover')}
        className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] min-h-[44px] text-[10px] font-bold transition cursor-pointer ${
          activeTab === 'discover' ? 'text-[#9B6BE0]' : 'text-[#AAA0B4]'
        }`}
      >
        <Compass className="w-5 h-5" />
        <span>کشف</span>
      </button>

      <button
        type="button"
        onClick={onPublish}
        aria-label="انتشار اجرای جدید"
        className="w-11 h-11 rounded-full bg-[#9B6BE0] text-[#15121B] flex items-center justify-center cursor-pointer shrink-0"
      >
        <Plus className="w-5 h-5 stroke-[2.5]" />
      </button>

      <button
        type="button"
        onClick={() => onNavigate('community')}
        className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] min-h-[44px] text-[10px] font-bold transition cursor-pointer ${
          activeTab === 'community' ? 'text-[#9B6BE0]' : 'text-[#AAA0B4]'
        }`}
      >
        <Users className="w-5 h-5" />
        <span>جامعه</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('profile')}
        className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] min-h-[44px] text-[10px] font-bold transition cursor-pointer ${
          activeTab === 'profile' ? 'text-[#9B6BE0]' : 'text-[#AAA0B4]'
        }`}
      >
        <Library className="w-5 h-5" />
        <span>کتابخانه</span>
      </button>
    </nav>
  );
}
