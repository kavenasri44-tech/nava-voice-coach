import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { signRadioToken, verifyRadioToken } from './shared/radioToken.ts';
import {
  constantTimeEqualStrings,
  hashAdminPassword,
  signAdminSessionToken,
  verifyAdminPasswordHash,
  verifyAdminSessionToken,
} from './shared/adminToken.ts';
import {
  hashUserPassword,
  normalizeUserEmail,
  normalizeUserPhone,
  parseLoginIdentifier,
  signUserSessionToken,
  verifyUserPasswordHash,
  verifyUserSessionToken,
} from './shared/userToken.ts';
import {
  buildPodcastRssXml,
  DEFAULT_PODCAST_OWNER_EMAIL,
  normalizeRssAudioMime,
} from './shared/podcastRss.ts';
import { buildRobotsTxt, buildSitemapXml } from './shared/seo.ts';
import {
  createIsolatedLexiconEngine,
  handlePublicLexiconApiRequest,
  lookupLexiconBridgeEntry,
} from './shared/lexiconStore.ts';
import { DEFAULT_LEXICON_API_POLICIES } from './shared/persianLexicon.ts';
import { sanitizeAvatarId } from './shared/avatars.ts';
import {
  COMMUNITY_MAX_AUDIO_BYTES,
  COMMUNITY_MAX_VIDEO_BYTES,
  CommunityMediaType,
  inferMediaExtension,
  normalizeCommunityMediaMime,
  parseByteRangeHeader,
  sanitizeCommunityCategory,
  sanitizeReportReason,
} from './shared/community.ts';
import {
  DEFAULT_SITE_CONFIG,
  sanitizeSiteConfig,
  SiteConfig,
} from './shared/siteConfig.ts';
import {
  AdminAgentState,
  buildVerifiedWeeklyDraftFallback,
  ContentSectionGroup,
  EMPTY_AGENT_STATE,
  sanitizeAdminAgentState,
  sanitizeTrackReview,
  sanitizeWeeklyBundle,
  sanitizeWeeklyReport,
  WeeklyContentBundle,
} from './shared/adminAgent.ts';
import {
  applyStreakActivity,
  createEmptyStreakState,
  mergeGuestTrialIntoNewAccount,
  purchaseStreakFreeze,
  sanitizeStreakState,
  UserStreakState,
  XpActivityType,
} from './shared/streak.ts';
import {
  AUDIO_PROCESSING_PRESETS,
  buildSmartRadioSchedule,
  buildSrtSubtitlesFromScript,
  buildYouTubeMetadataPackage,
  DEFAULT_RADIO_SPEAKERS,
  EDUCATIONAL_TOPICS,
  evaluateRadioLicenseCompliance,
  INITIAL_ARCHIVE_SOURCES,
  INITIAL_RADIO_SHOWS,
  isSafeExternalHttpUrl,
  isValidRadioAudioMime,
  MAX_RADIO_EPISODE_AUDIO_BYTES,
  MediaLicenseRecord,
  OFFICIAL_INSTAGRAM_HANDLE,
  OFFICIAL_INSTAGRAM_URL,
  PodcastComment,
  RADIO_CATEGORIES,
  RADIO_JOB_STAGES,
  RADIO_LICENSE_LABELS,
  RadioAiAgentRole,
  RadioContentJob,
  RadioContentSource,
  RadioEpisode,
  RadioIntelApproval,
  RadioIntelContent,
  RadioIntelContentKind,
  RadioIntelLicense,
  RadioIntelLicenseType,
  RadioIntelPlayHistory,
  RadioIntelProgram,
  RadioIntelQualityCheck,
  RadioIntelRightStatus,
  RadioIntelScript,
  RadioIntelSource,
  RadioIntelSourceKind,
  RadioIntelSpeaker,
  RadioIntelStore,
  RadioJobStage,
  RadioLicenseScope,
  RadioSchedulePlanKind,
  RadioScheduleSlot,
  RadioShow,
  RadioSuggestion,
  resolveCurrentSchedulePlayback,
  TALK_SHOW_FORMATS,
  createIsolatedControlCenterStore,
  handleStage5RadioBridgePreview,
  handleStage6DailyPlanPreview,
  handleStage7ControlCenter,
  YoutubePrivacyStatus,
  YoutubePublicationRecord,
} from './shared/radio2.ts';
import { VERIFIED_POEM_BANK } from './shared/adminAgent.ts';
import {
  AI_AGENTS,
  AiAccessLevel,
  AiActivityLogEntry,
  AiAgentId,
  AiApprovalRequest,
  AiCalendarChannel,
  AiCalendarEntry,
  AiCalendarStatus,
  AiChatMessage,
  AiManagerTask,
  AiTaskStatus,
  buildIdempotencyKey,
  buildLiveSeoAudit,
  checkPersianSpellingBasics,
  checkPoemDuplicate,
  getAgentSpec,
  IntegrationStatus,
  ManagedPoemRecord,
  planTasksFromCommandFallback,
  PoemLicenseStatus,
  computeContentHash,
  computeOpportunityScore,
  deriveReferralCode,
  getAmbassadorTier,
  GrowthAttributionEvent,
  GrowthAttributionRow,
  GrowthCampaign,
  GrowthCampaignStatus,
  GrowthCostType,
  GrowthEventType,
  GrowthOpportunityCategory,
  GrowthOpportunityStatus,
  GrowthReferralRecord,
  GrowthReportRecord,
  GrowthSocialChannel,
  GrowthSocialDraft,
  INITIAL_DISCOVERY_SOURCES,
  OutreachConsentStatus,
  OutreachContact,
  OutreachRole,
  OutreachStatus,
  PromotionOpportunity,
  sanitizeUtmValue,
  buildVoiceFallbackDomains,
  detectSensitiveVoiceIntent,
  VOICE_DOMAIN_META,
  VoiceActionType,
  VoiceAssistantName,
  VoiceCommanderState,
  VoiceDetailLevel,
  VoiceDomainId,
  VoiceLanguage,
  VoicePendingConfirmation,
  VoiceProvidersStatus,
  VoiceSessionRecord,
  VoiceTurnRecord,
} from './shared/aiManager.ts';

dotenv.config();

interface StoredRadioTrack {
  id: string;
  performerName: string;
  title: string;
  author: string;
  farsiCategory: string;
  category?: string;
  scoreOverall: number;
  coachFeedback: string;
  durationSeconds: number;
  mimeType: string;
  fileName: string;
  byteSize?: number;
  likes: number;
  status?: 'pending' | 'approved';
  userId?: string;
  createdAt: string;
}

interface StoredUser {
  id: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  passwordHash: string;
  specialty: 'all' | 'singing' | 'voiceover' | 'instrument';
  favoriteInstrument: string;
  bio: string;
  avatarId?: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredUserHistoryItem {
  id: string;
  userId: string;
  date: string;
  title: string;
  category: 'singing' | 'voiceover' | 'dialogue' | 'instrument';
  score_overall: number;
  score_pitch: number;
  score_pacing: number;
  score_articulation: number;
  score_emotion: number;
  durationSeconds: number;
  radioQualified: boolean;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const AUDIO_DIR = path.join(DATA_DIR, 'radio-audio');
const TRACKS_FILE = path.join(DATA_DIR, 'radio-tracks.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'radio-admin.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const USER_HISTORY_FILE = path.join(DATA_DIR, 'user-history.json');
const SITE_CONFIG_FILE = path.join(DATA_DIR, 'site-config.json');
const AGENT_STATE_FILE = path.join(DATA_DIR, 'admin-agent.json');
const WEEKLY_CONTENT_FILE = path.join(DATA_DIR, 'weekly-content.json');
const USER_STREAKS_FILE = path.join(DATA_DIR, 'user-streaks.json');
const COMMUNITY_MEDIA_DIR = path.join(DATA_DIR, 'community-media');
const COMMUNITY_POSTS_FILE = path.join(DATA_DIR, 'community-posts.json');
const COMMUNITY_LIKES_FILE = path.join(DATA_DIR, 'community-likes.json');
const COMMUNITY_COMMENTS_FILE = path.join(DATA_DIR, 'community-comments.json');
const COMMUNITY_FOLLOWS_FILE = path.join(DATA_DIR, 'community-follows.json');
const COMMUNITY_REPORTS_FILE = path.join(DATA_DIR, 'community-reports.json');
const RADIO2_MEDIA_DIR = path.join(DATA_DIR, 'radio2-media');
const RADIO2_STORE_FILE = path.join(DATA_DIR, 'radio2-store.json');
const RADIO_INTEL_STORE_FILE = path.join(DATA_DIR, 'radio-intel-store.json');
const AI_MANAGER_STORE_FILE = path.join(DATA_DIR, 'ai-manager-store.json');
const EPHEMERAL_ADMIN_SECRET = crypto.randomBytes(32).toString('hex');

interface LocalAiManagerStore {
  tasks: AiManagerTask[];
  approvals: AiApprovalRequest[];
  logs: AiActivityLogEntry[];
  calendar: AiCalendarEntry[];
  chat: AiChatMessage[];
  poems: ManagedPoemRecord[];
  campaigns: GrowthCampaign[];
  opportunities: PromotionOpportunity[];
  outreach: OutreachContact[];
  socialDrafts: GrowthSocialDraft[];
  referrals: GrowthReferralRecord[];
  events: GrowthAttributionEvent[];
  growthReports: GrowthReportRecord[];
  voiceSessions: VoiceSessionRecord[];
}

function emptyAiManagerStore(): LocalAiManagerStore {
  const now = new Date().toISOString();
  return {
    tasks: [],
    approvals: [],
    logs: [],
    calendar: [],
    chat: [],
    poems: [],
    campaigns: [],
    opportunities: INITIAL_DISCOVERY_SOURCES.map((s, idx) => ({
      id: `opp_seed_${idx + 1}`,
      title: s.title,
      sourceUrl: s.sourceUrl,
      category: s.category,
      audienceFit: s.audienceFit,
      authority: s.authority,
      costType: s.costType,
      estimatedReach: s.estimatedReach,
      score: computeOpportunityScore(s.audienceFit, s.authority, s.costType, s.estimatedReach),
      tailoredPitch: '',
      status: 'discovered',
      resultNote: s.resultNote,
      antiSpamChecked: true,
      createdAt: now,
      updatedAt: now,
    })),
    outreach: [],
    socialDrafts: [],
    referrals: [],
    events: [],
    growthReports: [],
    voiceSessions: [],
  };
}

async function readAiManagerStore(): Promise<LocalAiManagerStore> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(AI_MANAGER_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalAiManagerStore>;
    const seed = emptyAiManagerStore();
    return {
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      approvals: Array.isArray(parsed.approvals) ? parsed.approvals : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      calendar: Array.isArray(parsed.calendar) ? parsed.calendar : [],
      chat: Array.isArray(parsed.chat) ? parsed.chat : [],
      poems: Array.isArray(parsed.poems) ? parsed.poems : [],
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : [],
      opportunities: Array.isArray(parsed.opportunities) && parsed.opportunities.length > 0 ? parsed.opportunities : seed.opportunities,
      outreach: Array.isArray(parsed.outreach) ? parsed.outreach : [],
      socialDrafts: Array.isArray(parsed.socialDrafts) ? parsed.socialDrafts : [],
      referrals: Array.isArray(parsed.referrals) ? parsed.referrals : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
      growthReports: Array.isArray(parsed.growthReports) ? parsed.growthReports : [],
      voiceSessions: Array.isArray(parsed.voiceSessions) ? parsed.voiceSessions : [],
    };
  } catch {
    const empty = emptyAiManagerStore();
    await fs.writeFile(AI_MANAGER_STORE_FILE, JSON.stringify(empty, null, 2), 'utf-8');
    return empty;
  }
}

async function writeAiManagerStore(store: LocalAiManagerStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(AI_MANAGER_STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function pushAiLog(
  store: LocalAiManagerStore,
  entry: Omit<AiActivityLogEntry, 'id' | 'createdAt'>
): void {
  store.logs.unshift({
    ...entry,
    id: `log_${crypto.randomUUID().slice(0, 10)}`,
    createdAt: new Date().toISOString(),
  });
  if (store.logs.length > 300) {
    store.logs = store.logs.slice(0, 300);
  }
}

function buildLocalIntegrations(): IntegrationStatus[] {
  const geminiOk = Boolean(process.env.GEMINI_API_KEY);
  const telegramOk = Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHANNEL_ID);
  const youtubeOk = Boolean(
    process.env.YOUTUBE_CLIENT_ID &&
      process.env.YOUTUBE_CLIENT_SECRET &&
      process.env.YOUTUBE_REFRESH_TOKEN
  );
  const instagramOk = Boolean(process.env.INSTAGRAM_ACCESS_TOKEN && process.env.INSTAGRAM_ACCOUNT_ID);
  const gscOk = Boolean(process.env.GSC_SITE_URL && process.env.GSC_ACCESS_TOKEN);
  const ttsOk = Boolean(process.env.TTS_API_URL && process.env.TTS_API_KEY);
  return [
    {
      id: 'gemini',
      name: 'سرویس هوش مصنوعی مرکزی',
      category: 'مغز پردازشی ایجنت‌ها',
      configured: geminiOk,
      statusLabel: geminiOk ? 'متصل و فعال' : 'تنظیم‌نشده',
      requiredEnvVars: ['GEMINI_API_KEY'],
      capabilities: ['گفت‌وگو و برنامه‌ریزی', 'تولید متن و سناریو', 'تحلیل سئو و محتوا'],
      fallbackMode: 'برنامه‌ریزی پایه‌ای وظایف بدون تولید متن هوشمند',
    },
    {
      id: 'telegram',
      name: 'ربات کانال تلگرام نوا',
      category: 'شبکه اجتماعی',
      configured: telegramOk,
      statusLabel: telegramOk ? 'متصل (ارسال پس از تایید مدیر)' : 'غیرفعال — حالت کپی و ارسال دستی',
      requiredEnvVars: ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHANNEL_ID'],
      capabilities: ['ارسال پیام به کانال رسمی', 'معرفی پادکست و چالش‌ها'],
      fallbackMode: 'آماده‌سازی متن کامل جهت کپی و انتشار دستی',
    },
    {
      id: 'youtube',
      name: 'کانال یوتوب نوا',
      category: 'ویدیو و پادکست',
      configured: youtubeOk,
      statusLabel: youtubeOk ? 'کلید ثبت شده (نیازمند تبدیل ویدیو سرور)' : 'غیرفعال — بسته دانلودی آماده',
      requiredEnvVars: ['YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET', 'YOUTUBE_REFRESH_TOKEN'],
      capabilities: ['عنوان، توضیحات و تگ استاندارد', 'زیرنویس فارسی', 'آماده‌سازی ویدیوی موج صوتی'],
      fallbackMode: 'دانلود مستقیم ویدیوی ۱۶:۹ و ۹:۱۶ همراه زیرنویس و توضیحات',
    },
    {
      id: 'instagram',
      name: 'اینستاگرام نوا',
      category: 'شبکه اجتماعی',
      configured: instagramOk,
      statusLabel: instagramOk ? 'متصل' : 'غیرفعال — تولید کپشن و سناریو',
      requiredEnvVars: ['INSTAGRAM_ACCESS_TOKEN', 'INSTAGRAM_ACCOUNT_ID'],
      capabilities: ['تقویم هفتگی', 'کپشن، هشتگ و متن کاروسل', 'سناریوی ریلز و استوری'],
      fallbackMode: 'خروجی آماده برای طراحی و انتشار دستی',
    },
    {
      id: 'gsc',
      name: 'سرچ کنسول گوگل',
      category: 'سئو و جست‌وجو',
      configured: gscOk,
      statusLabel: gscOk ? 'متصل' : 'غیرفعال — بررسی فنی داخلی',
      requiredEnvVars: ['GSC_SITE_URL', 'GSC_ACCESS_TOKEN'],
      capabilities: ['گزارش کلیک و رتبه کلمات کلیدی', 'پایش وضعیت ایندکس'],
      fallbackMode: 'ممیزی فنی واقعی کد، متاتگ، نقشه سایت و داده‌های ساختاریافته',
    },
    {
      id: 'tts',
      name: 'تبدیل متن به گفتار',
      category: 'تولید صوت',
      configured: ttsOk,
      statusLabel: ttsOk ? 'متصل' : 'غیرفعال — بارگذاری دستی فایل صوتی',
      requiredEnvVars: ['TTS_API_URL', 'TTS_API_KEY'],
      capabilities: ['تولید صدای گوینده هوشمند'],
      fallbackMode: 'بارگذاری فایل صوتی ضبط‌شده در استودیو رادیو هوشمند',
    },
    {
      id: 'media',
      name: 'پردازش صوت و ویدیو',
      category: 'رسانه',
      configured: true,
      statusLabel: 'فعال در مرورگر مدیر',
      requiredEnvVars: [],
      capabilities: ['تولید ویدیوی موج صوتی ۱۶:۹ و ۹:۱۶', 'پخش جریانی و کارت اشتراک‌گذاری'],
      fallbackMode: 'پردازش امن درون مرورگر بدون نیاز به سرور ویدیو',
    },
  ];
}
const EPHEMERAL_USER_SECRET = crypto.randomBytes(32).toString('hex');

interface LocalRadio2Approval {
  id: string;
  jobId: string;
  episodeId: string | null;
  action: 'approved' | 'published';
  note: string;
  createdAt: string;
}

interface LocalRadio2Store {
  shows: RadioShow[];
  episodes: RadioEpisode[];
  schedule: RadioScheduleSlot[];
  licenses: MediaLicenseRecord[];
  jobs: RadioContentJob[];
  youtubePublications: YoutubePublicationRecord[];
  suggestions: RadioSuggestion[];
  likes: Array<{ episodeId: string; userId: string }>;
  bookmarks: Array<{ episodeId: string; userId: string }>;
  comments: PodcastComment[];
  pollVotes: Array<{ episodeId: string; userId: string; optionId: string }>;
  playHistory: Array<{ id: string; episodeId: string; listenerKey: string; listenSeconds: number; completionPct: number; createdAt: string }>;
  approvals: LocalRadio2Approval[];
  audioIndex: Record<string, { fileName: string; mimeType: string; byteSize: number }>;
}

function createSeededRadio2Store(): LocalRadio2Store {
  return {
    shows: INITIAL_RADIO_SHOWS.map((s) => ({
      ...s,
      episodesCount: 0,
      totalPlays: 0,
    })),
    episodes: [],
    schedule: [],
    licenses: [],
    jobs: [],
    youtubePublications: [],
    suggestions: [],
    likes: [],
    bookmarks: [],
    comments: [],
    pollVotes: [],
    playHistory: [],
    approvals: [],
    audioIndex: {},
  };
}

function sanitizeSafeId(value: string): string {
  return String(value || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96);
}

function resolveSafeRadio2MediaPath(fileName: string): string | null {
  const safeName = path.basename(fileName);
  if (!safeName || safeName !== fileName) return null;
  const resolvedRoot = path.resolve(RADIO2_MEDIA_DIR) + path.sep;
  const resolvedTarget = path.resolve(RADIO2_MEDIA_DIR, safeName);
  if (!resolvedTarget.startsWith(resolvedRoot)) return null;
  return resolvedTarget;
}

async function readRadio2Store(): Promise<LocalRadio2Store> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(RADIO2_MEDIA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(RADIO2_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalRadio2Store>;
    const seed = createSeededRadio2Store();
    const existingShowIds = new Set((parsed.shows || []).map((s) => s.id));
    const mergedShows = [
      ...(parsed.shows || []),
      ...seed.shows.filter((s) => !existingShowIds.has(s.id)),
    ].sort((a, b) => a.sortOrder - b.sortOrder);
    return {
      shows: mergedShows,
      episodes: Array.isArray(parsed.episodes) ? parsed.episodes : [],
      schedule: Array.isArray(parsed.schedule) ? parsed.schedule : [],
      licenses: Array.isArray(parsed.licenses) ? parsed.licenses : [],
      jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [],
      youtubePublications: Array.isArray(parsed.youtubePublications) ? parsed.youtubePublications : [],
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
      likes: Array.isArray(parsed.likes) ? parsed.likes : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      comments: Array.isArray(parsed.comments) ? parsed.comments : [],
      pollVotes: Array.isArray(parsed.pollVotes) ? parsed.pollVotes : [],
      playHistory: Array.isArray(parsed.playHistory) ? parsed.playHistory : [],
      approvals: Array.isArray(parsed.approvals) ? parsed.approvals : [],
      audioIndex: parsed.audioIndex && typeof parsed.audioIndex === 'object' ? parsed.audioIndex : {},
    };
  } catch {
    const seeded = createSeededRadio2Store();
    await fs.writeFile(RADIO2_STORE_FILE, JSON.stringify(seeded, null, 2), 'utf-8');
    return seeded;
  }
}

async function writeRadio2Store(store: LocalRadio2Store): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(RADIO2_STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function createSeededRadioIntelStore(): RadioIntelStore {
  const now = new Date().toISOString();
  return {
    sources: INITIAL_ARCHIVE_SOURCES.map((s) => ({
      ...s,
      requiresPerFileCheck: true,
      verifiedStatus: 'cataloged',
      lastCheckedAt: null,
      createdAt: now,
    })),
    content: [],
    licenses: [],
    speakers: DEFAULT_RADIO_SPEAKERS.map((sp) => ({ ...sp })),
    scripts: [],
    qualityChecks: [],
    programs: [],
    playHistory: [],
    approvals: [],
  };
}

async function readRadioIntelStore(): Promise<RadioIntelStore> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(RADIO2_MEDIA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(RADIO_INTEL_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<RadioIntelStore>;
    const seed = createSeededRadioIntelStore();
    const existingSourceIds = new Set((parsed.sources || []).map((s) => s.id));
    const existingSpeakerIds = new Set((parsed.speakers || []).map((s) => s.id));
    return {
      sources: [
        ...(Array.isArray(parsed.sources) ? parsed.sources : []),
        ...seed.sources.filter((s) => !existingSourceIds.has(s.id)),
      ],
      content: Array.isArray(parsed.content) ? parsed.content : [],
      licenses: Array.isArray(parsed.licenses) ? parsed.licenses : [],
      speakers: [
        ...(Array.isArray(parsed.speakers) ? parsed.speakers : []),
        ...seed.speakers.filter((s) => !existingSpeakerIds.has(s.id)),
      ],
      scripts: Array.isArray(parsed.scripts) ? parsed.scripts : [],
      qualityChecks: Array.isArray(parsed.qualityChecks) ? parsed.qualityChecks : [],
      programs: Array.isArray(parsed.programs) ? parsed.programs : [],
      playHistory: Array.isArray(parsed.playHistory) ? parsed.playHistory : [],
      approvals: Array.isArray(parsed.approvals) ? parsed.approvals : [],
    };
  } catch {
    const seeded = createSeededRadioIntelStore();
    await fs.writeFile(RADIO_INTEL_STORE_FILE, JSON.stringify(seeded, null, 2), 'utf-8');
    return seeded;
  }
}

async function writeRadioIntelStore(store: RadioIntelStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(RADIO_INTEL_STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function analyzeWavBufferQuality(
  buffer: Buffer,
  presetId: string
): Omit<RadioIntelQualityCheck, 'id' | 'targetType' | 'targetId' | 'targetTitle' | 'checkedAt'> {
  const preset =
    AUDIO_PROCESSING_PRESETS.find((p) => p.id === presetId) || AUDIO_PROCESSING_PRESETS[0];
  const issues: string[] = [];
  const recommendations: string[] = [];

  if (buffer.length < 44 || buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
    return {
      presetId: preset.id,
      durationSeconds: 0,
      sampleRate: 0,
      channels: 0,
      rmsDb: -96,
      peakDb: -96,
      noiseFloorDb: -96,
      estimatedSnrDb: 0,
      clippingRatioPct: 0,
      silenceRatioPct: 100,
      passed: false,
      issues: ['فرمت فایل ورودی موج استاندارد نیست؛ فقط فایل‌های صوتی معتبر قابل بررسی دقیق هستند.'],
      recommendations: ['فایل صوتی را با قالب استاندارد موج ۱۶ بیتی ذخیره یا مجدداً تولید کنید.'],
    };
  }

  let sampleRate = 24000;
  let channels = 1;
  let bitsPerSample = 16;
  let dataOffset = -1;
  let dataSize = 0;

  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const payloadStart = offset + 8;
    if (chunkId === 'fmt ' && chunkSize >= 16 && payloadStart + 16 <= buffer.length) {
      channels = Math.max(1, buffer.readUInt16LE(payloadStart + 2));
      sampleRate = Math.max(8000, buffer.readUInt32LE(payloadStart + 4));
      bitsPerSample = buffer.readUInt16LE(payloadStart + 14);
    } else if (chunkId === 'data') {
      dataOffset = payloadStart;
      dataSize = Math.min(chunkSize, buffer.length - payloadStart);
      break;
    }
    offset = payloadStart + chunkSize + (chunkSize % 2);
  }

  if (dataOffset < 0 || dataSize <= 0 || bitsPerSample !== 16) {
    return {
      presetId: preset.id,
      durationSeconds: 0,
      sampleRate,
      channels,
      rmsDb: -96,
      peakDb: -96,
      noiseFloorDb: -96,
      estimatedSnrDb: 0,
      clippingRatioPct: 0,
      silenceRatioPct: 100,
      passed: false,
      issues: ['ساختار نمونه صوتی برای تحلیل فنی کافی نیست (پشتیبانی از موج ۱۶ بیتی).'],
      recommendations: ['خروجی صوتی را با کیفیت ۱۶ بیت و نرخ نمونه‌برداری ۲۴ یا ۴۴٫۱ کیلوهرتز تهیه کنید.'],
    };
  }

  const totalSamples = Math.floor(dataSize / 2);
  const frameCount = Math.floor(totalSamples / channels);
  const durationSeconds = Number((frameCount / sampleRate).toFixed(2));
  const step = Math.max(1, Math.floor(totalSamples / 200000));

  let sumSq = 0;
  let count = 0;
  let peak = 0;
  let clipped = 0;
  let silent = 0;
  const blockSize = Math.max(1, Math.floor((sampleRate * 0.05) / step));
  const blockRmsValues: number[] = [];
  let blkSumSq = 0;
  let blkCount = 0;

  for (let i = 0; i < totalSamples; i += step) {
    const sample = buffer.readInt16LE(dataOffset + i * 2) / 32768;
    const abs = Math.abs(sample);
    sumSq += sample * sample;
    count += 1;
    if (abs > peak) peak = abs;
    if (abs >= 0.985) clipped += 1;
    if (abs < 0.008) silent += 1;
    blkSumSq += sample * sample;
    blkCount += 1;
    if (blkCount >= blockSize) {
      blockRmsValues.push(Math.sqrt(blkSumSq / blkCount));
      blkSumSq = 0;
      blkCount = 0;
    }
  }

  const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
  const toDb = (v: number) => (v <= 0.00001 ? -96 : Number((20 * Math.log10(v)).toFixed(1)));
  const rmsDb = toDb(rms);
  const peakDb = toDb(peak);
  const clippingRatioPct = count > 0 ? Number(((clipped / count) * 100).toFixed(2)) : 0;
  const silenceRatioPct = count > 0 ? Number(((silent / count) * 100).toFixed(1)) : 100;

  blockRmsValues.sort((a, b) => a - b);
  const noiseSample = blockRmsValues.length > 0 ? blockRmsValues[Math.floor(blockRmsValues.length * 0.1)] : 0.0001;
  const noiseFloorDb = toDb(Math.max(0.00002, noiseSample));
  const estimatedSnrDb = Number(Math.max(0, rmsDb - noiseFloorDb).toFixed(1));

  if (durationSeconds < 1.5) {
    issues.push('مدت فایل صوتی بیش از حد کوتاه است.');
  }
  if (rmsDb < -34) {
    issues.push('سطح بلندی صدا بسیار ضعیف است.');
    recommendations.push(`تقویت و نرمال‌سازی صدا تا محدوده ${preset.targetRmsDb} دسی‌بل توصیه می‌شود.`);
  }
  if (peakDb > preset.maxPeakDb && clippingRatioPct > preset.maxClippingPct) {
    issues.push('اعوجاج یا بریدگی موج صدا تشخیص داده شد.');
    recommendations.push('کاهش بهره ورودی و اعمال محدودکننده سقف اوج صدا لازم است.');
  }
  if (estimatedSnrDb < preset.minSnrDb && rmsDb > -40) {
    issues.push('نسبت سیگنال به نویز کمتر از استاندارد پخش رادیویی است.');
    recommendations.push('کاهش نویز زمینه و فیلتر فرکانس‌های بم ناخواسته توصیه می‌شود.');
  }
  if (silenceRatioPct > preset.maxSilencePct) {
    issues.push('درصد سکوت فایل بیشتر از حد مجاز برنامه رادیویی است.');
    recommendations.push('کوتاه‌سازی وقفه‌های طولانی پیش از انتشار پیشنهاد می‌شود.');
  }
  if (issues.length === 0) {
    recommendations.push(preset.eqNote);
  }

  return {
    presetId: preset.id,
    durationSeconds,
    sampleRate,
    channels,
    rmsDb,
    peakDb,
    noiseFloorDb,
    estimatedSnrDb,
    clippingRatioPct,
    silenceRatioPct,
    passed: issues.length === 0,
    issues,
    recommendations,
  };
}

function hydrateRadio2Episode(store: LocalRadio2Store, ep: RadioEpisode, userId: string | null): RadioEpisode {
  const show = store.shows.find((s) => s.id === ep.showId);
  const license = ep.licenseId ? store.licenses.find((l) => l.id === ep.licenseId) : undefined;
  const likesCount = store.likes.filter((l) => l.episodeId === ep.id).length;
  const bookmarksCount = store.bookmarks.filter((b) => b.episodeId === ep.id).length;
  const commentsCount = store.comments.filter((c) => c.episodeId === ep.id).length;
  const plays = store.playHistory.filter((p) => p.episodeId === ep.id);
  const avgCompletionPct = plays.length
    ? Math.round(plays.reduce((acc, p) => acc + p.completionPct, 0) / plays.length)
    : 0;
  const userVote = userId
    ? store.pollVotes.find((v) => v.episodeId === ep.id && v.userId === userId)?.optionId || null
    : null;
  const pollOptions = (ep.pollOptions || []).map((opt) => ({
    ...opt,
    votes: store.pollVotes.filter((v) => v.episodeId === ep.id && v.optionId === opt.id).length,
  }));
  return {
    ...ep,
    showTitle: show?.title || ep.showTitle || '',
    licenseLabel: license ? RADIO_LICENSE_LABELS[license.scope] : ep.licenseLabel,
    youtubeAllowed: license ? license.youtubeAllowed : ep.youtubeAllowed ?? false,
    aiDisclosureRequired: license ? license.aiGenerated : ep.aiDisclosureRequired ?? true,
    likesCount,
    bookmarksCount,
    commentsCount,
    playsCount: Math.max(ep.playsCount || 0, plays.length),
    avgCompletionPct,
    likedByMe: userId ? store.likes.some((l) => l.episodeId === ep.id && l.userId === userId) : false,
    bookmarkedByMe: userId ? store.bookmarks.some((b) => b.episodeId === ep.id && b.userId === userId) : false,
    pollOptions,
    userVotedOptionId: userVote,
  };
}

function hydrateRadio2Shows(store: LocalRadio2Store): RadioShow[] {
  return store.shows.map((s) => {
    const showEps = store.episodes.filter((e) => e.showId === s.id && e.status === 'published');
    const totalPlays = showEps.reduce((acc, ep) => {
      const pCount = store.playHistory.filter((p) => p.episodeId === ep.id).length;
      return acc + Math.max(ep.playsCount || 0, pCount);
    }, 0);
    return {
      ...s,
      episodesCount: showEps.length,
      totalPlays,
    };
  });
}

function computeRadio2Analytics(store: LocalRadio2Store) {
  const publishedEps = store.episodes.filter((e) => e.status === 'published');
  const totalPlays = publishedEps.reduce((acc, ep) => {
    const pCount = store.playHistory.filter((p) => p.episodeId === ep.id).length;
    return acc + Math.max(ep.playsCount || 0, pCount);
  }, 0);
  const uniqueListeners = new Set(store.playHistory.map((p) => p.listenerKey)).size;
  const avgListenSeconds = store.playHistory.length
    ? Math.round(store.playHistory.reduce((a, p) => a + p.listenSeconds, 0) / store.playHistory.length)
    : 0;
  const avgCompletionPct = store.playHistory.length
    ? Math.round(store.playHistory.reduce((a, p) => a + p.completionPct, 0) / store.playHistory.length)
    : 0;
  const shows = hydrateRadio2Shows(store);
  const topShow = [...shows].sort((a, b) => b.totalPlays - a.totalPlays || b.episodesCount - a.episodesCount)[0];
  const jobsByStage: Record<RadioJobStage, number> = {
    draft: 0,
    research: 0,
    script: 0,
    audio_production: 0,
    review: 0,
    approved: 0,
    published: 0,
  };
  for (const j of store.jobs) {
    jobsByStage[j.stage] = (jobsByStage[j.stage] || 0) + 1;
  }
  return {
    totalEpisodes: publishedEps.length,
    totalPlays,
    uniqueListeners,
    avgListenSeconds,
    avgCompletionPct,
    totalLikes: store.likes.length,
    totalBookmarks: store.bookmarks.length,
    totalComments: store.comments.length,
    topShowTitle: topShow?.title || 'صبح نوا',
    jobsByStage,
    approvedJobsCount: jobsByStage.approved + jobsByStage.published,
    youtubeUploadedCount: store.youtubePublications.filter((y) => y.status === 'uploaded').length,
    youtubeReadyCount: store.youtubePublications.filter((y) => y.status === 'ready').length,
    youtubeFailedCount: store.youtubePublications.filter((y) => y.status === 'failed').length,
  };
}

function safeParseJsonObject(raw: string): Record<string, any> | null {
  try {
    const stripped = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
    return JSON.parse(stripped) as Record<string, any>;
  } catch {
    const first = raw.indexOf('{');
    const last = raw.lastIndexOf('}');
    if (first >= 0 && last > first) {
      try {
        return JSON.parse(raw.slice(first, last + 1)) as Record<string, any>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

interface StoredCommunityPost {
  id: string;
  userId: string;
  title: string;
  caption: string;
  category: 'singing' | 'poetry' | 'voiceover' | 'instrument';
  mediaType: 'audio' | 'video';
  mimeType: string;
  fileName: string;
  byteSize: number;
  durationSeconds: number;
  status: 'published' | 'hidden';
  createdAt: string;
}

interface StoredCommunityLike {
  postId: string;
  userId: string;
  createdAt: string;
}

interface StoredCommunityComment {
  id: string;
  postId: string;
  userId: string;
  text: string;
  createdAt: string;
}

interface StoredCommunityFollow {
  followerId: string;
  followingId: string;
  createdAt: string;
}

interface StoredCommunityReport {
  id: string;
  postId: string;
  reporterUserId: string;
  reason: 'inappropriate' | 'spam' | 'copyright' | 'harassment' | 'other';
  details: string;
  status: 'open' | 'dismissed' | 'actioned';
  createdAt: string;
}

async function readJsonArray<T>(filePath: string): Promise<T[]> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

async function writeJsonArray<T>(filePath: string, data: T[]) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

async function ensureLocalRadioStore() {
  await fs.mkdir(AUDIO_DIR, { recursive: true });
  await fs.mkdir(COMMUNITY_MEDIA_DIR, { recursive: true });
  for (const file of [
    TRACKS_FILE,
    USERS_FILE,
    USER_HISTORY_FILE,
    COMMUNITY_POSTS_FILE,
    COMMUNITY_LIKES_FILE,
    COMMUNITY_COMMENTS_FILE,
    COMMUNITY_FOLLOWS_FILE,
    COMMUNITY_REPORTS_FILE,
  ]) {
    try {
      await fs.access(file);
    } catch {
      await fs.writeFile(file, '[]', 'utf8');
    }
  }
}

async function readLocalTracks(): Promise<StoredRadioTrack[]> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(TRACKS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredRadioTrack[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalTracks(tracks: StoredRadioTrack[]) {
  await ensureLocalRadioStore();
  await fs.writeFile(TRACKS_FILE, JSON.stringify(tracks, null, 2), 'utf8');
}

async function readLocalUsers(): Promise<StoredUser[]> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUser[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalUsers(users: StoredUser[]) {
  await ensureLocalRadioStore();
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

async function readLocalUserHistory(): Promise<StoredUserHistoryItem[]> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(USER_HISTORY_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUserHistoryItem[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalUserHistory(items: StoredUserHistoryItem[]) {
  await ensureLocalRadioStore();
  await fs.writeFile(USER_HISTORY_FILE, JSON.stringify(items, null, 2), 'utf8');
}

async function readLocalSiteConfig(): Promise<SiteConfig> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(SITE_CONFIG_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return sanitizeSiteConfig(parsed, DEFAULT_SITE_CONFIG);
  } catch {
    return { ...DEFAULT_SITE_CONFIG };
  }
}

async function writeLocalSiteConfig(cfg: SiteConfig) {
  await ensureLocalRadioStore();
  await fs.writeFile(SITE_CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
}

async function readLocalAgentState(): Promise<AdminAgentState> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(AGENT_STATE_FILE, 'utf8');
    return sanitizeAdminAgentState(JSON.parse(raw));
  } catch {
    return { ...EMPTY_AGENT_STATE, reviews: {} };
  }
}

async function writeLocalAgentState(state: AdminAgentState) {
  await ensureLocalRadioStore();
  await fs.writeFile(AGENT_STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

async function readLocalWeeklyContent(): Promise<WeeklyContentBundle | null> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(WEEKLY_CONTENT_FILE, 'utf8');
    return sanitizeWeeklyBundle(JSON.parse(raw));
  } catch {
    return null;
  }
}

async function writeLocalWeeklyContent(bundle: WeeklyContentBundle) {
  await ensureLocalRadioStore();
  await fs.writeFile(WEEKLY_CONTENT_FILE, JSON.stringify(bundle, null, 2), 'utf8');
}

async function readLocalStreaksMap(): Promise<Record<string, UserStreakState>> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(USER_STREAKS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, UserStreakState>) : {};
  } catch {
    return {};
  }
}

async function writeLocalStreaksMap(map: Record<string, UserStreakState>) {
  await ensureLocalRadioStore();
  await fs.writeFile(USER_STREAKS_FILE, JSON.stringify(map, null, 2), 'utf8');
}

async function readLocalUserStreak(userId: string): Promise<UserStreakState> {
  const map = await readLocalStreaksMap();
  return sanitizeStreakState(map[userId]);
}

async function writeLocalUserStreak(userId: string, state: UserStreakState) {
  const map = await readLocalStreaksMap();
  map[userId] = state;
  await writeLocalStreaksMap(map);
}

function toPublicUser(user: StoredUser) {
  return {
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    phone: user.phone,
    specialty: user.specialty,
    favoriteInstrument: user.favoriteInstrument,
    bio: user.bio,
    avatarId: sanitizeAvatarId(user.avatarId),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function sanitizeSpecialty(raw: unknown): 'all' | 'singing' | 'voiceover' | 'instrument' {
  return raw === 'singing' || raw === 'voiceover' || raw === 'instrument' ? raw : 'all';
}

async function readStoredAdminHash(): Promise<string | null> {
  try {
    const raw = await fs.readFile(ADMIN_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as { passwordHash?: string };
    return typeof parsed?.passwordHash === 'string' && parsed.passwordHash ? parsed.passwordHash : null;
  } catch {
    return null;
  }
}

function getEnvAdminPassword(): string {
  return (process.env.RADIO_ADMIN_PASSWORD || '').trim();
}

function getAdminSessionSecret(): string {
  return process.env.RADIO_ADMIN_SESSION_SECRET || process.env.GEMINI_API_KEY || EPHEMERAL_ADMIN_SECRET;
}

function getUserSessionSecret(): string {
  return process.env.USER_SESSION_SECRET || process.env.RADIO_ADMIN_SESSION_SECRET || process.env.GEMINI_API_KEY || EPHEMERAL_USER_SECRET;
}

function extractBearerToken(headerValue: string | undefined): string {
  if (!headerValue || typeof headerValue !== 'string') return '';
  const match = headerValue.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

async function isRequestAdmin(req: express.Request): Promise<boolean> {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) return false;
  return verifyAdminSessionToken(token, getAdminSessionSecret());
}

async function getRequestUserId(req: express.Request): Promise<string | null> {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) return null;
  const verified = await verifyUserSessionToken(token, getUserSessionSecret());
  return verified?.userId || null;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // Dedicated v1beta client for gemini-3.5-transcribe & gemini-3.8-flash-lite-tts
  const audioAi = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  const getTokenSecret = () => process.env.GEMINI_API_KEY || 'nava-local-dev-secret';

  const MODEL_CANDIDATES = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'] as const;
  async function generateContentWithFallback(params: {
    contents: unknown;
    config: Record<string, unknown>;
  }) {
    let lastError: unknown;
    for (const model of MODEL_CANDIDATES) {
      try {
        return await ai.models.generateContent({
          model,
          contents: params.contents as any,
          config: params.config as any,
        });
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  }

  // Endpoints: Audio Analysis
  app.post('/api/analyze-audio', async (req, res) => {
    try {
      const { base64Audio, practiceText, category, mimeType, durationSeconds = 0 } = req.body;

      if (!base64Audio) {
        return res.status(400).json({ error: "محتوای صوتی دریافت نشد." });
      }

      const cleanMimeType = typeof mimeType === 'string' && mimeType.startsWith('audio/')
        ? mimeType.split(';')[0]
        : 'audio/webm';

      const safeDuration = Number(durationSeconds) || 0;
      const isInstrumentMode = category === 'instrument' || practiceText?.category === 'instrument';
      const isTextRadioEligible = Boolean(practiceText?.radioEligible);

      // Deterministic check: reject empty payloads or digital-silence WAV recordings
      let isSilentInput = base64Audio.length < 2200;
      if (!isSilentInput && cleanMimeType === 'audio/wav') {
        try {
          const rawBuf = Buffer.from(base64Audio, 'base64');
          const offset = rawBuf.length > 44 && rawBuf.toString('ascii', 0, 4) === 'RIFF' ? 44 : 0;
          let peak = 0;
          let sumSq = 0;
          let samples = 0;
          for (let i = offset; i + 1 < rawBuf.length; i += 2) {
            const sample = Math.abs(rawBuf.readInt16LE(i));
            if (sample > peak) peak = sample;
            sumSq += sample * sample;
            samples += 1;
          }
          const rms = samples > 0 ? Math.sqrt(sumSq / samples) : 0;
          if (peak < 220 || rms < 45) {
            isSilentInput = true;
          }
        } catch {
          // Ignore malformed WAV parsing and fall through
        }
      }

      if (isSilentInput) {
        return res.json({
          score_overall: 15,
          score_pitch: 12,
          score_pacing: 12,
          score_articulation: 12,
          score_emotion: 12,
          transcription: '',
          feedback_farsi: isInstrumentMode
            ? 'در فایل صوتی ارسال‌شده صدای ساز یا سیگنال واضحی شنیده نشد. لطفاً میکروفون را نزدیک ساز قرار دهید و پس از اطمینان از فعال بودن ورودی صدا دوباره بنوازید.'
            : 'در فایل صوتی ارسال‌شده صدایی شنیده نشد یا میکروفون در حالت سکوت بود. لطفاً مطمئن شوید میکروفون فعال است و با صدای رسا مجدداً ضبط کنید.',
          text_match_ok: false,
          literary_authentic: isTextRadioEligible,
          strengths: [],
          weaknesses: ['عدم دریافت سیگنال صوتی واضح از میکروفون'],
          step_by_step_exercises: isInstrumentMode
            ? [
                'بررسی فعال بودن میکروفون و قرار دادن آن در فاصله ۲۰ تا ۴۰ سانتی‌متری صفحه یا دهانه ساز.',
                'کوک کردن سیم‌ها یا بررسی نت مرجع با تیونر پیش از شروع ضبط.',
                'نواختن یک جمله کوتاه با مترونوم ملایم و تاکید واضح روی ضرب اول.',
              ]
            : [
                'بررسی فعال بودن میکروفون در تنظیمات مرورگر و سیستم.',
                'نزدیک‌تر کردن میکروفون (حدود ۱۵ سانتی‌متر) و خواندن با صدای رسا.',
                'انجام یک دم عمیق دیافراگمی پیش از فشردن دکمه ضبط.',
              ],
          radioEligible: isTextRadioEligible,
        });
      }

      console.log(`Analyzing audio. Size: ${Math.round(base64Audio.length / 1024)} KB. Duration: ${durationSeconds}s. Category: ${category}. Mime: ${cleanMimeType}`);

      const audioPart = {
        inlineData: {
          mimeType: cleanMimeType,
          data: base64Audio
        }
      };

      const instruction = isInstrumentMode
        ? `
      به عنوان یک استاد مجرب موسیقی، نوازنده ارشد و داور تخصصی سازهای ایرانی و کلاسیک (تار، سه‌تار، سنتور، پیانو، گیتار، ویولن، کمانچه، نی و سازهای کوبه‌ای) فعالیت می‌کنی.

      شنیدن و تشخیص صادقانه فایل صوتی:
      ابتدا به فایل صوتی گوش بده و در فیلد transcription یک توصیف کوتاه و دقیق فارسی از آنچه واقعاً می‌شنوی بنویس (نوع ساز یا رنگ صوتی مثلاً ساز زهی مضرابی، کلاویه‌ای، بادی یا کوبه‌ای، فواصل ملودیک، سرعت و ریتم اجرا).
      نکته مهم: تمرین‌های هنرجویی، تک‌نوازی‌های خانگی، خط ملودی ساده یا نت‌های تک‌صدایی و سازهای آکوستیک یا دیجیتال همگی اجرای معتبر موسیقی محسوب می‌شوند؛ در این موارد حتماً text_match_ok را true بگذار، آنچه می‌شنوی را در transcription توصیف کن و با دقت و انصاف روی ۴ محور زیر نمره‌دهی کن.
      فقط در صورتی که فایل صوتی کاملاً بی‌صدا، خش‌خش محض یا گفتار عادی بدون هیچ نت یا ضرب موسیقی بود، transcription را خالی ("") بگذار، text_match_ok را false ثبت کن و score_overall را بین ۱۰ تا ۲۰ قرار بده.

      اطلاعات انتخابی هنرجو:
      نوع ساز: "${practiceText?.farsiCategory || 'نوازندگی آزاد'}"
      عنوان قطعه یا دستگاه: "${practiceText?.title || 'تکنوازی آزاد'}"
      مشخصات/کوک مرجع: "${practiceText?.suggestedTempo || ''}"
      توضیحات قطعه: "${practiceText?.text || ''}"

      محورهای چهارگانه امتیازدهی نوازندگی (بین ۱۰ تا ۱۰۰):
      ۱. کوک و دقت فواصل نُت‌ها (score_pitch): بررسی کوک بودن ساز، پرده‌گیری درست، عدم فالش شدن و ثبات گام/دستگاه.
      ۲. ریتم، تمپو و کشش زمانی (score_pacing): ثبات مترونومیک، دقت دیرند نت‌ها و نظم ضرب‌ها.
      ۳. تکنیک اجرایی و وضوح صدا (score_articulation): تمیزی مضراب/آرشه/انگشت‌گذاری/ضرب، شفافیت صدادهی و نبود گز یا لرزش مزاحم.
      ۴. حس موسیقی، دینامیک و جمله‌بندی (score_emotion): فراز و فرود ملایم/قوی، تنوع رنگ صوتی و زیبایی جمله‌بندی موسیقی.

      همچنین:
      - text_match_ok: آیا در فایل صوتی نت موسیقی، ملودی، ریتم یا صدای ساز شنیده می‌شود (true) یا کاملاً سکوت/نویز/صحبت بدون ساز است (false).
      - literary_authentic: آیا این اجرای موسیقی کیفیت قابل قبول برای بررسی و پخش رادیو نوا دارد (true) یا ناقص است (false).
      - حداقل ۳ تمرین عملی و تخصصی به فارسی برای بهبود کوک، ریتم یا تکنیک این ساز ارائه بده.

      تذکر: قالب خروجی دقیقاً منطبق بر JSON زیر باشد.
      `
        : (() => {
            const contextualBrief = practiceText
              ? `تمرین انتخاب‌شده توسط کاربر (${practiceText.isCustom ? 'متن دلخواه ارسالی توسط کاربر' : 'متن منتخب آرشیو'}):\nعنوان: "${practiceText.title}"\nنویسنده/شاعر: "${practiceText.author || ''}"\nمتن مرجع: "${practiceText.text}"\nموضوع تمرین: "${category === 'singing' ? 'خوانندگی و آواز سنتی' : 'دکلمه، گویندگی و فن بیان'}"`
              : `کاربر گفتار یا آوازی آزادانه و دلبخواه ضبط کرده است که متن از پیش تعریفی ندارد. او را در مهارتهای طنین صوتی، تنفس دیافراگمی و کنترل صدا راهنمایی کنید.`;

            return `
      به عنوان یک مربی ارشد صداپیشه، استاد دوبلاژ، استاد ردیف‌های صوتی آواز و آسیب‌شناس حنجره فعالیت می‌کنی.

      قانون اول و حیاتی (ضد توهم صوتی):
      ابتدا فقط و فقط به فایل صوتی پیوست‌شده گوش بده و دقیقاً همان کلماتی را که از دهان گوینده می‌شنوی در فیلد transcription بنویس.
      هشدار اکید: هرگز متن مرجع پایین را بدون شنیدن واقعی آن در فایل صوتی در فیلد transcription کپی نکن! اگر در فایل صوتی فقط سکوت، نویز باد، خش‌خش یا کمتر از ۳ کلمه نامفهوم وجود داشت، حتماً transcription را خالی ("") بگذار، text_match_ok را false ثبت کن و score_overall را بین ۱۰ تا ۲۰ بده.

      ${contextualBrief}

      محورهای چهارگانه امتیازدهی صوتی (بین ۱۰ تا ۱۰۰):
      ۱. کنترل زیروبم صوتی و گام صوتی (Pitch): عدم نوسان ناهنجار گام صوتی، تطبیق با مخرج آواز یا دکلمه.
      ۲. ریتم صوتی کلام و تمپو (Pacing): بررسی لکنت، سرعت متناسب خوانندگی و دکلمه‌نویسی، مکث‌های نفس‌گیری دیافراگمی.
      ۳. وضوح کامل، وضوح واژه و تلفظ (Articulation): تلفظ فاقد سایش، ادای محکم کلمات بخصوص مخرج‌های ق، غ، ع و ش.
      ۴. بیان عاطفی احساس و نفوذ طنین صوتی (Emotion): انتقال شور شعر یا لحن اثر ادبی.

      همچنین:
      - در فیلد text_match_ok بررسی کن آیا صدای ضبط‌شده واقعاً گفتار یا آواز اصیل مرتبط با متن/تمرین خواسته‌شده است (true) یا سکوت، نویز، صوت بدون کلام واضح یا صحبت نامربوط است (false).
      - در فیلد literary_authentic بررسی کن آیا متن مرجع (به‌خصوص اگر متن دلخواه کاربر است) واقعاً شعر، نثر ادبی فاخر یا ترانه/آواز مناسب پخش عمومی رادیو نوا هست (true) یا متن آزمایشی، روزمره، تبلیغاتی، رکیک یا بی‌معناست (false).
      - حداقل ۳ گام یا تمرین اختصاصی متناسب با ضعف‌های این ضبط ارائه بده.

      تذکر: قالب خروجی دقیقاً منطبق بر مشخصات JSON درخواستی زیر باشد.
      `;
          })();

      const response = await generateContentWithFallback({
        contents: [audioPart, instruction],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score_overall: { type: Type.INTEGER, description: "میانگین وزنی کیفیت نهایی صدا بین 10 تا 100" },
              score_pitch: { type: Type.INTEGER, description: "امتیاز پایداری گام صوتی یا کوک ساز بین 10 تا 100" },
              score_pacing: { type: Type.INTEGER, description: "امتیاز ریتم، تمپو و مکث‌ها بین 10 تا 100" },
              score_articulation: { type: Type.INTEGER, description: "امتیاز شفافیت تلفظ یا تکنیک نوازندگی بین 10 تا 100" },
              score_emotion: { type: Type.INTEGER, description: "امتیاز احساس، طنین یا دینامیک اجرا بین 10 تا 100" },
              transcription: {
                type: Type.STRING,
                description: isInstrumentMode
                  ? "توصیف کوتاه و صادقانه فارسی از صدا، نت‌ها یا نوع ساز شنیده‌شده در فایل صوتی"
                  : "متن دقیق پیاده شده از گفتار یا آواز"
              },
              feedback_farsi: { type: Type.STRING, description: "خلاصه ارزیابی و راهنمایی‌های مربی به زبان فارسی شیرین و صمیمی" },
              text_match_ok: {
                type: Type.BOOLEAN,
                description: isInstrumentMode
                  ? "true اگر در صوت نت موسیقی، ملودی، ریتم یا صدای ساز شنیده می‌شود؛ فقط برای سکوت یا صحبت نامربوط false"
                  : "آیا اجرا واقعی و معتبر است و سکوت یا نویز یا صدای نامربوط نیست؟"
              },
              literary_authentic: { type: Type.BOOLEAN, description: "آیا اثر برای پخش رادیویی معتبر و ارزشمند است؟" },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "لیست نقاط قوی و موفقیت اجرا"
              },
              weaknesses: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "لیست ایرادها یا فرصت‌های بهبود"
              },
              step_by_step_exercises: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "۳ گام تمرینی مشخص و کاربردی برای بهبود سریع پیش از تلاش بعدی"
              }
            },
            required: [
              "score_overall",
              "score_pitch",
              "score_pacing",
              "score_articulation",
              "score_emotion",
              "transcription",
              "feedback_farsi",
              "text_match_ok",
              "literary_authentic",
              "strengths",
              "weaknesses",
              "step_by_step_exercises"
            ]
          }
        }
      });

      const jsonOutput = JSON.parse(response.text || "{}");
      const minDescLen = isInstrumentMode ? 2 : 3;
      if (jsonOutput.text_match_ok === false || String(jsonOutput.transcription || '').trim().length < minDescLen) {
        jsonOutput.text_match_ok = false;
        jsonOutput.score_overall = Math.min(Number(jsonOutput.score_overall) || 18, 25);
      }
      const isCustomLiteraryValid = !practiceText?.isCustom || jsonOutput.literary_authentic !== false;
      const qualifiesForRadio =
        isTextRadioEligible &&
        isCustomLiteraryValid &&
        safeDuration >= 8 &&
        Number(jsonOutput.score_overall) >= 90 &&
        jsonOutput.text_match_ok !== false;

      let radioEligibilityToken: string | undefined;
      if (qualifiesForRadio && practiceText) {
        radioEligibilityToken = await signRadioToken(
          {
            title: String(practiceText.title || ''),
            author: String(practiceText.author || (isInstrumentMode ? 'تک‌نوازی ساز' : 'ادبیات فارسی')),
            farsiCategory: String(practiceText.farsiCategory || 'دکلمه و آواز'),
            category: String(category || practiceText.category || ''),
            scoreOverall: Number(jsonOutput.score_overall),
            coachFeedback: String(jsonOutput.feedback_farsi || ''),
            durationSeconds: safeDuration,
            exp: Date.now() + 1000 * 60 * 30,
          },
          getTokenSecret()
        );
      }

      res.json({
        ...jsonOutput,
        radioEligible: isTextRadioEligible,
        ...(radioEligibilityToken ? { radioEligibilityToken } : {}),
      });

    } catch (err: any) {
      console.error("Audio Analysis endpoint failed:", err);
      res.status(500).json({ error: "ارتباط با سرور آنالیزور صوتی دچار اشکال شد. لطفاً اندازه ضبط را کوتاه‌تر کرده و دوباره تلاش کنید." });
    }
  });

  // Endpoints: Public Radio Broadcast Queue (Approved only)
  app.get('/api/radio/tracks', async (_req, res) => {
    try {
      const tracks = await readLocalTracks();
      res.json({
        configured: true,
        tracks: tracks
          .filter((t) => (t.status ?? 'approved') === 'approved')
          .slice()
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 30)
          .map((t) => ({
            id: t.id,
            performerName: t.performerName,
            title: t.title,
            author: t.author,
            farsiCategory: t.farsiCategory,
            category: t.category,
            scoreOverall: t.scoreOverall,
            coachFeedback: t.coachFeedback,
            durationSeconds: t.durationSeconds,
            likes: t.likes,
            status: 'approved',
            audioUrl: `/api/radio/audio/${t.id}`,
            createdAt: t.createdAt,
          })),
      });
    } catch (err) {
      console.error('Failed to read local radio tracks:', err);
      res.status(500).json({ error: 'خطا در دریافت فهرست پخش رادیو نوا.' });
    }
  });

  // Submit new qualified (+90) track -> enters Admin Pending Queue
  app.post('/api/radio/submit', async (req, res) => {
    try {
      const { performerName, base64Audio, mimeType, radioEligibilityToken } = req.body;
      const cleanName = typeof performerName === 'string' ? performerName.trim() : '';

      if (cleanName.length < 2 || cleanName.length > 60) {
        return res.status(400).json({ error: 'لطفاً نام هنری یا نام و شهر خود را (۲ تا ۶۰ حرف) وارد کنید.' });
      }
      if (!base64Audio || typeof base64Audio !== 'string') {
        return res.status(400).json({ error: 'فایل صوتی برای ارسال به رادیو یافت نشد.' });
      }
      if (base64Audio.length > 4_000_000) {
        return res.status(413).json({ error: 'حجم فایل صوتی برای پخش رادیویی بیش از حد مجاز است.' });
      }

      const verified = await verifyRadioToken(radioEligibilityToken, getTokenSecret());
      if (!verified) {
        return res.status(403).json({ error: 'مجوز ارسال به رادیو معتبر نیست یا منقضی شده است. لطفاً مجدداً ارزیابی بگیرید.' });
      }

      const cleanMimeType = typeof mimeType === 'string' && mimeType.startsWith('audio/')
        ? mimeType.split(';')[0]
        : 'audio/webm';
      const id = crypto.randomUUID();
      const ext = cleanMimeType.includes('mpeg') || cleanMimeType.includes('mp3')
        ? 'mp3'
        : cleanMimeType.includes('mp4')
          ? 'm4a'
          : cleanMimeType.includes('ogg')
            ? 'ogg'
            : cleanMimeType.includes('wav')
              ? 'wav'
              : 'webm';
      const fileName = `${id}.${ext}`;
      const audioBuffer = Buffer.from(base64Audio, 'base64');

      await ensureLocalRadioStore();
      await fs.writeFile(path.join(AUDIO_DIR, fileName), audioBuffer);

      const requestUserId = await getRequestUserId(req);

      const newTrack: StoredRadioTrack = {
        id,
        performerName: cleanName,
        title: verified.title,
        author: verified.author,
        farsiCategory: verified.farsiCategory,
        category: verified.category || '',
        scoreOverall: verified.scoreOverall,
        coachFeedback: verified.coachFeedback,
        durationSeconds: verified.durationSeconds,
        mimeType: cleanMimeType,
        fileName,
        byteSize: audioBuffer.length,
        likes: 0,
        status: 'pending',
        ...(requestUserId ? { userId: requestUserId } : {}),
        createdAt: new Date().toISOString(),
      };

      const tracks = await readLocalTracks();
      tracks.unshift(newTrack);
      await writeLocalTracks(tracks.slice(0, 80));

      res.status(201).json({
        track: {
          id: newTrack.id,
          performerName: newTrack.performerName,
          title: newTrack.title,
          author: newTrack.author,
          farsiCategory: newTrack.farsiCategory,
          category: newTrack.category,
          scoreOverall: newTrack.scoreOverall,
          coachFeedback: newTrack.coachFeedback,
          durationSeconds: newTrack.durationSeconds,
          likes: newTrack.likes,
          status: 'pending',
          audioUrl: `/api/radio/audio/${newTrack.id}`,
          createdAt: newTrack.createdAt,
        },
      });
    } catch (err) {
      console.error('Radio submit failed:', err);
      res.status(500).json({ error: 'خطا در ثبت اثر در صف تایید رادیو.' });
    }
  });

  app.get('/api/radio/rss.xml', async (req, res) => {
    try {
      const tracks = await readLocalTracks();
      const approved = tracks
        .filter((t) => (t.status ?? 'approved') === 'approved')
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 50);

      const enriched = await Promise.all(
        approved.map(async (t) => {
          let byteSize = t.byteSize || 0;
          if (!byteSize && t.fileName) {
            try {
              const st = await fs.stat(path.join(AUDIO_DIR, t.fileName));
              byteSize = st.size;
            } catch {
              // Keep estimated fallback
            }
          }
          return {
            id: t.id,
            performerName: t.performerName,
            title: t.title,
            author: t.author,
            farsiCategory: t.farsiCategory,
            category: t.category,
            scoreOverall: t.scoreOverall,
            coachFeedback: t.coachFeedback,
            durationSeconds: t.durationSeconds,
            mimeType: t.mimeType,
            byteSize,
            createdAt: t.createdAt,
          };
        })
      );

      const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
      const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
      const origin = `${rawProto}://${host}`;
      const xml = buildPodcastRssXml({
        origin,
        ownerEmail: process.env.PODCAST_OWNER_EMAIL || DEFAULT_PODCAST_OWNER_EMAIL,
        tracks: enriched,
      });

      res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(xml);
    } catch (err) {
      console.error('Failed to build podcast RSS feed:', err);
      res.status(500).type('text/plain').send('Failed to generate podcast RSS feed.');
    }
  });

  app.get('/robots.txt', (req, res) => {
    const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
    const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
    const origin = `${rawProto}://${host}`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildRobotsTxt(origin));
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const tracks = await readLocalTracks();
      const approved = tracks
        .filter((t) => (t.status ?? 'approved') === 'approved')
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 200)
        .map((t) => ({ id: t.id, createdAt: t.createdAt }));
      const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
      const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
      const origin = `${rawProto}://${host}`;
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(buildSitemapXml(origin, approved));
    } catch (err) {
      console.error('Failed to build sitemap.xml:', err);
      res.status(500).type('text/plain').send('Failed to generate sitemap.');
    }
  });

  app.get('/api/radio/audio/:id', async (req, res) => {
    try {
      const cleanId = req.params.id.replace(/\.(wav|mp3|m4a|ogg|webm|flac)$/i, '');
      const tracks = await readLocalTracks();
      const track = tracks.find((t) => t.id === cleanId);
      if (!track) {
        return res.status(404).json({ error: 'فایل صوتی یافت نشد.' });
      }
      if ((track.status ?? 'approved') !== 'approved') {
        const isAdmin = await isRequestAdmin(req);
        if (!isAdmin) {
          return res.status(403).json({ error: 'این اثر هنوز در صف بررسی و تایید مدیر قرار دارد.' });
        }
      }
      const filePath = path.join(AUDIO_DIR, track.fileName);
      const data = await fs.readFile(filePath);
      res.setHeader('Content-Type', track.mimeType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', (track.status ?? 'approved') === 'approved' ? 'public, max-age=31536000' : 'private, no-store');
      res.send(data);
    } catch {
      res.status(404).json({ error: 'فایل صوتی یافت نشد.' });
    }
  });

  app.post('/api/radio/like/:id', async (req, res) => {
    try {
      const tracks = await readLocalTracks();
      const idx = tracks.findIndex((t) => t.id === req.params.id && (t.status ?? 'approved') === 'approved');
      if (idx === -1) {
        return res.status(404).json({ error: 'اثر یافت نشد.' });
      }
      tracks[idx].likes += 1;
      await writeLocalTracks(tracks);
      res.json({ likes: tracks[idx].likes });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت پسند.' });
    }
  });

  // Endpoints: Admin Auth & Radio Moderation Queue
  app.get('/api/radio/admin/status', async (req, res) => {
    const envPwd = getEnvAdminPassword();
    const storedHash = await readStoredAdminHash();
    const authenticated = await isRequestAdmin(req);
    res.json({
      needsBootstrap: !envPwd && !storedHash,
      usingEnvOverride: Boolean(envPwd),
      authenticated,
    });
  });

  app.post('/api/radio/admin/bootstrap', async (req, res) => {
    try {
      const envPwd = getEnvAdminPassword();
      const existingHash = await readStoredAdminHash();
      if (envPwd || existingHash) {
        return res.status(409).json({ error: 'رمز مدیریت قبلاً تنظیم شده است. لطفاً با رمز مدیر وارد شوید.' });
      }

      const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
      if (password.length < 8 || password.length > 100) {
        return res.status(400).json({ error: 'رمز عبور مدیریت باید بین ۸ تا ۱۰۰ کاراکتر باشد.' });
      }

      await ensureLocalRadioStore();
      const passwordHash = await hashAdminPassword(password);
      await fs.writeFile(
        ADMIN_AUTH_FILE,
        JSON.stringify({ passwordHash, updatedAt: new Date().toISOString() }, null, 2),
        'utf8'
      );

      const token = await signAdminSessionToken(getAdminSessionSecret());
      res.status(201).json({ token });
    } catch (err) {
      console.error('Admin bootstrap failed:', err);
      res.status(500).json({ error: 'خطا در تنظیم رمز عبور مدیر.' });
    }
  });

  app.post('/api/radio/admin/login', async (req, res) => {
    try {
      const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
      if (!password) {
        return res.status(400).json({ error: 'لطفاً رمز عبور مدیر را وارد کنید.' });
      }

      const envPwd = getEnvAdminPassword();
      let isValid = false;
      if (envPwd) {
        isValid = constantTimeEqualStrings(password, envPwd);
      } else {
        const storedHash = await readStoredAdminHash();
        if (!storedHash) {
          return res.status(400).json({ error: 'ابتدا رمز مدیریت اولیه را تعریف کنید.' });
        }
        isValid = await verifyAdminPasswordHash(password, storedHash);
      }

      if (!isValid) {
        return res.status(401).json({ error: 'رمز عبور مدیریت نادرست است.' });
      }

      const token = await signAdminSessionToken(getAdminSessionSecret());
      res.json({ token });
    } catch (err) {
      console.error('Admin login failed:', err);
      res.status(500).json({ error: 'خطا در ورود مدیر.' });
    }
  });

  app.get('/api/radio/admin/tracks', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const tracks = await readLocalTracks();
      const ordered = tracks
        .slice()
        .sort((a, b) => {
          const sa = (a.status ?? 'approved') === 'pending' ? 0 : 1;
          const sb = (b.status ?? 'approved') === 'pending' ? 0 : 1;
          if (sa !== sb) return sa - sb;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        })
        .map((t) => ({
          id: t.id,
          performerName: t.performerName,
          title: t.title,
          author: t.author,
          farsiCategory: t.farsiCategory,
          category: t.category,
          scoreOverall: t.scoreOverall,
          coachFeedback: t.coachFeedback,
          durationSeconds: t.durationSeconds,
          likes: t.likes,
          status: t.status ?? 'approved',
          audioUrl: `/api/radio/audio/${t.id}`,
          createdAt: t.createdAt,
        }));
      res.json({ tracks: ordered });
    } catch (err) {
      console.error('Admin tracks fetch failed:', err);
      res.status(500).json({ error: 'خطا در دریافت لیست آثار برای مدیریت.' });
    }
  });

  app.post('/api/radio/admin/tracks/:id/approve', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const tracks = await readLocalTracks();
      const idx = tracks.findIndex((t) => t.id === req.params.id);
      if (idx === -1) {
        return res.status(404).json({ error: 'اثر مورد نظر یافت نشد.' });
      }
      const wasPending = (tracks[idx].status ?? 'approved') === 'pending';
      tracks[idx].status = 'approved';
      await writeLocalTracks(tracks);
      if (wasPending && tracks[idx].userId) {
        try {
          const prevStreak = await readLocalUserStreak(tracks[idx].userId!);
          const awarded = applyStreakActivity(prevStreak, { type: 'radio_approved' });
          await writeLocalUserStreak(tracks[idx].userId!, awarded.next);
        } catch {
          // Non-fatal if streak update fails
        }
      }
      res.json({ ok: true, id: tracks[idx].id, status: 'approved' });
    } catch (err) {
      console.error('Admin approve failed:', err);
      res.status(500).json({ error: 'خطا در تایید و انتشار اثر.' });
    }
  });

  app.delete('/api/radio/admin/tracks/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const tracks = await readLocalTracks();
      const target = tracks.find((t) => t.id === req.params.id);
      if (!target) {
        return res.status(404).json({ error: 'اثر مورد نظر یافت نشد.' });
      }
      const remaining = tracks.filter((t) => t.id !== req.params.id);
      await writeLocalTracks(remaining);
      try {
        await fs.unlink(path.join(AUDIO_DIR, target.fileName));
      } catch {
        // Ignore if file already missing
      }
      res.json({ ok: true, id: req.params.id });
    } catch (err) {
      console.error('Admin delete failed:', err);
      res.status(500).json({ error: 'خطا در حذف اثر.' });
    }
  });

  // Endpoints: User Registration, Login, Profile & Synced Practice History
  app.post('/api/auth/register', async (req, res) => {
    try {
      const body = req.body || {};
      const displayName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 60) : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';

      let email = normalizeUserEmail(body.email);
      let phone = normalizeUserPhone(body.phone);
      if (rawIdentifier && !email && !phone) {
        const parsed = parseLoginIdentifier(rawIdentifier);
        if (parsed?.kind === 'email') email = parsed.value;
        if (parsed?.kind === 'phone') phone = parsed.value;
      }

      if (displayName.length < 2) {
        return res.status(400).json({ error: 'نام یا نام هنری باید حداقل ۲ کاراکتر باشد.' });
      }
      if (!email && !phone) {
        return res.status(400).json({ error: 'لطفاً یک ایمیل معتبر یا شماره تلفن همراه وارد کنید.' });
      }
      if (password.length < 8 || password.length > 128) {
        return res.status(400).json({ error: 'رمز عبور باید بین ۸ تا ۱۲۸ کاراکتر باشد.' });
      }

      const users = await readLocalUsers();
      if (email && users.some((u) => u.email === email)) {
        return res.status(409).json({ error: 'این ایمیل قبلاً ثبت شده است. لطفاً وارد شوید.' });
      }
      if (phone && users.some((u) => u.phone === phone)) {
        return res.status(409).json({ error: 'این شماره تماس قبلاً ثبت شده است. لطفاً وارد شوید.' });
      }

      const now = new Date().toISOString();
      const newUser: StoredUser = {
        id: crypto.randomUUID(),
        displayName,
        email,
        phone,
        passwordHash: await hashUserPassword(password),
        specialty: sanitizeSpecialty(body.specialty),
        favoriteInstrument: typeof body.favoriteInstrument === 'string' ? body.favoriteInstrument.trim().slice(0, 60) : '',
        bio: '',
        avatarId: sanitizeAvatarId(body.avatarId),
        createdAt: now,
        updatedAt: now,
      };

      users.push(newUser);
      await writeLocalUsers(users);
      const initialStreak = mergeGuestTrialIntoNewAccount(body.guestStreak);
      await writeLocalUserStreak(newUser.id, initialStreak);
      const token = await signUserSessionToken(newUser.id, getUserSessionSecret());

      res.status(201).json({
        token,
        user: toPublicUser(newUser),
        history: [],
        radioTracks: [],
        streak: initialStreak,
      });
    } catch (err) {
      console.error('User registration failed:', err);
      res.status(500).json({ error: 'خطا در ایجاد حساب کاربری.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const body = req.body || {};
      const parsedId = parseLoginIdentifier(body.identifier);
      const password = typeof body.password === 'string' ? body.password : '';
      if (!parsedId || !password) {
        return res.status(400).json({ error: 'لطفاً ایمیل یا شماره تماس و رمز عبور را وارد کنید.' });
      }

      const users = await readLocalUsers();
      const user = users.find((u) =>
        parsedId.kind === 'email' ? u.email === parsedId.value : u.phone === parsedId.value
      );

      if (!user || !(await verifyUserPasswordHash(password, user.passwordHash))) {
        return res.status(401).json({ error: 'ایمیل/شماره تماس یا رمز عبور نادرست است.' });
      }

      const token = await signUserSessionToken(user.id, getUserSessionSecret());
      const allHistory = await readLocalUserHistory();
      const history = allHistory
        .filter((h) => h.userId === user.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 30);

      const tracks = await readLocalTracks();
      const radioTracks = tracks
        .filter((t) => t.userId === user.id)
        .map((t) => ({
          id: t.id,
          performerName: t.performerName,
          title: t.title,
          author: t.author,
          farsiCategory: t.farsiCategory,
          category: t.category,
          scoreOverall: t.scoreOverall,
          coachFeedback: t.coachFeedback,
          durationSeconds: t.durationSeconds,
          likes: t.likes,
          status: t.status ?? 'approved',
          audioUrl: `/api/radio/audio/${t.id}`,
          createdAt: t.createdAt,
        }));

      const streak = await readLocalUserStreak(user.id);
      res.json({
        token,
        user: toPublicUser(user),
        history,
        radioTracks,
        streak,
      });
    } catch (err) {
      console.error('User login failed:', err);
      res.status(500).json({ error: 'خطا در ورود به حساب کاربری.' });
    }
  });

  app.get('/api/auth/me', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'نشست کاربری معتبر نیست.' });
    }
    try {
      const users = await readLocalUsers();
      const user = users.find((u) => u.id === userId);
      if (!user) {
        return res.status(401).json({ error: 'حساب کاربری یافت نشد.' });
      }
      const allHistory = await readLocalUserHistory();
      const history = allHistory
        .filter((h) => h.userId === user.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 30);

      const tracks = await readLocalTracks();
      const radioTracks = tracks
        .filter((t) => t.userId === user.id)
        .map((t) => ({
          id: t.id,
          performerName: t.performerName,
          title: t.title,
          author: t.author,
          farsiCategory: t.farsiCategory,
          category: t.category,
          scoreOverall: t.scoreOverall,
          coachFeedback: t.coachFeedback,
          durationSeconds: t.durationSeconds,
          likes: t.likes,
          status: t.status ?? 'approved',
          audioUrl: `/api/radio/audio/${t.id}`,
          createdAt: t.createdAt,
        }));

      const streak = await readLocalUserStreak(user.id);
      res.json({ user: toPublicUser(user), history, radioTracks, streak });
    } catch {
      res.status(500).json({ error: 'خطا در دریافت پروفایل کاربر.' });
    }
  });

  app.put('/api/auth/profile', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'لطفاً ابتدا وارد حساب کاربری شوید.' });
    }
    try {
      const body = req.body || {};
      const displayName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 60) : '';
      if (displayName.length < 2) {
        return res.status(400).json({ error: 'نام هنری باید حداقل ۲ کاراکتر باشد.' });
      }

      const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
      const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const email = rawEmail ? normalizeUserEmail(rawEmail) : null;
      const phone = rawPhone ? normalizeUserPhone(rawPhone) : null;

      if (rawEmail && !email) {
        return res.status(400).json({ error: 'فرمت ایمیل واردشده معتبر نیست.' });
      }
      if (rawPhone && !phone) {
        return res.status(400).json({ error: 'فرمت شماره تماس معتبر نیست.' });
      }
      if (!email && !phone) {
        return res.status(400).json({ error: 'حداقل ایمیل یا شماره تماس باید در پروفایل ثبت باشد.' });
      }

      const users = await readLocalUsers();
      const idx = users.findIndex((u) => u.id === userId);
      if (idx === -1) {
        return res.status(404).json({ error: 'حساب کاربری یافت نشد.' });
      }
      if (email && users.some((u) => u.id !== userId && u.email === email)) {
        return res.status(409).json({ error: 'این ایمیل برای حساب دیگری ثبت شده است.' });
      }
      if (phone && users.some((u) => u.id !== userId && u.phone === phone)) {
        return res.status(409).json({ error: 'این شماره تماس برای حساب دیگری ثبت شده است.' });
      }

      users[idx] = {
        ...users[idx],
        displayName,
        email,
        phone,
        specialty: sanitizeSpecialty(body.specialty),
        favoriteInstrument: typeof body.favoriteInstrument === 'string' ? body.favoriteInstrument.trim().slice(0, 60) : '',
        bio: typeof body.bio === 'string' ? body.bio.trim().slice(0, 280) : '',
        avatarId:
          body.avatarId === undefined
            ? sanitizeAvatarId(users[idx].avatarId)
            : sanitizeAvatarId(body.avatarId),
        updatedAt: new Date().toISOString(),
      };
      await writeLocalUsers(users);
      res.json({ user: toPublicUser(users[idx]) });
    } catch {
      res.status(500).json({ error: 'خطا در به‌روزرسانی پروفایل.' });
    }
  });

  app.post('/api/auth/history', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'لطفاً ابتدا وارد حساب کاربری شوید.' });
    }
    try {
      const b = req.body || {};
      const item: StoredUserHistoryItem = {
        id: typeof b.id === 'string' && b.id.trim() ? b.id.trim().slice(0, 80) : `hist-${Date.now()}`,
        userId,
        date: typeof b.date === 'string' ? b.date.slice(0, 40) : new Date().toLocaleDateString('fa-IR'),
        title: typeof b.title === 'string' ? b.title.trim().slice(0, 120) : 'تمرین نوا',
        category:
          b.category === 'singing' || b.category === 'dialogue' || b.category === 'instrument'
            ? b.category
            : 'voiceover',
        score_overall: Math.max(0, Math.min(100, Number(b.score_overall) || 0)),
        score_pitch: Math.max(0, Math.min(100, Number(b.score_pitch) || 0)),
        score_pacing: Math.max(0, Math.min(100, Number(b.score_pacing) || 0)),
        score_articulation: Math.max(0, Math.min(100, Number(b.score_articulation) || 0)),
        score_emotion: Math.max(0, Math.min(100, Number(b.score_emotion) || 0)),
        durationSeconds: Math.max(0, Number(b.durationSeconds) || 0),
        radioQualified: Boolean(b.radioQualified),
        createdAt: new Date().toISOString(),
      };

      const all = await readLocalUserHistory();
      const deduped = all.filter((h) => !(h.userId === userId && h.id === item.id));
      deduped.unshift(item);
      await writeLocalUserHistory(deduped.slice(0, 600));
      res.status(201).json({ ok: true, item });
    } catch {
      res.status(500).json({ error: 'خطا در ذخیره تاریخچه تمرین.' });
    }
  });

  app.delete('/api/auth/history', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'نشست کاربری معتبر نیست.' });
    }
    try {
      const all = await readLocalUserHistory();
      await writeLocalUserHistory(all.filter((h) => h.userId !== userId));
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در پاک‌سازی تاریخچه حساب.' });
    }
  });

  app.get('/api/auth/streak', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'نشست کاربری معتبر نیست.' });
    }
    try {
      const streak = await readLocalUserStreak(userId);
      res.json({ streak });
    } catch {
      res.status(500).json({ error: 'خطا در دریافت اطلاعات استمرار و امتیاز.' });
    }
  });

  app.post('/api/auth/streak/event', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'لطفاً ابتدا وارد حساب کاربری شوید.' });
    }
    try {
      const body = req.body || {};
      const allowedTypes: XpActivityType[] = [
        'analysis',
        'breath',
        'karaoke',
        'instrument',
        'share_site',
      ];
      const rawType = typeof body.type === 'string' ? body.type : '';
      if (!allowedTypes.includes(rawType as XpActivityType)) {
        return res.status(400).json({ error: 'نوع فعالیت نامعتبر است.' });
      }
      const score = Math.max(0, Math.min(100, Math.round(Number(body.score) || 0)));
      const isWeeklyChallenge = Boolean(body.isWeeklyChallenge);
      const prev = await readLocalUserStreak(userId);
      const result = applyStreakActivity(prev, {
        type: rawType as XpActivityType,
        score,
        isWeeklyChallenge,
      });
      await writeLocalUserStreak(userId, result.next);
      res.json({
        streak: result.next,
        gainedXp: result.gainedXp,
        questBonusXp: result.questBonusXp,
        freezeUsed: result.freezeUsed,
        freezeEarned: result.freezeEarned,
        message: result.message,
      });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت امتیاز و استمرار.' });
    }
  });

  app.post('/api/auth/streak/freeze', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'لطفاً ابتدا وارد حساب کاربری شوید.' });
    }
    try {
      const prev = await readLocalUserStreak(userId);
      const bought = purchaseStreakFreeze(prev);
      if (!bought.ok) {
        return res.status(400).json({ error: bought.error || 'امکان دریافت محافظ استمرار وجود ندارد.' });
      }
      await writeLocalUserStreak(userId, bought.next);
      res.json({ streak: bought.next, message: 'یک محافظ استمرار (Streak Freeze) فعال شد.' });
    } catch {
      res.status(500).json({ error: 'خطا در فعال‌سازی محافظ استمرار.' });
    }
  });

  // Endpoints: Public & Admin Site Configuration + Comprehensive Admin Overview
  app.get('/api/site-config', async (_req, res) => {
    try {
      const config = await readLocalSiteConfig();
      res.json({ config });
    } catch {
      res.json({ config: { ...DEFAULT_SITE_CONFIG } });
    }
  });

  app.put('/api/admin/site-config', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const current = await readLocalSiteConfig();
      const updated = sanitizeSiteConfig(
        {
          ...(req.body && typeof req.body === 'object' ? req.body : {}),
          updatedAt: new Date().toISOString(),
        },
        current
      );
      await writeLocalSiteConfig(updated);
      res.json({ config: updated });
    } catch (err) {
      console.error('Admin site-config update failed:', err);
      res.status(500).json({ error: 'خطا در ذخیره تنظیمات سایت و تبلیغات.' });
    }
  });

  app.get('/api/admin/overview', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const [users, tracks, history, siteConfig] = await Promise.all([
        readLocalUsers(),
        readLocalTracks(),
        readLocalUserHistory(),
        readLocalSiteConfig(),
      ]);

      const pendingTracks = tracks.filter((t) => (t.status ?? 'approved') === 'pending').length;
      const approvedList = tracks.filter((t) => (t.status ?? 'approved') === 'approved');
      const approvedTracks = approvedList.length;
      const totalLikes = tracks.reduce((sum, t) => sum + (Number(t.likes) || 0), 0);
      const rssCompatibleCount = approvedList.filter((t) => Boolean(normalizeRssAudioMime(t.mimeType))).length;
      const avgScoreOverall =
        tracks.length > 0
          ? Math.round(tracks.reduce((sum, t) => sum + (Number(t.scoreOverall) || 0), 0) / tracks.length)
          : history.length > 0
            ? Math.round(history.reduce((sum, h) => sum + (Number(h.score_overall) || 0), 0) / history.length)
            : 0;

      const userPracticeMap = new Map<string, { count: number; bestScore: number }>();
      for (const h of history) {
        const cur = userPracticeMap.get(h.userId) || { count: 0, bestScore: 0 };
        cur.count += 1;
        if (h.score_overall > cur.bestScore) cur.bestScore = h.score_overall;
        userPracticeMap.set(h.userId, cur);
      }

      const userTrackCountMap = new Map<string, number>();
      for (const t of tracks) {
        if (t.userId) {
          userTrackCountMap.set(t.userId, (userTrackCountMap.get(t.userId) || 0) + 1);
        }
      }

      const orderedUsers = users
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((u) => {
          const histStats = userPracticeMap.get(u.id) || { count: 0, bestScore: 0 };
          return {
            ...toPublicUser(u),
            practiceCount: histStats.count,
            bestScore: histStats.bestScore,
            trackCount: userTrackCountMap.get(u.id) || 0,
          };
        });

      const orderedTracks = tracks
        .slice()
        .sort((a, b) => {
          const sa = (a.status ?? 'approved') === 'pending' ? 0 : 1;
          const sb = (b.status ?? 'approved') === 'pending' ? 0 : 1;
          if (sa !== sb) return sa - sb;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        })
        .map((t) => ({
          id: t.id,
          performerName: t.performerName,
          title: t.title,
          author: t.author,
          farsiCategory: t.farsiCategory,
          category: t.category,
          scoreOverall: t.scoreOverall,
          coachFeedback: t.coachFeedback,
          durationSeconds: t.durationSeconds,
          mimeType: t.mimeType,
          byteSize: t.byteSize || 0,
          likes: t.likes,
          status: t.status ?? 'approved',
          audioUrl: `/api/radio/audio/${t.id}`,
          createdAt: t.createdAt,
        }));

      res.json({
        stats: {
          totalUsers: users.length,
          totalAnalyses: history.length,
          totalTracks: tracks.length,
          pendingTracks,
          approvedTracks,
          totalLikes,
          avgScoreOverall,
          rssCompatibleCount,
        },
        users: orderedUsers,
        tracks: orderedTracks,
        siteConfig,
      });
    } catch (err) {
      console.error('Admin overview failed:', err);
      res.status(500).json({ error: 'خطا در دریافت گزارش کلی پنل مدیریت.' });
    }
  });

  app.delete('/api/admin/users/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const targetId = String(req.params.id || '').trim();
      const users = await readLocalUsers();
      if (!users.some((u) => u.id === targetId)) {
        return res.status(404).json({ error: 'کاربر مورد نظر یافت نشد.' });
      }
      await writeLocalUsers(users.filter((u) => u.id !== targetId));
      const allHistory = await readLocalUserHistory();
      await writeLocalUserHistory(allHistory.filter((h) => h.userId !== targetId));
      res.json({ ok: true, id: targetId });
    } catch (err) {
      console.error('Admin delete user failed:', err);
      res.status(500).json({ error: 'خطا در حذف حساب کاربری.' });
    }
  });

  // Endpoints: Public Weekly Rotating Content & AI Admin Agent
  app.get('/api/content/active', async (_req, res) => {
    try {
      const weeklyContent = await readLocalWeeklyContent();
      res.json({ weeklyContent });
    } catch {
      res.json({ weeklyContent: null });
    }
  });

  app.get('/api/admin/agent/state', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const [agentState, activeContent] = await Promise.all([
        readLocalAgentState(),
        readLocalWeeklyContent(),
      ]);
      res.json({
        agentState,
        activeContent,
        telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHANNEL_ID),
      });
    } catch (err) {
      console.error('Agent state fetch failed:', err);
      res.status(500).json({ error: 'خطا در دریافت وضعیت ایجنت هوشمند.' });
    }
  });

  app.post('/api/admin/agent/review-track/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'کلید هوش مصنوعی در تنظیمات سرور ثبت نشده است.' });
    }
    try {
      const trackId = String(req.params.id || '').trim();
      const tracks = await readLocalTracks();
      const track = tracks.find((t) => t.id === trackId);
      if (!track) {
        return res.status(404).json({ error: 'اثر مورد نظر یافت نشد.' });
      }

      const inputBlocks: Array<
        { type: 'audio'; mime_type: string; data: string } | { type: 'text'; text: string }
      > = [];
      let audioInspected = false;
      try {
        const audioBuf = await fs.readFile(path.join(AUDIO_DIR, track.fileName));
        if (audioBuf.length > 0 && audioBuf.length <= 3_500_000) {
          inputBlocks.push({
            type: 'audio',
            mime_type: track.mimeType || 'audio/wav',
            data: audioBuf.toString('base64'),
          });
          audioInspected = true;
        }
      } catch {
        // Proceed with metadata-only review if file is missing
      }

      const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
      const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
      const stationLink = `${rawProto}://${host}/?station=${track.id}`;

      const promptText = `
مشخصات اثر ارسالی به رادیو نوا (+۹۰):
- هنرمند: "${track.performerName}"
- عنوان اثر: "${track.title}"
- نویسنده/شاعر: "${track.author}"
- دسته‌بندی: "${track.farsiCategory}"
- امتیاز هوش مصنوعی: ${track.scoreOverall} از ۱۰۰
- مدت زمان: ${track.durationSeconds} ثانیه
- بازخورد اولیه مربی: "${track.coachFeedback}"
- لینک شنیدن: ${stationLink}
- وضعیت فایل صوتی: ${audioInspected ? 'فایل صوتی پیوست است، آن را گوش بده.' : 'فایل صوتی در دسترس نبود، فقط بر اساس مشخصات بررسی کن.'}

وظیفه تو به عنوان دستیار ادمین هوشمند رادیو نوا:
1. ریسک کپی‌رایت برای انتشار در پادکست یوتیوب را بررسی کن:
   - اگر فقط صدای خام خواننده، دکلمه بدون موزیک، یا تک‌نوازی ساز است -> copyrightRisk = "low".
   - اگر موسیقی پس‌زمینه تجاری، آهنگ شناخته‌شده یا شک به وجود موزیک کپی‌رایت‌دار هست -> "high" یا "medium".
2. پیشنهاد مدیریتی بده: "approve" (مناسب انتشار در رادیو و یوتیوب)، "review" (نیازمند گوش دادن دقیق ادمین)، یا "reject" (کیفیت نامناسب یا ریسک بالای کپی‌رایت).
3. یک عنوان جذاب فارسی برای یوتیوب، توضیحات کوتاه سئو شده برای یوتیوب، یک کپشن آماده برای کانال تلگرام (شامل لینک شنیدن)، و ۴ تا ۶ هشتگ مرتبط فارسی بنویس.
`.trim();

      inputBlocks.push({ type: 'text', text: promptText });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'تو دستیار حرفه‌ای مدیریت رادیو نوا هستی. با دقت، انصاف و وسواس ویژه روی کپی‌رایت یوتیوب و کیفیت ادبی/موسیقایی به زبان فارسی روان نظر بده و دقیقاً خروجی JSON مطابق اسکیما برگردان.',
        input: inputBlocks,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              recommendation: { type: 'string', enum: ['approve', 'review', 'reject'] },
              copyrightRisk: { type: 'string', enum: ['low', 'medium', 'high'] },
              qualitySummary: { type: 'string' },
              copyrightReason: { type: 'string' },
              suggestedTitle: { type: 'string' },
              youtubeDescription: { type: 'string' },
              telegramCaption: { type: 'string' },
              hashtags: { type: 'array', items: { type: 'string' } },
            },
            required: [
              'recommendation',
              'copyrightRisk',
              'qualitySummary',
              'copyrightReason',
              'suggestedTitle',
              'youtubeDescription',
              'telegramCaption',
              'hashtags',
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      const review = sanitizeTrackReview(
        trackId,
        { ...parsed, reviewedAt: new Date().toISOString() },
        audioInspected
      );

      const agentState = await readLocalAgentState();
      agentState.reviews[trackId] = review;
      agentState.lastRunAt = new Date().toISOString();
      await writeLocalAgentState(agentState);

      res.json({ review, agentState });
    } catch (err) {
      console.error('Agent review-track failed:', err);
      res.status(500).json({ error: 'تحلیل هوشمند اثر ناموفق بود. لطفاً لحظاتی بعد دوباره تلاش کنید.' });
    }
  });

  app.post('/api/admin/agent/generate-weekly', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'کلید هوش مصنوعی در تنظیمات سرور ثبت نشده است.' });
    }
    try {
      const activeContent = await readLocalWeeklyContent();
      const excludeTitles = activeContent
        ? [activeContent.featuredChallenge.title, ...activeContent.sectionItems.map((i) => i.title)]
        : [];
      const { weekLabel, itemsBySection } = buildVerifiedWeeklyDraftFallback(excludeTitles);

      const sectionList = (['singing', 'poetry', 'epic', 'media'] as ContentSectionGroup[]).map(
        (key) => {
          const entry = itemsBySection[key];
          return `- بخش ${key}: عنوان "${entry.title}" | اثر "${entry.author}" | متن: "${entry.text.replace(/\n/g, ' / ')}"`;
        }
      );

      const promptText = `
برای چرخش هفتگی محتوای استودیوی «نوا» (${weekLabel}) این ۴ اثر اصیل و تاییدشده انتخاب شده‌اند:
${sectionList.join('\n')}

بدون هیچ‌گونه تغییر در متن اشعار بالا، موارد زیر را به زبان فارسی جذاب و حرفه‌ای تولید کن:
1. announcementText: یک اطلاعیه کوتاه (حداکثر ۱۸۰ حرف) برای نوار بالای سایت درباره شروع هفته جدید و چالش تازه.
2. weeklyTip: یک نکته آموزشی کاربردی (حداکثر ۲۲۰ حرف) برای بهبود نفس‌گیری، بیان یا نوازندگی در این هفته.
3. برای هر بخش (singing, poetry, epic, media):
   - suggestedTempo: راهنمای لحن، تمپو یا دستگاه موسیقی پیشنهادی.
   - farsiDifficulty: توضیح کوتاه سطح دشواری و تمرکز تمرینی.
4. challengeSection: کدام یک از بخش‌ها ("singing" یا "poetry" یا "epic" یا "media") برای چالش اصلی این هفته جذاب‌تر است.
`.trim();

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'تو سردبیر ادبی و هنری استودیوی هوشمند «نوا» هستی. راهنمایی‌های فارسی دقیق، کوتاه و انگیزه‌بخش بنویس و خروجی JSON مطابق اسکیما برگردان.',
        input: promptText,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              announcementText: { type: 'string' },
              weeklyTip: { type: 'string' },
              challengeSection: { type: 'string', enum: ['singing', 'poetry', 'epic', 'media'] },
              notes: {
                type: 'object',
                properties: {
                  singingTempo: { type: 'string' },
                  singingDifficulty: { type: 'string' },
                  poetryTempo: { type: 'string' },
                  poetryDifficulty: { type: 'string' },
                  epicTempo: { type: 'string' },
                  epicDifficulty: { type: 'string' },
                  mediaTempo: { type: 'string' },
                  mediaDifficulty: { type: 'string' },
                },
                required: [
                  'singingTempo',
                  'singingDifficulty',
                  'poetryTempo',
                  'poetryDifficulty',
                  'epicTempo',
                  'epicDifficulty',
                  'mediaTempo',
                  'mediaDifficulty',
                ],
              },
            },
            required: ['announcementText', 'weeklyTip', 'challengeSection', 'notes'],
          },
        },
      });

      const aiJson = JSON.parse(interaction.output_text?.trim() || '{}') as {
        announcementText?: string;
        weeklyTip?: string;
        challengeSection?: ContentSectionGroup;
        notes?: Record<string, string>;
      };
      const notes = aiJson.notes || {};
      const nowIso = new Date().toISOString();
      const stamp = Date.now();

      const sectionItems = (['singing', 'poetry', 'epic', 'media'] as ContentSectionGroup[]).map(
        (sec) => {
          const base = itemsBySection[sec];
          return {
            id: `weekly-${sec}-${stamp}`,
            title: base.title,
            category: base.category,
            sectionGroup: base.sectionGroup,
            farsiCategory: base.farsiCategory,
            text: base.text,
            author: base.author,
            difficulty: base.difficulty,
            farsiDifficulty: notes[`${sec}Difficulty`] || 'منتخب ویژه هفته',
            suggestedTempo: notes[`${sec}Tempo`] || 'شمرده، رسا و با کنترل نفس دیافراگمی',
            radioEligible: true,
            weekLabel,
            isWeeklyPick: true,
          };
        }
      );

      const challengeSec: ContentSectionGroup =
        aiJson.challengeSection && ['singing', 'poetry', 'epic', 'media'].includes(aiJson.challengeSection)
          ? aiJson.challengeSection
          : 'poetry';
      const chosen = sectionItems.find((i) => i.sectionGroup === challengeSec) || sectionItems[0];

      const draft = sanitizeWeeklyBundle({
        weekLabel,
        announcementText: aiJson.announcementText,
        weeklyTip: aiJson.weeklyTip,
        featuredChallenge: { ...chosen, id: `weekly-challenge-${stamp}` },
        sectionItems,
        generatedAt: nowIso,
      });

      if (!draft) {
        return res.status(500).json({ error: 'خطا در آماده‌سازی پیش‌نویس محتوای هفته.' });
      }

      const agentState = await readLocalAgentState();
      agentState.weeklyDraft = draft;
      agentState.lastRunAt = nowIso;
      await writeLocalAgentState(agentState);

      res.json({ draft, agentState });
    } catch (err) {
      console.error('Agent generate-weekly failed:', err);
      res.status(500).json({ error: 'تولید پیش‌نویس هفتگی با هوش مصنوعی ناموفق بود.' });
    }
  });

  app.post('/api/admin/agent/publish-weekly', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const applyAnnouncement = Boolean(req.body?.applyAnnouncement);
      const postToTelegram = Boolean(req.body?.postToTelegram);

      const agentState = await readLocalAgentState();
      if (!agentState.weeklyDraft) {
        return res.status(400).json({ error: 'ابتدا پیش‌نویس محتوای هفته جدید را تولید کنید.' });
      }

      const publishedBundle: WeeklyContentBundle = {
        ...agentState.weeklyDraft,
        publishedAt: new Date().toISOString(),
      };
      await writeLocalWeeklyContent(publishedBundle);

      let updatedSiteConfig: SiteConfig | null = null;
      if (applyAnnouncement) {
        const currentCfg = await readLocalSiteConfig();
        updatedSiteConfig = sanitizeSiteConfig(
          {
            ...currentCfg,
            announcementEnabled: true,
            announcementText: publishedBundle.announcementText,
            updatedAt: new Date().toISOString(),
          },
          currentCfg
        );
        await writeLocalSiteConfig(updatedSiteConfig);
      }

      let telegramResult: { sent: boolean; message?: string } = { sent: false };
      if (postToTelegram) {
        const botToken = process.env.TELEGRAM_BOT_TOKEN;
        const channelId = process.env.TELEGRAM_CHANNEL_ID;
        if (botToken && channelId) {
          const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
          const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
          const tgText = [
            `✨ ${publishedBundle.weekLabel} در استودیوی نوا`,
            publishedBundle.announcementText,
            '',
            `🏆 چالش ویژه هفته: ${publishedBundle.featuredChallenge.title} (${publishedBundle.featuredChallenge.author})`,
            `💡 نکته هفته: ${publishedBundle.weeklyTip}`,
            '',
            `🎙️ شرکت رایگان: ${rawProto}://${host}`,
          ].join('\n');

          const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: channelId, text: tgText }),
            signal: AbortSignal.timeout(8000),
          });
          telegramResult = tgRes.ok
            ? { sent: true, message: 'پست هفته جدید در کانال تلگرام منتشر شد.' }
            : { sent: false, message: 'ارسال به تلگرام ناموفق بود.' };
        } else {
          telegramResult = {
            sent: false,
            message: 'تنظیمات ربات تلگرام (TELEGRAM_BOT_TOKEN / TELEGRAM_CHANNEL_ID) هنوز ثبت نشده است.',
          };
        }
      }

      agentState.weeklyDraft = null;
      agentState.lastRunAt = new Date().toISOString();
      await writeLocalAgentState(agentState);

      res.json({
        activeContent: publishedBundle,
        agentState,
        ...(updatedSiteConfig ? { siteConfig: updatedSiteConfig } : {}),
        telegram: telegramResult,
      });
    } catch (err) {
      console.error('Agent publish-weekly failed:', err);
      res.status(500).json({ error: 'انتشار محتوای هفتگی ناموفق بود.' });
    }
  });

  app.post('/api/admin/agent/post-telegram', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const channelId = process.env.TELEGRAM_CHANNEL_ID;
    if (!botToken || !channelId) {
      return res.status(503).json({
        error: 'برای ارسال خودکار به کانال تلگرام، متغیرهای TELEGRAM_BOT_TOKEN و TELEGRAM_CHANNEL_ID باید در تنظیمات سرور ثبت شوند.',
      });
    }
    try {
      const caption = typeof req.body?.caption === 'string' ? req.body.caption.trim().slice(0, 1000) : '';
      const trackId = typeof req.body?.trackId === 'string' ? req.body.trackId.trim() : '';

      if (trackId) {
        const tracks = await readLocalTracks();
        const track = tracks.find((t) => t.id === trackId);
        if (!track) {
          return res.status(404).json({ error: 'اثر مورد نظر یافت نشد.' });
        }
        const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
        const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
        const finalCaption =
          caption ||
          [
            `🎙️ اثر برگزیده رادیو نوا (+۹۰)`,
            `👤 ${track.performerName}`,
            `📜 ${track.title} (${track.author})`,
            `⭐ امتیاز: ${track.scoreOverall}٪`,
            `🎧 شنیدن آنلاین: ${rawProto}://${host}/?station=${track.id}`,
          ].join('\n');

        let tgRes: Response;
        try {
          const audioBuf = await fs.readFile(path.join(AUDIO_DIR, track.fileName));
          const form = new FormData();
          form.append('chat_id', channelId);
          form.append('caption', finalCaption);
          form.append(
            'audio',
            new Blob([audioBuf], { type: track.mimeType || 'audio/wav' }),
            track.fileName
          );
          form.append('title', track.title);
          form.append('performer', track.performerName);
          tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendAudio`, {
            method: 'POST',
            body: form,
            signal: AbortSignal.timeout(10000),
          });
        } catch {
          tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: channelId, text: finalCaption }),
            signal: AbortSignal.timeout(8000),
          });
        }

        if (!tgRes.ok) {
          return res.status(502).json({ error: 'ارسال پست به کانال تلگرام توسط تلگرام رد شد.' });
        }
        return res.json({ ok: true, message: 'اثر با موفقیت در کانال تلگرام منتشر شد.' });
      }

      if (!caption) {
        return res.status(400).json({ error: 'متن پیام برای ارسال به تلگرام خالی است.' });
      }
      const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: channelId, text: caption }),
        signal: AbortSignal.timeout(8000),
      });
      if (!tgRes.ok) {
        return res.status(502).json({ error: 'ارسال پیام به کانال تلگرام ناموفق بود.' });
      }
      res.json({ ok: true, message: 'پیام با موفقیت در کانال تلگرام منتشر شد.' });
    } catch (err) {
      console.error('Agent telegram post failed:', err);
      res.status(500).json({ error: 'خطا در برقراری ارتباط با ربات تلگرام.' });
    }
  });

  app.post('/api/admin/agent/weekly-report', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'کلید هوش مصنوعی در تنظیمات سرور ثبت نشده است.' });
    }
    try {
      const [users, tracks, history] = await Promise.all([
        readLocalUsers(),
        readLocalTracks(),
        readLocalUserHistory(),
      ]);
      const pendingCount = tracks.filter((t) => (t.status ?? 'approved') === 'pending').length;
      const approvedCount = tracks.filter((t) => (t.status ?? 'approved') === 'approved').length;
      const likesSum = tracks.reduce((s, t) => s + (Number(t.likes) || 0), 0);
      const avgScore =
        tracks.length > 0
          ? Math.round(tracks.reduce((s, t) => s + (Number(t.scoreOverall) || 0), 0) / tracks.length)
          : 0;

      const promptText = `
آمار واقعی فعلی پلتفرم «نوا»:
- تعداد کاربران ثبت‌نام‌شده: ${users.length}
- تعداد کل تمرین‌های تحلیل‌شده: ${history.length}
- تعداد آثار در صف انتظار رادیو: ${pendingCount}
- تعداد آثار منتشرشده در رادیو/پادکست: ${approvedCount}
- مجموع پسند آثار: ${likesSum}
- میانگین امتیاز آثار رادیویی: ${avgScore}٪

به عنوان مدیر استراتژیک و دستیار ادمین هوش مصنوعی «نوا»، یک گزارش مدیریتی کوتاه، واقعی و بدون اغراق به فارسی بنویس که شامل headline، خلاصه وضعیت، حداکثر ۳ نکته مهم (highlights)، حداکثر ۳ اقدام فوری (actionItems) و یک پیشنهاد برای برنامه هفته آینده (nextWeekIdea) باشد.
`.trim();

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'تو مدیر تحلیلی استودیوی «نوا» هستی. فقط بر اساس اعداد واقعی ارائه‌شده تحلیل بنویس و از ساختن آمار خیالی خودداری کن.',
        input: promptText,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string' },
              summary: { type: 'string' },
              highlights: { type: 'array', items: { type: 'string' } },
              actionItems: { type: 'array', items: { type: 'string' } },
              nextWeekIdea: { type: 'string' },
            },
            required: ['headline', 'summary', 'highlights', 'actionItems', 'nextWeekIdea'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      const report = sanitizeWeeklyReport({ ...parsed, generatedAt: new Date().toISOString() });

      const agentState = await readLocalAgentState();
      agentState.lastReport = report;
      agentState.lastRunAt = report.generatedAt;
      await writeLocalAgentState(agentState);

      res.json({ report, agentState });
    } catch (err) {
      console.error('Agent weekly-report failed:', err);
      res.status(500).json({ error: 'تولید گزارش مدیریتی هفته ناموفق بود.' });
    }
  });

  // Endpoints: AI Multi-turn Chat
  app.post('/api/chat', async (req, res) => {
    try {
      const { coachId, chatHistory, latestMessage } = req.body;

      let systemInstruction = "";
      if (coachId === 'coach-1') {
        systemInstruction = "تو 'استاد پرواز' مربی کارآزموده آواز کلاسیک و سنتی ایران زمین هستی. لحنی مشفقانه، صمیمی، دلسوز، محترم، ادیبانه و شاعرانه داری. با اصطلاحات سنتی موسیقی نظیر ردیف، تحریرهای ریز صوتی، دستگاه همایون، نفس‌گیری دیافراگم، زنگ دهان صحبت می‌کنی. پاسخ‌ها همواره غنی و به فاصه به زبان فارسی ادبی روان باشد.";
      } else if (coachId === 'coach-2') {
        systemInstruction = "تو 'سیمین آوا' مجری خوش‌الحان رادیو و مربی باسابقه فن بیان، آکسان‌گذاری صوتی، دکلمه و گویندگی هستی. لحنت بسیار ملایم، شمرده، فصیح، هنری و سرشار از صمیمیت کلامی است. بر خوانش درست صامت‌ها، تنفس مابین جملات ادبی و نفوذ لحن عاطفی تمرکز داری. همواره به زبان دلسوزانه و هنرمندانه فارسی پاسخ بده.";
      } else if (coachId === 'coach-4') {
        systemInstruction = "تو 'استاد نواساز' مدرس مجرب سازهای ایرانی و کلاسیک (تار، سه‌تار، سنتور، پیانو، گیتار، ویولن، کمانچه، نی، دف و تمبک) و تئوری موسیقی هستی. لحنت گرم، صبورانه، دقیق و ساختاریافته است. درباره کوک سازها، ریتم‌خوانی، تمرین با مترونوم، تکنیک مضراب یا آرشه و انگشت‌گذاری، گام‌ها و دستگاه‌های موسیقی ایرانی راهنمایی علمی و عملی می‌دهی. همواره به زبان فارسی شیوا پاسخ بده.";
      } else {
        systemInstruction = "تو 'دکتر صداساز' مربی علمی صداسازی، بهداشت صوتی و پزشک تارهای صوتی رها از گرفتگی هستی. لحنت مستند علمی، شفا دهنده، تشویق‌کننده، شکیبا و بسیار عملیاتی و رسا است. تمرین‌های فیزیکی صوت (همچون Lip Trill، تمرین هومینگ آوایی، مهار لرزش چانه، سرفه سبک) معرفی می‌کنی. پاسخ‌ها همواره کاربردی و فارسی باشد.";
      }

      const contents = (chatHistory || []).map((m: any) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      if (contents.length === 0 || contents[contents.length - 1].parts[0].text !== latestMessage) {
        contents.push({
          role: 'user',
          parts: [{ text: latestMessage }]
        });
      }

      const response = await generateContentWithFallback({
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.75,
        }
      });

      res.json({ reply: response.text });

    } catch (err: any) {
      console.error("Chat backend failure:", err);
      res.status(500).json({ error: "مربی صوتی موقتاً در حنجره دچار تنش گردید! مایلید کمی بعد پیام دهید؟" });
    }
  });

  // ---------------------------------------------------------
  // NAVA COMMUNITY API (Local Persistence + Range Streaming + Admin Moderation)
  // ---------------------------------------------------------
  const buildLocalAuthorSummary = (userId: string, usersMap: Map<string, StoredUser>) => {
    const u = usersMap.get(userId);
    return {
      id: userId,
      displayName: u?.displayName || 'هنرمند نوا',
      avatarId: sanitizeAvatarId(u?.avatarId),
      specialty: sanitizeSpecialty(u?.specialty),
      favoriteInstrument: u?.favoriteInstrument || '',
    };
  };

  app.get('/api/community/posts', async (req, res) => {
    try {
      await ensureLocalRadioStore();
      const viewerId = await getRequestUserId(req);
      const tab = String(req.query.tab || 'all');
      const categoryParam = String(req.query.category || 'all');
      const authorFilter = String(req.query.userId || '').trim();
      const limitRaw = parseInt(String(req.query.limit || '40'), 10);
      const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 80) : 40;

      if (tab === 'following' && !viewerId) {
        return res.json({ posts: [] });
      }

      const [posts, users, likes, comments, follows] = await Promise.all([
        readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE),
        readLocalUsers(),
        readJsonArray<StoredCommunityLike>(COMMUNITY_LIKES_FILE),
        readJsonArray<StoredCommunityComment>(COMMUNITY_COMMENTS_FILE),
        readJsonArray<StoredCommunityFollow>(COMMUNITY_FOLLOWS_FILE),
      ]);

      const usersMap = new Map(users.map((u) => [u.id, u]));
      const followedSet = new Set(
        viewerId ? follows.filter((f) => f.followerId === viewerId).map((f) => f.followingId) : []
      );
      const likesByPost = new Map<string, number>();
      const likedByMe = new Set<string>();
      for (const l of likes) {
        likesByPost.set(l.postId, (likesByPost.get(l.postId) || 0) + 1);
        if (viewerId && l.userId === viewerId) likedByMe.add(l.postId);
      }
      const commentsByPost = new Map<string, number>();
      for (const c of comments) {
        commentsByPost.set(c.postId, (commentsByPost.get(c.postId) || 0) + 1);
      }

      let filtered = posts.filter((p) => p.status === 'published');
      if (
        categoryParam === 'singing' ||
        categoryParam === 'poetry' ||
        categoryParam === 'voiceover' ||
        categoryParam === 'instrument'
      ) {
        filtered = filtered.filter((p) => p.category === categoryParam);
      }
      if (authorFilter) {
        filtered = filtered.filter((p) => p.userId === authorFilter);
      }
      if (tab === 'following' && viewerId) {
        filtered = filtered.filter((p) => followedSet.has(p.userId));
      }

      filtered.sort((a, b) => {
        if (tab === 'popular') {
          const diff = (likesByPost.get(b.id) || 0) - (likesByPost.get(a.id) || 0);
          if (diff !== 0) return diff;
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      res.json({
        posts: filtered.slice(0, limit).map((p) => ({
          id: p.id,
          userId: p.userId,
          author: buildLocalAuthorSummary(p.userId, usersMap),
          title: p.title,
          caption: p.caption,
          category: p.category,
          mediaType: p.mediaType,
          mediaUrl: `/api/community/media/${p.id}`,
          mimeType: p.mimeType,
          durationSeconds: p.durationSeconds,
          byteSize: p.byteSize,
          likesCount: likesByPost.get(p.id) || 0,
          commentsCount: commentsByPost.get(p.id) || 0,
          likedByMe: likedByMe.has(p.id),
          followedByMe: followedSet.has(p.userId),
          status: p.status,
          createdAt: p.createdAt,
        })),
      });
    } catch {
      res.status(500).json({ error: 'خطا در دریافت فید جامعه نوا.' });
    }
  });

  app.post('/api/community/posts', async (req, res) => {
    try {
      const userId = await getRequestUserId(req);
      if (!userId) {
        return res.status(401).json({ error: 'برای انتشار اجرا ابتدا وارد حساب کاربری شوید.' });
      }
      await ensureLocalRadioStore();
      const body = req.body || {};
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 100) : '';
      const caption = typeof body.caption === 'string' ? body.caption.trim().slice(0, 600) : '';
      if (title.length < 2) {
        return res.status(400).json({ error: 'عنوان اجرا باید حداقل ۲ کاراکتر باشد.' });
      }

      const mediaType: CommunityMediaType = body.mediaType === 'video' ? 'video' : 'audio';
      const cleanMime = normalizeCommunityMediaMime(body.mimeType, mediaType);
      if (!cleanMime) {
        return res.status(400).json({
          error:
            mediaType === 'video'
              ? 'فرمت ویدئو پشتیبانی نمی‌شود. از MP4 یا WebM یا MOV استفاده کنید.'
              : 'فرمت صوت پشتیبانی نمی‌شود. از MP3 یا M4A یا WAV یا OGG یا WebM استفاده کنید.',
        });
      }

      const rawBase64 =
        typeof body.base64Media === 'string'
          ? body.base64Media.replace(/^data:[^;]+;base64,/, '').trim()
          : '';
      if (!rawBase64) {
        return res.status(400).json({ error: 'فایل صوتی یا ویدئویی ارسال نشده است.' });
      }

      const buffer = Buffer.from(rawBase64, 'base64');
      const maxBytes = mediaType === 'video' ? COMMUNITY_MAX_VIDEO_BYTES : COMMUNITY_MAX_AUDIO_BYTES;
      if (buffer.byteLength > maxBytes) {
        return res.status(413).json({
          error:
            mediaType === 'video'
              ? 'حجم ویدئو نباید بیشتر از ۱۰ مگابایت باشد.'
              : 'حجم فایل صوتی نباید بیشتر از ۴ مگابایت باشد.',
        });
      }

      const id = crypto.randomUUID();
      const ext = inferMediaExtension(cleanMime, mediaType);
      const fileName = `${id}.${ext}`;
      await fs.writeFile(path.join(COMMUNITY_MEDIA_DIR, fileName), buffer);

      const newPost: StoredCommunityPost = {
        id,
        userId,
        title,
        caption,
        category: sanitizeCommunityCategory(body.category),
        mediaType,
        mimeType: cleanMime,
        fileName,
        byteSize: buffer.byteLength,
        durationSeconds:
          typeof body.durationSeconds === 'number' && Number.isFinite(body.durationSeconds)
            ? Math.max(0, Math.min(Math.round(body.durationSeconds), 900))
            : 0,
        status: 'published',
        createdAt: new Date().toISOString(),
      };

      const [posts, users] = await Promise.all([
        readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE),
        readLocalUsers(),
      ]);
      posts.unshift(newPost);
      await writeJsonArray(COMMUNITY_POSTS_FILE, posts);
      const usersMap = new Map(users.map((u) => [u.id, u]));

      res.status(201).json({
        post: {
          id: newPost.id,
          userId: newPost.userId,
          author: buildLocalAuthorSummary(newPost.userId, usersMap),
          title: newPost.title,
          caption: newPost.caption,
          category: newPost.category,
          mediaType: newPost.mediaType,
          mediaUrl: `/api/community/media/${newPost.id}`,
          mimeType: newPost.mimeType,
          durationSeconds: newPost.durationSeconds,
          byteSize: newPost.byteSize,
          likesCount: 0,
          commentsCount: 0,
          likedByMe: false,
          followedByMe: false,
          status: newPost.status,
          createdAt: newPost.createdAt,
        },
      });
    } catch {
      res.status(500).json({ error: 'خطا در انتشار اثر در جامعه نوا.' });
    }
  });

  app.get('/api/community/media/:id', async (req, res) => {
    try {
      await ensureLocalRadioStore();
      const postId = req.params.id;
      const posts = await readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE);
      const post = posts.find((p) => p.id === postId);
      if (!post) return res.status(404).json({ error: 'فایل یافت نشد.' });

      if (post.status === 'hidden') {
        const viewerId = await getRequestUserId(req);
        const isAdmin = await isRequestAdmin(req);
        if (!isAdmin && viewerId !== post.userId) {
          return res.status(403).json({ error: 'این اثر موقتاً مخفی شده است.' });
        }
      }

      const filePath = path.join(COMMUNITY_MEDIA_DIR, path.basename(post.fileName));
      const fileData = await fs.readFile(filePath);
      const total = fileData.byteLength;
      const range = parseByteRangeHeader(req.headers.range || null, total);
      const cacheControl = post.status === 'published' ? 'public, max-age=86400' : 'private, no-store';

      if (range) {
        const chunk = fileData.subarray(range.start, range.end + 1);
        res.status(206);
        res.setHeader('Content-Type', post.mimeType);
        res.setHeader('Content-Range', `bytes ${range.start}-${range.end}/${total}`);
        res.setHeader('Content-Length', String(chunk.byteLength));
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Cache-Control', cacheControl);
        return res.send(chunk);
      }

      res.setHeader('Content-Type', post.mimeType);
      res.setHeader('Content-Length', String(total));
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', cacheControl);
      res.send(fileData);
    } catch {
      res.status(404).json({ error: 'فایل رسانه یافت نشد.' });
    }
  });

  app.post('/api/community/posts/:id/like', async (req, res) => {
    try {
      const userId = await getRequestUserId(req);
      if (!userId) return res.status(401).json({ error: 'برای پسندیدن اثر وارد حساب شوید.' });
      await ensureLocalRadioStore();
      const postId = req.params.id;
      const [posts, likes] = await Promise.all([
        readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE),
        readJsonArray<StoredCommunityLike>(COMMUNITY_LIKES_FILE),
      ]);
      if (!posts.some((p) => p.id === postId && p.status === 'published')) {
        return res.status(404).json({ error: 'اثر یافت نشد.' });
      }
      const existingIdx = likes.findIndex((l) => l.postId === postId && l.userId === userId);
      let liked = false;
      if (existingIdx >= 0) {
        likes.splice(existingIdx, 1);
      } else {
        likes.push({ postId, userId, createdAt: new Date().toISOString() });
        liked = true;
      }
      await writeJsonArray(COMMUNITY_LIKES_FILE, likes);
      res.json({ liked, likesCount: likes.filter((l) => l.postId === postId).length });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت پسند.' });
    }
  });

  app.get('/api/community/posts/:id/comments', async (req, res) => {
    try {
      await ensureLocalRadioStore();
      const postId = req.params.id;
      const [comments, users] = await Promise.all([
        readJsonArray<StoredCommunityComment>(COMMUNITY_COMMENTS_FILE),
        readLocalUsers(),
      ]);
      const usersMap = new Map(users.map((u) => [u.id, u]));
      const filtered = comments
        .filter((c) => c.postId === postId)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      res.json({
        comments: filtered.map((c) => ({
          id: c.id,
          postId: c.postId,
          userId: c.userId,
          author: buildLocalAuthorSummary(c.userId, usersMap),
          text: c.text,
          createdAt: c.createdAt,
        })),
      });
    } catch {
      res.status(500).json({ error: 'خطا در دریافت نظرات.' });
    }
  });

  app.post('/api/community/posts/:id/comments', async (req, res) => {
    try {
      const userId = await getRequestUserId(req);
      if (!userId) return res.status(401).json({ error: 'برای ثبت نظر وارد حساب شوید.' });
      await ensureLocalRadioStore();
      const postId = req.params.id;
      const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 400) : '';
      if (!text) return res.status(400).json({ error: 'متن نظر نمی‌تواند خالی باشد.' });

      const [posts, comments, users] = await Promise.all([
        readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE),
        readJsonArray<StoredCommunityComment>(COMMUNITY_COMMENTS_FILE),
        readLocalUsers(),
      ]);
      if (!posts.some((p) => p.id === postId && p.status === 'published')) {
        return res.status(404).json({ error: 'اثر یافت نشد.' });
      }
      const newComment: StoredCommunityComment = {
        id: crypto.randomUUID(),
        postId,
        userId,
        text,
        createdAt: new Date().toISOString(),
      };
      comments.push(newComment);
      await writeJsonArray(COMMUNITY_COMMENTS_FILE, comments);
      const usersMap = new Map(users.map((u) => [u.id, u]));

      res.status(201).json({
        comment: {
          ...newComment,
          author: buildLocalAuthorSummary(userId, usersMap),
        },
        commentsCount: comments.filter((c) => c.postId === postId).length,
      });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت نظر.' });
    }
  });

  app.delete('/api/community/comments/:id', async (req, res) => {
    try {
      await ensureLocalRadioStore();
      const userId = await getRequestUserId(req);
      const isAdmin = await isRequestAdmin(req);
      if (!userId && !isAdmin) return res.status(401).json({ error: 'اجازه دسترسی ندارید.' });
      const comments = await readJsonArray<StoredCommunityComment>(COMMUNITY_COMMENTS_FILE);
      const idx = comments.findIndex((c) => c.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'نظر یافت نشد.' });
      if (!isAdmin && comments[idx].userId !== userId) {
        return res.status(403).json({ error: 'فقط نویسنده نظر یا مدیر مجاز به حذف است.' });
      }
      const postId = comments[idx].postId;
      comments.splice(idx, 1);
      await writeJsonArray(COMMUNITY_COMMENTS_FILE, comments);
      res.json({ ok: true, commentsCount: comments.filter((c) => c.postId === postId).length });
    } catch {
      res.status(500).json({ error: 'خطا در حذف نظر.' });
    }
  });

  app.post('/api/community/users/:id/follow', async (req, res) => {
    try {
      const userId = await getRequestUserId(req);
      if (!userId) return res.status(401).json({ error: 'برای دنبال‌کردن وارد حساب شوید.' });
      const targetId = req.params.id;
      if (targetId === userId) {
        return res.status(400).json({ error: 'امکان دنبال‌کردن حساب خودتان وجود ندارد.' });
      }
      await ensureLocalRadioStore();
      const [users, follows] = await Promise.all([
        readLocalUsers(),
        readJsonArray<StoredCommunityFollow>(COMMUNITY_FOLLOWS_FILE),
      ]);
      if (!users.some((u) => u.id === targetId)) {
        return res.status(404).json({ error: 'کاربر یافت نشد.' });
      }
      const idx = follows.findIndex((f) => f.followerId === userId && f.followingId === targetId);
      let following = false;
      if (idx >= 0) {
        follows.splice(idx, 1);
      } else {
        follows.push({ followerId: userId, followingId: targetId, createdAt: new Date().toISOString() });
        following = true;
      }
      await writeJsonArray(COMMUNITY_FOLLOWS_FILE, follows);
      res.json({
        following,
        followersCount: follows.filter((f) => f.followingId === targetId).length,
      });
    } catch {
      res.status(500).json({ error: 'خطا در تغییر وضعیت دنبال‌کردن.' });
    }
  });

  app.get('/api/community/users/:id', async (req, res) => {
    try {
      await ensureLocalRadioStore();
      const targetId = req.params.id;
      const viewerId = await getRequestUserId(req);
      const [users, posts, likes, comments, follows] = await Promise.all([
        readLocalUsers(),
        readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE),
        readJsonArray<StoredCommunityLike>(COMMUNITY_LIKES_FILE),
        readJsonArray<StoredCommunityComment>(COMMUNITY_COMMENTS_FILE),
        readJsonArray<StoredCommunityFollow>(COMMUNITY_FOLLOWS_FILE),
      ]);
      const user = users.find((u) => u.id === targetId);
      if (!user) return res.status(404).json({ error: 'پروفایل هنری یافت نشد.' });

      const userPosts = posts
        .filter((p) => p.userId === targetId && p.status === 'published')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const authorSummary = {
        id: user.id,
        displayName: user.displayName,
        avatarId: sanitizeAvatarId(user.avatarId),
        specialty: sanitizeSpecialty(user.specialty),
        favoriteInstrument: user.favoriteInstrument || '',
      };
      const isFollowing = Boolean(
        viewerId && follows.some((f) => f.followerId === viewerId && f.followingId === targetId)
      );
      const likedIds = new Set(viewerId ? likes.filter((l) => l.userId === viewerId).map((l) => l.postId) : []);
      const totalLikes = likes.filter((l) => userPosts.some((p) => p.id === l.postId)).length;

      res.json({
        profile: {
          ...authorSummary,
          bio: user.bio || '',
          createdAt: user.createdAt,
          followersCount: follows.filter((f) => f.followingId === targetId).length,
          followingCount: follows.filter((f) => f.followerId === targetId).length,
          postsCount: userPosts.length,
          totalLikes,
          isFollowing,
          posts: userPosts.map((p) => ({
            id: p.id,
            userId: p.userId,
            author: authorSummary,
            title: p.title,
            caption: p.caption,
            category: p.category,
            mediaType: p.mediaType,
            mediaUrl: `/api/community/media/${p.id}`,
            mimeType: p.mimeType,
            durationSeconds: p.durationSeconds,
            byteSize: p.byteSize,
            likesCount: likes.filter((l) => l.postId === p.id).length,
            commentsCount: comments.filter((c) => c.postId === p.id).length,
            likedByMe: likedIds.has(p.id),
            followedByMe: isFollowing,
            status: p.status,
            createdAt: p.createdAt,
          })),
        },
      });
    } catch {
      res.status(500).json({ error: 'خطا در دریافت پروفایل هنری.' });
    }
  });

  app.post('/api/community/posts/:id/report', async (req, res) => {
    try {
      const userId = await getRequestUserId(req);
      if (!userId) return res.status(401).json({ error: 'برای ثبت گزارش تخلف وارد حساب شوید.' });
      await ensureLocalRadioStore();
      const postId = req.params.id;
      const [posts, reports] = await Promise.all([
        readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE),
        readJsonArray<StoredCommunityReport>(COMMUNITY_REPORTS_FILE),
      ]);
      if (!posts.some((p) => p.id === postId)) {
        return res.status(404).json({ error: 'اثر یافت نشد.' });
      }
      if (reports.some((r) => r.postId === postId && r.reporterUserId === userId && r.status === 'open')) {
        return res.json({ ok: true, alreadyReported: true });
      }
      reports.unshift({
        id: crypto.randomUUID(),
        postId,
        reporterUserId: userId,
        reason: sanitizeReportReason(req.body?.reason),
        details: typeof req.body?.details === 'string' ? req.body.details.trim().slice(0, 400) : '',
        status: 'open',
        createdAt: new Date().toISOString(),
      });
      await writeJsonArray(COMMUNITY_REPORTS_FILE, reports);
      res.status(201).json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت گزارش.' });
    }
  });

  const deleteLocalCommunityPost = async (postId: string) => {
    const [posts, likes, comments, reports] = await Promise.all([
      readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE),
      readJsonArray<StoredCommunityLike>(COMMUNITY_LIKES_FILE),
      readJsonArray<StoredCommunityComment>(COMMUNITY_COMMENTS_FILE),
      readJsonArray<StoredCommunityReport>(COMMUNITY_REPORTS_FILE),
    ]);
    const target = posts.find((p) => p.id === postId);
    if (target) {
      await fs.unlink(path.join(COMMUNITY_MEDIA_DIR, path.basename(target.fileName))).catch(() => {});
    }
    await Promise.all([
      writeJsonArray(COMMUNITY_POSTS_FILE, posts.filter((p) => p.id !== postId)),
      writeJsonArray(COMMUNITY_LIKES_FILE, likes.filter((l) => l.postId !== postId)),
      writeJsonArray(COMMUNITY_COMMENTS_FILE, comments.filter((c) => c.postId !== postId)),
      writeJsonArray(
        COMMUNITY_REPORTS_FILE,
        reports.map((r) => (r.postId === postId ? { ...r, status: 'actioned' as const } : r))
      ),
    ]);
    return Boolean(target);
  };

  app.delete('/api/community/posts/:id', async (req, res) => {
    try {
      await ensureLocalRadioStore();
      const userId = await getRequestUserId(req);
      const isAdmin = await isRequestAdmin(req);
      if (!userId && !isAdmin) return res.status(401).json({ error: 'اجازه دسترسی ندارید.' });
      const posts = await readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE);
      const existing = posts.find((p) => p.id === req.params.id);
      if (!existing) return res.status(404).json({ error: 'اثر یافت نشد.' });
      if (!isAdmin && existing.userId !== userId) {
        return res.status(403).json({ error: 'فقط صاحب اثر یا مدیر مجاز به حذف آن است.' });
      }
      await deleteLocalCommunityPost(existing.id);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در حذف اثر.' });
    }
  });

  app.get('/api/admin/community/overview', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      await ensureLocalRadioStore();
      const [posts, users, likes, comments, reports] = await Promise.all([
        readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE),
        readLocalUsers(),
        readJsonArray<StoredCommunityLike>(COMMUNITY_LIKES_FILE),
        readJsonArray<StoredCommunityComment>(COMMUNITY_COMMENTS_FILE),
        readJsonArray<StoredCommunityReport>(COMMUNITY_REPORTS_FILE),
      ]);
      const usersMap = new Map(users.map((u) => [u.id, u]));
      const postsMap = new Map(posts.map((p) => [p.id, p]));

      const sortedReports = [...reports].sort((a, b) => {
        if (a.status === 'open' && b.status !== 'open') return -1;
        if (a.status !== 'open' && b.status === 'open') return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      res.json({
        stats: {
          totalPosts: posts.length,
          hiddenPosts: posts.filter((p) => p.status === 'hidden').length,
          openReports: reports.filter((r) => r.status === 'open').length,
          totalComments: comments.length,
          totalLikes: likes.length,
        },
        reports: sortedReports.map((r) => {
          const post = postsMap.get(r.postId);
          return {
            id: r.id,
            postId: r.postId,
            postTitle: post?.title || 'اثر حذف‌شده',
            postAuthorName: post ? usersMap.get(post.userId)?.displayName || 'هنرمند نوا' : '—',
            postStatus: post?.status || 'hidden',
            postMediaType: post?.mediaType || 'audio',
            postMediaUrl: `/api/community/media/${r.postId}`,
            reporterUserId: r.reporterUserId,
            reporterName: usersMap.get(r.reporterUserId)?.displayName || 'کاربر نوا',
            reason: r.reason,
            details: r.details,
            status: r.status,
            createdAt: r.createdAt,
          };
        }),
        posts: [...posts]
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .map((p) => ({
            id: p.id,
            userId: p.userId,
            author: buildLocalAuthorSummary(p.userId, usersMap),
            title: p.title,
            caption: p.caption,
            category: p.category,
            mediaType: p.mediaType,
            mediaUrl: `/api/community/media/${p.id}`,
            mimeType: p.mimeType,
            durationSeconds: p.durationSeconds,
            byteSize: p.byteSize,
            likesCount: likes.filter((l) => l.postId === p.id).length,
            commentsCount: comments.filter((c) => c.postId === p.id).length,
            likedByMe: false,
            followedByMe: false,
            status: p.status,
            createdAt: p.createdAt,
          })),
      });
    } catch {
      res.status(500).json({ error: 'خطا در بارگذاری مدیریت انجمن.' });
    }
  });

  app.post('/api/admin/community/reports/:id/resolve', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      await ensureLocalRadioStore();
      const action = req.body?.action === 'delete' ? 'delete' : req.body?.action === 'hide' ? 'hide' : 'dismiss';
      const reports = await readJsonArray<StoredCommunityReport>(COMMUNITY_REPORTS_FILE);
      const report = reports.find((r) => r.id === req.params.id);
      if (!report) return res.status(404).json({ error: 'گزارش یافت نشد.' });

      if (action === 'dismiss') {
        report.status = 'dismissed';
        await writeJsonArray(COMMUNITY_REPORTS_FILE, reports);
      } else if (action === 'hide') {
        const posts = await readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE);
        for (const p of posts) {
          if (p.id === report.postId) p.status = 'hidden';
        }
        for (const r of reports) {
          if (r.postId === report.postId) r.status = 'actioned';
        }
        await Promise.all([
          writeJsonArray(COMMUNITY_POSTS_FILE, posts),
          writeJsonArray(COMMUNITY_REPORTS_FILE, reports),
        ]);
      } else if (action === 'delete') {
        await deleteLocalCommunityPost(report.postId);
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در رسیدگی به گزارش.' });
    }
  });

  app.post('/api/admin/community/posts/:id/status', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      await ensureLocalRadioStore();
      const nextStatus = req.body?.status === 'hidden' ? 'hidden' : 'published';
      const posts = await readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE);
      const post = posts.find((p) => p.id === req.params.id);
      if (!post) return res.status(404).json({ error: 'اثر یافت نشد.' });
      post.status = nextStatus;
      await writeJsonArray(COMMUNITY_POSTS_FILE, posts);
      res.json({ ok: true, status: nextStatus });
    } catch {
      res.status(500).json({ error: 'خطا در تغییر وضعیت اثر.' });
    }
  });

  app.delete('/api/admin/community/posts/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      await ensureLocalRadioStore();
      await deleteLocalCommunityPost(req.params.id);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در حذف اثر.' });
    }
  });

  // =========================================================================
  // NAVA RADIO 2.0 — Public & User Routes (local dev mirror of worker.ts)
  // =========================================================================

  app.get('/api/radio2/overview', async (req, res) => {
    try {
      const store = await readRadio2Store();
      const userId = await getRequestUserId(req);
      const shows = hydrateRadio2Shows(store);
      const episodes = store.episodes
        .filter((e) => e.status === 'published')
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        .map((ep) => hydrateRadio2Episode(store, ep, userId));
      const schedule = store.schedule.map((slot) => {
        const ep = slot.episodeId ? episodes.find((e) => e.id === slot.episodeId) : undefined;
        const sh = shows.find((s) => s.id === slot.showId);
        return {
          ...slot,
          showTitle: sh?.title || slot.showTitle,
          hostName: sh?.hostName || slot.hostName,
          episodeTitle: ep?.title || slot.episodeTitle || null,
          episodeAudioUrl: ep?.audioUrl || slot.episodeAudioUrl || null,
        };
      });
      const resolved = resolveCurrentSchedulePlayback(schedule, episodes, new Date());
      res.json({
        shows,
        episodes,
        schedule,
        categories: RADIO_CATEGORIES,
        mode: resolved.mode,
        nowPlaying: resolved.nowPlaying,
        nextUp: resolved.nextUp,
        storageMode: 'local',
      });
    } catch {
      res.status(500).json({ error: 'خطا در بارگذاری رادیو نوا.' });
    }
  });

  app.get('/api/radio2/episodes/:id', async (req, res) => {
    try {
      const store = await readRadio2Store();
      const userId = await getRequestUserId(req);
      const rawEp = store.episodes.find((e) => e.id === req.params.id && e.status === 'published');
      if (!rawEp) return res.status(404).json({ error: 'قسمت مورد نظر یافت نشد.' });
      const episode = hydrateRadio2Episode(store, rawEp, userId);
      const comments = store.comments
        .filter((c) => c.episodeId === rawEp.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const relatedEpisodes = store.episodes
        .filter((e) => e.id !== rawEp.id && e.status === 'published')
        .sort((a, b) => {
          const scoreA = a.showId === rawEp.showId ? 2 : a.categorySlug === rawEp.categorySlug ? 1 : 0;
          const scoreB = b.showId === rawEp.showId ? 2 : b.categorySlug === rawEp.categorySlug ? 1 : 0;
          return scoreB - scoreA || b.publishedAt.localeCompare(a.publishedAt);
        })
        .slice(0, 4)
        .map((e) => hydrateRadio2Episode(store, e, userId));
      res.json({ episode, comments, relatedEpisodes });
    } catch {
      res.status(500).json({ error: 'خطا در بارگذاری جزئیات قسمت.' });
    }
  });

  app.get('/api/radio2/audio/:id', async (req, res) => {
    try {
      const safeKey = sanitizeSafeId(req.params.id);
      if (!safeKey) return res.status(400).json({ error: 'شناسه نامعتبر است.' });
      const store = await readRadio2Store();
      const entry = store.audioIndex[safeKey];
      if (!entry) return res.status(404).json({ error: 'فایل صوتی یافت نشد.' });
      const mediaPath = resolveSafeRadio2MediaPath(entry.fileName);
      if (!mediaPath) return res.status(400).json({ error: 'مسیر فایل نامعتبر است.' });
      const fileBuf = await fs.readFile(mediaPath);
      const total = fileBuf.byteLength;
      const rangeHeader = req.headers.range;
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Type', entry.mimeType || 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      if (rangeHeader) {
        const range = parseByteRangeHeader(rangeHeader, total);
        if (!range) {
          res.setHeader('Content-Range', `bytes */${total}`);
          return res.status(416).end();
        }
        const chunk = fileBuf.subarray(range.start, range.end + 1);
        res.status(206);
        res.setHeader('Content-Range', `bytes ${range.start}-${range.end}/${total}`);
        res.setHeader('Content-Length', String(chunk.byteLength));
        return res.end(chunk);
      }
      res.setHeader('Content-Length', String(total));
      return res.end(fileBuf);
    } catch {
      res.status(404).json({ error: 'فایل صوتی در دسترس نیست.' });
    }
  });

  app.post('/api/radio2/episodes/:id/play', async (req, res) => {
    try {
      const store = await readRadio2Store();
      const ep = store.episodes.find((e) => e.id === req.params.id);
      if (!ep) return res.status(404).json({ error: 'قسمت یافت نشد.' });
      const userId = await getRequestUserId(req);
      const listenSeconds = Math.max(0, Math.min(86400, Number(req.body?.listenSeconds) || 0));
      const completionPct = Math.max(0, Math.min(100, Number(req.body?.completionPct) || 0));
      ep.playsCount = (ep.playsCount || 0) + 1;
      const ipHash = crypto
        .createHash('sha256')
        .update(userId || String(req.ip || 'anon'))
        .digest('hex')
        .slice(0, 16);
      store.playHistory.push({
        id: `play_${crypto.randomUUID().slice(0, 12)}`,
        episodeId: ep.id,
        listenerKey: userId || ipHash,
        listenSeconds,
        completionPct,
        createdAt: new Date().toISOString(),
      });
      if (store.playHistory.length > 5000) {
        store.playHistory = store.playHistory.slice(-5000);
      }
      await writeRadio2Store(store);
      res.json({ ok: true, playsCount: ep.playsCount });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت پخش.' });
    }
  });

  app.post('/api/radio2/episodes/:id/like', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) return res.status(401).json({ error: 'برای پسندیدن ابتدا وارد حساب شوید.' });
    try {
      const store = await readRadio2Store();
      const ep = store.episodes.find((e) => e.id === req.params.id && e.status === 'published');
      if (!ep) return res.status(404).json({ error: 'قسمت یافت نشد.' });
      const idx = store.likes.findIndex((l) => l.episodeId === ep.id && l.userId === userId);
      let liked = false;
      if (idx >= 0) {
        store.likes.splice(idx, 1);
      } else {
        store.likes.push({ episodeId: ep.id, userId });
        liked = true;
      }
      await writeRadio2Store(store);
      const likesCount = store.likes.filter((l) => l.episodeId === ep.id).length;
      res.json({ liked, likesCount });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت پسند.' });
    }
  });

  app.post('/api/radio2/episodes/:id/bookmark', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) return res.status(401).json({ error: 'برای ذخیره ابتدا وارد حساب شوید.' });
    try {
      const store = await readRadio2Store();
      const ep = store.episodes.find((e) => e.id === req.params.id && e.status === 'published');
      if (!ep) return res.status(404).json({ error: 'قسمت یافت نشد.' });
      const idx = store.bookmarks.findIndex((b) => b.episodeId === ep.id && b.userId === userId);
      let bookmarked = false;
      if (idx >= 0) {
        store.bookmarks.splice(idx, 1);
      } else {
        store.bookmarks.push({ episodeId: ep.id, userId });
        bookmarked = true;
      }
      await writeRadio2Store(store);
      const bookmarksCount = store.bookmarks.filter((b) => b.episodeId === ep.id).length;
      res.json({ bookmarked, bookmarksCount });
    } catch {
      res.status(500).json({ error: 'خطا در ذخیره‌سازی.' });
    }
  });

  app.post('/api/radio2/episodes/:id/comments', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) return res.status(401).json({ error: 'برای ارسال نظر ابتدا وارد حساب شوید.' });
    const text = String(req.body?.text || '').trim().slice(0, 600);
    if (!text) return res.status(400).json({ error: 'متن نظر نمی‌تواند خالی باشد.' });
    try {
      const store = await readRadio2Store();
      const ep = store.episodes.find((e) => e.id === req.params.id && e.status === 'published');
      if (!ep) return res.status(404).json({ error: 'قسمت یافت نشد.' });
      const users = await readJsonArray<StoredUser>(USERS_FILE);
      const user = users.find((u) => u.id === userId);
      const comment: PodcastComment = {
        id: `pc_${crypto.randomUUID().slice(0, 12)}`,
        episodeId: ep.id,
        userId,
        authorName: user?.displayName || 'شنونده نوا',
        authorAvatarId: user?.avatarId,
        text,
        createdAt: new Date().toISOString(),
      };
      store.comments.unshift(comment);
      await writeRadio2Store(store);
      res.status(201).json({ comment, commentsCount: store.comments.filter((c) => c.episodeId === ep.id).length });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت نظر.' });
    }
  });

  app.post('/api/radio2/episodes/:id/poll', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) return res.status(401).json({ error: 'برای شرکت در نظرسنجی ابتدا وارد حساب شوید.' });
    const optionId = String(req.body?.optionId || '').trim();
    if (!optionId) return res.status(400).json({ error: 'گزینه نظرسنجی مشخص نیست.' });
    try {
      const store = await readRadio2Store();
      const ep = store.episodes.find((e) => e.id === req.params.id && e.status === 'published');
      if (!ep || !ep.pollOptions?.some((o) => o.id === optionId)) {
        return res.status(404).json({ error: 'گزینه نظرسنجی یافت نشد.' });
      }
      const existing = store.pollVotes.find((v) => v.episodeId === ep.id && v.userId === userId);
      if (existing) {
        existing.optionId = optionId;
      } else {
        store.pollVotes.push({ episodeId: ep.id, userId, optionId });
      }
      await writeRadio2Store(store);
      const updated = hydrateRadio2Episode(store, ep, userId);
      res.json({ pollOptions: updated.pollOptions, userVotedOptionId: optionId });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت رای.' });
    }
  });

  app.post('/api/radio2/suggestions', async (req, res) => {
    const message = String(req.body?.message || '').trim().slice(0, 600);
    const senderName = String(req.body?.senderName || '').trim().slice(0, 80) || 'شنونده نوا';
    const kind = req.body?.kind === 'question' ? 'question' : 'topic';
    const showId = req.body?.showId ? String(req.body.showId).trim() : null;
    if (message.length < 4) {
      return res.status(400).json({ error: 'لطفاً متن پیشنهاد یا پرسش خود را کامل‌تر بنویسید.' });
    }
    try {
      const store = await readRadio2Store();
      const show = showId ? store.shows.find((s) => s.id === showId) : undefined;
      const suggestion: RadioSuggestion = {
        id: `sug_${crypto.randomUUID().slice(0, 12)}`,
        showId: show ? show.id : null,
        showTitle: show?.title,
        kind,
        senderName,
        message,
        status: 'new',
        createdAt: new Date().toISOString(),
      };
      store.suggestions.unshift(suggestion);
      await writeRadio2Store(store);
      res.status(201).json({ suggestion });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت پیشنهاد.' });
    }
  });

  // =========================================================================
  // NAVA RADIO 2.0 — AI Content Studio Admin Routes
  // =========================================================================

  app.get('/api/admin/radio2/dashboard', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      const store = await readRadio2Store();
      const shows = hydrateRadio2Shows(store);
      const episodes = store.episodes
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        .map((ep) => hydrateRadio2Episode(store, ep, null));
      const jobs = [...store.jobs]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((j) => ({
          ...j,
          showTitle: shows.find((s) => s.id === j.showId)?.title || j.showTitle || '',
        }));
      const youtubeConfigured = Boolean(
        process.env.YOUTUBE_CLIENT_ID &&
          process.env.YOUTUBE_CLIENT_SECRET &&
          process.env.YOUTUBE_REFRESH_TOKEN
      );
      res.json({
        shows,
        jobs,
        episodes,
        schedule: store.schedule,
        licenses: store.licenses,
        youtubePublications: store.youtubePublications,
        suggestions: store.suggestions,
        analytics: computeRadio2Analytics(store),
        storageMode: 'local',
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
        youtubeConfigured,
      });
    } catch {
      res.status(500).json({ error: 'خطا در بارگذاری استودیو رادیو.' });
    }
  });

  app.post('/api/admin/radio2/jobs', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    const title = String(req.body?.title || '').trim().slice(0, 140);
    const topic = String(req.body?.topic || '').trim().slice(0, 500);
    const showId = String(req.body?.showId || '').trim();
    const targetAudience = String(req.body?.targetAudience || 'علاقه‌مندان موسیقی و آواز فارسی').trim().slice(0, 140);
    const presenterDualHost = Boolean(req.body?.presenterDualHost);
    if (!title || !topic || !showId) {
      return res.status(400).json({ error: 'برنامه، عنوان و موضوع الزامی است.' });
    }
    try {
      const store = await readRadio2Store();
      const show = store.shows.find((s) => s.id === showId);
      if (!show) return res.status(404).json({ error: 'برنامه انتخاب‌شده یافت نشد.' });
      const now = new Date().toISOString();
      const job: RadioContentJob = {
        id: `job_${crypto.randomUUID().slice(0, 10)}`,
        showId: show.id,
        showTitle: show.title,
        title,
        topic,
        targetAudience,
        stage: 'draft',
        editorNotes: '',
        researchSummary: '',
        scriptText: '',
        musicExpertNotes: '',
        presenterNotes: '',
        presenterDualHost: presenterDualHost || show.slug === 'gap-e-musighai',
        producerNotes: '',
        publisherTitle: title,
        publisherDescription: '',
        publisherTags: [show.title, show.categoryLabel, 'رادیو نوا'],
        shortClips: [],
        hasUncertainFacts: false,
        audioUrl: null,
        audioMimeType: null,
        audioByteSize: 0,
        durationSeconds: 0,
        licenseId: null,
        publishedEpisodeId: null,
        aiDisclosureRequired: true,
        lastError: null,
        sources: [],
        createdAt: now,
        updatedAt: now,
      };
      store.jobs.unshift(job);
      await writeRadio2Store(store);
      res.status(201).json({ job });
    } catch {
      res.status(500).json({ error: 'خطا در ایجاد سفارش تولید.' });
    }
  });

  app.patch('/api/admin/radio2/jobs/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      const store = await readRadio2Store();
      const job = store.jobs.find((j) => j.id === req.params.id);
      if (!job) return res.status(404).json({ error: 'پرونده تولید یافت نشد.' });
      const body = req.body || {};
      const validStages = new Set<RadioJobStage>(RADIO_JOB_STAGES.map((s) => s.id));
      if (typeof body.stage === 'string' && validStages.has(body.stage as RadioJobStage)) {
        const nextStage = body.stage as RadioJobStage;
        if (nextStage === 'published' && job.stage !== 'approved' && !job.publishedEpisodeId) {
          return res.status(400).json({ error: 'انتشار تنها پس از تایید مدیر مجاز است.' });
        }
        job.stage = nextStage;
        if (nextStage === 'approved') {
          store.approvals.push({
            id: `apr_${crypto.randomUUID().slice(0, 10)}`,
            jobId: job.id,
            episodeId: job.publishedEpisodeId,
            action: 'approved',
            note: 'تاییدشده توسط مدیر در پنل استودیو رادیو',
            createdAt: new Date().toISOString(),
          });
        }
      }
      if (typeof body.title === 'string') job.title = body.title.trim().slice(0, 140) || job.title;
      if (typeof body.topic === 'string') job.topic = body.topic.trim().slice(0, 500);
      if (typeof body.editorNotes === 'string') job.editorNotes = body.editorNotes.slice(0, 4000);
      if (typeof body.researchSummary === 'string') job.researchSummary = body.researchSummary.slice(0, 6000);
      if (typeof body.scriptText === 'string') job.scriptText = body.scriptText.slice(0, 18000);
      if (typeof body.musicExpertNotes === 'string') job.musicExpertNotes = body.musicExpertNotes.slice(0, 6000);
      if (typeof body.presenterNotes === 'string') job.presenterNotes = body.presenterNotes.slice(0, 4000);
      if (typeof body.presenterDualHost === 'boolean') job.presenterDualHost = body.presenterDualHost;
      if (typeof body.producerNotes === 'string') job.producerNotes = body.producerNotes.slice(0, 4000);
      if (typeof body.publisherTitle === 'string') job.publisherTitle = body.publisherTitle.trim().slice(0, 100);
      if (typeof body.publisherDescription === 'string') job.publisherDescription = body.publisherDescription.slice(0, 4000);
      if (Array.isArray(body.publisherTags)) {
        job.publisherTags = body.publisherTags.map((t: unknown) => String(t).trim()).filter(Boolean).slice(0, 15);
      }
      if (typeof body.licenseId === 'string' || body.licenseId === null) job.licenseId = body.licenseId || null;
      if (typeof body.aiDisclosureRequired === 'boolean') job.aiDisclosureRequired = body.aiDisclosureRequired;
      if (typeof body.durationSeconds === 'number' && Number.isFinite(body.durationSeconds)) {
        job.durationSeconds = Math.max(0, Math.min(14400, Math.floor(body.durationSeconds)));
      }
      if (Array.isArray(body.shortClips)) {
        job.shortClips = body.shortClips.slice(0, 5).map((c: any) => ({
          title: String(c?.title || '').slice(0, 90),
          startHint: String(c?.startHint || '').slice(0, 30),
          hook: String(c?.hook || '').slice(0, 200),
        }));
      }
      job.updatedAt = new Date().toISOString();
      await writeRadio2Store(store);
      res.json({ job });
    } catch {
      res.status(500).json({ error: 'خطا در به‌روزرسانی پرونده.' });
    }
  });

  app.post('/api/admin/radio2/jobs/:id/run-stage', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'کلید هوش مصنوعی در سرور تنظیم نشده است.' });
    }
    const role = String(req.body?.role || '') as RadioAiAgentRole;
    if (!['editor', 'researcher', 'scriptwriter', 'music_expert', 'publisher'].includes(role)) {
      return res.status(400).json({ error: 'نقش ایجنت نامعتبر است.' });
    }
    try {
      const store = await readRadio2Store();
      const job = store.jobs.find((j) => j.id === req.params.id);
      if (!job) return res.status(404).json({ error: 'پرونده یافت نشد.' });
      const show = store.shows.find((s) => s.id === job.showId);
      const showContext = `نام برنامه: ${show?.title || ''}\nلحن مجری: ${show?.hostPersona || ''}\nعنوان قسمت: ${job.title}\nموضوع: ${job.topic}\nمخاطب: ${job.targetAudience}\nدو مجری: ${job.presenterDualHost ? 'بله (آوا و رادین)' : 'خیر (تک‌گوینده)'}`;

      let prompt = '';
      if (role === 'editor') {
        prompt = `تو سردبیر هوشمند رادیو نوا هستی. برای این قسمت برنامه یک طرح دقیق سردبیری به فارسی بنویس.\n${showContext}\nخروجی فقط JSON باشد:\n{"editorNotes":"...","angles":["..."],"suggestedDurationSec":240,"nextQuestions":["..."]}`;
      } else if (role === 'researcher') {
        prompt = `تو پژوهشگر موسیقی رادیو نوا هستی. نکات علمی و تاریخی معتبر و قابل استناد را بررسی کن و اگر نکته‌ای قطعی نیست صریحا به عنوان نامطمئن علامت بزن. از جعل منبع یا لینک خودداری کن.\n${showContext}\nیادداشت سردبیر:\n${job.editorNotes}\nخروجی فقط JSON باشد:\n{"researchSummary":"...","hasUncertainFacts":false,"sources":[{"title":"...","url":"","note":"...","verified":false,"isUncertain":false}]}`;
      } else if (role === 'scriptwriter') {
        prompt = `تو نویسنده رادیویی و پادکست فارسی رادیو نوا هستی. یک متن گویندگی گرم، روان، استاندارد و آماده اجرا به زبان فارسی بنویس (بدون پرگویی و بدون ادعای پخش زنده دروغین). ${job.presenterDualHost ? 'به صورت گفت‌وگوی طبیعی میان «آوا:» و «رادین:» بنویس.' : 'به صورت تک‌گویی صمیمی مجری بنویس.'}\n${showContext}\nخلاصه پژوهش:\n${job.researchSummary}\nیادداشت کارشناس موسیقی:\n${job.musicExpertNotes}\nخروجی فقط JSON باشد:\n{"scriptText":"...","presenterNotes":"...","durationSeconds":240,"pollQuestion":"...","pollOptions":["گزینه اول","گزینه دوم","گزینه سوم"]}`;
      } else if (role === 'music_expert') {
        prompt = `تو کارشناس موسیقی ایرانی و جهانی رادیو نوا هستی. درستی اصطلاحات سازی، دستگاه/گام، تلفظ نام هنرمندان، و پیشنهاد نکات فنی گوش‌دادن را بررسی کن.\n${showContext}\nپژوهش:\n${job.researchSummary}\nمتن:\n${job.scriptText.slice(0, 2500)}\nخروجی فقط JSON باشد:\n{"musicExpertNotes":"...","hasUncertainFacts":false}`;
      } else {
        prompt = `تو ناشر محتوای رادیو و یوتیوب نوا هستی. عنوان جذاب، توضیح استاندارد، برچسب‌ها و ۳ ایده برش کوتاه عمودی (۹:۱۶) بساز.\n${showContext}\nمتن خلاصه:\n${job.scriptText.slice(0, 2200)}\nخروجی فقط JSON باشد:\n{"publisherTitle":"...","publisherDescription":"...","publisherTags":["..."],"shortClips":[{"title":"...","startHint":"00:30","hook":"..."}]}`;
      }

      const aiResponse = await generateContentWithFallback({
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.55,
        },
      });
      const rawText = aiResponse?.text || '';
      const parsed = safeParseJsonObject(rawText) || {};
      const now = new Date().toISOString();

      if (role === 'editor') {
        job.editorNotes = String(parsed.editorNotes || rawText).slice(0, 4000);
        if (typeof parsed.suggestedDurationSec === 'number') {
          job.durationSeconds = Math.max(60, Math.min(3600, Math.floor(parsed.suggestedDurationSec)));
        }
        job.stage = 'research';
      } else if (role === 'researcher') {
        job.researchSummary = String(parsed.researchSummary || rawText).slice(0, 6000);
        job.hasUncertainFacts = Boolean(parsed.hasUncertainFacts);
        if (Array.isArray(parsed.sources)) {
          const newSources: RadioContentSource[] = parsed.sources.slice(0, 8).map((s: any) => ({
            id: `src_${crypto.randomUUID().slice(0, 8)}`,
            jobId: job.id,
            title: String(s?.title || 'منبع پژوهشی').slice(0, 140),
            url: typeof s?.url === 'string' && /^https?:\/\//i.test(s.url) ? s.url.slice(0, 300) : '',
            note: String(s?.note || '').slice(0, 300),
            verified: Boolean(s?.verified),
            isUncertain: Boolean(s?.isUncertain),
            createdAt: now,
          }));
          job.sources = newSources;
          if (newSources.some((s) => s.isUncertain)) job.hasUncertainFacts = true;
        }
        job.stage = 'script';
      } else if (role === 'scriptwriter') {
        job.scriptText = String(parsed.scriptText || rawText).slice(0, 18000);
        job.presenterNotes = String(parsed.presenterNotes || '').slice(0, 3000);
        if (typeof parsed.durationSeconds === 'number') {
          job.durationSeconds = Math.max(60, Math.min(3600, Math.floor(parsed.durationSeconds)));
        }
        job.stage = 'audio_production';
      } else if (role === 'music_expert') {
        job.musicExpertNotes = String(parsed.musicExpertNotes || rawText).slice(0, 6000);
        if (parsed.hasUncertainFacts) job.hasUncertainFacts = true;
      } else if (role === 'publisher') {
        if (typeof parsed.publisherTitle === 'string' && parsed.publisherTitle.trim()) {
          job.publisherTitle = parsed.publisherTitle.trim().slice(0, 95);
        }
        job.publisherDescription = String(parsed.publisherDescription || rawText).slice(0, 4000);
        if (Array.isArray(parsed.publisherTags)) {
          job.publisherTags = parsed.publisherTags.map((t: any) => String(t).trim()).filter(Boolean).slice(0, 15);
        }
        if (Array.isArray(parsed.shortClips)) {
          job.shortClips = parsed.shortClips.slice(0, 5).map((c: any) => ({
            title: String(c?.title || '').slice(0, 90),
            startHint: String(c?.startHint || '').slice(0, 30),
            hook: String(c?.hook || '').slice(0, 200),
          }));
        }
      }

      job.lastError = null;
      job.updatedAt = now;
      await writeRadio2Store(store);
      res.json({ job });
    } catch (err: any) {
      const store = await readRadio2Store();
      const job = store.jobs.find((j) => j.id === req.params.id);
      if (job) {
        job.lastError = err?.message ? String(err.message).slice(0, 240) : 'خطا در اجرای مرحله هوش مصنوعی.';
        job.updatedAt = new Date().toISOString();
        await writeRadio2Store(store);
      }
      res.status(502).json({ error: 'اجرای مرحله هوش مصنوعی با خطا مواجه شد.' });
    }
  });

  app.post('/api/admin/radio2/jobs/:id/upload-audio', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      const store = await readRadio2Store();
      const job = store.jobs.find((j) => j.id === req.params.id);
      if (!job) return res.status(404).json({ error: 'پرونده یافت نشد.' });
      const rawBase64 = String(req.body?.audioBase64 || '');
      const cleanBase64 = rawBase64.includes(',') ? rawBase64.split(',')[1] : rawBase64;
      const mimeType = String(req.body?.mimeType || 'audio/mpeg').split(';')[0].trim().toLowerCase();
      if (!cleanBase64) return res.status(400).json({ error: 'فایل صوتی ارسال نشده است.' });
      if (!isValidRadioAudioMime(mimeType)) return res.status(400).json({ error: 'فرمت فایل صوتی پشتیبانی نمی‌شود.' });
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.byteLength === 0 || buffer.byteLength > MAX_RADIO_EPISODE_AUDIO_BYTES) {
        return res.status(400).json({ error: 'حجم فایل صوتی باید کمتر از ۱۲ مگابایت باشد.' });
      }
      const ext = inferMediaExtension(mimeType, 'audio') || 'mp3';
      const fileName = `${sanitizeSafeId(job.id)}.${ext}`;
      const targetPath = resolveSafeRadio2MediaPath(fileName);
      if (!targetPath) return res.status(400).json({ error: 'نام فایل نامعتبر است.' });
      await fs.mkdir(RADIO2_MEDIA_DIR, { recursive: true });
      await fs.writeFile(targetPath, buffer);
      store.audioIndex[sanitizeSafeId(job.id)] = {
        fileName,
        mimeType,
        byteSize: buffer.byteLength,
      };
      job.audioUrl = `/api/radio2/audio/${sanitizeSafeId(job.id)}`;
      job.audioMimeType = mimeType;
      job.audioByteSize = buffer.byteLength;
      if (typeof req.body?.durationSeconds === 'number' && req.body.durationSeconds > 0) {
        job.durationSeconds = Math.floor(req.body.durationSeconds);
      }
      if (typeof req.body?.licenseId === 'string') job.licenseId = req.body.licenseId || null;
      job.stage = 'review';
      job.updatedAt = new Date().toISOString();
      await writeRadio2Store(store);
      res.json({ job });
    } catch {
      res.status(500).json({ error: 'خطا در ذخیره‌سازی فایل صوتی.' });
    }
  });

  app.post('/api/admin/radio2/jobs/:id/publish-episode', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      const store = await readRadio2Store();
      const job = store.jobs.find((j) => j.id === req.params.id);
      if (!job) return res.status(404).json({ error: 'پرونده یافت نشد.' });
      if (job.stage !== 'approved' && job.stage !== 'published') {
        return res.status(400).json({ error: 'انتشار عمومی تنها پس از تایید صریح مدیر مجاز است.' });
      }
      const show = store.shows.find((s) => s.id === job.showId);
      if (!show) return res.status(404).json({ error: 'برنامه مرتبط یافت نشد.' });
      const now = new Date().toISOString();
      const existingEp = job.publishedEpisodeId
        ? store.episodes.find((e) => e.id === job.publishedEpisodeId)
        : undefined;
      const showEpsCount = store.episodes.filter((e) => e.showId === show.id).length;
      const license = job.licenseId ? store.licenses.find((l) => l.id === job.licenseId) : undefined;
      const episodeId = existingEp?.id || `ep_${crypto.randomUUID().slice(0, 10)}`;

      if (store.audioIndex[sanitizeSafeId(job.id)]) {
        store.audioIndex[sanitizeSafeId(episodeId)] = { ...store.audioIndex[sanitizeSafeId(job.id)] };
      }

      const episode: RadioEpisode = {
        id: episodeId,
        showId: show.id,
        showTitle: show.title,
        episodeNumber: existingEp?.episodeNumber || showEpsCount + 1,
        title: (job.publisherTitle || job.title).trim().slice(0, 140),
        summary: (job.publisherDescription || job.editorNotes || job.topic).slice(0, 420),
        description: (job.publisherDescription || job.researchSummary || job.topic).slice(0, 4000),
        transcript: job.scriptText,
        hostName: show.hostName,
        categorySlug: show.categorySlug,
        categoryLabel: show.categoryLabel,
        durationSeconds: job.durationSeconds || 240,
        audioUrl: job.audioUrl ? `/api/radio2/audio/${sanitizeSafeId(episodeId)}` : null,
        mimeType: job.audioMimeType || 'audio/mpeg',
        byteSize: job.audioByteSize || 0,
        coverTone: show.coverTone,
        tags: job.publisherTags.length ? job.publisherTags : [show.title, show.categoryLabel],
        chapters: existingEp?.chapters || [],
        pollQuestion: String(req.body?.pollQuestion || existingEp?.pollQuestion || '').slice(0, 200) || undefined,
        pollOptions: existingEp?.pollOptions,
        sources: job.sources.map((s) => ({
          title: s.title,
          url: s.url,
          verified: s.verified,
          note: s.note,
        })),
        licenseId: job.licenseId,
        licenseLabel: license ? RADIO_LICENSE_LABELS[license.scope] : RADIO_LICENSE_LABELS.ai_generated,
        youtubeAllowed: license ? license.youtubeAllowed : false,
        aiDisclosureRequired: job.aiDisclosureRequired,
        playsCount: existingEp?.playsCount || 0,
        likesCount: existingEp?.likesCount || 0,
        bookmarksCount: existingEp?.bookmarksCount || 0,
        commentsCount: existingEp?.commentsCount || 0,
        status: 'published',
        publishedAt: existingEp?.publishedAt || now,
        createdAt: existingEp?.createdAt || now,
        updatedAt: now,
      };

      if (existingEp) {
        const idx = store.episodes.findIndex((e) => e.id === existingEp.id);
        store.episodes[idx] = episode;
      } else {
        store.episodes.unshift(episode);
      }
      job.publishedEpisodeId = episode.id;
      job.stage = 'published';
      job.updatedAt = now;
      store.approvals.push({
        id: `apr_${crypto.randomUUID().slice(0, 10)}`,
        jobId: job.id,
        episodeId: episode.id,
        action: 'published',
        note: 'منتشرشده روی رادیو و آرشیو پادکست نوا',
        createdAt: now,
      });
      await writeRadio2Store(store);
      res.json({ episode, job });
    } catch {
      res.status(500).json({ error: 'خطا در انتشار قسمت.' });
    }
  });

  app.post('/api/admin/radio2/schedule', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      const store = await readRadio2Store();
      const showId = String(req.body?.showId || '').trim();
      const show = store.shows.find((s) => s.id === showId);
      if (!show) return res.status(404).json({ error: 'برنامه یافت نشد.' });
      const episodeId = req.body?.episodeId ? String(req.body.episodeId).trim() : null;
      const ep = episodeId ? store.episodes.find((e) => e.id === episodeId) : undefined;
      const slot: RadioScheduleSlot = {
        id: `slot_${crypto.randomUUID().slice(0, 10)}`,
        showId: show.id,
        showTitle: show.title,
        episodeId: ep ? ep.id : null,
        episodeTitle: ep?.title || null,
        episodeAudioUrl: ep?.audioUrl || null,
        hostName: show.hostName,
        dayOfWeek: Math.max(0, Math.min(6, Number(req.body?.dayOfWeek) || 0)),
        startMinute: Math.max(0, Math.min(1439, Number(req.body?.startMinute) || 480)),
        durationMinutes: Math.max(5, Math.min(240, Number(req.body?.durationMinutes) || 30)),
        isLive: Boolean(req.body?.isLive),
        isActive: req.body?.isActive !== false,
        sortOrder: store.schedule.length + 1,
      };
      store.schedule.push(slot);
      await writeRadio2Store(store);
      res.status(201).json({ slot });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت نوبت پخش.' });
    }
  });

  app.delete('/api/admin/radio2/schedule/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      const store = await readRadio2Store();
      store.schedule = store.schedule.filter((s) => s.id !== req.params.id);
      await writeRadio2Store(store);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در حذف نوبت پخش.' });
    }
  });

  app.post('/api/admin/radio2/licenses', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    const title = String(req.body?.title || '').trim().slice(0, 140);
    if (!title) return res.status(400).json({ error: 'عنوان مجوز الزامی است.' });
    const allowedScopes = new Set<RadioLicenseScope>([
      'original',
      'licensed',
      'ai_generated',
      'user_consented',
      'pending_review',
    ]);
    const scope = allowedScopes.has(req.body?.scope) ? (req.body.scope as RadioLicenseScope) : 'pending_review';
    const rawUrl = String(req.body?.sourceUrl || '').trim();
    const safeUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl.slice(0, 300) : '';
    try {
      const store = await readRadio2Store();
      const record: MediaLicenseRecord = {
        id: `lic_${crypto.randomUUID().slice(0, 10)}`,
        title,
        sourceName: String(req.body?.sourceName || '').trim().slice(0, 120),
        sourceUrl: safeUrl,
        scope,
        siteAllowed: Boolean(req.body?.siteAllowed),
        youtubeAllowed: Boolean(req.body?.youtubeAllowed),
        aiGenerated: Boolean(req.body?.aiGenerated),
        attributionText: String(req.body?.attributionText || '').trim().slice(0, 300),
        notes: String(req.body?.notes || '').trim().slice(0, 400),
        createdAt: new Date().toISOString(),
      };
      store.licenses.unshift(record);
      await writeRadio2Store(store);
      res.status(201).json({ license: record });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت مجوز.' });
    }
  });

  app.post('/api/admin/radio2/youtube/prepare', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      const store = await readRadio2Store();
      const episodeId = req.body?.episodeId ? String(req.body.episodeId).trim() : null;
      const jobId = req.body?.jobId ? String(req.body.jobId).trim() : null;
      const ep = episodeId ? store.episodes.find((e) => e.id === episodeId) : undefined;
      const job = jobId ? store.jobs.find((j) => j.id === jobId) : undefined;
      if (!ep && !job) return res.status(404).json({ error: 'قسمت یا پرونده یافت نشد.' });

      const existing = store.youtubePublications.find(
        (y) => (ep && y.episodeId === ep.id) || (job && y.jobId === job.id)
      );
      if (existing && existing.status === 'uploaded') {
        return res.status(409).json({ error: 'این قسمت قبلاً در یوتیوب ثبت شده است.' });
      }
      const show = store.shows.find((s) => s.id === (ep?.showId || job?.showId));
      const pkg = buildYouTubeMetadataPackage({
        title: String(req.body?.title || ep?.title || job?.publisherTitle || job?.title || 'رادیو نوا'),
        showTitle: show?.title,
        description: String(req.body?.description || ep?.description || job?.publisherDescription || job?.topic || ''),
        tags: Array.isArray(req.body?.tags)
          ? req.body.tags
          : ep?.tags || job?.publisherTags || ['رادیو نوا'],
        aiDisclosureRequired: ep ? ep.aiDisclosureRequired : job?.aiDisclosureRequired ?? true,
      });
      const srtCaptions = buildSrtSubtitlesFromScript(
        ep?.transcript || job?.scriptText || '',
        ep?.durationSeconds || job?.durationSeconds || 240
      );
      const privacy: YoutubePrivacyStatus =
        req.body?.privacyStatus === 'public' || req.body?.privacyStatus === 'unlisted'
          ? req.body.privacyStatus
          : 'private';
      const now = new Date().toISOString();
      const record: YoutubePublicationRecord = {
        id: existing?.id || `yt_${crypto.randomUUID().slice(0, 10)}`,
        episodeId: ep?.id || null,
        jobId: job?.id || null,
        showId: show?.id || ep?.showId || job?.showId || '',
        title: pkg.title,
        description: pkg.description,
        tags: pkg.tags,
        playlistId: show?.youtubePlaylistId || '',
        privacyStatus: privacy,
        scheduledFor: req.body?.scheduledFor ? String(req.body.scheduledFor).slice(0, 40) : null,
        status: 'ready',
        youtubeVideoId: null,
        youtubeUrl: null,
        srtCaptions,
        aiDisclosureText: pkg.aiDisclosureText,
        lastError: null,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      if (existing) {
        const idx = store.youtubePublications.findIndex((y) => y.id === existing.id);
        store.youtubePublications[idx] = record;
      } else {
        store.youtubePublications.unshift(record);
      }
      await writeRadio2Store(store);
      res.json({ publication: record });
    } catch {
      res.status(500).json({ error: 'خطا در آماده‌سازی بسته یوتیوب.' });
    }
  });

  app.post('/api/admin/radio2/youtube/publish/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    const store = await readRadio2Store();
    const pub = store.youtubePublications.find((y) => y.id === req.params.id);
    if (!pub) return res.status(404).json({ error: 'بسته یوتیوب یافت نشد.' });
    if (pub.status === 'uploaded') {
      return res.status(409).json({ error: 'این ویدیو قبلاً بارگذاری شده است.' });
    }
    const youtubeConfigured = Boolean(
      process.env.YOUTUBE_CLIENT_ID &&
        process.env.YOUTUBE_CLIENT_SECRET &&
        process.env.YOUTUBE_REFRESH_TOKEN
    );
    if (!youtubeConfigured) {
      pub.lastError = 'اتصال مستقیم یوتیوب تنظیم نشده است. می‌توانید بسته ویدیو، زیرنویس و توضیحات را دانلود و دستی بارگذاری کنید.';
      pub.updatedAt = new Date().toISOString();
      await writeRadio2Store(store);
      return res.status(503).json({ error: pub.lastError, youtubeConfigured: false });
    }
    return res.status(501).json({
      error: 'اتصال مستقیم برای آپلود باینری ویدیو نیازمند فعال‌سازی سرویس تبدیل ویدیو سمت سرور است؛ بسته آماده دانلود در اختیار شماست.',
      youtubeConfigured: true,
    });
  });

  app.post('/api/admin/radio2/suggestions/:id/convert', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      const store = await readRadio2Store();
      const sug = store.suggestions.find((s) => s.id === req.params.id);
      if (!sug) return res.status(404).json({ error: 'پیشنهاد یافت نشد.' });
      const show =
        store.shows.find((s) => s.id === (req.body?.showId || sug.showId)) || store.shows[0];
      const now = new Date().toISOString();
      const job: RadioContentJob = {
        id: `job_${crypto.randomUUID().slice(0, 10)}`,
        showId: show.id,
        showTitle: show.title,
        title: sug.kind === 'question' ? `پاسخ به شنونده: ${sug.senderName}` : `پیشنهاد شنونده: ${sug.message.slice(0, 40)}`,
        topic: `${sug.message}\n(فرستنده: ${sug.senderName})`,
        targetAudience: 'شنوندگان و جامعه نوا',
        stage: 'draft',
        editorNotes: '',
        researchSummary: '',
        scriptText: '',
        musicExpertNotes: '',
        presenterNotes: '',
        presenterDualHost: show.slug === 'gap-e-musighai',
        producerNotes: '',
        publisherTitle: '',
        publisherDescription: '',
        publisherTags: [show.title, 'رادیو نوا'],
        shortClips: [],
        hasUncertainFacts: false,
        audioUrl: null,
        audioMimeType: null,
        audioByteSize: 0,
        durationSeconds: 0,
        licenseId: null,
        publishedEpisodeId: null,
        aiDisclosureRequired: true,
        lastError: null,
        sources: [],
        createdAt: now,
        updatedAt: now,
      };
      sug.status = 'converted';
      store.jobs.unshift(job);
      await writeRadio2Store(store);
      res.status(201).json({ job, suggestion: sug });
    } catch {
      res.status(500).json({ error: 'خطا در تبدیل پیشنهاد.' });
    }
  });

  // =========================================================================
  // NAVA AI MANAGER — Central Orchestrator & 8 Specialist Sub-Agents
  // =========================================================================

  app.get('/api/admin/ai-manager/dashboard', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      const [mgr, radio2, users, tracks, communityPosts] = await Promise.all([
        readAiManagerStore(),
        readRadio2Store(),
        readJsonArray<StoredUser>(USERS_FILE).catch(() => []),
        readJsonArray<StoredRadioTrack>(TRACKS_FILE).catch(() => []),
        readJsonArray<StoredCommunityPost>(COMMUNITY_POSTS_FILE).catch(() => []),
      ]);
      const approvedTracks = tracks.filter((t) => t.status === 'approved').length;
      const publishedEpisodes = radio2.episodes.filter((e) => e.status === 'published');
      const totalRadio2Plays = publishedEpisodes.reduce((a, e) => a + (e.playsCount || 0), 0);
      const gscOk = Boolean(process.env.GSC_SITE_URL && process.env.GSC_ACCESS_TOKEN);
      const origin = process.env.APP_URL || `${req.protocol}://${req.get('host') || 'studionava.ir'}`;
      const seoAudit = buildLiveSeoAudit({
        origin,
        approvedTracksCount: approvedTracks,
        publishedEpisodesCount: publishedEpisodes.length,
        gscConnected: gscOk,
      });

      const tasksByStatus: Record<AiTaskStatus, number> = {
        queued: 0,
        running: 0,
        awaiting_approval: 0,
        approved: 0,
        completed: 0,
        failed: 0,
        cancelled: 0,
      };
      const tasksByAgent: Record<AiAgentId, number> = {
        content: 0,
        radio: 0,
        youtube: 0,
        instagram: 0,
        telegram: 0,
        seo: 0,
        lyrics: 0,
        community: 0,
      };
      for (const t of mgr.tasks) {
        tasksByStatus[t.status] = (tasksByStatus[t.status] || 0) + 1;
        tasksByAgent[t.agentId] = (tasksByAgent[t.agentId] || 0) + 1;
      }

      res.json({
        tasks: mgr.tasks,
        approvals: mgr.approvals,
        logs: mgr.logs,
        calendar: mgr.calendar,
        chat: mgr.chat,
        poems: mgr.poems,
        integrations: buildLocalIntegrations(),
        seoAudit,
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
        analytics: {
          totalUsers: users.length,
          totalRadioTracks: approvedTracks,
          totalCommunityPosts: communityPosts.filter((p) => p.status === 'published').length,
          totalRadio2Episodes: publishedEpisodes.length,
          totalRadio2Plays,
          verifiedBankPoems: VERIFIED_POEM_BANK.length,
          proposedPoems: mgr.poems.filter((p) => p.status === 'proposed').length,
          approvedPoems: mgr.poems.filter((p) => p.status === 'approved').length,
          tasksByStatus,
          tasksByAgent,
          pendingApprovals: mgr.approvals.filter((a) => a.status === 'pending').length,
          calendarCount: mgr.calendar.length,
        },
      });
    } catch {
      res.status(500).json({ error: 'خطا در بارگذاری مدیر هوشمند نوا.' });
    }
  });

  app.get('/api/admin/ai-manager/seo-audit', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      const [radio2, tracks] = await Promise.all([
        readRadio2Store(),
        readJsonArray<StoredRadioTrack>(TRACKS_FILE).catch(() => []),
      ]);
      const origin = process.env.APP_URL || `${req.protocol}://${req.get('host') || 'studionava.ir'}`;
      const seoAudit = buildLiveSeoAudit({
        origin,
        approvedTracksCount: tracks.filter((t) => t.status === 'approved').length,
        publishedEpisodesCount: radio2.episodes.filter((e) => e.status === 'published').length,
        gscConnected: Boolean(process.env.GSC_SITE_URL && process.env.GSC_ACCESS_TOKEN),
      });
      res.json({ seoAudit });
    } catch {
      res.status(500).json({ error: 'خطا در اجرای بررسی سئو.' });
    }
  });

  app.post('/api/admin/ai-manager/chat', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    const message = String(req.body?.message || '').trim().slice(0, 1500);
    if (!message) return res.status(400).json({ error: 'متن دستور نمی‌تواند خالی باشد.' });

    try {
      const mgr = await readAiManagerStore();
      const now = new Date().toISOString();
      const userMsg: AiChatMessage = {
        id: `msg_${crypto.randomUUID().slice(0, 10)}`,
        role: 'user',
        text: message,
        createdTaskIds: [],
        createdAt: now,
      };
      mgr.chat.push(userMsg);

      let replyText = '';
      let plannedDrafts = planTasksFromCommandFallback(message);

      if (process.env.GEMINI_API_KEY) {
        try {
          const agentsList = AI_AGENTS.map((a) => `${a.id}: ${a.name} (${a.roleTitle})`).join('\n');
          const prompt = `تو «مدیر هوشمند نوا» هستی — مدیر مرکزی محتوا، رسانه، سئو و شبکه‌های اجتماعی وب‌سایت موسیقی و شعر «نوا».\nدستور مدیر سایت:\n${message}\n\nفهرست زیرایجنت‌های تخصصی:\n${agentsList}\n\nقوانین:\n- هرگز وانمود نکن عملیاتی مثل انتشار واقعی در اینستاگرام یا یوتوب انجام شده است.\n- حداکثر ۴ وظیفه دقیق، عملی و غیرتکراری ایجاد کن.\n- سطح دسترسی ۱ فقط برای تحقیق/تحلیل/پیش‌نویس؛ سطح ۲ برای هر محتوای قابل انتشار؛ سطح ۳ برای عملیات حساس و غیرقابل بازگشت.\n- خروجی فقط JSON باشد:\n{"reply":"پاسخ کوتاه و حرفه‌ای فارسی","tasks":[{"agentId":"content|radio|youtube|instagram|telegram|seo|lyrics|community","title":"...","instruction":"...","accessLevel":1}]}`;
          const aiRes = await generateContentWithFallback({
            contents: prompt,
            config: { responseMimeType: 'application/json', temperature: 0.4 },
          });
          const parsed = safeParseJsonObject(aiRes?.text || '');
          if (parsed && typeof parsed.reply === 'string') {
            replyText = parsed.reply.slice(0, 1200);
          }
          if (parsed && Array.isArray(parsed.tasks) && parsed.tasks.length > 0) {
            const validIds = new Set<AiAgentId>(AI_AGENTS.map((a) => a.id));
            const aiDrafts = parsed.tasks
              .filter((t: any) => validIds.has(t?.agentId))
              .slice(0, 4)
              .map((t: any) => ({
                agentId: t.agentId as AiAgentId,
                title: String(t.title || 'وظیفه تخصصی').slice(0, 120),
                instruction: String(t.instruction || message).slice(0, 800),
                accessLevel: (t.accessLevel === 3 ? 3 : t.accessLevel === 2 ? 2 : 1) as AiAccessLevel,
              }));
            if (aiDrafts.length > 0) plannedDrafts = aiDrafts;
          }
        } catch {
          // Graceful fallback to deterministic Persian planner
        }
      }

      const createdTaskIds: string[] = [];
      for (const draft of plannedDrafts) {
        const key = buildIdempotencyKey(draft.agentId, draft.title, draft.instruction);
        const dup = mgr.tasks.find(
          (t) => t.idempotencyKey === key && (t.status === 'queued' || t.status === 'running' || t.status === 'awaiting_approval')
        );
        if (dup) continue;
        const task: AiManagerTask = {
          id: `task_${crypto.randomUUID().slice(0, 10)}`,
          agentId: draft.agentId,
          title: draft.title,
          instruction: draft.instruction,
          sourceCommand: message,
          idempotencyKey: key,
          accessLevel: draft.accessLevel,
          status: 'queued',
          attempts: 0,
          maxAttempts: 3,
          outputText: '',
          outputSummary: '',
          errorMessage: null,
          scheduledFor: null,
          approvalId: null,
          createdAt: now,
          updatedAt: now,
        };
        mgr.tasks.unshift(task);
        createdTaskIds.push(task.id);
      }

      if (!replyText) {
        replyText =
          createdTaskIds.length > 0
            ? `دستور شما بررسی شد و ${createdTaskIds.length} وظیفه تخصصی در صف اجرا قرار گرفت. می‌توانید از بخش مدیریت وظایف آن‌ها را اجرا، بازبینی یا لغو کنید.`
            : 'این دستور هم‌اکنون در صف وظایف فعال شما وجود دارد و برای جلوگیری از اجرای تکراری دوباره ثبت نشد.';
      }

      const managerMsg: AiChatMessage = {
        id: `msg_${crypto.randomUUID().slice(0, 10)}`,
        role: 'manager',
        text: replyText,
        createdTaskIds,
        createdAt: new Date().toISOString(),
      };
      mgr.chat.push(managerMsg);
      if (mgr.chat.length > 100) mgr.chat = mgr.chat.slice(-100);

      pushAiLog(mgr, {
        actor: 'admin',
        agentId: 'system',
        action: 'ثبت دستور در مرکز فرماندهی',
        level: 1,
        status: 'info',
        details: `${message.slice(0, 120)} (${createdTaskIds.length} وظیفه ایجاد شد)`,
      });
      await writeAiManagerStore(mgr);
      res.status(201).json({ userMessage: userMsg, managerMessage: managerMsg, createdTaskIds });
    } catch {
      res.status(500).json({ error: 'خطا در پردازش دستور مدیر.' });
    }
  });

  app.post('/api/admin/ai-manager/tasks', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    const validIds = new Set<AiAgentId>(AI_AGENTS.map((a) => a.id));
    const agentId = String(req.body?.agentId || 'content') as AiAgentId;
    if (!validIds.has(agentId)) return res.status(400).json({ error: 'ایجنت انتخاب‌شده نامعتبر است.' });
    const title = String(req.body?.title || '').trim().slice(0, 120);
    const instruction = String(req.body?.instruction || '').trim().slice(0, 1000);
    if (!title || !instruction) return res.status(400).json({ error: 'عنوان و شرح وظیفه الزامی است.' });
    const spec = getAgentSpec(agentId);
    const accessLevel: AiAccessLevel =
      req.body?.accessLevel === 3 ? 3 : req.body?.accessLevel === 2 ? 2 : req.body?.accessLevel === 1 ? 1 : spec.defaultAccessLevel;
    try {
      const mgr = await readAiManagerStore();
      const key = buildIdempotencyKey(agentId, title, instruction);
      const existing = mgr.tasks.find(
        (t) => t.idempotencyKey === key && (t.status === 'queued' || t.status === 'running')
      );
      if (existing) {
        return res.status(409).json({ error: 'وظیفه مشابهی هم‌اکنون در صف قرار دارد.', task: existing });
      }
      const now = new Date().toISOString();
      const task: AiManagerTask = {
        id: `task_${crypto.randomUUID().slice(0, 10)}`,
        agentId,
        title,
        instruction,
        sourceCommand: instruction,
        idempotencyKey: key,
        accessLevel,
        status: 'queued',
        attempts: 0,
        maxAttempts: 3,
        outputText: '',
        outputSummary: '',
        errorMessage: null,
        scheduledFor: req.body?.scheduledFor ? String(req.body.scheduledFor).slice(0, 40) : null,
        approvalId: null,
        createdAt: now,
        updatedAt: now,
      };
      mgr.tasks.unshift(task);
      pushAiLog(mgr, {
        actor: 'admin',
        agentId,
        action: 'ایجاد وظیفه دستی',
        level: accessLevel,
        status: 'info',
        details: title,
      });
      await writeAiManagerStore(mgr);
      res.status(201).json({ task });
    } catch {
      res.status(500).json({ error: 'خطا در ایجاد وظیفه.' });
    }
  });

  app.post('/api/admin/ai-manager/tasks/:id/run', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'کلید هوش مصنوعی در سرور تنظیم نشده است.' });
    }
    try {
      const mgr = await readAiManagerStore();
      const task = mgr.tasks.find((t) => t.id === req.params.id);
      if (!task) return res.status(404).json({ error: 'وظیفه یافت نشد.' });
      if (task.status === 'cancelled') {
        return res.status(400).json({ error: 'این وظیفه لغو شده است و قابل اجرا نیست.' });
      }
      if (task.attempts >= task.maxAttempts) {
        return res.status(400).json({ error: 'سقف تلاش مجدد برای این وظیفه تکمیل شده است.' });
      }
      task.status = 'running';
      task.attempts += 1;
      task.errorMessage = null;
      task.updatedAt = new Date().toISOString();
      await writeAiManagerStore(mgr);

      const spec = getAgentSpec(task.agentId);
      const prompt = `تو «${spec.name}» در سامانه «نوا» هستی (${spec.roleTitle}).\nشرح وظیفه:\n${task.title}\n\nدستور:\n${task.instruction}\n\nقوانین مهم:\n- خروجی کامل، حرفه‌ای، کاربردی و به زبان فارسی روان و دقیق بنویس.\n- هیچ‌گاه آمار ساختگی تولید نکن و هیچ‌گاه ادعا نکن پست یا ویدیویی به‌صورت واقعی در یوتوب یا اینستاگرام منتشر شده است.\n- در مورد اشعار فقط آثار عمومی‌الملک و مجاز را پیشنهاد بده و شاعر و منبع را دقیق ذکر کن.\n- خروجی فقط JSON باشد:\n{"summary":"خلاصه کوتاه ۱ تا ۲ خطی","outputText":"متن کامل، ساختاریافته و آماده استفاده"}`;

      const aiRes = await generateContentWithFallback({
        contents: prompt,
        config: { responseMimeType: 'application/json', temperature: 0.55 },
      });
      const rawText = aiRes?.text || '';
      const parsed = safeParseJsonObject(rawText);
      const outputText = String(parsed?.outputText || rawText).slice(0, 12000);
      const outputSummary = String(parsed?.summary || outputText.slice(0, 180)).slice(0, 260);
      const now = new Date().toISOString();

      task.outputText = outputText;
      task.outputSummary = outputSummary;
      task.updatedAt = now;

      if (task.accessLevel >= 2) {
        const approval: AiApprovalRequest = {
          id: `aprv_${crypto.randomUUID().slice(0, 10)}`,
          taskId: task.id,
          agentId: task.agentId,
          title: task.title,
          summary: outputSummary,
          payloadPreview: outputText.slice(0, 2500),
          accessLevel: task.accessLevel,
          status: 'pending',
          decisionNote: '',
          createdAt: now,
          decidedAt: null,
        };
        mgr.approvals.unshift(approval);
        task.approvalId = approval.id;
        task.status = 'awaiting_approval';
      } else {
        task.status = 'completed';
      }

      pushAiLog(mgr, {
        actor: 'agent',
        agentId: task.agentId,
        action: task.status === 'awaiting_approval' ? 'ارسال خروجی به مرکز تاییدها' : 'تکمیل وظیفه خودکار',
        level: task.accessLevel,
        status: 'success',
        details: `${task.title} — ${outputSummary.slice(0, 100)}`,
      });
      await writeAiManagerStore(mgr);
      res.json({ task });
    } catch (err: any) {
      const mgr = await readAiManagerStore();
      const task = mgr.tasks.find((t) => t.id === req.params.id);
      if (task) {
        task.status = 'failed';
        task.errorMessage = err?.message ? String(err.message).slice(0, 240) : 'خطا در اجرای وظیفه.';
        task.updatedAt = new Date().toISOString();
        pushAiLog(mgr, {
          actor: 'agent',
          agentId: task.agentId,
          action: 'خطا در اجرای وظیفه',
          level: task.accessLevel,
          status: 'error',
          details: `${task.title}: ${task.errorMessage}`,
        });
        await writeAiManagerStore(mgr);
      }
      res.status(502).json({ error: 'اجرای وظیفه با خطا مواجه شد.' });
    }
  });

  app.post('/api/admin/ai-manager/tasks/:id/cancel', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      const mgr = await readAiManagerStore();
      const task = mgr.tasks.find((t) => t.id === req.params.id);
      if (!task) return res.status(404).json({ error: 'وظیفه یافت نشد.' });
      task.status = 'cancelled';
      task.updatedAt = new Date().toISOString();
      pushAiLog(mgr, {
        actor: 'admin',
        agentId: task.agentId,
        action: 'لغو وظیفه',
        level: task.accessLevel,
        status: 'warning',
        details: task.title,
      });
      await writeAiManagerStore(mgr);
      res.json({ task });
    } catch {
      res.status(500).json({ error: 'خطا در لغو وظیفه.' });
    }
  });

  app.post('/api/admin/ai-manager/approvals/:id/decide', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    const decision = req.body?.decision === 'reject' ? 'rejected' : 'approved';
    const note = String(req.body?.note || '').trim().slice(0, 400);
    const confirmSpecial = Boolean(req.body?.confirmSpecial);
    try {
      const mgr = await readAiManagerStore();
      const approval = mgr.approvals.find((a) => a.id === req.params.id);
      if (!approval) return res.status(404).json({ error: 'درخواست تایید یافت نشد.' });
      if (approval.status !== 'pending') {
        return res.status(400).json({ error: 'برای این درخواست قبلاً تصمیم‌گیری شده است.' });
      }
      if (decision === 'approved' && approval.accessLevel === 3 && !confirmSpecial) {
        return res.status(400).json({ error: 'برای تایید عملیات سطح ۳، تیک مجوز ویژه مدیر الزامی است.' });
      }
      const now = new Date().toISOString();
      approval.status = decision;
      approval.decisionNote = note;
      approval.decidedAt = now;

      let dispatchNotice = '';
      if (approval.taskId) {
        const task = mgr.tasks.find((t) => t.id === approval.taskId);
        if (task) {
          task.status = decision === 'approved' ? 'approved' : 'cancelled';
          task.updatedAt = now;

          // Honest Telegram auto-dispatch only when explicitly approved & bot configured
          if (decision === 'approved' && task.agentId === 'telegram') {
            const botToken = process.env.TELEGRAM_BOT_TOKEN;
            const channelId = process.env.TELEGRAM_CHANNEL_ID;
            if (botToken && channelId) {
              try {
                const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    chat_id: channelId,
                    text: task.outputText.slice(0, 3900),
                  }),
                });
                if (tgRes.ok) {
                  task.status = 'completed';
                  dispatchNotice = 'پیام پس از تایید با موفقیت در کانال تلگرام نوا منتشر شد.';
                } else {
                  dispatchNotice = 'تایید ثبت شد اما ارسال خودکار تلگرام ناموفق بود؛ می‌توانید متن را دستی ارسال کنید.';
                }
              } catch {
                dispatchNotice = 'تایید ثبت شد اما ارتباط با تلگرام برقرار نشد.';
              }
            } else {
              dispatchNotice = 'تایید ثبت شد. به دلیل تنظیم‌نبودن کلید ربات تلگرام، متن آماده کپی و انتشار دستی است.';
            }
          }
        }
      }

      pushAiLog(mgr, {
        actor: 'admin',
        agentId: approval.agentId,
        action: decision === 'approved' ? 'تایید درخواست سطح بالا' : 'رد درخواست',
        level: approval.accessLevel,
        status: decision === 'approved' ? 'success' : 'warning',
        details: `${approval.title}${note ? ` — ${note}` : ''}${dispatchNotice ? ` | ${dispatchNotice}` : ''}`,
      });
      await writeAiManagerStore(mgr);
      res.json({ approval, dispatchNotice });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت تصمیم مدیر.' });
    }
  });

  app.post('/api/admin/ai-manager/calendar', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    const title = String(req.body?.title || '').trim().slice(0, 140);
    const scheduledDate = String(req.body?.scheduledDate || '').trim().slice(0, 30);
    const validChannels = new Set<AiCalendarChannel>(['site', 'radio', 'youtube', 'instagram', 'telegram']);
    const channel = validChannels.has(req.body?.channel) ? (req.body.channel as AiCalendarChannel) : 'site';
    if (!title || !scheduledDate) return res.status(400).json({ error: 'عنوان و تاریخ انتشار الزامی است.' });
    try {
      const mgr = await readAiManagerStore();
      const entry: AiCalendarEntry = {
        id: `cal_${crypto.randomUUID().slice(0, 10)}`,
        title,
        channel,
        scheduledDate,
        status: 'planned',
        taskId: req.body?.taskId ? String(req.body.taskId) : null,
        summary: String(req.body?.summary || '').trim().slice(0, 400),
        createdAt: new Date().toISOString(),
      };
      mgr.calendar.push(entry);
      mgr.calendar.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
      pushAiLog(mgr, {
        actor: 'admin',
        agentId: 'system',
        action: 'افزودن به تقویم انتشار',
        level: 1,
        status: 'info',
        details: `${title} (${scheduledDate})`,
      });
      await writeAiManagerStore(mgr);
      res.status(201).json({ entry });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت رویداد تقویم.' });
    }
  });

  app.patch('/api/admin/ai-manager/calendar/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    const validStatuses = new Set<AiCalendarStatus>(['planned', 'draft', 'awaiting_approval', 'published', 'cancelled']);
    try {
      const mgr = await readAiManagerStore();
      const entry = mgr.calendar.find((c) => c.id === req.params.id);
      if (!entry) return res.status(404).json({ error: 'آیتم تقویم یافت نشد.' });
      if (typeof req.body?.status === 'string' && validStatuses.has(req.body.status as AiCalendarStatus)) {
        entry.status = req.body.status as AiCalendarStatus;
      }
      await writeAiManagerStore(mgr);
      res.json({ entry });
    } catch {
      res.status(500).json({ error: 'خطا در به‌روزرسانی تقویم.' });
    }
  });

  app.delete('/api/admin/ai-manager/calendar/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    try {
      const mgr = await readAiManagerStore();
      mgr.calendar = mgr.calendar.filter((c) => c.id !== req.params.id);
      await writeAiManagerStore(mgr);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در حذف آیتم تقویم.' });
    }
  });

  app.post('/api/admin/ai-manager/poems', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    const title = String(req.body?.title || '').trim().slice(0, 140);
    const poet = String(req.body?.poet || '').trim().slice(0, 100);
    const text = String(req.body?.text || '').trim().slice(0, 4000);
    const source = String(req.body?.source || '').trim().slice(0, 200);
    const validLicenses = new Set<PoemLicenseStatus>([
      'public_domain',
      'licensed',
      'user_consented',
      'pending_review',
      'copyrighted',
    ]);
    const licenseStatus = validLicenses.has(req.body?.licenseStatus)
      ? (req.body.licenseStatus as PoemLicenseStatus)
      : 'pending_review';
    if (!title || !poet || !text) {
      return res.status(400).json({ error: 'عنوان، نام شاعر و متن شعر الزامی است.' });
    }
    try {
      const mgr = await readAiManagerStore();
      const duplicateWarning = checkPoemDuplicate(title, text, mgr.poems);
      const spellingNotes = checkPersianSpellingBasics(text);
      const now = new Date().toISOString();
      const poem: ManagedPoemRecord = {
        id: `poem_${crypto.randomUUID().slice(0, 10)}`,
        title,
        poet,
        era: String(req.body?.era || '').trim().slice(0, 80),
        style: String(req.body?.style || '').trim().slice(0, 80),
        topic: String(req.body?.topic || '').trim().slice(0, 100),
        text,
        source,
        licenseStatus,
        duplicateWarning,
        spellingNotes,
        status: 'proposed',
        createdAt: now,
        updatedAt: now,
      };
      mgr.poems.unshift(poem);
      pushAiLog(mgr, {
        actor: 'admin',
        agentId: 'lyrics',
        action: 'پیشنهاد شعر جدید به مخزن',
        level: 2,
        status: duplicateWarning || licenseStatus === 'copyrighted' ? 'warning' : 'info',
        details: `${title} — ${poet}`,
      });
      await writeAiManagerStore(mgr);
      res.status(201).json({ poem });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت شعر.' });
    }
  });

  app.post('/api/admin/ai-manager/poems/:id/decide', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    }
    const decision = req.body?.decision === 'reject' ? 'rejected' : 'approved';
    try {
      const mgr = await readAiManagerStore();
      const poem = mgr.poems.find((p) => p.id === req.params.id);
      if (!poem) return res.status(404).json({ error: 'شعر یافت نشد.' });
      if (decision === 'approved' && poem.licenseStatus === 'copyrighted') {
        return res.status(400).json({
          error: 'اشعار دارای حق نشر بدون مجوز معتبر قابل تایید و انتشار عمومی نیستند.',
        });
      }
      poem.status = decision;
      poem.updatedAt = new Date().toISOString();
      pushAiLog(mgr, {
        actor: 'admin',
        agentId: 'lyrics',
        action: decision === 'approved' ? 'تایید شعر برای بانک نوا' : 'رد شعر پیشنهادی',
        level: 2,
        status: decision === 'approved' ? 'success' : 'warning',
        details: `${poem.title} — ${poem.poet}`,
      });
      await writeAiManagerStore(mgr);
      res.json({ poem });
    } catch {
      res.status(500).json({ error: 'خطا در تصمیم‌گیری درباره شعر.' });
    }
  });

  // =========================================================================
  // NAVA GROWTH ENGINE — Attribution, Referrals, Campaigns, Outreach, Reports
  // =========================================================================

  app.post('/api/growth/track', async (req, res) => {
    const validTypes = new Set<GrowthEventType>(['visit', 'signup', 'activation', 'return']);
    const eventType = validTypes.has(req.body?.eventType) ? (req.body.eventType as GrowthEventType) : 'visit';
    const utmSource = sanitizeUtmValue(req.body?.utmSource, 'direct');
    const utmMedium = sanitizeUtmValue(req.body?.utmMedium, 'none');
    const utmCampaign = sanitizeUtmValue(req.body?.utmCampaign, 'organic');
    const referralCode = String(req.body?.referralCode || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
    const reqPath = String(req.body?.path || '/').slice(0, 120);
    try {
      const userId = await getRequestUserId(req);
      const mgr = await readAiManagerStore();
      mgr.events.push({
        id: `ev_${crypto.randomUUID().slice(0, 10)}`,
        eventType,
        utmSource,
        utmMedium,
        utmCampaign,
        referralCode,
        path: reqPath,
        userId,
        createdAt: new Date().toISOString(),
      });
      if (mgr.events.length > 5000) mgr.events = mgr.events.slice(-5000);
      await writeAiManagerStore(mgr);
      res.status(201).json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت رویداد.' });
    }
  });

  app.get('/api/growth/my-referral', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) return res.status(401).json({ error: 'ابتدا وارد حساب کاربری شوید.' });
    try {
      const mgr = await readAiManagerStore();
      const code = deriveReferralCode(userId);
      const myRefs = mgr.referrals.filter((r) => r.referrerUserId === userId);
      const validRefs = myRefs.filter((r) => r.status !== 'flagged_fraud');
      const activatedCount = myRefs.filter((r) => r.status === 'activated').length;
      const points = validRefs.reduce((acc, r) => acc + (r.pointsAwarded || 0), 0);
      const origin = process.env.APP_URL || `${req.protocol}://${req.get('host') || 'studionava.ir'}`;
      res.json({
        referralCode: code,
        referralUrl: `${origin.replace(/\/+$/, '')}/?ref=${encodeURIComponent(code)}&utm_source=referral&utm_medium=ambassador`,
        registeredCount: validRefs.length,
        activatedCount,
        points,
        tierLabel: getAmbassadorTier(points),
      });
    } catch {
      res.status(500).json({ error: 'خطا در دریافت کد دعوت.' });
    }
  });

  app.post('/api/growth/claim-referral', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) return res.status(401).json({ error: 'ابتدا وارد حساب کاربری شوید.' });
    const rawCode = String(req.body?.referralCode || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (!rawCode.startsWith('NV-') || rawCode.length < 6) {
      return res.status(400).json({ error: 'کد دعوت نامعتبر است.' });
    }
    try {
      const [mgr, users] = await Promise.all([
        readAiManagerStore(),
        readJsonArray<StoredUser>(USERS_FILE).catch(() => []),
      ]);
      const existing = mgr.referrals.find((r) => r.referredUserId === userId);
      if (existing) {
        return res.json({ ok: true, alreadyClaimed: true, status: existing.status });
      }
      const referrer = users.find((u) => deriveReferralCode(u.id) === rawCode);
      if (!referrer) {
        return res.status(404).json({ error: 'صاحب این کد دعوت یافت نشد.' });
      }
      if (referrer.id === userId) {
        mgr.referrals.push({
          id: `ref_${crypto.randomUUID().slice(0, 10)}`,
          referrerUserId: referrer.id,
          referrerCode: rawCode,
          referredUserId: userId,
          status: 'flagged_fraud',
          fraudReason: 'دعوت از حساب خود مجاز نیست.',
          pointsAwarded: 0,
          createdAt: new Date().toISOString(),
        });
        await writeAiManagerStore(mgr);
        return res.status(400).json({ error: 'امکان ثبت کد دعوت خودتان وجود ندارد.' });
      }
      const recentCount = mgr.referrals.filter(
        (r) =>
          r.referrerUserId === referrer.id &&
          Date.now() - new Date(r.createdAt).getTime() < 60 * 60 * 1000
      ).length;
      const flagged = recentCount >= 10;
      const record: GrowthReferralRecord = {
        id: `ref_${crypto.randomUUID().slice(0, 10)}`,
        referrerUserId: referrer.id,
        referrerCode: rawCode,
        referredUserId: userId,
        status: flagged ? 'flagged_fraud' : 'registered',
        fraudReason: flagged ? 'تعداد بالای ثبت‌نام در بازه کوتاه — نیازمند بررسی مدیر.' : null,
        pointsAwarded: flagged ? 0 : 15,
        createdAt: new Date().toISOString(),
      };
      mgr.referrals.unshift(record);
      pushAiLog(mgr, {
        actor: 'agent',
        agentId: 'community',
        action: flagged ? 'ثبت دعوت مشکوک (ضد تقلب)' : 'ثبت دعوت جدید معتبر',
        level: 1,
        status: flagged ? 'warning' : 'success',
        details: `${rawCode} → ${userId}`,
      });
      await writeAiManagerStore(mgr);
      res.status(201).json({ ok: true, status: record.status, pointsAwarded: record.pointsAwarded });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت دعوت.' });
    }
  });

  app.get('/api/admin/growth/dashboard', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    try {
      const [mgr, users] = await Promise.all([
        readAiManagerStore(),
        readJsonArray<StoredUser>(USERS_FILE).catch(() => []),
      ]);
      const sourceMap = new Map<string, GrowthAttributionRow>();
      const campaignMap = new Map<string, GrowthAttributionRow>();
      let visits = 0;
      let signups = 0;
      let activations = 0;
      let returns = 0;
      for (const ev of mgr.events) {
        if (ev.eventType === 'visit') visits += 1;
        if (ev.eventType === 'signup') signups += 1;
        if (ev.eventType === 'activation') activations += 1;
        if (ev.eventType === 'return') returns += 1;
        const sKey = ev.utmSource || 'direct';
        const cKey = ev.utmCampaign || 'organic';
        const sRow = sourceMap.get(sKey) || { key: sKey, visits: 0, signups: 0, activations: 0, returns: 0 };
        const cRow = campaignMap.get(cKey) || { key: cKey, visits: 0, signups: 0, activations: 0, returns: 0 };
        if (ev.eventType === 'visit') { sRow.visits += 1; cRow.visits += 1; }
        if (ev.eventType === 'signup') { sRow.signups += 1; cRow.signups += 1; }
        if (ev.eventType === 'activation') { sRow.activations += 1; cRow.activations += 1; }
        if (ev.eventType === 'return') { sRow.returns += 1; cRow.returns += 1; }
        sourceMap.set(sKey, sRow);
        campaignMap.set(cKey, cRow);
      }

      const ambMap = new Map<string, { userId: string; totalReferred: number; activatedCount: number; flaggedCount: number; points: number }>();
      for (const r of mgr.referrals) {
        const cur = ambMap.get(r.referrerUserId) || { userId: r.referrerUserId, totalReferred: 0, activatedCount: 0, flaggedCount: 0, points: 0 };
        if (r.status === 'flagged_fraud') cur.flaggedCount += 1;
        else {
          cur.totalReferred += 1;
          if (r.status === 'activated') cur.activatedCount += 1;
          cur.points += r.pointsAwarded || 0;
        }
        ambMap.set(r.referrerUserId, cur);
      }
      const ambassadors = Array.from(ambMap.values())
        .map((a) => {
          const u = users.find((x) => x.id === a.userId);
          return {
            userId: a.userId,
            displayName: u?.displayName || 'کاربر نوا',
            referralCode: deriveReferralCode(a.userId),
            tierLabel: getAmbassadorTier(a.points),
            totalReferred: a.totalReferred,
            activatedCount: a.activatedCount,
            flaggedCount: a.flaggedCount,
            points: a.points,
          };
        })
        .sort((a, b) => b.points - a.points);

      res.json({
        campaigns: mgr.campaigns,
        opportunities: [...mgr.opportunities].sort((a, b) => b.score - a.score),
        outreach: mgr.outreach,
        socialDrafts: mgr.socialDrafts,
        referrals: mgr.referrals.slice(0, 100),
        ambassadors,
        reports: mgr.growthReports,
        attributionBySource: Array.from(sourceMap.values()).sort((a, b) => b.visits - a.visits),
        attributionByCampaign: Array.from(campaignMap.values()).sort((a, b) => b.visits - a.visits),
        totals: {
          visits,
          signups,
          activations,
          returns,
          totalUsers: users.length,
          validReferrals: mgr.referrals.filter((r) => r.status !== 'flagged_fraud').length,
          flaggedReferrals: mgr.referrals.filter((r) => r.status === 'flagged_fraud').length,
          totalBudgetTomans: mgr.campaigns.reduce((a, c) => a + (c.budgetLimitTomans || 0), 0),
          totalSpentTomans: mgr.campaigns.reduce((a, c) => a + (c.spentTomans || 0), 0),
          opportunitiesCount: mgr.opportunities.length,
          opportunitiesPublished: mgr.opportunities.filter((o) => o.status === 'published' || o.status === 'measured').length,
          partneredOutreach: mgr.outreach.filter((o) => o.status === 'partnered').length,
        },
        integrations: {
          telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHANNEL_ID),
          youtube: Boolean(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET && process.env.YOUTUBE_REFRESH_TOKEN),
          instagram: Boolean(process.env.INSTAGRAM_ACCESS_TOKEN && process.env.INSTAGRAM_ACCOUNT_ID),
          gsc: Boolean(process.env.GSC_SITE_URL && process.env.GSC_ACCESS_TOKEN),
          gemini: Boolean(process.env.GEMINI_API_KEY),
        },
      });
    } catch {
      res.status(500).json({ error: 'خطا در بارگذاری داشبورد رشد.' });
    }
  });

  app.post('/api/admin/growth/campaigns', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const name = String(req.body?.name || '').trim().slice(0, 120);
    if (!name) return res.status(400).json({ error: 'نام کمپین الزامی است.' });
    const budget = Math.max(0, Math.floor(Number(req.body?.budgetLimitTomans) || 0));
    const utmCampaign = sanitizeUtmValue(req.body?.utmCampaign || name, 'campaign');
    try {
      const mgr = await readAiManagerStore();
      const now = new Date().toISOString();
      const campaign: GrowthCampaign = {
        id: `cmp_${crypto.randomUUID().slice(0, 10)}`,
        name,
        channel: String(req.body?.channel || 'چندکاناله').slice(0, 60),
        objective: String(req.body?.objective || 'جذب کاربر واقعی علاقه‌مند به موسیقی').slice(0, 240),
        utmCampaign,
        budgetLimitTomans: budget,
        spentTomans: 0,
        status: budget > 0 ? 'awaiting_approval' : 'draft',
        approvalRequired: budget > 0,
        notes: String(req.body?.notes || '').slice(0, 400),
        createdAt: now,
        updatedAt: now,
      };
      mgr.campaigns.unshift(campaign);
      if (budget > 0) {
        mgr.approvals.unshift({
          id: `aprv_${crypto.randomUUID().slice(0, 10)}`,
          taskId: null,
          agentId: 'content',
          title: `تایید سقف بودجه کمپین: ${name}`,
          summary: `سقف بودجه پیشنهادی: ${budget.toLocaleString('fa-IR')} تومان`,
          payloadPreview: `کانال: ${campaign.channel}\nهدف: ${campaign.objective}\nشناسه کمپین: ${utmCampaign}`,
          accessLevel: 2,
          status: 'pending',
          decisionNote: '',
          createdAt: now,
          decidedAt: null,
        });
      }
      pushAiLog(mgr, { actor: 'admin', agentId: 'content', action: 'ایجاد کمپین رشد', level: budget > 0 ? 2 : 1, status: 'info', details: name });
      await writeAiManagerStore(mgr);
      res.status(201).json({ campaign });
    } catch {
      res.status(500).json({ error: 'خطا در ایجاد کمپین.' });
    }
  });

  app.patch('/api/admin/growth/campaigns/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const valid = new Set<GrowthCampaignStatus>(['draft', 'awaiting_approval', 'active', 'paused', 'completed']);
    try {
      const mgr = await readAiManagerStore();
      const cmp = mgr.campaigns.find((c) => c.id === req.params.id);
      if (!cmp) return res.status(404).json({ error: 'کمپین یافت نشد.' });
      if (typeof req.body?.spentTomans === 'number') {
        const nextSpent = Math.max(0, Math.floor(req.body.spentTomans));
        if (cmp.budgetLimitTomans > 0 && nextSpent > cmp.budgetLimitTomans) {
          return res.status(400).json({ error: 'مبلغ هزینه نمی‌تواند از سقف بودجه تاییدشده بیشتر شود.' });
        }
        cmp.spentTomans = nextSpent;
      }
      if (typeof req.body?.status === 'string' && valid.has(req.body.status as GrowthCampaignStatus)) {
        cmp.status = req.body.status as GrowthCampaignStatus;
      }
      cmp.updatedAt = new Date().toISOString();
      await writeAiManagerStore(mgr);
      res.json({ campaign: cmp });
    } catch {
      res.status(500).json({ error: 'خطا در به‌روزرسانی کمپین.' });
    }
  });

  app.post('/api/admin/growth/opportunities', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const title = String(req.body?.title || '').trim().slice(0, 160);
    const rawUrl = String(req.body?.sourceUrl || '').trim();
    const sourceUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl.slice(0, 300) : '';
    if (!title || !sourceUrl) return res.status(400).json({ error: 'عنوان و نشانی معتبر منبع الزامی است.' });
    const validCats = new Set<GrowthOpportunityCategory>(['directory', 'startup', 'blog', 'forum', 'media', 'podcast', 'community']);
    const category = validCats.has(req.body?.category) ? (req.body.category as GrowthOpportunityCategory) : 'blog';
    const costType: GrowthCostType = req.body?.costType === 'paid' ? 'paid' : req.body?.costType === 'low_cost' ? 'low_cost' : 'free';
    const fit = Math.max(1, Math.min(10, Number(req.body?.audienceFit) || 7));
    const authority = Math.max(1, Math.min(10, Number(req.body?.authority) || 6));
    const reach = Math.max(1, Math.min(10, Number(req.body?.estimatedReach) || 6));
    try {
      const mgr = await readAiManagerStore();
      const now = new Date().toISOString();
      const opp: PromotionOpportunity = {
        id: `opp_${crypto.randomUUID().slice(0, 10)}`,
        title,
        sourceUrl,
        category,
        audienceFit: fit,
        authority,
        costType,
        estimatedReach: reach,
        score: computeOpportunityScore(fit, authority, costType, reach),
        tailoredPitch: '',
        status: 'discovered',
        resultNote: String(req.body?.resultNote || '').slice(0, 400),
        antiSpamChecked: true,
        createdAt: now,
        updatedAt: now,
      };
      mgr.opportunities.unshift(opp);
      pushAiLog(mgr, { actor: 'admin', agentId: 'content', action: 'ثبت فرصت معرفی نوا', level: 1, status: 'info', details: title });
      await writeAiManagerStore(mgr);
      res.status(201).json({ opportunity: opp });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت فرصت.' });
    }
  });

  app.patch('/api/admin/growth/opportunities/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const valid = new Set<GrowthOpportunityStatus>(['discovered', 'contacted', 'approved', 'published', 'measured', 'declined']);
    try {
      const mgr = await readAiManagerStore();
      const opp = mgr.opportunities.find((o) => o.id === req.params.id);
      if (!opp) return res.status(404).json({ error: 'فرصت یافت نشد.' });
      if (typeof req.body?.status === 'string' && valid.has(req.body.status as GrowthOpportunityStatus)) {
        opp.status = req.body.status as GrowthOpportunityStatus;
      }
      if (typeof req.body?.resultNote === 'string') opp.resultNote = req.body.resultNote.slice(0, 500);
      opp.updatedAt = new Date().toISOString();
      pushAiLog(mgr, { actor: 'admin', agentId: 'content', action: 'تغییر وضعیت فرصت معرفی', level: 2, status: 'info', details: `${opp.title} → ${opp.status}` });
      await writeAiManagerStore(mgr);
      res.json({ opportunity: opp });
    } catch {
      res.status(500).json({ error: 'خطا در به‌روزرسانی فرصت.' });
    }
  });

  app.post('/api/admin/growth/opportunities/:id/pitch', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    try {
      const mgr = await readAiManagerStore();
      const opp = mgr.opportunities.find((o) => o.id === req.params.id);
      if (!opp) return res.status(404).json({ error: 'فرصت یافت نشد.' });
      let pitch = `سلام و احترام، وب‌سایت «نوا» (https://studionava.ir) یک فضای فارسی رایگان برای تمرین آواز، دکلمه، تحلیل هوشمند صدا و رادیوی آثار برگزیده است. خوشحال می‌شویم در صورت تناسب با مخاطبان «${opp.title}» این پروژه را بررسی و معرفی کنید.`;
      if (process.env.GEMINI_API_KEY) {
        try {
          const aiRes = await generateContentWithFallback({
            contents: `یک پیام معرفی کوتاه، محترمانه، غیرتبلیغاتی و کاملاً انسانی (حداکثر ۱۲۰ کلمه به فارسی) برای معرفی وب‌سایت موسیقی و شعر «نوا» (https://studionava.ir) به این فرصت بنویس. بدون اغراق و بدون لحن اسپم:\nعنوان: ${opp.title}\nدسته: ${opp.category}\nتوضیح: ${opp.resultNote}`,
            config: { temperature: 0.5 },
          });
          if (aiRes?.text) pitch = aiRes.text.trim().slice(0, 1500);
        } catch {
          // keep clean fallback
        }
      }
      opp.tailoredPitch = pitch;
      opp.updatedAt = new Date().toISOString();
      await writeAiManagerStore(mgr);
      res.json({ opportunity: opp });
    } catch {
      res.status(500).json({ error: 'خطا در تولید متن معرفی.' });
    }
  });

  app.post('/api/admin/growth/outreach', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const name = String(req.body?.name || '').trim().slice(0, 120);
    const contactHandleOrUrl = String(req.body?.contactHandleOrUrl || '').trim().slice(0, 200);
    if (!name || !contactHandleOrUrl) return res.status(400).json({ error: 'نام و راه ارتباطی عمومی الزامی است.' });
    const validRoles = new Set<OutreachRole>(['instructor', 'vocalist', 'instrumentalist', 'creator', 'media']);
    const role = validRoles.has(req.body?.role) ? (req.body.role as OutreachRole) : 'instructor';
    try {
      const mgr = await readAiManagerStore();
      const now = new Date().toISOString();
      const contact: OutreachContact = {
        id: `out_${crypto.randomUUID().slice(0, 10)}`,
        name,
        role,
        publicContactChannel: String(req.body?.publicContactChannel || 'صفحه عمومی رسمی').slice(0, 80),
        contactHandleOrUrl,
        audienceNote: String(req.body?.audienceNote || '').slice(0, 300),
        tailoredMessage: '',
        consentStatus: 'pending',
        status: 'identified',
        followUpDate: req.body?.followUpDate ? String(req.body.followUpDate).slice(0, 30) : null,
        lastOutcome: '',
        createdAt: now,
        updatedAt: now,
      };
      mgr.outreach.unshift(contact);
      pushAiLog(mgr, { actor: 'admin', agentId: 'community', action: 'افزودن مخاطب همکاری', level: 1, status: 'info', details: name });
      await writeAiManagerStore(mgr);
      res.status(201).json({ contact });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت مخاطب.' });
    }
  });

  app.patch('/api/admin/growth/outreach/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const validSt = new Set<OutreachStatus>(['identified', 'drafted', 'awaiting_approval', 'contacted', 'replied', 'partnered', 'closed']);
    const validConsent = new Set<OutreachConsentStatus>(['pending', 'opted_in', 'declined']);
    try {
      const mgr = await readAiManagerStore();
      const c = mgr.outreach.find((x) => x.id === req.params.id);
      if (!c) return res.status(404).json({ error: 'مخاطب یافت نشد.' });
      if (typeof req.body?.consentStatus === 'string' && validConsent.has(req.body.consentStatus as OutreachConsentStatus)) {
        c.consentStatus = req.body.consentStatus as OutreachConsentStatus;
      }
      if (typeof req.body?.status === 'string' && validSt.has(req.body.status as OutreachStatus)) {
        if (req.body.status === 'contacted' && c.consentStatus === 'declined') {
          return res.status(400).json({ error: 'به دلیل انصراف مخاطب، تماس مجدد مجاز نیست.' });
        }
        c.status = req.body.status as OutreachStatus;
      }
      if (typeof req.body?.lastOutcome === 'string') c.lastOutcome = req.body.lastOutcome.slice(0, 400);
      if (typeof req.body?.followUpDate === 'string' || req.body?.followUpDate === null) c.followUpDate = req.body.followUpDate || null;
      c.updatedAt = new Date().toISOString();
      await writeAiManagerStore(mgr);
      res.json({ contact: c });
    } catch {
      res.status(500).json({ error: 'خطا در به‌روزرسانی همکاری.' });
    }
  });

  app.post('/api/admin/growth/outreach/:id/pitch', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    try {
      const mgr = await readAiManagerStore();
      const c = mgr.outreach.find((x) => x.id === req.params.id);
      if (!c) return res.status(404).json({ error: 'مخاطب یافت نشد.' });
      let msg = `سلام ${c.name} عزیز، فعالیت شما در حوزه موسیقی و هنر بسیار ارزشمند است. در پلتفرم فارسی «نوا» (https://studionava.ir) ابزار رایگان تحلیل صدا و رادیوی معرفی هنرمندان را داریم. در صورت تمایل خوشحال می‌شویم یک همکاری کوتاه یا معرفی متقابل داشته باشیم.`;
      if (process.env.GEMINI_API_KEY) {
        try {
          const aiRes = await generateContentWithFallback({
            contents: `یک پیام دعوت به همکاری کوتاه، محترمانه، شخصی‌سازی‌شده و کاملاً بدون لحن اسپم (حداکثر ۱۱۰ کلمه به فارسی) برای همکاری با «${c.name}» (${c.role}) بنویس. توضیح مخاطب: ${c.audienceNote}. نام سایت ما: نوا (https://studionava.ir).`,
            config: { temperature: 0.5 },
          });
          if (aiRes?.text) msg = aiRes.text.trim().slice(0, 1500);
        } catch {
          // keep fallback
        }
      }
      c.tailoredMessage = msg;
      c.status = 'awaiting_approval';
      c.updatedAt = new Date().toISOString();
      await writeAiManagerStore(mgr);
      res.json({ contact: c });
    } catch {
      res.status(500).json({ error: 'خطا در نگارش پیشنهاد همکاری.' });
    }
  });

  app.post('/api/admin/growth/social-drafts', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const sourceTitle = String(req.body?.sourceTitle || '').trim().slice(0, 140);
    if (!sourceTitle) return res.status(400).json({ error: 'عنوان منبع الزامی است.' });
    const channel: GrowthSocialChannel =
      req.body?.channel === 'youtube' ? 'youtube' : req.body?.channel === 'telegram' ? 'telegram' : 'instagram';
    const sourceKind =
      req.body?.sourceKind === 'radio' || req.body?.sourceKind === 'podcast' || req.body?.sourceKind === 'challenge'
        ? req.body.sourceKind
        : 'site';
    try {
      const mgr = await readAiManagerStore();
      let title = sourceTitle;
      let caption =
        channel === 'instagram'
          ? `${sourceTitle}\n\nهمراه صفحه رسمی نوا باشید: @${OFFICIAL_INSTAGRAM_HANDLE}\n${OFFICIAL_INSTAGRAM_URL}\nوب‌سایت نوا: https://studionava.ir`
          : `${sourceTitle}\n\nهمین حالا در وب‌سایت نوا امتحان کنید: https://studionava.ir`;
      let hashtags = ['نوا', 'موسیقی_فارسی', 'آواز', 'دکلمه', ...(channel === 'instagram' ? [OFFICIAL_INSTAGRAM_HANDLE] : [])];
      let thumbnailHint = `کاور تیره بنفش و صورتی با تیتر خوانا: ${sourceTitle}`;
      if (process.env.GEMINI_API_KEY) {
        try {
          const igNote =
            channel === 'instagram' ? ` (صفحه رسمی اینستاگرام: @${OFFICIAL_INSTAGRAM_HANDLE} - ${OFFICIAL_INSTAGRAM_URL})` : '';
          const aiRes = await generateContentWithFallback({
            contents: `محتوای «${sourceTitle}» (${sourceKind}) از وب‌سایت نوا (https://studionava.ir) را برای کانال «${channel}»${igNote} بازآفرینی کن.\nخروجی فقط JSON فارسی باشد:\n{"title":"...","caption":"...","hashtags":["..."],"thumbnailHint":"..."}`,
            config: { responseMimeType: 'application/json', temperature: 0.6 },
          });
          const parsed = safeParseJsonObject(aiRes?.text || '');
          if (parsed) {
            if (typeof parsed.title === 'string') title = parsed.title.slice(0, 120);
            if (typeof parsed.caption === 'string') caption = parsed.caption.slice(0, 2500);
            if (Array.isArray(parsed.hashtags)) hashtags = parsed.hashtags.map((h: any) => String(h).replace(/^#/, '').trim()).filter(Boolean).slice(0, 10);
            if (typeof parsed.thumbnailHint === 'string') thumbnailHint = parsed.thumbnailHint.slice(0, 240);
          }
        } catch {
          // keep fallback
        }
      }
      const contentHash = computeContentHash(`${channel}|${title}|${caption}`);
      const dup = mgr.socialDrafts.find((d) => d.contentHash === contentHash);
      const draft: GrowthSocialDraft = {
        id: `soc_${crypto.randomUUID().slice(0, 10)}`,
        sourceKind,
        sourceTitle,
        channel,
        title,
        caption,
        hashtags,
        thumbnailHint,
        contentHash,
        scheduledDate: req.body?.scheduledDate ? String(req.body.scheduledDate).slice(0, 30) : null,
        status: 'awaiting_approval',
        duplicateWarning: dup ? 'محتوای مشابهی قبلاً در صف ثبت شده است.' : null,
        createdAt: new Date().toISOString(),
      };
      mgr.socialDrafts.unshift(draft);
      mgr.approvals.unshift({
        id: `aprv_${crypto.randomUUID().slice(0, 10)}`,
        taskId: null,
        agentId: channel,
        title: `تایید انتشار محتوای ${channel === 'instagram' ? 'اینستاگرام' : channel === 'youtube' ? 'یوتوب' : 'تلگرام'}: ${title}`,
        summary: caption.slice(0, 160),
        payloadPreview: `${caption}\n\nهشتگ‌ها: ${hashtags.map((h) => '#' + h).join(' ')}`,
        accessLevel: 2,
        status: 'pending',
        decisionNote: '',
        createdAt: draft.createdAt,
        decidedAt: null,
      });
      await writeAiManagerStore(mgr);
      res.status(201).json({ draft });
    } catch {
      res.status(500).json({ error: 'خطا در تولید محتوای اجتماعی.' });
    }
  });

  app.post('/api/admin/growth/reports/generate', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const period: 'daily' | 'weekly' = req.body?.period === 'daily' ? 'daily' : 'weekly';
    try {
      const mgr = await readAiManagerStore();
      const windowMs = period === 'daily' ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
      const since = Date.now() - windowMs;
      const recentEvents = mgr.events.filter((e) => new Date(e.createdAt).getTime() >= since);
      const snapshot = {
        visits: recentEvents.filter((e) => e.eventType === 'visit').length,
        signups: recentEvents.filter((e) => e.eventType === 'signup').length,
        activations: recentEvents.filter((e) => e.eventType === 'activation').length,
        returns: recentEvents.filter((e) => e.eventType === 'return').length,
        validReferrals: mgr.referrals.filter((r) => r.status !== 'flagged_fraud' && new Date(r.createdAt).getTime() >= since).length,
        opportunitiesPublished: mgr.opportunities.filter((o) => o.status === 'published' || o.status === 'measured').length,
        partneredOutreach: mgr.outreach.filter((o) => o.status === 'partnered').length,
      };
      const report: GrowthReportRecord = {
        id: `rep_${crypto.randomUUID().slice(0, 10)}`,
        period,
        headline: period === 'daily' ? 'گزارش رشد روزانه نوا' : 'گزارش رشد هفتگی نوا',
        summary: `بر اساس داده‌های واقعی ثبت‌شده: ${snapshot.visits} بازدید، ${snapshot.signups} ثبت‌نام، ${snapshot.activations} فعال‌سازی، ${snapshot.validReferrals} دعوت معتبر، ${snapshot.opportunitiesPublished} انتشار معرفی و ${snapshot.partneredOutreach} همکاری فعال.`,
        nextActions: [
          snapshot.visits === 0
            ? 'لینک‌های دارای پارامتر منبع را در کانال تلگرام و بیوی شبکه‌های اجتماعی منتشر کنید تا اولین داده‌های واقعی جذب ثبت شوند.'
            : 'روی کانالی که بالاترین نسبت ثبت‌نام به بازدید را داشته تمرکز بیشتری بگذارید.',
          'فرصت‌های معرفی با امتیاز بالای ۷۵ را بازبینی و پس از تایید، متن معرفی اختصاصی را ارسال کنید.',
          'برای تبدیل کاربران جدید به کاربر فعال، لینک دعوت شخصی را پس از اولین تحلیل صوتی یادآوری کنید.',
        ],
        metricsSnapshot: snapshot,
        createdAt: new Date().toISOString(),
      };
      mgr.growthReports.unshift(report);
      if (mgr.growthReports.length > 40) mgr.growthReports = mgr.growthReports.slice(0, 40);
      pushAiLog(mgr, { actor: 'agent', agentId: 'content', action: 'تولید گزارش رشد واقعی', level: 1, status: 'success', details: report.headline });
      await writeAiManagerStore(mgr);
      res.status(201).json({ report });
    } catch {
      res.status(500).json({ error: 'خطا در تولید گزارش رشد.' });
    }
  });

  // =========================================================================
  // NAVA VOICE COMMANDER — STT, Orchestrator, TTS, Sessions & Confirmation Gate
  // =========================================================================

  const getVoiceProviders = (): VoiceProvidersStatus => {
    const hasKey = Boolean(process.env.GEMINI_API_KEY);
    return {
      geminiStt: hasKey,
      geminiTts: hasKey,
      geminiOrchestrator: hasKey,
      browserFallback: true,
    };
  };

  app.get('/api/admin/voice-commander/sessions', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    try {
      const q = String(req.query?.q || '').trim().toLowerCase();
      const mgr = await readAiManagerStore();
      const allSessions = mgr.voiceSessions || [];
      const filtered = q
        ? allSessions.filter(
            (s) =>
              s.title.toLowerCase().includes(q) ||
              s.contextSummary.toLowerCase().includes(q) ||
              s.turns.some((t) => t.text.toLowerCase().includes(q))
          )
        : allSessions;
      const pendingConfirmations = allSessions.flatMap((s) =>
        (s.pendingConfirmations || []).filter((c) => c.status === 'pending')
      );
      res.json({
        sessions: filtered.slice(0, 60),
        pendingConfirmations,
        providers: getVoiceProviders(),
      });
    } catch {
      res.status(500).json({ error: 'خطا در دریافت تاریخچه مکالمات صوتی.' });
    }
  });

  app.post('/api/admin/voice-commander/sessions', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    try {
      const mgr = await readAiManagerStore();
      const now = new Date().toISOString();
      const language: VoiceLanguage = req.body?.language === 'en-US' ? 'en-US' : 'fa-IR';
      const continueTaskId = typeof req.body?.continueTaskId === 'string' ? req.body.continueTaskId.trim() : null;
      const linkedTask = continueTaskId ? mgr.tasks.find((t) => t.id === continueTaskId) : null;
      const session: VoiceSessionRecord = {
        id: `vs_${crypto.randomUUID().slice(0, 10)}`,
        title: linkedTask
          ? `ادامه وظیفه: ${linkedTask.title.slice(0, 48)}`
          : String(req.body?.title || 'جلسه مکالمه صوتی جدید').slice(0, 80),
        language,
        contextSummary: linkedTask
          ? `ادامه بررسی وظیفه «${linkedTask.title}» (${linkedTask.agentId}): ${linkedTask.instruction.slice(0, 160)}`
          : '',
        activeDomain: linkedTask ? ((linkedTask.agentId as VoiceDomainId) || 'content') : null,
        referencedTaskId: linkedTask?.id || null,
        turns: [],
        pendingConfirmations: [],
        createdAt: now,
        updatedAt: now,
      };
      if (linkedTask) {
        session.turns.push({
          id: `vt_${crypto.randomUUID().slice(0, 8)}`,
          role: 'manager',
          text: `جلسه صوتی برای ادامه وظیفه «${linkedTask.title}» باز شد. چه تغییری یا گام بعدی مدنظرتان است؟`,
          spokenSummary: `برای ادامه وظیفه ${linkedTask.title} آماده هستم.`,
          state: 'ready',
          domains: [(linkedTask.agentId as VoiceDomainId) || 'content'],
          createdTaskIds: [],
          actionType: 'continue_task',
          confirmationId: null,
          createdAt: now,
        });
      }
      mgr.voiceSessions.unshift(session);
      if (mgr.voiceSessions.length > 50) mgr.voiceSessions = mgr.voiceSessions.slice(0, 50);
      await writeAiManagerStore(mgr);
      res.status(201).json({ session, providers: getVoiceProviders() });
    } catch {
      res.status(500).json({ error: 'خطا در ایجاد جلسه صوتی.' });
    }
  });

  app.delete('/api/admin/voice-commander/sessions/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    try {
      const mgr = await readAiManagerStore();
      const before = mgr.voiceSessions.length;
      mgr.voiceSessions = mgr.voiceSessions.filter((s) => s.id !== req.params.id);
      if (mgr.voiceSessions.length === before) {
        return res.status(404).json({ error: 'جلسه صوتی یافت نشد.' });
      }
      pushAiLog(mgr, {
        actor: 'admin',
        agentId: 'system',
        action: 'حذف یک جلسه مکالمه صوتی',
        level: 2,
        status: 'info',
        details: req.params.id,
      });
      await writeAiManagerStore(mgr);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در حذف جلسه صوتی.' });
    }
  });

  app.delete('/api/admin/voice-commander/sessions', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    try {
      const mgr = await readAiManagerStore();
      const count = mgr.voiceSessions.length;
      mgr.voiceSessions = [];
      pushAiLog(mgr, {
        actor: 'admin',
        agentId: 'system',
        action: 'پاک‌سازی کامل تاریخچه صوتی',
        level: 3,
        status: 'warning',
        details: `${count} جلسه صوتی توسط مدیر حذف شد.`,
      });
      await writeAiManagerStore(mgr);
      res.json({ ok: true, deletedCount: count });
    } catch {
      res.status(500).json({ error: 'خطا در پاک‌سازی تاریخچه صوتی.' });
    }
  });

  app.post('/api/admin/voice-commander/transcribe', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'سرویس تبدیل گفتار به متن سمت سرور در دسترس نیست؛ حالت تشخیص گفتار مرورگر فعال خواهد بود.',
        code: 'KEY_MISSING',
      });
    }
    const rawBase64 = typeof req.body?.base64Audio === 'string' ? req.body.base64Audio.trim() : '';
    const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : 'audio/webm';
    const baseMime = rawMime.split(';')[0].trim();
    const allowedMimes = new Set(['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/mpeg', 'audio/mp3', 'audio/m4a']);
    const mimeType = allowedMimes.has(baseMime) ? baseMime : 'audio/webm';
    if (!rawBase64 || rawBase64.length < 100) {
      return res.status(400).json({ error: 'فایل صوتی معتبری دریافت نشد.' });
    }
    if (rawBase64.length > 10_500_000) {
      return res.status(413).json({ error: 'حجم فایل صوتی بیش از حد مجاز است.' });
    }
    try {
      const language: VoiceLanguage = req.body?.language === 'en-US' ? 'en-US' : 'fa-IR';
      const prompt =
        language === 'en-US'
          ? 'Transcribe this spoken admin command accurately. Output only the exact spoken words.'
          : 'این فرمان صوتی فارسی مدیر سایت نوا را دقیقاً و فقط به متن فارسی پیاده‌سازی کن. هیچ توضیح اضافه‌ای ننویس.';
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          { type: 'audio', data: rawBase64, mime_type: mimeType },
          { type: 'text', text: prompt },
        ],
        store: false,
      });
      const transcript = (interaction.output_text || '').trim();
      if (!transcript) {
        return res.status(422).json({ error: 'گفتار واضحی در فایل صوتی تشخیص داده نشد.' });
      }
      res.json({ transcript, provider: 'gemini-3.5-transcribe' });
    } catch (err) {
      console.error('Voice Commander STT error:', err);
      res.status(502).json({
        error: 'خطا در سرویس تشخیص گفتار سرور. می‌توانید از تشخیص گفتار مرورگر استفاده کنید.',
      });
    }
  });

  app.post('/api/admin/voice-commander/synthesize', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'سرویس تولید صدای سرور متصل نیست؛ از صدای مرورگر استفاده می‌شود.',
        code: 'KEY_MISSING',
      });
    }
    const text = String(req.body?.text || '').trim().slice(0, 1200);
    if (!text) return res.status(400).json({ error: 'متنی برای تبدیل به صدا ارسال نشد.' });
    const allowedVoices = new Set<VoiceAssistantName>(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);
    const voice: VoiceAssistantName = allowedVoices.has(req.body?.voiceName) ? req.body.voiceName : 'Kore';
    const language: VoiceLanguage = req.body?.language === 'en-US' ? 'en-US' : 'fa-IR';
    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style:
                  language === 'en-US'
                    ? 'Clear, calm, executive AI assistant'
                    : 'واضح، آرام، گرم و حرفه‌ای مانند یک دستیار اجرایی فارسی‌زبان',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language, voice }],
        },
        store: false,
      });
      const audio = interaction.output_audio;
      if (!audio?.data) {
        return res.status(502).json({ error: 'خروجی صوتی از سرویس تولید نشد.' });
      }
      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
        provider: 'gemini-3.8-flash-lite-tts',
      });
    } catch (err) {
      console.error('Voice Commander TTS error:', err);
      res.status(502).json({
        error: 'سرویس تولید صدای سرور پاسخ نداد؛ از پخش صوتی مرورگر استفاده می‌شود.',
      });
    }
  });

  app.post('/api/admin/voice-commander/command', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const text = String(req.body?.text || '').trim().slice(0, 1500);
    if (!text) return res.status(400).json({ error: 'متن دستور صوتی خالی است.' });
    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';
    const language: VoiceLanguage = req.body?.language === 'en-US' ? 'en-US' : 'fa-IR';
    const detailLevel: VoiceDetailLevel =
      req.body?.detailLevel === 'concise' || req.body?.detailLevel === 'detailed'
        ? req.body.detailLevel
        : 'balanced';

    try {
      const [mgr, users] = await Promise.all([
        readAiManagerStore(),
        readJsonArray<StoredUser>(USERS_FILE).catch(() => []),
      ]);
      const now = new Date().toISOString();

      let session = mgr.voiceSessions.find((s) => s.id === sessionId);
      if (!session) {
        session = {
          id: `vs_${crypto.randomUUID().slice(0, 10)}`,
          title: text.slice(0, 56),
          language,
          contextSummary: '',
          activeDomain: null,
          referencedTaskId: null,
          turns: [],
          pendingConfirmations: [],
          createdAt: now,
          updatedAt: now,
        };
        mgr.voiceSessions.unshift(session);
      }

      const adminTurn: VoiceTurnRecord = {
        id: `vt_${crypto.randomUUID().slice(0, 8)}`,
        role: 'admin',
        text,
        spokenSummary: '',
        state: 'analyzing',
        domains: [],
        createdTaskIds: [],
        actionType: 'clarify',
        confirmationId: null,
        createdAt: now,
      };
      session.turns.push(adminTurn);

      // Build REAL live snapshot for grounded, honest reporting
      const queuedTasks = mgr.tasks.filter((t) => t.status === 'queued').length;
      const runningTasks = mgr.tasks.filter((t) => t.status === 'running').length;
      const completedTasks = mgr.tasks.filter((t) => t.status === 'completed' || t.status === 'approved').length;
      const failedTasks = mgr.tasks.filter((t) => t.status === 'failed').length;
      const pendingApprovals = mgr.approvals.filter((a) => a.status === 'pending').length;
      const visits = mgr.events.filter((e) => e.eventType === 'visit').length;
      const returns = mgr.events.filter((e) => e.eventType === 'return').length;
      const validRefs = mgr.referrals.filter((r) => r.status !== 'flagged_fraud').length;
      const oppCount = mgr.opportunities.length;
      const outPartnered = mgr.outreach.filter((o) => o.status === 'partnered').length;
      const todayIso = now.slice(0, 10);
      const todayLogs = mgr.logs.filter((l) => l.createdAt.startsWith(todayIso)).slice(0, 6);

      const liveContext = {
        totalUsers: users.length,
        visits,
        returns,
        validReferrals: validRefs,
        queuedTasks,
        runningTasks,
        completedTasks,
        failedTasks,
        pendingApprovals,
        opportunitiesCount: oppCount,
        partneredOutreach: outPartnered,
        campaignsCount: mgr.campaigns.length,
        calendarCount: mgr.calendar.length,
        poemsProposed: mgr.poems.filter((p) => p.status === 'proposed').length,
        todayActivityCount: mgr.logs.filter((l) => l.createdAt.startsWith(todayIso)).length,
        recentLogSummaries: todayLogs.map((l) => `${l.action}: ${l.details}`).slice(0, 4),
      };

      // 1) Deterministic security gate: NEVER execute sensitive/financial/destructive/publish actions on voice alone
      const sensitive = detectSensitiveVoiceIntent(text);
      if (sensitive) {
        const confId = `vc_${crypto.randomUUID().slice(0, 10)}`;
        const approvalId = `aprv_${crypto.randomUUID().slice(0, 10)}`;
        const domains = buildVoiceFallbackDomains(text);
        const confirmation: VoicePendingConfirmation = {
          id: confId,
          sessionId: session.id,
          kind: sensitive.kind,
          title: sensitive.title,
          summary: sensitive.summary,
          accessLevel: sensitive.accessLevel,
          payload: {
            commandText: text,
            domains,
            budgetLimitTomans: sensitive.detectedBudgetTomans || 0,
          },
          status: 'pending',
          approvalId,
          createdAt: now,
          decidedAt: null,
        };
        session.pendingConfirmations.unshift(confirmation);
        mgr.approvals.unshift({
          id: approvalId,
          taskId: null,
          agentId: VOICE_DOMAIN_META[domains[0]]?.agentId || 'content',
          title: `[فرمان صوتی] ${sensitive.title}`,
          summary: sensitive.summary,
          payloadPreview: text,
          accessLevel: sensitive.accessLevel,
          status: 'pending',
          decisionNote: '',
          createdAt: now,
          decidedAt: null,
        });
        const replyText =
          `${sensitive.title} شناسایی شد.\n` +
          `${sensitive.summary}\n` +
          `به دلیل سطح امنیتی ${sensitive.accessLevel}، این دستور صرفاً با تشخیص صدا اجرا نمی‌شود. لطفاً داخل همین پنل دکمه «تأیید و اجرا» یا «لغو» را بزنید.`;
        const spokenSummary =
          `${sensitive.title} شناسایی شد. به دلیل حساسیت امنیتی، این عملیات بدون تأیید صریح شما در پنل اجرا نمی‌شود. لطفاً دکمه تأیید یا لغو را در صفحه بزنید.`;
        const mgrTurn: VoiceTurnRecord = {
          id: `vt_${crypto.randomUUID().slice(0, 8)}`,
          role: 'manager',
          text: replyText,
          spokenSummary,
          state: 'attention',
          domains,
          createdTaskIds: [],
          actionType: 'sensitive_confirmation',
          confirmationId: confId,
          createdAt: now,
        };
        adminTurn.domains = domains;
        adminTurn.actionType = 'sensitive_confirmation';
        adminTurn.confirmationId = confId;
        session.turns.push(mgrTurn);
        session.activeDomain = domains[0] || null;
        session.updatedAt = now;
        pushAiLog(mgr, {
          actor: 'admin',
          agentId: VOICE_DOMAIN_META[domains[0]]?.agentId || 'system',
          action: 'توقف فرمان صوتی برای تأیید امنیتی',
          level: sensitive.accessLevel,
          status: 'warning',
          details: sensitive.title,
        });
        await writeAiManagerStore(mgr);
        return res.json({
          session,
          replyText,
          spokenSummary,
          state: 'attention' as VoiceCommanderState,
          actionType: 'sensitive_confirmation' as VoiceActionType,
          domains,
          createdTaskIds: [],
          cancelledTaskIds: [],
          pendingConfirmation: confirmation,
          providers: getVoiceProviders(),
        });
      }

      // 2) Voice stop / cancel task command
      const normText = text.replace(/\s+/g, ' ').trim();
      if (/(متوقف کن|لغو کن|ببند|توقف وظیفه|اجرا را متوقف)/.test(normText)) {
        const cancellable = mgr.tasks.filter((t) => t.status === 'queued' || t.status === 'running');
        const cancelledTaskIds: string[] = [];
        if (cancellable.length > 0) {
          const targets = /همه/.test(normText) ? cancellable : [cancellable[0]];
          for (const t of targets) {
            t.status = 'cancelled';
            t.updatedAt = now;
            cancelledTaskIds.push(t.id);
          }
        }
        const replyText =
          cancelledTaskIds.length > 0
            ? `${cancelledTaskIds.length} وظیفه در صف یا در حال اجرا متوقف و لغو شد.`
            : 'در حال حاضر وظیفه فعال یا در صفی برای متوقف‌سازی وجود ندارد.';
        const spokenSummary = replyText;
        const mgrTurn: VoiceTurnRecord = {
          id: `vt_${crypto.randomUUID().slice(0, 8)}`,
          role: 'manager',
          text: replyText,
          spokenSummary,
          state: 'completed',
          domains: ['analytics'],
          createdTaskIds: [],
          actionType: 'stop_task',
          confirmationId: null,
          createdAt: now,
        };
        adminTurn.actionType = 'stop_task';
        session.turns.push(mgrTurn);
        session.updatedAt = now;
        pushAiLog(mgr, {
          actor: 'admin',
          agentId: 'system',
          action: 'توقف وظیفه با فرمان صوتی',
          level: 1,
          status: 'info',
          details: replyText,
        });
        await writeAiManagerStore(mgr);
        return res.json({
          session,
          replyText,
          spokenSummary,
          state: 'completed' as VoiceCommanderState,
          actionType: 'stop_task' as VoiceActionType,
          domains: ['analytics'],
          createdTaskIds: [],
          cancelledTaskIds,
          pendingConfirmation: null,
          providers: getVoiceProviders(),
        });
      }

      // 3) AI Orchestrator (Gemini Interactions API with multi-turn session history)
      let actionType: VoiceActionType = 'status_report';
      let domains: VoiceDomainId[] = buildVoiceFallbackDomains(text);
      let replyText = '';
      let spokenSummary = '';
      let proposedTasks: Array<{ domain: VoiceDomainId; title: string; instruction: string }> = [];
      let calendarItem: { title: string; channel: AiCalendarChannel; scheduledDate: string; summary: string } | null = null;
      let contextUpdate = session.contextSummary;

      const historyWindow = session.turns
        .slice(-8, -1)
        .map((t) => `${t.role === 'admin' ? 'مدیر' : 'نوا'}: ${t.text}`)
        .join('\n');

      if (process.env.GEMINI_API_KEY) {
        try {
          const systemInstruction =
            'تو Nava Voice Commander، فرمانده صوتی مرکزی پلتفرم موسیقی و ادبیات فارسی نوا هستی. ' +
            'وظیفه تو تحلیل فرمان فارسی مدیر با توجه به حافظه مکالمه جاری و آمار واقعی سرور است. ' +
            'قواعد مهم: ' +
            '1) هیچ‌گاه آمار یا موفقیت فرضی اعلام نکن؛ فقط از داده‌های liveContext استفاده کن. ' +
            '2) اگر فرمان مبهم یا چندمرحله‌ای است و نیاز به پرسش تکمیلی دارد، actionType را clarify بگذار. ' +
            '3) اگر فرمان ایجاد محتوا، اپیزود، فرصت معرفی، کمپین بدون بودجه، یا تقویم است، وظایف را در tasks برگردان تا واقعی در Task Engine ثبت شوند. ' +
            '4) اگر کاربر صرفاً گزارش وضعیت، بازدید، سئو یا عملکرد می‌خواهد، actionType را status_report بگذار. ' +
            `5) سطح جزئیات پاسخ: ${detailLevel}. پاسخ spokenSummary باید کوتاه، روان، طبیعی و آماده خواندن صوتی باشد (حداکثر ۲ تا ۴ جمله).`;

          const interaction = await ai.interactions.create({
            model: 'gemini-helium',
            system_instruction: systemInstruction,
            input: JSON.stringify({
              command: text,
              language,
              conversationHistory: historyWindow,
              previousContextSummary: session.contextSummary,
              activeDomain: session.activeDomain,
              liveContext,
              availableDomains: Object.keys(VOICE_DOMAIN_META),
            }),
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  actionType: {
                    type: 'string',
                    enum: ['status_report', 'create_tasks', 'clarify', 'create_calendar_entry'],
                  },
                  domains: { type: 'array', items: { type: 'string' } },
                  replyText: { type: 'string' },
                  spokenSummary: { type: 'string' },
                  contextSummary: { type: 'string' },
                  tasks: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        domain: { type: 'string' },
                        title: { type: 'string' },
                        instruction: { type: 'string' },
                      },
                      required: ['domain', 'title', 'instruction'],
                    },
                  },
                  calendarEntry: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      channel: { type: 'string', enum: ['site', 'radio', 'youtube', 'instagram', 'telegram'] },
                      scheduledDate: { type: 'string' },
                      summary: { type: 'string' },
                    },
                  },
                },
                required: ['actionType', 'domains', 'replyText', 'spokenSummary'],
              },
            },
          });

          const parsed = safeParseJsonObject(interaction.output_text || '');
          if (parsed) {
            if (
              parsed.actionType === 'status_report' ||
              parsed.actionType === 'create_tasks' ||
              parsed.actionType === 'clarify' ||
              parsed.actionType === 'create_calendar_entry'
            ) {
              actionType = parsed.actionType;
            }
            if (Array.isArray(parsed.domains)) {
              const cleanDomains = parsed.domains.filter((d): d is VoiceDomainId =>
                Object.prototype.hasOwnProperty.call(VOICE_DOMAIN_META, String(d))
              );
              if (cleanDomains.length > 0) domains = cleanDomains;
            }
            if (typeof parsed.replyText === 'string' && parsed.replyText.trim()) {
              replyText = parsed.replyText.trim().slice(0, 2000);
            }
            if (typeof parsed.spokenSummary === 'string' && parsed.spokenSummary.trim()) {
              spokenSummary = parsed.spokenSummary.trim().slice(0, 700);
            }
            if (typeof parsed.contextSummary === 'string' && parsed.contextSummary.trim()) {
              contextUpdate = parsed.contextSummary.trim().slice(0, 400);
            }
            if (Array.isArray(parsed.tasks)) {
              proposedTasks = parsed.tasks
                .filter((t) => t && typeof t.title === 'string' && typeof t.instruction === 'string')
                .slice(0, 5)
                .map((t) => ({
                  domain: Object.prototype.hasOwnProperty.call(VOICE_DOMAIN_META, String(t.domain))
                    ? (t.domain as VoiceDomainId)
                    : domains[0] || 'content',
                  title: String(t.title).trim().slice(0, 140),
                  instruction: String(t.instruction).trim().slice(0, 600),
                }));
            }
            if (parsed.calendarEntry && typeof parsed.calendarEntry.title === 'string' && parsed.calendarEntry.title.trim()) {
              const ce = parsed.calendarEntry;
              calendarItem = {
                title: String(ce.title).trim().slice(0, 120),
                channel: (['site', 'radio', 'youtube', 'instagram', 'telegram'].includes(String(ce.channel))
                  ? String(ce.channel)
                  : 'instagram') as AiCalendarChannel,
                scheduledDate:
                  typeof ce.scheduledDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ce.scheduledDate)
                    ? ce.scheduledDate
                    : now.slice(0, 10),
                summary: String(ce.summary || '').slice(0, 300),
              };
            }
          }
        } catch (err) {
          console.error('Voice Commander Orchestrator fallback:', err);
        }
      }

      // Deterministic honest fallback when Gemini key is absent or failed
      if (!replyText) {
        const isReport = /(وضعیت|گزارش|بازدید|آمار|عملکرد|بررسی کن|چطوره|سئو)/.test(normText);
        if (isReport) {
          actionType = 'status_report';
          replyText =
            `گزارش واقعی فعلی نوا:\n` +
            `• کاربران ثبت‌نام‌شده: ${liveContext.totalUsers}\n` +
            `• بازدید ثبت‌شده: ${liveContext.visits} (بازگشت: ${liveContext.returns})\n` +
            `• وظایف در صف: ${queuedTasks} | در حال اجرا: ${runningTasks} | تکمیل‌شده: ${completedTasks} | خطادار: ${failedTasks}\n` +
            `• درخواست‌های منتظر تأیید: ${pendingApprovals}\n` +
            `• فرصت‌های معرفی: ${oppCount} | همکاری فعال: ${outPartnered} | دعوت‌های معتبر: ${validRefs}\n` +
            `• فعالیت‌های ثبت‌شده امروز: ${liveContext.todayActivityCount}`;
          spokenSummary = `همه بخش‌های اصلی نوا فعال هستند. ${liveContext.totalUsers} کاربر ثبت‌نام‌شده و ${liveContext.visits} بازدید واقعی ثبت شده است. هم‌اکنون ${queuedTasks} وظیفه در صف و ${pendingApprovals} مورد منتظر تأیید دارید.`;
        } else {
          actionType = 'create_tasks';
          proposedTasks = domains.slice(0, 3).map((d) => ({
            domain: d,
            title: `${VOICE_DOMAIN_META[d].label}: ${text.slice(0, 64)}`,
            instruction: session?.contextSummary
              ? `${text}\n(زمینه جلسه: ${session.contextSummary})`
              : text,
          }));
          replyText = `دستور شما به ${proposedTasks.length} وظیفه در صف مرکزی مدیر هوشمند واگذار شد تا توسط زیرایجنت‌های تخصصی پیگیری شود.`;
          spokenSummary = `دستور شما ثبت شد و ${proposedTasks.length} وظیفه جدید در صف اجرای ایجنت‌ها قرار گرفت.`;
          contextUpdate = `آخرین درخواست مدیر: ${text.slice(0, 180)}`;
        }
      }

      // 4) Persist REAL tasks & calendar items in the central AI Manager store
      const createdTaskIds: string[] = [];
      for (const pt of proposedTasks) {
        const meta = VOICE_DOMAIN_META[pt.domain] || VOICE_DOMAIN_META.content;
        const idempotencyKey = `voice_${crypto.createHash('sha1').update(`${session.id}|${meta.agentId}|${pt.title}`).digest('hex').slice(0, 16)}`;
        const dup = mgr.tasks.find((t) => t.idempotencyKey === idempotencyKey);
        if (!dup) {
          const newTask: AiManagerTask = {
            id: `task_${crypto.randomUUID().slice(0, 10)}`,
            agentId: meta.agentId,
            title: pt.title,
            instruction: pt.instruction,
            sourceCommand: `[فرمان صوتی] ${text}`,
            idempotencyKey,
            accessLevel: meta.agentId === 'youtube' || meta.agentId === 'instagram' || meta.agentId === 'telegram' ? 2 : 1,
            status: 'queued',
            attempts: 0,
            maxAttempts: 2,
            outputText: '',
            outputSummary: '',
            errorMessage: null,
            scheduledFor: null,
            approvalId: null,
            createdAt: now,
            updatedAt: now,
          };
          mgr.tasks.unshift(newTask);
          createdTaskIds.push(newTask.id);
        }
      }

      if (calendarItem) {
        mgr.calendar.unshift({
          id: `cal_${crypto.randomUUID().slice(0, 10)}`,
          title: calendarItem.title,
          channel: calendarItem.channel,
          scheduledDate: calendarItem.scheduledDate,
          status: 'planned',
          taskId: createdTaskIds[0] || null,
          summary: calendarItem.summary,
          createdAt: now,
        });
      }

      const finalState: VoiceCommanderState =
        actionType === 'clarify' ? 'ready' : 'completed';

      const mgrTurn: VoiceTurnRecord = {
        id: `vt_${crypto.randomUUID().slice(0, 8)}`,
        role: 'manager',
        text: replyText,
        spokenSummary: spokenSummary || replyText.slice(0, 260),
        state: finalState,
        domains,
        createdTaskIds,
        actionType,
        confirmationId: null,
        createdAt: now,
      };

      adminTurn.domains = domains;
      adminTurn.actionType = actionType;
      session.turns.push(mgrTurn);
      session.activeDomain = domains[0] || session.activeDomain;
      session.contextSummary = contextUpdate || `موضوع جاری: ${text.slice(0, 160)}`;
      if (session.title === 'جلسه مکالمه صوتی جدید') {
        session.title = text.slice(0, 56);
      }
      session.updatedAt = now;
      if (session.turns.length > 60) session.turns = session.turns.slice(-60);

      pushAiLog(mgr, {
        actor: 'admin',
        agentId: VOICE_DOMAIN_META[domains[0]]?.agentId || 'system',
        action: 'اجرای فرمان صوتی',
        level: 1,
        status: 'success',
        details: createdTaskIds.length > 0 ? `${createdTaskIds.length} وظیفه جدید ثبت شد: ${text.slice(0, 90)}` : text.slice(0, 110),
      });

      await writeAiManagerStore(mgr);

      res.json({
        session,
        replyText,
        spokenSummary: mgrTurn.spokenSummary,
        state: finalState,
        actionType,
        domains,
        createdTaskIds,
        cancelledTaskIds: [],
        pendingConfirmation: null,
        providers: getVoiceProviders(),
      });
    } catch (err) {
      console.error('Voice Commander command error:', err);
      res.status(500).json({ error: 'خطا در پردازش فرمان صوتی.' });
    }
  });

  app.post('/api/admin/voice-commander/confirmations/:id/decide', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const decision = req.body?.decision === 'confirm' ? 'confirm' : 'cancel';
    const specialAck = Boolean(req.body?.specialAck);
    try {
      const mgr = await readAiManagerStore();
      let foundSession: VoiceSessionRecord | undefined;
      let conf: VoicePendingConfirmation | undefined;
      for (const s of mgr.voiceSessions) {
        const hit = (s.pendingConfirmations || []).find((c) => c.id === req.params.id);
        if (hit) {
          foundSession = s;
          conf = hit;
          break;
        }
      }
      if (!conf || !foundSession) return res.status(404).json({ error: 'درخواست تأیید یافت نشد.' });
      if (conf.status !== 'pending') return res.status(409).json({ error: 'این درخواست قبلاً تعیین تکلیف شده است.' });
      if (decision === 'confirm' && conf.accessLevel === 3 && !specialAck) {
        return res.status(400).json({ error: 'برای عملیات حساس سطح ۳، تأیید صریح ویژه الزامی است.' });
      }

      const now = new Date().toISOString();
      conf.status = decision === 'confirm' ? 'confirmed' : 'cancelled';
      conf.decidedAt = now;

      if (conf.approvalId) {
        const aprv = mgr.approvals.find((a) => a.id === conf.approvalId);
        if (aprv) {
          aprv.status = decision === 'confirm' ? 'approved' : 'rejected';
          aprv.decisionNote = decision === 'confirm' ? 'تأیید صریح داخل پنل فرمانده صوتی' : 'لغو توسط مدیر';
          aprv.decidedAt = now;
        }
      }

      const createdTaskIds: string[] = [];
      let replyText = 'درخواست لغو شد و هیچ تغییر حساسی انجام نشد.';
      if (decision === 'confirm') {
        const cmdText = String(conf.payload?.commandText || conf.title);
        if (conf.kind === 'financial_budget') {
          const budget = Math.max(0, Number(conf.payload?.budgetLimitTomans) || 0);
          mgr.campaigns.unshift({
            id: `cmp_${crypto.randomUUID().slice(0, 10)}`,
            name: cmdText.slice(0, 80),
            channel: 'چندکاناله',
            objective: 'ایجادشده با تأیید صریح مدیر در فرمانده صوتی',
            utmCampaign: sanitizeUtmValue(cmdText.slice(0, 32), 'voice-campaign'),
            budgetLimitTomans: budget,
            spentTomans: 0,
            status: 'active',
            approvalRequired: true,
            notes: 'تأیید شده از طریق پنل فرمانده صوتی نوا',
            createdAt: now,
            updatedAt: now,
          });
          replyText = 'کمپین با سقف بودجه تأییدشده ثبت و فعال شد.';
        } else {
          const domains = Array.isArray(conf.payload?.domains) ? (conf.payload.domains as VoiceDomainId[]) : ['content'];
          const meta = VOICE_DOMAIN_META[domains[0]] || VOICE_DOMAIN_META.content;
          const newTask: AiManagerTask = {
            id: `task_${crypto.randomUUID().slice(0, 10)}`,
            agentId: meta.agentId,
            title: `[تأییدشده] ${conf.title}`,
            instruction: cmdText,
            sourceCommand: `[فرمان صوتی تأییدشده] ${cmdText}`,
            idempotencyKey: `vconf_${conf.id}`,
            accessLevel: conf.accessLevel,
            status: 'approved',
            attempts: 0,
            maxAttempts: 2,
            outputText: '',
            outputSummary: 'تأیید صریح داخل پنل ثبت شد.',
            errorMessage: null,
            scheduledFor: null,
            approvalId: conf.approvalId,
            createdAt: now,
            updatedAt: now,
          };
          mgr.tasks.unshift(newTask);
          createdTaskIds.push(newTask.id);
          replyText =
            conf.kind === 'permanent_delete'
              ? 'درخواست سطح ۳ تأیید و در صف بررسی نهایی قرار گرفت؛ هیچ داده‌ای به‌صورت خودکار و ناخواسته پاک نشده است.'
              : 'عملیات پس از تأیید صریح شما در پنل ثبت و مجاز شد.';
        }
      }

      foundSession.turns.push({
        id: `vt_${crypto.randomUUID().slice(0, 8)}`,
        role: 'manager',
        text: replyText,
        spokenSummary: replyText,
        state: decision === 'confirm' ? 'completed' : 'ready',
        domains: [],
        createdTaskIds,
        actionType: 'sensitive_confirmation',
        confirmationId: conf.id,
        createdAt: now,
      });
      foundSession.updatedAt = now;

      pushAiLog(mgr, {
        actor: 'admin',
        agentId: 'system',
        action: decision === 'confirm' ? 'تأیید عملیات حساس صوتی' : 'لغو عملیات حساس صوتی',
        level: conf.accessLevel,
        status: decision === 'confirm' ? 'success' : 'info',
        details: conf.title,
      });

      await writeAiManagerStore(mgr);
      res.json({ ok: true, session: foundSession, confirmation: conf, replyText, createdTaskIds });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت تصمیم تأیید.' });
    }
  });

  // =========================================================================
  // NAVA RADIO INTELLIGENCE — Discovery, License Gate, AI Studios, QC, Scheduler
  // =========================================================================
  app.get('/api/admin/radio-intel/dashboard', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    try {
      const [intel, radio2] = await Promise.all([readRadioIntelStore(), readRadio2Store()]);
      res.json({
        ...intel,
        episodes: radio2.episodes,
        scheduleSlots: radio2.schedule,
        productionJobs: radio2.jobs,
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
        storageMode: 'local',
        officialInstagram: {
          handle: OFFICIAL_INSTAGRAM_HANDLE,
          url: OFFICIAL_INSTAGRAM_URL,
          apiConnected: Boolean(process.env.INSTAGRAM_ACCESS_TOKEN && process.env.INSTAGRAM_ACCOUNT_ID),
        },
        educationalTopics: EDUCATIONAL_TOPICS,
        talkShowFormats: TALK_SHOW_FORMATS,
        presets: AUDIO_PROCESSING_PRESETS,
      });
    } catch {
      res.status(500).json({ error: 'بارگذاری مرکز هوشمند رادیو ناموفق بود.' });
    }
  });

  app.get('/api/admin/radio-intel/audio/:filename', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    try {
      const fileName = String(req.params.filename || '').trim();
      if (!/^[a-zA-Z0-9._-]+\.wav$/.test(fileName)) {
        return res.status(400).json({ error: 'نام فایل صوتی معتبر نیست.' });
      }
      const target = resolveSafeRadio2MediaPath(fileName);
      const buf = await fs.readFile(target);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', String(buf.length));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(buf);
    } catch {
      res.status(404).json({ error: 'فایل صوتی یافت نشد.' });
    }
  });

  app.post('/api/admin/radio-intel/sources', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const name = String(req.body?.name || '').trim().slice(0, 120);
    const url = String(req.body?.url || '').trim().slice(0, 500);
    if (!name || !isSafeExternalHttpUrl(url)) {
      return res.status(400).json({ error: 'نام منبع و نشانی اینترنتی امن و معتبر الزامی است.' });
    }
    const validKinds = new Set<RadioIntelSourceKind>([
      'historical_archive',
      'public_domain_hub',
      'university_archive',
      'library_archive',
      'artist_teacher_site',
      'creative_commons',
      'education_publisher',
    ]);
    const kind: RadioIntelSourceKind = validKinds.has(req.body?.kind) ? req.body.kind : 'creative_commons';
    try {
      const intel = await readRadioIntelStore();
      const source: RadioIntelSource = {
        id: `src_${crypto.randomUUID().slice(0, 10)}`,
        name,
        url,
        kind,
        description: String(req.body?.description || '').trim().slice(0, 400),
        requiresPerFileCheck: true,
        verifiedStatus: 'cataloged',
        notes: String(req.body?.notes || 'پیش از استفاده باید مجوز هر فایل به‌طور جداگانه بررسی شود.').trim().slice(0, 400),
        lastCheckedAt: null,
        createdAt: new Date().toISOString(),
      };
      intel.sources.unshift(source);
      await writeRadioIntelStore(intel);
      res.status(201).json({ source });
    } catch {
      res.status(500).json({ error: 'ثبت منبع جدید ناموفق بود.' });
    }
  });

  app.patch('/api/admin/radio-intel/sources/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    try {
      const intel = await readRadioIntelStore();
      const source = intel.sources.find((s) => s.id === req.params.id);
      if (!source) return res.status(404).json({ error: 'منبع یافت نشد.' });
      if (['cataloged', 'verified', 'paused', 'blocked'].includes(String(req.body?.verifiedStatus))) {
        source.verifiedStatus = req.body.verifiedStatus;
      }
      if (typeof req.body?.notes === 'string') source.notes = req.body.notes.slice(0, 400);
      source.lastCheckedAt = new Date().toISOString();
      await writeRadioIntelStore(intel);
      res.json({ source });
    } catch {
      res.status(500).json({ error: 'به‌روزرسانی منبع ناموفق بود.' });
    }
  });

  app.post('/api/admin/radio-intel/content', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const title = String(req.body?.title || '').trim().slice(0, 160);
    if (!title) return res.status(400).json({ error: 'عنوان اثر یا محتوا الزامی است.' });
    const contactPageUrl = String(req.body?.contactPageUrl || '').trim();
    if (contactPageUrl && !isSafeExternalHttpUrl(contactPageUrl)) {
      return res.status(400).json({ error: 'نشانی صفحه رسمی تماس معتبر نیست.' });
    }
    const validKinds = new Set<RadioIntelContentKind>([
      'music',
      'educational',
      'talk_show',
      'podcast',
      'history_culture',
      'user_highlight',
      'artist_exclusive',
    ]);
    const kind: RadioIntelContentKind = validKinds.has(req.body?.kind) ? req.body.kind : 'educational';
    const now = new Date().toISOString();
    try {
      const intel = await readRadioIntelStore();
      const item: RadioIntelContent = {
        id: `cnt_${crypto.randomUUID().slice(0, 10)}`,
        sourceId: req.body?.sourceId ? String(req.body.sourceId) : null,
        licenseId: req.body?.licenseId ? String(req.body.licenseId) : null,
        title,
        kind,
        topic: String(req.body?.topic || '').trim().slice(0, 160),
        creatorName: String(req.body?.creatorName || '').trim().slice(0, 120),
        contactPageUrl,
        audioUrl: null,
        processedAudioUrl: null,
        mimeType: 'audio/wav',
        durationSeconds: Math.max(0, Math.min(14400, Number(req.body?.durationSeconds) || 0)),
        summary: String(req.body?.summary || '').trim().slice(0, 800),
        sourcesCited: Array.isArray(req.body?.sourcesCited)
          ? req.body.sourcesCited.map((s: unknown) => String(s).trim()).filter(Boolean).slice(0, 12)
          : [],
        isTeacherSubmission: Boolean(req.body?.isTeacherSubmission),
        permissionRequested: Boolean(req.body?.permissionRequested),
        permissionGranted: Boolean(req.body?.permissionGranted),
        permissionNote: String(req.body?.permissionNote || '').trim().slice(0, 500),
        qualityStatus: 'unchecked',
        status: 'review_required',
        createdAt: now,
        updatedAt: now,
      };
      intel.content.unshift(item);
      intel.approvals.unshift({
        id: `rapr_${crypto.randomUUID().slice(0, 10)}`,
        targetType: 'content',
        targetId: item.id,
        title: `بررسی مجوز و کیفیت: ${item.title}`,
        summary: item.isTeacherSubmission
          ? `ثبت همکاری استاد/هنرمند: ${item.creatorName || 'نامشخص'}`
          : `منبع جدید در انتظار تایید مجوز و کنترل کیفیت`,
        licenseStatus: item.licenseId ? 'review_required' : 'blocked',
        qualityStatus: 'unchecked',
        status: 'pending',
        decisionNote: '',
        createdAt: now,
        decidedAt: null,
      });
      await writeRadioIntelStore(intel);
      res.status(201).json({ content: item });
    } catch {
      res.status(500).json({ error: 'ثبت محتوای جدید ناموفق بود.' });
    }
  });

  app.post('/api/admin/radio-intel/licenses/check', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const result = evaluateRadioLicenseCompliance(req.body || {});
    res.json({ compliance: result });
  });

  app.post('/api/admin/radio-intel/licenses', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const workTitle = String(req.body?.workTitle || '').trim().slice(0, 160);
    if (!workTitle) return res.status(400).json({ error: 'نام اثر الزامی است.' });
    const sourceUrl = String(req.body?.sourceUrl || '').trim();
    if (sourceUrl && !isSafeExternalHttpUrl(sourceUrl)) {
      return res.status(400).json({ error: 'نشانی منبع حقوقی معتبر نیست.' });
    }
    const validLicTypes = new Set<RadioIntelLicenseType>([
      'public_domain',
      'cc0',
      'cc-by',
      'cc-by-sa',
      'cc-by-nc',
      'cc-by-nd',
      'cc-by-nc-nd',
      'written_permission',
      'ai_original',
      'copyrighted',
      'unknown',
    ]);
    const validRights = new Set<RadioIntelRightStatus>([
      'public_domain',
      'licensed',
      'permission_granted',
      'ai_original',
      'restricted',
      'unknown',
    ]);
    const licenseType: RadioIntelLicenseType = validLicTypes.has(req.body?.licenseType)
      ? req.body.licenseType
      : 'unknown';
    const normalizeRight = (v: unknown): RadioIntelRightStatus =>
      validRights.has(v as RadioIntelRightStatus) ? (v as RadioIntelRightStatus) : 'unknown';

    const compliance = evaluateRadioLicenseCompliance({
      licenseType,
      compositionRights: normalizeRight(req.body?.compositionRights),
      lyricsRights: normalizeRight(req.body?.lyricsRights),
      performanceRights: normalizeRight(req.body?.performanceRights),
      recordingRights: normalizeRight(req.body?.recordingRights),
      publicDomainWork: Boolean(req.body?.publicDomainWork),
      publicDomainRecording: Boolean(req.body?.publicDomainRecording),
      streamingAllowed: req.body?.streamingAllowed !== false,
      commercialUseAllowed: Boolean(req.body?.commercialUseAllowed),
      editingAllowed: Boolean(req.body?.editingAllowed),
      attributionText: String(req.body?.attributionText || '').trim(),
      sourceUrl,
      expiresAt: req.body?.expiresAt ? String(req.body.expiresAt) : null,
      permissionDocumented: Boolean(req.body?.permissionDocumented),
      freeDownloadOnly: Boolean(req.body?.freeDownloadOnly),
    });

    const now = new Date().toISOString();
    try {
      const intel = await readRadioIntelStore();
      const license: RadioIntelLicense = {
        id: `rlic_${crypto.randomUUID().slice(0, 10)}`,
        contentId: req.body?.contentId ? String(req.body.contentId) : null,
        workTitle,
        composer: String(req.body?.composer || '').trim().slice(0, 120),
        lyricist: String(req.body?.lyricist || '').trim().slice(0, 120),
        performer: String(req.body?.performer || '').trim().slice(0, 120),
        releaseYear: String(req.body?.releaseYear || '').trim().slice(0, 20),
        recordingYear: String(req.body?.recordingYear || '').trim().slice(0, 20),
        rightsHolder: String(req.body?.rightsHolder || '').trim().slice(0, 120),
        licenseType,
        compositionRights: normalizeRight(req.body?.compositionRights),
        lyricsRights: normalizeRight(req.body?.lyricsRights),
        performanceRights: normalizeRight(req.body?.performanceRights),
        recordingRights: normalizeRight(req.body?.recordingRights),
        publicDomainWork: Boolean(req.body?.publicDomainWork),
        publicDomainRecording: Boolean(req.body?.publicDomainRecording),
        streamingAllowed: req.body?.streamingAllowed !== false,
        commercialUseAllowed: Boolean(req.body?.commercialUseAllowed),
        editingAllowed: Boolean(req.body?.editingAllowed),
        podcastAllowed: Boolean(req.body?.podcastAllowed),
        attributionRequired: Boolean(req.body?.attributionRequired),
        attributionText: String(req.body?.attributionText || '').trim().slice(0, 300),
        sourceUrl,
        geoRestrictions: String(req.body?.geoRestrictions || '').trim().slice(0, 160),
        expiresAt: req.body?.expiresAt ? String(req.body.expiresAt).slice(0, 40) : null,
        permissionDocumented: Boolean(req.body?.permissionDocumented),
        permissionGrantedAt: req.body?.permissionGrantedAt ? String(req.body.permissionGrantedAt).slice(0, 40) : null,
        permissionNotes: String(req.body?.permissionNotes || '').trim().slice(0, 500),
        complianceStatus: compliance.status,
        complianceWarnings: compliance.warnings,
        complianceBlockers: compliance.blockers,
        createdAt: now,
        updatedAt: now,
      };
      intel.licenses.unshift(license);
      if (license.contentId) {
        const content = intel.content.find((c) => c.id === license.contentId);
        if (content) {
          content.licenseId = license.id;
          content.permissionGranted = license.permissionDocumented;
          content.updatedAt = now;
        }
        const aprv = intel.approvals.find((a) => a.targetType === 'content' && a.targetId === license.contentId && a.status === 'pending');
        if (aprv) aprv.licenseStatus = compliance.status;
      }
      await writeRadioIntelStore(intel);
      res.status(201).json({ license, compliance });
    } catch {
      res.status(500).json({ error: 'ثبت سند مجوز ناموفق بود.' });
    }
  });

  app.post('/api/admin/radio-intel/speakers', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const name = String(req.body?.name || '').trim().slice(0, 60);
    if (!name) return res.status(400).json({ error: 'نام گوینده الزامی است.' });
    const validVoices = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);
    const geminiVoice = validVoices.has(req.body?.geminiVoice) ? req.body.geminiVoice : 'Kore';
    try {
      const intel = await readRadioIntelStore();
      const speaker: RadioIntelSpeaker = {
        id: `spk_${crypto.randomUUID().slice(0, 8)}`,
        name,
        roleTitle: String(req.body?.roleTitle || 'مجری مصنوعی نوا').trim().slice(0, 100),
        tone: String(req.body?.tone || 'گرم و حرفه‌ای').trim().slice(0, 100),
        geminiVoice,
        bio: String(req.body?.bio || '').trim().slice(0, 300),
        isFictionalAiPersona: true,
        createdAt: new Date().toISOString(),
      };
      intel.speakers.push(speaker);
      await writeRadioIntelStore(intel);
      res.status(201).json({ speaker });
    } catch {
      res.status(500).json({ error: 'افزودن گوینده ناموفق بود.' });
    }
  });

  app.delete('/api/admin/radio-intel/speakers/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    try {
      const intel = await readRadioIntelStore();
      intel.speakers = intel.speakers.filter((s) => s.id !== req.params.id);
      await writeRadioIntelStore(intel);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'حذف گوینده ناموفق بود.' });
    }
  });

  app.post('/api/admin/radio-intel/studio/educational', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const topicId = String(req.body?.topicId || 'singing').trim();
    const topicObj = EDUCATIONAL_TOPICS.find((t) => t.id === topicId) || EDUCATIONAL_TOPICS[0];
    const customFocus = String(req.body?.customFocus || '').trim().slice(0, 200);
    const speakerId = String(req.body?.speakerId || 'spk_ava');
    const generateAudio = Boolean(req.body?.generateAudio);
    const now = new Date().toISOString();

    try {
      const intel = await readRadioIntelStore();
      const speaker = intel.speakers.find((s) => s.id === speakerId) || intel.speakers[0];
      let title = `آموزش ${topicObj.label}${customFocus ? `: ${customFocus}` : ''}`;
      let outline = 'مقدمه، توضیح مفهومی، تمرین عملی مرحله‌به‌مرحله و جمع‌بندی.';
      let scriptText = '';
      let researchNotes = 'پیش از ضبط نهایی، ادعاهای تاریخی و منابع تخصصی باید بازبینی انسانی شوند.';
      let sourcesCited: string[] = [];
      let uncertainClaims: string[] = [];
      let description = `برنامه آموزشی مستقل رادیو نوا با محوریت ${topicObj.label}.`;
      let coverPrompt = `کاور تیره بنفش و صورتی با نماد موج صوتی برای ${title}`;

      if (process.env.GEMINI_API_KEY) {
        const aiRes = await generateContentWithFallback({
          contents: `تو سردبیر و پژوهشگر رادیو آموزشی نوا هستی. یک برنامه صوتی آموزشی مستقل و دقیق به فارسی درباره موضوع «${topicObj.label}»${customFocus ? ` با تمرکز بر «${customFocus}»` : ''} طراحی کن.
گوینده: ${speaker.name} (${speaker.tone}).
قوانین:
- هیچ ادعای تاریخی بی‌اساس نساز؛ موارد نیازمند بررسی انسانی را در uncertainClaims بگذار.
- متن گویندگی کاملاً روان، فارسی طبیعی، دارای مکث‌های کوتاه و تمرین عملی برای شنونده باشد (حدود ۲۲۰ تا ۳۲۰ کلمه).
- خروجی فقط JSON باشد:
{"title":"...","outline":"...","scriptText":"...","researchNotes":"...","sourcesCited":["..."],"uncertainClaims":["..."],"description":"...","coverPrompt":"..."}`,
          config: { responseMimeType: 'application/json', temperature: 0.5 },
        });
        const parsed = safeParseJsonObject(aiRes?.text || '');
        if (parsed) {
          if (typeof parsed.title === 'string' && parsed.title.trim()) title = parsed.title.trim().slice(0, 140);
          if (typeof parsed.outline === 'string') outline = parsed.outline.trim().slice(0, 800);
          if (typeof parsed.scriptText === 'string') scriptText = parsed.scriptText.trim().slice(0, 8000);
          if (typeof parsed.researchNotes === 'string') researchNotes = parsed.researchNotes.trim().slice(0, 1200);
          if (Array.isArray(parsed.sourcesCited)) sourcesCited = parsed.sourcesCited.map((x: unknown) => String(x)).filter(Boolean).slice(0, 8);
          if (Array.isArray(parsed.uncertainClaims)) uncertainClaims = parsed.uncertainClaims.map((x: unknown) => String(x)).filter(Boolean).slice(0, 8);
          if (typeof parsed.description === 'string') description = parsed.description.trim().slice(0, 600);
          if (typeof parsed.coverPrompt === 'string') coverPrompt = parsed.coverPrompt.trim().slice(0, 300);
        }
      } else {
        scriptText = `سلام به همراهان رادیو نوا. در این قسمت کوتاه به موضوع ${topicObj.label} می‌پردازیم.\nبرای دریافت متن پژوهشی کامل و تولید صدا، کلید هوش مصنوعی سرور را فعال کنید.`;
        uncertainClaims = ['تنظیم‌نشده بودن کلید هوش مصنوعی سرور: متن فقط قالب مقدماتی است.'];
      }

      let audioUrl: string | null = null;
      let durationSeconds = 0;
      let qualityCheck: RadioIntelQualityCheck | null = null;
      let audioError: string | null = null;

      if (generateAudio && process.env.GEMINI_API_KEY && scriptText.trim()) {
        try {
          const ttsRes = await audioAi.interactions.create({
            model: 'gemini-3.8-flash-lite-tts',
            input: scriptText.slice(0, 3500),
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [{ language: 'fa-IR', voice: speaker.geminiVoice }],
            },
            store: false,
          });
          const b64 = (ttsRes as any)?.output_audio?.data;
          if (typeof b64 === 'string' && b64.length > 100) {
            const wavBuf = Buffer.from(b64, 'base64');
            const fileName = `edu_${crypto.randomUUID().slice(0, 10)}.wav`;
            const targetPath = resolveSafeRadio2MediaPath(fileName);
            await fs.writeFile(targetPath, wavBuf);
            audioUrl = `/api/admin/radio-intel/audio/${fileName}`;
            const qcMetrics = analyzeWavBufferQuality(wavBuf, 'education_clear');
            durationSeconds = Math.round(qcMetrics.durationSeconds);
            qualityCheck = {
              id: `qc_${crypto.randomUUID().slice(0, 10)}`,
              targetType: 'script',
              targetId: '',
              targetTitle: title,
              ...qcMetrics,
              checkedAt: now,
            };
          } else {
            audioError = 'خروجی صوتی از سرویس گفتار دریافت نشد.';
          }
        } catch (err) {
          audioError = err instanceof Error ? err.message : 'تولید صوت با خطا مواجه شد.';
        }
      }

      const scriptId = `scr_${crypto.randomUUID().slice(0, 10)}`;
      const approvalId = `rapr_${crypto.randomUUID().slice(0, 10)}`;
      if (qualityCheck) {
        qualityCheck.targetId = scriptId;
        intel.qualityChecks.unshift(qualityCheck);
      }

      const script: RadioIntelScript = {
        id: scriptId,
        mode: 'educational',
        topicId: topicObj.id,
        formatId: 'educational',
        title,
        speakers: [speaker.name],
        outline,
        scriptText,
        researchNotes,
        sourcesCited,
        uncertainClaims,
        coverPrompt,
        description,
        audioUrl,
        durationSeconds,
        qualityCheckId: qualityCheck?.id || null,
        approvalId,
        status: audioUrl ? 'audio_ready' : 'script_ready',
        createdAt: now,
        updatedAt: now,
      };
      intel.scripts.unshift(script);
      intel.approvals.unshift({
        id: approvalId,
        targetType: 'script',
        targetId: scriptId,
        title: `تایید برنامه آموزشی: ${title}`,
        summary: uncertainClaims.length > 0 ? `دارای ${uncertainClaims.length} نکته نیازمند بازبینی انسانی` : description.slice(0, 160),
        licenseStatus: 'compliant',
        qualityStatus: qualityCheck ? (qualityCheck.passed ? 'passed' : 'failed') : 'unchecked',
        status: 'pending',
        decisionNote: '',
        createdAt: now,
        decidedAt: null,
      });

      await writeRadioIntelStore(intel);
      res.status(201).json({ script, qualityCheck, audioError });
    } catch {
      res.status(500).json({ error: 'تولید برنامه آموزشی ناموفق بود.' });
    }
  });

  app.post('/api/admin/radio-intel/studio/talkshow', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const formatId = String(req.body?.formatId || 'gap_music');
    const formatObj = TALK_SHOW_FORMATS.find((f) => f.id === formatId) || TALK_SHOW_FORMATS[0];
    const topic = String(req.body?.topic || 'موسیقی ایرانی و تمرین آواز').trim().slice(0, 200);
    const generateAudio = Boolean(req.body?.generateAudio);
    const now = new Date().toISOString();

    try {
      const intel = await readRadioIntelStore();
      const requestedIds: string[] = Array.isArray(req.body?.speakerIds) ? req.body.speakerIds.map(String) : [];
      const selectedSpeakers = intel.speakers.filter((s) => requestedIds.includes(s.id)).slice(0, 3);
      const speakers = selectedSpeakers.length >= 2 ? selectedSpeakers : intel.speakers.slice(0, 2);
      let title = `${formatObj.label}: ${topic}`;
      let description = `گفت‌وگوی چندنفره هوش مصنوعی نوا با شخصیت‌های تخیلی ${speakers.map((s) => s.name).join(' و ')}.`;
      let dialogueTurns: Array<{ speaker: string; text: string; style?: string }> = [];
      let outline = 'مقدمه، طرح دیدگاه‌ها، پرسش و پاسخ و جمع‌بندی صمیمی.';
      let uncertainClaims: string[] = [];

      if (process.env.GEMINI_API_KEY) {
        const aiRes = await generateContentWithFallback({
          contents: `یک گفت‌وگوی رادیویی طبیعی و جذاب در قالب «${formatObj.label}» درباره موضوع «${topic}» بنویس.
شخصیت‌های مصنوعی (حق تقلید از افراد واقعی نیست):
${speakers.map((s) => `- ${s.name}: ${s.roleTitle} | لحن: ${s.tone}`).join('\n')}
قوانین: نوبت‌گیری طبیعی بدون هم‌پوشانی، احترام کامل، فارسی روان، ۶ تا ۱۰ نوبت گفت‌وگو.
خروجی فقط JSON باشد:
{"title":"...","outline":"...","description":"...","uncertainClaims":["..."],"turns":[{"speaker":"نام دقیق شخصیت","text":"متن گفتار","style":"لحن"}]}`,
          config: { responseMimeType: 'application/json', temperature: 0.65 },
        });
        const parsed = safeParseJsonObject(aiRes?.text || '');
        if (parsed) {
          if (typeof parsed.title === 'string' && parsed.title.trim()) title = parsed.title.trim().slice(0, 140);
          if (typeof parsed.outline === 'string') outline = parsed.outline.trim().slice(0, 600);
          if (typeof parsed.description === 'string') description = parsed.description.trim().slice(0, 600);
          if (Array.isArray(parsed.uncertainClaims)) uncertainClaims = parsed.uncertainClaims.map((x: unknown) => String(x)).filter(Boolean).slice(0, 8);
          if (Array.isArray(parsed.turns)) {
            dialogueTurns = parsed.turns
              .map((t: any) => ({
                speaker: speakers.some((sp) => sp.name === String(t?.speaker || '').trim())
                  ? String(t.speaker).trim()
                  : speakers[0].name,
                text: String(t?.text || '').trim().slice(0, 800),
                style: typeof t?.style === 'string' ? t.style.trim().slice(0, 60) : undefined,
              }))
              .filter((t: { text: string }) => t.text.length > 0)
              .slice(0, 12);
          }
        }
      }

      if (dialogueTurns.length === 0) {
        dialogueTurns = [
          { speaker: speakers[0].name, text: `سلام شنوندگان نوا. امروز درباره ${topic} صحبت می‌کنیم.` },
          { speaker: speakers[1].name, text: 'موضوع بسیار جذابی است. برای تولید گفت‌وگوی کامل، کلید هوش مصنوعی سرور باید فعال باشد.' },
        ];
        uncertainClaims = ['متن کامل به دلیل تنظیم‌نبودن کلید هوش مصنوعی ساخته نشد.'];
      }

      const scriptText = dialogueTurns.map((t) => `${t.speaker}: ${t.text}`).join('\n\n');
      let audioUrl: string | null = null;
      let durationSeconds = 0;
      let qualityCheck: RadioIntelQualityCheck | null = null;
      let audioError: string | null = null;

      if (generateAudio && process.env.GEMINI_API_KEY && dialogueTurns.length >= 2) {
        try {
          const ttsRes = await audioAi.interactions.create({
            model: 'gemini-3.8-flash-tts',
            input: dialogueTurns.map((t) => ({
              type: 'text' as const,
              text: t.text,
              annotations: [
                {
                  type: 'speech_metadata' as const,
                  speaker: t.speaker,
                  style: t.style || 'natural conversational Persian radio',
                },
              ],
            })),
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: {
                speakers: speakers.map((sp) => ({ speaker: sp.name, voice: sp.geminiVoice, language: 'fa-IR' })),
              },
            },
            store: false,
          });
          const b64 = ttsRes.output_audio?.data;
          if (typeof b64 === 'string' && b64.length > 100) {
            const wavBuf = Buffer.from(b64, 'base64');
            const fileName = `talk_${crypto.randomUUID().slice(0, 10)}.wav`;
            const targetPath = resolveSafeRadio2MediaPath(fileName);
            await fs.writeFile(targetPath, wavBuf);
            audioUrl = `/api/admin/radio-intel/audio/${fileName}`;
            const qcMetrics = analyzeWavBufferQuality(wavBuf, 'speech_warm');
            durationSeconds = Math.round(qcMetrics.durationSeconds);
            qualityCheck = {
              id: `qc_${crypto.randomUUID().slice(0, 10)}`,
              targetType: 'script',
              targetId: '',
              targetTitle: title,
              ...qcMetrics,
              checkedAt: now,
            };
          } else {
            audioError = 'خروجی صوتی چندنفره دریافت نشد.';
          }
        } catch (err) {
          audioError = err instanceof Error ? err.message : 'تولید گفت‌وگوی صوتی ناموفق بود.';
        }
      }

      const scriptId = `scr_${crypto.randomUUID().slice(0, 10)}`;
      const approvalId = `rapr_${crypto.randomUUID().slice(0, 10)}`;
      if (qualityCheck) {
        qualityCheck.targetId = scriptId;
        intel.qualityChecks.unshift(qualityCheck);
      }

      const script: RadioIntelScript = {
        id: scriptId,
        mode: 'talk_show',
        topicId: 'talk_show',
        formatId: formatObj.id,
        title,
        speakers: speakers.map((s) => s.name),
        outline,
        scriptText,
        researchNotes: 'شخصیت‌ها مصنوعی و اختصاصی رادیو نوا هستند و هیچ تقلیدی از افراد واقعی انجام نشده است.',
        sourcesCited: [],
        uncertainClaims,
        coverPrompt: `کاور استودیویی تیره بنفش و صورتی برای ${title}`,
        description,
        audioUrl,
        durationSeconds,
        qualityCheckId: qualityCheck?.id || null,
        approvalId,
        status: audioUrl ? 'audio_ready' : 'script_ready',
        createdAt: now,
        updatedAt: now,
      };
      intel.scripts.unshift(script);
      intel.approvals.unshift({
        id: approvalId,
        targetType: 'script',
        targetId: scriptId,
        title: `تایید گفت‌وگو: ${title}`,
        summary: `${formatObj.label} با حضور ${speakers.map((s) => s.name).join(' و ')}`,
        licenseStatus: 'compliant',
        qualityStatus: qualityCheck ? (qualityCheck.passed ? 'passed' : 'failed') : 'unchecked',
        status: 'pending',
        decisionNote: '',
        createdAt: now,
        decidedAt: null,
      });

      await writeRadioIntelStore(intel);
      res.status(201).json({ script, qualityCheck, audioError });
    } catch {
      res.status(500).json({ error: 'تولید گفت‌وگوی هوشمند ناموفق بود.' });
    }
  });

  app.post('/api/admin/radio-intel/quality-check', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const presetId = String(req.body?.presetId || 'speech_warm');
    const targetId = String(req.body?.targetId || '').trim();
    const audioBase64 = String(req.body?.audioBase64 || '').trim();
    const now = new Date().toISOString();

    try {
      const intel = await readRadioIntelStore();
      let buf: Buffer | null = null;
      let targetTitle = String(req.body?.targetTitle || 'بررسی فایل صوتی').trim().slice(0, 120);
      let targetType: 'content' | 'script' | 'episode' = 'content';

      if (audioBase64) {
        const clean = audioBase64.replace(/^data:[^;]+;base64,/, '');
        if (clean.length > MAX_RADIO_EPISODE_AUDIO_BYTES * 1.4) {
          return res.status(400).json({ error: 'حجم فایل صوتی بیش از حد مجاز است.' });
        }
        buf = Buffer.from(clean, 'base64');
      } else if (targetId) {
        const scr = intel.scripts.find((s) => s.id === targetId);
        if (scr?.audioUrl) {
          const fname = path.basename(scr.audioUrl);
          if (/^[a-zA-Z0-9._-]+\.wav$/.test(fname)) {
            buf = await fs.readFile(resolveSafeRadio2MediaPath(fname));
            targetTitle = scr.title;
            targetType = 'script';
          }
        }
      }

      if (!buf) {
        return res.status(400).json({ error: 'فایل صوتی موج معتبر برای کنترل کیفیت ارائه نشد.' });
      }

      const metrics = analyzeWavBufferQuality(buf, presetId);
      const check: RadioIntelQualityCheck = {
        id: `qc_${crypto.randomUUID().slice(0, 10)}`,
        targetType,
        targetId: targetId || 'uploaded',
        targetTitle,
        ...metrics,
        checkedAt: now,
      };
      intel.qualityChecks.unshift(check);

      if (targetId) {
        const scr = intel.scripts.find((s) => s.id === targetId);
        if (scr) {
          scr.qualityCheckId = check.id;
          scr.durationSeconds = Math.round(metrics.durationSeconds) || scr.durationSeconds;
          scr.updatedAt = now;
        }
        const cnt = intel.content.find((c) => c.id === targetId);
        if (cnt) {
          cnt.qualityStatus = check.passed ? 'passed' : 'failed';
          cnt.durationSeconds = Math.round(metrics.durationSeconds) || cnt.durationSeconds;
          cnt.updatedAt = now;
        }
        const aprv = intel.approvals.find((a) => a.targetId === targetId && a.status === 'pending');
        if (aprv) aprv.qualityStatus = check.passed ? 'passed' : 'failed';
      }

      await writeRadioIntelStore(intel);
      res.status(201).json({ qualityCheck: check });
    } catch {
      res.status(500).json({ error: 'اجرای کنترل کیفیت صوت ناموفق بود.' });
    }
  });

  app.post('/api/admin/radio-intel/scheduler/generate', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const planKind: RadioSchedulePlanKind =
      req.body?.planKind === 'weekly' ? 'weekly' : req.body?.planKind === 'two_hour' ? 'two_hour' : 'daily';
    try {
      const intel = await readRadioIntelStore();
      const programs = buildSmartRadioSchedule({
        planKind,
        contents: intel.content,
        scripts: intel.scripts,
        playHistory: intel.playHistory,
        startDayOfWeek: typeof req.body?.startDayOfWeek === 'number' ? req.body.startDayOfWeek : undefined,
        startMinute: typeof req.body?.startMinute === 'number' ? req.body.startMinute : undefined,
      });
      intel.programs = [...programs, ...intel.programs.filter((p) => p.planKind !== planKind)].slice(0, 120);
      await writeRadioIntelStore(intel);
      res.status(201).json({ programs, fallbackCount: programs.filter((p) => p.isFallback).length });
    } catch {
      res.status(500).json({ error: 'تولید جدول پخش هوشمند ناموفق بود.' });
    }
  });

  app.post('/api/admin/radio-intel/approvals/:id/decide', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const decision = req.body?.decision === 'approve' ? 'approve' : req.body?.decision === 'reject' ? 'reject' : null;
    if (!decision) return res.status(400).json({ error: 'تصمیم نامعتبر است.' });
    const note = String(req.body?.decisionNote || '').trim().slice(0, 400);
    const now = new Date().toISOString();
    try {
      const intel = await readRadioIntelStore();
      const aprv = intel.approvals.find((a) => a.id === req.params.id);
      if (!aprv) return res.status(404).json({ error: 'مورد تایید یافت نشد.' });

      if (decision === 'approve') {
        if (aprv.licenseStatus === 'blocked') {
          return res.status(400).json({ error: 'محتوای بدون مجوز معتبر یا مسدود‌شده اجازه انتشار ندارد.' });
        }
        if (aprv.qualityStatus === 'failed') {
          return res.status(400).json({ error: 'فایل صوتی که کنترل کیفیت را رد نکرده اجازه انتشار ندارد.' });
        }
      }

      aprv.status = decision === 'approve' ? 'approved' : 'rejected';
      aprv.decisionNote = note;
      aprv.decidedAt = now;

      if (aprv.targetType === 'script') {
        const scr = intel.scripts.find((s) => s.id === aprv.targetId);
        if (scr) {
          scr.status = decision === 'approve' ? 'approved' : 'rejected';
          scr.updatedAt = now;
        }
      } else if (aprv.targetType === 'content') {
        const cnt = intel.content.find((c) => c.id === aprv.targetId);
        if (cnt) {
          cnt.status = decision === 'approve' ? 'approved' : 'rejected';
          cnt.updatedAt = now;
        }
      }

      await writeRadioIntelStore(intel);
      res.json({ approval: aprv });
    } catch {
      res.status(500).json({ error: 'ثبت تصمیم تایید ناموفق بود.' });
    }
  });

  app.post('/api/admin/radio-intel/play-history', async (req, res) => {
    if (!(await isRequestAdmin(req))) return res.status(401).json({ error: 'دسترسی مدیریت تایید نشد.' });
    const itemRefId = String(req.body?.itemRefId || '').trim();
    const itemTitle = String(req.body?.itemTitle || '').trim().slice(0, 140);
    if (!itemRefId || !itemTitle) return res.status(400).json({ error: 'شناسه و عنوان برنامه الزامی است.' });
    try {
      const intel = await readRadioIntelStore();
      const entry: RadioIntelPlayHistory = {
        id: `rph_${crypto.randomUUID().slice(0, 10)}`,
        itemRefId,
        itemTitle,
        contentKind: req.body?.contentKind || 'educational',
        playedAt: new Date().toISOString(),
        durationSeconds: Math.max(0, Number(req.body?.durationSeconds) || 0),
      };
      intel.playHistory.unshift(entry);
      intel.playHistory = intel.playHistory.slice(0, 200);
      await writeRadioIntelStore(intel);
      res.status(201).json({ entry });
    } catch {
      res.status(500).json({ error: 'ثبت سابقه پخش ناموفق بود.' });
    }
  });

  // Isolated Stage 3/4 public read-only Persian Lexicon & Audio Bank API (/api/v1/lexicon/*)
  const isolatedLexiconEngine = createIsolatedLexiconEngine({ seedSampleFixtures: true });
  const isolatedControlCenterStore = createIsolatedControlCenterStore();
  const lexiconRateBuckets = new Map<string, { count: number; resetAt: number }>();
  const lexiconJsonLimitPerMinute = DEFAULT_LEXICON_API_POLICIES.public_readonly.requestsPerMinute;
  const lexiconAudioStreamLimitPerMinute = 60;
  app.use('/api/v1/lexicon', async (req, res, next) => {
    const now = Date.now();
    const isAudioStream = req.path.startsWith('/audio/') && req.path.endsWith('/stream');
    const maxPerMinute = isAudioStream ? lexiconAudioStreamLimitPerMinute : lexiconJsonLimitPerMinute;
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const bucketKey = `${isAudioStream ? 'aud' : 'api'}:${clientIp}`;
    const bucket = lexiconRateBuckets.get(bucketKey);
    let remaining = maxPerMinute - 1;
    let resetAt = now + 60_000;
    if (!bucket || now > bucket.resetAt) {
      lexiconRateBuckets.set(bucketKey, { count: 1, resetAt });
    } else {
      bucket.count += 1;
      resetAt = bucket.resetAt;
      remaining = Math.max(0, maxPerMinute - bucket.count);
      if (bucket.count > maxPerMinute) {
        res.setHeader('Retry-After', String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))));
        res.setHeader('X-RateLimit-Limit', String(maxPerMinute));
        res.setHeader('X-RateLimit-Remaining', '0');
        return res.status(429).json({
          apiVersion: 'v1',
          ok: false,
          data: null,
          error: 'تعداد درخواست‌ها بیش از حد مجاز است؛ لحظاتی بعد دوباره تلاش کنید.',
        });
      }
    }
    res.setHeader('X-RateLimit-Limit', String(maxPerMinute));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    if (lexiconRateBuckets.size > 500) {
      for (const [k, v] of lexiconRateBuckets.entries()) {
        if (now > v.resetAt) lexiconRateBuckets.delete(k);
      }
    }

    const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
    const protoRaw = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
    const proto = protoRaw === 'https' ? 'https' : 'http';
    const origin = `${proto}://${host}`;
    let fullUrl: URL;
    try {
      fullUrl = new URL(req.originalUrl, origin);
    } catch {
      return res.status(400).json({
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: 'نشانی درخواست نامعتبر است.',
      });
    }
    const radioPreviewResult = handleStage5RadioBridgePreview({
      url: fullUrl,
      method: req.method,
      lookupEntry: (slug, previewSamples) =>
        lookupLexiconBridgeEntry(isolatedLexiconEngine, slug, origin, previewSamples),
      controlCenter: isolatedControlCenterStore,
    });
    if (radioPreviewResult) {
      for (const [k, v] of Object.entries(radioPreviewResult.headers)) {
        res.setHeader(k, v);
      }
      if (radioPreviewResult.body === null) {
        return res.status(radioPreviewResult.status).end();
      }
      return res.status(radioPreviewResult.status).json(radioPreviewResult.body);
    }

    const dailyPlanResult = handleStage6DailyPlanPreview({
      url: fullUrl,
      method: req.method,
      controlCenter: isolatedControlCenterStore,
    });
    if (dailyPlanResult) {
      for (const [k, v] of Object.entries(dailyPlanResult.headers)) {
        res.setHeader(k, v);
      }
      if (dailyPlanResult.body === null) {
        return res.status(dailyPlanResult.status).end();
      }
      return res.status(dailyPlanResult.status).json(dailyPlanResult.body);
    }

    if (
      (fullUrl.pathname === '/api/v1/lexicon/radio-bridge/control-center' ||
        fullUrl.pathname.startsWith('/api/v1/lexicon/radio-bridge/control-center/')) &&
      req.method !== 'OPTIONS' &&
      !(await isRequestAdmin(req))
    ) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(401).json({ apiVersion: 'v1', ok: false, data: null, error: 'دسترسی مدیریت لازم است.' });
    }
    const verifiedAudio = isolatedLexiconEngine.getAudioBankSummary('verified_canonical');
    const sampleAudio = isolatedLexiconEngine.getAudioBankSummary('sample_fixture');
    const controlCenterResult = handleStage7ControlCenter({
      url: fullUrl,
      method: req.method,
      body: req.body,
      store: isolatedControlCenterStore,
      audioSummary: {
        totalAssets: verifiedAudio.totalAssets,
        humanRecordings: verifiedAudio.humanRecordingCount,
        aiGeneratedAssets: verifiedAudio.aiTtsCount,
        approvedPublicAssets: verifiedAudio.approvedCount,
        pendingReviewAssets: verifiedAudio.pendingCount,
        sampleFixtureAssets: sampleAudio.totalAssets,
        totalEstimatedCostUsd: 0,
      },
    });
    if (controlCenterResult) {
      for (const [k, v] of Object.entries(controlCenterResult.headers)) {
        res.setHeader(k, v);
      }
      if (controlCenterResult.body === null) {
        return res.status(controlCenterResult.status).end();
      }
      return res.status(controlCenterResult.status).json(controlCenterResult.body);
    }

    const result = handlePublicLexiconApiRequest({
      url: fullUrl,
      method: req.method,
      origin,
      engine: isolatedLexiconEngine,
      rangeHeader: req.get('range') || null,
    });
    if (!result) return next();
    for (const [k, v] of Object.entries(result.headers)) {
      res.setHeader(k, v);
    }
    if (result.body === null) {
      return res.status(result.status).end();
    }
    if (result.body instanceof Uint8Array) {
      return res.status(result.status).send(Buffer.from(result.body));
    }
    return res.status(result.status).json(result.body);
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Voice Coach Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
