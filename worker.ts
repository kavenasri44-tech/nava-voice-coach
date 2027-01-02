import { signRadioToken, verifyRadioToken } from "./shared/radioToken.ts";
import {
  constantTimeEqualStrings,
  hashAdminPassword,
  signAdminSessionToken,
  verifyAdminPasswordHash,
  verifyAdminSessionToken,
} from "./shared/adminToken.ts";
import {
  hashUserPassword,
  normalizeUserEmail,
  normalizeUserPhone,
  parseLoginIdentifier,
  signUserSessionToken,
  verifyUserPasswordHash,
  verifyUserSessionToken,
} from "./shared/userToken.ts";
import {
  buildPodcastRssXml,
  DEFAULT_PODCAST_OWNER_EMAIL,
  normalizeRssAudioMime,
} from "./shared/podcastRss.ts";
import {
  buildRobotsTxt,
  buildSitemapXml,
  canonicalAppPath,
  injectEpisodeSeo,
  injectNotFoundSeo,
  injectRouteSeo,
  isEpisodeIndexable,
  isKnownAppPath,
  runLiveSeoAudit,
  seoRouteFor,
  type SeoEpisodeLink,
} from "./shared/seo.ts";
import { isPublicCacheable, publicCacheControl } from "./shared/perfCache.ts";
import {
  accessLevelForCalendarChannel,
  agentForCalendarChannel,
  calendarStatusAfterTask,
  calendarTaskInstruction,
  emptyRunnerSummary,
  finalizeRunnerSummary,
  isCalendarDue,
  isCalendarStale,
  isDuplicateTelegramText,
  isQueuedTaskStale,
  isStaleTimestamp,
  isTaskDue,
  isTestOrDefaultTelegramText,
  parseRecentTelegramSends,
  readyNoticeForChannel,
  RecentTelegramSend,
  RUNNER_EXPIRED_NOTICE,
  RUNNER_MAX_CALENDAR_PER_RUN,
  RUNNER_MAX_TASKS_PER_RUN,
  RUNNER_MAX_TELEGRAM_SENDS_PER_RUN,
  telegramTextFingerprint,
  RunnerRunSummary,
} from "./shared/taskRunner.ts";
import {
  createIsolatedLexiconEngine,
  handlePublicLexiconApiRequest,
  lookupLexiconBridgeEntry,
} from "./shared/lexiconStore.ts";
import {
  DEFAULT_SITE_CONFIG,
  sanitizeSiteConfig,
  SiteConfig,
} from "./shared/siteConfig.ts";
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
  VERIFIED_POEM_BANK,
} from "./shared/adminAgent.ts";
import {
  AI_AGENTS,
  AiAccessLevel,
  AiAgentId,
  AiCalendarChannel,
  AiCalendarStatus,
  AiTaskStatus,
  buildIdempotencyKey,
  checkPersianSpellingBasics,
  checkPoemDuplicate,
  getAgentSpec,
  IntegrationStatus,
  planTasksFromCommandFallback,
  PoemLicenseStatus,
  computeContentHash,
  computeOpportunityScore,
  deriveReferralCode,
  getAmbassadorTier,
  GrowthAttributionRow,
  GrowthCampaignStatus,
  GrowthCostType,
  GrowthEventType,
  GrowthOpportunityCategory,
  GrowthOpportunityStatus,
  GrowthSocialChannel,
  OutreachConsentStatus,
  OutreachRole,
  OutreachStatus,
  sanitizeUtmValue,
  buildVoiceFallbackDomains,
  detectSensitiveVoiceIntent,
  VOICE_DOMAIN_META,
  VoiceActionType,
  VoiceAssistantName,
  VoiceCommanderState,
  VoiceDomainId,
  VoiceLanguage,
  VoicePendingConfirmation,
  VoiceProvidersStatus,
  VoiceSessionRecord,
  VoiceTurnRecord,
} from "./shared/aiManager.ts";
import { sanitizeAvatarId } from "./shared/avatars.ts";
import {
  generateRadioTtsSegmentMp3,
  parseTtsProgress,
  RadioTtsError,
  splitScriptForTts,
  TTS_SEGMENTS_PER_REQUEST,
  ttsScriptFingerprint,
  type TtsProductionProgress,
} from "./shared/radioTts.ts";
import {
  buildFallbackTelegramPost,
  buildTelegramDailyPrompt,
  finalizeTelegramPost,
  tehranDateKey,
  topicForDateKey,
} from "./shared/telegramDaily.ts";
import {
  BOT_COMMANDS,
  BOT_TOPICS,
  BotTopicId,
  channelPostButtons,
  ChatRateLimiter,
  dailyTopicMessage,
  handleTelegramUpdate,
  InlineKeyboard,
  SubscriberRecord,
  topicBroadcastKey,
} from "./shared/telegramBot.ts";
import { HAFEZ_FALS } from "./src/data/hafezData.ts";
import {
  buildContinuousRadioSchedule,
  canAiOverwriteScript,
  resolveJobScriptUpdate,
  buildDraftScriptPartPrompt,
  RADIO_SHOW_DURATION_TARGETS,
  buildNextWeekDraftPlan,
  AUDIO_PROCESSING_PRESETS,
  buildSmartRadioSchedule,
  buildWeeklyGrid,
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
  OFFICIAL_INSTAGRAM_HANDLE,
  OFFICIAL_INSTAGRAM_URL,
  RADIO_CATEGORIES,
  RadioAiAgentRole,
  RadioEpisode,
  RadioIntelContent,
  RadioIntelContentKind,
  RadioIntelLicenseType,
  RadioIntelRightStatus,
  RadioIntelScript,
  RadioJobStage,
  RadioLicenseScope,
  RadioSchedulePlanKind,
  RadioScheduleSlot,
  RadioShow,
  resolveCurrentSchedulePlayback,
  TALK_SHOW_FORMATS,
  createIsolatedControlCenterStore,
  handleStage5RadioBridgePreview,
  handleStage6DailyPlanPreview,
  handleStage7ControlCenter,
  YoutubePrivacyStatus,
} from "./shared/radio2.ts";
import {
  buildDailyConductor,
  conductorNow,
  tehranDateString,
  tehranSecondOfDay,
  type ConductorEpisodeInput,
  type ConductorTrackInput,
} from "./shared/radioConductor.ts";
import {
  COMMUNITY_D1_CHUNK_CHARS,
  COMMUNITY_MAX_AUDIO_BYTES,
  COMMUNITY_MAX_VIDEO_BYTES,
  CommunityMediaType,
  inferMediaExtension,
  normalizeCommunityMediaMime,
  parseByteRangeHeader,
  sanitizeCommunityCategory,
  sanitizeReportReason,
} from "./shared/community.ts";
import {
  applyStreakActivity,
  mergeGuestTrialIntoNewAccount,
  purchaseStreakFreeze,
  sanitizeStreakState,
  UserStreakState,
  XpActivityType,
} from "./shared/streak.ts";

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface R2ObjectBody {
  body: ReadableStream;
  httpMetadata?: { contentType?: string };
  arrayBuffer(): Promise<ArrayBuffer>;
}

interface R2Bucket {
  put(
    key: string,
    value: ArrayBuffer | Uint8Array,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectBody | null>;
  delete?(key: string): Promise<void>;
}

interface Env {
  GEMINI_API_KEY?: string;
  RADIO_ADMIN_PASSWORD?: string;
  RADIO_ADMIN_SESSION_SECRET?: string;
  USER_SESSION_SECRET?: string;
  MUSE_AGENT_TOKEN?: string;
  PODCAST_OWNER_EMAIL?: string;
  RADIO_DB?: D1Database;
  RADIO_AUDIO?: R2Bucket;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHANNEL_ID?: string;
  YOUTUBE_CLIENT_ID?: string;
  YOUTUBE_CLIENT_SECRET?: string;
  YOUTUBE_REFRESH_TOKEN?: string;
  INSTAGRAM_ACCESS_TOKEN?: string;
  INSTAGRAM_ACCOUNT_ID?: string;
  GSC_SITE_URL?: string;
  GSC_ACCESS_TOKEN?: string;
  TTS_API_URL?: string;
  TTS_API_KEY?: string;
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

interface GeminiRestResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

interface D1RadioTrackRow {
  id: string;
  performer_name: string;
  title: string;
  author: string;
  farsi_category: string;
  category?: string;
  score_overall: number;
  coach_feedback: string;
  duration_seconds: number;
  mime_type: string;
  storage_type: string;
  r2_key: string | null;
  byte_size?: number;
  likes: number;
  status?: string;
  user_id?: string;
  created_at: string;
}

interface D1UserRow {
  id: string;
  display_name: string;
  email: string | null;
  phone: string | null;
  password_hash: string;
  specialty: string;
  favorite_instrument: string;
  bio: string;
  avatar_id?: string;
  created_at: string;
  updated_at: string;
}

interface D1UserHistoryRow {
  id: string;
  user_id: string;
  date: string;
  title: string;
  category: string;
  score_overall: number;
  score_pitch: number;
  score_pacing: number;
  score_articulation: number;
  score_emotion: number;
  duration_seconds: number;
  radio_qualified: number;
  created_at: string;
}

const GEMINI_MODEL_CANDIDATES = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.5-flash",
  "gemini-4-hydrogen",
];

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

// Bump when the DDL below changes so existing databases re-run setup once.
/** All approved radio_tracks as conductor input (studio library + listener voices). */
async function loadConductorTracks(db: D1Database): Promise<ConductorTrackInput[]> {
  const res = await db
    .prepare(
      `SELECT id, performer_name, title, category, farsi_category, user_id, created_at, duration_seconds
       FROM radio_tracks WHERE status = 'approved' ORDER BY created_at DESC LIMIT 1000`
    )
    .all<Record<string, unknown>>()
    .catch(() => ({ results: [] as Record<string, unknown>[] }));
  return (res.results || []).map((t) => ({
    id: String(t.id),
    title: String(t.title || ""),
    performerName: String(t.performer_name || ""),
    category: String(t.category || ""),
    farsiCategory: String(t.farsi_category || ""),
    userId: String(t.user_id || ""),
    createdAt: String(t.created_at || ""),
    durationSeconds: Number(t.duration_seconds || 0),
    audioUrl: `/api/radio/audio/${String(t.id)}`,
  }));
}

function conductorEpisodesFrom(episodes: RadioEpisode[]): ConductorEpisodeInput[] {
  return episodes
    .filter((e) => e.status === "published" && e.audioUrl)
    .map((e) => ({
      id: e.id,
      title: e.title,
      showId: e.showId,
      showTitle: e.showTitle,
      hostName: e.hostName,
      categorySlug: e.categorySlug,
      durationSeconds: e.durationSeconds || 0,
      audioUrl: e.audioUrl,
    }));
}

const RADIO_SCHEMA_VERSION = "2026-12-26-radio-longform-tts";
let radioSchemaReady: Promise<void> | null = null;

async function ensureRadioSchema(db: D1Database) {
  // Memoized per isolate: schema setup is ~60 sequential D1 statements and
  // must not run on every request (it made public endpoints take ~10s).
  if (!radioSchemaReady) {
    radioSchemaReady = (async () => {
      try {
        const marker = await db
          .prepare(`SELECT value FROM admin_settings WHERE key = 'radio_schema_version'`)
          .first<{ value: string }>();
        if (marker?.value === RADIO_SCHEMA_VERSION) return;
      } catch {
        // admin_settings does not exist yet on a fresh database.
      }
      await runRadioSchemaSetup(db);
    })().catch((err) => {
      radioSchemaReady = null;
      throw err;
    });
  }
  return radioSchemaReady;
}

async function runRadioSchemaSetup(db: D1Database) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS radio_tracks (
        id TEXT PRIMARY KEY,
        performer_name TEXT NOT NULL,
        title TEXT NOT NULL,
        author TEXT NOT NULL,
        farsi_category TEXT NOT NULL,
        category TEXT DEFAULT '',
        score_overall INTEGER NOT NULL,
        coach_feedback TEXT NOT NULL,
        duration_seconds INTEGER NOT NULL,
        mime_type TEXT NOT NULL,
        storage_type TEXT NOT NULL,
        r2_key TEXT,
        likes INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'approved',
        created_at TEXT NOT NULL
      )`
    )
    .run();

  // Safe schema upgrades for existing tables created before moderation / instrument columns
  try {
    await db.prepare(`ALTER TABLE radio_tracks ADD COLUMN status TEXT NOT NULL DEFAULT 'approved'`).run();
  } catch {
    // Column already exists
  }
  try {
    await db.prepare(`ALTER TABLE radio_tracks ADD COLUMN category TEXT DEFAULT ''`).run();
  } catch {
    // Column already exists
  }
  try {
    await db.prepare(`ALTER TABLE radio_tracks ADD COLUMN user_id TEXT DEFAULT ''`).run();
  } catch {
    // Column already exists
  }
  try {
    await db.prepare(`ALTER TABLE radio_tracks ADD COLUMN byte_size INTEGER DEFAULT 0`).run();
  } catch {
    // Column already exists
  }

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS radio_audio_chunks (
        track_id TEXT NOT NULL,
        chunk_index INTEGER NOT NULL,
        chunk_data TEXT NOT NULL,
        PRIMARY KEY (track_id, chunk_index)
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS admin_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        display_name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        password_hash TEXT NOT NULL,
        specialty TEXT NOT NULL DEFAULT 'all',
        favorite_instrument TEXT NOT NULL DEFAULT '',
        bio TEXT NOT NULL DEFAULT '',
        avatar_id TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  try {
    await db
      .prepare(`ALTER TABLE users ADD COLUMN avatar_id TEXT NOT NULL DEFAULT ''`)
      .run();
  } catch {
    // Column already exists on migrated databases
  }

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS user_practice_history (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        date TEXT NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        score_overall INTEGER NOT NULL,
        score_pitch INTEGER NOT NULL,
        score_pacing INTEGER NOT NULL,
        score_articulation INTEGER NOT NULL,
        score_emotion INTEGER NOT NULL,
        duration_seconds INTEGER NOT NULL,
        radio_qualified INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS user_streaks (
        user_id TEXT PRIMARY KEY,
        state_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS community_posts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        caption TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT 'singing',
        media_type TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        storage_type TEXT NOT NULL,
        r2_key TEXT,
        byte_size INTEGER NOT NULL DEFAULT 0,
        duration_seconds INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'published',
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS community_media_chunks (
        post_id TEXT NOT NULL,
        chunk_index INTEGER NOT NULL,
        chunk_data TEXT NOT NULL,
        PRIMARY KEY (post_id, chunk_index)
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS community_likes (
        post_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (post_id, user_id)
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS community_comments (
        id TEXT PRIMARY KEY,
        post_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        text TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS community_follows (
        follower_id TEXT NOT NULL,
        following_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (follower_id, following_id)
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS community_reports (
        id TEXT PRIMARY KEY,
        post_id TEXT NOT NULL,
        reporter_user_id TEXT NOT NULL,
        reason TEXT NOT NULL,
        details TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'open',
        created_at TEXT NOT NULL
      )`
    )
    .run();

  // ======================== NAVA RADIO 2.0 SCHEMA ========================
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS podcast_categories (
        slug TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS radio_shows (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        subtitle TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        host_name TEXT NOT NULL DEFAULT '',
        host_persona TEXT NOT NULL DEFAULT '',
        category_slug TEXT NOT NULL DEFAULT 'stories',
        category_label TEXT NOT NULL DEFAULT '',
        schedule_label TEXT NOT NULL DEFAULT '',
        cover_tone TEXT NOT NULL DEFAULT '',
        youtube_playlist_id TEXT NOT NULL DEFAULT '',
        is_active INTEGER NOT NULL DEFAULT 1,
        is_future_slot INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS media_licenses (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        source_name TEXT NOT NULL DEFAULT '',
        source_url TEXT NOT NULL DEFAULT '',
        scope TEXT NOT NULL DEFAULT 'pending_review',
        site_allowed INTEGER NOT NULL DEFAULT 0,
        youtube_allowed INTEGER NOT NULL DEFAULT 0,
        ai_generated INTEGER NOT NULL DEFAULT 0,
        attribution_text TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS radio_episodes (
        id TEXT PRIMARY KEY,
        show_id TEXT NOT NULL,
        episode_number INTEGER NOT NULL DEFAULT 1,
        title TEXT NOT NULL,
        summary TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        transcript TEXT NOT NULL DEFAULT '',
        host_name TEXT NOT NULL DEFAULT '',
        category_slug TEXT NOT NULL DEFAULT 'stories',
        category_label TEXT NOT NULL DEFAULT '',
        duration_seconds INTEGER NOT NULL DEFAULT 0,
        storage_type TEXT NOT NULL DEFAULT 'none',
        r2_key TEXT,
        mime_type TEXT NOT NULL DEFAULT 'audio/mpeg',
        byte_size INTEGER NOT NULL DEFAULT 0,
        cover_tone TEXT NOT NULL DEFAULT '',
        tags_json TEXT NOT NULL DEFAULT '[]',
        chapters_json TEXT NOT NULL DEFAULT '[]',
        poll_question TEXT NOT NULL DEFAULT '',
        poll_options_json TEXT NOT NULL DEFAULT '[]',
        sources_json TEXT NOT NULL DEFAULT '[]',
        license_id TEXT,
        ai_disclosure_required INTEGER NOT NULL DEFAULT 1,
        plays_count INTEGER NOT NULL DEFAULT 0,
        likes_count INTEGER NOT NULL DEFAULT 0,
        bookmarks_count INTEGER NOT NULL DEFAULT 0,
        comments_count INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'published',
        published_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS radio_episode_chunks (
        episode_id TEXT NOT NULL,
        chunk_index INTEGER NOT NULL,
        data_base64 TEXT NOT NULL,
        PRIMARY KEY (episode_id, chunk_index)
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS radio_schedule (
        id TEXT PRIMARY KEY,
        show_id TEXT NOT NULL,
        episode_id TEXT,
        day_of_week INTEGER NOT NULL DEFAULT 0,
        start_minute INTEGER NOT NULL DEFAULT 480,
        duration_minutes INTEGER NOT NULL DEFAULT 30,
        is_live INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS radio_play_history (
        id TEXT PRIMARY KEY,
        episode_id TEXT NOT NULL,
        user_id TEXT,
        listener_key TEXT NOT NULL DEFAULT '',
        seconds_listened INTEGER NOT NULL DEFAULT 0,
        duration_seconds INTEGER NOT NULL DEFAULT 0,
        completed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS podcast_likes (
        episode_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (episode_id, user_id)
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS podcast_bookmarks (
        episode_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (episode_id, user_id)
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS podcast_comments (
        id TEXT PRIMARY KEY,
        episode_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        text TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS podcast_poll_votes (
        episode_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        option_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (episode_id, user_id)
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS radio_suggestions (
        id TEXT PRIMARY KEY,
        show_id TEXT,
        kind TEXT NOT NULL DEFAULT 'topic',
        sender_name TEXT NOT NULL DEFAULT '',
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'new',
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS content_jobs (
        id TEXT PRIMARY KEY,
        show_id TEXT NOT NULL,
        title TEXT NOT NULL,
        topic TEXT NOT NULL DEFAULT '',
        target_audience TEXT NOT NULL DEFAULT 'علاقه‌مندان موسیقی و صدا',
        stage TEXT NOT NULL DEFAULT 'draft',
        editor_notes TEXT NOT NULL DEFAULT '',
        research_summary TEXT NOT NULL DEFAULT '',
        script_text TEXT NOT NULL DEFAULT '',
        script_manual INTEGER NOT NULL DEFAULT 0,
        presenter_name TEXT NOT NULL DEFAULT '',
        tts_progress_json TEXT,
        music_expert_notes TEXT NOT NULL DEFAULT '',
        presenter_notes TEXT NOT NULL DEFAULT '',
        presenter_dual_host INTEGER NOT NULL DEFAULT 0,
        producer_notes TEXT NOT NULL DEFAULT '',
        publisher_title TEXT NOT NULL DEFAULT '',
        publisher_description TEXT NOT NULL DEFAULT '',
        publisher_tags_json TEXT NOT NULL DEFAULT '[]',
        short_clips_json TEXT NOT NULL DEFAULT '[]',
        has_uncertain_facts INTEGER NOT NULL DEFAULT 0,
        storage_type TEXT NOT NULL DEFAULT 'none',
        r2_key TEXT,
        audio_mime_type TEXT,
        audio_byte_size INTEGER NOT NULL DEFAULT 0,
        duration_seconds INTEGER NOT NULL DEFAULT 0,
        license_id TEXT,
        published_episode_id TEXT,
        ai_disclosure_required INTEGER NOT NULL DEFAULT 1,
        last_error TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  for (const col of [
    "script_manual INTEGER NOT NULL DEFAULT 0",
    "presenter_name TEXT NOT NULL DEFAULT ''",
    "tts_progress_json TEXT",
  ]) {
    try {
      await db.prepare(`ALTER TABLE content_jobs ADD COLUMN ${col}`).run();
    } catch {
      // Column already exists on migrated databases
    }
  }

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS telegram_subscribers (
        chat_id TEXT PRIMARY KEY,
        topics_json TEXT NOT NULL DEFAULT '[]',
        referrer_id TEXT,
        active INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS content_sources (
        id TEXT PRIMARY KEY,
        job_id TEXT NOT NULL,
        title TEXT NOT NULL,
        url TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '',
        verified INTEGER NOT NULL DEFAULT 0,
        is_uncertain INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS content_assets (
        id TEXT PRIMARY KEY,
        job_id TEXT NOT NULL,
        asset_type TEXT NOT NULL,
        storage_type TEXT NOT NULL DEFAULT 'none',
        r2_key TEXT,
        mime_type TEXT NOT NULL DEFAULT '',
        byte_size INTEGER NOT NULL DEFAULT 0,
        license_id TEXT,
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS content_approvals (
        id TEXT PRIMARY KEY,
        job_id TEXT NOT NULL,
        action TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS youtube_publications (
        id TEXT PRIMARY KEY,
        episode_id TEXT,
        job_id TEXT,
        show_id TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        tags_json TEXT NOT NULL DEFAULT '[]',
        playlist_id TEXT NOT NULL DEFAULT '',
        privacy_status TEXT NOT NULL DEFAULT 'private',
        scheduled_for TEXT,
        status TEXT NOT NULL DEFAULT 'ready',
        youtube_video_id TEXT,
        youtube_url TEXT,
        srt_captions TEXT NOT NULL DEFAULT '',
        ai_disclosure_text TEXT NOT NULL DEFAULT '',
        last_error TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  // Helpful indexes (idempotent)
  const indexes = [
    `CREATE INDEX IF NOT EXISTS idx_radio_episodes_show_status ON radio_episodes (show_id, status, published_at)`,
    `CREATE INDEX IF NOT EXISTS idx_radio_schedule_active ON radio_schedule (is_active, day_of_week, start_minute)`,
    `CREATE INDEX IF NOT EXISTS idx_radio_play_history_ep ON radio_play_history (episode_id, created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_content_jobs_stage ON content_jobs (stage, updated_at)`,
    `CREATE INDEX IF NOT EXISTS idx_content_sources_job ON content_sources (job_id)`,
    `CREATE INDEX IF NOT EXISTS idx_youtube_pub_status ON youtube_publications (status, updated_at)`,
    `CREATE INDEX IF NOT EXISTS idx_radio_tracks_status_created ON radio_tracks (status, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_radio_episodes_status_published ON radio_episodes (status, published_at DESC)`,
  ];
  for (const sql of indexes) {
    await db.prepare(sql).run().catch(() => {});
  }

  // Seed categories & initial 8 Radio Shows safely (INSERT OR IGNORE keeps edits intact)
  const nowIso = new Date().toISOString();
  for (let i = 0; i < RADIO_CATEGORIES.length; i += 1) {
    const cat = RADIO_CATEGORIES[i];
    await db
      .prepare(`INSERT OR IGNORE INTO podcast_categories (slug, label, sort_order) VALUES (?, ?, ?)`)
      .bind(cat.slug, cat.label, i)
      .run();
  }
  for (const show of INITIAL_RADIO_SHOWS) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO radio_shows (
          id, slug, title, subtitle, description, host_name, host_persona,
          category_slug, category_label, schedule_label, cover_tone,
          youtube_playlist_id, is_active, is_future_slot, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?)`
      )
      .bind(
        show.id,
        show.slug,
        show.title,
        show.subtitle,
        show.description,
        show.hostName,
        show.hostPersona,
        show.categorySlug,
        show.categoryLabel,
        show.scheduleLabel,
        show.coverTone,
        show.isActive ? 1 : 0,
        show.isFutureSlot ? 1 : 0,
        show.sortOrder,
        nowIso,
        nowIso
      )
      .run();
  }

  // Nava AI Manager — additive D1 migrations
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS ai_manager_tasks (
        id TEXT PRIMARY KEY,
        agent_id TEXT NOT NULL,
        title TEXT NOT NULL,
        instruction TEXT NOT NULL,
        source_command TEXT NOT NULL DEFAULT '',
        idempotency_key TEXT NOT NULL,
        access_level INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'queued',
        attempts INTEGER NOT NULL DEFAULT 0,
        max_attempts INTEGER NOT NULL DEFAULT 3,
        output_text TEXT NOT NULL DEFAULT '',
        output_summary TEXT NOT NULL DEFAULT '',
        error_message TEXT,
        scheduled_for TEXT,
        approval_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS ai_manager_approvals (
        id TEXT PRIMARY KEY,
        task_id TEXT,
        target_kind TEXT,
        target_id TEXT,
        agent_id TEXT NOT NULL,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        payload_preview TEXT NOT NULL DEFAULT '',
        access_level INTEGER NOT NULL DEFAULT 2,
        status TEXT NOT NULL DEFAULT 'pending',
        decision_note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        decided_at TEXT
      )`
    )
    .run();
  for (const col of ["target_kind TEXT", "target_id TEXT"]) {
    try {
      await db.prepare(`ALTER TABLE ai_manager_approvals ADD COLUMN ${col}`).run();
    } catch {
      // Column already exists on migrated databases
    }
  }

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS ai_manager_logs (
        id TEXT PRIMARY KEY,
        actor TEXT NOT NULL,
        agent_id TEXT NOT NULL,
        action TEXT NOT NULL,
        level INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'info',
        details TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS ai_manager_calendar (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        channel TEXT NOT NULL DEFAULT 'site',
        scheduled_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'planned',
        task_id TEXT,
        summary TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS ai_manager_chat (
        id TEXT PRIMARY KEY,
        role TEXT NOT NULL,
        text TEXT NOT NULL,
        created_task_ids_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS ai_manager_poems (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        poet TEXT NOT NULL,
        era TEXT NOT NULL DEFAULT '',
        style TEXT NOT NULL DEFAULT '',
        topic TEXT NOT NULL DEFAULT '',
        text TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT '',
        license_status TEXT NOT NULL DEFAULT 'pending_review',
        duplicate_warning TEXT,
        spelling_notes_json TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'proposed',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  // Nava Growth Engine — additive D1 migrations
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS growth_campaigns (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, channel TEXT NOT NULL, objective TEXT NOT NULL,
      utm_campaign TEXT NOT NULL, budget_limit_tomans INTEGER NOT NULL DEFAULT 0, spent_tomans INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'draft', approval_required INTEGER NOT NULL DEFAULT 0, notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    )`
  ).run();
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS growth_opportunities (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, source_url TEXT NOT NULL, category TEXT NOT NULL,
      audience_fit INTEGER NOT NULL DEFAULT 7, authority INTEGER NOT NULL DEFAULT 6, cost_type TEXT NOT NULL DEFAULT 'free',
      estimated_reach INTEGER NOT NULL DEFAULT 6, score INTEGER NOT NULL DEFAULT 60, tailored_pitch TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'discovered', result_note TEXT NOT NULL DEFAULT '', anti_spam_checked INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    )`
  ).run();
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS growth_outreach (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL, public_contact_channel TEXT NOT NULL,
      contact_handle_or_url TEXT NOT NULL, audience_note TEXT NOT NULL DEFAULT '', tailored_message TEXT NOT NULL DEFAULT '',
      consent_status TEXT NOT NULL DEFAULT 'pending', status TEXT NOT NULL DEFAULT 'identified',
      follow_up_date TEXT, last_outcome TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    )`
  ).run();
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS growth_social_drafts (
      id TEXT PRIMARY KEY, source_kind TEXT NOT NULL, source_title TEXT NOT NULL, channel TEXT NOT NULL,
      title TEXT NOT NULL, caption TEXT NOT NULL, hashtags_json TEXT NOT NULL DEFAULT '[]',
      thumbnail_hint TEXT NOT NULL DEFAULT '', content_hash TEXT NOT NULL, scheduled_date TEXT,
      status TEXT NOT NULL DEFAULT 'awaiting_approval', duplicate_warning TEXT, created_at TEXT NOT NULL
    )`
  ).run();
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS growth_referrals (
      id TEXT PRIMARY KEY, referrer_user_id TEXT NOT NULL, referrer_code TEXT NOT NULL, referred_user_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'registered', fraud_reason TEXT, points_awarded INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
    )`
  ).run();
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS growth_events (
      id TEXT PRIMARY KEY, event_type TEXT NOT NULL, utm_source TEXT NOT NULL DEFAULT 'direct',
      utm_medium TEXT NOT NULL DEFAULT 'none', utm_campaign TEXT NOT NULL DEFAULT 'organic',
      referral_code TEXT NOT NULL DEFAULT '', path TEXT NOT NULL DEFAULT '/', user_id TEXT, created_at TEXT NOT NULL
    )`
  ).run();
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS growth_reports (
      id TEXT PRIMARY KEY, period TEXT NOT NULL, headline TEXT NOT NULL, summary TEXT NOT NULL,
      next_actions_json TEXT NOT NULL DEFAULT '[]', metrics_snapshot_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL
    )`
  ).run();

  // Sample discovery opportunities are not real data; remove any seeded rows.
  await db.prepare(`DELETE FROM growth_opportunities WHERE id LIKE 'opp_seed_%'`).run();
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS voice_sessions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'fa-IR',
      context_summary TEXT NOT NULL DEFAULT '',
      active_domain TEXT,
      referenced_task_id TEXT,
      turns_json TEXT NOT NULL DEFAULT '[]',
      confirmations_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`
  ).run();

  await db
    .prepare(
      `INSERT INTO admin_settings (key, value, updated_at) VALUES ('radio_schema_version', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    )
    .bind(RADIO_SCHEMA_VERSION, new Date().toISOString())
    .run();
  // Nava Radio Intelligence — additive D1 tables
  const intelTables = [
    `CREATE TABLE IF NOT EXISTS radio_sources (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, url TEXT NOT NULL, kind TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '', requires_per_file_check INTEGER NOT NULL DEFAULT 1,
      verified_status TEXT NOT NULL DEFAULT 'cataloged', notes TEXT NOT NULL DEFAULT '',
      last_checked_at TEXT, created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS radio_content (
      id TEXT PRIMARY KEY, source_id TEXT, license_id TEXT, title TEXT NOT NULL, kind TEXT NOT NULL,
      topic TEXT NOT NULL DEFAULT '', creator_name TEXT NOT NULL DEFAULT '', contact_page_url TEXT NOT NULL DEFAULT '',
      audio_url TEXT, processed_audio_url TEXT, mime_type TEXT NOT NULL DEFAULT 'audio/wav',
      duration_seconds INTEGER NOT NULL DEFAULT 0, summary TEXT NOT NULL DEFAULT '',
      sources_cited_json TEXT NOT NULL DEFAULT '[]', is_teacher_submission INTEGER NOT NULL DEFAULT 0,
      permission_requested INTEGER NOT NULL DEFAULT 0, permission_granted INTEGER NOT NULL DEFAULT 0,
      permission_note TEXT NOT NULL DEFAULT '', quality_status TEXT NOT NULL DEFAULT 'unchecked',
      status TEXT NOT NULL DEFAULT 'review_required', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS radio_licenses (
      id TEXT PRIMARY KEY, content_id TEXT, work_title TEXT NOT NULL, composer TEXT NOT NULL DEFAULT '',
      lyricist TEXT NOT NULL DEFAULT '', performer TEXT NOT NULL DEFAULT '', release_year TEXT NOT NULL DEFAULT '',
      recording_year TEXT NOT NULL DEFAULT '', rights_holder TEXT NOT NULL DEFAULT '',
      license_type TEXT NOT NULL DEFAULT 'unknown', composition_rights TEXT NOT NULL DEFAULT 'unknown',
      lyrics_rights TEXT NOT NULL DEFAULT 'unknown', performance_rights TEXT NOT NULL DEFAULT 'unknown',
      recording_rights TEXT NOT NULL DEFAULT 'unknown', public_domain_work INTEGER NOT NULL DEFAULT 0,
      public_domain_recording INTEGER NOT NULL DEFAULT 0, streaming_allowed INTEGER NOT NULL DEFAULT 1,
      commercial_use_allowed INTEGER NOT NULL DEFAULT 0, editing_allowed INTEGER NOT NULL DEFAULT 0,
      podcast_allowed INTEGER NOT NULL DEFAULT 0, attribution_required INTEGER NOT NULL DEFAULT 1,
      attribution_text TEXT NOT NULL DEFAULT '', source_url TEXT NOT NULL DEFAULT '',
      geo_restrictions TEXT NOT NULL DEFAULT '', expires_at TEXT, permission_documented INTEGER NOT NULL DEFAULT 0,
      permission_granted_at TEXT, permission_notes TEXT NOT NULL DEFAULT '',
      compliance_status TEXT NOT NULL DEFAULT 'blocked', compliance_warnings_json TEXT NOT NULL DEFAULT '[]',
      compliance_blockers_json TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS radio_speakers (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, role_title TEXT NOT NULL DEFAULT '', tone TEXT NOT NULL DEFAULT '',
      gemini_voice TEXT NOT NULL DEFAULT 'Kore', bio TEXT NOT NULL DEFAULT '',
      is_fictional_ai_persona INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS radio_scripts (
      id TEXT PRIMARY KEY, mode TEXT NOT NULL, topic_id TEXT NOT NULL, format_id TEXT NOT NULL,
      title TEXT NOT NULL, speakers_json TEXT NOT NULL DEFAULT '[]', outline TEXT NOT NULL DEFAULT '',
      script_text TEXT NOT NULL DEFAULT '', research_notes TEXT NOT NULL DEFAULT '',
      sources_cited_json TEXT NOT NULL DEFAULT '[]', uncertain_claims_json TEXT NOT NULL DEFAULT '[]',
      cover_prompt TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '',
      audio_url TEXT, duration_seconds INTEGER NOT NULL DEFAULT 0, quality_check_id TEXT,
      approval_id TEXT, status TEXT NOT NULL DEFAULT 'script_ready', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS radio_quality_checks (
      id TEXT PRIMARY KEY, target_type TEXT NOT NULL, target_id TEXT NOT NULL, target_title TEXT NOT NULL,
      preset_id TEXT NOT NULL, duration_seconds REAL NOT NULL DEFAULT 0, sample_rate INTEGER NOT NULL DEFAULT 0,
      channels INTEGER NOT NULL DEFAULT 0, rms_db REAL NOT NULL DEFAULT -96, peak_db REAL NOT NULL DEFAULT -96,
      noise_floor_db REAL NOT NULL DEFAULT -96, estimated_snr_db REAL NOT NULL DEFAULT 0,
      clipping_ratio_pct REAL NOT NULL DEFAULT 0, silence_ratio_pct REAL NOT NULL DEFAULT 100,
      passed INTEGER NOT NULL DEFAULT 0, issues_json TEXT NOT NULL DEFAULT '[]',
      recommendations_json TEXT NOT NULL DEFAULT '[]', checked_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS radio_programs (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, plan_kind TEXT NOT NULL, daypart TEXT NOT NULL,
      day_of_week INTEGER NOT NULL, start_minute INTEGER NOT NULL, duration_minutes INTEGER NOT NULL,
      content_kind TEXT NOT NULL, item_ref_id TEXT, item_title TEXT NOT NULL,
      is_fallback INTEGER NOT NULL DEFAULT 0, license_verified INTEGER NOT NULL DEFAULT 0,
      quality_verified INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS radio_intel_play_history (
      id TEXT PRIMARY KEY, item_ref_id TEXT NOT NULL, item_title TEXT NOT NULL,
      content_kind TEXT NOT NULL, played_at TEXT NOT NULL, duration_seconds INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS radio_approvals (
      id TEXT PRIMARY KEY, target_type TEXT NOT NULL, target_id TEXT NOT NULL, title TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '', license_status TEXT NOT NULL DEFAULT 'blocked',
      quality_status TEXT NOT NULL DEFAULT 'unchecked', status TEXT NOT NULL DEFAULT 'pending',
      decision_note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, decided_at TEXT
    )`,
  ];
  for (const sql of intelTables) {
    await db.prepare(sql).run();
  }
  for (const s of INITIAL_ARCHIVE_SOURCES) {
    await db.prepare(
      `INSERT OR IGNORE INTO radio_sources (id, name, url, kind, description, requires_per_file_check, verified_status, notes, created_at)
       VALUES (?, ?, ?, ?, ?, 1, 'cataloged', ?, ?)`
    ).bind(s.id, s.name, s.url, s.kind, s.description, s.notes, nowIso).run();
  }
  for (const sp of DEFAULT_RADIO_SPEAKERS) {
    await db.prepare(
      `INSERT OR IGNORE INTO radio_speakers (id, name, role_title, tone, gemini_voice, bio, is_fictional_ai_persona, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
    ).bind(sp.id, sp.name, sp.roleTitle, sp.tone, sp.geminiVoice, sp.bio, nowIso).run();
  }
}

async function readWorkerUserStreak(db: D1Database | undefined, userId: string): Promise<UserStreakState> {
  if (!db) return sanitizeStreakState(null);
  const row = await db
    .prepare(`SELECT state_json FROM user_streaks WHERE user_id = ?`)
    .bind(userId)
    .first<{ state_json: string }>();
  if (!row?.state_json) return sanitizeStreakState(null);
  try {
    return sanitizeStreakState(JSON.parse(row.state_json));
  } catch {
    return sanitizeStreakState(null);
  }
}

async function writeWorkerUserStreak(db: D1Database, userId: string, state: UserStreakState): Promise<void> {
  await db
    .prepare(
      `INSERT OR REPLACE INTO user_streaks (user_id, state_json, updated_at) VALUES (?, ?, ?)`
    )
    .bind(userId, JSON.stringify(state), new Date().toISOString())
    .run();
}

function getEnvAdminPassword(env: Env): string {
  return (env.RADIO_ADMIN_PASSWORD || "").trim();
}

function getAdminSessionSecret(env: Env): string {
  return (env.RADIO_ADMIN_SESSION_SECRET || env.GEMINI_API_KEY || "").trim();
}

function getUserSessionSecret(env: Env): string {
  return (env.USER_SESSION_SECRET || env.RADIO_ADMIN_SESSION_SECRET || env.GEMINI_API_KEY || "").trim();
}

function sanitizeSpecialty(raw: unknown): "all" | "singing" | "voiceover" | "instrument" {
  return raw === "singing" || raw === "voiceover" || raw === "instrument" ? raw : "all";
}

function toPublicWorkerUser(row: D1UserRow) {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email || null,
    phone: row.phone || null,
    specialty: sanitizeSpecialty(row.specialty),
    favoriteInstrument: row.favorite_instrument || "",
    bio: row.bio || "",
    avatarId: sanitizeAvatarId(row.avatar_id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapWorkerHistoryRow(row: D1UserHistoryRow) {
  return {
    id: row.id,
    date: row.date,
    title: row.title,
    category:
      row.category === "singing" || row.category === "dialogue" || row.category === "instrument"
        ? row.category
        : "voiceover",
    score_overall: row.score_overall,
    score_pitch: row.score_pitch,
    score_pacing: row.score_pacing,
    score_articulation: row.score_articulation,
    score_emotion: row.score_emotion,
    durationSeconds: row.duration_seconds,
    radioQualified: Boolean(row.radio_qualified),
  };
}

function extractBearerToken(request: Request): string {
  const authHeader = request.headers.get("Authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

async function isRequestAdmin(request: Request, env: Env): Promise<boolean> {
  const secret = getAdminSessionSecret(env);
  if (!secret) return false;
  const token = extractBearerToken(request);
  if (!token) return false;
  return verifyAdminSessionToken(token, secret);
}

function timingSafeEqualText(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  let diff = ab.length ^ bb.length;
  const len = Math.max(ab.length, bb.length);
  for (let i = 0; i < len; i++) diff |= (ab[i % Math.max(ab.length, 1)] || 0) ^ (bb[i % Math.max(bb.length, 1)] || 0);
  return diff === 0;
}

// Scoped machine access for Muse, the external scheduler/orchestrator for the
// central AI commander. This token is deliberately NOT an admin session: it can
// read the queue/calendar/approvals, create tasks, run tasks (level >= 2 output
// still lands in the approval queue) and add calendar entries. It can never
// approve/reject, cancel, delete, publish, or touch level-3 work.
function isRequestMuseAgent(request: Request, env: Env): boolean {
  const expected = (env.MUSE_AGENT_TOKEN || "").trim();
  if (expected.length < 32) return false;
  const token = extractBearerToken(request);
  return token.length >= 32 && timingSafeEqualText(token, expected);
}


interface TelegramApiResult {
  ok: boolean;
  messageId: number | null;
  description: string;
}

// Parse a Telegram Bot API response without ever leaking the bot token:
// the description is scrubbed of the token (and any bot<token> URL fragment)
// before it reaches logs or API responses.
async function readTelegramResult(res: Response, botToken: string): Promise<TelegramApiResult> {
  let payload: { ok?: boolean; description?: string; result?: { message_id?: number } } = {};
  try {
    payload = (await res.json()) as typeof payload;
  } catch {
    // Non-JSON response; fall through with status-based description.
  }
  const rawDescription = typeof payload.description === "string" ? payload.description : "";
  const description = rawDescription
    .split(botToken).join("[redacted]")
    .replace(/bot\d+:[A-Za-z0-9_-]+/g, "bot[redacted]")
    .slice(0, 300);
  return {
    ok: res.ok && payload.ok !== false,
    messageId: typeof payload.result?.message_id === "number" ? payload.result.message_id : null,
    description,
  };
}

async function isRequestAdminOrMuseAgent(request: Request, env: Env): Promise<boolean> {
  return isRequestMuseAgent(request, env) || (await isRequestAdmin(request, env));
}

async function getRequestUserId(request: Request, env: Env): Promise<string | null> {
  const secret = getUserSessionSecret(env);
  if (!secret) return null;
  const token = extractBearerToken(request);
  if (!token) return null;
  const verified = await verifyUserSessionToken(token, secret);
  return verified?.userId || null;
}

async function getStoredAdminHash(db: D1Database): Promise<string | null> {
  const row = await db
    .prepare(`SELECT value FROM admin_settings WHERE key = 'admin_password_hash'`)
    .first<{ value: string }>();
  return row?.value || null;
}

async function readWorkerSiteConfig(db?: D1Database): Promise<SiteConfig> {
  if (!db) return { ...DEFAULT_SITE_CONFIG };
  try {
    const row = await db
      .prepare(`SELECT value FROM admin_settings WHERE key = 'site_config'`)
      .first<{ value: string }>();
    if (!row?.value) return { ...DEFAULT_SITE_CONFIG };
    return sanitizeSiteConfig(JSON.parse(row.value), DEFAULT_SITE_CONFIG);
  } catch {
    return { ...DEFAULT_SITE_CONFIG };
  }
}

async function readWorkerAgentState(db?: D1Database): Promise<AdminAgentState> {
  if (!db) return { ...EMPTY_AGENT_STATE, reviews: {} };
  try {
    const row = await db
      .prepare(`SELECT value FROM admin_settings WHERE key = 'agent_state'`)
      .first<{ value: string }>();
    if (!row?.value) return { ...EMPTY_AGENT_STATE, reviews: {} };
    return sanitizeAdminAgentState(JSON.parse(row.value));
  } catch {
    return { ...EMPTY_AGENT_STATE, reviews: {} };
  }
}

async function writeWorkerAgentState(db: D1Database, state: AdminAgentState) {
  await db
    .prepare(`INSERT OR REPLACE INTO admin_settings (key, value, updated_at) VALUES ('agent_state', ?, ?)`)
    .bind(JSON.stringify(state), new Date().toISOString())
    .run();
}

async function readWorkerWeeklyContent(db?: D1Database): Promise<WeeklyContentBundle | null> {
  if (!db) return null;
  try {
    const row = await db
      .prepare(`SELECT value FROM admin_settings WHERE key = 'active_weekly_content'`)
      .first<{ value: string }>();
    if (!row?.value) return null;
    return sanitizeWeeklyBundle(JSON.parse(row.value));
  } catch {
    return null;
  }
}

async function callGeminiRest(
  apiKey: string,
  payload: Record<string, unknown>,
  timeoutMs = 15000
): Promise<{ ok: true; text: string; model: string } | { ok: false; status: number; detail: string }> {
  let lastStatus = 500;
  let lastDetail = "Unknown upstream error";

  for (const model of GEMINI_MODEL_CANDIDATES) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey.trim(),
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
      });

      const data = (await res.json().catch(() => ({}))) as GeminiRestResponse;

      if (res.ok) {
        const text =
          data.candidates?.[0]?.content?.parts
            ?.map((part) => part.text ?? "")
            .join("") ?? "";
        if (!text) {
          lastStatus = 502;
          lastDetail = "پاسخ خالی از مدل دریافت شد.";
          continue;
        }
        return { ok: true, text, model };
      }

      lastStatus = res.status;
      lastDetail = data.error?.message || `HTTP ${res.status}`;

      const shouldFallback =
        res.status === 404 || res.status === 429 || res.status === 500 || res.status === 503;
      if (!shouldFallback) {
        return { ok: false, status: res.status, detail: lastDetail };
      }
    } catch (err) {
      lastStatus = 504;
      lastDetail = err instanceof Error ? err.message : String(err);
      continue;
    }
  }

  return { ok: false, status: lastStatus, detail: lastDetail };
}

export interface DailyTelegramResult {
  ok: boolean;
  skipped?: boolean;
  dateKey: string;
  topicId: string;
  source: string;
  messageId: number | null;
  usedFallback: boolean;
  error?: string;
}

async function logDailyTelegram(env: Env, status: string, details: string) {
  if (!env.RADIO_DB) return;
  try {
    await env.RADIO_DB.prepare(
      `INSERT INTO ai_manager_logs (id, actor, agent_id, action, level, status, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        "system",
        "telegram",
        "انتشار روزانه تلگرام",
        2,
        status,
        details.slice(0, 600),
        new Date().toISOString()
      )
      .run();
  } catch (err) {
    console.error("Daily telegram log failed:", err);
  }
}

// Publishes the daily channel post (cron 09:00 Tehran, or manual admin run).
// Idempotent per Tehran day via an admin_settings claim row: a pending claim
// is written before sending so concurrent runs cannot double-post, a sent
// claim blocks re-runs, and a failed/stale claim may be retried.
async function runDailyTelegramPost(
  env: Env,
  source: string,
  options: { force?: boolean } = {}
): Promise<DailyTelegramResult> {
  const dateKey = tehranDateKey();
  const topic = topicForDateKey(dateKey);
  const base: DailyTelegramResult = {
    ok: false,
    dateKey,
    topicId: topic.id,
    source,
    messageId: null,
    usedFallback: false,
  };

  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHANNEL_ID) {
    const error =
      "متغیرهای TELEGRAM_BOT_TOKEN و TELEGRAM_CHANNEL_ID در تنظیمات Cloudflare ثبت نشده‌اند؛ انتشار روزانه تلگرام انجام نشد.";
    console.error("Daily telegram post skipped:", error);
    await logDailyTelegram(env, "error", error);
    return { ...base, error };
  }
  if (!env.RADIO_DB) {
    const error = "پایگاه‌داده RADIO_DB متصل نیست؛ ضدتکرار انتشار روزانه ممکن نیست و پیامی ارسال نشد.";
    console.error("Daily telegram post skipped:", error);
    return { ...base, error };
  }

  const db = env.RADIO_DB;
  await ensureRadioSchema(db);
  const claimKey = `telegram_daily_${dateKey}`;
  const nowIso = new Date().toISOString();
  const claimValue = (status: string, extra: Record<string, unknown> = {}) =>
    JSON.stringify({ status, source, topicId: topic.id, dateKey, updatedAt: new Date().toISOString(), ...extra });

  if (options.force) {
    await db
      .prepare(`INSERT OR REPLACE INTO admin_settings (key, value, updated_at) VALUES (?, ?, ?)`)
      .bind(claimKey, claimValue("pending", { forced: true }), nowIso)
      .run();
  } else {
    const inserted = await db
      .prepare(`INSERT OR IGNORE INTO admin_settings (key, value, updated_at) VALUES (?, ?, ?)`)
      .bind(claimKey, claimValue("pending"), nowIso)
      .run();
    if (!inserted.meta?.changes) {
      const row = await db
        .prepare(`SELECT value, updated_at FROM admin_settings WHERE key = ?`)
        .bind(claimKey)
        .first<{ value: string; updated_at: string }>();
      let prev: { status?: string; messageId?: number | null } = {};
      try {
        prev = JSON.parse(row?.value || "{}");
      } catch {
        prev = {};
      }
      const stalePending =
        prev.status === "pending" &&
        Date.now() - new Date(row?.updated_at || nowIso).getTime() > 15 * 60 * 1000;
      if (prev.status === "sent" || (prev.status === "pending" && !stalePending)) {
        const note =
          prev.status === "sent"
            ? `پست روزانه ${dateKey} قبلاً منتشر شده است (شناسه پیام: ${prev.messageId ?? "نامشخص"}).`
            : `پست روزانه ${dateKey} هم‌اکنون در حال ارسال است.`;
        await logDailyTelegram(env, "info", note);
        return { ...base, ok: true, skipped: true, messageId: prev.messageId ?? null, error: note };
      }
      // Previous attempt failed (or its pending claim went stale): reclaim.
      await db
        .prepare(`UPDATE admin_settings SET value = ?, updated_at = ? WHERE key = ?`)
        .bind(claimValue("pending", { retry: true }), nowIso, claimKey)
        .run();
    }
  }

  // Compose: Gemini when available, ready-made Persian template otherwise so
  // the daily post never silently stops.
  let text = buildFallbackTelegramPost(topic);
  let usedFallback = true;
  if (env.GEMINI_API_KEY) {
    const generated = await callGeminiRest(
      env.GEMINI_API_KEY,
      {
        contents: [{ role: "user", parts: [{ text: buildTelegramDailyPrompt(topic, dateKey) }] }],
        generationConfig: { temperature: 0.8, maxOutputTokens: 600 },
      },
      20000
    );
    if (generated.ok && generated.text.trim().length >= 80) {
      text = finalizeTelegramPost(generated.text, topic);
      usedFallback = false;
    } else {
      console.error(
        "Daily telegram Gemini generation failed, using fallback template:",
        generated.ok ? "short output" : "detail" in generated ? generated.detail : "unknown error"
      );
    }
  }

  try {
    const tgRes = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHANNEL_ID, text, reply_markup: { inline_keyboard: channelPostButtons(topic.path) } }),
      signal: AbortSignal.timeout(10000),
    });
    const tgResult = await readTelegramResult(tgRes, env.TELEGRAM_BOT_TOKEN);
    if (!tgResult.ok) {
      const error = `ارسال پست روزانه تلگرام ناموفق بود: ${tgResult.description || `HTTP ${tgRes.status}`}`;
      console.error("Daily telegram post rejected:", tgRes.status, tgResult.description);
      await db
        .prepare(`UPDATE admin_settings SET value = ?, updated_at = ? WHERE key = ?`)
        .bind(claimValue("failed", { error: tgResult.description || `HTTP ${tgRes.status}` }), new Date().toISOString(), claimKey)
        .run();
      await logDailyTelegram(env, "error", error);
      return { ...base, usedFallback, error };
    }
    await db
      .prepare(`UPDATE admin_settings SET value = ?, updated_at = ? WHERE key = ?`)
      .bind(
        claimValue("sent", { messageId: tgResult.messageId, usedFallback, sentAt: new Date().toISOString() }),
        new Date().toISOString(),
        claimKey
      )
      .run();
    await logDailyTelegram(
      env,
      "success",
      `پست روزانه «${topic.title}» (${dateKey}) در کانال تلگرام منتشر شد. شناسه پیام: ${tgResult.messageId ?? "نامشخص"}${usedFallback ? " (متن قالب آماده)" : ""}`
    );
    return { ...base, ok: true, messageId: tgResult.messageId, usedFallback };
  } catch (err) {
    const error = "خطا در برقراری ارتباط با ربات تلگرام هنگام ارسال پست روزانه.";
    console.error("Daily telegram post failed:", err);
    await db
      .prepare(`UPDATE admin_settings SET value = ?, updated_at = ? WHERE key = ?`)
      .bind(claimValue("failed", { error }), new Date().toISOString(), claimKey)
      .run()
      .catch(() => undefined);
    await logDailyTelegram(env, "error", error);
    return { ...base, usedFallback, error };
  }
}


// ---------------------------------------------------------------------------
// Task & calendar runner (hourly cron + manual admin run)
// ---------------------------------------------------------------------------

async function writeAiLogTop(
  db: D1Database,
  actor: string,
  agentId: string,
  action: string,
  level: number,
  status: string,
  details: string
): Promise<void> {
  try {
    await db
      .prepare(
        `INSERT INTO ai_manager_logs (id, actor, agent_id, action, level, status, details, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        actor,
        agentId,
        action,
        level,
        status,
        details.slice(0, 600),
        new Date().toISOString()
      )
      .run();
  } catch (err) {
    console.error("AI log write failed:", err);
  }
}

interface WorkerTaskRunOutcome {
  ok: boolean;
  status: string;
  error?: string;
  httpStatus?: number;
}

/**
 * Executes one queued task with the existing Gemini logic. The claim is an
 * atomic queued -> running transition, so concurrent runner/manual runs
 * cannot execute the same task twice. Level >= 2 output lands in the
 * approval queue and is never auto-published.
 */
async function executeWorkerAiTask(
  env: Env,
  taskId: string,
  actor: string
): Promise<WorkerTaskRunOutcome> {
  if (!env.RADIO_DB) return { ok: false, status: "failed", error: "پایگاه‌داده متصل نیست.", httpStatus: 503 };
  if (!env.GEMINI_API_KEY)
    return { ok: false, status: "failed", error: "کلید هوش مصنوعی در سرور تنظیم نشده است.", httpStatus: 503 };
  await ensureRadioSchema(env.RADIO_DB);
  const row = await env.RADIO_DB.prepare(`SELECT * FROM ai_manager_tasks WHERE id = ?`)
    .bind(taskId)
    .first<Record<string, unknown>>();
  if (!row) return { ok: false, status: "failed", error: "وظیفه یافت نشد.", httpStatus: 404 };
  if (String(row.status) === "cancelled")
    return { ok: false, status: "cancelled", error: "این وظیفه لغو شده است.", httpStatus: 400 };
  if (String(row.status) !== "queued" && String(row.status) !== "failed") {
    return {
      ok: false,
      status: String(row.status),
      error: `وظیفه در وضعیت «${String(row.status)}» قابل اجرا نیست.`,
      httpStatus: 409,
    };
  }
  const nowIso = new Date().toISOString();
  const claim = await env.RADIO_DB.prepare(
    `UPDATE ai_manager_tasks
     SET status = 'running', attempts = attempts + 1, updated_at = ?
     WHERE id = ? AND status IN ('queued', 'failed') AND attempts < max_attempts`
  )
    .bind(nowIso, taskId)
    .run();
  if (!claim.meta || Number(claim.meta.changes || 0) === 0) {
    const fresh = await env.RADIO_DB.prepare(`SELECT status, attempts, max_attempts FROM ai_manager_tasks WHERE id = ?`)
      .bind(taskId)
      .first<Record<string, unknown>>();
    if (fresh && Number(fresh.attempts || 0) >= Number(fresh.max_attempts || 3)) {
      return { ok: false, status: String(fresh.status), error: "سقف تلاش مجدد تکمیل شده است.", httpStatus: 400 };
    }
    return {
      ok: false,
      status: fresh ? String(fresh.status) : "unknown",
      error: "وظیفه هم‌اکنون توسط اجرای دیگری در حال انجام است.",
      httpStatus: 409,
    };
  }

  const spec = getAgentSpec(String(row.agent_id) as AiAgentId);
  const aiRes = await callGeminiRest(
    env.GEMINI_API_KEY,
    {
      contents: [
        {
          parts: [
            {
              text: `تو «${spec.name}» در سامانه «نوا» هستی (${spec.roleTitle}).\nوظیفه: ${String(row.title)}\nدستور: ${String(row.instruction)}\nقوانین: خروجی فارسی و آماده استفاده باشد؛ ادعا نکن چیزی در اینستاگرام، یوتیوب یا سایت منتشر شده است.\nخروجی فقط JSON فارسی باشد:\n{"summary":"خلاصه کوتاه","outputText":"متن کامل آماده استفاده"}`,
            },
          ],
        },
      ],
      generationConfig: { temperature: 0.55 },
    },
    22000
  );
  const now = new Date().toISOString();
  if (!aiRes.ok) {
    const errDetail = "detail" in aiRes ? aiRes.detail : "خطا در تماس با هوش مصنوعی.";
    await env.RADIO_DB.prepare(
      `UPDATE ai_manager_tasks SET status = 'failed', error_message = ?, updated_at = ? WHERE id = ? AND status = 'running'`
    )
      .bind(errDetail, now, taskId)
      .run();
    await writeAiLogTop(env.RADIO_DB, "agent", spec.id, "خطا در اجرای وظیفه", Number(row.access_level || 1), "error", `${String(row.title)}: ${errDetail}`);
    return { ok: false, status: "failed", error: errDetail, httpStatus: 502 };
  }
  let outputText = aiRes.text.trim();
  let outputSummary = outputText.slice(0, 180);
  try {
    const cleaned = aiRes.text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/, "").trim();
    const s = cleaned.indexOf("{");
    const e = cleaned.lastIndexOf("}");
    const parsed = JSON.parse(s >= 0 && e > s ? cleaned.slice(s, e + 1) : cleaned);
    if (typeof parsed.outputText === "string") outputText = parsed.outputText.slice(0, 12000);
    if (typeof parsed.summary === "string") outputSummary = parsed.summary.slice(0, 260);
  } catch {
    // use raw text
  }
  const level = Number(row.access_level || 1);
  if (level >= 2) {
    const aprvId = `aprv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await env.RADIO_DB.prepare(
      `INSERT INTO ai_manager_approvals (id, task_id, target_kind, target_id, agent_id, title, summary, payload_preview, access_level, status, created_at)
       VALUES (?, ?, 'task', ?, ?, ?, ?, ?, ?, 'pending', ?)`
    )
      .bind(aprvId, taskId, taskId, spec.id, String(row.title), outputSummary, outputText.slice(0, 2500), level, now)
      .run();
    await env.RADIO_DB.prepare(
      `UPDATE ai_manager_tasks SET status = 'awaiting_approval', output_text = ?, output_summary = ?, approval_id = ?, error_message = NULL, updated_at = ? WHERE id = ? AND status = 'running'`
    )
      .bind(outputText, outputSummary, aprvId, now, taskId)
      .run();
    await writeAiLogTop(env.RADIO_DB, "agent", spec.id, "ارسال خروجی به مرکز تاییدها", level, "success", `${String(row.title)} (اجرا: ${actor})`);
    return { ok: true, status: "awaiting_approval" };
  }
  await env.RADIO_DB.prepare(
    `UPDATE ai_manager_tasks SET status = 'completed', output_text = ?, output_summary = ?, error_message = NULL, updated_at = ? WHERE id = ? AND status = 'running'`
  )
    .bind(outputText, outputSummary, now, taskId)
    .run();
  await writeAiLogTop(env.RADIO_DB, "agent", spec.id, "تکمیل وظیفه خودکار", level, "success", `${String(row.title)} (اجرا: ${actor})`);
  return { ok: true, status: "completed" };
}


/** Recent Telegram sends registry (duplicate guard), stored in admin_settings. */
async function readRecentTelegramSends(db: D1Database): Promise<RecentTelegramSend[]> {
  const row = await db
    .prepare(`SELECT value FROM admin_settings WHERE key = 'telegram_recent_sends'`)
    .first<{ value: string }>()
    .catch(() => null);
  const registry = parseRecentTelegramSends(row?.value);
  // Seed from already-completed Telegram tasks so duplicates sent before the
  // registry existed are still caught within the 7-day window.
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const done = await db
    .prepare(
      `SELECT output_text, updated_at FROM ai_manager_tasks
       WHERE agent_id = 'telegram' AND status = 'completed' AND updated_at >= ?
       ORDER BY updated_at DESC LIMIT 50`
    )
    .bind(cutoff)
    .all<Record<string, unknown>>()
    .catch(() => ({ results: [] as Record<string, unknown>[] }));
  for (const r of done.results || []) {
    const text = String(r.output_text || "");
    if (text.trim()) registry.push({ fingerprint: telegramTextFingerprint(text), sentAt: String(r.updated_at || ""), source: "task" });
  }
  return registry;
}

async function recordRecentTelegramSend(db: D1Database, text: string, source: string): Promise<void> {
  const recent = parseRecentTelegramSends(
    (await db.prepare(`SELECT value FROM admin_settings WHERE key = 'telegram_recent_sends'`).first<{ value: string }>().catch(() => null))?.value
  );
  recent.unshift({ fingerprint: telegramTextFingerprint(text), sentAt: new Date().toISOString(), source });
  await db
    .prepare(`INSERT OR REPLACE INTO admin_settings (key, value, updated_at) VALUES ('telegram_recent_sends', ?, ?)`)
    .bind(JSON.stringify(recent.slice(0, 100)), new Date().toISOString())
    .run()
    .catch(() => undefined);
}

/**
 * Sends an already-approved Telegram task. Claim approved -> running is
 * atomic; a definite Telegram API rejection returns the task to approved
 * for a later retry, an ambiguous network failure marks it failed so the
 * channel is checked manually instead of risking a duplicate post.
 */
async function dispatchApprovedTelegramTask(
  env: Env,
  row: Record<string, unknown>
): Promise<{ ok: boolean; detail: string }> {
  const db = env.RADIO_DB!;
  const taskId = String(row.id);
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHANNEL_ID) {
    return { ok: false, detail: "کلید ربات تلگرام روی سرور ثبت نشده؛ پیام تأییدشده ارسال نشد." };
  }
  const claim = await db
    .prepare(
      `UPDATE ai_manager_tasks SET status = 'running', attempts = attempts + 1, updated_at = ?
       WHERE id = ? AND status = 'approved'`
    )
    .bind(new Date().toISOString(), taskId)
    .run();
  if (!claim.meta || Number(claim.meta.changes || 0) === 0) {
    return { ok: false, detail: "وظیفه تلگرام هم‌اکنون توسط اجرای دیگری در حال ارسال است." };
  }
  const text = String(row.output_text || "").slice(0, 3900);
  if (!text.trim()) {
    await db
      .prepare(`UPDATE ai_manager_tasks SET status = 'failed', error_message = ?, updated_at = ? WHERE id = ?`)
      .bind("متن خروجی وظیفه تلگرام خالی است؛ چیزی ارسال نشد.", new Date().toISOString(), taskId)
      .run();
    return { ok: false, detail: "متن خروجی وظیفه تلگرام خالی است؛ چیزی ارسال نشد." };
  }
  try {
    const tgRes = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHANNEL_ID, text }),
    });
    const tgResult = await readTelegramResult(tgRes, env.TELEGRAM_BOT_TOKEN);
    const now = new Date().toISOString();
    if (tgResult.ok) {
      await db
        .prepare(`UPDATE ai_manager_tasks SET status = 'completed', error_message = NULL, updated_at = ? WHERE id = ? AND status = 'running'`)
        .bind(now, taskId)
        .run();
      const detail = tgResult.messageId
        ? `پیام تأییدشده واقعاً در کانال تلگرام منتشر شد. (شناسه پیام: ${tgResult.messageId})`
        : "پیام تأییدشده واقعاً در کانال تلگرام منتشر شد.";
      await recordRecentTelegramSend(db, text, "runner");
      await writeAiLogTop(db, "agent", "telegram", "ارسال وظیفه تأییدشده تلگرام", 2, "success", `${String(row.title)} | ${detail}`);
      return { ok: true, detail };
    }
    const detail = `ارسال تلگرام ناموفق بود و چیزی منتشر نشد: ${tgResult.description || `HTTP ${tgRes.status}`}`;
    await db
      .prepare(`UPDATE ai_manager_tasks SET status = 'approved', error_message = ?, updated_at = ? WHERE id = ? AND status = 'running'`)
      .bind(detail, now, taskId)
      .run();
    await writeAiLogTop(db, "agent", "telegram", "خطا در ارسال وظیفه تأییدشده تلگرام", 2, "error", `${String(row.title)} | ${detail}`);
    return { ok: false, detail };
  } catch {
    const detail =
      "ارتباط با تلگرام نامشخص قطع شد؛ برای جلوگیری از ارسال تکراری، وظیفه ناموفق علامت خورد و کانال باید دستی بررسی شود.";
    await db
      .prepare(`UPDATE ai_manager_tasks SET status = 'failed', error_message = ?, updated_at = ? WHERE id = ? AND status = 'running'`)
      .bind(detail, new Date().toISOString(), taskId)
      .run();
    await writeAiLogTop(db, "agent", "telegram", "خطای نامشخص ارسال تلگرام", 2, "error", `${String(row.title)} | ${detail}`);
    return { ok: false, detail };
  }
}

async function runTaskCalendarRunner(env: Env, source: string): Promise<RunnerRunSummary> {
  const summary = emptyRunnerSummary(source);
  if (!env.RADIO_DB) {
    summary.failed += 1;
    summary.items.push({ kind: "task", id: "", title: "اجراکننده", outcome: "failed", detail: "پایگاه‌داده متصل نیست؛ چیزی اجرا نشد." });
    return finalizeRunnerSummary(summary);
  }
  const db = env.RADIO_DB;
  await ensureRadioSchema(db);
  const now = new Date();

  // 1) Due calendar entries -> tasks (atomic claim on planned + no task yet,
  //    or reuse the linked task). Calendar status then mirrors the task:
  //    awaiting_approval / ready / failed; published only after a real
  //    approved Telegram dispatch below.
  const calRes = await db
    .prepare(
      `SELECT * FROM ai_manager_calendar
       WHERE status = 'planned'
       ORDER BY scheduled_date ASC
       LIMIT 50`
    )
    .all<Record<string, unknown>>();
  let calendarBudget = RUNNER_MAX_CALENDAR_PER_RUN;
  for (const cal of calRes.results || []) {
    if (!isCalendarDue(String(cal.scheduled_date), now)) continue;
    if (isCalendarStale(String(cal.scheduled_date), now)) {
      // Burst guard: stale calendar entries expire instead of publishing late.
      await db.prepare(`UPDATE ai_manager_calendar SET status = 'expired' WHERE id = ? AND status = 'planned'`).bind(String(cal.id)).run();
      if (cal.task_id) {
        await db
          .prepare(`UPDATE ai_manager_tasks SET status = 'expired', error_message = ?, updated_at = ? WHERE id = ? AND status IN ('queued', 'approved', 'awaiting_approval')`)
          .bind(RUNNER_EXPIRED_NOTICE, new Date().toISOString(), String(cal.task_id))
          .run();
      }
      summary.expired += 1;
      summary.items.push({ kind: "calendar", id: String(cal.id), title: String(cal.title), outcome: "expired", detail: RUNNER_EXPIRED_NOTICE });
      await writeAiLogTop(db, "agent", agentForCalendarChannel(String(cal.channel || "site")), "انقضای آیتم قدیمی تقویم", 1, "warning", `${String(cal.title)} | ${RUNNER_EXPIRED_NOTICE}`);
      continue;
    }
    if (calendarBudget <= 0) break;
    calendarBudget -= 1;
    const calId = String(cal.id);
    const channel = String(cal.channel || "site");
    let taskId = cal.task_id ? String(cal.task_id) : "";
    if (!taskId) {
      const agentId = agentForCalendarChannel(channel);
      const accessLevel = accessLevelForCalendarChannel(channel);
      const instruction = calendarTaskInstruction({
        title: String(cal.title),
        channel,
        summary: String(cal.summary || ""),
        scheduledDate: String(cal.scheduled_date),
      });
      const key = `calendar:${calId}`;
      const existing = await db
        .prepare(`SELECT id FROM ai_manager_tasks WHERE idempotency_key = ? LIMIT 1`)
        .bind(key)
        .first<{ id: string }>();
      taskId = existing?.id || `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      if (!existing) {
        const ts = new Date().toISOString();
        await db
          .prepare(
            `INSERT INTO ai_manager_tasks (id, agent_id, title, instruction, source_command, idempotency_key, access_level, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', ?, ?)`
          )
          .bind(taskId, agentId, String(cal.title).slice(0, 120), instruction, `تقویم انتشار ${calId}`, key, accessLevel, ts, ts)
          .run();
      }
      const claim = await db
        .prepare(
          `UPDATE ai_manager_calendar SET task_id = ?, status = 'running'
           WHERE id = ? AND status = 'planned' AND (task_id IS NULL OR task_id = '')`
        )
        .bind(taskId, calId)
        .run();
      if (!claim.meta || Number(claim.meta.changes || 0) === 0) {
        summary.skipped += 1;
        summary.items.push({ kind: "calendar", id: calId, title: String(cal.title), outcome: "skipped", detail: "آیتم تقویم توسط اجرای دیگری برداشته شد." });
        continue;
      }
      summary.calendarConverted += 1;
    } else {
      const claim = await db
        .prepare(`UPDATE ai_manager_calendar SET status = 'running' WHERE id = ? AND status = 'planned'`)
        .bind(calId)
        .run();
      if (!claim.meta || Number(claim.meta.changes || 0) === 0) {
        summary.skipped += 1;
        continue;
      }
      summary.calendarConverted += 1;
    }

    const taskRow = await db.prepare(`SELECT * FROM ai_manager_tasks WHERE id = ?`).bind(taskId).first<Record<string, unknown>>();
    let taskStatus = taskRow ? String(taskRow.status) : "failed";
    if (taskRow && (taskStatus === "queued" || taskStatus === "failed")) {
      if (Number(taskRow.access_level || 1) >= 3) {
        taskStatus = "queued";
        summary.skipped += 1;
        await db.prepare(`UPDATE ai_manager_calendar SET status = 'planned' WHERE id = ?`).bind(calId).run();
        summary.items.push({ kind: "calendar", id: calId, title: String(cal.title), outcome: "skipped", detail: "وظیفه سطح ۳ خودکار اجرا نمی‌شود و نیازمند مجوز ویژه مدیر است." });
        continue;
      }
      const outcome = await executeWorkerAiTask(env, taskId, `runner:${source}`);
      taskStatus = outcome.status;
      if (outcome.ok) {
        summary.tasksExecuted += 1;
        if (taskStatus === "awaiting_approval") summary.tasksAwaitingApproval += 1;
      } else {
        summary.failed += 1;
      }
    }
    const calStatus = calendarStatusAfterTask(channel, taskStatus);
    await db.prepare(`UPDATE ai_manager_calendar SET status = ? WHERE id = ?`).bind(calStatus, calId).run();
    if (calStatus === "ready") summary.readyForManualPublish += 1;
    summary.items.push({
      kind: "calendar",
      id: calId,
      title: String(cal.title),
      outcome: calStatus,
      detail:
        calStatus === "ready"
          ? readyNoticeForChannel(channel)
          : calStatus === "awaiting_approval"
            ? readyNoticeForChannel(channel)
            : calStatus === "failed"
              ? "اجرای وظیفه تقویم ناموفق بود؛ جزئیات در وظیفه ثبت شد."
              : `وضعیت تقویم: ${calStatus}`,
    });
    await writeAiLogTop(db, "agent", agentForCalendarChannel(channel), "اجرای آیتم تقویم سررسیدشده", accessLevelForCalendarChannel(channel), calStatus === "failed" ? "error" : "success", `${String(cal.title)} -> ${calStatus}`);
  }

  // 2) Approved Telegram tasks -> real dispatch, with burst guards:
  //    at most one send per run, stale approvals expire, identical text
  //    within 7 days and test/default texts are never sent by the runner.
  const approvedRes = await db
    .prepare(
      `SELECT * FROM ai_manager_tasks
       WHERE status = 'approved' AND agent_id = 'telegram'
       ORDER BY updated_at ASC
       LIMIT 50`
    )
    .all<Record<string, unknown>>();
  const recentSends = await readRecentTelegramSends(db);
  let telegramAttempts = 0;
  for (const row of approvedRes.results || []) {
    const text = String(row.output_text || "");
    const blockReason = isStaleTimestamp(String(row.updated_at || ""), now)
      ? RUNNER_EXPIRED_NOTICE
      : isTestOrDefaultTelegramText(text, String(row.title || ""))
        ? "متن تست/قالب پیش‌فرض توسط اجراکننده ارسال نمی‌شود؛ فقط مدیر می‌تواند آن را دستی بفرستد. وظیفه منقضی شد و نیازمند بازبینی مدیر است."
        : isDuplicateTelegramText(text, recentSends, now)
          ? "متن یکسان در ۷ روز گذشته به کانال تلگرام ارسال شده است؛ ارسال تکراری مسدود و وظیفه منقضی شد و نیازمند بازبینی مدیر است."
          : "";
    if (blockReason) {
      await db
        .prepare(`UPDATE ai_manager_tasks SET status = 'expired', error_message = ?, updated_at = ? WHERE id = ? AND status = 'approved'`)
        .bind(blockReason, new Date().toISOString(), String(row.id))
        .run();
      await db
        .prepare(`UPDATE ai_manager_calendar SET status = 'expired' WHERE task_id = ? AND channel = 'telegram' AND status IN ('planned', 'running', 'awaiting_approval', 'ready')`)
        .bind(String(row.id))
        .run();
      if (blockReason === RUNNER_EXPIRED_NOTICE) summary.expired += 1;
      else summary.blocked += 1;
      summary.items.push({ kind: "telegram_dispatch", id: String(row.id), title: String(row.title), outcome: "expired", detail: blockReason });
      await writeAiLogTop(db, "agent", "telegram", "مسدودی ارسال تلگرام با گارد اجراکننده", 2, "warning", `${String(row.title)} | ${blockReason}`);
      continue;
    }
    if (telegramAttempts >= RUNNER_MAX_TELEGRAM_SENDS_PER_RUN) {
      summary.blocked += 1;
      summary.items.push({
        kind: "telegram_dispatch",
        id: String(row.id),
        title: String(row.title),
        outcome: "deferred",
        detail: "گارد ضد انفجار: در هر اجرای اجراکننده حداکثر یک پیام تلگرام ارسال می‌شود؛ این مورد برای اجرای بعدی ماند و منتشر نشد.",
      });
      continue;
    }
    telegramAttempts += 1;
    const dispatched = await dispatchApprovedTelegramTask(env, row);
    if (dispatched.ok) {
      summary.telegramSent += 1;
      recentSends.unshift({ fingerprint: telegramTextFingerprint(text), sentAt: new Date().toISOString(), source: "runner" });
      await db
        .prepare(`UPDATE ai_manager_calendar SET status = 'published' WHERE task_id = ? AND channel = 'telegram' AND status IN ('running', 'awaiting_approval', 'ready')`)
        .bind(String(row.id))
        .run();
    } else {
      summary.failed += 1;
    }
    summary.items.push({ kind: "telegram_dispatch", id: String(row.id), title: String(row.title), outcome: dispatched.ok ? "published" : "failed", detail: dispatched.detail });
  }

  // 3) Queued low-level tasks (level 1 completes, level 2 goes to approval;
  //    level 3 is never auto-run).
  const queuedRes = await db
    .prepare(
      `SELECT * FROM ai_manager_tasks
       WHERE status = 'queued'
       ORDER BY created_at ASC
       LIMIT 50`
    )
    .all<Record<string, unknown>>();
  let taskBudget = RUNNER_MAX_TASKS_PER_RUN;
  for (const row of queuedRes.results || []) {
    if (taskBudget <= 0) break;
    const level = Number(row.access_level || 1);
    if (level >= 3) {
      summary.skipped += 1;
      continue;
    }
    if (!isTaskDue(row.scheduled_for ? String(row.scheduled_for) : null, now)) {
      summary.skipped += 1;
      continue;
    }
    if (isQueuedTaskStale(row.scheduled_for ? String(row.scheduled_for) : null, String(row.created_at || ""), now)) {
      await db
        .prepare(`UPDATE ai_manager_tasks SET status = 'expired', error_message = ?, updated_at = ? WHERE id = ? AND status = 'queued'`)
        .bind(RUNNER_EXPIRED_NOTICE, new Date().toISOString(), String(row.id))
        .run();
      summary.expired += 1;
      summary.items.push({ kind: "task", id: String(row.id), title: String(row.title), outcome: "expired", detail: RUNNER_EXPIRED_NOTICE });
      await writeAiLogTop(db, "agent", String(row.agent_id || "system"), "انقضای وظیفه قدیمی", level, "warning", `${String(row.title)} | ${RUNNER_EXPIRED_NOTICE}`);
      continue;
    }
    if (Number(row.attempts || 0) >= Number(row.max_attempts || 3)) {
      summary.skipped += 1;
      continue;
    }
    taskBudget -= 1;
    const outcome = await executeWorkerAiTask(env, String(row.id), `runner:${source}`);
    if (outcome.ok) {
      summary.tasksExecuted += 1;
      if (outcome.status === "awaiting_approval") summary.tasksAwaitingApproval += 1;
      if (outcome.status === "completed" && (String(row.agent_id) === "instagram" || String(row.agent_id) === "youtube")) {
        summary.readyForManualPublish += 1;
      }
      summary.items.push({
        kind: "task",
        id: String(row.id),
        title: String(row.title),
        outcome: outcome.status,
        detail:
          outcome.status === "awaiting_approval"
            ? "خروجی تولید و به مرکز تأییدها رفت؛ چیزی منتشر نشد."
            : String(row.agent_id) === "instagram" || String(row.agent_id) === "youtube"
              ? readyNoticeForChannel(String(row.agent_id))
              : "وظیفه اجرا و خروجی آن ثبت شد.",
      });
    } else if (outcome.httpStatus === 409) {
      summary.skipped += 1;
    } else {
      summary.failed += 1;
      summary.items.push({ kind: "task", id: String(row.id), title: String(row.title), outcome: "failed", detail: outcome.error || "اجرای وظیفه ناموفق بود." });
    }
  }

  finalizeRunnerSummary(summary);
  await writeAiLogTop(db, "agent", "system", "اجرای اجراکننده وظایف و تقویم", 1, summary.failed ? "warning" : "success", summary.notice);
  return summary;
}

// ---------------------------------------------------------------------------
// Telegram audience bot (phase 1): webhook, subscribers, topic broadcasts.
// The bot token lives only in the TELEGRAM_BOT_TOKEN secret; the webhook
// secret is derived from MUSE_AGENT_TOKEN so no extra secret is needed.
// ---------------------------------------------------------------------------

const botRateLimiter = new ChatRateLimiter(20, 60_000);

async function telegramWebhookSecret(env: Env): Promise<string> {
  const seed = (env.MUSE_AGENT_TOKEN || env.TELEGRAM_BOT_TOKEN || "nava").trim();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`nava-telegram-webhook:${seed}`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 48);
}

async function telegramApi(env: Env, method: string, body: Record<string, unknown>): Promise<{ ok: boolean; result?: any; description?: string }> {
  if (!env.TELEGRAM_BOT_TOKEN) return { ok: false, description: "no token" };
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    const data = (await res.json().catch(() => ({}))) as any;
    return { ok: Boolean(data.ok), result: data.result, description: data.description };
  } catch {
    return { ok: false, description: "network error" };
  }
}

async function botSendMessage(env: Env, chatId: string, text: string, keyboard?: InlineKeyboard): Promise<boolean> {
  const r = await telegramApi(env, "sendMessage", {
    chat_id: chatId,
    text: text.slice(0, 4000),
    ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
  return r.ok;
}

async function getBotSubscriber(env: Env, chatId: string): Promise<SubscriberRecord | null> {
  if (!env.RADIO_DB) return null;
  await ensureRadioSchema(env.RADIO_DB);
  const row = await env.RADIO_DB.prepare(`SELECT * FROM telegram_subscribers WHERE chat_id = ?`)
    .bind(chatId)
    .first<Record<string, unknown>>();
  if (!row) return null;
  let topics: BotTopicId[] = [];
  try { topics = JSON.parse(String(row.topics_json || "[]")); } catch { topics = []; }
  return { chatId, topics, referrerId: row.referrer_id ? String(row.referrer_id) : null, active: Number(row.active) === 1 };
}

async function upsertBotSubscriber(env: Env, rec: SubscriberRecord): Promise<void> {
  if (!env.RADIO_DB) return;
  await ensureRadioSchema(env.RADIO_DB);
  const now = new Date().toISOString();
  await env.RADIO_DB.prepare(
    `INSERT INTO telegram_subscribers (chat_id, topics_json, referrer_id, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(chat_id) DO UPDATE SET topics_json = excluded.topics_json,
       referrer_id = COALESCE(telegram_subscribers.referrer_id, excluded.referrer_id),
       active = excluded.active, updated_at = excluded.updated_at`
  ).bind(rec.chatId, JSON.stringify(rec.topics), rec.referrerId, rec.active ? 1 : 0, now, now).run();
}

/** Idempotent webhook + command registration; called from the hourly cron. */
async function ensureTelegramWebhook(env: Env): Promise<{ ok: boolean; detail: string }> {
  if (!env.TELEGRAM_BOT_TOKEN) return { ok: false, detail: "TELEGRAM_BOT_TOKEN ثبت نشده است." };
  const secret = await telegramWebhookSecret(env);
  const hook = await telegramApi(env, "setWebhook", {
    url: "https://studionava.ir/api/telegram/webhook",
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    drop_pending_updates: false,
  });
  if (!hook.ok) return { ok: false, detail: `ثبت وب‌هوک ناموفق: ${hook.description || "خطای نامشخص"}` };
  await telegramApi(env, "setMyCommands", { commands: BOT_COMMANDS });
  if (env.RADIO_DB) {
    await ensureRadioSchema(env.RADIO_DB);
    await env.RADIO_DB.prepare(`INSERT OR REPLACE INTO admin_settings (key, value, updated_at) VALUES ('telegram_webhook', ?, ?)`)
      .bind(JSON.stringify({ registeredAt: new Date().toISOString(), url: "https://studionava.ir/api/telegram/webhook" }), new Date().toISOString())
      .run().catch(() => undefined);
  }
  return { ok: true, detail: "وب‌هوک و دستورهای ربات ثبت شدند." };
}

async function analyzeVoiceForBot(env: Env, base64: string, mimeType: string, durationSeconds: number): Promise<string | null> {
  if (!env.GEMINI_API_KEY) return null;
  const result = await callGeminiRest(env.GEMINI_API_KEY, {
    contents: [{
      role: "user",
      parts: [
        { inlineData: { mimeType: mimeType || "audio/ogg", data: base64 } },
        { text: `به این پیام صوتی ${durationSeconds} ثانیه‌ای گوش بده. اگر صدای انسان و گفتار/آواز واضح شنیدی، به فارسی و در حداکثر ۶ خط بگو: سن تقریبی صدا (بازه)، رنگ و شخصیت صدا (مثلاً گرم، روشن، مخملی)، یک نکته قوت و یک تمرین کوتاه. صادق باش و حدس را «تقریبی» بنام. اگر صدای واضحی نیست، دقیقاً بنویس: NO_CLEAR_VOICE` },
      ],
    }],
    generationConfig: { temperature: 0.6, maxOutputTokens: 500 },
  }, 30000);
  if (!result.ok) return null;
  const text = result.text.trim();
  if (!text || text.includes("NO_CLEAR_VOICE")) return null;
  return text.slice(0, 1500);
}

function botDeps(env: Env) {
  return {
    sendMessage: (chatId: string, text: string, keyboard?: InlineKeyboard) => botSendMessage(env, chatId, text, keyboard),
    answerCallback: async (id: string) => { await telegramApi(env, "answerCallbackQuery", { callback_query_id: id }); },
    getSubscriber: (chatId: string) => getBotSubscriber(env, chatId),
    upsertSubscriber: (rec: SubscriberRecord) => upsertBotSubscriber(env, rec),
    downloadVoice: async (fileId: string) => {
      const info = await telegramApi(env, "getFile", { file_id: fileId });
      const path = info.result?.file_path;
      if (!info.ok || !path || !env.TELEGRAM_BOT_TOKEN) return null;
      const res = await fetch(`https://api.telegram.org/file/bot${env.TELEGRAM_BOT_TOKEN}/${path}`, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) return null;
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.length > 5 * 1024 * 1024) return null;
      return { base64: uint8ArrayToBase64(bytes), mimeType: path.endsWith(".mp3") ? "audio/mpeg" : "audio/ogg" };
    },
    analyzeVoice: (base64: string, mimeType: string, duration: number) => analyzeVoiceForBot(env, base64, mimeType, duration),
    fals: HAFEZ_FALS,
  };
}

/** Daily topic broadcasts (practice/poem/challenge) with per-day dedupe. */
async function runTopicBroadcasts(env: Env): Promise<{ sent: number; detail: string }> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.RADIO_DB) return { sent: 0, detail: "ربات یا پایگاه‌داده متصل نیست." };
  await ensureRadioSchema(env.RADIO_DB);
  const dateKey = tehranDateKey();
  const isSaturday = new Date(`${dateKey}T12:00:00Z`).getUTCDay() === 6;
  let sent = 0;
  for (const topic of BOT_TOPICS) {
    if (topic.id === "episode") continue; // sent on publish, not daily
    if (topic.id === "challenge" && !isSaturday) continue;
    const claimKey = topicBroadcastKey(topic.id, dateKey);
    const inserted = await env.RADIO_DB.prepare(`INSERT OR IGNORE INTO admin_settings (key, value, updated_at) VALUES (?, ?, ?)`)
      .bind(claimKey, JSON.stringify({ status: "pending", dateKey }), new Date().toISOString()).run();
    if (!inserted.meta?.changes) continue; // already sent today
    const poem = HAFEZ_FALS[Math.abs(Math.floor(new Date(`${dateKey}T12:00:00Z`).getTime() / 86400000)) % HAFEZ_FALS.length];
    const text = dailyTopicMessage(topic.id, dateKey, poem ? `${poem.verses.split("\n").slice(0, 2).join("\n")}\n— حافظ، ${poem.ghazalNumber}` : undefined);
    if (!text) continue;
    const { results = [] } = await env.RADIO_DB.prepare(
      `SELECT chat_id FROM telegram_subscribers WHERE active = 1 AND topics_json LIKE ? LIMIT 500`
    ).bind(`%"${topic.id}"%`).all<{ chat_id: string }>();
    let topicSent = 0;
    for (const row of results) {
      if (await botSendMessage(env, String(row.chat_id), text)) topicSent += 1;
    }
    sent += topicSent;
    await env.RADIO_DB.prepare(`UPDATE admin_settings SET value = ?, updated_at = ? WHERE key = ?`)
      .bind(JSON.stringify({ status: "sent", dateKey, recipients: topicSent }), new Date().toISOString(), claimKey).run().catch(() => undefined);
  }
  return { sent, detail: `ارسال موضوعی ${dateKey}: ${sent} پیام.` };
}

/** Notify episode subscribers when a radio episode is published. */
async function notifyEpisodeSubscribers(env: Env, episodeId: string, title: string): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.RADIO_DB) return;
  try {
    await ensureRadioSchema(env.RADIO_DB);
    const claimKey = `telegram_episode_notify_${episodeId}`;
    const inserted = await env.RADIO_DB.prepare(`INSERT OR IGNORE INTO admin_settings (key, value, updated_at) VALUES (?, ?, ?)`)
      .bind(claimKey, JSON.stringify({ status: "pending" }), new Date().toISOString()).run();
    if (!inserted.meta?.changes) return;
    const { results = [] } = await env.RADIO_DB.prepare(
      `SELECT chat_id FROM telegram_subscribers WHERE active = 1 AND topics_json LIKE '%"episode"%' LIMIT 500`
    ).all<{ chat_id: string }>();
    const text = `🎧 قسمت تازه رادیو نوا منتشر شد: «${title}»\nهمین حالا گوش بده: https://studionava.ir/radio/episode/${episodeId}`;
    let sent = 0;
    for (const row of results) if (await botSendMessage(env, String(row.chat_id), text)) sent += 1;
    await env.RADIO_DB.prepare(`UPDATE admin_settings SET value = ?, updated_at = ? WHERE key = ?`)
      .bind(JSON.stringify({ status: "sent", recipients: sent }), new Date().toISOString(), claimKey).run().catch(() => undefined);
  } catch (err) {
    console.error("Episode subscriber notify failed:", err instanceof Error ? err.message : "unknown");
  }
}

async function telegramBotStatus(env: Env): Promise<Record<string, unknown>> {
  const status: Record<string, unknown> = {
    configured: Boolean(env.TELEGRAM_BOT_TOKEN),
    webhookRegistered: false,
    webhookRegisteredAt: null,
    subscribers: 0,
    activeSubscribers: 0,
    byTopic: Object.fromEntries(BOT_TOPICS.map((t) => [t.id, 0])),
    referrals: 0,
  };
  if (!env.RADIO_DB) return status;
  try {
    await ensureRadioSchema(env.RADIO_DB);
    const hook = await env.RADIO_DB.prepare(`SELECT value FROM admin_settings WHERE key = 'telegram_webhook'`).first<{ value: string }>();
    if (hook?.value) {
      status.webhookRegistered = true;
      try { status.webhookRegisteredAt = JSON.parse(hook.value).registeredAt || null; } catch { /* ignore */ }
    }
    const { results = [] } = await env.RADIO_DB.prepare(`SELECT topics_json, referrer_id, active FROM telegram_subscribers`).all<Record<string, unknown>>();
    status.subscribers = results.length;
    const byTopic = status.byTopic as Record<string, number>;
    for (const row of results) {
      if (row.referrer_id) status.referrals = Number(status.referrals) + 1;
      if (Number(row.active) !== 1) continue;
      status.activeSubscribers = Number(status.activeSubscribers) + 1;
      let topics: string[] = [];
      try { topics = JSON.parse(String(row.topics_json || "[]")); } catch { topics = []; }
      for (const t of topics) if (t in byTopic) byTopic[t] += 1;
    }
  } catch (err) {
    console.error("Telegram bot status failed:", err instanceof Error ? err.message : "unknown");
  }
  return status;
}


/**
 * Published, indexable radio episodes (newest first) for internal-link blocks
 * on landing and episode pages. Same-category episodes come first when
 * `category` is given. Never throws: SEO links are optional.
 */
async function loadSeoEpisodeLinks(
  env: Env,
  limit: number,
  excludeId = "",
  category = ""
): Promise<SeoEpisodeLink[]> {
  if (!env.RADIO_DB) return [];
  try {
    await ensureRadioSchema(env.RADIO_DB);
    const res = await env.RADIO_DB.prepare(
      `SELECT id, title, storage_type, LENGTH(COALESCE(transcript, '')) AS transcript_chars
       FROM radio_episodes
       WHERE status = 'published' AND id != ?
       ORDER BY (category_label = ? AND ? != '') DESC, published_at DESC
       LIMIT ?`
    )
      .bind(excludeId, category, category, limit + 10)
      .all<{ id: string; title: string; storage_type: string; transcript_chars: number }>();
    return (res.results || [])
      .filter((r) =>
        isEpisodeIndexable({
          hasAudio: String(r.storage_type || "none") !== "none",
          transcriptChars: Number(r.transcript_chars || 0),
          title: String(r.title || ""),
        })
      )
      .map((r) => ({ id: String(r.id), title: String(r.title || "") }))
      .filter((r) => r.title)
      .slice(0, limit);
  } catch (err) {
    console.error("SEO episode links failed:", err);
    return [];
  }
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx?: { waitUntil: (promise: Promise<unknown>) => void }
  ): Promise<Response> {
    const url = new URL(request.url);
    if (isPublicCacheable(request.method, url.pathname)) {
      const cache = (globalThis as any).caches?.default as Cache | undefined;
      if (cache) {
        const hit = await cache.match(request).catch(() => undefined);
        if (hit) return hit;
        const response = await this.handleFetch(request, env);
        if (response.ok) {
          const toStore = response.clone();
          const put = cache.put(request, toStore).catch(() => {});
          if (ctx?.waitUntil) ctx.waitUntil(put);
          else await put;
        }
        return response;
      }
    }
    return this.handleFetch(request, env);
  },

  async handleFetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/telegram/webhook" && request.method === "POST") {
      const expected = await telegramWebhookSecret(env);
      const provided = request.headers.get("x-telegram-bot-api-secret-token") || "";
      if (!env.TELEGRAM_BOT_TOKEN || provided !== expected) {
        return Response.json({ ok: false }, { status: 401 });
      }
      const update = (await request.json().catch(() => null)) as any;
      const chatId = String(update?.message?.chat?.id ?? update?.callback_query?.message?.chat?.id ?? "");
      if (update && chatId && botRateLimiter.allow(chatId)) {
        await handleTelegramUpdate(update, botDeps(env));
      }
      return Response.json({ ok: true });
    }

    // 1. Audio Analysis Endpoint
    if (url.pathname === "/api/analyze-audio" && request.method === "POST") {
      try {
        if (!env.GEMINI_API_KEY) {
          return Response.json(
            { error: "کلید GEMINI_API_KEY در تنظیمات Cloudflare تعریف نشده است." },
            { status: 500 }
          );
        }

        const body = (await request.json()) as {
          base64Audio?: string;
          practiceText?: {
            title?: string;
            text?: string;
            author?: string;
            category?: string;
            farsiCategory?: string;
            suggestedTempo?: string;
            radioEligible?: boolean;
            isCustom?: boolean;
          } | null;
          category?: string;
          mimeType?: string;
          durationSeconds?: number;
        };

        const { base64Audio, practiceText, category, mimeType, durationSeconds = 0 } = body;

        if (!base64Audio) {
          return Response.json({ error: "محتوای صوتی دریافت نشد." }, { status: 400 });
        }

        const cleanMimeType =
          typeof mimeType === "string" && mimeType.startsWith("audio/")
            ? mimeType.split(";")[0]
            : "audio/webm";

        const safeDuration = Number(durationSeconds) || 0;
        const isInstrumentMode = category === "instrument" || practiceText?.category === "instrument";
        const isTextRadioEligible = Boolean(practiceText?.radioEligible);

        let isSilentInput = base64Audio.length < 2200;
        if (!isSilentInput && cleanMimeType === "audio/wav") {
          try {
            const rawBytes = base64ToUint8Array(base64Audio);
            const isRiff =
              rawBytes.length > 44 &&
              rawBytes[0] === 0x52 &&
              rawBytes[1] === 0x49 &&
              rawBytes[2] === 0x46 &&
              rawBytes[3] === 0x46;
            const offset = isRiff ? 44 : 0;
            const view = new DataView(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
            let peak = 0;
            let sumSq = 0;
            let samples = 0;
            for (let i = offset; i + 1 < rawBytes.length; i += 2) {
              const sample = Math.abs(view.getInt16(i, true));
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
          return Response.json({
            score_overall: 15,
            score_pitch: 12,
            score_pacing: 12,
            score_articulation: 12,
            score_emotion: 12,
            transcription: "",
            feedback_farsi: isInstrumentMode
              ? "در فایل صوتی ارسال‌شده صدای ساز یا سیگنال واضحی شنیده نشد. لطفاً میکروفون را نزدیک ساز قرار دهید و پس از اطمینان از فعال بودن ورودی صدا دوباره بنوازید."
              : "در فایل صوتی ارسال‌شده صدایی شنیده نشد یا میکروفون در حالت سکوت بود. لطفاً مطمئن شوید میکروفون فعال است و با صدای رسا مجدداً ضبط کنید.",
            text_match_ok: false,
            literary_authentic: isTextRadioEligible,
            strengths: [],
            weaknesses: ["عدم دریافت سیگنال صوتی واضح از میکروفون"],
            step_by_step_exercises: isInstrumentMode
              ? [
                  "بررسی فعال بودن میکروفون و قرار دادن آن در فاصله ۲۰ تا ۴۰ سانتی‌متری صفحه یا دهانه ساز.",
                  "کوک کردن سیم‌ها یا بررسی نت مرجع با تیونر پیش از شروع ضبط.",
                  "نواختن یک جمله کوتاه با مترونوم ملایم و تاکید واضح روی ضرب اول.",
                ]
              : [
                  "بررسی فعال بودن میکروفون در تنظیمات مرورگر و سیستم.",
                  "نزدیک‌تر کردن میکروفون (حدود ۱۵ سانتی‌متر) و خواندن با صدای رسا.",
                  "انجام یک دم عمیق دیافراگمی پیش از فشردن دکمه ضبط.",
                ],
            radioEligible: isTextRadioEligible,
          });
        }

        const instruction = isInstrumentMode
          ? `
          به عنوان یک استاد مجرب موسیقی، نوازنده ارشد و داور تخصصی سازهای ایرانی و کلاسیک (تار، سه‌تار، سنتور، پیانو، گیتار، ویولن، کمانچه، نی و سازهای کوبه‌ای) فعالیت می‌کنی.

          شنیدن و تشخیص صادقانه فایل صوتی:
          ابتدا به فایل صوتی گوش بده و در فیلد transcription یک توصیف کوتاه و دقیق فارسی از آنچه واقعاً می‌شنوی بنویس (نوع ساز یا رنگ صوتی مثلاً ساز زهی مضرابی، کلاویه‌ای، بادی یا کوبه‌ای، فواصل ملودیک، سرعت و ریتم اجرا).
          نکته مهم: تمرین‌های هنرجویی، تک‌نوازی‌های خانگی، خط ملودی ساده یا نت‌های تک‌صدایی و سازهای آکوستیک یا دیجیتال همگی اجرای معتبر موسیقی محسوب می‌شوند؛ در این موارد حتماً text_match_ok را true بگذار، آنچه می‌شنوی را در transcription توصیف کن و با دقت و انصاف روی ۴ محور زیر نمره‌دهی کن.
          فقط در صورتی که فایل صوتی کاملاً بی‌صدا، خش‌خش محض یا گفتار عادی بدون هیچ نت یا ضرب موسیقی بود، transcription را خالی ("") بگذار، text_match_ok را false ثبت کن و score_overall را بین ۱۰ تا ۲۰ قرار بده.

          اطلاعات انتخابی هنرجو:
          نوع ساز: "${practiceText?.farsiCategory ?? "نوازندگی آزاد"}"
          عنوان قطعه یا دستگاه: "${practiceText?.title ?? "تکنوازی آزاد"}"
          مشخصات/کوک مرجع: "${practiceText?.suggestedTempo ?? ""}"
          توضیحات قطعه: "${practiceText?.text ?? ""}"

          محورهای چهارگانه امتیازدهی نوازندگی (بین ۱۰ تا ۱۰۰):
          ۱. کوک و دقت فواصل نُت‌ها (score_pitch): بررسی کوک بودن ساز، پرده‌گیری درست، عدم فالش شدن و ثبات گام/دستگاه.
          ۲. ریتم، تمپو و کشش زمانی (score_pacing): ثبات مترونومیک، دقت دیرند نت‌ها و نظم ضرب‌ها.
          ۳. تکنیک اجرایی و وضوح صدا (score_articulation): تمیزی مضراب/آرشه/انگشت‌گذاری/ضرب، شفافیت صدادهی و نبود گز یا لرزش مزاحم.
          ۴. حس موسیقی، دینامیک و جمله‌بندی (score_emotion): فراز و فرود ملایم/قوی، تنوع رنگ صوتی و زیبایی جمله‌بندی موسیقی.

          همچنین:
          - text_match_ok: آیا در فایل صوتی نت موسیقی، ملودی، ریتم یا صدای ساز شنیده می‌شود (true) یا کاملاً سکوت/نویز/صحبت بدون ساز است (false).
          - literary_authentic: آیا این اجرای موسیقی کیفیت قابل قبول برای بررسی و پخش رادیو نوا دارد (true) یا ناقص است (false).
          - حداقل ۳ تمرین عملی و تخصصی به فارسی برای بهبود کوک، ریتم یا تکنیک این ساز ارائه بده.

          تذکر: قالب خروجی دقیقاً منطبق بر مشخصات JSON درخواستی زیر باشد.
        `
          : (() => {
              const contextualBrief = practiceText
                ? `تمرین انتخاب‌شده توسط کاربر (${practiceText.isCustom ? "متن دلخواه ارسالی توسط کاربر" : "متن منتخب آرشیو"}):\nعنوان: "${practiceText.title ?? ""}"\nنویسنده/شاعر: "${practiceText.author ?? ""}"\nمتن مرجع: "${practiceText.text ?? ""}"\nموضوع تمرین: "${category === "singing" ? "خوانندگی و آواز سنتی" : "دکلمه، گویندگی و فن بیان"}"`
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

        const result = await callGeminiRest(
          env.GEMINI_API_KEY,
          {
            contents: [
              {
                role: "user",
                parts: [
                  {
                    inlineData: {
                      mimeType: cleanMimeType,
                      data: base64Audio,
                    },
                  },
                  { text: instruction },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: {
                type: "OBJECT",
                properties: {
                  score_overall: { type: "INTEGER", description: "میانگین وزنی کیفیت نهایی صدا بین 10 تا 100" },
                  score_pitch: { type: "INTEGER", description: "امتیاز پایداری گام صوتی یا کوک ساز بین 10 تا 100" },
                  score_pacing: { type: "INTEGER", description: "امتیاز ریتم، تمپو و مکث‌ها بین 10 تا 100" },
                  score_articulation: { type: "INTEGER", description: "امتیاز شفافیت تلفظ یا تکنیک نوازندگی بین 10 تا 100" },
                  score_emotion: { type: "INTEGER", description: "امتیاز احساس، طنین یا دینامیک اجرا بین 10 تا 100" },
                  transcription: {
                    type: "STRING",
                    description: isInstrumentMode
                      ? "توصیف کوتاه و صادقانه فارسی از صدا، نت‌ها یا نوع ساز شنیده‌شده در فایل صوتی"
                      : "متن دقیق پیاده شده از گفتار یا آواز",
                  },
                  feedback_farsi: { type: "STRING", description: "خلاصه ارزیابی و راهنمایی‌های مربی به زبان فارسی شیرین و صمیمی" },
                  text_match_ok: {
                    type: "BOOLEAN",
                    description: isInstrumentMode
                      ? "true اگر در صوت نت موسیقی، ملودی، ریتم یا صدای ساز شنیده می‌شود؛ فقط برای سکوت یا صحبت نامربوط false"
                      : "آیا اجرا واقعی و معتبر است و سکوت یا نویز یا صدای نامربوط نیست؟",
                  },
                  literary_authentic: { type: "BOOLEAN", description: "آیا اثر برای پخش رادیویی معتبر و ارزشمند است؟" },
                  strengths: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                    description: "لیست نقاط قوی و موفقیت اجرا",
                  },
                  weaknesses: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                    description: "لیست ایرادها یا فرصت‌های بهبود",
                  },
                  step_by_step_exercises: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                    description: "۳ گام تمرینی مشخص و کاربردی برای بهبود سریع پیش از تلاش بعدی",
                  },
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
                  "step_by_step_exercises",
                ],
              },
            },
          },
          22000
        );

        if (result.ok === false) {
          console.error("Worker analyze-audio Gemini error:", result.status, result.detail);
          return Response.json(
            {
              error: "ارتباط با سرور آنالیزور صوتی دچار اشکال شد. لطفاً اندازه ضبط را کوتاه‌تر کرده و دوباره تلاش کنید.",
              detail: result.detail,
            },
            { status: 500 }
          );
        }

        const jsonOutput = JSON.parse(result.text) as Record<string, unknown>;
        const minDescLen = isInstrumentMode ? 2 : 3;
        if (jsonOutput.text_match_ok === false || String(jsonOutput.transcription ?? "").trim().length < minDescLen) {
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
              title: String(practiceText.title ?? ""),
              author: String(practiceText.author ?? (isInstrumentMode ? "تک‌نوازی ساز" : "ادبیات فارسی")),
              farsiCategory: String(practiceText.farsiCategory ?? "دکلمه و آواز"),
              category: String(category ?? practiceText.category ?? ""),
              scoreOverall: Number(jsonOutput.score_overall),
              coachFeedback: String(jsonOutput.feedback_farsi ?? ""),
              durationSeconds: safeDuration,
              exp: Date.now() + 1000 * 60 * 30,
            },
            env.GEMINI_API_KEY
          );
        }

        return Response.json({
          ...jsonOutput,
          radioEligible: isTextRadioEligible,
          ...(radioEligibilityToken ? { radioEligibilityToken } : {}),
        });
      } catch (err) {
        console.error("Worker analyze-audio failed:", err);
        return Response.json(
          { error: "ارتباط با سرور آنالیزور صوتی دچار اشکال شد. لطفاً اندازه ضبط را کوتاه‌تر کرده و دوباره تلاش کنید." },
          { status: 500 }
        );
      }
    }

    // 2. Public Radio Broadcast Queue: List Approved Tracks Only
    if (url.pathname === "/api/radio/tracks" && request.method === "GET") {
      try {
        if (!env.RADIO_DB) {
          return Response.json({ configured: false, tracks: [] });
        }

        await ensureRadioSchema(env.RADIO_DB);
        const [trackRes, epRes] = await Promise.all([
          env.RADIO_DB.prepare(
            `SELECT id, performer_name, title, author, farsi_category, category, score_overall, coach_feedback, duration_seconds, likes, status, created_at
             FROM radio_tracks
             WHERE status = 'approved'
             ORDER BY created_at DESC
             LIMIT 30`
          ).all<D1RadioTrackRow>(),
          env.RADIO_DB.prepare(
            `SELECT id, title, summary, description, host_name, category_label,
                    duration_seconds, mime_type, byte_size, published_at
             FROM radio_episodes
             WHERE status = 'published' AND storage_type != 'none' AND byte_size > 0
             ORDER BY published_at DESC
             LIMIT 50`
          ).all<Record<string, unknown>>(),
        ]);
        const results = trackRes.results || [];
        const episodeRows = epRes.results || [];

        return Response.json({
          configured: true,
          tracks: results.map((row) => ({
            id: row.id,
            performerName: row.performer_name,
            title: row.title,
            author: row.author,
            farsiCategory: row.farsi_category,
            category: row.category || "",
            scoreOverall: row.score_overall,
            coachFeedback: row.coach_feedback,
            durationSeconds: row.duration_seconds,
            likes: row.likes,
            status: "approved",
            audioUrl: `/api/radio/audio/${row.id}`,
            createdAt: row.created_at,
          })),
          episodes: episodeRows.map((row) => ({
            id: String(row.id),
            title: String(row.title || ""),
            description: String(row.description || row.summary || ""),
            hostName: String(row.host_name || "رادیو نوا"),
            categoryLabel: String(row.category_label || ""),
            durationSeconds: Number(row.duration_seconds || 0),
            mimeType: String(row.mime_type || "audio/mpeg"),
            byteSize: Number(row.byte_size || 0),
            publishedAt: String(row.published_at || ""),
          })),
        }, { headers: { "Cache-Control": publicCacheControl("/api/radio/tracks")! } });
      } catch (err) {
        console.error("Radio tracks query failed:", err);
        return Response.json({ error: "خطا در دریافت فهرست پخش رادیو نوا." }, { status: 500 });
      }
    }

    // 3. Public Radio Broadcast Queue: Submit Qualified Performance (+90) -> Pending Admin Moderation
    if (url.pathname === "/api/radio/submit" && request.method === "POST") {
      try {
        if (!env.RADIO_DB) {
          return Response.json(
            { error: "پایگاه‌داده رادیو نوا (RADIO_DB) هنوز در تنظیمات کلادفلر متصل نشده است." },
            { status: 503 }
          );
        }
        if (!env.GEMINI_API_KEY) {
          return Response.json({ error: "کلید امنیتی سرور تعریف نشده است." }, { status: 500 });
        }

        const body = (await request.json()) as {
          performerName?: string;
          base64Audio?: string;
          mimeType?: string;
          radioEligibilityToken?: string;
        };

        const cleanName = typeof body.performerName === "string" ? body.performerName.trim() : "";
        if (cleanName.length < 2 || cleanName.length > 60) {
          return Response.json(
            { error: "لطفاً نام هنری یا نام و شهر خود را (۲ تا ۶۰ حرف) وارد کنید." },
            { status: 400 }
          );
        }
        if (!body.base64Audio || typeof body.base64Audio !== "string") {
          return Response.json({ error: "فایل صوتی برای ارسال به رادیو یافت نشد." }, { status: 400 });
        }
        if (body.base64Audio.length > 3_500_000) {
          return Response.json(
            { error: "حجم فایل صوتی برای پخش رادیویی بیش از حد مجاز است." },
            { status: 413 }
          );
        }

        const verified = await verifyRadioToken(
          body.radioEligibilityToken ?? "",
          env.GEMINI_API_KEY
        );
        if (!verified) {
          return Response.json(
            { error: "مجوز ارسال به رادیو معتبر نیست یا منقضی شده است. لطفاً دوباره ضبط و ارزیابی بگیرید." },
            { status: 403 }
          );
        }

        await ensureRadioSchema(env.RADIO_DB);

        const cleanMimeType =
          typeof body.mimeType === "string" && body.mimeType.startsWith("audio/")
            ? body.mimeType.split(";")[0]
            : "audio/webm";
        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        const audioBytes = base64ToUint8Array(body.base64Audio);
        const byteSize = audioBytes.byteLength;

        let storageType = "d1";
        let r2Key: string | null = null;

        if (env.RADIO_AUDIO) {
          storageType = "r2";
          const ext =
            cleanMimeType.includes("mpeg") || cleanMimeType.includes("mp3")
              ? "mp3"
              : cleanMimeType.includes("mp4")
                ? "m4a"
                : cleanMimeType.includes("ogg")
                  ? "ogg"
                  : cleanMimeType.includes("wav")
                    ? "wav"
                    : "webm";
          r2Key = `radio/${id}.${ext}`;
          await env.RADIO_AUDIO.put(r2Key, audioBytes, {
            httpMetadata: { contentType: cleanMimeType },
          });
        } else {
          const CHUNK_SIZE = 450_000;
          const totalChunks = Math.ceil(body.base64Audio.length / CHUNK_SIZE);
          for (let i = 0; i < totalChunks; i++) {
            const chunk = body.base64Audio.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
            await env.RADIO_DB.prepare(
              `INSERT INTO radio_audio_chunks (track_id, chunk_index, chunk_data) VALUES (?, ?, ?)`
            )
              .bind(id, i, chunk)
              .run();
          }
        }

        const requestUserId = (await getRequestUserId(request, env)) || "";

        await env.RADIO_DB.prepare(
          `INSERT INTO radio_tracks (
            id, performer_name, title, author, farsi_category, category, score_overall, coach_feedback,
            duration_seconds, mime_type, storage_type, r2_key, byte_size, likes, status, user_id, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'pending', ?, ?)`
        )
          .bind(
            id,
            cleanName,
            verified.title,
            verified.author,
            verified.farsiCategory,
            verified.category ?? "",
            verified.scoreOverall,
            verified.coachFeedback,
            verified.durationSeconds,
            cleanMimeType,
            storageType,
            r2Key,
            byteSize,
            requestUserId,
            createdAt
          )
          .run();

        return Response.json(
          {
            track: {
              id,
              performerName: cleanName,
              title: verified.title,
              author: verified.author,
              farsiCategory: verified.farsiCategory,
              category: verified.category ?? "",
              scoreOverall: verified.scoreOverall,
              coachFeedback: verified.coachFeedback,
              durationSeconds: verified.durationSeconds,
              likes: 0,
              status: "pending",
              audioUrl: `/api/radio/audio/${id}`,
              createdAt,
            },
          },
          { status: 201 }
        );
      } catch (err) {
        console.error("Worker radio submit failed:", err);
        return Response.json({ error: "خطا در ثبت اثر در صف تایید رادیو نوا." }, { status: 500 });
      }
    }

    // 3b. YouTube Podcast RSS 2.0 Feed (Approved + RSS-compatible formats only)
    if (url.pathname === "/api/radio/rss.xml" && request.method === "GET") {
      try {
        let rows: D1RadioTrackRow[] = [];
        let episodeRows: Array<Record<string, unknown>> = [];
        if (env.RADIO_DB) {
          await ensureRadioSchema(env.RADIO_DB);
          const [trackRes, epRes] = await Promise.all([
            env.RADIO_DB.prepare(
              `SELECT id, performer_name, title, author, farsi_category, category, score_overall, coach_feedback,
                      duration_seconds, mime_type, byte_size, created_at
               FROM radio_tracks
               WHERE status = 'approved'
               ORDER BY created_at DESC
               LIMIT 50`
            ).all<D1RadioTrackRow>(),
            env.RADIO_DB.prepare(
              `SELECT id, title, summary, description, host_name, category_label,
                      duration_seconds, mime_type, byte_size, published_at
               FROM radio_episodes
               WHERE status = 'published' AND storage_type != 'none' AND byte_size > 0
               ORDER BY published_at DESC
               LIMIT 50`
            ).all<Record<string, unknown>>(),
          ]);
          rows = trackRes.results || [];
          episodeRows = epRes.results || [];
        }

        const xml = buildPodcastRssXml({
          origin: url.origin,
          ownerEmail: env.PODCAST_OWNER_EMAIL || DEFAULT_PODCAST_OWNER_EMAIL,
          tracks: rows.map((row) => ({
            id: row.id,
            performerName: row.performer_name,
            title: row.title,
            author: row.author,
            farsiCategory: row.farsi_category,
            category: row.category || "",
            scoreOverall: row.score_overall,
            coachFeedback: row.coach_feedback,
            durationSeconds: row.duration_seconds,
            mimeType: row.mime_type,
            byteSize: row.byte_size || 0,
            createdAt: row.created_at,
          })),
          episodes: episodeRows.map((row) => ({
            id: String(row.id || ""),
            title: String(row.title || ""),
            description: String(row.description || ""),
            hostName: String(row.host_name || ""),
            categoryLabel: String(row.category_label || ""),
            durationSeconds: Number(row.duration_seconds || 0),
            mimeType: String(row.mime_type || ""),
            byteSize: Number(row.byte_size || 0),
            publishedAt: String(row.published_at || ""),
          })),
        });

        return new Response(xml, {
          headers: {
            "Content-Type": "application/rss+xml; charset=utf-8",
            "Cache-Control": publicCacheControl("/api/radio/rss.xml")!,
          },
        });
      } catch (err) {
        console.error("Worker podcast RSS failed:", err);
        return new Response("Failed to generate podcast RSS feed.", { status: 500 });
      }
    }

    // 3c. Dynamic SEO robots.txt & sitemap.xml
    if (url.pathname === "/robots.txt" && request.method === "GET") {
      return new Response(buildRobotsTxt(url.origin), {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    if (url.pathname === "/sitemap.xml" && request.method === "GET") {
      try {
        let rows: Array<{ id: string; created_at: string }> = [];
        let episodeRows: Array<{ id: string; title: string; published_at: string; updated_at: string; storage_type: string; transcript_chars: number }> = [];
        if (env.RADIO_DB) {
          await ensureRadioSchema(env.RADIO_DB);
          const [trackRes, epRes] = await Promise.all([
            env.RADIO_DB.prepare(
              `SELECT id, created_at FROM radio_tracks WHERE status = 'approved' ORDER BY created_at DESC LIMIT 500`
            ).all<{ id: string; created_at: string }>(),
            env.RADIO_DB.prepare(
              `SELECT id, title, published_at, updated_at, storage_type, LENGTH(COALESCE(transcript, '')) AS transcript_chars
               FROM radio_episodes WHERE status = 'published' ORDER BY published_at DESC LIMIT 500`
            ).all<{ id: string; title: string; published_at: string; updated_at: string; storage_type: string; transcript_chars: number }>(),
          ]);
          rows = trackRes.results || [];
          episodeRows = epRes.results || [];
        }
        const xml = buildSitemapXml(
          url.origin,
          rows.map((r) => ({ id: r.id, createdAt: r.created_at })),
          episodeRows.map((r) => ({
            id: r.id,
            publishedAt: r.published_at,
            updatedAt: r.updated_at,
            indexable: isEpisodeIndexable({
              hasAudio: String(r.storage_type || "none") !== "none",
              transcriptChars: Number(r.transcript_chars || 0),
              title: String(r.title || ""),
            }),
          }))
        );
        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": publicCacheControl("/sitemap.xml")!,
          },
        });
      } catch (err) {
        console.error("Worker sitemap.xml failed:", err);
        return new Response("Failed to generate sitemap.", { status: 500 });
      }
    }

    // 4. Radio Audio Stream (Approved public, or Admin Bearer for pending tracks)
    if (url.pathname.startsWith("/api/radio/audio/") && request.method === "GET") {
      try {
        if (!env.RADIO_DB) {
          return Response.json({ error: "رادیو آماده نیست." }, { status: 404 });
        }
        const rawId = decodeURIComponent(url.pathname.replace("/api/radio/audio/", "")).trim();
        const id = rawId.replace(/\.(wav|mp3|m4a|ogg|webm|flac)$/i, "");
        if (!id) {
          return Response.json({ error: "شناسه صوت نامعتبر است." }, { status: 400 });
        }

        await ensureRadioSchema(env.RADIO_DB);
        const row = await env.RADIO_DB.prepare(
          `SELECT mime_type, storage_type, r2_key, status FROM radio_tracks WHERE id = ?`
        )
          .bind(id)
          .first<{ mime_type: string; storage_type: string; r2_key: string | null; status?: string }>();

        if (!row) {
          return Response.json({ error: "فایل صوتی یافت نشد." }, { status: 404 });
        }

        const isApproved = (row.status ?? "approved") === "approved";
        if (!isApproved && !(await isRequestAdmin(request, env))) {
          return Response.json(
            { error: "این اثر هنوز در صف بررسی و تایید مدیر قرار دارد." },
            { status: 403 }
          );
        }

        const cacheControl = isApproved ? "public, max-age=31536000" : "private, no-store";

        if (row.storage_type === "r2" && row.r2_key && env.RADIO_AUDIO) {
          const obj = await env.RADIO_AUDIO.get(row.r2_key);
          if (!obj) {
            return Response.json({ error: "فایل صوتی در حافظه یافت نشد." }, { status: 404 });
          }
          return new Response(obj.body, {
            headers: {
              "Content-Type": row.mime_type || "audio/webm",
              "Accept-Ranges": "bytes",
              "Cache-Control": cacheControl,
            },
          });
        }

        const { results = [] } = await env.RADIO_DB.prepare(
          `SELECT chunk_data FROM radio_audio_chunks WHERE track_id = ? ORDER BY chunk_index ASC`
        )
          .bind(id)
          .all<{ chunk_data: string }>();

        if (results.length === 0) {
          return Response.json({ error: "فایل صوتی یافت نشد." }, { status: 404 });
        }

        const fullBase64 = results.map((c) => c.chunk_data).join("");
        const bytes = base64ToUint8Array(fullBase64);
        return new Response(bytes, {
          headers: {
            "Content-Type": row.mime_type || "audio/webm",
            "Accept-Ranges": "bytes",
            "Cache-Control": cacheControl,
          },
        });
      } catch (err) {
        console.error("Worker radio audio fetch failed:", err);
        return Response.json({ error: "خطا در پخش صوت." }, { status: 500 });
      }
    }

    // 5. Public Radio Broadcast Queue: Like Approved Track
    if (url.pathname.startsWith("/api/radio/like/") && request.method === "POST") {
      try {
        if (!env.RADIO_DB) {
          return Response.json({ error: "رادیو آماده نیست." }, { status: 503 });
        }
        const id = decodeURIComponent(url.pathname.replace("/api/radio/like/", "")).trim();
        if (!id) {
          return Response.json({ error: "شناسه اثر نامعتبر است." }, { status: 400 });
        }

        await ensureRadioSchema(env.RADIO_DB);
        await env.RADIO_DB.prepare(
          `UPDATE radio_tracks SET likes = likes + 1 WHERE id = ? AND status = 'approved'`
        )
          .bind(id)
          .run();
        const updated = await env.RADIO_DB.prepare(
          `SELECT likes FROM radio_tracks WHERE id = ? AND status = 'approved'`
        )
          .bind(id)
          .first<{ likes: number }>();

        if (!updated) {
          return Response.json({ error: "اثر یافت نشد." }, { status: 404 });
        }
        return Response.json({ likes: updated.likes });
      } catch (err) {
        console.error("Worker radio like failed:", err);
        return Response.json({ error: "خطا در ثبت پسند." }, { status: 500 });
      }
    }

    // 6. Admin Moderation Auth & Queue Endpoints
    if (url.pathname === "/api/radio/admin/status" && request.method === "GET") {
      try {
        const envPwd = getEnvAdminPassword(env);
        let storedHash: string | null = null;
        if (env.RADIO_DB) {
          await ensureRadioSchema(env.RADIO_DB);
          storedHash = await getStoredAdminHash(env.RADIO_DB);
        }
        const authenticated = await isRequestAdmin(request, env);
        return Response.json({
          needsBootstrap: !envPwd && !storedHash,
          usingEnvOverride: Boolean(envPwd),
          authenticated,
        });
      } catch (err) {
        console.error("Worker admin status failed:", err);
        return Response.json({ error: "خطا در بررسی وضعیت مدیریت." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/radio/admin/bootstrap" && request.method === "POST") {
      try {
        if (!env.RADIO_DB) {
          return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
        }
        const secret = getAdminSessionSecret(env);
        if (!secret) {
          return Response.json({ error: "کلید امنیتی سرور تعریف نشده است." }, { status: 500 });
        }

        await ensureRadioSchema(env.RADIO_DB);
        const envPwd = getEnvAdminPassword(env);
        const existingHash = await getStoredAdminHash(env.RADIO_DB);
        if (envPwd || existingHash) {
          return Response.json(
            { error: "رمز مدیریت قبلاً تنظیم شده است. لطفاً با رمز مدیر وارد شوید." },
            { status: 409 }
          );
        }

        const body = (await request.json()) as { password?: string };
        const password = typeof body.password === "string" ? body.password.trim() : "";
        if (password.length < 8 || password.length > 100) {
          return Response.json(
            { error: "رمز عبور مدیریت باید بین ۸ تا ۱۰۰ کاراکتر باشد." },
            { status: 400 }
          );
        }

        const passwordHash = await hashAdminPassword(password);
        await env.RADIO_DB.prepare(
          `INSERT INTO admin_settings (key, value, updated_at) VALUES ('admin_password_hash', ?, ?)`
        )
          .bind(passwordHash, new Date().toISOString())
          .run();

        const token = await signAdminSessionToken(secret);
        return Response.json({ token }, { status: 201 });
      } catch (err) {
        console.error("Worker admin bootstrap failed:", err);
        return Response.json({ error: "خطا در تنظیم رمز عبور مدیر." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/radio/admin/login" && request.method === "POST") {
      try {
        const secret = getAdminSessionSecret(env);
        if (!secret) {
          return Response.json({ error: "کلید امنیتی سرور تعریف نشده است." }, { status: 500 });
        }
        const body = (await request.json()) as { password?: string };
        const password = typeof body.password === "string" ? body.password.trim() : "";
        if (!password) {
          return Response.json({ error: "لطفاً رمز عبور مدیر را وارد کنید." }, { status: 400 });
        }

        const envPwd = getEnvAdminPassword(env);
        let isValid = false;
        if (envPwd) {
          isValid = constantTimeEqualStrings(password, envPwd);
        } else if (env.RADIO_DB) {
          await ensureRadioSchema(env.RADIO_DB);
          const storedHash = await getStoredAdminHash(env.RADIO_DB);
          if (!storedHash) {
            return Response.json({ error: "ابتدا رمز مدیریت اولیه را تعریف کنید." }, { status: 400 });
          }
          isValid = await verifyAdminPasswordHash(password, storedHash);
        }

        if (!isValid) {
          return Response.json({ error: "رمز عبور مدیریت نادرست است." }, { status: 401 });
        }

        const token = await signAdminSessionToken(secret);
        return Response.json({ token });
      } catch (err) {
        console.error("Worker admin login failed:", err);
        return Response.json({ error: "خطا در ورود مدیر." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/radio/admin/tracks" && request.method === "GET") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ tracks: [] });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const { results = [] } = await env.RADIO_DB.prepare(
          `SELECT id, performer_name, title, author, farsi_category, category, score_overall, coach_feedback, duration_seconds, likes, status, created_at
           FROM radio_tracks
           ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
           LIMIT 80`
        ).all<D1RadioTrackRow>();

        return Response.json({
          tracks: results.map((row) => ({
            id: row.id,
            performerName: row.performer_name,
            title: row.title,
            author: row.author,
            farsiCategory: row.farsi_category,
            category: row.category || "",
            scoreOverall: row.score_overall,
            coachFeedback: row.coach_feedback,
            durationSeconds: row.duration_seconds,
            likes: row.likes,
            status: row.status === "pending" ? "pending" : "approved",
            audioUrl: `/api/radio/audio/${row.id}`,
            createdAt: row.created_at,
          })),
        });
      } catch (err) {
        console.error("Worker admin tracks failed:", err);
        return Response.json({ error: "خطا در دریافت لیست مدیریت رادیو." }, { status: 500 });
      }
    }

    // Admin-only: add a studio-owned track (e.g. Studio Nava's own song) straight to the radio rotation.
    // Unlike /api/radio/submit it needs no coach-score token, accepts a fixed id and longer files,
    // and never auto-posts to Telegram. Re-importing the same id replaces it (idempotent for one-off workflows).
    if (url.pathname === "/api/radio/admin/tracks/import" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "رادیو آماده نیست." }, { status: 503 });
      }
      try {
        const body = (await request.json()) as {
          id?: string;
          title?: string;
          performerName?: string;
          author?: string;
          farsiCategory?: string;
          category?: string;
          description?: string;
          lyrics?: string;
          durationSeconds?: number;
          mimeType?: string;
          audioBase64?: string;
          status?: string;
        };
        const id = String(body.id || "").trim();
        const title = String(body.title || "").trim();
        const performerName = String(body.performerName || "").trim();
        const author = String(body.author || performerName).trim();
        const farsiCategory = String(body.farsiCategory || "").trim();
        const category = String(body.category || "").trim();
        const description = String(body.description || "").trim();
        const lyrics = String(body.lyrics || "").trim();
        const durationSeconds = Math.round(Number(body.durationSeconds) || 0);
        const mimeType = String(body.mimeType || "audio/mpeg").split(";")[0].trim();
        const status = body.status === "pending" ? "pending" : "approved";
        const audioBase64 = typeof body.audioBase64 === "string" ? body.audioBase64.replace(/\s+/g, "") : "";

        if (!/^track-[a-z0-9-]{3,70}$/.test(id)) {
          return Response.json({ error: "شناسه باید با track- شروع شود (حروف کوچک لاتین، عدد و خط تیره)." }, { status: 400 });
        }
        if (!title || title.length > 120 || !performerName || performerName.length > 80 || !farsiCategory) {
          return Response.json({ error: "عنوان، نام هنرمند و دسته فارسی لازم است." }, { status: 400 });
        }
        if (!mimeType.startsWith("audio/")) {
          return Response.json({ error: "نوع فایل صوتی نامعتبر است." }, { status: 400 });
        }
        if (durationSeconds < 8 || durationSeconds > 3600) {
          return Response.json({ error: "مدت صوت باید بین ۸ ثانیه و ۶۰ دقیقه باشد." }, { status: 400 });
        }
        if (!audioBase64 || audioBase64.length > 20_000_000) {
          return Response.json({ error: "فایل صوتی نیست یا بیش از ۱۵ مگابایت است." }, { status: 413 });
        }
        if (description.length > 2000 || lyrics.length > 8000) {
          return Response.json({ error: "توضیح یا متن ترانه بیش از حد طولانی است." }, { status: 400 });
        }

        await ensureRadioSchema(env.RADIO_DB);
        try {
          await env.RADIO_DB.prepare(`ALTER TABLE radio_tracks ADD COLUMN lyrics TEXT DEFAULT ''`).run();
        } catch {
          // Column already exists
        }

        const audioBytes = base64ToUint8Array(audioBase64);
        const byteSize = audioBytes.byteLength;
        let storageType = "d1";
        let r2Key: string | null = null;

        await env.RADIO_DB.prepare(`DELETE FROM radio_audio_chunks WHERE track_id = ?`).bind(id).run();
        if (env.RADIO_AUDIO) {
          storageType = "r2";
          const ext = mimeType.includes("mpeg") || mimeType.includes("mp3") ? "mp3" : mimeType.includes("mp4") ? "m4a" : "audio";
          r2Key = `radio/${id}.${ext}`;
          await env.RADIO_AUDIO.put(r2Key, audioBytes, { httpMetadata: { contentType: mimeType } });
        } else {
          const CHUNK_SIZE = 450_000;
          const total = Math.ceil(audioBase64.length / CHUNK_SIZE);
          for (let i = 0; i < total; i++) {
            await env.RADIO_DB.prepare(
              `INSERT INTO radio_audio_chunks (track_id, chunk_index, chunk_data) VALUES (?, ?, ?)`
            )
              .bind(id, i, audioBase64.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE))
              .run();
          }
        }

        const existing = await env.RADIO_DB.prepare(`SELECT created_at, likes FROM radio_tracks WHERE id = ?`)
          .bind(id)
          .first<{ created_at: string; likes: number }>();
        const createdAt = existing?.created_at || new Date().toISOString();
        const likes = Number(existing?.likes || 0);

        await env.RADIO_DB.prepare(
          `INSERT OR REPLACE INTO radio_tracks (
            id, performer_name, title, author, farsi_category, category, score_overall, coach_feedback,
            duration_seconds, mime_type, storage_type, r2_key, byte_size, likes, status, user_id, created_at, lyrics
          ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)`
        )
          .bind(
            id, performerName, title, author, farsiCategory, category, description,
            durationSeconds, mimeType, storageType, r2Key, byteSize, likes, status, createdAt, lyrics
          )
          .run();

        return Response.json({
          ok: true,
          id,
          status,
          byteSize,
          storageType,
          audioUrl: `/api/radio/audio/${id}`,
          stationUrl: `${url.origin}/?station=${id}`,
        });
      } catch (err) {
        console.error("Worker admin track import failed:", err);
        return Response.json({ error: "خطا در افزودن اثر به رادیو." }, { status: 500 });
      }
    }

    if (url.pathname.startsWith("/api/radio/admin/tracks/") && url.pathname.endsWith("/approve") && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "رادیو آماده نیست." }, { status: 503 });
      }
      try {
        const id = decodeURIComponent(
          url.pathname.replace("/api/radio/admin/tracks/", "").replace("/approve", "")
        ).trim();
        await ensureRadioSchema(env.RADIO_DB);
        const row = await env.RADIO_DB.prepare(
          `SELECT id, performer_name, title, author, farsi_category, score_overall, mime_type, storage_type, r2_key, status, user_id
           FROM radio_tracks WHERE id = ?`
        )
          .bind(id)
          .first<D1RadioTrackRow & { user_id?: string | null }>();

        if (!row) {
          return Response.json({ error: "اثر مورد نظر یافت نشد." }, { status: 404 });
        }

        await env.RADIO_DB.prepare(`UPDATE radio_tracks SET status = 'approved' WHERE id = ?`)
          .bind(id)
          .run();

        if (row.status === "pending" && row.user_id) {
          try {
            const prevStreak = await readWorkerUserStreak(env.RADIO_DB, row.user_id);
            const awarded = applyStreakActivity(prevStreak, { type: "radio_approved" });
            await writeWorkerUserStreak(env.RADIO_DB, row.user_id, awarded.next);
          } catch {
            // Non-fatal
          }
        }

        // Trigger optional Telegram Channel auto-post only once upon Admin approval
        if (row.status === "pending" && env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHANNEL_ID) {
          try {
            let audioBytes: Uint8Array | null = null;
            if (row.storage_type === "r2" && row.r2_key && env.RADIO_AUDIO) {
              const obj = await env.RADIO_AUDIO.get(row.r2_key);
              if (obj) {
                audioBytes = new Uint8Array(await obj.arrayBuffer());
              }
            } else {
              const { results = [] } = await env.RADIO_DB.prepare(
                `SELECT chunk_data FROM radio_audio_chunks WHERE track_id = ? ORDER BY chunk_index ASC`
              )
                .bind(id)
                .all<{ chunk_data: string }>();
              if (results.length > 0) {
                audioBytes = base64ToUint8Array(results.map((c) => c.chunk_data).join(""));
              }
            }

            if (audioBytes) {
              const caption = [
                `🎙️ اثر تاییدشده در رادیو نوا (+۹۰)`,
                `👤 هنرمند: ${row.performer_name}`,
                `📜 اثر: ${row.title} (${row.author})`,
                `⭐ امتیاز ارزیابی هوشمند: ${row.score_overall}%`,
                `🎧 شنیدن آنلاین: ${url.origin}/?station=${id}`,
              ].join("\n");
              const ext = row.mime_type.includes("mp4")
                ? "m4a"
                : row.mime_type.includes("ogg")
                  ? "ogg"
                  : row.mime_type.includes("wav")
                    ? "wav"
                    : "webm";
              const form = new FormData();
              form.append("chat_id", env.TELEGRAM_CHANNEL_ID);
              form.append("caption", caption);
              const audioBlob = new Blob([audioBytes.buffer as ArrayBuffer], { type: row.mime_type });
              form.append("audio", audioBlob, `nava-${id}.${ext}`);
              form.append("title", row.title);
              form.append("performer", row.performer_name);
              await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendAudio`, {
                method: "POST",
                body: form,
                signal: AbortSignal.timeout(8000),
              });
            }
          } catch {
            // Non-blocking
          }
        }

        return Response.json({ ok: true, id, status: "approved" });
      } catch (err) {
        console.error("Worker admin approve failed:", err);
        return Response.json({ error: "خطا در تایید و انتشار اثر." }, { status: 500 });
      }
    }

    if (url.pathname.startsWith("/api/radio/admin/tracks/") && request.method === "DELETE") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "رادیو آماده نیست." }, { status: 503 });
      }
      try {
        const id = decodeURIComponent(url.pathname.replace("/api/radio/admin/tracks/", "")).trim();
        await ensureRadioSchema(env.RADIO_DB);
        const row = await env.RADIO_DB.prepare(
          `SELECT id, storage_type, r2_key FROM radio_tracks WHERE id = ?`
        )
          .bind(id)
          .first<{ id: string; storage_type: string; r2_key: string | null }>();

        if (!row) {
          return Response.json({ error: "اثر مورد نظر یافت نشد." }, { status: 404 });
        }

        if (row.storage_type === "r2" && row.r2_key && env.RADIO_AUDIO && env.RADIO_AUDIO.delete) {
          try {
            await env.RADIO_AUDIO.delete(row.r2_key);
          } catch {
            // Ignore R2 delete errors
          }
        }
        await env.RADIO_DB.prepare(`DELETE FROM radio_audio_chunks WHERE track_id = ?`).bind(id).run();
        await env.RADIO_DB.prepare(`DELETE FROM radio_tracks WHERE id = ?`).bind(id).run();
        return Response.json({ ok: true, id });
      } catch (err) {
        console.error("Worker admin delete failed:", err);
        return Response.json({ error: "خطا در حذف اثر." }, { status: 500 });
      }
    }

    // 6b. User Registration, Login, Profile & Synced Practice History (D1)
    if (url.pathname === "/api/auth/register" && request.method === "POST") {
      try {
        if (!env.RADIO_DB) {
          return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
        }
        const secret = getUserSessionSecret(env);
        if (!secret) {
          return Response.json({ error: "کلید امنیتی سرور تعریف نشده است." }, { status: 500 });
        }

        const body = (await request.json()) as Record<string, unknown>;
        const displayName = typeof body.displayName === "string" ? body.displayName.trim().slice(0, 60) : "";
        const password = typeof body.password === "string" ? body.password : "";
        const rawIdentifier = typeof body.identifier === "string" ? body.identifier.trim() : "";

        let email = normalizeUserEmail(body.email);
        let phone = normalizeUserPhone(body.phone);
        if (rawIdentifier && !email && !phone) {
          const parsed = parseLoginIdentifier(rawIdentifier);
          if (parsed?.kind === "email") email = parsed.value;
          if (parsed?.kind === "phone") phone = parsed.value;
        }

        if (displayName.length < 2) {
          return Response.json({ error: "نام یا نام هنری باید حداقل ۲ کاراکتر باشد." }, { status: 400 });
        }
        if (!email && !phone) {
          return Response.json({ error: "لطفاً یک ایمیل معتبر یا شماره تلفن همراه وارد کنید." }, { status: 400 });
        }
        if (password.length < 8 || password.length > 128) {
          return Response.json({ error: "رمز عبور باید بین ۸ تا ۱۲۸ کاراکتر باشد." }, { status: 400 });
        }

        await ensureRadioSchema(env.RADIO_DB);
        if (email) {
          const dupEmail = await env.RADIO_DB.prepare(`SELECT id FROM users WHERE email = ?`)
            .bind(email)
            .first<{ id: string }>();
          if (dupEmail) {
            return Response.json({ error: "این ایمیل قبلاً ثبت شده است. لطفاً وارد شوید." }, { status: 409 });
          }
        }
        if (phone) {
          const dupPhone = await env.RADIO_DB.prepare(`SELECT id FROM users WHERE phone = ?`)
            .bind(phone)
            .first<{ id: string }>();
          if (dupPhone) {
            return Response.json({ error: "این شماره تماس قبلاً ثبت شده است. لطفاً وارد شوید." }, { status: 409 });
          }
        }

        const id = crypto.randomUUID();
        const now = new Date().toISOString();
        const passwordHash = await hashUserPassword(password);
        const specialty = sanitizeSpecialty(body.specialty);
        const favoriteInstrument =
          typeof body.favoriteInstrument === "string" ? body.favoriteInstrument.trim().slice(0, 60) : "";
        const avatarId = sanitizeAvatarId(body.avatarId);

        await env.RADIO_DB.prepare(
          `INSERT INTO users (
            id, display_name, email, phone, password_hash, specialty, favorite_instrument, bio, avatar_id, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?)`
        )
          .bind(id, displayName, email, phone, passwordHash, specialty, favoriteInstrument, avatarId, now, now)
          .run();

        const initialStreak = mergeGuestTrialIntoNewAccount(body.guestStreak);
        await writeWorkerUserStreak(env.RADIO_DB, id, initialStreak);

        const token = await signUserSessionToken(id, secret);
        return Response.json(
          {
            token,
            user: {
              id,
              displayName,
              email,
              phone,
              specialty,
              favoriteInstrument,
              bio: "",
              avatarId,
              createdAt: now,
              updatedAt: now,
            },
            history: [],
            radioTracks: [],
            streak: initialStreak,
          },
          { status: 201 }
        );
      } catch (err) {
        console.error("Worker user registration failed:", err);
        return Response.json({ error: "خطا در ایجاد حساب کاربری." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/auth/login" && request.method === "POST") {
      try {
        if (!env.RADIO_DB) {
          return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
        }
        const secret = getUserSessionSecret(env);
        if (!secret) {
          return Response.json({ error: "کلید امنیتی سرور تعریف نشده است." }, { status: 500 });
        }

        const body = (await request.json()) as Record<string, unknown>;
        const parsedId = parseLoginIdentifier(body.identifier);
        const password = typeof body.password === "string" ? body.password : "";
        if (!parsedId || !password) {
          return Response.json({ error: "لطفاً ایمیل یا شماره تماس و رمز عبور را وارد کنید." }, { status: 400 });
        }

        await ensureRadioSchema(env.RADIO_DB);
        const row =
          parsedId.kind === "email"
            ? await env.RADIO_DB.prepare(`SELECT * FROM users WHERE email = ?`).bind(parsedId.value).first<D1UserRow>()
            : await env.RADIO_DB.prepare(`SELECT * FROM users WHERE phone = ?`).bind(parsedId.value).first<D1UserRow>();

        if (!row || !(await verifyUserPasswordHash(password, row.password_hash))) {
          return Response.json({ error: "ایمیل/شماره تماس یا رمز عبور نادرست است." }, { status: 401 });
        }

        const token = await signUserSessionToken(row.id, secret);
        const { results: histRows = [] } = await env.RADIO_DB.prepare(
          `SELECT * FROM user_practice_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`
        )
          .bind(row.id)
          .all<D1UserHistoryRow>();

        const { results: trackRows = [] } = await env.RADIO_DB.prepare(
          `SELECT id, performer_name, title, author, farsi_category, category, score_overall, coach_feedback, duration_seconds, likes, status, created_at
           FROM radio_tracks WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`
        )
          .bind(row.id)
          .all<D1RadioTrackRow>();

        const streak = await readWorkerUserStreak(env.RADIO_DB, row.id);
        return Response.json({
          token,
          user: toPublicWorkerUser(row),
          history: histRows.map(mapWorkerHistoryRow),
          radioTracks: trackRows.map((t) => ({
            id: t.id,
            performerName: t.performer_name,
            title: t.title,
            author: t.author,
            farsiCategory: t.farsi_category,
            category: t.category || "",
            scoreOverall: t.score_overall,
            coachFeedback: t.coach_feedback,
            durationSeconds: t.duration_seconds,
            likes: t.likes,
            status: t.status === "pending" ? "pending" : "approved",
            audioUrl: `/api/radio/audio/${t.id}`,
            createdAt: t.created_at,
          })),
          streak,
        });
      } catch (err) {
        console.error("Worker user login failed:", err);
        return Response.json({ error: "خطا در ورود به حساب کاربری." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/auth/me" && request.method === "GET") {
      const userId = await getRequestUserId(request, env);
      if (!userId) {
        return Response.json({ error: "نشست کاربری معتبر نیست." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const row = await env.RADIO_DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(userId).first<D1UserRow>();
        if (!row) {
          return Response.json({ error: "حساب کاربری یافت نشد." }, { status: 401 });
        }
        const { results: histRows = [] } = await env.RADIO_DB.prepare(
          `SELECT * FROM user_practice_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`
        )
          .bind(userId)
          .all<D1UserHistoryRow>();

        const { results: trackRows = [] } = await env.RADIO_DB.prepare(
          `SELECT id, performer_name, title, author, farsi_category, category, score_overall, coach_feedback, duration_seconds, likes, status, created_at
           FROM radio_tracks WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`
        )
          .bind(userId)
          .all<D1RadioTrackRow>();

        const streak = await readWorkerUserStreak(env.RADIO_DB, userId);
        return Response.json({
          user: toPublicWorkerUser(row),
          history: histRows.map(mapWorkerHistoryRow),
          radioTracks: trackRows.map((t) => ({
            id: t.id,
            performerName: t.performer_name,
            title: t.title,
            author: t.author,
            farsiCategory: t.farsi_category,
            category: t.category || "",
            scoreOverall: t.score_overall,
            coachFeedback: t.coach_feedback,
            durationSeconds: t.duration_seconds,
            likes: t.likes,
            status: t.status === "pending" ? "pending" : "approved",
            audioUrl: `/api/radio/audio/${t.id}`,
            createdAt: t.created_at,
          })),
          streak,
        });
      } catch (err) {
        console.error("Worker user me failed:", err);
        return Response.json({ error: "خطا در دریافت پروفایل کاربر." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/auth/profile" && request.method === "PUT") {
      const userId = await getRequestUserId(request, env);
      if (!userId) {
        return Response.json({ error: "لطفاً ابتدا وارد حساب کاربری شوید." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        const body = (await request.json()) as Record<string, unknown>;
        const displayName = typeof body.displayName === "string" ? body.displayName.trim().slice(0, 60) : "";
        if (displayName.length < 2) {
          return Response.json({ error: "نام هنری باید حداقل ۲ کاراکتر باشد." }, { status: 400 });
        }

        const rawEmail = typeof body.email === "string" ? body.email.trim() : "";
        const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
        const email = rawEmail ? normalizeUserEmail(rawEmail) : null;
        const phone = rawPhone ? normalizeUserPhone(rawPhone) : null;

        if (rawEmail && !email) {
          return Response.json({ error: "فرمت ایمیل واردشده معتبر نیست." }, { status: 400 });
        }
        if (rawPhone && !phone) {
          return Response.json({ error: "فرمت شماره تماس معتبر نیست." }, { status: 400 });
        }
        if (!email && !phone) {
          return Response.json({ error: "حداقل ایمیل یا شماره تماس باید در پروفایل ثبت باشد." }, { status: 400 });
        }

        await ensureRadioSchema(env.RADIO_DB);
        const existing = await env.RADIO_DB.prepare(`SELECT * FROM users WHERE id = ?`).bind(userId).first<D1UserRow>();
        if (!existing) {
          return Response.json({ error: "حساب کاربری یافت نشد." }, { status: 404 });
        }

        if (email) {
          const dup = await env.RADIO_DB.prepare(`SELECT id FROM users WHERE email = ? AND id != ?`)
            .bind(email, userId)
            .first<{ id: string }>();
          if (dup) {
            return Response.json({ error: "این ایمیل برای حساب دیگری ثبت شده است." }, { status: 409 });
          }
        }
        if (phone) {
          const dup = await env.RADIO_DB.prepare(`SELECT id FROM users WHERE phone = ? AND id != ?`)
            .bind(phone, userId)
            .first<{ id: string }>();
          if (dup) {
            return Response.json({ error: "این شماره تماس برای حساب دیگری ثبت شده است." }, { status: 409 });
          }
        }

        const specialty = sanitizeSpecialty(body.specialty);
        const favoriteInstrument =
          typeof body.favoriteInstrument === "string" ? body.favoriteInstrument.trim().slice(0, 60) : "";
        const bio = typeof body.bio === "string" ? body.bio.trim().slice(0, 280) : "";
        const avatarId =
          body.avatarId === undefined
            ? sanitizeAvatarId(existing.avatar_id)
            : sanitizeAvatarId(body.avatarId);
        const updatedAt = new Date().toISOString();

        await env.RADIO_DB.prepare(
          `UPDATE users SET display_name = ?, email = ?, phone = ?, specialty = ?, favorite_instrument = ?, bio = ?, avatar_id = ?, updated_at = ? WHERE id = ?`
        )
          .bind(displayName, email, phone, specialty, favoriteInstrument, bio, avatarId, updatedAt, userId)
          .run();

        return Response.json({
          user: {
            id: userId,
            displayName,
            email,
            phone,
            specialty,
            favoriteInstrument,
            bio,
            avatarId,
            createdAt: existing.created_at,
            updatedAt,
          },
        });
      } catch (err) {
        console.error("Worker profile update failed:", err);
        return Response.json({ error: "خطا در به‌روزرسانی پروفایل." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/auth/history" && request.method === "POST") {
      const userId = await getRequestUserId(request, env);
      if (!userId) {
        return Response.json({ error: "لطفاً ابتدا وارد حساب کاربری شوید." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        const b = (await request.json()) as Record<string, unknown>;
        const rawId = typeof b.id === "string" && b.id.trim() ? b.id.trim().slice(0, 60) : `hist-${Date.now()}`;
        const rowId = `${userId}:${rawId}`;
        const date = typeof b.date === "string" ? b.date.slice(0, 40) : new Date().toLocaleDateString("fa-IR");
        const title = typeof b.title === "string" ? b.title.trim().slice(0, 120) : "تمرین نوا";
        const category =
          b.category === "singing" || b.category === "dialogue" || b.category === "instrument"
            ? b.category
            : "voiceover";
        const scoreOverall = Math.max(0, Math.min(100, Number(b.score_overall) || 0));
        const scorePitch = Math.max(0, Math.min(100, Number(b.score_pitch) || 0));
        const scorePacing = Math.max(0, Math.min(100, Number(b.score_pacing) || 0));
        const scoreArticulation = Math.max(0, Math.min(100, Number(b.score_articulation) || 0));
        const scoreEmotion = Math.max(0, Math.min(100, Number(b.score_emotion) || 0));
        const durationSeconds = Math.max(0, Math.round(Number(b.durationSeconds) || 0));
        const radioQualified = b.radioQualified ? 1 : 0;
        const createdAt = new Date().toISOString();

        await ensureRadioSchema(env.RADIO_DB);
        await env.RADIO_DB.prepare(
          `INSERT OR REPLACE INTO user_practice_history (
            id, user_id, date, title, category, score_overall, score_pitch, score_pacing,
            score_articulation, score_emotion, duration_seconds, radio_qualified, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            rowId,
            userId,
            date,
            title,
            category,
            scoreOverall,
            scorePitch,
            scorePacing,
            scoreArticulation,
            scoreEmotion,
            durationSeconds,
            radioQualified,
            createdAt
          )
          .run();

        return Response.json({ ok: true }, { status: 201 });
      } catch (err) {
        console.error("Worker history save failed:", err);
        return Response.json({ error: "خطا در ذخیره تاریخچه تمرین." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/auth/history" && request.method === "DELETE") {
      const userId = await getRequestUserId(request, env);
      if (!userId) {
        return Response.json({ error: "نشست کاربری معتبر نیست." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);
        await env.RADIO_DB.prepare(`DELETE FROM user_practice_history WHERE user_id = ?`).bind(userId).run();
        return Response.json({ ok: true });
      } catch (err) {
        console.error("Worker history delete failed:", err);
        return Response.json({ error: "خطا در پاک‌سازی تاریخچه حساب." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/auth/streak" && request.method === "GET") {
      const userId = await getRequestUserId(request, env);
      if (!userId) {
        return Response.json({ error: "نشست کاربری معتبر نیست." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const streak = await readWorkerUserStreak(env.RADIO_DB, userId);
        return Response.json({ streak });
      } catch (err) {
        console.error("Worker streak get failed:", err);
        return Response.json({ error: "خطا در دریافت اطلاعات استمرار و امتیاز." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/auth/streak/event" && request.method === "POST") {
      const userId = await getRequestUserId(request, env);
      if (!userId) {
        return Response.json({ error: "لطفاً ابتدا وارد حساب کاربری شوید." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        const body = (await request.json()) as Record<string, unknown>;
        const allowedTypes: XpActivityType[] = [
          "analysis",
          "breath",
          "karaoke",
          "instrument",
          "share_site",
        ];
        const rawType = typeof body.type === "string" ? body.type : "";
        if (!allowedTypes.includes(rawType as XpActivityType)) {
          return Response.json({ error: "نوع فعالیت نامعتبر است." }, { status: 400 });
        }
        const score = Math.max(0, Math.min(100, Math.round(Number(body.score) || 0)));
        const isWeeklyChallenge = Boolean(body.isWeeklyChallenge);
        await ensureRadioSchema(env.RADIO_DB);
        const prev = await readWorkerUserStreak(env.RADIO_DB, userId);
        const result = applyStreakActivity(prev, {
          type: rawType as XpActivityType,
          score,
          isWeeklyChallenge,
        });
        await writeWorkerUserStreak(env.RADIO_DB, userId, result.next);
        return Response.json({
          streak: result.next,
          gainedXp: result.gainedXp,
          questBonusXp: result.questBonusXp,
          freezeUsed: result.freezeUsed,
          freezeEarned: result.freezeEarned,
          message: result.message,
        });
      } catch (err) {
        console.error("Worker streak event failed:", err);
        return Response.json({ error: "خطا در ثبت امتیاز و استمرار." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/auth/streak/freeze" && request.method === "POST") {
      const userId = await getRequestUserId(request, env);
      if (!userId) {
        return Response.json({ error: "لطفاً ابتدا وارد حساب کاربری شوید." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const prev = await readWorkerUserStreak(env.RADIO_DB, userId);
        const bought = purchaseStreakFreeze(prev);
        if (!bought.ok) {
          return Response.json({ error: bought.error || "امکان دریافت محافظ استمرار وجود ندارد." }, { status: 400 });
        }
        await writeWorkerUserStreak(env.RADIO_DB, userId, bought.next);
        return Response.json({ streak: bought.next, message: "یک محافظ استمرار (Streak Freeze) فعال شد." });
      } catch (err) {
        console.error("Worker streak freeze failed:", err);
        return Response.json({ error: "خطا در فعال‌سازی محافظ استمرار." }, { status: 500 });
      }
    }

    // 6c. Public & Admin Site Configuration + Admin Overview Dashboard (D1)
    if (url.pathname === "/api/site-config" && request.method === "GET") {
      try {
        if (env.RADIO_DB) {
          await ensureRadioSchema(env.RADIO_DB);
        }
        const config = await readWorkerSiteConfig(env.RADIO_DB);
        return Response.json({ config });
      } catch {
        return Response.json({ config: { ...DEFAULT_SITE_CONFIG } });
      }
    }

    if (url.pathname === "/api/admin/site-config" && request.method === "PUT") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const current = await readWorkerSiteConfig(env.RADIO_DB);
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const now = new Date().toISOString();
        const updated = sanitizeSiteConfig({ ...body, updatedAt: now }, current);
        await env.RADIO_DB.prepare(
          `INSERT OR REPLACE INTO admin_settings (key, value, updated_at) VALUES ('site_config', ?, ?)`
        )
          .bind(JSON.stringify(updated), now)
          .run();
        return Response.json({ config: updated });
      } catch (err) {
        console.error("Worker admin site-config failed:", err);
        return Response.json({ error: "خطا در ذخیره تنظیمات سایت و تبلیغات." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/admin/overview" && request.method === "GET") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({
          stats: {
            totalUsers: 0,
            totalAnalyses: 0,
            totalTracks: 0,
            pendingTracks: 0,
            approvedTracks: 0,
            totalLikes: 0,
            avgScoreOverall: 0,
            rssCompatibleCount: 0,
          },
          users: [],
          tracks: [],
          siteConfig: { ...DEFAULT_SITE_CONFIG },
        });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);

        const [usersRes, tracksRes, histStatsRes, siteConfig] = await Promise.all([
          env.RADIO_DB.prepare(
            `SELECT id, display_name, email, phone, specialty, favorite_instrument, bio, avatar_id, created_at, updated_at
             FROM users
             ORDER BY created_at DESC
             LIMIT 200`
          ).all<Omit<D1UserRow, "password_hash">>(),
          env.RADIO_DB.prepare(
            `SELECT id, performer_name, title, author, farsi_category, category, score_overall, coach_feedback,
                    duration_seconds, mime_type, byte_size, likes, status, user_id, created_at
             FROM radio_tracks
             ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
             LIMIT 100`
          ).all<D1RadioTrackRow>(),
          env.RADIO_DB.prepare(
            `SELECT user_id, COUNT(*) AS cnt, MAX(score_overall) AS best_score, AVG(score_overall) AS avg_score
             FROM user_practice_history
             GROUP BY user_id`
          ).all<{ user_id: string; cnt: number; best_score: number; avg_score: number }>(),
          readWorkerSiteConfig(env.RADIO_DB),
        ]);

        const usersRows = usersRes.results || [];
        const tracksRows = tracksRes.results || [];
        const histStatsRows = histStatsRes.results || [];

        const userHistMap = new Map<string, { count: number; bestScore: number }>();
        let totalAnalyses = 0;
        for (const hs of histStatsRows) {
          const count = Number(hs.cnt) || 0;
          totalAnalyses += count;
          userHistMap.set(hs.user_id, {
            count,
            bestScore: Number(hs.best_score) || 0,
          });
        }

        const userTrackCountMap = new Map<string, number>();
        let pendingTracks = 0;
        let approvedTracks = 0;
        let totalLikes = 0;
        let rssCompatibleCount = 0;
        let trackScoreSum = 0;

        for (const t of tracksRows) {
          if (t.user_id) {
            userTrackCountMap.set(t.user_id, (userTrackCountMap.get(t.user_id) || 0) + 1);
          }
          const isApproved = (t.status ?? "approved") === "approved";
          if (isApproved) {
            approvedTracks += 1;
            if (normalizeRssAudioMime(t.mime_type)) rssCompatibleCount += 1;
          } else {
            pendingTracks += 1;
          }
          totalLikes += Number(t.likes) || 0;
          trackScoreSum += Number(t.score_overall) || 0;
        }

        const avgScoreOverall =
          tracksRows.length > 0 ? Math.round(trackScoreSum / tracksRows.length) : 0;

        const users = usersRows.map((u) => {
          const hs = userHistMap.get(u.id) || { count: 0, bestScore: 0 };
          return {
            id: u.id,
            displayName: u.display_name,
            email: u.email || null,
            phone: u.phone || null,
            specialty: sanitizeSpecialty(u.specialty),
            favoriteInstrument: u.favorite_instrument || "",
            bio: u.bio || "",
            avatarId: sanitizeAvatarId(u.avatar_id),
            createdAt: u.created_at,
            updatedAt: u.updated_at,
            practiceCount: hs.count,
            bestScore: hs.bestScore,
            trackCount: userTrackCountMap.get(u.id) || 0,
          };
        });

        const tracks = tracksRows.map((t) => ({
          id: t.id,
          performerName: t.performer_name,
          title: t.title,
          author: t.author,
          farsiCategory: t.farsi_category,
          category: t.category || "",
          scoreOverall: t.score_overall,
          coachFeedback: t.coach_feedback,
          durationSeconds: t.duration_seconds,
          mimeType: t.mime_type,
          byteSize: t.byte_size || 0,
          likes: t.likes,
          status: t.status === "pending" ? "pending" : "approved",
          audioUrl: `/api/radio/audio/${t.id}`,
          createdAt: t.created_at,
        }));

        return Response.json({
          stats: {
            totalUsers: users.length,
            totalAnalyses,
            totalTracks: tracks.length,
            pendingTracks,
            approvedTracks,
            totalLikes,
            avgScoreOverall,
            rssCompatibleCount,
          },
          users,
          tracks,
          siteConfig,
        });
      } catch (err) {
        console.error("Worker admin overview failed:", err);
        return Response.json({ error: "خطا در دریافت گزارش کلی پنل مدیریت." }, { status: 500 });
      }
    }

    if (url.pathname.startsWith("/api/admin/users/") && request.method === "DELETE") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        const targetId = decodeURIComponent(url.pathname.replace("/api/admin/users/", "")).trim();
        if (!targetId) {
          return Response.json({ error: "شناسه کاربر نامعتبر است." }, { status: 400 });
        }
        await ensureRadioSchema(env.RADIO_DB);
        const existing = await env.RADIO_DB.prepare(`SELECT id FROM users WHERE id = ?`)
          .bind(targetId)
          .first<{ id: string }>();
        if (!existing) {
          return Response.json({ error: "کاربر مورد نظر یافت نشد." }, { status: 404 });
        }
        await env.RADIO_DB.prepare(`DELETE FROM user_practice_history WHERE user_id = ?`).bind(targetId).run();
        await env.RADIO_DB.prepare(`DELETE FROM users WHERE id = ?`).bind(targetId).run();
        return Response.json({ ok: true, id: targetId });
      } catch (err) {
        console.error("Worker admin user delete failed:", err);
        return Response.json({ error: "خطا در حذف حساب کاربری." }, { status: 500 });
      }
    }

    // 6d. Public Weekly Content & AI Admin Agent Endpoints (D1)
    if (url.pathname === "/api/content/active" && request.method === "GET") {
      try {
        if (env.RADIO_DB) await ensureRadioSchema(env.RADIO_DB);
        const weeklyContent = await readWorkerWeeklyContent(env.RADIO_DB);
        return Response.json({ weeklyContent });
      } catch {
        return Response.json({ weeklyContent: null });
      }
    }

    if (url.pathname === "/api/admin/agent/state" && request.method === "GET") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      try {
        if (env.RADIO_DB) await ensureRadioSchema(env.RADIO_DB);
        const [agentState, activeContent] = await Promise.all([
          readWorkerAgentState(env.RADIO_DB),
          readWorkerWeeklyContent(env.RADIO_DB),
        ]);
        return Response.json({
          agentState,
          activeContent,
          telegramConfigured: Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHANNEL_ID),
        });
      } catch (err) {
        console.error("Worker agent state failed:", err);
        return Response.json({ error: "خطا در دریافت وضعیت ایجنت هوشمند." }, { status: 500 });
      }
    }

    if (
      url.pathname.startsWith("/api/admin/agent/review-track/") &&
      request.method === "POST"
    ) {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      if (!env.GEMINI_API_KEY) {
        return Response.json({ error: "کلید GEMINI_API_KEY در تنظیمات Cloudflare تعریف نشده است." }, { status: 500 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        const trackId = decodeURIComponent(
          url.pathname.replace("/api/admin/agent/review-track/", "")
        ).trim();
        await ensureRadioSchema(env.RADIO_DB);
        const row = await env.RADIO_DB.prepare(
          `SELECT id, performer_name, title, author, farsi_category, score_overall, coach_feedback,
                  duration_seconds, mime_type, storage_type, r2_key
           FROM radio_tracks WHERE id = ?`
        )
          .bind(trackId)
          .first<D1RadioTrackRow>();
        if (!row) {
          return Response.json({ error: "اثر مورد نظر یافت نشد." }, { status: 404 });
        }

        const parts: Array<Record<string, unknown>> = [];
        let audioInspected = false;
        try {
          if (row.storage_type === "r2" && row.r2_key && env.RADIO_AUDIO) {
            const obj = await env.RADIO_AUDIO.get(row.r2_key);
            if (obj) {
              const buf = new Uint8Array(await obj.arrayBuffer());
              if (buf.byteLength > 0 && buf.byteLength <= 2_500_000) {
                let binary = "";
                for (let i = 0; i < buf.length; i++) binary += String.fromCharCode(buf[i]);
                parts.push({
                  inlineData: { mimeType: row.mime_type || "audio/wav", data: btoa(binary) },
                });
                audioInspected = true;
              }
            }
          } else {
            const { results = [] } = await env.RADIO_DB.prepare(
              `SELECT chunk_data FROM radio_audio_chunks WHERE track_id = ? ORDER BY chunk_index ASC`
            )
              .bind(trackId)
              .all<{ chunk_data: string }>();
            const fullB64 = results.map((c) => c.chunk_data).join("");
            if (fullB64 && fullB64.length <= 3_500_000) {
              parts.push({
                inlineData: { mimeType: row.mime_type || "audio/wav", data: fullB64 },
              });
              audioInspected = true;
            }
          }
        } catch {
          // Proceed with metadata-only inspection
        }

        const stationLink = `${url.origin}/?station=${trackId}`;
        const promptText = `
مشخصات اثر ارسالی به رادیو نوا (+۹۰):
- هنرمند: "${row.performer_name}"
- عنوان اثر: "${row.title}"
- نویسنده/شاعر: "${row.author}"
- دسته‌بندی: "${row.farsi_category}"
- امتیاز هوش مصنوعی: ${row.score_overall} از ۱۰۰
- مدت زمان: ${row.duration_seconds} ثانیه
- بازخورد اولیه مربی: "${row.coach_feedback}"
- لینک شنیدن: ${stationLink}
- وضعیت فایل صوتی: ${audioInspected ? "فایل صوتی پیوست است، آن را گوش بده." : "فقط بر اساس مشخصات بررسی کن."}

وظیفه تو به عنوان دستیار ادمین هوشمند رادیو نوا:
1. ریسک کپی‌رایت برای انتشار در پادکست یوتیوب را بررسی کن ("low" برای صدای خام/دکلمه/تک‌نوازی بدون موزیک تجاری، "medium"/"high" اگر شک به موزیک کپی‌رایت‌دار هست).
2. پیشنهاد مدیریتی بده ("approve"، "review"، یا "reject").
3. عنوان یوتیوب، توضیحات سئو شده یوتیوب، کپشن آماده کانال تلگرام (شامل لینک شنیدن) و ۴ تا ۶ هشتگ مرتبط فارسی بنویس.
`.trim();

        parts.push({ text: promptText });

        const result = await callGeminiRest(
          env.GEMINI_API_KEY,
          {
            systemInstruction: {
              parts: [
                {
                  text: "تو دستیار حرفه‌ای مدیریت رادیو نوا هستی. با وسواس روی کپی‌رایت یوتیوب و کیفیت اثر به فارسی پاسخ بده.",
                },
              ],
            },
            contents: [{ role: "user", parts }],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: {
                type: "OBJECT",
                properties: {
                  recommendation: { type: "STRING", enum: ["approve", "review", "reject"] },
                  copyrightRisk: { type: "STRING", enum: ["low", "medium", "high"] },
                  qualitySummary: { type: "STRING" },
                  copyrightReason: { type: "STRING" },
                  suggestedTitle: { type: "STRING" },
                  youtubeDescription: { type: "STRING" },
                  telegramCaption: { type: "STRING" },
                  hashtags: { type: "ARRAY", items: { type: "STRING" } },
                },
                required: [
                  "recommendation",
                  "copyrightRisk",
                  "qualitySummary",
                  "copyrightReason",
                  "suggestedTitle",
                  "youtubeDescription",
                  "telegramCaption",
                  "hashtags",
                ],
              },
            },
          },
          22000
        );

        if (result.ok === false) {
          return Response.json(
            { error: "تحلیل هوشمند اثر ناموفق بود. لطفاً دوباره تلاش کنید." },
            { status: 500 }
          );
        }

        const parsed = JSON.parse(result.text);
        const review = sanitizeTrackReview(
          trackId,
          { ...parsed, reviewedAt: new Date().toISOString() },
          audioInspected
        );
        const agentState = await readWorkerAgentState(env.RADIO_DB);
        agentState.reviews[trackId] = review;
        agentState.lastRunAt = new Date().toISOString();
        await writeWorkerAgentState(env.RADIO_DB, agentState);
        return Response.json({ review, agentState });
      } catch (err) {
        console.error("Worker agent review-track failed:", err);
        return Response.json({ error: "تحلیل هوشمند اثر ناموفق بود." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/admin/agent/generate-weekly" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      if (!env.GEMINI_API_KEY) {
        return Response.json({ error: "کلید GEMINI_API_KEY تعریف نشده است." }, { status: 500 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const activeContent = await readWorkerWeeklyContent(env.RADIO_DB);
        const excludeTitles = activeContent
          ? [activeContent.featuredChallenge.title, ...activeContent.sectionItems.map((i) => i.title)]
          : [];
        const { weekLabel, itemsBySection } = buildVerifiedWeeklyDraftFallback(excludeTitles);

        const sectionList = (["singing", "poetry", "epic", "media"] as ContentSectionGroup[]).map(
          (key) => {
            const entry = itemsBySection[key];
            return `- بخش ${key}: عنوان "${entry.title}" | اثر "${entry.author}" | متن: "${entry.text.replace(/\n/g, " / ")}"`;
          }
        );

        const promptText = `
برای چرخش هفتگی محتوای استودیوی «نوا» (${weekLabel}) این ۴ اثر اصیل و تاییدشده انتخاب شده‌اند:
${sectionList.join("\n")}

بدون تغییر دادن متن اشعار بالا، موارد زیر را به زبان فارسی جذاب و حرفه‌ای تولید کن:
1. announcementText: یک اطلاعیه کوتاه (حداکثر ۱۸۰ حرف) برای نوار بالای سایت.
2. weeklyTip: یک نکته آموزشی کاربردی (حداکثر ۲۲۰ حرف) برای بهبود نفس‌گیری، بیان یا نوازندگی.
3. راهنمای لحن/تمپو و سطح دشواری برای هر ۴ بخش.
4. challengeSection: یکی از "singing" | "poetry" | "epic" | "media" برای چالش اصلی هفته.
`.trim();

        const result = await callGeminiRest(env.GEMINI_API_KEY, {
          systemInstruction: {
            parts: [{ text: "تو سردبیر ادبی و هنری استودیوی هوشمند نوا هستی." }],
          },
          contents: [{ role: "user", parts: [{ text: promptText }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                announcementText: { type: "STRING" },
                weeklyTip: { type: "STRING" },
                challengeSection: { type: "STRING", enum: ["singing", "poetry", "epic", "media"] },
                notes: {
                  type: "OBJECT",
                  properties: {
                    singingTempo: { type: "STRING" },
                    singingDifficulty: { type: "STRING" },
                    poetryTempo: { type: "STRING" },
                    poetryDifficulty: { type: "STRING" },
                    epicTempo: { type: "STRING" },
                    epicDifficulty: { type: "STRING" },
                    mediaTempo: { type: "STRING" },
                    mediaDifficulty: { type: "STRING" },
                  },
                  required: [
                    "singingTempo",
                    "singingDifficulty",
                    "poetryTempo",
                    "poetryDifficulty",
                    "epicTempo",
                    "epicDifficulty",
                    "mediaTempo",
                    "mediaDifficulty",
                  ],
                },
              },
              required: ["announcementText", "weeklyTip", "challengeSection", "notes"],
            },
          },
        });

        if (result.ok === false) {
          return Response.json({ error: "تولید پیش‌نویس هفتگی با هوش مصنوعی ناموفق بود." }, { status: 500 });
        }

        const aiJson = JSON.parse(result.text) as {
          announcementText?: string;
          weeklyTip?: string;
          challengeSection?: ContentSectionGroup;
          notes?: Record<string, string>;
        };
        const notes = aiJson.notes || {};
        const nowIso = new Date().toISOString();
        const stamp = Date.now();

        const sectionItems = (["singing", "poetry", "epic", "media"] as ContentSectionGroup[]).map(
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
              farsiDifficulty: notes[`${sec}Difficulty`] || "منتخب ویژه هفته",
              suggestedTempo: notes[`${sec}Tempo`] || "شمرده، رسا و با کنترل نفس دیافراگمی",
              radioEligible: true,
              weekLabel,
              isWeeklyPick: true,
            };
          }
        );

        const challengeSec: ContentSectionGroup =
          aiJson.challengeSection && ["singing", "poetry", "epic", "media"].includes(aiJson.challengeSection)
            ? aiJson.challengeSection
            : "poetry";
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
          return Response.json({ error: "خطا در آماده‌سازی پیش‌نویس هفته." }, { status: 500 });
        }

        const agentState = await readWorkerAgentState(env.RADIO_DB);
        agentState.weeklyDraft = draft;
        agentState.lastRunAt = nowIso;
        await writeWorkerAgentState(env.RADIO_DB, agentState);
        return Response.json({ draft, agentState });
      } catch (err) {
        console.error("Worker agent generate-weekly failed:", err);
        return Response.json({ error: "تولید پیش‌نویس هفتگی ناموفق بود." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/admin/agent/publish-weekly" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const body = (await request.json().catch(() => ({}))) as {
          applyAnnouncement?: boolean;
          postToTelegram?: boolean;
        };
        const agentState = await readWorkerAgentState(env.RADIO_DB);
        if (!agentState.weeklyDraft) {
          return Response.json({ error: "ابتدا پیش‌نویس محتوای هفته جدید را تولید کنید." }, { status: 400 });
        }

        const nowIso = new Date().toISOString();
        const publishedBundle: WeeklyContentBundle = {
          ...agentState.weeklyDraft,
          publishedAt: nowIso,
        };
        await env.RADIO_DB.prepare(
          `INSERT OR REPLACE INTO admin_settings (key, value, updated_at) VALUES ('active_weekly_content', ?, ?)`
        )
          .bind(JSON.stringify(publishedBundle), nowIso)
          .run();

        let updatedSiteConfig: SiteConfig | null = null;
        if (body.applyAnnouncement) {
          const currentCfg = await readWorkerSiteConfig(env.RADIO_DB);
          updatedSiteConfig = sanitizeSiteConfig(
            {
              ...currentCfg,
              announcementEnabled: true,
              announcementText: publishedBundle.announcementText,
              updatedAt: nowIso,
            },
            currentCfg
          );
          await env.RADIO_DB.prepare(
            `INSERT OR REPLACE INTO admin_settings (key, value, updated_at) VALUES ('site_config', ?, ?)`
          )
            .bind(JSON.stringify(updatedSiteConfig), nowIso)
            .run();
        }

        let telegramResult: { sent: boolean; message?: string } = { sent: false };
        if (body.postToTelegram) {
          if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHANNEL_ID) {
            const tgText = [
              `✨ ${publishedBundle.weekLabel} در استودیوی نوا`,
              publishedBundle.announcementText,
              "",
              `🏆 چالش ویژه هفته: ${publishedBundle.featuredChallenge.title} (${publishedBundle.featuredChallenge.author})`,
              `💡 نکته هفته: ${publishedBundle.weeklyTip}`,
              "",
              `🎙️ شرکت رایگان: ${url.origin}`,
            ].join("\n");
            const tgRes = await fetch(
              `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ chat_id: env.TELEGRAM_CHANNEL_ID, text: tgText }),
                signal: AbortSignal.timeout(8000),
              }
            );
            telegramResult = tgRes.ok
              ? { sent: true, message: "پست هفته جدید در کانال تلگرام منتشر شد." }
              : { sent: false, message: "ارسال به تلگرام ناموفق بود." };
          } else {
            telegramResult = {
              sent: false,
              message: "تنظیمات ربات تلگرام هنوز روی کلادفلر ثبت نشده است.",
            };
          }
        }

        agentState.weeklyDraft = null;
        agentState.lastRunAt = nowIso;
        await writeWorkerAgentState(env.RADIO_DB, agentState);

        return Response.json({
          activeContent: publishedBundle,
          agentState,
          ...(updatedSiteConfig ? { siteConfig: updatedSiteConfig } : {}),
          telegram: telegramResult,
        });
      } catch (err) {
        console.error("Worker agent publish-weekly failed:", err);
        return Response.json({ error: "انتشار محتوای هفتگی ناموفق بود." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/admin/agent/telegram-bot/status" && request.method === "GET") {
      if (!(await isRequestAdminOrMuseAgent(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      return Response.json({ ok: true, bot: await telegramBotStatus(env) });
    }

    if (url.pathname === "/api/admin/agent/telegram-bot/register" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      const result = await ensureTelegramWebhook(env);
      return Response.json({ ...result, bot: await telegramBotStatus(env) }, { status: result.ok ? 200 : 502 });
    }

    if (url.pathname === "/api/admin/agent/telegram-daily/run" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      const body = (await request.json().catch(() => ({}))) as { force?: boolean };
      const result = await runDailyTelegramPost(env, "manual", { force: body.force === true });
      return Response.json(result, { status: result.ok ? 200 : 502 });
    }

    if (url.pathname === "/api/admin/agent/post-telegram" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHANNEL_ID) {
        return Response.json(
          {
            error:
              "برای ارسال خودکار به کانال تلگرام، متغیرهای TELEGRAM_BOT_TOKEN و TELEGRAM_CHANNEL_ID باید در تنظیمات کلادفلر ثبت شوند.",
          },
          { status: 503 }
        );
      }
      try {
        const body = (await request.json().catch(() => ({}))) as {
          caption?: string;
          trackId?: string;
        };
        const caption = typeof body.caption === "string" ? body.caption.trim().slice(0, 1000) : "";
        const trackId = typeof body.trackId === "string" ? body.trackId.trim() : "";

        if (trackId && env.RADIO_DB) {
          await ensureRadioSchema(env.RADIO_DB);
          const row = await env.RADIO_DB.prepare(
            `SELECT id, performer_name, title, author, score_overall, mime_type, storage_type, r2_key
             FROM radio_tracks WHERE id = ?`
          )
            .bind(trackId)
            .first<D1RadioTrackRow>();
          if (!row) {
            return Response.json({ error: "اثر مورد نظر یافت نشد." }, { status: 404 });
          }

          const finalCaption =
            caption ||
            [
              `🎙️ اثر برگزیده رادیو نوا (+۹۰)`,
              `👤 ${row.performer_name}`,
              `📜 ${row.title} (${row.author})`,
              `⭐ امتیاز: ${row.score_overall}٪`,
              `🎧 شنیدن آنلاین: ${url.origin}/?station=${row.id}`,
            ].join("\n");

          let audioBytes: Uint8Array | null = null;
          if (row.storage_type === "r2" && row.r2_key && env.RADIO_AUDIO) {
            const obj = await env.RADIO_AUDIO.get(row.r2_key);
            if (obj) audioBytes = new Uint8Array(await obj.arrayBuffer());
          } else {
            const { results = [] } = await env.RADIO_DB.prepare(
              `SELECT chunk_data FROM radio_audio_chunks WHERE track_id = ? ORDER BY chunk_index ASC`
            )
              .bind(trackId)
              .all<{ chunk_data: string }>();
            if (results.length > 0) {
              audioBytes = base64ToUint8Array(results.map((c) => c.chunk_data).join(""));
            }
          }

          let tgRes: Response;
          if (audioBytes) {
            const ext = row.mime_type.includes("wav")
              ? "wav"
              : row.mime_type.includes("mp4")
                ? "m4a"
                : row.mime_type.includes("ogg")
                  ? "ogg"
                  : "webm";
            const form = new FormData();
            form.append("chat_id", env.TELEGRAM_CHANNEL_ID);
            form.append("caption", finalCaption);
            form.append(
              "audio",
              new Blob([audioBytes.buffer as ArrayBuffer], { type: row.mime_type }),
              `nava-${row.id}.${ext}`
            );
            form.append("title", row.title);
            form.append("performer", row.performer_name);
            tgRes = await fetch(
              `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendAudio`,
              { method: "POST", body: form, signal: AbortSignal.timeout(10000) }
            );
          } else {
            tgRes = await fetch(
              `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ chat_id: env.TELEGRAM_CHANNEL_ID, text: finalCaption, reply_markup: { inline_keyboard: channelPostButtons("/radio") } }),
                signal: AbortSignal.timeout(8000),
              }
            );
          }

          const tgResult = await readTelegramResult(tgRes, env.TELEGRAM_BOT_TOKEN);
          if (!tgResult.ok) {
            console.error("Worker telegram track post rejected:", tgRes.status, tgResult.description);
            return Response.json(
              {
                error: "ارسال پست به کانال تلگرام ناموفق بود.",
                telegramDescription: tgResult.description || `HTTP ${tgRes.status}`,
              },
              { status: 502 }
            );
          }
          return Response.json({
            ok: true,
            message: "اثر با موفقیت در کانال تلگرام منتشر شد.",
            messageId: tgResult.messageId,
          });
        }

        if (!caption) {
          return Response.json({ error: "متن پیام برای ارسال به تلگرام خالی است." }, { status: 400 });
        }
        const tgRes = await fetch(
          `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: env.TELEGRAM_CHANNEL_ID, text: caption, reply_markup: { inline_keyboard: channelPostButtons("/radio") } }),
            signal: AbortSignal.timeout(8000),
          }
        );
        const tgResult = await readTelegramResult(tgRes, env.TELEGRAM_BOT_TOKEN);
        if (!tgResult.ok) {
          console.error("Worker telegram message post rejected:", tgRes.status, tgResult.description);
          return Response.json(
            {
              error: "ارسال پیام به کانال تلگرام ناموفق بود.",
              telegramDescription: tgResult.description || `HTTP ${tgRes.status}`,
            },
            { status: 502 }
          );
        }
        return Response.json({
          ok: true,
          message: "پیام با موفقیت در کانال تلگرام منتشر شد.",
          messageId: tgResult.messageId,
        });
      } catch (err) {
        console.error("Worker telegram post failed:", err);
        return Response.json({ error: "خطا در برقراری ارتباط با ربات تلگرام." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/admin/agent/weekly-report" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشده است." }, { status: 401 });
      }
      if (!env.GEMINI_API_KEY) {
        return Response.json({ error: "کلید GEMINI_API_KEY تعریف نشده است." }, { status: 500 });
      }
      if (!env.RADIO_DB) {
        return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const [usersCnt, histCnt, tracksRes] = await Promise.all([
          env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM users`).first<{ cnt: number }>(),
          env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM user_practice_history`).first<{ cnt: number }>(),
          env.RADIO_DB.prepare(`SELECT status, likes, score_overall FROM radio_tracks`).all<{
            status?: string;
            likes: number;
            score_overall: number;
          }>(),
        ]);
        const tracks = tracksRes.results || [];
        const pendingCount = tracks.filter((t) => t.status === "pending").length;
        const approvedCount = tracks.filter((t) => t.status !== "pending").length;
        const likesSum = tracks.reduce((s, t) => s + (Number(t.likes) || 0), 0);
        const avgScore =
          tracks.length > 0
            ? Math.round(tracks.reduce((s, t) => s + (Number(t.score_overall) || 0), 0) / tracks.length)
            : 0;

        const promptText = `
آمار واقعی فعلی پلتفرم «نوا»:
- تعداد کاربران ثبت‌نام‌شده: ${Number(usersCnt?.cnt) || 0}
- تعداد کل تمرین‌های تحلیل‌شده: ${Number(histCnt?.cnt) || 0}
- تعداد آثار در صف انتظار رادیو: ${pendingCount}
- تعداد آثار منتشرشده در رادیو/پادکست: ${approvedCount}
- مجموع پسند آثار: ${likesSum}
- میانگین امتیاز آثار رادیویی: ${avgScore}٪

به عنوان دستیار ادمین هوش مصنوعی «نوا»، یک گزارش مدیریتی کوتاه، واقعی و بدون اغراق به فارسی بنویس.
`.trim();

        const result = await callGeminiRest(env.GEMINI_API_KEY, {
          systemInstruction: {
            parts: [{ text: "تو مدیر تحلیلی استودیوی نوا هستی. فقط بر اساس اعداد واقعی تحلیل بنویس." }],
          },
          contents: [{ role: "user", parts: [{ text: promptText }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                headline: { type: "STRING" },
                summary: { type: "STRING" },
                highlights: { type: "ARRAY", items: { type: "STRING" } },
                actionItems: { type: "ARRAY", items: { type: "STRING" } },
                nextWeekIdea: { type: "STRING" },
              },
              required: ["headline", "summary", "highlights", "actionItems", "nextWeekIdea"],
            },
          },
        });

        if (result.ok === false) {
          return Response.json({ error: "تولید گزارش مدیریتی هفته ناموفق بود." }, { status: 500 });
        }

        const report = sanitizeWeeklyReport({
          ...JSON.parse(result.text),
          generatedAt: new Date().toISOString(),
        });
        const agentState = await readWorkerAgentState(env.RADIO_DB);
        agentState.lastReport = report;
        agentState.lastRunAt = report.generatedAt;
        await writeWorkerAgentState(env.RADIO_DB, agentState);
        return Response.json({ report, agentState });
      } catch (err) {
        console.error("Worker agent weekly-report failed:", err);
        return Response.json({ error: "تولید گزارش مدیریتی هفته ناموفق بود." }, { status: 500 });
      }
    }

    // 7. AI Coaching Multi-turn Chat
    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        if (!env.GEMINI_API_KEY) {
          return Response.json(
            { error: "کلید GEMINI_API_KEY در تنظیمات Cloudflare تعریف نشده است." },
            { status: 500 }
          );
        }

        const body = (await request.json()) as {
          coachId?: string;
          chatHistory?: Array<{ role: string; text: string }>;
          latestMessage?: string;
        };

        const { coachId, chatHistory = [], latestMessage = "" } = body;

        let systemInstruction = "";
        if (coachId === "coach-1") {
          systemInstruction =
            "تو 'استاد پرواز' مربی کارآزموده آواز کلاسیک و سنتی ایران زمین هستی. لحنی مشفقانه، صمیمی، دلسوز، محترم، ادیبانه و شاعرانه داری. با اصطلاحات سنتی موسیقی نظیر ردیف، تحریرهای ریز صوتی، دستگاه همایون، نفس‌گیری دیافراگم، زنگ دهان صحبت می‌کنی. پاسخ‌ها همواره غنی و به زبان فارسی ادبی روان باشد.";
        } else if (coachId === "coach-2") {
          systemInstruction =
            "تو 'سیمین آوا' مجری خوش‌الحان رادیو و مربی باسابقه فن بیان، آکسان‌گذاری صوتی، دکلمه و گویندگی هستی. لحنت بسیار ملایم، شمرده، فصیح، هنری و سرشار از صمیمیت کلامی است. بر خوانش درست صامت‌ها، تنفس مابین جملات ادبی و نفوذ لحن عاطفی تمرکز داری. همواره به زبان دلسوزانه و هنرمندانه فارسی پاسخ بده.";
        } else if (coachId === "coach-4") {
          systemInstruction =
            "تو 'استاد نواساز' مدرس مجرب سازهای ایرانی و کلاسیک (تار، سه‌تار، سنتور، پیانو، گیتار، ویولن، کمانچه، نی، دف و تمبک) و تئوری موسیقی هستی. لحنت گرم، صبورانه، دقیق و ساختاریافته است. درباره کوک سازها، ریتم‌خوانی، تمرین با مترونوم، تکنیک مضراب یا آرشه و انگشت‌گذاری، گام‌ها و دستگاه‌های موسیقی ایرانی راهنمایی علمی و عملی می‌دهی. همواره به زبان فارسی شیوا پاسخ بده.";
        } else {
          systemInstruction =
            "تو 'دکتر صداساز' مربی علمی صداسازی، بهداشت صوتی و پزشک تارهای صوتی رها از گرفتگی هستی. لحنت مستند علمی، شفادهنده، تشویق‌کننده، شکیبا و بسیار عملیاتی و رسا است. تمرین‌های فیزیکی صوت (همچون Lip Trill، تمرین هومینگ آوایی، مهار لرزش چانه، سرفه سبک) معرفی می‌کنی. پاسخ‌ها همواره کاربردی و فارسی باشد.";
        }

        const contents = chatHistory.map((m) => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.text }],
        }));

        if (contents.length === 0 || contents[contents.length - 1].parts[0].text !== latestMessage) {
          contents.push({
            role: "user",
            parts: [{ text: latestMessage }],
          });
        }

        const result = await callGeminiRest(env.GEMINI_API_KEY, {
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents,
          generationConfig: {
            temperature: 0.75,
          },
        });

        if (result.ok === false) {
          console.error("Worker chat Gemini error:", result.status, result.detail);
          return Response.json(
            {
              error: "مربی صوتی موقتاً در حنجره دچار تنش گردید! مایلید کمی بعد پیام دهید؟",
              detail: result.detail,
            },
            { status: 500 }
          );
        }

        return Response.json({ reply: result.text });
      } catch (err) {
        console.error("Worker chat failed:", err);
        return Response.json(
          { error: "مربی صوتی موقتاً در حنجره دچار تنش گردید! مایلید کمی بعد پیام دهید؟" },
          { status: 500 }
        );
      }
    }

    // ---------------------------------------------------------
    // NAVA COMMUNITY API (Feed, Audio/Video, Likes, Comments, Follows, Reports, Moderation)
    // ---------------------------------------------------------
    if (url.pathname === "/api/community/posts" && request.method === "GET") {
      try {
        if (!env.RADIO_DB) {
          return Response.json({ posts: [] });
        }
        await ensureRadioSchema(env.RADIO_DB);
        const viewerId = await getRequestUserId(request, env);
        const tab = url.searchParams.get("tab") || "all";
        const categoryParam = url.searchParams.get("category") || "all";
        const authorFilter = (url.searchParams.get("userId") || "").trim();
        const limitRaw = parseInt(url.searchParams.get("limit") || "40", 10);
        const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 80) : 40;

        if (tab === "following" && !viewerId) {
          return Response.json({ posts: [] });
        }

        const conditions: string[] = [`p.status = 'published'`];
        const params: (string | number)[] = [];

        if (
          categoryParam === "singing" ||
          categoryParam === "poetry" ||
          categoryParam === "voiceover" ||
          categoryParam === "instrument"
        ) {
          conditions.push(`p.category = ?`);
          params.push(categoryParam);
        }

        if (authorFilter) {
          conditions.push(`p.user_id = ?`);
          params.push(authorFilter);
        }

        if (tab === "following" && viewerId) {
          conditions.push(
            `EXISTS (SELECT 1 FROM community_follows f WHERE f.follower_id = ? AND f.following_id = p.user_id)`
          );
          params.push(viewerId);
        }

        const orderBy =
          tab === "popular"
            ? `likes_count DESC, p.created_at DESC`
            : `p.created_at DESC`;

        const sql = `
          SELECT p.id, p.user_id, p.title, p.caption, p.category, p.media_type, p.mime_type,
                 p.byte_size, p.duration_seconds, p.status, p.created_at,
                 COALESCE(u.display_name, 'هنرمند نوا') AS author_name,
                 COALESCE(u.avatar_id, '') AS author_avatar_id,
                 COALESCE(u.specialty, 'all') AS author_specialty,
                 COALESCE(u.favorite_instrument, '') AS author_instrument,
                 (SELECT COUNT(*) FROM community_likes l WHERE l.post_id = p.id) AS likes_count,
                 (SELECT COUNT(*) FROM community_comments c WHERE c.post_id = p.id) AS comments_count
          FROM community_posts p
          LEFT JOIN users u ON u.id = p.user_id
          WHERE ${conditions.join(" AND ")}
          ORDER BY ${orderBy}
          LIMIT ?
        `;
        params.push(limit);

        const { results = [] } = await env.RADIO_DB.prepare(sql)
          .bind(...params)
          .all<{
            id: string;
            user_id: string;
            title: string;
            caption: string;
            category: string;
            media_type: string;
            mime_type: string;
            byte_size: number;
            duration_seconds: number;
            status: string;
            created_at: string;
            author_name: string;
            author_avatar_id: string;
            author_specialty: string;
            author_instrument: string;
            likes_count: number;
            comments_count: number;
          }>();

        const likedSet = new Set<string>();
        const followedSet = new Set<string>();
        if (viewerId) {
          const [likesRows, followsRows] = await Promise.all([
            env.RADIO_DB.prepare(`SELECT post_id FROM community_likes WHERE user_id = ?`)
              .bind(viewerId)
              .all<{ post_id: string }>(),
            env.RADIO_DB.prepare(`SELECT following_id FROM community_follows WHERE follower_id = ?`)
              .bind(viewerId)
              .all<{ following_id: string }>(),
          ]);
          for (const row of likesRows.results || []) likedSet.add(row.post_id);
          for (const row of followsRows.results || []) followedSet.add(row.following_id);
        }

        const posts = results.map((r) => ({
          id: r.id,
          userId: r.user_id,
          author: {
            id: r.user_id,
            displayName: r.author_name || "هنرمند نوا",
            avatarId: sanitizeAvatarId(r.author_avatar_id),
            specialty: sanitizeSpecialty(r.author_specialty),
            favoriteInstrument: r.author_instrument || "",
          },
          title: r.title,
          caption: r.caption || "",
          category: sanitizeCommunityCategory(r.category),
          mediaType: (r.media_type === "video" ? "video" : "audio") as CommunityMediaType,
          mediaUrl: `/api/community/media/${r.id}`,
          mimeType: r.mime_type,
          durationSeconds: r.duration_seconds || 0,
          byteSize: r.byte_size || 0,
          likesCount: Number(r.likes_count || 0),
          commentsCount: Number(r.comments_count || 0),
          likedByMe: likedSet.has(r.id),
          followedByMe: followedSet.has(r.user_id),
          status: r.status === "hidden" ? "hidden" : "published",
          createdAt: r.created_at,
        }));

        return Response.json({ posts });
      } catch (err) {
        console.error("Worker community feed failed:", err);
        return Response.json({ error: "خطا در دریافت فید جامعه نوا." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/community/posts" && request.method === "POST") {
      try {
        const userId = await getRequestUserId(request, env);
        if (!userId) {
          return Response.json({ error: "برای انتشار اجرا ابتدا وارد حساب کاربری شوید." }, { status: 401 });
        }
        if (!env.RADIO_DB) {
          return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
        }
        await ensureRadioSchema(env.RADIO_DB);

        const body = (await request.json()) as {
          title?: string;
          caption?: string;
          category?: string;
          mediaType?: string;
          mimeType?: string;
          durationSeconds?: number;
          base64Media?: string;
        };

        const title = typeof body.title === "string" ? body.title.trim().slice(0, 100) : "";
        const caption = typeof body.caption === "string" ? body.caption.trim().slice(0, 600) : "";
        if (title.length < 2) {
          return Response.json({ error: "عنوان اجرا باید حداقل ۲ کاراکتر باشد." }, { status: 400 });
        }

        const mediaType: CommunityMediaType = body.mediaType === "video" ? "video" : "audio";
        const cleanMime = normalizeCommunityMediaMime(body.mimeType, mediaType);
        if (!cleanMime) {
          return Response.json(
            {
              error:
                mediaType === "video"
                  ? "فرمت ویدئو پشتیبانی نمی‌شود. از MP4 یا WebM یا MOV استفاده کنید."
                  : "فرمت صوت پشتیبانی نمی‌شود. از MP3 یا M4A یا WAV یا OGG یا WebM استفاده کنید.",
            },
            { status: 400 }
          );
        }

        const rawBase64 =
          typeof body.base64Media === "string"
            ? body.base64Media.replace(/^data:[^;]+;base64,/, "").trim()
            : "";
        if (!rawBase64) {
          return Response.json({ error: "فایل صوتی یا ویدئویی ارسال نشده است." }, { status: 400 });
        }

        const approxBytes = Math.floor((rawBase64.length * 3) / 4);
        const maxBytes = mediaType === "video" ? COMMUNITY_MAX_VIDEO_BYTES : COMMUNITY_MAX_AUDIO_BYTES;
        if (approxBytes > maxBytes) {
          return Response.json(
            {
              error:
                mediaType === "video"
                  ? "حجم ویدئو نباید بیشتر از ۱۰ مگابایت باشد."
                  : "حجم فایل صوتی نباید بیشتر از ۴ مگابایت باشد.",
            },
            { status: 413 }
          );
        }

        const mediaBytes = base64ToUint8Array(rawBase64);
        const byteSize = mediaBytes.byteLength;
        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        const category = sanitizeCommunityCategory(body.category);
        const durationSeconds =
          typeof body.durationSeconds === "number" && Number.isFinite(body.durationSeconds)
            ? Math.max(0, Math.min(Math.round(body.durationSeconds), 900))
            : 0;

        let storageType = "d1";
        let r2Key: string | null = null;

        if (env.RADIO_AUDIO) {
          storageType = "r2";
          const ext = inferMediaExtension(cleanMime, mediaType);
          r2Key = `community/${id}.${ext}`;
          await env.RADIO_AUDIO.put(r2Key, mediaBytes, {
            httpMetadata: { contentType: cleanMime },
          });
        } else {
          const totalChunks = Math.ceil(rawBase64.length / COMMUNITY_D1_CHUNK_CHARS);
          for (let i = 0; i < totalChunks; i++) {
            const chunk = rawBase64.slice(
              i * COMMUNITY_D1_CHUNK_CHARS,
              (i + 1) * COMMUNITY_D1_CHUNK_CHARS
            );
            await env.RADIO_DB.prepare(
              `INSERT INTO community_media_chunks (post_id, chunk_index, chunk_data) VALUES (?, ?, ?)`
            )
              .bind(id, i, chunk)
              .run();
          }
        }

        await env.RADIO_DB.prepare(
          `INSERT INTO community_posts (
            id, user_id, title, caption, category, media_type, mime_type, storage_type, r2_key,
            byte_size, duration_seconds, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)`
        )
          .bind(
            id,
            userId,
            title,
            caption,
            category,
            mediaType,
            cleanMime,
            storageType,
            r2Key,
            byteSize,
            durationSeconds,
            createdAt
          )
          .run();

        const authorRow = await env.RADIO_DB.prepare(
          `SELECT id, display_name, avatar_id, specialty, favorite_instrument FROM users WHERE id = ?`
        )
          .bind(userId)
          .first<{
            id: string;
            display_name: string;
            avatar_id?: string;
            specialty: string;
            favorite_instrument: string;
          }>();

        return Response.json(
          {
            post: {
              id,
              userId,
              author: {
                id: userId,
                displayName: authorRow?.display_name || "هنرمند نوا",
                avatarId: sanitizeAvatarId(authorRow?.avatar_id),
                specialty: sanitizeSpecialty(authorRow?.specialty),
                favoriteInstrument: authorRow?.favorite_instrument || "",
              },
              title,
              caption,
              category,
              mediaType,
              mediaUrl: `/api/community/media/${id}`,
              mimeType: cleanMime,
              durationSeconds,
              byteSize,
              likesCount: 0,
              commentsCount: 0,
              likedByMe: false,
              followedByMe: false,
              status: "published",
              createdAt,
            },
          },
          { status: 201 }
        );
      } catch (err) {
        console.error("Worker community post create failed:", err);
        return Response.json({ error: "خطا در انتشار اثر در جامعه نوا." }, { status: 500 });
      }
    }

    if (url.pathname.startsWith("/api/community/media/") && request.method === "GET") {
      try {
        if (!env.RADIO_DB) {
          return Response.json({ error: "رسانه در دسترس نیست." }, { status: 404 });
        }
        const id = decodeURIComponent(url.pathname.replace("/api/community/media/", "")).trim();
        if (!id) {
          return Response.json({ error: "شناسه فایل نامعتبر است." }, { status: 400 });
        }
        await ensureRadioSchema(env.RADIO_DB);
        const row = await env.RADIO_DB.prepare(
          `SELECT user_id, mime_type, storage_type, r2_key, status FROM community_posts WHERE id = ?`
        )
          .bind(id)
          .first<{
            user_id: string;
            mime_type: string;
            storage_type: string;
            r2_key: string | null;
            status: string;
          }>();

        if (!row) {
          return Response.json({ error: "فایل یافت نشد." }, { status: 404 });
        }

        if (row.status === "hidden") {
          const viewerId = await getRequestUserId(request, env);
          const isAdmin = await isRequestAdmin(request, env);
          if (!isAdmin && viewerId !== row.user_id) {
            return Response.json({ error: "این اثر موقتاً مخفی شده است." }, { status: 403 });
          }
        }

        const cacheControl =
          row.status === "published" ? "public, max-age=86400" : "private, no-store";

        if (row.storage_type === "r2" && row.r2_key && env.RADIO_AUDIO) {
          const obj = await env.RADIO_AUDIO.get(row.r2_key);
          if (!obj) {
            return Response.json({ error: "فایل در حافظه یافت نشد." }, { status: 404 });
          }
          const rangeHeader = request.headers.get("Range");
          if (rangeHeader) {
            const bytes = new Uint8Array(await new Response(obj.body).arrayBuffer());
            const parsed = parseByteRangeHeader(rangeHeader, bytes.byteLength);
            if (parsed) {
              const slice = bytes.subarray(parsed.start, parsed.end + 1);
              return new Response(slice, {
                status: 206,
                headers: {
                  "Content-Type": row.mime_type || "application/octet-stream",
                  "Content-Range": `bytes ${parsed.start}-${parsed.end}/${bytes.byteLength}`,
                  "Content-Length": String(slice.byteLength),
                  "Accept-Ranges": "bytes",
                  "Cache-Control": cacheControl,
                },
              });
            }
          }
          return new Response(obj.body, {
            headers: {
              "Content-Type": row.mime_type || "application/octet-stream",
              "Accept-Ranges": "bytes",
              "Cache-Control": cacheControl,
            },
          });
        }

        const { results = [] } = await env.RADIO_DB.prepare(
          `SELECT chunk_data FROM community_media_chunks WHERE post_id = ? ORDER BY chunk_index ASC`
        )
          .bind(id)
          .all<{ chunk_data: string }>();

        if (!results.length) {
          return Response.json({ error: "محتوای رسانه یافت نشد." }, { status: 404 });
        }

        const bytes = base64ToUint8Array(results.map((r) => r.chunk_data).join(""));
        const total = bytes.byteLength;
        const range = parseByteRangeHeader(request.headers.get("Range"), total);

        if (range) {
          const slice = bytes.subarray(range.start, range.end + 1);
          return new Response(slice, {
            status: 206,
            headers: {
              "Content-Type": row.mime_type || "application/octet-stream",
              "Content-Range": `bytes ${range.start}-${range.end}/${total}`,
              "Content-Length": String(slice.byteLength),
              "Accept-Ranges": "bytes",
              "Cache-Control": cacheControl,
            },
          });
        }

        return new Response(bytes, {
          headers: {
            "Content-Type": row.mime_type || "application/octet-stream",
            "Content-Length": String(total),
            "Accept-Ranges": "bytes",
            "Cache-Control": cacheControl,
          },
        });
      } catch (err) {
        console.error("Worker community media stream failed:", err);
        return Response.json({ error: "خطا در پخش فایل رسانه." }, { status: 500 });
      }
    }

    const communityLikeMatch = url.pathname.match(/^\/api\/community\/posts\/([^/]+)\/like$/);
    if (communityLikeMatch && request.method === "POST") {
      try {
        const userId = await getRequestUserId(request, env);
        if (!userId) {
          return Response.json({ error: "برای پسندیدن اثر وارد حساب شوید." }, { status: 401 });
        }
        if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
        await ensureRadioSchema(env.RADIO_DB);
        const postId = decodeURIComponent(communityLikeMatch[1]);

        const postExists = await env.RADIO_DB.prepare(
          `SELECT id FROM community_posts WHERE id = ? AND status = 'published'`
        )
          .bind(postId)
          .first<{ id: string }>();
        if (!postExists) return Response.json({ error: "اثر یافت نشد." }, { status: 404 });

        const existing = await env.RADIO_DB.prepare(
          `SELECT 1 AS ok FROM community_likes WHERE post_id = ? AND user_id = ?`
        )
          .bind(postId, userId)
          .first<{ ok: number }>();

        let liked = false;
        if (existing) {
          await env.RADIO_DB.prepare(
            `DELETE FROM community_likes WHERE post_id = ? AND user_id = ?`
          )
            .bind(postId, userId)
            .run();
        } else {
          await env.RADIO_DB.prepare(
            `INSERT OR IGNORE INTO community_likes (post_id, user_id, created_at) VALUES (?, ?, ?)`
          )
            .bind(postId, userId, new Date().toISOString())
            .run();
          liked = true;
        }

        const countRow = await env.RADIO_DB.prepare(
          `SELECT COUNT(*) AS cnt FROM community_likes WHERE post_id = ?`
        )
          .bind(postId)
          .first<{ cnt: number }>();

        return Response.json({ liked, likesCount: Number(countRow?.cnt || 0) });
      } catch (err) {
        console.error("Worker community like failed:", err);
        return Response.json({ error: "خطا در ثبت پسند." }, { status: 500 });
      }
    }

    const communityCommentsMatch = url.pathname.match(/^\/api\/community\/posts\/([^/]+)\/comments$/);
    if (communityCommentsMatch && request.method === "GET") {
      try {
        if (!env.RADIO_DB) return Response.json({ comments: [] });
        await ensureRadioSchema(env.RADIO_DB);
        const postId = decodeURIComponent(communityCommentsMatch[1]);
        const { results = [] } = await env.RADIO_DB.prepare(
          `SELECT c.id, c.post_id, c.user_id, c.text, c.created_at,
                  COALESCE(u.display_name, 'هنرمند نوا') AS author_name,
                  COALESCE(u.avatar_id, '') AS author_avatar_id,
                  COALESCE(u.specialty, 'all') AS author_specialty,
                  COALESCE(u.favorite_instrument, '') AS author_instrument
           FROM community_comments c
           LEFT JOIN users u ON u.id = c.user_id
           WHERE c.post_id = ?
           ORDER BY c.created_at ASC
           LIMIT 150`
        )
          .bind(postId)
          .all<{
            id: string;
            post_id: string;
            user_id: string;
            text: string;
            created_at: string;
            author_name: string;
            author_avatar_id: string;
            author_specialty: string;
            author_instrument: string;
          }>();

        return Response.json({
          comments: results.map((r) => ({
            id: r.id,
            postId: r.post_id,
            userId: r.user_id,
            author: {
              id: r.user_id,
              displayName: r.author_name || "هنرمند نوا",
              avatarId: sanitizeAvatarId(r.author_avatar_id),
              specialty: sanitizeSpecialty(r.author_specialty),
              favoriteInstrument: r.author_instrument || "",
            },
            text: r.text,
            createdAt: r.created_at,
          })),
        });
      } catch (err) {
        console.error("Worker community comments fetch failed:", err);
        return Response.json({ error: "خطا در دریافت نظرات." }, { status: 500 });
      }
    }

    if (communityCommentsMatch && request.method === "POST") {
      try {
        const userId = await getRequestUserId(request, env);
        if (!userId) {
          return Response.json({ error: "برای ثبت نظر وارد حساب شوید." }, { status: 401 });
        }
        if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
        await ensureRadioSchema(env.RADIO_DB);
        const postId = decodeURIComponent(communityCommentsMatch[1]);

        const body = (await request.json()) as { text?: string };
        const text = typeof body.text === "string" ? body.text.trim().slice(0, 400) : "";
        if (!text) return Response.json({ error: "متن نظر نمی‌تواند خالی باشد." }, { status: 400 });

        const postExists = await env.RADIO_DB.prepare(
          `SELECT id FROM community_posts WHERE id = ? AND status = 'published'`
        )
          .bind(postId)
          .first<{ id: string }>();
        if (!postExists) return Response.json({ error: "اثر یافت نشد." }, { status: 404 });

        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        await env.RADIO_DB.prepare(
          `INSERT INTO community_comments (id, post_id, user_id, text, created_at) VALUES (?, ?, ?, ?, ?)`
        )
          .bind(id, postId, userId, text, createdAt)
          .run();

        const [authorRow, countRow] = await Promise.all([
          env.RADIO_DB.prepare(
            `SELECT display_name, avatar_id, specialty, favorite_instrument FROM users WHERE id = ?`
          )
            .bind(userId)
            .first<{
              display_name: string;
              avatar_id?: string;
              specialty: string;
              favorite_instrument: string;
            }>(),
          env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM community_comments WHERE post_id = ?`)
            .bind(postId)
            .first<{ cnt: number }>(),
        ]);

        return Response.json(
          {
            comment: {
              id,
              postId,
              userId,
              author: {
                id: userId,
                displayName: authorRow?.display_name || "هنرمند نوا",
                avatarId: sanitizeAvatarId(authorRow?.avatar_id),
                specialty: sanitizeSpecialty(authorRow?.specialty),
                favoriteInstrument: authorRow?.favorite_instrument || "",
              },
              text,
              createdAt,
            },
            commentsCount: Number(countRow?.cnt || 1),
          },
          { status: 201 }
        );
      } catch (err) {
        console.error("Worker community comment create failed:", err);
        return Response.json({ error: "خطا در ثبت نظر." }, { status: 500 });
      }
    }

    const communityCommentDeleteMatch = url.pathname.match(/^\/api\/community\/comments\/([^/]+)$/);
    if (communityCommentDeleteMatch && request.method === "DELETE") {
      try {
        if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
        await ensureRadioSchema(env.RADIO_DB);
        const commentId = decodeURIComponent(communityCommentDeleteMatch[1]);
        const userId = await getRequestUserId(request, env);
        const isAdmin = await isRequestAdmin(request, env);
        if (!userId && !isAdmin) {
          return Response.json({ error: "اجازه دسترسی ندارید." }, { status: 401 });
        }

        const existing = await env.RADIO_DB.prepare(
          `SELECT id, user_id, post_id FROM community_comments WHERE id = ?`
        )
          .bind(commentId)
          .first<{ id: string; user_id: string; post_id: string }>();
        if (!existing) return Response.json({ error: "نظر یافت نشد." }, { status: 404 });

        if (!isAdmin && existing.user_id !== userId) {
          return Response.json({ error: "فقط نویسنده نظر یا مدیر مجاز به حذف است." }, { status: 403 });
        }

        await env.RADIO_DB.prepare(`DELETE FROM community_comments WHERE id = ?`)
          .bind(commentId)
          .run();
        const countRow = await env.RADIO_DB.prepare(
          `SELECT COUNT(*) AS cnt FROM community_comments WHERE post_id = ?`
        )
          .bind(existing.post_id)
          .first<{ cnt: number }>();

        return Response.json({ ok: true, commentsCount: Number(countRow?.cnt || 0) });
      } catch (err) {
        console.error("Worker community comment delete failed:", err);
        return Response.json({ error: "خطا در حذف نظر." }, { status: 500 });
      }
    }

    const communityFollowMatch = url.pathname.match(/^\/api\/community\/users\/([^/]+)\/follow$/);
    if (communityFollowMatch && request.method === "POST") {
      try {
        const userId = await getRequestUserId(request, env);
        if (!userId) {
          return Response.json({ error: "برای دنبال‌کردن هنرمندان وارد حساب شوید." }, { status: 401 });
        }
        if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
        await ensureRadioSchema(env.RADIO_DB);
        const targetId = decodeURIComponent(communityFollowMatch[1]);
        if (targetId === userId) {
          return Response.json({ error: "امکان دنبال‌کردن حساب خودتان وجود ندارد." }, { status: 400 });
        }

        const targetUser = await env.RADIO_DB.prepare(`SELECT id FROM users WHERE id = ?`)
          .bind(targetId)
          .first<{ id: string }>();
        if (!targetUser) return Response.json({ error: "کاربر یافت نشد." }, { status: 404 });

        const existing = await env.RADIO_DB.prepare(
          `SELECT 1 AS ok FROM community_follows WHERE follower_id = ? AND following_id = ?`
        )
          .bind(userId, targetId)
          .first<{ ok: number }>();

        let following = false;
        if (existing) {
          await env.RADIO_DB.prepare(
            `DELETE FROM community_follows WHERE follower_id = ? AND following_id = ?`
          )
            .bind(userId, targetId)
            .run();
        } else {
          await env.RADIO_DB.prepare(
            `INSERT OR IGNORE INTO community_follows (follower_id, following_id, created_at) VALUES (?, ?, ?)`
          )
            .bind(userId, targetId, new Date().toISOString())
            .run();
          following = true;
        }

        const cntRow = await env.RADIO_DB.prepare(
          `SELECT COUNT(*) AS cnt FROM community_follows WHERE following_id = ?`
        )
          .bind(targetId)
          .first<{ cnt: number }>();

        return Response.json({ following, followersCount: Number(cntRow?.cnt || 0) });
      } catch (err) {
        console.error("Worker community follow failed:", err);
        return Response.json({ error: "خطا در تغییر وضعیت دنبال‌کردن." }, { status: 500 });
      }
    }

    const communityProfileMatch = url.pathname.match(/^\/api\/community\/users\/([^/]+)$/);
    if (communityProfileMatch && request.method === "GET") {
      try {
        if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
        await ensureRadioSchema(env.RADIO_DB);
        const targetId = decodeURIComponent(communityProfileMatch[1]);
        const viewerId = await getRequestUserId(request, env);

        const userRow = await env.RADIO_DB.prepare(
          `SELECT id, display_name, avatar_id, specialty, favorite_instrument, bio, created_at
           FROM users WHERE id = ?`
        )
          .bind(targetId)
          .first<{
            id: string;
            display_name: string;
            avatar_id?: string;
            specialty: string;
            favorite_instrument: string;
            bio: string;
            created_at: string;
          }>();

        if (!userRow) return Response.json({ error: "پروفایل هنری یافت نشد." }, { status: 404 });

        const [followersRow, followingRow, isFollowRow, postsRes, likesTotalRow] = await Promise.all([
          env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM community_follows WHERE following_id = ?`)
            .bind(targetId)
            .first<{ cnt: number }>(),
          env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM community_follows WHERE follower_id = ?`)
            .bind(targetId)
            .first<{ cnt: number }>(),
          viewerId
            ? env.RADIO_DB.prepare(
                `SELECT 1 AS ok FROM community_follows WHERE follower_id = ? AND following_id = ?`
              )
                .bind(viewerId, targetId)
                .first<{ ok: number }>()
            : Promise.resolve(null),
          env.RADIO_DB.prepare(
            `SELECT p.id, p.user_id, p.title, p.caption, p.category, p.media_type, p.mime_type,
                    p.byte_size, p.duration_seconds, p.status, p.created_at,
                    (SELECT COUNT(*) FROM community_likes l WHERE l.post_id = p.id) AS likes_count,
                    (SELECT COUNT(*) FROM community_comments c WHERE c.post_id = p.id) AS comments_count
             FROM community_posts p
             WHERE p.user_id = ? AND p.status = 'published'
             ORDER BY p.created_at DESC
             LIMIT 40`
          )
            .bind(targetId)
            .all<{
              id: string;
              user_id: string;
              title: string;
              caption: string;
              category: string;
              media_type: string;
              mime_type: string;
              byte_size: number;
              duration_seconds: number;
              status: string;
              created_at: string;
              likes_count: number;
              comments_count: number;
            }>(),
          env.RADIO_DB.prepare(
            `SELECT COUNT(*) AS cnt FROM community_likes l
             JOIN community_posts p ON p.id = l.post_id
             WHERE p.user_id = ? AND p.status = 'published'`
          )
            .bind(targetId)
            .first<{ cnt: number }>(),
        ]);

        const likedSet = new Set<string>();
        if (viewerId) {
          const likedRows = await env.RADIO_DB.prepare(
            `SELECT post_id FROM community_likes WHERE user_id = ?`
          )
            .bind(viewerId)
            .all<{ post_id: string }>();
          for (const row of likedRows.results || []) likedSet.add(row.post_id);
        }

        const isFollowing = Boolean(isFollowRow);
        const authorSummary = {
          id: userRow.id,
          displayName: userRow.display_name,
          avatarId: sanitizeAvatarId(userRow.avatar_id),
          specialty: sanitizeSpecialty(userRow.specialty),
          favoriteInstrument: userRow.favorite_instrument || "",
        };

        return Response.json({
          profile: {
            ...authorSummary,
            bio: userRow.bio || "",
            createdAt: userRow.created_at,
            followersCount: Number(followersRow?.cnt || 0),
            followingCount: Number(followingRow?.cnt || 0),
            postsCount: (postsRes.results || []).length,
            totalLikes: Number(likesTotalRow?.cnt || 0),
            isFollowing,
            posts: (postsRes.results || []).map((r) => ({
              id: r.id,
              userId: r.user_id,
              author: authorSummary,
              title: r.title,
              caption: r.caption || "",
              category: sanitizeCommunityCategory(r.category),
              mediaType: (r.media_type === "video" ? "video" : "audio") as CommunityMediaType,
              mediaUrl: `/api/community/media/${r.id}`,
              mimeType: r.mime_type,
              durationSeconds: r.duration_seconds || 0,
              byteSize: r.byte_size || 0,
              likesCount: Number(r.likes_count || 0),
              commentsCount: Number(r.comments_count || 0),
              likedByMe: likedSet.has(r.id),
              followedByMe: isFollowing,
              status: "published",
              createdAt: r.created_at,
            })),
          },
        });
      } catch (err) {
        console.error("Worker community profile failed:", err);
        return Response.json({ error: "خطا در دریافت پروفایل هنری." }, { status: 500 });
      }
    }

    const communityReportMatch = url.pathname.match(/^\/api\/community\/posts\/([^/]+)\/report$/);
    if (communityReportMatch && request.method === "POST") {
      try {
        const userId = await getRequestUserId(request, env);
        if (!userId) {
          return Response.json({ error: "برای ثبت گزارش تخلف وارد حساب شوید." }, { status: 401 });
        }
        if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
        await ensureRadioSchema(env.RADIO_DB);
        const postId = decodeURIComponent(communityReportMatch[1]);

        const postRow = await env.RADIO_DB.prepare(`SELECT id FROM community_posts WHERE id = ?`)
          .bind(postId)
          .first<{ id: string }>();
        if (!postRow) return Response.json({ error: "اثر یافت نشد." }, { status: 404 });

        const body = (await request.json()) as { reason?: string; details?: string };
        const reason = sanitizeReportReason(body.reason);
        const details = typeof body.details === "string" ? body.details.trim().slice(0, 400) : "";

        const dup = await env.RADIO_DB.prepare(
          `SELECT id FROM community_reports WHERE post_id = ? AND reporter_user_id = ? AND status = 'open'`
        )
          .bind(postId, userId)
          .first<{ id: string }>();
        if (dup) {
          return Response.json({ ok: true, alreadyReported: true });
        }

        await env.RADIO_DB.prepare(
          `INSERT INTO community_reports (id, post_id, reporter_user_id, reason, details, status, created_at)
           VALUES (?, ?, ?, ?, ?, 'open', ?)`
        )
          .bind(crypto.randomUUID(), postId, userId, reason, details, new Date().toISOString())
          .run();

        return Response.json({ ok: true }, { status: 201 });
      } catch (err) {
        console.error("Worker community report failed:", err);
        return Response.json({ error: "خطا در ثبت گزارش." }, { status: 500 });
      }
    }

    const communityPostDeleteMatch = url.pathname.match(/^\/api\/community\/posts\/([^/]+)$/);
    if (communityPostDeleteMatch && request.method === "DELETE") {
      try {
        if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
        await ensureRadioSchema(env.RADIO_DB);
        const postId = decodeURIComponent(communityPostDeleteMatch[1]);
        const userId = await getRequestUserId(request, env);
        const isAdmin = await isRequestAdmin(request, env);
        if (!userId && !isAdmin) {
          return Response.json({ error: "اجازه دسترسی ندارید." }, { status: 401 });
        }

        const existing = await env.RADIO_DB.prepare(
          `SELECT id, user_id, storage_type, r2_key FROM community_posts WHERE id = ?`
        )
          .bind(postId)
          .first<{ id: string; user_id: string; storage_type: string; r2_key: string | null }>();
        if (!existing) return Response.json({ error: "اثر یافت نشد." }, { status: 404 });

        if (!isAdmin && existing.user_id !== userId) {
          return Response.json({ error: "فقط صاحب اثر یا مدیر مجاز به حذف آن است." }, { status: 403 });
        }

        if (existing.storage_type === "r2" && existing.r2_key && env.RADIO_AUDIO) {
          await env.RADIO_AUDIO.delete(existing.r2_key).catch(() => {});
        }
        await Promise.all([
          env.RADIO_DB.prepare(`DELETE FROM community_media_chunks WHERE post_id = ?`).bind(postId).run(),
          env.RADIO_DB.prepare(`DELETE FROM community_likes WHERE post_id = ?`).bind(postId).run(),
          env.RADIO_DB.prepare(`DELETE FROM community_comments WHERE post_id = ?`).bind(postId).run(),
          env.RADIO_DB.prepare(`DELETE FROM community_reports WHERE post_id = ?`).bind(postId).run(),
          env.RADIO_DB.prepare(`DELETE FROM community_posts WHERE id = ?`).bind(postId).run(),
        ]);

        return Response.json({ ok: true });
      } catch (err) {
        console.error("Worker community post delete failed:", err);
        return Response.json({ error: "خطا در حذف اثر." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/admin/community/overview" && request.method === "GET") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      }
      if (!env.RADIO_DB) {
        return Response.json({
          stats: { totalPosts: 0, hiddenPosts: 0, openReports: 0, totalComments: 0, totalLikes: 0 },
          reports: [],
          posts: [],
        });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const [reportsRes, postsRes, statsLikes, statsComments] = await Promise.all([
          env.RADIO_DB.prepare(
            `SELECT r.id, r.post_id, r.reporter_user_id, r.reason, r.details, r.status, r.created_at,
                    COALESCE(p.title, 'اثر حذف‌شده') AS post_title,
                    COALESCE(p.status, 'hidden') AS post_status,
                    COALESCE(p.media_type, 'audio') AS post_media_type,
                    COALESCE(au.display_name, 'هنرمند نوا') AS post_author_name,
                    COALESCE(ru.display_name, 'کاربر نوا') AS reporter_name
             FROM community_reports r
             LEFT JOIN community_posts p ON p.id = r.post_id
             LEFT JOIN users au ON au.id = p.user_id
             LEFT JOIN users ru ON ru.id = r.reporter_user_id
             ORDER BY CASE WHEN r.status = 'open' THEN 0 ELSE 1 END, r.created_at DESC
             LIMIT 100`
          ).all<{
            id: string;
            post_id: string;
            reporter_user_id: string;
            reason: string;
            details: string;
            status: string;
            created_at: string;
            post_title: string;
            post_status: string;
            post_media_type: string;
            post_author_name: string;
            reporter_name: string;
          }>(),
          env.RADIO_DB.prepare(
            `SELECT p.id, p.user_id, p.title, p.caption, p.category, p.media_type, p.mime_type,
                    p.byte_size, p.duration_seconds, p.status, p.created_at,
                    COALESCE(u.display_name, 'هنرمند نوا') AS author_name,
                    COALESCE(u.avatar_id, '') AS author_avatar_id,
                    COALESCE(u.specialty, 'all') AS author_specialty,
                    COALESCE(u.favorite_instrument, '') AS author_instrument,
                    (SELECT COUNT(*) FROM community_likes l WHERE l.post_id = p.id) AS likes_count,
                    (SELECT COUNT(*) FROM community_comments c WHERE c.post_id = p.id) AS comments_count
             FROM community_posts p
             LEFT JOIN users u ON u.id = p.user_id
             ORDER BY p.created_at DESC
             LIMIT 100`
          ).all<{
            id: string;
            user_id: string;
            title: string;
            caption: string;
            category: string;
            media_type: string;
            mime_type: string;
            byte_size: number;
            duration_seconds: number;
            status: string;
            created_at: string;
            author_name: string;
            author_avatar_id: string;
            author_specialty: string;
            author_instrument: string;
            likes_count: number;
            comments_count: number;
          }>(),
          env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM community_likes`).first<{ cnt: number }>(),
          env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM community_comments`).first<{ cnt: number }>(),
        ]);

        const postsList = postsRes.results || [];
        const reportsList = reportsRes.results || [];

        return Response.json({
          stats: {
            totalPosts: postsList.length,
            hiddenPosts: postsList.filter((p) => p.status === "hidden").length,
            openReports: reportsList.filter((r) => r.status === "open").length,
            totalComments: Number(statsComments?.cnt || 0),
            totalLikes: Number(statsLikes?.cnt || 0),
          },
          reports: reportsList.map((r) => ({
            id: r.id,
            postId: r.post_id,
            postTitle: r.post_title,
            postAuthorName: r.post_author_name,
            postStatus: r.post_status === "hidden" ? "hidden" : "published",
            postMediaType: r.post_media_type === "video" ? "video" : "audio",
            postMediaUrl: `/api/community/media/${r.post_id}`,
            reporterUserId: r.reporter_user_id,
            reporterName: r.reporter_name,
            reason: sanitizeReportReason(r.reason),
            details: r.details || "",
            status: r.status === "dismissed" ? "dismissed" : r.status === "actioned" ? "actioned" : "open",
            createdAt: r.created_at,
          })),
          posts: postsList.map((r) => ({
            id: r.id,
            userId: r.user_id,
            author: {
              id: r.user_id,
              displayName: r.author_name || "هنرمند نوا",
              avatarId: sanitizeAvatarId(r.author_avatar_id),
              specialty: sanitizeSpecialty(r.author_specialty),
              favoriteInstrument: r.author_instrument || "",
            },
            title: r.title,
            caption: r.caption || "",
            category: sanitizeCommunityCategory(r.category),
            mediaType: r.media_type === "video" ? "video" : "audio",
            mediaUrl: `/api/community/media/${r.id}`,
            mimeType: r.mime_type,
            durationSeconds: r.duration_seconds || 0,
            byteSize: r.byte_size || 0,
            likesCount: Number(r.likes_count || 0),
            commentsCount: Number(r.comments_count || 0),
            likedByMe: false,
            followedByMe: false,
            status: r.status === "hidden" ? "hidden" : "published",
            createdAt: r.created_at,
          })),
        });
      } catch (err) {
        console.error("Worker admin community overview failed:", err);
        return Response.json({ error: "خطا در بارگذاری مدیریت انجمن." }, { status: 500 });
      }
    }

    const adminReportResolveMatch = url.pathname.match(/^\/api\/admin\/community\/reports\/([^/]+)\/resolve$/);
    if (adminReportResolveMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      }
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const reportId = decodeURIComponent(adminReportResolveMatch[1]);
        const body = (await request.json()) as { action?: string };
        const action = body.action === "delete" ? "delete" : body.action === "hide" ? "hide" : "dismiss";

        const report = await env.RADIO_DB.prepare(
          `SELECT id, post_id FROM community_reports WHERE id = ?`
        )
          .bind(reportId)
          .first<{ id: string; post_id: string }>();
        if (!report) return Response.json({ error: "گزارش یافت نشد." }, { status: 404 });

        if (action === "dismiss") {
          await env.RADIO_DB.prepare(`UPDATE community_reports SET status = 'dismissed' WHERE id = ?`)
            .bind(reportId)
            .run();
        } else if (action === "hide") {
          await Promise.all([
            env.RADIO_DB.prepare(`UPDATE community_posts SET status = 'hidden' WHERE id = ?`)
              .bind(report.post_id)
              .run(),
            env.RADIO_DB.prepare(`UPDATE community_reports SET status = 'actioned' WHERE post_id = ?`)
              .bind(report.post_id)
              .run(),
          ]);
        } else if (action === "delete") {
          const post = await env.RADIO_DB.prepare(
            `SELECT storage_type, r2_key FROM community_posts WHERE id = ?`
          )
            .bind(report.post_id)
            .first<{ storage_type: string; r2_key: string | null }>();
          if (post?.storage_type === "r2" && post.r2_key && env.RADIO_AUDIO) {
            await env.RADIO_AUDIO.delete(post.r2_key).catch(() => {});
          }
          await Promise.all([
            env.RADIO_DB.prepare(`DELETE FROM community_media_chunks WHERE post_id = ?`).bind(report.post_id).run(),
            env.RADIO_DB.prepare(`DELETE FROM community_likes WHERE post_id = ?`).bind(report.post_id).run(),
            env.RADIO_DB.prepare(`DELETE FROM community_comments WHERE post_id = ?`).bind(report.post_id).run(),
            env.RADIO_DB.prepare(`DELETE FROM community_posts WHERE id = ?`).bind(report.post_id).run(),
            env.RADIO_DB.prepare(`UPDATE community_reports SET status = 'actioned' WHERE post_id = ?`)
              .bind(report.post_id)
              .run(),
          ]);
        }

        return Response.json({ ok: true });
      } catch (err) {
        console.error("Worker admin report resolve failed:", err);
        return Response.json({ error: "خطا در رسیدگی به گزارش." }, { status: 500 });
      }
    }

    const adminPostStatusMatch = url.pathname.match(/^\/api\/admin\/community\/posts\/([^/]+)\/status$/);
    if (adminPostStatusMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      }
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const postId = decodeURIComponent(adminPostStatusMatch[1]);
        const body = (await request.json()) as { status?: string };
        const nextStatus = body.status === "hidden" ? "hidden" : "published";
        await env.RADIO_DB.prepare(`UPDATE community_posts SET status = ? WHERE id = ?`)
          .bind(nextStatus, postId)
          .run();
        return Response.json({ ok: true, status: nextStatus });
      } catch (err) {
        console.error("Worker admin post status failed:", err);
        return Response.json({ error: "خطا در تغییر وضعیت اثر." }, { status: 500 });
      }
    }

    const adminPostDeleteMatch = url.pathname.match(/^\/api\/admin\/community\/posts\/([^/]+)$/);
    if (adminPostDeleteMatch && request.method === "DELETE") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      }
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const postId = decodeURIComponent(adminPostDeleteMatch[1]);
        const post = await env.RADIO_DB.prepare(
          `SELECT storage_type, r2_key FROM community_posts WHERE id = ?`
        )
          .bind(postId)
          .first<{ storage_type: string; r2_key: string | null }>();
        if (post?.storage_type === "r2" && post.r2_key && env.RADIO_AUDIO) {
          await env.RADIO_AUDIO.delete(post.r2_key).catch(() => {});
        }
        await Promise.all([
          env.RADIO_DB.prepare(`DELETE FROM community_media_chunks WHERE post_id = ?`).bind(postId).run(),
          env.RADIO_DB.prepare(`DELETE FROM community_likes WHERE post_id = ?`).bind(postId).run(),
          env.RADIO_DB.prepare(`DELETE FROM community_comments WHERE post_id = ?`).bind(postId).run(),
          env.RADIO_DB.prepare(`DELETE FROM community_reports WHERE post_id = ?`).bind(postId).run(),
          env.RADIO_DB.prepare(`DELETE FROM community_posts WHERE id = ?`).bind(postId).run(),
        ]);
        return Response.json({ ok: true });
      } catch (err) {
        console.error("Worker admin post delete failed:", err);
        return Response.json({ error: "خطا در حذف اثر." }, { status: 500 });
      }
    }

    // ======================== NAVA RADIO 2.0 PUBLIC & USER ROUTES ========================
    const hasYoutubeOAuth = Boolean(
      env.YOUTUBE_CLIENT_ID?.trim() &&
        env.YOUTUBE_CLIENT_SECRET?.trim() &&
        env.YOUTUBE_REFRESH_TOKEN?.trim()
    );

    const safeParseJsonArray = <T,>(raw: string | null | undefined, fallback: T[] = []): T[] => {
      if (!raw) return fallback;
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as T[]) : fallback;
      } catch {
        return fallback;
      }
    };

    const chunkBase64IntoD1 = async (
      db: D1Database,
      table: "radio_episode_chunks",
      idCol: "episode_id",
      recordId: string,
      base64: string
    ) => {
      await db.prepare(`DELETE FROM ${table} WHERE ${idCol} = ?`).bind(recordId).run();
      const chunkSize = 480000;
      for (let idx = 0; idx * chunkSize < base64.length; idx += 1) {
        const slice = base64.slice(idx * chunkSize, (idx + 1) * chunkSize);
        await db
          .prepare(`INSERT INTO ${table} (${idCol}, chunk_index, data_base64) VALUES (?, ?, ?)`)
          .bind(recordId, idx, slice)
          .run();
      }
    };

    const mapEpisodeRow = (
      row: Record<string, unknown>,
      extras?: {
        showTitle?: string;
        likedSet?: Set<string>;
        bookmarkedSet?: Set<string>;
        userVotes?: Map<string, string>;
        voteCounts?: Map<string, Map<string, number>>;
        licenseMap?: Map<string, { label: string; youtubeAllowed: boolean }>;
      }
    ): RadioEpisode => {
      const id = String(row.id || "");
      const storageType = String(row.storage_type || "none");
      const hasAudio = storageType !== "none";
      const rawOptions = safeParseJsonArray<{ id: string; label: string; votes?: number }>(
        String(row.poll_options_json || "[]")
      );
      const countMap = extras?.voteCounts?.get(id);
      const lic = row.license_id ? extras?.licenseMap?.get(String(row.license_id)) : undefined;

      return {
        id,
        showId: String(row.show_id || ""),
        showTitle: extras?.showTitle || String(row.show_title || ""),
        episodeNumber: Number(row.episode_number || 1),
        title: String(row.title || ""),
        description: String(row.description || ""),
        transcript: String(row.transcript || ""),
        hostName: String(row.host_name || ""),
        categorySlug: String(row.category_slug || "stories"),
        categoryLabel: String(row.category_label || ""),
        durationSeconds: Number(row.duration_seconds || 0),
        audioUrl: hasAudio ? `/api/radio2/audio/${encodeURIComponent(id)}` : null,
        mimeType: String(row.mime_type || "audio/mpeg"),
        byteSize: Number(row.byte_size || 0),
        coverTone: String(row.cover_tone || "from-[#9B6BE0]/30 via-[#211B29] to-[#D66BA6]/20"),
        tags: safeParseJsonArray<string>(String(row.tags_json || "[]")),
        chapters: safeParseJsonArray<{ timeSec: number; label: string }>(
          String(row.chapters_json || "[]")
        ),
        pollQuestion: String(row.poll_question || ""),
        pollOptions: rawOptions.map((o) => ({
          id: String(o.id),
          label: String(o.label),
          votes: countMap?.get(String(o.id)) ?? Number(o.votes || 0),
        })),
        userVotedOptionId: extras?.userVotes?.get(id) || null,
        sources: safeParseJsonArray<{ title: string; url: string; verified: boolean; note?: string }>(
          String(row.sources_json || "[]")
        ),
        licenseId: row.license_id ? String(row.license_id) : null,
        licenseLabel: lic?.label || "",
        youtubeAllowed: lic?.youtubeAllowed ?? false,
        aiDisclosureRequired: Number(row.ai_disclosure_required ?? 1) === 1,
        playsCount: Number(row.plays_count || 0),
        likesCount: Number(row.likes_count || 0),
        bookmarksCount: Number(row.bookmarks_count || 0),
        commentsCount: Number(row.comments_count || 0),
        likedByMe: extras?.likedSet?.has(id) ?? false,
        bookmarkedByMe: extras?.bookmarkedSet?.has(id) ?? false,
        status: (row.status === "archived" || row.status === "draft" ? row.status : "published") as
          | "published"
          | "archived"
          | "draft",
        publishedAt: String(row.published_at || row.created_at || new Date().toISOString()),
        createdAt: String(row.created_at || new Date().toISOString()),
        updatedAt: String(row.updated_at || new Date().toISOString()),
      };
    };

    // GET /api/radio/conductor?date=YYYY-MM-DD — the full daily playout plan (public, read-only).
    if (url.pathname === "/api/radio/conductor" && request.method === "GET") {
      if (!env.RADIO_DB) return Response.json({ error: "رادیو آماده نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const epsRes = await env.RADIO_DB.prepare(
          `SELECT * FROM radio_episodes WHERE status = 'published' ORDER BY published_at DESC LIMIT 200`
        ).all<Record<string, unknown>>();
        const episodes = (epsRes.results || []).map((e) => mapEpisodeRow(e));
        const today = tehranDateString();
        const date = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("date") || "")
          ? String(url.searchParams.get("date"))
          : today;
        const day = buildDailyConductor({
          date,
          episodes: conductorEpisodesFrom(episodes),
          tracks: await loadConductorTracks(env.RADIO_DB),
        });
        const now = date === today ? conductorNow(day, tehranSecondOfDay()) : null;
        return Response.json(
          { ...day, now },
          { headers: { "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=120" } }
        );
      } catch (err) {
        console.error("Worker radio conductor failed:", err);
        return Response.json({ error: "خطا در ساخت کنداکتور رادیو نوا." }, { status: 500 });
      }
    }

    // GET /api/radio2/overview
    if (url.pathname === "/api/radio2/overview" && request.method === "GET") {
      if (!env.RADIO_DB) {
        const fallbackShows = INITIAL_RADIO_SHOWS.map((s) => ({ ...s, episodesCount: 0, totalPlays: 0 }));
        const fallbackSchedule = buildContinuousRadioSchedule({
          schedule: [],
          shows: fallbackShows,
          episodes: [],
        });
        const fallbackResolved = resolveCurrentSchedulePlayback(fallbackSchedule, [], new Date(), fallbackShows);
        return Response.json({
          shows: fallbackShows,
          episodes: [],
          schedule: fallbackSchedule,
          grid: buildWeeklyGrid({ episodes: [], tracks: [], schedule: [] }),
          categories: [...RADIO_CATEGORIES],
          mode: fallbackResolved.mode,
          nowPlaying: fallbackResolved.nowPlaying,
          nextUp: fallbackResolved.nextUp,
          storageMode: "d1-chunks",
        });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const userId = await getRequestUserId(request, env);

        const [showsRes, epsRes, schedRes, catRes, licRes, votesRes, tracksRes] = await Promise.all([
          env.RADIO_DB.prepare(`SELECT * FROM radio_shows ORDER BY sort_order ASC`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(
            `SELECT * FROM radio_episodes WHERE status = 'published' ORDER BY published_at DESC LIMIT 60`
          ).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(
            `SELECT * FROM radio_schedule WHERE is_active = 1 ORDER BY day_of_week ASC, start_minute ASC`
          ).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT slug, label FROM podcast_categories ORDER BY sort_order ASC`).all<{
            slug: string;
            label: string;
          }>(),
          env.RADIO_DB.prepare(`SELECT id, title, youtube_allowed FROM media_licenses`).all<{
            id: string;
            title: string;
            youtube_allowed: number;
          }>(),
          env.RADIO_DB.prepare(
            `SELECT episode_id, option_id, COUNT(*) as cnt FROM podcast_poll_votes GROUP BY episode_id, option_id`
          ).all<{ episode_id: string; option_id: string; cnt: number }>(),
          env.RADIO_DB.prepare(
            `SELECT id, performer_name, title, category, farsi_category, duration_seconds FROM radio_tracks
             WHERE status = 'approved' ORDER BY score_overall DESC, created_at DESC LIMIT 30`
          ).all<Record<string, unknown>>().catch(() => ({ results: [] as Record<string, unknown>[] })),
        ]);

        const likedSet = new Set<string>();
        const bookmarkedSet = new Set<string>();
        const userVotes = new Map<string, string>();
        if (userId) {
          const [lRes, bRes, vRes] = await Promise.all([
            env.RADIO_DB.prepare(`SELECT episode_id FROM podcast_likes WHERE user_id = ?`).bind(userId).all<{ episode_id: string }>(),
            env.RADIO_DB.prepare(`SELECT episode_id FROM podcast_bookmarks WHERE user_id = ?`).bind(userId).all<{ episode_id: string }>(),
            env.RADIO_DB.prepare(`SELECT episode_id, option_id FROM podcast_poll_votes WHERE user_id = ?`).bind(userId).all<{ episode_id: string; option_id: string }>(),
          ]);
          (lRes.results || []).forEach((r) => likedSet.add(r.episode_id));
          (bRes.results || []).forEach((r) => bookmarkedSet.add(r.episode_id));
          (vRes.results || []).forEach((r) => userVotes.set(r.episode_id, r.option_id));
        }

        const voteCounts = new Map<string, Map<string, number>>();
        (votesRes.results || []).forEach((v) => {
          const m = voteCounts.get(v.episode_id) || new Map<string, number>();
          m.set(v.option_id, Number(v.cnt || 0));
          voteCounts.set(v.episode_id, m);
        });

        const licenseMap = new Map<string, { label: string; youtubeAllowed: boolean }>();
        (licRes.results || []).forEach((l) =>
          licenseMap.set(l.id, { label: l.title, youtubeAllowed: Number(l.youtube_allowed) === 1 })
        );

        const showTitleById = new Map<string, string>();
        const showHostById = new Map<string, string>();
        const epCounts = new Map<string, number>();
        const epPlays = new Map<string, number>();
        (epsRes.results || []).forEach((e) => {
          const sid = String(e.show_id || "");
          epCounts.set(sid, (epCounts.get(sid) || 0) + 1);
          epPlays.set(sid, (epPlays.get(sid) || 0) + Number(e.plays_count || 0));
        });

        const shows: RadioShow[] = (showsRes.results || []).map((s) => {
          const id = String(s.id);
          const title = String(s.title);
          showTitleById.set(id, title);
          showHostById.set(id, String(s.host_name || ""));
          return {
            id,
            slug: String(s.slug),
            title,
            subtitle: String(s.subtitle || ""),
            description: String(s.description || ""),
            hostName: String(s.host_name || ""),
            hostPersona: String(s.host_persona || ""),
            categorySlug: String(s.category_slug || "stories"),
            categoryLabel: String(s.category_label || ""),
            scheduleLabel: String(s.schedule_label || ""),
            coverTone: String(s.cover_tone || ""),
            youtubePlaylistId: String(s.youtube_playlist_id || ""),
            isActive: Number(s.is_active ?? 1) === 1,
            isFutureSlot: Number(s.is_future_slot ?? 0) === 1,
            episodesCount: epCounts.get(id) || 0,
            totalPlays: epPlays.get(id) || 0,
            sortOrder: Number(s.sort_order || 0),
          };
        });

        const episodes: RadioEpisode[] = (epsRes.results || []).map((e) =>
          mapEpisodeRow(e, {
            showTitle: showTitleById.get(String(e.show_id || "")) || "",
            likedSet,
            bookmarkedSet,
            userVotes,
            voteCounts,
            licenseMap,
          })
        );
        const epById = new Map(episodes.map((e) => [e.id, e]));

        const schedule: RadioScheduleSlot[] = (schedRes.results || []).map((r) => {
          const epId = r.episode_id ? String(r.episode_id) : null;
          const ep = epId ? epById.get(epId) : undefined;
          const sid = String(r.show_id || "");
          return {
            id: String(r.id),
            showId: sid,
            showTitle: showTitleById.get(sid) || "",
            episodeId: epId,
            episodeTitle: ep?.title || null,
            episodeAudioUrl: ep?.audioUrl || null,
            hostName: ep?.hostName || showHostById.get(sid) || "",
            dayOfWeek: Number(r.day_of_week || 0),
            startMinute: Number(r.start_minute || 480),
            durationMinutes: Number(r.duration_minutes || 30),
            isLive: Number(r.is_live || 0) === 1,
            isActive: Number(r.is_active ?? 1) === 1,
            sortOrder: Number(r.sort_order || 0),
          };
        });

        // Effective 24/7 schedule: stored slots preserved, gaps filled with
        // hourly rotation so every Tehran day is covered without overlap.
        const effectiveSchedule = buildContinuousRadioSchedule({ schedule, shows, episodes });
        const resolved = resolveCurrentSchedulePlayback(effectiveSchedule, episodes, new Date(), shows);

        // Daily conductor: what the 24/7 player actually plays today (date-seeded, anti-repeat).
        let conductor: Record<string, unknown> | undefined;
        try {
          const nowDate = new Date();
          const day = buildDailyConductor({
            now: nowDate,
            episodes: conductorEpisodesFrom(episodes),
            tracks: await loadConductorTracks(env.RADIO_DB),
          });
          const pos = conductorNow(day, tehranSecondOfDay(nowDate));
          conductor = {
            date: day.date,
            nowIndex: pos.index,
            offsetSeconds: pos.offsetSeconds,
            upcoming: day.items.slice(pos.index, pos.index + 80),
          };
        } catch (err) {
          console.error("Worker radio conductor failed:", err);
        }

        return Response.json({
          shows,
          episodes,
          schedule: effectiveSchedule,
          grid: buildWeeklyGrid({
            episodes,
            schedule,
            tracks: (tracksRes.results || []).map((t) => ({
              id: String(t.id),
              title: String(t.title || ""),
              performerName: String(t.performer_name || ""),
              category: String(t.category || t.farsi_category || ""),
              audioUrl: `/api/radio/audio/${String(t.id)}`,
              durationSeconds: Number(t.duration_seconds || 0),
            })),
          }),
          categories: catRes.results || [...RADIO_CATEGORIES],
          mode: resolved.mode,
          nowPlaying: resolved.nowPlaying,
          nextUp: resolved.nextUp,
          storageMode: env.RADIO_AUDIO ? "r2" : "d1-chunks",
          ...(conductor ? { conductor } : {}),
        });
      } catch (err) {
        console.error("Worker radio2 overview failed:", err);
        return Response.json({ error: "خطا در دریافت اطلاعات رادیو نوا." }, { status: 500 });
      }
    }

    // GET /api/radio2/episodes/:id
    const radio2EpisodeMatch = url.pathname.match(/^\/api\/radio2\/episodes\/([^/]+)$/);
    if (radio2EpisodeMatch && request.method === "GET") {
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const epId = decodeURIComponent(radio2EpisodeMatch[1]);
        const userId = await getRequestUserId(request, env);
        const row = await env.RADIO_DB.prepare(
          `SELECT e.*, s.title as show_title FROM radio_episodes e LEFT JOIN radio_shows s ON s.id = e.show_id WHERE e.id = ?`
        )
          .bind(epId)
          .first<Record<string, unknown>>();
        if (!row) return Response.json({ error: "قسمت مورد نظر یافت نشد." }, { status: 404 });

        const [commentsRes, votesRes, relatedRes] = await Promise.all([
          env.RADIO_DB.prepare(
            `SELECT c.id, c.episode_id, c.user_id, c.text, c.created_at, u.display_name, u.avatar_id
             FROM podcast_comments c LEFT JOIN users u ON u.id = c.user_id
             WHERE c.episode_id = ? ORDER BY c.created_at ASC LIMIT 80`
          )
            .bind(epId)
            .all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(
            `SELECT option_id, COUNT(*) as cnt FROM podcast_poll_votes WHERE episode_id = ? GROUP BY option_id`
          )
            .bind(epId)
            .all<{ option_id: string; cnt: number }>(),
          env.RADIO_DB.prepare(
            `SELECT * FROM radio_episodes WHERE status = 'published' AND id != ? ORDER BY (show_id = ?) DESC, published_at DESC LIMIT 4`
          )
            .bind(epId, String(row.show_id || ""))
            .all<Record<string, unknown>>(),
        ]);

        const likedSet = new Set<string>();
        const bookmarkedSet = new Set<string>();
        const userVotes = new Map<string, string>();
        if (userId) {
          const [lRow, bRow, vRow] = await Promise.all([
            env.RADIO_DB.prepare(`SELECT 1 as ok FROM podcast_likes WHERE episode_id = ? AND user_id = ?`).bind(epId, userId).first(),
            env.RADIO_DB.prepare(`SELECT 1 as ok FROM podcast_bookmarks WHERE episode_id = ? AND user_id = ?`).bind(epId, userId).first(),
            env.RADIO_DB.prepare(`SELECT option_id FROM podcast_poll_votes WHERE episode_id = ? AND user_id = ?`).bind(epId, userId).first<{ option_id: string }>(),
          ]);
          if (lRow) likedSet.add(epId);
          if (bRow) bookmarkedSet.add(epId);
          if (vRow?.option_id) userVotes.set(epId, vRow.option_id);
        }

        const voteCounts = new Map<string, Map<string, number>>();
        const m = new Map<string, number>();
        (votesRes.results || []).forEach((v) => m.set(v.option_id, Number(v.cnt || 0)));
        voteCounts.set(epId, m);

        return Response.json({
          episode: mapEpisodeRow(row, {
            showTitle: String(row.show_title || ""),
            likedSet,
            bookmarkedSet,
            userVotes,
            voteCounts,
          }),
          comments: (commentsRes.results || []).map((c) => ({
            id: String(c.id),
            episodeId: String(c.episode_id),
            userId: String(c.user_id),
            authorName: String(c.display_name || "شنونده نوا"),
            authorAvatarId: String(c.avatar_id || ""),
            text: String(c.text || ""),
            createdAt: String(c.created_at || ""),
          })),
          related: (relatedRes.results || []).map((r) => mapEpisodeRow(r)),
        });
      } catch (err) {
        console.error("Worker radio2 episode detail failed:", err);
        return Response.json({ error: "خطا در دریافت جزئیات قسمت." }, { status: 500 });
      }
    }

    // GET /api/radio2/audio/:id (HTTP 206 Partial Content, segmented)
    // D1 chunk rows are base64 slices whose boundaries are 4-char aligned,
    // so each row decodes independently: a range request fetches only the
    // rows it overlaps and a full download streams row by row. A 25-minute
    // episode is never assembled whole in Worker memory.
    const radio2AudioMatch = url.pathname.match(/^\/api\/radio2\/audio\/([^/]+)$/);
    if (radio2AudioMatch && request.method === "GET") {
      if (!env.RADIO_DB) return new Response("Database not configured", { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const rawId = decodeURIComponent(radio2AudioMatch[1]).replace(/\.(mp3|wav|ogg|webm|m4a)$/i, "");
        let row = await env.RADIO_DB.prepare(
          `SELECT id, storage_type, r2_key, mime_type, byte_size FROM radio_episodes WHERE id = ?`
        )
          .bind(rawId)
          .first<{ id: string; storage_type: string; r2_key: string | null; mime_type: string; byte_size: number }>();

        // Allow previewing unpublished audio from content_jobs when prefixed with job_
        if (!row && rawId.startsWith("job_")) {
          const jRow = await env.RADIO_DB.prepare(
            `SELECT id, storage_type, r2_key, audio_mime_type as mime_type, audio_byte_size as byte_size FROM content_jobs WHERE id = ?`
          )
            .bind(rawId.slice(4))
            .first<{ id: string; storage_type: string; r2_key: string | null; mime_type: string; byte_size: number }>();
          if (jRow) row = jRow;
        }
        if (!row || row.storage_type === "none") {
          return new Response("Audio not found", { status: 404 });
        }
        const mime = row.mime_type || "audio/mpeg";

        if (row.storage_type === "r2" && row.r2_key && env.RADIO_AUDIO) {
          const obj = await env.RADIO_AUDIO.get(row.r2_key);
          if (!obj) return new Response("Audio bytes missing", { status: 404 });
          const bytes = new Uint8Array(await obj.arrayBuffer());
          const range = parseByteRangeHeader(request.headers.get("Range"), bytes.byteLength);
          if (range) {
            const slice = bytes.slice(range.start, range.end + 1);
            return new Response(slice, {
              status: 206,
              headers: {
                "Content-Type": mime,
                "Content-Length": String(slice.byteLength),
                "Content-Range": `bytes ${range.start}-${range.end}/${bytes.byteLength}`,
                "Accept-Ranges": "bytes",
                "Cache-Control": "public, max-age=3600",
              },
            });
          }
          return new Response(bytes, {
            status: 200,
            headers: {
              "Content-Type": mime,
              "Content-Length": String(bytes.byteLength),
              "Accept-Ranges": "bytes",
              "Cache-Control": "public, max-age=3600",
            },
          });
        }

        const { results: rowMeta = [] } = await env.RADIO_DB.prepare(
          `SELECT chunk_index, length(data_base64) AS b64_len FROM radio_episode_chunks WHERE episode_id = ? ORDER BY chunk_index ASC`
        )
          .bind(row.id)
          .all<{ chunk_index: number; b64_len: number }>();
        if (!rowMeta.length) return new Response("Audio bytes missing", { status: 404 });
        // Decoded size per row: only the final row may carry padding, and
        // byte_size (when recorded) pins the exact total.
        const rowSizes = rowMeta.map((r) => Math.floor((Number(r.b64_len) * 3) / 4));
        let total = rowSizes.reduce((a, b) => a + b, 0);
        const recorded = Number(row.byte_size || 0);
        if (recorded > 0 && recorded <= total && total - recorded <= 2) {
          rowSizes[rowSizes.length - 1] -= total - recorded;
          total = recorded;
        }
        const fetchRowBytes = async (idx: number): Promise<Uint8Array> => {
          const r = await env.RADIO_DB!.prepare(
            `SELECT data_base64 FROM radio_episode_chunks WHERE episode_id = ? AND chunk_index = ?`
          )
            .bind(row!.id, rowMeta[idx].chunk_index)
            .first<{ data_base64: string }>();
          return r ? base64ToUint8Array(r.data_base64) : new Uint8Array(0);
        };

        const range = parseByteRangeHeader(request.headers.get("Range"), total);
        if (range) {
          const parts: Uint8Array[] = [];
          let offset = 0;
          for (let i = 0; i < rowMeta.length; i += 1) {
            const rowStart = offset;
            const rowEnd = offset + rowSizes[i] - 1;
            offset += rowSizes[i];
            if (rowEnd < range.start || rowStart > range.end) continue;
            const bytes = await fetchRowBytes(i);
            const from = Math.max(0, range.start - rowStart);
            const to = Math.min(rowSizes[i], range.end - rowStart + 1);
            parts.push(bytes.slice(from, to));
          }
          const body = new Uint8Array(parts.reduce((a, b) => a + b.byteLength, 0));
          let at = 0;
          for (const part of parts) { body.set(part, at); at += part.byteLength; }
          return new Response(body, {
            status: 206,
            headers: {
              "Content-Type": mime,
              "Content-Length": String(body.byteLength),
              "Content-Range": `bytes ${range.start}-${range.end}/${total}`,
              "Accept-Ranges": "bytes",
              "Cache-Control": "public, max-age=3600",
            },
          });
        }

        let nextRow = 0;
        const stream = new ReadableStream<Uint8Array>({
          async pull(controller) {
            if (nextRow >= rowMeta.length) {
              controller.close();
              return;
            }
            const idx = nextRow;
            nextRow += 1;
            const bytes = await fetchRowBytes(idx);
            controller.enqueue(bytes.slice(0, rowSizes[idx]));
          },
        });
        return new Response(stream, {
          status: 200,
          headers: {
            "Content-Type": mime,
            "Content-Length": String(total),
            "Accept-Ranges": "bytes",
            "Cache-Control": "public, max-age=3600",
          },
        });
      } catch (err) {
        console.error("Worker radio2 audio failed:", err);
        return new Response("Audio streaming error", { status: 500 });
      }
    }

    // POST /api/radio2/episodes/:id/play
    const radio2PlayMatch = url.pathname.match(/^\/api\/radio2\/episodes\/([^/]+)\/play$/);
    if (radio2PlayMatch && request.method === "POST") {
      if (!env.RADIO_DB) return Response.json({ ok: false }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const epId = decodeURIComponent(radio2PlayMatch[1]);
        const userId = await getRequestUserId(request, env);
        const body = (await request.json().catch(() => ({}))) as {
          secondsListened?: number;
          durationSeconds?: number;
          completed?: boolean;
          listenerKey?: string;
        };
        const seconds = Math.max(0, Math.min(86400, Math.round(Number(body.secondsListened || 0))));
        const duration = Math.max(0, Math.min(86400, Math.round(Number(body.durationSeconds || 0))));
        const completed = body.completed ? 1 : 0;
        const listenerKey = (body.listenerKey || userId || "anon").toString().slice(0, 64);

        await Promise.all([
          env.RADIO_DB.prepare(
            `INSERT INTO radio_play_history (id, episode_id, user_id, listener_key, seconds_listened, duration_seconds, completed, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(`play-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, epId, userId, listenerKey, seconds, duration, completed, new Date().toISOString())
            .run(),
          env.RADIO_DB.prepare(`UPDATE radio_episodes SET plays_count = plays_count + 1 WHERE id = ?`)
            .bind(epId)
            .run(),
        ]);
        return Response.json({ ok: true });
      } catch (err) {
        console.error("Worker radio2 play log failed:", err);
        return Response.json({ ok: false }, { status: 500 });
      }
    }

    // POST /api/radio2/episodes/:id/like
    const radio2LikeMatch = url.pathname.match(/^\/api\/radio2\/episodes\/([^/]+)\/like$/);
    if (radio2LikeMatch && request.method === "POST") {
      const userId = await getRequestUserId(request, env);
      if (!userId) return Response.json({ error: "برای پسندیدن برنامه وارد حساب شوید." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const epId = decodeURIComponent(radio2LikeMatch[1]);
        const existing = await env.RADIO_DB.prepare(
          `SELECT 1 as ok FROM podcast_likes WHERE episode_id = ? AND user_id = ?`
        ).bind(epId, userId).first();
        let liked = false;
        if (existing) {
          await env.RADIO_DB.prepare(`DELETE FROM podcast_likes WHERE episode_id = ? AND user_id = ?`).bind(epId, userId).run();
        } else {
          await env.RADIO_DB.prepare(`INSERT INTO podcast_likes (episode_id, user_id, created_at) VALUES (?, ?, ?)`).bind(epId, userId, new Date().toISOString()).run();
          liked = true;
        }
        const cnt = await env.RADIO_DB.prepare(`SELECT COUNT(*) as c FROM podcast_likes WHERE episode_id = ?`).bind(epId).first<{ c: number }>();
        const likesCount = Number(cnt?.c || 0);
        await env.RADIO_DB.prepare(`UPDATE radio_episodes SET likes_count = ? WHERE id = ?`).bind(likesCount, epId).run();
        return Response.json({ liked, likesCount });
      } catch (err) {
        console.error("Worker radio2 like failed:", err);
        return Response.json({ error: "خطا در ثبت پسند." }, { status: 500 });
      }
    }

    // POST /api/radio2/episodes/:id/bookmark
    const radio2BookmarkMatch = url.pathname.match(/^\/api\/radio2\/episodes\/([^/]+)\/bookmark$/);
    if (radio2BookmarkMatch && request.method === "POST") {
      const userId = await getRequestUserId(request, env);
      if (!userId) return Response.json({ error: "برای ذخیره برنامه وارد حساب شوید." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const epId = decodeURIComponent(radio2BookmarkMatch[1]);
        const existing = await env.RADIO_DB.prepare(
          `SELECT 1 as ok FROM podcast_bookmarks WHERE episode_id = ? AND user_id = ?`
        ).bind(epId, userId).first();
        let bookmarked = false;
        if (existing) {
          await env.RADIO_DB.prepare(`DELETE FROM podcast_bookmarks WHERE episode_id = ? AND user_id = ?`).bind(epId, userId).run();
        } else {
          await env.RADIO_DB.prepare(`INSERT INTO podcast_bookmarks (episode_id, user_id, created_at) VALUES (?, ?, ?)`).bind(epId, userId, new Date().toISOString()).run();
          bookmarked = true;
        }
        const cnt = await env.RADIO_DB.prepare(`SELECT COUNT(*) as c FROM podcast_bookmarks WHERE episode_id = ?`).bind(epId).first<{ c: number }>();
        const bookmarksCount = Number(cnt?.c || 0);
        await env.RADIO_DB.prepare(`UPDATE radio_episodes SET bookmarks_count = ? WHERE id = ?`).bind(bookmarksCount, epId).run();
        return Response.json({ bookmarked, bookmarksCount });
      } catch (err) {
        console.error("Worker radio2 bookmark failed:", err);
        return Response.json({ error: "خطا در ذخیره برنامه." }, { status: 500 });
      }
    }

    // POST /api/radio2/episodes/:id/comments
    const radio2CommentMatch = url.pathname.match(/^\/api\/radio2\/episodes\/([^/]+)\/comments$/);
    if (radio2CommentMatch && request.method === "POST") {
      const userId = await getRequestUserId(request, env);
      if (!userId) return Response.json({ error: "برای ثبت نظر وارد حساب شوید." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const epId = decodeURIComponent(radio2CommentMatch[1]);
        const body = (await request.json()) as { text?: string };
        const text = (body.text || "").trim().slice(0, 500);
        if (!text) return Response.json({ error: "متن نظر خالی است." }, { status: 400 });
        const cid = `pc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const now = new Date().toISOString();
        await env.RADIO_DB.prepare(
          `INSERT INTO podcast_comments (id, episode_id, user_id, text, created_at) VALUES (?, ?, ?, ?, ?)`
        ).bind(cid, epId, userId, text, now).run();
        const cnt = await env.RADIO_DB.prepare(`SELECT COUNT(*) as c FROM podcast_comments WHERE episode_id = ?`).bind(epId).first<{ c: number }>();
        const commentsCount = Number(cnt?.c || 0);
        await env.RADIO_DB.prepare(`UPDATE radio_episodes SET comments_count = ? WHERE id = ?`).bind(commentsCount, epId).run();
        const uRow = await env.RADIO_DB.prepare(`SELECT display_name, avatar_id FROM users WHERE id = ?`).bind(userId).first<{ display_name: string; avatar_id?: string }>();
        return Response.json({
          comment: {
            id: cid,
            episodeId: epId,
            userId,
            authorName: uRow?.display_name || "شنونده نوا",
            authorAvatarId: uRow?.avatar_id || "",
            text,
            createdAt: now,
          },
          commentsCount,
        });
      } catch (err) {
        console.error("Worker radio2 comment failed:", err);
        return Response.json({ error: "خطا در ثبت نظر." }, { status: 500 });
      }
    }

    // POST /api/radio2/episodes/:id/poll
    const radio2PollMatch = url.pathname.match(/^\/api\/radio2\/episodes\/([^/]+)\/poll$/);
    if (radio2PollMatch && request.method === "POST") {
      const userId = await getRequestUserId(request, env);
      if (!userId) return Response.json({ error: "برای شرکت در نظرسنجی وارد حساب شوید." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const epId = decodeURIComponent(radio2PollMatch[1]);
        const body = (await request.json()) as { optionId?: string };
        const optionId = (body.optionId || "").trim().slice(0, 64);
        if (!optionId) return Response.json({ error: "گزینه نامعتبر است." }, { status: 400 });
        await env.RADIO_DB.prepare(
          `INSERT OR REPLACE INTO podcast_poll_votes (episode_id, user_id, option_id, created_at) VALUES (?, ?, ?, ?)`
        ).bind(epId, userId, optionId, new Date().toISOString()).run();
        const votesRes = await env.RADIO_DB.prepare(
          `SELECT option_id, COUNT(*) as cnt FROM podcast_poll_votes WHERE episode_id = ? GROUP BY option_id`
        ).bind(epId).all<{ option_id: string; cnt: number }>();
        const counts: Record<string, number> = {};
        (votesRes.results || []).forEach((v) => {
          counts[v.option_id] = Number(v.cnt || 0);
        });
        return Response.json({ ok: true, userVotedOptionId: optionId, counts });
      } catch (err) {
        console.error("Worker radio2 poll failed:", err);
        return Response.json({ error: "خطا در ثبت رای." }, { status: 500 });
      }
    }

    // POST /api/radio2/suggestions
    if (url.pathname === "/api/radio2/suggestions" && request.method === "POST") {
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const body = (await request.json()) as {
          showId?: string | null;
          kind?: string;
          senderName?: string;
          message?: string;
        };
        const message = (body.message || "").trim().slice(0, 600);
        if (message.length < 5) {
          return Response.json({ error: "لطفاً پیشنهاد یا سؤال خود را کامل‌تر بنویسید." }, { status: 400 });
        }
        const id = `sug-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const kind = body.kind === "question" ? "question" : "topic";
        const senderName = (body.senderName || "شنونده نوا").trim().slice(0, 60);
        await env.RADIO_DB.prepare(
          `INSERT INTO radio_suggestions (id, show_id, kind, sender_name, message, status, created_at)
           VALUES (?, ?, ?, ?, ?, 'new', ?)`
        ).bind(id, body.showId || null, kind, senderName, message, new Date().toISOString()).run();
        return Response.json({ ok: true, id });
      } catch (err) {
        console.error("Worker radio2 suggestion failed:", err);
        return Response.json({ error: "خطا در ثبت پیشنهاد." }, { status: 500 });
      }
    }

    // ======================== NAVA AI CONTENT STUDIO ADMIN ROUTES ========================
    if (url.pathname === "/api/admin/radio2/dashboard" && request.method === "GET") {
      if (!(await isRequestAdmin(request, env))) {
        return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      }
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const [showsRes, jobsRes, sourcesRes, epsRes, schedRes, licRes, ytRes, sugRes, playStats] = await Promise.all([
          env.RADIO_DB.prepare(`SELECT * FROM radio_shows ORDER BY sort_order ASC`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT * FROM content_jobs ORDER BY updated_at DESC LIMIT 60`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT * FROM content_sources ORDER BY created_at DESC LIMIT 200`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT * FROM radio_episodes ORDER BY published_at DESC LIMIT 60`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT * FROM radio_schedule ORDER BY day_of_week ASC, start_minute ASC`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT * FROM media_licenses ORDER BY created_at DESC LIMIT 80`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT * FROM youtube_publications ORDER BY updated_at DESC LIMIT 60`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT * FROM radio_suggestions ORDER BY created_at DESC LIMIT 60`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(
            `SELECT COUNT(DISTINCT listener_key) as listeners, AVG(seconds_listened) as avg_sec,
             AVG(CASE WHEN duration_seconds > 0 THEN MIN(100, (seconds_listened * 100.0) / duration_seconds) ELSE 0 END) as avg_comp
             FROM radio_play_history`
          ).first<{ listeners: number; avg_sec: number; avg_comp: number }>(),
        ]);

        const showTitleMap = new Map<string, string>();
        (showsRes.results || []).forEach((s) => showTitleMap.set(String(s.id), String(s.title)));

        const sourcesByJob = new Map<string, Array<Record<string, unknown>>>();
        (sourcesRes.results || []).forEach((src) => {
          const jid = String(src.job_id || "");
          const arr = sourcesByJob.get(jid) || [];
          arr.push(src);
          sourcesByJob.set(jid, arr);
        });

        const jobsByStage: Record<RadioJobStage, number> = {
          draft: 0,
          research: 0,
          script: 0,
          audio_production: 0,
          review: 0,
          approved: 0,
          published: 0,
        };

        const jobs = (jobsRes.results || []).map((j) => {
          const st = (String(j.stage || "draft") in jobsByStage ? String(j.stage) : "draft") as RadioJobStage;
          jobsByStage[st] += 1;
          const jid = String(j.id);
          const hasAudio = String(j.storage_type || "none") !== "none";
          return {
            id: jid,
            showId: String(j.show_id || ""),
            showTitle: showTitleMap.get(String(j.show_id || "")) || "",
            title: String(j.title || ""),
            topic: String(j.topic || ""),
            targetAudience: String(j.target_audience || ""),
            stage: st,
            editorNotes: String(j.editor_notes || ""),
            researchSummary: String(j.research_summary || ""),
            scriptText: String(j.script_text || ""),
            scriptManual: Number(j.script_manual || 0) === 1,
            presenterName: String(j.presenter_name || ""),
            musicExpertNotes: String(j.music_expert_notes || ""),
            presenterNotes: String(j.presenter_notes || ""),
            presenterDualHost: Number(j.presenter_dual_host || 0) === 1,
            producerNotes: String(j.producer_notes || ""),
            publisherTitle: String(j.publisher_title || ""),
            publisherDescription: String(j.publisher_description || ""),
            publisherTags: safeParseJsonArray<string>(String(j.publisher_tags_json || "[]")),
            shortClips: safeParseJsonArray<{ title: string; startHint: string; hook: string }>(
              String(j.short_clips_json || "[]")
            ),
            hasUncertainFacts: Number(j.has_uncertain_facts || 0) === 1,
            audioUrl: hasAudio ? `/api/radio2/audio/${encodeURIComponent("job_" + jid)}` : null,
            audioMimeType: j.audio_mime_type ? String(j.audio_mime_type) : null,
            audioByteSize: Number(j.audio_byte_size || 0),
            durationSeconds: Number(j.duration_seconds || 0),
            ttsProgress: (() => {
              const tp = parseTtsProgress(j.tts_progress_json);
              return tp
                ? { segmentsTotal: tp.segmentsTotal, segmentsDone: tp.segmentsDone, complete: tp.complete, durationSeconds: Math.round(tp.durationSeconds), byteSize: tp.byteSize }
                : null;
            })(),
            licenseId: j.license_id ? String(j.license_id) : null,
            publishedEpisodeId: j.published_episode_id ? String(j.published_episode_id) : null,
            aiDisclosureRequired: Number(j.ai_disclosure_required ?? 1) === 1,
            lastError: j.last_error ? String(j.last_error) : null,
            sources: (sourcesByJob.get(jid) || []).map((s) => ({
              id: String(s.id),
              jobId: jid,
              title: String(s.title || ""),
              url: String(s.url || ""),
              note: String(s.note || ""),
              verified: Number(s.verified || 0) === 1,
              isUncertain: Number(s.is_uncertain || 0) === 1,
              createdAt: String(s.created_at || ""),
            })),
            createdAt: String(j.created_at || ""),
            updatedAt: String(j.updated_at || ""),
          };
        });

        const episodes = (epsRes.results || []).map((e) =>
          mapEpisodeRow(e, { showTitle: showTitleMap.get(String(e.show_id || "")) || "" })
        );
        const totalPlays = episodes.reduce((acc, e) => acc + e.playsCount, 0);
        const totalLikes = episodes.reduce((acc, e) => acc + e.likesCount, 0);
        const totalBookmarks = episodes.reduce((acc, e) => acc + e.bookmarksCount, 0);
        const totalComments = episodes.reduce((acc, e) => acc + e.commentsCount, 0);

        const playsByShow = new Map<string, number>();
        episodes.forEach((e) => playsByShow.set(e.showId, (playsByShow.get(e.showId) || 0) + e.playsCount));
        let topShowTitle = "هنوز آماری ثبت نشده";
        let maxPlays = 0;
        playsByShow.forEach((cnt, sid) => {
          if (cnt > maxPlays) {
            maxPlays = cnt;
            topShowTitle = showTitleMap.get(sid) || topShowTitle;
          }
        });

        const youtubePublications = (ytRes.results || []).map((y) => ({
          id: String(y.id),
          episodeId: y.episode_id ? String(y.episode_id) : null,
          jobId: y.job_id ? String(y.job_id) : null,
          showId: String(y.show_id || ""),
          title: String(y.title || ""),
          description: String(y.description || ""),
          tags: safeParseJsonArray<string>(String(y.tags_json || "[]")),
          playlistId: String(y.playlist_id || ""),
          privacyStatus: (String(y.privacy_status || "private") as YoutubePrivacyStatus),
          scheduledFor: y.scheduled_for ? String(y.scheduled_for) : null,
          status: String(y.status || "ready"),
          youtubeVideoId: y.youtube_video_id ? String(y.youtube_video_id) : null,
          youtubeUrl: y.youtube_url ? String(y.youtube_url) : null,
          srtCaptions: String(y.srt_captions || ""),
          aiDisclosureText: String(y.ai_disclosure_text || ""),
          lastError: y.last_error ? String(y.last_error) : null,
          createdAt: String(y.created_at || ""),
          updatedAt: String(y.updated_at || ""),
        }));

        const gridTracksRes = await env.RADIO_DB.prepare(
          `SELECT id, performer_name, title, category, farsi_category, duration_seconds FROM radio_tracks
           WHERE status = 'approved' ORDER BY score_overall DESC, created_at DESC LIMIT 30`
        ).all<Record<string, unknown>>().catch(() => ({ results: [] as Record<string, unknown>[] }));
        const grid = buildWeeklyGrid({
          episodes,
          schedule: (schedRes.results || []).map((r) => ({
            id: String(r.id), showId: String(r.show_id || ""), showTitle: "",
            episodeId: r.episode_id ? String(r.episode_id) : null, hostName: "",
            dayOfWeek: Number(r.day_of_week || 0), startMinute: Number(r.start_minute || 480),
            durationMinutes: Number(r.duration_minutes || 30),
            isLive: Number(r.is_live || 0) === 1, isActive: Number(r.is_active ?? 1) === 1,
            sortOrder: Number(r.sort_order || 0),
          })),
          tracks: (gridTracksRes.results || []).map((t) => ({
            id: String(t.id), title: String(t.title || ""),
            performerName: String(t.performer_name || ""),
            category: String(t.category || t.farsi_category || ""),
            audioUrl: `/api/radio/audio/${String(t.id)}`,
            durationSeconds: Number(t.duration_seconds || 0),
          })),
        });
        return Response.json({
          grid,
          shows: (showsRes.results || []).map((s) => ({
            id: String(s.id),
            slug: String(s.slug),
            title: String(s.title),
            subtitle: String(s.subtitle || ""),
            description: String(s.description || ""),
            hostName: String(s.host_name || ""),
            hostPersona: String(s.host_persona || ""),
            categorySlug: String(s.category_slug || ""),
            categoryLabel: String(s.category_label || ""),
            scheduleLabel: String(s.schedule_label || ""),
            coverTone: String(s.cover_tone || ""),
            youtubePlaylistId: String(s.youtube_playlist_id || ""),
            isActive: Number(s.is_active ?? 1) === 1,
            isFutureSlot: Number(s.is_future_slot ?? 0) === 1,
            episodesCount: episodes.filter((e) => e.showId === String(s.id)).length,
            totalPlays: playsByShow.get(String(s.id)) || 0,
            sortOrder: Number(s.sort_order || 0),
          })),
          jobs,
          episodes,
          schedule: (schedRes.results || []).map((r) => ({
            id: String(r.id),
            showId: String(r.show_id || ""),
            showTitle: showTitleMap.get(String(r.show_id || "")) || "",
            episodeId: r.episode_id ? String(r.episode_id) : null,
            dayOfWeek: Number(r.day_of_week || 0),
            startMinute: Number(r.start_minute || 480),
            durationMinutes: Number(r.duration_minutes || 30),
            isLive: Number(r.is_live || 0) === 1,
            isActive: Number(r.is_active ?? 1) === 1,
            sortOrder: Number(r.sort_order || 0),
          })),
          licenses: (licRes.results || []).map((l) => ({
            id: String(l.id),
            title: String(l.title || ""),
            sourceName: String(l.source_name || ""),
            sourceUrl: String(l.source_url || ""),
            scope: String(l.scope || "pending_review") as RadioLicenseScope,
            siteAllowed: Number(l.site_allowed || 0) === 1,
            youtubeAllowed: Number(l.youtube_allowed || 0) === 1,
            aiGenerated: Number(l.ai_generated || 0) === 1,
            attributionText: String(l.attribution_text || ""),
            notes: String(l.notes || ""),
            createdAt: String(l.created_at || ""),
          })),
          youtubePublications,
          suggestions: (sugRes.results || []).map((sg) => ({
            id: String(sg.id),
            showId: sg.show_id ? String(sg.show_id) : null,
            showTitle: sg.show_id ? showTitleMap.get(String(sg.show_id)) || "" : "",
            kind: sg.kind === "question" ? "question" : "topic",
            senderName: String(sg.sender_name || ""),
            message: String(sg.message || ""),
            status: sg.status === "converted" ? "converted" : sg.status === "reviewed" ? "reviewed" : "new",
            createdAt: String(sg.created_at || ""),
          })),
          analytics: {
            totalEpisodes: episodes.length,
            totalPlays,
            uniqueListeners: Number(playStats?.listeners || 0),
            avgListenSeconds: Math.round(Number(playStats?.avg_sec || 0)),
            avgCompletionPct: Math.round(Number(playStats?.avg_comp || 0)),
            totalLikes,
            totalBookmarks,
            totalComments,
            topShowTitle,
            jobsByStage,
            approvedJobsCount: jobsByStage.approved,
            youtubeUploadedCount: youtubePublications.filter((y) => y.status === "uploaded").length,
            youtubeReadyCount: youtubePublications.filter((y) => y.status === "ready").length,
            youtubeFailedCount: youtubePublications.filter((y) => y.status === "failed").length,
          },
          storageMode: env.RADIO_AUDIO ? "r2" : "d1-chunks",
          geminiConfigured: Boolean(env.GEMINI_API_KEY?.trim()),
          youtubeConfigured: hasYoutubeOAuth,
        });
      } catch (err) {
        console.error("Worker admin radio2 dashboard failed:", err);
        return Response.json({ error: "خطا در دریافت داشبورد استودیو رادیو." }, { status: 500 });
      }
    }


    // POST /api/admin/radio2/grid/draft-next-week — weekly spoken-content
    // drafts (قصه شب / خلاصه کتاب / شاعر هفته / آموزش) into the admin review
    // queue. Scripts via Gemini; NEVER auto-published.
    if (url.pathname === "/api/admin/radio2/grid/draft-next-week" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const plan = buildNextWeekDraftPlan(new Date());
        const created: Array<{ id: string; title: string; scriptReady: boolean }> = [];
        const skipped: string[] = [];
        const failed: string[] = [];
        for (const item of plan.items) {
          const marker = `[${item.key}]`;
          const existing = await env.RADIO_DB.prepare(
            `SELECT id FROM content_jobs WHERE topic LIKE ? LIMIT 1`
          ).bind(`%${marker}%`).first<{ id: string }>();
          if (existing) { skipped.push(item.title); continue; }
          let script = "";
          let scriptError = "";
          if (env.GEMINI_API_KEY?.trim()) {
            // Long-form قصه شب/خلاصه کتاب (20–30 min) are written in
            // sequential parts; a part failure keeps what was written and
            // says so honestly instead of pretending the length is met.
            const parts: string[] = [];
            for (let part = 0; part < item.scriptParts; part += 1) {
              const aiRes = await callGeminiRest(
                env.GEMINI_API_KEY,
                {
                  contents: [{ role: "user", parts: [{ text: buildDraftScriptPartPrompt(item, part, parts.join("\n\n")) }] }],
                  generationConfig: { temperature: 0.7, maxOutputTokens: item.scriptParts > 1 ? 3200 : 1600 },
                },
                item.scriptParts > 1 ? 90000 : 30000
              );
              if (aiRes.ok && aiRes.text.trim().length >= 200) {
                parts.push(aiRes.text.trim());
              } else {
                scriptError = `تولید بخش ${part + 1} از ${item.scriptParts} سناریو با جمینای ناموفق بود؛ متن ناقص است و مدیر باید آن را کامل کند.`;
                break;
              }
            }
            script = parts.join("\n\n").slice(0, 22000);
            if (script && !scriptError && script.length < item.targetChars.min) {
              scriptError = `متن تولیدشده ${script.length} نویسه است و به حداقل استاندارد ${item.targetChars.min} نویسه (${item.targetMinutes.min} دقیقه) نرسید؛ پیش از تولید صدا باید گسترش یابد.`;
            }
          } else {
            scriptError = "کلید جمینای ثبت نشده؛ موضوع ثبت شد تا مدیر دستی ادامه دهد.";
          }
          const id = `job-grid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          const now = new Date().toISOString();
          await env.RADIO_DB.prepare(
            `INSERT INTO content_jobs (id, show_id, title, topic, target_audience, stage, script_text, editor_notes, presenter_dual_host, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 'review', ?, ?, 0, ?, ?)`
          ).bind(
            id, item.showId, item.title, `${marker} ${item.topic.replace(/^\[grid-[^\]]+\]\s*/, "")}`,
            "شنوندگان رادیو نوا", script,
            script
              ? `پیش‌نویس کنداکتور هفتگی (${script.length} نویسه، حدود ${Math.round(script.length / 530)} دقیقه)؛ پیش از تولید صدا و انتشار، بازبینی مدیر لازم است.${scriptError ? " " + scriptError : ""}`
              : scriptError,
            now, now
          ).run();
          created.push({ id, title: item.title, scriptReady: Boolean(script) && !scriptError });
          if (!script) failed.push(item.title);
        }
        return Response.json({
          ok: true,
          weekKey: plan.weekKey,
          poet: plan.poet,
          created,
          skipped,
          scriptFailed: failed,
          message: created.length > 0
            ? `${created.length} پیش‌نویس قسمت هفته بعد در صف بازبینی مدیر ثبت شد (شاعر هفته: ${plan.poet}). هیچ قسمتی منتشر نشد.`
            : "پیش‌نویس‌های هفته بعد قبلاً ساخته شده‌اند؛ مورد تازه‌ای ثبت نشد.",
        });
      } catch (err) {
        console.error("Worker grid draft-next-week failed:", err);
        return Response.json({ error: "خطا در ساخت پیش‌نویس‌های هفته بعد." }, { status: 500 });
      }
    }

    // POST /api/admin/radio2/jobs
    if (url.pathname === "/api/admin/radio2/jobs" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const body = (await request.json()) as {
          showId?: string;
          title?: string;
          topic?: string;
          targetAudience?: string;
          presenterDualHost?: boolean;
          scriptText?: string;
          scriptManual?: boolean;
          presenterName?: string;
        };
        const showId = (body.showId || "show-morning").trim();
        const title = (body.title || "").trim().slice(0, 140);
        const topic = (body.topic || title).trim().slice(0, 300);
        if (!title) return Response.json({ error: "عنوان قسمت الزامی است." }, { status: 400 });
        const id = `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const now = new Date().toISOString();
        const scriptUpdate = resolveJobScriptUpdate({ scriptText: "", scriptManual: false }, body);
        await env.RADIO_DB.prepare(
          `INSERT INTO content_jobs (id, show_id, title, topic, target_audience, stage, script_text, script_manual, presenter_name, presenter_dual_host, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?)`
        ).bind(
          id,
          showId,
          title,
          topic,
          (body.targetAudience || "علاقه‌مندان موسیقی و صدا").trim().slice(0, 120),
          scriptUpdate.scriptText,
          scriptUpdate.scriptManual ? 1 : 0,
          typeof body.presenterName === "string" ? body.presenterName.trim().slice(0, 80) : "",
          body.presenterDualHost || showId === "show-music-talk" ? 1 : 0,
          now,
          now
        ).run();
        return Response.json(
          { ok: true, id, job: { id, showId, title, topic, stage: "draft", createdAt: now, updatedAt: now } },
          { status: 201 }
        );
      } catch (err) {
        console.error("Worker admin radio2 create job failed:", err);
        return Response.json({ error: "خطا در ایجاد برنامه جدید." }, { status: 500 });
      }
    }

    // PATCH /api/admin/radio2/jobs/:id
    const adminJobPatchMatch = url.pathname.match(/^\/api\/admin\/radio2\/jobs\/([^/]+)$/);
    if (adminJobPatchMatch && request.method === "PATCH") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const jobId = decodeURIComponent(adminJobPatchMatch[1]);
        const body = (await request.json()) as Record<string, unknown>;
        const existing = await env.RADIO_DB.prepare(`SELECT * FROM content_jobs WHERE id = ?`).bind(jobId).first<Record<string, unknown>>();
        if (!existing) return Response.json({ error: "برنامه یافت نشد." }, { status: 404 });

        const allowedStages = new Set(["draft", "research", "script", "audio_production", "review", "approved"]);
        const nextStage = typeof body.stage === "string" && allowedStages.has(body.stage)
          ? body.stage
          : String(existing.stage || "draft");
        if (nextStage === "approved" && String(existing.stage) !== "approved" && String(existing.stage) !== "published") {
          const gateLicenseId = body.licenseId === null ? null : typeof body.licenseId === "string" ? body.licenseId : existing.license_id ? String(existing.license_id) : null;
          const approveProgress = parseTtsProgress(existing.tts_progress_json);
          if (approveProgress && !approveProgress.complete) {
            return Response.json({ error: `تأیید ممکن نیست: تولید صدا کامل نشده است (قطعه ${approveProgress.segmentsDone} از ${approveProgress.segmentsTotal}). ابتدا تولید صدا را ادامه دهید تا کامل شود.` }, { status: 409 });
          }
          const hasAudio = String(existing.storage_type || "none") !== "none" && Number(existing.audio_byte_size || 0) > 0;
          if (!hasAudio) {
            return Response.json({ error: "تأیید ممکن نیست: پرونده هنوز فایل صوتی ندارد. ابتدا صدا را با TTS تولید یا بارگذاری کنید." }, { status: 409 });
          }
          if (!gateLicenseId) {
            return Response.json({ error: "تأیید ممکن نیست: مجوز رسانه پرونده انتخاب نشده است." }, { status: 409 });
          }
          const gateLicense = await env.RADIO_DB.prepare(`SELECT site_allowed, ai_generated FROM media_licenses WHERE id = ?`).bind(gateLicenseId).first<{ site_allowed: number; ai_generated: number }>();
          if (!gateLicense) return Response.json({ error: "مجوز رسانه انتخاب‌شده یافت نشد." }, { status: 404 });
          if (!gateLicense.site_allowed && !gateLicense.ai_generated) {
            return Response.json({ error: "تأیید ممکن نیست: مجوز انتخاب‌شده اجازه انتشار در سایت را نمی‌دهد." }, { status: 409 });
          }
        }
        const now = new Date().toISOString();
        const scriptUpdate = resolveJobScriptUpdate(
          { scriptText: String(existing.script_text || ""), scriptManual: Number(existing.script_manual || 0) === 1 },
          body
        );

        await env.RADIO_DB.prepare(
          `UPDATE content_jobs SET
            title = ?, topic = ?, stage = ?, editor_notes = ?, research_summary = ?,
            script_text = ?, script_manual = ?, presenter_name = ?, music_expert_notes = ?, presenter_notes = ?, producer_notes = ?,
            publisher_title = ?, publisher_description = ?, license_id = ?,
            ai_disclosure_required = ?, has_uncertain_facts = ?, updated_at = ?
           WHERE id = ?`
        ).bind(
          typeof body.title === "string" ? body.title.trim().slice(0, 140) : String(existing.title || ""),
          typeof body.topic === "string" ? body.topic.trim().slice(0, 300) : String(existing.topic || ""),
          nextStage,
          typeof body.editorNotes === "string" ? body.editorNotes : String(existing.editor_notes || ""),
          typeof body.researchSummary === "string" ? body.researchSummary : String(existing.research_summary || ""),
          scriptUpdate.scriptText,
          scriptUpdate.scriptManual ? 1 : 0,
          typeof body.presenterName === "string" ? body.presenterName.trim().slice(0, 80) : String(existing.presenter_name || ""),
          typeof body.musicExpertNotes === "string" ? body.musicExpertNotes : String(existing.music_expert_notes || ""),
          typeof body.presenterNotes === "string" ? body.presenterNotes : String(existing.presenter_notes || ""),
          typeof body.producerNotes === "string" ? body.producerNotes : String(existing.producer_notes || ""),
          typeof body.publisherTitle === "string" ? body.publisherTitle : String(existing.publisher_title || ""),
          typeof body.publisherDescription === "string" ? body.publisherDescription : String(existing.publisher_description || ""),
          body.licenseId === null ? null : typeof body.licenseId === "string" ? body.licenseId : existing.license_id ? String(existing.license_id) : null,
          typeof body.aiDisclosureRequired === "boolean" ? (body.aiDisclosureRequired ? 1 : 0) : Number(existing.ai_disclosure_required ?? 1),
          typeof body.hasUncertainFacts === "boolean" ? (body.hasUncertainFacts ? 1 : 0) : Number(existing.has_uncertain_facts || 0),
          now,
          jobId
        ).run();

        if (nextStage === "approved" && String(existing.stage) !== "approved") {
          await env.RADIO_DB.prepare(
            `INSERT INTO content_approvals (id, job_id, action, note, created_at) VALUES (?, ?, 'approved', ?, ?)`
          ).bind(`app-${Date.now()}`, jobId, "تایید مدیر در پنل استودیو", now).run();
        }
        return Response.json({ ok: true, stage: nextStage });
      } catch (err) {
        console.error("Worker admin radio2 patch job failed:", err);
        return Response.json({ error: "خطا در ذخیره تغییرات." }, { status: 500 });
      }
    }

    // POST /api/admin/radio2/jobs/:id/run-stage (Server-side Gemini AI Agents)
    const adminJobRunMatch = url.pathname.match(/^\/api\/admin\/radio2\/jobs\/([^/]+)\/run-stage$/);
    if (adminJobRunMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      if (!env.GEMINI_API_KEY?.trim()) {
        return Response.json({ error: "کلید GEMINI_API_KEY در تنظیمات سرور تعریف نشده است." }, { status: 503 });
      }
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const jobId = decodeURIComponent(adminJobRunMatch[1]);
        const body = (await request.json()) as { role?: RadioAiAgentRole; confirmOverwrite?: boolean };
        const role = body.role;
        if (!role || !["editor", "researcher", "scriptwriter", "music_expert", "publisher"].includes(role)) {
          return Response.json({ error: "نقش هوش مصنوعی نامعتبر است." }, { status: 400 });
        }

        const job = await env.RADIO_DB.prepare(`SELECT * FROM content_jobs WHERE id = ?`).bind(jobId).first<Record<string, unknown>>();
        if (!job) return Response.json({ error: "برنامه یافت نشد." }, { status: 404 });
        if (
          role === "scriptwriter" &&
          !canAiOverwriteScript(
            { scriptText: String(job.script_text || ""), scriptManual: Number(job.script_manual || 0) === 1 },
            body.confirmOverwrite
          )
        ) {
          return Response.json(
            { error: "متن گویندگی دستی/تأییدشده مدیر ثبت شده و نویسنده هوشمند بدون تأیید صریح آن را بازنویسی نمی‌کند.", code: "manual_script_protected" },
            { status: 409 }
          );
        }
        const show = await env.RADIO_DB.prepare(`SELECT * FROM radio_shows WHERE id = ?`).bind(String(job.show_id)).first<Record<string, unknown>>();
        const existingTitlesRes = await env.RADIO_DB.prepare(`SELECT title FROM radio_episodes LIMIT 30`).all<{ title: string }>();
        const existingTitles = (existingTitlesRes.results || []).map((r) => r.title).join(" | ");

        let prompt = "";
        if (role === "editor") {
          prompt = `تو سردبیر هوشمند رادیو نوا (AI Editor) هستی. فقط یک JSON معتبر فارسی برگردان:
{"titleSuggestion":"عنوان جذاب و غیراجباری","editorNotes":"پیشنهاد زاویه دید، ساختار و جلوگیری از تکرار","audience":"مخاطب هدف"}
برنامه: ${String(show?.title || "")} (${String(show?.subtitle || "")})
موضوع فعلی: ${String(job.topic || job.title)}
عناوین قبلی (تکرار نکن): ${existingTitles || "ندارد"}`;
        } else if (role === "researcher") {
          prompt = `تو پژوهشگر هوشمند رادیو نوا (AI Researcher) هستی. بدون ساختن نقل‌قول یا واقعیت جعلی، فقط اطلاعات قابل‌بررسی و معتبر ارائه کن. هرجا مطمئن نیستی hasUncertainFacts را true بگذار. فقط JSON:
{"summary":"خلاصه پژوهش مستند فارسی","hasUncertainFacts":false,"sources":[{"title":"نام منبع معتبر","url":"","note":"چرا مهم است","verified":false,"isUncertain":false}]}
برنامه: ${String(show?.title || "")} | موضوع: ${String(job.topic || job.title)}`;
        } else if (role === "scriptwriter") {
          const dual = Number(job.presenter_dual_host || 0) === 1;
          const durationTarget = RADIO_SHOW_DURATION_TARGETS[String(job.show_id)];
          prompt = `تو نویسنده حرفه‌ای رادیو نوا (AI Scriptwriter) هستی. یک متن رادیویی روان، طبیعی و شنیدنی فارسی بنویس شامل: شروع جذاب، معرفی موضوع، بدنه اصلی، روایت/مثال، پرسش از مخاطب، جمع‌بندی و دعوت به تعامل با سایت نوا (studionava.ir).
${durationTarget ? `استاندارد مدت این برنامه: ${durationTarget.label} (حدود ${durationTarget.minMinutes * 530} تا ${durationTarget.maxMinutes * 530} نویسه). برنامه‌های اصلی رادیو ۱۰ تا ۳۰ دقیقه و میان‌برنامه‌ها ۱ تا ۳ دقیقه‌اند و بین آن‌ها موسیقی آرشیو پخش می‌شود. خلاصه کتاب فقط معرفی و خلاصه با زبان خودت است، بدون نقل متن کتاب، بدون نقل‌قول جعلی و بدون لو دادن پایان؛ قصه اصیل یا حکایت کلاسیک با ذکر منبع؛ آموزش صدا حتماً تمرین عملی گام‌به‌گام داشته باشد.` : ""}
${dual ? "برنامه با دو مجری (آوا و رادین) و دیدگاه‌های متفاوت و دوستانه باشد." : `لحن مجری: ${String(show?.host_persona || "صمیمی و دقیق")}`}
فقط متن آماده اجرا را بنویس (بدون JSON).
برنامه: ${String(show?.title || "")}
عنوان: ${String(job.title)}
پژوهش: ${String(job.research_summary || job.topic || "")}`;
        } else if (role === "music_expert") {
          prompt = `تو کارشناس موسیقی رادیو نوا (AI Music Expert) هستی. این متن رادیویی را از نظر صحت اصطلاحات موسیقی، نام سازها، سبک‌ها، نکات آموزشی آواز و نبود ادعای جعلی بررسی کن و یک گزارش دقیق و کوتاه فارسی ارائه بده (اگر مورد نامطمئن هست صریح اعلام کن).
متن:\n${String(job.script_text || job.research_summary || job.topic)}`;
        } else {
          prompt = `تو ناشر هوشمند رادیو نوا (AI Publisher) هستی. بر اساس متن برنامه، خروجی سئو و آماده انتشار برای سایت و یوتیوب بساز. فقط JSON:
{"publisherTitle":"عنوان جذاب زیر ۹۰ کاراکتر","publisherDescription":"توضیحات کامل فارسی","tags":["برچسب۱","برچسب۲","برچسب۳"],"shortClips":[{"title":"عنوان کلیپ کوتاه اول","startHint":"دقیقه شروع","hook":"جمله شروع جذاب"},{"title":"عنوان کلیپ دوم","startHint":"دقیقه شروع","hook":"جمله شروع جذاب"}]}
برنامه: ${String(show?.title || "")}
عنوان: ${String(job.title)}
متن:\n${String(job.script_text || job.topic).slice(0, 4000)}`;
        }

        const aiRes = await callGeminiRest(
          env.GEMINI_API_KEY,
          {
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: role === "researcher" || role === "music_expert" ? 0.25 : 0.65,
            },
          },
          22000
        );

        if (!aiRes.ok) {
          const errDetail = "detail" in aiRes ? aiRes.detail : "خطا در تماس با هوش مصنوعی.";
          await env.RADIO_DB.prepare(`UPDATE content_jobs SET last_error = ?, updated_at = ? WHERE id = ?`)
            .bind(errDetail, new Date().toISOString(), jobId).run();
          return Response.json({ error: errDetail || "خطا در تماس با هوش مصنوعی." }, { status: 502 });
        }

        const rawText = aiRes.text.trim();
        const parseJsonLoose = (s: string) => {
          const cleaned = s.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/, "").trim();
          const start = cleaned.indexOf("{");
          const end = cleaned.lastIndexOf("}");
          return JSON.parse(start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned);
        };
        const now = new Date().toISOString();

        if (role === "editor") {
          try {
            const parsed = parseJsonLoose(rawText) as { titleSuggestion?: string; editorNotes?: string; audience?: string };
            await env.RADIO_DB.prepare(
              `UPDATE content_jobs SET title = ?, editor_notes = ?, target_audience = ?, last_error = NULL, updated_at = ? WHERE id = ?`
            ).bind(
              parsed.titleSuggestion?.trim() || String(job.title),
              parsed.editorNotes?.trim() || rawText,
              parsed.audience?.trim() || String(job.target_audience),
              now,
              jobId
            ).run();
          } catch {
            await env.RADIO_DB.prepare(`UPDATE content_jobs SET editor_notes = ?, last_error = NULL, updated_at = ? WHERE id = ?`)
              .bind(rawText, now, jobId).run();
          }
        } else if (role === "researcher") {
          try {
            const parsed = parseJsonLoose(rawText) as {
              summary?: string;
              hasUncertainFacts?: boolean;
              sources?: Array<{ title?: string; url?: string; note?: string; verified?: boolean; isUncertain?: boolean }>;
            };
            await env.RADIO_DB.prepare(
              `UPDATE content_jobs SET research_summary = ?, has_uncertain_facts = ?, stage = 'research', last_error = NULL, updated_at = ? WHERE id = ?`
            ).bind(parsed.summary || rawText, parsed.hasUncertainFacts ? 1 : 0, now, jobId).run();
            if (Array.isArray(parsed.sources)) {
              for (const s of parsed.sources.slice(0, 6)) {
                await env.RADIO_DB.prepare(
                  `INSERT INTO content_sources (id, job_id, title, url, note, verified, is_uncertain, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
                ).bind(
                  `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  jobId,
                  String(s.title || "منبع پیشنهادی").slice(0, 140),
                  String(s.url || "").slice(0, 260),
                  String(s.note || "").slice(0, 260),
                  s.verified ? 1 : 0,
                  s.isUncertain ? 1 : 0,
                  now
                ).run();
              }
            }
          } catch {
            await env.RADIO_DB.prepare(
              `UPDATE content_jobs SET research_summary = ?, stage = 'research', last_error = NULL, updated_at = ? WHERE id = ?`
            ).bind(rawText, now, jobId).run();
          }
        } else if (role === "scriptwriter") {
          await env.RADIO_DB.prepare(
            `UPDATE content_jobs SET script_text = ?, script_manual = 0, stage = 'script', last_error = NULL, updated_at = ? WHERE id = ?`
          ).bind(rawText, now, jobId).run();
        } else if (role === "music_expert") {
          await env.RADIO_DB.prepare(
            `UPDATE content_jobs SET music_expert_notes = ?, last_error = NULL, updated_at = ? WHERE id = ?`
          ).bind(rawText, now, jobId).run();
        } else if (role === "publisher") {
          try {
            const parsed = parseJsonLoose(rawText) as {
              publisherTitle?: string;
              publisherDescription?: string;
              tags?: string[];
              shortClips?: Array<{ title?: string; startHint?: string; hook?: string }>;
            };
            await env.RADIO_DB.prepare(
              `UPDATE content_jobs SET publisher_title = ?, publisher_description = ?, publisher_tags_json = ?, short_clips_json = ?, last_error = NULL, updated_at = ? WHERE id = ?`
            ).bind(
              parsed.publisherTitle || String(job.title),
              parsed.publisherDescription || "",
              JSON.stringify(Array.isArray(parsed.tags) ? parsed.tags.slice(0, 12) : []),
              JSON.stringify(Array.isArray(parsed.shortClips) ? parsed.shortClips.slice(0, 3) : []),
              now,
              jobId
            ).run();
          } catch {
            await env.RADIO_DB.prepare(`UPDATE content_jobs SET publisher_description = ?, last_error = NULL, updated_at = ? WHERE id = ?`)
              .bind(rawText, now, jobId).run();
          }
        }

        return Response.json({ ok: true, model: aiRes.model, role });
      } catch (err) {
        console.error("Worker admin radio2 run-stage failed:", err);
        return Response.json({ error: "خطا در اجرای مرحله هوش مصنوعی." }, { status: 500 });
      }
    }

    // POST /api/admin/radio2/jobs/:id/upload-audio
    const adminJobUploadMatch = url.pathname.match(/^\/api\/admin\/radio2\/jobs\/([^/]+)\/upload-audio$/);
    if (adminJobUploadMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const jobId = decodeURIComponent(adminJobUploadMatch[1]);
        const job = await env.RADIO_DB.prepare(`SELECT id FROM content_jobs WHERE id = ?`).bind(jobId).first();
        if (!job) return Response.json({ error: "پرونده یافت نشد." }, { status: 404 });
        const body = (await request.json()) as {
          audioBase64?: string;
          base64Audio?: string;
          mimeType?: string;
          durationSeconds?: number;
          licenseId?: string | null;
        };
        const mimeType = (body.mimeType || "audio/mpeg").split(";")[0].trim().toLowerCase();
        if (!isValidRadioAudioMime(mimeType)) {
          return Response.json({ error: "فرمت فایل صوتی مجاز نیست." }, { status: 400 });
        }
        const cleanB64 = (body.audioBase64 || body.base64Audio || "").replace(/^data:[^;]+;base64,/, "").trim();
        if (!cleanB64) return Response.json({ error: "فایل صوتی خالی است." }, { status: 400 });
        const bytes = base64ToUint8Array(cleanB64);
        if (bytes.byteLength > MAX_RADIO_EPISODE_AUDIO_BYTES) {
          return Response.json({ error: "حداکثر حجم مجاز فایل صوتی ۲۴ مگابایت است." }, { status: 400 });
        }

        let storageType = "d1-chunks";
        let r2Key: string | null = null;
        if (env.RADIO_AUDIO) {
          storageType = "r2";
          r2Key = `radio2/jobs/${jobId}.${mimeType.includes("wav") ? "wav" : mimeType.includes("ogg") ? "ogg" : mimeType.includes("webm") ? "webm" : "mp3"}`;
          await env.RADIO_AUDIO.put(r2Key, bytes, { httpMetadata: { contentType: mimeType } });
        } else {
          await chunkBase64IntoD1(env.RADIO_DB, "radio_episode_chunks", "episode_id", jobId, cleanB64);
        }

        const now = new Date().toISOString();
        await Promise.all([
          env.RADIO_DB.prepare(
            `UPDATE content_jobs SET storage_type = ?, r2_key = ?, audio_mime_type = ?, audio_byte_size = ?,
             duration_seconds = ?, license_id = COALESCE(?, license_id), stage = 'review', updated_at = ? WHERE id = ?`
          ).bind(
            storageType,
            r2Key,
            mimeType,
            bytes.byteLength,
            Math.max(0, Math.round(Number(body.durationSeconds || 0))),
            body.licenseId || null,
            now,
            jobId
          ).run(),
          env.RADIO_DB.prepare(
            `INSERT INTO content_assets (id, job_id, asset_type, storage_type, r2_key, mime_type, byte_size, license_id, created_at)
             VALUES (?, ?, 'final_audio', ?, ?, ?, ?, ?, ?)`
          ).bind(`ast-${Date.now()}`, jobId, storageType, r2Key, mimeType, bytes.byteLength, body.licenseId || null, now).run(),
        ]);

        return Response.json({ ok: true, storageType, byteSize: bytes.byteLength });
      } catch (err) {
        console.error("Worker admin radio2 upload audio failed:", err);
        return Response.json({ error: "خطا در ذخیره فایل صوتی." }, { status: 500 });
      }
    }

    // POST /api/admin/radio2/jobs/:id/generate-tts
    // Real Gemini TTS, segmented + resumable: each call voices up to
    // TTS_SEGMENTS_PER_REQUEST script chunks, MP3-encodes them in the
    // Worker and appends them to chunk storage, persisting progress.
    // The admin UI loops until complete; a failure resumes at the same
    // segment instead of restarting a 20–30 minute episode. Short
    // scripts finish in one call, as before.
    const adminJobTtsMatch = url.pathname.match(/^\/api\/admin\/radio2\/jobs\/([^/]+)\/generate-tts$/);
    if (adminJobTtsMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      if (!env.GEMINI_API_KEY?.trim()) {
        return Response.json({ error: "تولید صدا ممکن نیست: کلید GEMINI_API_KEY در تنظیمات سرور ثبت نشده است. فایل صوتی را دستی بارگذاری کنید." }, { status: 503 });
      }
      const jobId = decodeURIComponent(adminJobTtsMatch[1]);
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const body = (await request.json().catch(() => ({}))) as { restart?: boolean };
        const job = await env.RADIO_DB.prepare(`SELECT * FROM content_jobs WHERE id = ?`).bind(jobId).first<Record<string, unknown>>();
        if (!job) return Response.json({ error: "پرونده یافت نشد." }, { status: 404 });
        const script = String(job.script_text || "").trim();
        if (!script) {
          return Response.json({ error: "تولید صدا ممکن نیست: متن گویندگی خالی است. متن آماده را در کادر متن گویندگی بچسبانید یا نویسنده هوشمند را اجرا کنید." }, { status: 409 });
        }
        const chunks = splitScriptForTts(script);
        if (!chunks.length) return Response.json({ error: "متن گویندگی برای تولید صدا خالی است." }, { status: 409 });
        const fingerprint = ttsScriptFingerprint(script);
        let progress = parseTtsProgress(job.tts_progress_json);
        const now = new Date().toISOString();

        if (body.restart || !progress || progress.scriptFingerprint !== fingerprint || progress.segmentsTotal !== chunks.length) {
          // Fresh production for this exact script; never mix segments
          // from an earlier script version.
          await env.RADIO_DB.prepare(`DELETE FROM radio_episode_chunks WHERE episode_id = ?`).bind(jobId).run();
          progress = {
            scriptFingerprint: fingerprint,
            segmentsTotal: chunks.length,
            segmentsDone: 0,
            nextRowIndex: 0,
            byteSize: 0,
            durationSeconds: 0,
            complete: false,
            updatedAt: now,
          };
        } else if (progress.complete) {
          return Response.json({
            ok: true, complete: true, storageType: String(job.storage_type || "d1-chunks"),
            byteSize: progress.byteSize, durationSeconds: Math.round(progress.durationSeconds),
            segmentsDone: progress.segmentsDone, segmentsTotal: progress.segmentsTotal,
            chunkCount: progress.segmentsTotal, model: progress.model || "",
            message: "صدای این متن قبلاً کامل تولید شده است.",
          });
        } else {
          // Drop any rows written by a crashed attempt past the checkpoint.
          await env.RADIO_DB.prepare(`DELETE FROM radio_episode_chunks WHERE episode_id = ? AND chunk_index >= ?`)
            .bind(jobId, progress.nextRowIndex).run();
        }

        const persistProgress = async (extraStage?: string) => {
          progress!.updatedAt = new Date().toISOString();
          await env.RADIO_DB!.prepare(
            `UPDATE content_jobs SET tts_progress_json = ?, storage_type = 'd1-chunks', r2_key = NULL,
             audio_mime_type = 'audio/mpeg', audio_byte_size = ?, duration_seconds = ?,
             stage = CASE WHEN stage = 'published' THEN 'published' ELSE COALESCE(?, stage) END,
             last_error = NULL, updated_at = ? WHERE id = ?`
          ).bind(
            JSON.stringify(progress), progress!.byteSize, Math.round(progress!.durationSeconds),
            extraStage || null, progress!.updatedAt, jobId
          ).run();
        };

        let model = progress.model || "";
        const stopAt = Math.min(chunks.length, progress.segmentsDone + TTS_SEGMENTS_PER_REQUEST);
        while (progress.segmentsDone < stopAt) {
          const seg = await generateRadioTtsSegmentMp3(env.GEMINI_API_KEY, chunks[progress.segmentsDone]);
          model = seg.model;
          if (progress.byteSize + seg.mp3Bytes.byteLength > MAX_RADIO_EPISODE_AUDIO_BYTES) {
            await persistProgress();
            return Response.json({
              error: "صدای تولیدشده از سقف ۲۴ مگابایت ذخیره بیشتر می‌شود؛ سناریو را کوتاه‌تر کنید.",
              complete: false, segmentsDone: progress.segmentsDone, segmentsTotal: progress.segmentsTotal,
            }, { status: 409 });
          }
          // Append as byte-aligned base64 rows (<=360KB binary per row).
          const ROW_BYTES = 360000;
          for (let off = 0; off < seg.mp3Bytes.byteLength; off += ROW_BYTES) {
            const slice = seg.mp3Bytes.subarray(off, Math.min(seg.mp3Bytes.byteLength, off + ROW_BYTES));
            await env.RADIO_DB.prepare(
              `INSERT OR REPLACE INTO radio_episode_chunks (episode_id, chunk_index, data_base64) VALUES (?, ?, ?)`
            ).bind(jobId, progress.nextRowIndex, uint8ArrayToBase64(slice)).run();
            progress.nextRowIndex += 1;
          }
          progress.byteSize += seg.mp3Bytes.byteLength;
          progress.durationSeconds += seg.durationSeconds;
          progress.segmentsDone += 1;
          progress.model = model;
          await persistProgress();
        }

        progress.complete = progress.segmentsDone >= progress.segmentsTotal;
        if (!progress.complete) {
          await persistProgress();
          return Response.json({
            ok: true, complete: false, storageType: "d1-chunks",
            byteSize: progress.byteSize, durationSeconds: Math.round(progress.durationSeconds),
            segmentsDone: progress.segmentsDone, segmentsTotal: progress.segmentsTotal,
            chunkCount: progress.segmentsTotal, model,
            message: `تولید صدا در جریان است: قطعه ${progress.segmentsDone} از ${progress.segmentsTotal}.`,
          });
        }

        // TTS audio is AI-generated: attach an ai_generated license if none chosen.
        let licenseId = job.license_id ? String(job.license_id) : null;
        if (!licenseId) {
          const existingLicense = await env.RADIO_DB.prepare(
            `SELECT id FROM media_licenses WHERE ai_generated = 1 AND site_allowed = 1 ORDER BY created_at ASC LIMIT 1`
          ).first<{ id: string }>();
          if (existingLicense) {
            licenseId = existingLicense.id;
          } else {
            licenseId = `lic-ai-tts-${Date.now()}`;
            await env.RADIO_DB.prepare(
              `INSERT INTO media_licenses (id, title, source_name, source_url, scope, site_allowed, youtube_allowed, ai_generated, attribution_text, notes, created_at)
               VALUES (?, ?, ?, '', 'ai_generated', 1, 1, 1, ?, ?, ?)`
            ).bind(licenseId, "صدای تولیدشده با TTS جمینای", "Gemini TTS", "گویندگی با هوش مصنوعی تولید شده است.", "مجوز خودکار صدای TTS خط تولید رادیو", now).run();
          }
        }
        await persistProgress("review");
        await Promise.all([
          env.RADIO_DB.prepare(`UPDATE content_jobs SET license_id = ? WHERE id = ?`).bind(licenseId, jobId).run(),
          env.RADIO_DB.prepare(
            `INSERT INTO content_assets (id, job_id, asset_type, storage_type, r2_key, mime_type, byte_size, license_id, created_at)
             VALUES (?, ?, 'tts_audio', 'd1-chunks', NULL, 'audio/mpeg', ?, ?, ?)`
          ).bind(`ast-${Date.now()}`, jobId, progress.byteSize, licenseId, now).run(),
        ]);
        return Response.json({
          ok: true, complete: true, storageType: "d1-chunks",
          byteSize: progress.byteSize, durationSeconds: Math.round(progress.durationSeconds),
          segmentsDone: progress.segmentsDone, segmentsTotal: progress.segmentsTotal,
          chunkCount: progress.segmentsTotal, model, licenseId,
        });
      } catch (err) {
        if (err instanceof RadioTtsError) {
          // Progress already persisted per segment; retry resumes there.
          await env.RADIO_DB.prepare(`UPDATE content_jobs SET last_error = ?, updated_at = ? WHERE id = ?`)
            .bind(err.message.slice(0, 400), new Date().toISOString(), jobId).run().catch(() => {});
          return Response.json({ error: err.message, complete: false }, { status: err.status });
        }
        console.error("Worker admin radio2 generate-tts failed:", err);
        return Response.json({ error: "خطا در تولید صدا با TTS." }, { status: 500 });
      }
    }


    // POST /api/admin/radio2/jobs/:id/publish-episode (Only after admin approval!)
    const adminJobPublishMatch = url.pathname.match(/^\/api\/admin\/radio2\/jobs\/([^/]+)\/publish-episode$/);
    if (adminJobPublishMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const jobId = decodeURIComponent(adminJobPublishMatch[1]);
        const job = await env.RADIO_DB.prepare(`SELECT * FROM content_jobs WHERE id = ?`).bind(jobId).first<Record<string, unknown>>();
        if (!job) return Response.json({ error: "برنامه یافت نشد." }, { status: 404 });
        if (String(job.stage) !== "approved" && String(job.stage) !== "published") {
          return Response.json({ error: "انتشار ممکن نیست: ابتدا باید وضعیت برنامه را به «تایید مدیر» تغییر دهید." }, { status: 409 });
        }
        if (String(job.storage_type || "none") === "none" || Number(job.audio_byte_size || 0) <= 0) {
          return Response.json({ error: "انتشار ممکن نیست: قسمت فایل صوتی ندارد. ابتدا صدا را با TTS تولید یا بارگذاری کنید." }, { status: 409 });
        }
        const publishProgress = parseTtsProgress(job.tts_progress_json);
        if (publishProgress && !publishProgress.complete) {
          return Response.json({ error: `انتشار ممکن نیست: تولید صدا کامل نشده است (قطعه ${publishProgress.segmentsDone} از ${publishProgress.segmentsTotal}).` }, { status: 409 });
        }
        if (!job.license_id) {
          return Response.json({ error: "انتشار ممکن نیست: مجوز رسانه قسمت انتخاب نشده است." }, { status: 409 });
        }
        const publishLicense = await env.RADIO_DB.prepare(`SELECT site_allowed, ai_generated FROM media_licenses WHERE id = ?`).bind(String(job.license_id)).first<{ site_allowed: number; ai_generated: number }>();
        if (!publishLicense) return Response.json({ error: "مجوز رسانه قسمت یافت نشد." }, { status: 404 });
        if (!publishLicense.site_allowed && !publishLicense.ai_generated) {
          return Response.json({ error: "انتشار ممکن نیست: مجوز انتخاب‌شده اجازه انتشار در سایت را نمی‌دهد." }, { status: 409 });
        }

        const show = await env.RADIO_DB.prepare(`SELECT * FROM radio_shows WHERE id = ?`).bind(String(job.show_id)).first<Record<string, unknown>>();
        const sourcesRes = await env.RADIO_DB.prepare(`SELECT title, url, verified, note FROM content_sources WHERE job_id = ?`).bind(jobId).all();
        const countRes = await env.RADIO_DB.prepare(`SELECT COUNT(*) as c FROM radio_episodes WHERE show_id = ?`).bind(String(job.show_id)).first<{ c: number }>();

        const epId = job.published_episode_id ? String(job.published_episode_id) : `ep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const now = new Date().toISOString();
        const storageType = String(job.storage_type || "none");

        // Copy D1 chunks to episode id if using D1 fallback.
        // Always refresh on re-publish so regenerated audio replaces the old episode audio.
        if (storageType === "d1-chunks" && epId !== jobId) {
          // SQL-side copy: a 25-minute episode never loads into Worker memory.
          await env.RADIO_DB.prepare(`DELETE FROM radio_episode_chunks WHERE episode_id = ?`).bind(epId).run();
          await env.RADIO_DB.prepare(
            `INSERT INTO radio_episode_chunks (episode_id, chunk_index, data_base64)
             SELECT ?, chunk_index, data_base64 FROM radio_episode_chunks WHERE episode_id = ?`
          ).bind(epId, jobId).run();
        }

        const epTitle = String(job.publisher_title || job.title || "قسمت جدید رادیو نوا");
        const epDesc = String(job.publisher_description || job.research_summary || job.topic || "");
        await env.RADIO_DB.prepare(
          `INSERT OR REPLACE INTO radio_episodes (
            id, show_id, episode_number, title, summary, description, transcript, host_name,
            category_slug, category_label, duration_seconds, storage_type, r2_key, mime_type, byte_size,
            cover_tone, tags_json, chapters_json, sources_json, license_id, ai_disclosure_required,
            status, published_at, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, 'published', ?, ?, ?)`
        ).bind(
          epId,
          String(job.show_id),
          Number(countRes?.c || 0) + 1,
          epTitle,
          epDesc.slice(0, 220),
          epDesc,
          String(job.script_text || ""),
          String(job.presenter_name || show?.host_name || "مجری هوشمند نوا"),
          String(show?.category_slug || "stories"),
          String(show?.category_label || "برنامه نوا"),
          Number(job.duration_seconds || 0),
          storageType,
          job.r2_key ? String(job.r2_key) : null,
          String(job.audio_mime_type || "audio/mpeg"),
          Number(job.audio_byte_size || 0),
          String(show?.cover_tone || "from-[#9B6BE0]/30 via-[#211B29] to-[#D66BA6]/20"),
          String(job.publisher_tags_json || "[]"),
          JSON.stringify(sourcesRes.results || []),
          job.license_id ? String(job.license_id) : null,
          Number(job.ai_disclosure_required ?? 1),
          now,
          now,
          now
        ).run();

        await Promise.all([
          env.RADIO_DB.prepare(`UPDATE content_jobs SET stage = 'published', published_episode_id = ?, updated_at = ? WHERE id = ?`).bind(epId, now, jobId).run(),
          env.RADIO_DB.prepare(`INSERT INTO content_approvals (id, job_id, action, note, created_at) VALUES (?, ?, 'published', ?, ?)`).bind(`app-${Date.now()}`, jobId, `انتشار قسمت ${epId}`, now).run(),
        ]);

        if (!job.published_episode_id) await notifyEpisodeSubscribers(env, epId, epTitle);
        return Response.json({ ok: true, episodeId: epId });
      } catch (err) {
        console.error("Worker admin radio2 publish failed:", err);
        return Response.json({ error: "خطا در انتشار قسمت." }, { status: 500 });
      }
    }

    // PATCH /api/admin/radio2/episodes/:id (edit / unpublish a published episode)
    const adminEpisodeMatch = url.pathname.match(/^\/api\/admin\/radio2\/episodes\/([^/]+)$/);
    if (adminEpisodeMatch && request.method === "PATCH") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const epId = decodeURIComponent(adminEpisodeMatch[1]);
        const body = (await request.json()) as Record<string, unknown>;
        const existing = await env.RADIO_DB.prepare(`SELECT * FROM radio_episodes WHERE id = ?`).bind(epId).first<Record<string, unknown>>();
        if (!existing) return Response.json({ error: "قسمت یافت نشد." }, { status: 404 });
        const nextStatus = body.status === "draft" || body.status === "published" ? body.status : String(existing.status || "published");
        const now = new Date().toISOString();
        await env.RADIO_DB.prepare(
          `UPDATE radio_episodes SET title = ?, host_name = ?, transcript = ?, status = ?, updated_at = ? WHERE id = ?`
        ).bind(
          typeof body.title === "string" && body.title.trim() ? body.title.trim().slice(0, 140) : String(existing.title || ""),
          typeof body.hostName === "string" ? body.hostName.trim().slice(0, 80) : String(existing.host_name || ""),
          typeof body.transcript === "string" ? body.transcript.slice(0, 22000) : String(existing.transcript || ""),
          nextStatus,
          now,
          epId
        ).run();
        return Response.json({ ok: true, episodeId: epId, status: nextStatus });
      } catch (err) {
        console.error("Worker admin radio2 patch episode failed:", err);
        return Response.json({ error: "خطا در ویرایش قسمت." }, { status: 500 });
      }
    }

    // DELETE /api/admin/radio2/episodes/:id (admin-confirmed removal)
    if (adminEpisodeMatch && request.method === "DELETE") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const epId = decodeURIComponent(adminEpisodeMatch[1]);
        const existing = await env.RADIO_DB.prepare(`SELECT id FROM radio_episodes WHERE id = ?`).bind(epId).first();
        if (!existing) return Response.json({ error: "قسمت یافت نشد." }, { status: 404 });
        await env.RADIO_DB.prepare(`DELETE FROM radio_episode_chunks WHERE episode_id = ?`).bind(epId).run();
        await env.RADIO_DB.prepare(`DELETE FROM radio_schedule WHERE episode_id = ?`).bind(epId).run();
        await env.RADIO_DB.prepare(`UPDATE content_jobs SET published_episode_id = NULL, stage = CASE WHEN stage = 'published' THEN 'review' ELSE stage END WHERE published_episode_id = ?`).bind(epId).run();
        await env.RADIO_DB.prepare(`DELETE FROM radio_episodes WHERE id = ?`).bind(epId).run();
        return Response.json({ ok: true, episodeId: epId, deleted: true });
      } catch (err) {
        console.error("Worker admin radio2 delete episode failed:", err);
        return Response.json({ error: "خطا در حذف قسمت." }, { status: 500 });
      }
    }

    // POST /api/admin/radio2/schedule & DELETE
    if (url.pathname === "/api/admin/radio2/schedule" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const body = (await request.json()) as {
          showId?: string;
          episodeId?: string | null;
          dayOfWeek?: number;
          startMinute?: number;
          durationMinutes?: number;
          isLive?: boolean;
        };
        if (body.episodeId) {
          const ep = await env.RADIO_DB.prepare(`SELECT id FROM radio_episodes WHERE id = ?`).bind(body.episodeId).first();
          if (!ep) return Response.json({ error: "قسمت انتخاب‌شده یافت نشد." }, { status: 404 });
        }
        const id = `sch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const now = new Date().toISOString();
        await env.RADIO_DB.prepare(
          `INSERT INTO radio_schedule (id, show_id, episode_id, day_of_week, start_minute, duration_minutes, is_live, is_active, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)`
        ).bind(
          id,
          (body.showId || "show-morning").trim(),
          body.episodeId || null,
          Math.max(0, Math.min(6, Math.round(Number(body.dayOfWeek || 0)))),
          Math.max(0, Math.min(1439, Math.round(Number(body.startMinute || 480)))),
          Math.max(5, Math.min(240, Math.round(Number(body.durationMinutes || 30)))),
          body.isLive ? 1 : 0,
          now,
          now
        ).run();
        return Response.json({ ok: true, id });
      } catch (err) {
        console.error("Worker admin radio2 schedule create failed:", err);
        return Response.json({ error: "خطا در ثبت جدول پخش." }, { status: 500 });
      }
    }

    const adminSchedDelMatch = url.pathname.match(/^\/api\/admin\/radio2\/schedule\/([^/]+)$/);
    if (adminSchedDelMatch && request.method === "DELETE") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const schedId = decodeURIComponent(adminSchedDelMatch[1]);
      const existingSched = await env.RADIO_DB.prepare(`SELECT id FROM radio_schedule WHERE id = ?`).bind(schedId).first();
      if (!existingSched) return Response.json({ error: "نوبت پخش یافت نشد." }, { status: 404 });
      await env.RADIO_DB.prepare(`DELETE FROM radio_schedule WHERE id = ?`).bind(schedId).run();
      return Response.json({ ok: true });
    }

    // POST /api/admin/radio2/licenses
    if (url.pathname === "/api/admin/radio2/licenses" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const body = (await request.json()) as {
          title?: string;
          sourceName?: string;
          sourceUrl?: string;
          scope?: RadioLicenseScope;
          siteAllowed?: boolean;
          youtubeAllowed?: boolean;
          aiGenerated?: boolean;
          attributionText?: string;
          notes?: string;
        };
        const title = (body.title || "").trim().slice(0, 140);
        if (!title) return Response.json({ error: "عنوان مجوز الزامی است." }, { status: 400 });
        const id = `lic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        await env.RADIO_DB.prepare(
          `INSERT INTO media_licenses (id, title, source_name, source_url, scope, site_allowed, youtube_allowed, ai_generated, attribution_text, notes, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          id,
          title,
          (body.sourceName || "").trim().slice(0, 140),
          (body.sourceUrl || "").trim().slice(0, 300),
          body.scope || "pending_review",
          body.siteAllowed ? 1 : 0,
          body.youtubeAllowed ? 1 : 0,
          body.aiGenerated ? 1 : 0,
          (body.attributionText || "").trim().slice(0, 300),
          (body.notes || "").trim().slice(0, 500),
          new Date().toISOString()
        ).run();
        return Response.json({ ok: true, id });
      } catch (err) {
        console.error("Worker admin radio2 license failed:", err);
        return Response.json({ error: "خطا در ثبت مجوز." }, { status: 500 });
      }
    }

    // POST /api/admin/radio2/youtube/prepare
    if (url.pathname === "/api/admin/radio2/youtube/prepare" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const body = (await request.json()) as {
          episodeId?: string | null;
          jobId?: string | null;
          privacyStatus?: YoutubePrivacyStatus;
          scheduledFor?: string | null;
        };
        let title = "برنامه رادیو نوا";
        let description = "";
        let tags: string[] = [];
        let script = "";
        let durationSeconds = 180;
        let showId = "show-morning";
        let aiDisclosure = true;

        if (body.episodeId) {
          const ep = await env.RADIO_DB.prepare(`SELECT * FROM radio_episodes WHERE id = ?`).bind(body.episodeId).first<Record<string, unknown>>();
          if (!ep) return Response.json({ error: "قسمت یافت نشد." }, { status: 404 });
          title = String(ep.title || title);
          description = String(ep.description || "");
          tags = safeParseJsonArray<string>(String(ep.tags_json || "[]"));
          script = String(ep.transcript || "");
          durationSeconds = Number(ep.duration_seconds || 180);
          showId = String(ep.show_id || showId);
          aiDisclosure = Number(ep.ai_disclosure_required ?? 1) === 1;
        } else if (body.jobId) {
          const j = await env.RADIO_DB.prepare(`SELECT * FROM content_jobs WHERE id = ?`).bind(body.jobId).first<Record<string, unknown>>();
          if (!j) return Response.json({ error: "برنامه یافت نشد." }, { status: 404 });
          title = String(j.publisher_title || j.title || title);
          description = String(j.publisher_description || j.research_summary || "");
          tags = safeParseJsonArray<string>(String(j.publisher_tags_json || "[]"));
          script = String(j.script_text || "");
          durationSeconds = Number(j.duration_seconds || 180);
          showId = String(j.show_id || showId);
          aiDisclosure = Number(j.ai_disclosure_required ?? 1) === 1;
        }

        const show = await env.RADIO_DB.prepare(`SELECT title, youtube_playlist_id FROM radio_shows WHERE id = ?`).bind(showId).first<{ title: string; youtube_playlist_id: string }>();
        const pkg = buildYouTubeMetadataPackage({
          title,
          showTitle: show?.title,
          description,
          tags,
          aiDisclosureRequired: aiDisclosure,
        });
        const srt = buildSrtSubtitlesFromScript(script, durationSeconds);
        const now = new Date().toISOString();

        // Duplicate prevention: reuse existing non-failed record if episodeId already prepared
        if (body.episodeId) {
          const dup = await env.RADIO_DB.prepare(`SELECT id, status FROM youtube_publications WHERE episode_id = ?`).bind(body.episodeId).first<{ id: string; status: string }>();
          if (dup?.status === "uploaded") {
            return Response.json({ error: "این قسمت قبلاً در یوتوب منتشر شده است." }, { status: 409 });
          }
          if (dup) {
            await env.RADIO_DB.prepare(
              `UPDATE youtube_publications SET title = ?, description = ?, tags_json = ?, privacy_status = ?, scheduled_for = ?, srt_captions = ?, ai_disclosure_text = ?, updated_at = ? WHERE id = ?`
            ).bind(pkg.title, pkg.description, JSON.stringify(pkg.tags), body.privacyStatus || "private", body.scheduledFor || null, srt, pkg.aiDisclosureText, now, dup.id).run();
            return Response.json({ ok: true, id: dup.id, youtubeConfigured: hasYoutubeOAuth });
          }
        }

        const id = `yt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        await env.RADIO_DB.prepare(
          `INSERT INTO youtube_publications (
            id, episode_id, job_id, show_id, title, description, tags_json, playlist_id,
            privacy_status, scheduled_for, status, srt_captions, ai_disclosure_text, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ready', ?, ?, ?, ?)`
        ).bind(
          id,
          body.episodeId || null,
          body.jobId || null,
          showId,
          pkg.title,
          pkg.description,
          JSON.stringify(pkg.tags),
          show?.youtube_playlist_id || "",
          body.privacyStatus || "private",
          body.scheduledFor || null,
          srt,
          pkg.aiDisclosureText,
          now,
          now
        ).run();
        return Response.json({ ok: true, id, youtubeConfigured: hasYoutubeOAuth });
      } catch (err) {
        console.error("Worker admin youtube prepare failed:", err);
        return Response.json({ error: "خطا در آماده‌سازی بسته یوتوب." }, { status: 500 });
      }
    }

    // POST /api/admin/radio2/youtube/publish/:id
    // انتشار مستقیم از این پنل پیاده‌سازی نشده است؛ پاسخ باید همین را صریح بگوید.
    const adminYtPublishMatch = url.pathname.match(/^\/api\/admin\/radio2\/youtube\/publish\/([^/]+)$/);
    if (adminYtPublishMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const pubId = decodeURIComponent(adminYtPublishMatch[1]);
      const pub = await env.RADIO_DB.prepare(`SELECT id, status FROM youtube_publications WHERE id = ?`)
        .bind(pubId)
        .first<{ id: string; status: string }>();
      if (!pub) return Response.json({ error: "بسته یوتیوب یافت نشد." }, { status: 404 });
      if (String(pub.status) === "uploaded") {
        return Response.json({ error: "این بسته قبلاً بارگذاری شده است و دوباره منتشر نمی‌شود." }, { status: 409 });
      }
      const notice = hasYoutubeOAuth
        ? "کلیدهای یوتیوب ثبت شده‌اند، اما انتشار مستقیم از این پنل پیاده‌سازی نشده و هیچ ویدیویی آپلود نشد. بسته عنوان/توضیح/زیرنویس را دانلود و دستی منتشر کنید یا انتشار را از مسیر Muse انجام دهید."
        : "انتشار مستقیم یوتیوب از این پنل فعال نیست و هیچ ویدیویی آپلود نشد. بسته عنوان/توضیح/زیرنویس را دانلود و دستی منتشر کنید یا انتشار را از مسیر Muse انجام دهید.";
      await env.RADIO_DB.prepare(
        `UPDATE youtube_publications SET last_error = ?, updated_at = ? WHERE id = ?`
      ).bind(notice, new Date().toISOString(), pubId).run().catch(() => {});
      return Response.json(
        { error: notice, youtubeConfigured: hasYoutubeOAuth, published: false },
        { status: 501 }
      );
    }

    // POST /api/admin/radio2/suggestions/:id/convert
    const adminSugMatch = url.pathname.match(/^\/api\/admin\/radio2\/suggestions\/([^/]+)\/convert$/);
    if (adminSugMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const sugId = decodeURIComponent(adminSugMatch[1]);
        const sug = await env.RADIO_DB.prepare(`SELECT * FROM radio_suggestions WHERE id = ?`).bind(sugId).first<Record<string, unknown>>();
        if (!sug) return Response.json({ error: "پیشنهاد یافت نشد." }, { status: 404 });
        const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const now = new Date().toISOString();
        const msg = String(sug.message || "");
        await Promise.all([
          env.RADIO_DB.prepare(
            `INSERT INTO content_jobs (id, show_id, title, topic, stage, editor_notes, created_at, updated_at)
             VALUES (?, ?, ?, ?, 'draft', ?, ?, ?)`
          ).bind(jobId, sug.show_id ? String(sug.show_id) : "show-music-talk", msg.slice(0, 80), msg, `برگرفته از پیام ${String(sug.sender_name || "شنونده نوا")}`, now, now).run(),
          env.RADIO_DB.prepare(`UPDATE radio_suggestions SET status = 'converted' WHERE id = ?`).bind(sugId).run(),
        ]);
        return Response.json({ ok: true, jobId, job: { id: jobId, stage: "draft", createdAt: now, updatedAt: now } }, { status: 201 });
      } catch (err) {
        console.error("Worker admin suggestion convert failed:", err);
        return Response.json({ error: "خطا در تبدیل پیشنهاد به برنامه." }, { status: 500 });
      }
    }

    // =======================================================================
    // NAVA AI MANAGER — Central Orchestrator & 8 Specialist Sub-Agents
    // =======================================================================
    const buildWorkerIntegrations = (): IntegrationStatus[] => {
      const geminiOk = Boolean(env.GEMINI_API_KEY);
      const telegramOk = Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHANNEL_ID);
      const youtubeOk = Boolean(env.YOUTUBE_CLIENT_ID && env.YOUTUBE_CLIENT_SECRET && env.YOUTUBE_REFRESH_TOKEN);
      const instagramOk = Boolean(env.INSTAGRAM_ACCESS_TOKEN && env.INSTAGRAM_ACCOUNT_ID);
      const gscOk = Boolean(env.GSC_SITE_URL && env.GSC_ACCESS_TOKEN);
      const ttsOk = Boolean(env.GEMINI_API_KEY?.trim());
      return [
        { id: "gemini", name: "سرویس هوش مصنوعی مرکزی", category: "مغز پردازشی ایجنت‌ها", configured: geminiOk, verified: false, statusLabel: geminiOk ? "کلید ثبت شده (اعتبار با فراخوانی واقعی آزموده نشده)" : "تنظیم‌نشده", requiredEnvVars: ["GEMINI_API_KEY"], capabilities: ["گفت‌وگو و برنامه‌ریزی", "تولید متن و سناریو", "تحلیل سئو و محتوا"], fallbackMode: "برنامه‌ریزی پایه‌ای وظایف بدون تولید متن هوشمند" },
        { id: "telegram", name: "ربات کانال تلگرام نوا", category: "شبکه اجتماعی", configured: telegramOk, verified: false, statusLabel: telegramOk ? "کلید و کانال ثبت شده؛ ارسال از پنل فعال است (توکن در این کارت آزموده نشده)" : "غیرفعال — حالت کپی و ارسال دستی", requiredEnvVars: ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHANNEL_ID"], capabilities: ["ارسال پیام به کانال رسمی", "معرفی پادکست و چالش‌ها"], fallbackMode: "آماده‌سازی متن کامل جهت کپی و انتشار دستی" },
        { id: "youtube", name: "کانال یوتوب نوا", category: "ویدیو و پادکست", configured: youtubeOk, verified: false, statusLabel: youtubeOk ? "کلید ثبت شده، انتشار از این پنل فعال نیست" : "غیرفعال — فقط بسته دانلودی و انتشار دستی/Muse", requiredEnvVars: ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN"], capabilities: ["عنوان، توضیحات و تگ استاندارد", "زیرنویس فارسی", "آماده‌سازی ویدیوی موج صوتی"], fallbackMode: "دانلود مستقیم ویدیوی ۱۶:۹ و ۹:۱۶ همراه زیرنویس و توضیحات" },
        { id: "instagram", name: "اینستاگرام نوا", category: "شبکه اجتماعی", configured: instagramOk, verified: false, statusLabel: instagramOk ? "کلید ثبت شده، انتشار از این پنل فعال نیست" : "غیرفعال — تولید کپشن و سناریو برای انتشار دستی/Muse", requiredEnvVars: ["INSTAGRAM_ACCESS_TOKEN", "INSTAGRAM_ACCOUNT_ID"], capabilities: ["تقویم هفتگی", "کپشن، هشتگ و متن کاروسل", "سناریوی ریلز و استوری"], fallbackMode: "خروجی آماده برای طراحی و انتشار دستی" },
        { id: "gsc", name: "سرچ کنسول گوگل", category: "سئو و جست‌وجو", configured: gscOk, verified: false, statusLabel: gscOk ? "کلید ثبت شده؛ فراخوانی واقعی GSC در پنل پیاده‌سازی نشده" : "غیرفعال — فقط چک‌لیست ثابت داخلی", requiredEnvVars: ["GSC_SITE_URL", "GSC_ACCESS_TOKEN"], capabilities: ["چک‌لیست ثابت پیکربندی سئو"], fallbackMode: "چک‌لیست ثابت و شمارش داخلی؛ داده کلیک/رتبه GSC نمایش داده نمی‌شود" },
        { id: "tts", name: "تبدیل متن به گفتار", category: "تولید صوت", configured: ttsOk, verified: false, statusLabel: ttsOk ? "TTS جمینای در تولید رادیو فعال است (کلید ثبت شده؛ اعتبار در هر تولید آزموده می‌شود)" : "غیرفعال — کلید GEMINI_API_KEY ثبت نشده؛ بارگذاری دستی فایل صوتی", requiredEnvVars: ["GEMINI_API_KEY"], capabilities: ["تولید صدای گویندگی فارسی از متن سناریو در استودیو رادیو", "ذخیره WAV در پرونده و اتصال به قسمت"], fallbackMode: "بارگذاری فایل صوتی ضبط‌شده در استودیو رادیو" },
        { id: "media", name: "پردازش صوت و ویدیو", category: "رسانه", configured: true, verified: true, statusLabel: "قابلیت محلی مرورگر مدیر", requiredEnvVars: [], capabilities: ["تولید ویدیوی موج صوتی ۱۶:۹ و ۹:۱۶", "پخش جریانی و کارت اشتراک‌گذاری"], fallbackMode: "پردازش امن درون مرورگر بدون نیاز به سرور ویدیو" },
      ];
    };

    const writeWorkerAiLog = async (
      db: D1Database,
      actor: string,
      agentId: string,
      action: string,
      level: number,
      status: string,
      details: string
    ) => {
      await db.prepare(
        `INSERT INTO ai_manager_logs (id, actor, agent_id, action, level, status, details, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(`log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, actor, agentId, action, level, status, details.slice(0, 600), new Date().toISOString()).run();
    };

    if (url.pathname === "/api/admin/ai-manager/dashboard" && request.method === "GET") {
      if (!(await isRequestAdminOrMuseAgent(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const [tasksRes, aprvRes, logsRes, calRes, chatRes, poemsRes, usersCount, tracksCount, postsCount, epsCount, playsSum] = await Promise.all([
          env.RADIO_DB.prepare(`SELECT * FROM ai_manager_tasks ORDER BY updated_at DESC LIMIT 120`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT * FROM ai_manager_approvals ORDER BY created_at DESC LIMIT 100`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT * FROM ai_manager_logs ORDER BY created_at DESC LIMIT 150`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT * FROM ai_manager_calendar ORDER BY scheduled_date ASC LIMIT 120`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT * FROM ai_manager_chat ORDER BY created_at ASC LIMIT 80`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT * FROM ai_manager_poems ORDER BY created_at DESC LIMIT 100`).all<Record<string, unknown>>(),
          env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM users`).first<{ cnt: number }>(),
          env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM radio_tracks WHERE status = 'approved'`).first<{ cnt: number }>(),
          env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM community_posts WHERE status = 'published'`).first<{ cnt: number }>(),
          env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM radio_episodes WHERE status = 'published'`).first<{ cnt: number }>(),
          env.RADIO_DB.prepare(`SELECT COALESCE(SUM(plays_count), 0) AS total FROM radio_episodes WHERE status = 'published'`).first<{ total: number }>(),
        ]);

        const tasks = (tasksRes.results || []).map((r) => ({
          id: String(r.id),
          agentId: String(r.agent_id) as AiAgentId,
          title: String(r.title),
          instruction: String(r.instruction),
          sourceCommand: String(r.source_command || ""),
          idempotencyKey: String(r.idempotency_key || ""),
          accessLevel: (Number(r.access_level) === 3 ? 3 : Number(r.access_level) === 2 ? 2 : 1) as AiAccessLevel,
          status: String(r.status) as AiTaskStatus,
          attempts: Number(r.attempts || 0),
          maxAttempts: Number(r.max_attempts || 3),
          outputText: String(r.output_text || ""),
          outputSummary: String(r.output_summary || ""),
          errorMessage: r.error_message ? String(r.error_message) : null,
          scheduledFor: r.scheduled_for ? String(r.scheduled_for) : null,
          approvalId: r.approval_id ? String(r.approval_id) : null,
          createdAt: String(r.created_at),
          updatedAt: String(r.updated_at),
        }));

        const approvals = (aprvRes.results || []).map((r) => ({
          id: String(r.id),
          taskId: r.task_id ? String(r.task_id) : null,
          targetKind: r.target_kind ? (String(r.target_kind) as "task" | "social_draft" | "campaign") : null,
          targetId: r.target_id ? String(r.target_id) : null,
          agentId: String(r.agent_id) as AiAgentId,
          title: String(r.title),
          summary: String(r.summary || ""),
          payloadPreview: String(r.payload_preview || ""),
          accessLevel: (Number(r.access_level) === 3 ? 3 : 2) as AiAccessLevel,
          status: String(r.status),
          decisionNote: String(r.decision_note || ""),
          createdAt: String(r.created_at),
          decidedAt: r.decided_at ? String(r.decided_at) : null,
        }));

        const logs = (logsRes.results || []).map((r) => ({
          id: String(r.id),
          actor: String(r.actor),
          agentId: String(r.agent_id),
          action: String(r.action),
          level: Number(r.level || 1),
          status: String(r.status || "info"),
          details: String(r.details || ""),
          createdAt: String(r.created_at),
        }));

        const calendar = (calRes.results || []).map((r) => ({
          id: String(r.id),
          title: String(r.title),
          channel: String(r.channel) as AiCalendarChannel,
          scheduledDate: String(r.scheduled_date),
          status: String(r.status) as AiCalendarStatus,
          taskId: r.task_id ? String(r.task_id) : null,
          summary: String(r.summary || ""),
          createdAt: String(r.created_at),
        }));

        const chat = (chatRes.results || []).map((r) => {
          let ids: string[] = [];
          try { ids = JSON.parse(String(r.created_task_ids_json || "[]")); } catch { ids = []; }
          return { id: String(r.id), role: String(r.role), text: String(r.text), createdTaskIds: ids, createdAt: String(r.created_at) };
        });

        const poems = (poemsRes.results || []).map((r) => {
          let spellingNotes: string[] = [];
          try { spellingNotes = JSON.parse(String(r.spelling_notes_json || "[]")); } catch { spellingNotes = []; }
          return {
            id: String(r.id),
            title: String(r.title),
            poet: String(r.poet),
            era: String(r.era || ""),
            style: String(r.style || ""),
            topic: String(r.topic || ""),
            text: String(r.text),
            source: String(r.source || ""),
            licenseStatus: String(r.license_status) as PoemLicenseStatus,
            duplicateWarning: r.duplicate_warning ? String(r.duplicate_warning) : null,
            spellingNotes,
            status: String(r.status),
            createdAt: String(r.created_at),
            updatedAt: String(r.updated_at),
          };
        });

        const tasksByStatus: Record<AiTaskStatus, number> = { queued: 0, running: 0, awaiting_approval: 0, approved: 0, completed: 0, failed: 0, cancelled: 0, expired: 0 };
        const tasksByAgent: Record<AiAgentId, number> = { content: 0, radio: 0, youtube: 0, instagram: 0, telegram: 0, seo: 0, lyrics: 0, community: 0 };
        for (const t of tasks) {
          tasksByStatus[t.status] = (tasksByStatus[t.status] || 0) + 1;
          tasksByAgent[t.agentId] = (tasksByAgent[t.agentId] || 0) + 1;
        }

        const seoAudit = await runLiveSeoAudit({
          origin: url.origin,
          gscConfigured: Boolean(env.GSC_SITE_URL && env.GSC_ACCESS_TOKEN),
        });

        return Response.json({
          tasks,
          approvals,
          logs,
          calendar,
          chat,
          poems,
          integrations: buildWorkerIntegrations(),
          seoAudit,
          geminiConfigured: Boolean(env.GEMINI_API_KEY),
          analytics: {
            totalUsers: Number(usersCount?.cnt || 0),
            totalRadioTracks: Number(tracksCount?.cnt || 0),
            totalCommunityPosts: Number(postsCount?.cnt || 0),
            totalRadio2Episodes: Number(epsCount?.cnt || 0),
            totalRadio2Plays: Number(playsSum?.total || 0),
            verifiedBankPoems: VERIFIED_POEM_BANK.length,
            proposedPoems: poems.filter((p) => p.status === "proposed").length,
            approvedPoems: poems.filter((p) => p.status === "approved").length,
            tasksByStatus,
            tasksByAgent,
            pendingApprovals: approvals.filter((a) => a.status === "pending").length,
            calendarCount: calendar.length,
          },
        });
      } catch (err) {
        console.error("Worker ai-manager dashboard failed:", err);
        return Response.json({ error: "خطا در بارگذاری مدیر هوشمند نوا." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/admin/ai-manager/seo-audit" && request.method === "GET") {
      if (!(await isRequestAdminOrMuseAgent(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const [tracksCount, epsCount] = await Promise.all([
        env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM radio_tracks WHERE status = 'approved'`).first<{ cnt: number }>(),
        env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM radio_episodes WHERE status = 'published'`).first<{ cnt: number }>(),
      ]);
      const seoAudit = await runLiveSeoAudit({
        origin: url.origin,
        gscConfigured: Boolean(env.GSC_SITE_URL && env.GSC_ACCESS_TOKEN),
      });
      return Response.json({ seoAudit });
    }

    if (url.pathname === "/api/admin/ai-manager/chat" && request.method === "POST") {
      if (!(await isRequestAdminOrMuseAgent(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      const body = (await request.json().catch(() => ({}))) as { message?: string };
      const message = String(body.message || "").trim().slice(0, 1500);
      if (!message) return Response.json({ error: "متن دستور نمی‌تواند خالی باشد." }, { status: 400 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const now = new Date().toISOString();
        const userMsgId = `msg-${Date.now()}-u`;
        await env.RADIO_DB.prepare(`INSERT INTO ai_manager_chat (id, role, text, created_task_ids_json, created_at) VALUES (?, 'user', ?, '[]', ?)`)
          .bind(userMsgId, message, now).run();

        let replyText = "";
        let plannedDrafts = planTasksFromCommandFallback(message);

        if (env.GEMINI_API_KEY) {
          const agentsList = AI_AGENTS.map((a) => `${a.id}: ${a.name} (${a.roleTitle})`).join("\n");
          const aiRes = await callGeminiRest(
            env.GEMINI_API_KEY,
            {
              contents: [{ parts: [{ text: `تو «مدیر هوشمند نوا» هستی.\nدستور مدیر:\n${message}\nایجنت‌ها:\n${agentsList}\nخروجی فقط JSON باشد:\n{"reply":"پاسخ کوتاه فارسی","tasks":[{"agentId":"content|radio|youtube|instagram|telegram|seo|lyrics|community","title":"...","instruction":"...","accessLevel":1}]}` }] }],
              generationConfig: { temperature: 0.4 },
            },
            18000
          );
          if (aiRes.ok) {
            try {
              const cleaned = aiRes.text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/, "").trim();
              const s = cleaned.indexOf("{");
              const e = cleaned.lastIndexOf("}");
              const parsed = JSON.parse(s >= 0 && e > s ? cleaned.slice(s, e + 1) : cleaned);
              if (typeof parsed.reply === "string") replyText = parsed.reply.slice(0, 1200);
              const validIds = new Set<AiAgentId>(AI_AGENTS.map((a) => a.id));
              if (Array.isArray(parsed.tasks)) {
                const next = parsed.tasks.filter((t: any) => validIds.has(t?.agentId)).slice(0, 4).map((t: any) => ({
                  agentId: t.agentId as AiAgentId,
                  title: String(t.title || "وظیفه تخصصی").slice(0, 120),
                  instruction: String(t.instruction || message).slice(0, 800),
                  accessLevel: (t.accessLevel === 3 ? 3 : t.accessLevel === 2 ? 2 : 1) as AiAccessLevel,
                }));
                if (next.length > 0) plannedDrafts = next;
              }
            } catch {
              // keep fallback plan
            }
          }
        }

        const createdTaskIds: string[] = [];
        const museAgent = isRequestMuseAgent(request, env);
        for (const draft of plannedDrafts) {
          if (museAgent && draft.accessLevel >= 3) draft.accessLevel = 2;
          const key = buildIdempotencyKey(draft.agentId, draft.title, draft.instruction);
          const dup = await env.RADIO_DB.prepare(
            `SELECT id FROM ai_manager_tasks WHERE idempotency_key = ? AND status IN ('queued','running','awaiting_approval') LIMIT 1`
          ).bind(key).first<{ id: string }>();
          if (dup) continue;
          const taskId = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          await env.RADIO_DB.prepare(
            `INSERT INTO ai_manager_tasks (id, agent_id, title, instruction, source_command, idempotency_key, access_level, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', ?, ?)`
          ).bind(taskId, draft.agentId, draft.title, draft.instruction, message, key, draft.accessLevel, now, now).run();
          createdTaskIds.push(taskId);
        }

        if (!replyText) {
          replyText = createdTaskIds.length > 0
            ? `دستور شما بررسی شد و ${createdTaskIds.length} وظیفه تخصصی در صف قرار گرفت؛ اجراکننده ساعتی وظایف سطح ۱ و ۲ را اجرا می‌کند و خروجی سطح ۲ به مرکز تأییدها می‌رود.`
            : "این دستور هم‌اکنون در صف فعال قرار دارد و دوباره ثبت نشد.";
        }
        const mgrMsgId = `msg-${Date.now()}-m`;
        const mNow = new Date().toISOString();
        await env.RADIO_DB.prepare(`INSERT INTO ai_manager_chat (id, role, text, created_task_ids_json, created_at) VALUES (?, 'manager', ?, ?, ?)`)
          .bind(mgrMsgId, replyText, JSON.stringify(createdTaskIds), mNow).run();
        await writeWorkerAiLog(env.RADIO_DB, "admin", "system", "ثبت دستور در مرکز فرماندهی", 1, "info", `${message.slice(0, 120)} (${createdTaskIds.length} وظیفه)`);
        return Response.json({ createdTaskIds, reply: replyText }, { status: 201 });
      } catch (err) {
        console.error("Worker ai-manager chat failed:", err);
        return Response.json({ error: "خطا در پردازش دستور." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/admin/ai-manager/tasks" && request.method === "POST") {
      if (!(await isRequestAdminOrMuseAgent(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const validIds = new Set<AiAgentId>(AI_AGENTS.map((a) => a.id));
      const agentId = String(body.agentId || "content") as AiAgentId;
      const title = String(body.title || "").trim().slice(0, 120);
      const instruction = String(body.instruction || "").trim().slice(0, 1000);
      if (!validIds.has(agentId) || !title || !instruction) return Response.json({ error: "اطلاعات وظیفه کامل نیست." }, { status: 400 });
      await ensureRadioSchema(env.RADIO_DB);
      const spec = getAgentSpec(agentId);
      const accessLevel = body.accessLevel === 3 ? 3 : body.accessLevel === 2 ? 2 : body.accessLevel === 1 ? 1 : spec.defaultAccessLevel;
      if (isRequestMuseAgent(request, env) && accessLevel >= 3) return Response.json({ error: "دسترسی زمان‌بند خارجی شامل عملیات سطح ۳ نمی‌شود." }, { status: 403 });
      const key = buildIdempotencyKey(agentId, title, instruction);
      const dup = await env.RADIO_DB.prepare(`SELECT id FROM ai_manager_tasks WHERE idempotency_key = ? AND status IN ('queued','running') LIMIT 1`).bind(key).first();
      if (dup) return Response.json({ error: "وظیفه مشابهی هم‌اکنون در صف قرار دارد." }, { status: 409 });
      const now = new Date().toISOString();
      const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await env.RADIO_DB.prepare(
        `INSERT INTO ai_manager_tasks (id, agent_id, title, instruction, source_command, idempotency_key, access_level, status, scheduled_for, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', ?, ?, ?)`
      ).bind(id, agentId, title, instruction, instruction, key, accessLevel, body.scheduledFor ? String(body.scheduledFor).slice(0, 40) : null, now, now).run();
      await writeWorkerAiLog(env.RADIO_DB, "admin", agentId, "ایجاد وظیفه دستی", accessLevel, "info", title);
      return Response.json({ ok: true, id }, { status: 201 });
    }

    const aiTaskRunMatch = url.pathname.match(/^\/api\/admin\/ai-manager\/tasks\/([^/]+)\/run$/);
    if (aiTaskRunMatch && request.method === "POST") {
      if (!(await isRequestAdminOrMuseAgent(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      const taskId = decodeURIComponent(aiTaskRunMatch[1]);
      await ensureRadioSchema(env.RADIO_DB);
      const existing = await env.RADIO_DB.prepare(`SELECT access_level FROM ai_manager_tasks WHERE id = ?`).bind(taskId).first<{ access_level: number }>();
      if (!existing) return Response.json({ error: "وظیفه یافت نشد." }, { status: 404 });
      if (isRequestMuseAgent(request, env) && Number(existing.access_level || 1) >= 3)
        return Response.json({ error: "دسترسی زمان‌بند خارجی شامل عملیات سطح ۳ نمی‌شود." }, { status: 403 });
      const outcome = await executeWorkerAiTask(env, taskId, "manual");
      if (!outcome.ok) return Response.json({ error: outcome.error || "اجرای وظیفه ناموفق بود." }, { status: outcome.httpStatus || 502 });
      return Response.json({ ok: true, status: outcome.status });
    }

    if (
      (url.pathname === "/api/admin/agent/runner/run" || url.pathname === "/api/admin/ai-manager/runner/run") &&
      request.method === "POST"
    ) {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      const summary = await runTaskCalendarRunner(env, "manual");
      return Response.json({ ok: summary.ok, summary, notice: summary.notice });
    }

    const aiTaskCancelMatch = url.pathname.match(/^\/api\/admin\/ai-manager\/tasks\/([^/]+)\/cancel$/);
    if (aiTaskCancelMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const taskId = decodeURIComponent(aiTaskCancelMatch[1]);
      const taskRow = await env.RADIO_DB.prepare(`SELECT status FROM ai_manager_tasks WHERE id = ?`).bind(taskId).first<{ status: string }>();
      if (!taskRow) return Response.json({ error: "وظیفه یافت نشد." }, { status: 404 });
      if (taskRow.status === "completed" || taskRow.status === "cancelled") {
        return Response.json({ error: `وظیفه در وضعیت «${taskRow.status}» قابل لغو نیست.` }, { status: 409 });
      }
      await env.RADIO_DB.prepare(`UPDATE ai_manager_tasks SET status = 'cancelled', updated_at = ? WHERE id = ?`).bind(new Date().toISOString(), taskId).run();
      await writeWorkerAiLog(env.RADIO_DB, "admin", "system", "لغو وظیفه", 1, "warning", taskId);
      return Response.json({ ok: true });
    }

    const aiAprvDecideMatch = url.pathname.match(/^\/api\/admin\/ai-manager\/approvals\/([^/]+)\/decide$/);
    if (aiAprvDecideMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const aprvId = decodeURIComponent(aiAprvDecideMatch[1]);
      const body = (await request.json().catch(() => ({}))) as { decision?: string; note?: string; confirmSpecial?: boolean };
      if (body.decision !== "approve" && body.decision !== "reject") {
        return Response.json({ error: "تصمیم باید approve یا reject باشد." }, { status: 400 });
      }
      const aprv = await env.RADIO_DB.prepare(`SELECT * FROM ai_manager_approvals WHERE id = ?`).bind(aprvId).first<Record<string, unknown>>();
      if (!aprv) return Response.json({ error: "درخواست تایید یافت نشد." }, { status: 404 });
      if (String(aprv.status) !== "pending") {
        return Response.json({ error: "برای این درخواست قبلاً تصمیم‌گیری شده است." }, { status: 409 });
      }
      const decision = body.decision === "reject" ? "rejected" : "approved";
      if (decision === "approved" && Number(aprv.access_level) === 3 && !body.confirmSpecial) {
        return Response.json({ error: "برای تایید عملیات سطح ۳، مجوز ویژه مدیر الزامی است." }, { status: 400 });
      }
      const now = new Date().toISOString();

      // Resolve the real target record. Legacy approvals (created before
      // target_kind/target_id existed) are matched by their known title shape.
      let targetKind = aprv.target_kind ? String(aprv.target_kind) : aprv.task_id ? "task" : "";
      let targetId = aprv.target_id ? String(aprv.target_id) : aprv.task_id ? String(aprv.task_id) : "";
      if (!targetKind) {
        const title = String(aprv.title || "");
        if (title.startsWith("تایید سقف بودجه کمپین: ")) {
          const cmp = await env.RADIO_DB.prepare(
            `SELECT id FROM growth_campaigns WHERE name = ? AND status = 'awaiting_approval' ORDER BY created_at DESC LIMIT 1`
          ).bind(title.slice("تایید سقف بودجه کمپین: ".length)).first<{ id: string }>();
          if (cmp) { targetKind = "campaign"; targetId = String(cmp.id); }
        } else if (title.startsWith("تایید انتشار محتوای ")) {
          const draft = await env.RADIO_DB.prepare(
            `SELECT id FROM growth_social_drafts WHERE channel = ? AND status = 'awaiting_approval' ORDER BY created_at DESC LIMIT 1`
          ).bind(String(aprv.agent_id)).first<{ id: string }>();
          if (draft) { targetKind = "social_draft"; targetId = String(draft.id); }
        }
      }

      // Validate target existence BEFORE recording the decision, so a
      // missing target never leaves a misleading "approved" record behind.
      let task: Record<string, unknown> | null = null;
      let draft: Record<string, unknown> | null = null;
      let campaign: Record<string, unknown> | null = null;
      if (targetKind === "task" && targetId) {
        task = await env.RADIO_DB.prepare(`SELECT * FROM ai_manager_tasks WHERE id = ?`).bind(targetId).first<Record<string, unknown>>();
        if (!task) return Response.json({ error: "وظیفه مرتبط با این تأیید یافت نشد؛ تصمیمی ثبت نشد." }, { status: 404 });
      } else if (targetKind === "social_draft" && targetId) {
        draft = await env.RADIO_DB.prepare(`SELECT * FROM growth_social_drafts WHERE id = ?`).bind(targetId).first<Record<string, unknown>>();
        if (!draft) return Response.json({ error: "پیش‌نویس اجتماعی مرتبط با این تأیید یافت نشد؛ تصمیمی ثبت نشد." }, { status: 404 });
      } else if (targetKind === "campaign" && targetId) {
        campaign = await env.RADIO_DB.prepare(`SELECT * FROM growth_campaigns WHERE id = ?`).bind(targetId).first<Record<string, unknown>>();
        if (!campaign) return Response.json({ error: "کمپین مرتبط با این تأیید یافت نشد؛ تصمیمی ثبت نشد." }, { status: 404 });
      }

      await env.RADIO_DB.prepare(`UPDATE ai_manager_approvals SET status = ?, decision_note = ?, decided_at = ?, target_kind = ?, target_id = ? WHERE id = ?`)
        .bind(decision, String(body.note || "").slice(0, 400), now, targetKind || null, targetId || null, aprvId).run();

      let dispatchNotice = "";
      if (task) {
        let nextStatus = decision === "approved" ? "approved" : "cancelled";
        if (decision === "rejected") {
          dispatchNotice = "درخواست رد شد و وظیفه لغو شد؛ چیزی منتشر نشد.";
        } else if (String(task.agent_id) === "telegram") {
          if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHANNEL_ID) {
            try {
              const tgRes = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ chat_id: env.TELEGRAM_CHANNEL_ID, text: String(task.output_text || "").slice(0, 3900) }),
              });
              const tgResult = await readTelegramResult(tgRes, env.TELEGRAM_BOT_TOKEN);
              if (tgResult.ok) {
                nextStatus = "completed";
                dispatchNotice = tgResult.messageId
                  ? `پیام واقعاً در کانال تلگرام نوا منتشر شد. (شناسه پیام: ${tgResult.messageId})`
                  : "پیام واقعاً در کانال تلگرام نوا منتشر شد.";
              } else {
                dispatchNotice = `تأیید ثبت شد اما ارسال تلگرام ناموفق بود و چیزی منتشر نشد: ${tgResult.description || `HTTP ${tgRes.status}`}`;
              }
            } catch {
              dispatchNotice = "تأیید ثبت شد اما ارتباط با تلگرام برقرار نشد و چیزی منتشر نشد.";
            }
          } else {
            dispatchNotice = "تأیید ثبت شد ولی منتشر نشد؛ کلید ربات تلگرام روی سرور ثبت نشده و متن آماده انتشار دستی است.";
          }
        } else {
          dispatchNotice = "تأیید ثبت شد ولی منتشر نشد؛ خروجی وظیفه آماده است و انتشار از مسیر Muse یا دستی انجام می‌شود.";
        }
        await env.RADIO_DB.prepare(`UPDATE ai_manager_tasks SET status = ?, updated_at = ? WHERE id = ?`).bind(nextStatus, now, targetId).run();
      } else if (draft) {
        const channel = String(draft.channel || "");
        if (decision === "rejected") {
          await env.RADIO_DB.prepare(`UPDATE growth_social_drafts SET status = 'rejected' WHERE id = ?`).bind(targetId).run();
          dispatchNotice = "پیش‌نویس اجتماعی رد شد و وضعیت رکورد آن به «ردشده» تغییر کرد؛ چیزی منتشر نشد.";
        } else if (channel === "telegram" && env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHANNEL_ID) {
          let hashtags: string[] = [];
          try { hashtags = JSON.parse(String(draft.hashtags_json || "[]")); } catch { hashtags = []; }
          const text = `${String(draft.caption || "")}${hashtags.length ? `\n\n${hashtags.map((h) => "#" + String(h).replace(/^#/, "")).join(" ")}` : ""}`.slice(0, 3900);
          try {
            const tgRes = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ chat_id: env.TELEGRAM_CHANNEL_ID, text }),
            });
            const tgResult = await readTelegramResult(tgRes, env.TELEGRAM_BOT_TOKEN);
            if (tgResult.ok) {
              await env.RADIO_DB.prepare(`UPDATE growth_social_drafts SET status = 'published' WHERE id = ?`).bind(targetId).run();
              dispatchNotice = tgResult.messageId
                ? `پیش‌نویس تأیید و واقعاً در کانال تلگرام منتشر شد. (شناسه پیام: ${tgResult.messageId})`
                : "پیش‌نویس تأیید و واقعاً در کانال تلگرام منتشر شد.";
            } else {
              await env.RADIO_DB.prepare(`UPDATE growth_social_drafts SET status = 'approved' WHERE id = ?`).bind(targetId).run();
              dispatchNotice = `پیش‌نویس تأیید شد اما ارسال تلگرام ناموفق بود و چیزی منتشر نشد: ${tgResult.description || `HTTP ${tgRes.status}`}`;
            }
          } catch {
            await env.RADIO_DB.prepare(`UPDATE growth_social_drafts SET status = 'approved' WHERE id = ?`).bind(targetId).run();
            dispatchNotice = "پیش‌نویس تأیید شد اما ارتباط با تلگرام برقرار نشد و چیزی منتشر نشد.";
          }
        } else {
          await env.RADIO_DB.prepare(`UPDATE growth_social_drafts SET status = 'approved' WHERE id = ?`).bind(targetId).run();
          dispatchNotice =
            channel === "telegram"
              ? "پیش‌نویس تأیید شد ولی منتشر نشد؛ کلید ربات تلگرام روی سرور ثبت نشده و انتشار دستی انجام می‌شود."
              : `پیش‌نویس ${channel === "instagram" ? "اینستاگرام" : channel === "youtube" ? "یوتیوب" : channel} تأیید شد ولی منتشر نشد؛ انتشار از مسیر Muse یا دستی انجام می‌شود.`;
        }
      } else if (campaign) {
        if (decision === "approved") {
          await env.RADIO_DB.prepare(`UPDATE growth_campaigns SET status = 'approved', updated_at = ? WHERE id = ?`).bind(now, targetId).run();
          dispatchNotice = "سقف بودجه کمپین تأیید و روی رکورد کمپین ثبت شد؛ اما هیچ تبلیغی اجرا و هیچ هزینه‌ای پرداخت نشد. اجرای تبلیغ از مسیر دستی/Muse انجام می‌شود.";
        } else {
          await env.RADIO_DB.prepare(`UPDATE growth_campaigns SET status = 'draft', updated_at = ? WHERE id = ?`).bind(now, targetId).run();
          dispatchNotice = "بودجه کمپین رد شد و کمپین به پیش‌نویس برگشت؛ تبلیغی اجرا نشد.";
        }
      } else {
        dispatchNotice =
          decision === "approved"
            ? "فقط تأیید ثبت شد؛ رکورد مقصد مشخصی به این درخواست وصل نیست و هیچ انتشار یا اقدام بیرونی انجام نشد."
            : "درخواست رد شد؛ اقدامی انجام نشد.";
      }

      await writeWorkerAiLog(env.RADIO_DB, "admin", String(aprv.agent_id), decision === "approved" ? "تایید درخواست" : "رد درخواست", Number(aprv.access_level || 2), decision === "approved" ? "success" : "warning", `${String(aprv.title)} | ${dispatchNotice}`);
      return Response.json({ ok: true, dispatchNotice, targetKind: targetKind || null, targetId: targetId || null });
    }

    if (url.pathname === "/api/admin/ai-manager/calendar" && request.method === "POST") {
      if (!(await isRequestAdminOrMuseAgent(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const title = String(body.title || "").trim().slice(0, 140);
      const scheduledDate = String(body.scheduledDate || "").trim().slice(0, 30);
      if (!title || !scheduledDate) return Response.json({ error: "عنوان و تاریخ الزامی است." }, { status: 400 });
      const id = `cal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await env.RADIO_DB.prepare(
        `INSERT INTO ai_manager_calendar (id, title, channel, scheduled_date, status, task_id, summary, created_at)
         VALUES (?, ?, ?, ?, 'planned', ?, ?, ?)`
      ).bind(id, title, String(body.channel || "site"), scheduledDate, body.taskId ? String(body.taskId) : null, String(body.summary || "").slice(0, 400), new Date().toISOString()).run();
      return Response.json({ ok: true, id }, { status: 201 });
    }

    const aiCalMatch = url.pathname.match(/^\/api\/admin\/ai-manager\/calendar\/([^/]+)$/);
    if (aiCalMatch && (request.method === "PATCH" || request.method === "DELETE")) {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const calId = decodeURIComponent(aiCalMatch[1]);
      const calRow = await env.RADIO_DB.prepare(`SELECT status FROM ai_manager_calendar WHERE id = ?`).bind(calId).first<{ status: string }>();
      if (!calRow) return Response.json({ error: "آیتم تقویم یافت نشد." }, { status: 404 });
      if (request.method === "DELETE") {
        await env.RADIO_DB.prepare(`DELETE FROM ai_manager_calendar WHERE id = ?`).bind(calId).run();
        return Response.json({ ok: true, notice: "آیتم تقویم حذف شد." });
      }
      const body = (await request.json().catch(() => ({}))) as { status?: string };
      const validCalStatuses = new Set(["planned", "draft", "running", "awaiting_approval", "ready", "published", "failed", "cancelled"]);
      if (!body.status || !validCalStatuses.has(body.status)) {
        return Response.json({ error: "وضعیت تقویم معتبر نیست." }, { status: 400 });
      }
      if (calRow.status === "cancelled" && body.status !== "cancelled") {
        return Response.json({ error: "آیتم لغوشده تقویم قابل بازگشت به وضعیت دیگر نیست." }, { status: 409 });
      }
      await env.RADIO_DB.prepare(`UPDATE ai_manager_calendar SET status = ? WHERE id = ?`).bind(body.status, calId).run();
      return Response.json({
        ok: true,
        notice:
          body.status === "published"
            ? "وضعیت «منتشرشده» فقط به‌صورت ثبت دستی ذخیره شد؛ انتشار واقعی فقط برای تلگرامِ تأییدشده توسط اجراکننده انجام می‌شود."
            : body.status === "planned"
              ? "وضعیت تقویم ذخیره شد؛ آیتم سررسیدشده توسط اجراکننده ساعتی به وظیفه تبدیل و اجرا می‌شود."
              : "وضعیت تقویم ذخیره شد.",
      });
    }

    if (url.pathname === "/api/admin/ai-manager/poems" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const title = String(body.title || "").trim().slice(0, 140);
      const poet = String(body.poet || "").trim().slice(0, 100);
      const text = String(body.text || "").trim().slice(0, 4000);
      if (!title || !poet || !text) return Response.json({ error: "عنوان، شاعر و متن شعر الزامی است." }, { status: 400 });
      const existing = await env.RADIO_DB.prepare(`SELECT title, text FROM ai_manager_poems LIMIT 200`).all<{ title: string; text: string }>();
      const duplicateWarning = checkPoemDuplicate(title, text, existing.results || []);
      const spellingNotes = checkPersianSpellingBasics(text);
      const id = `poem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date().toISOString();
      await env.RADIO_DB.prepare(
        `INSERT INTO ai_manager_poems (id, title, poet, era, style, topic, text, source, license_status, duplicate_warning, spelling_notes_json, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'proposed', ?, ?)`
      ).bind(id, title, poet, String(body.era || "").slice(0, 80), String(body.style || "").slice(0, 80), String(body.topic || "").slice(0, 100), text, String(body.source || "").slice(0, 200), String(body.licenseStatus || "pending_review"), duplicateWarning, JSON.stringify(spellingNotes), now, now).run();
      await writeWorkerAiLog(env.RADIO_DB, "admin", "lyrics", "پیشنهاد شعر جدید به مخزن", 2, duplicateWarning ? "warning" : "info", `${title} — ${poet}`);
      return Response.json({ ok: true, id, duplicateWarning, spellingNotes }, { status: 201 });
    }

    const aiPoemDecideMatch = url.pathname.match(/^\/api\/admin\/ai-manager\/poems\/([^/]+)\/decide$/);
    if (aiPoemDecideMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const poemId = decodeURIComponent(aiPoemDecideMatch[1]);
      const body = (await request.json().catch(() => ({}))) as { decision?: string };
      const poem = await env.RADIO_DB.prepare(`SELECT * FROM ai_manager_poems WHERE id = ?`).bind(poemId).first<Record<string, unknown>>();
      if (!poem) return Response.json({ error: "شعر یافت نشد." }, { status: 404 });
      const decision = body.decision === "reject" ? "rejected" : "approved";
      if (decision === "approved" && String(poem.license_status) === "copyrighted") {
        return Response.json({ error: "اشعار دارای حق نشر بدون مجوز معتبر قابل تایید نیستند." }, { status: 400 });
      }
      await env.RADIO_DB.prepare(`UPDATE ai_manager_poems SET status = ?, updated_at = ? WHERE id = ?`).bind(decision, new Date().toISOString(), poemId).run();
      await writeWorkerAiLog(env.RADIO_DB, "admin", "lyrics", decision === "approved" ? "تایید شعر برای بانک نوا" : "رد شعر پیشنهادی", 2, decision === "approved" ? "success" : "warning", String(poem.title));
      return Response.json({ ok: true });
    }

    // =======================================================================
    // NAVA GROWTH ENGINE — Attribution, Referrals, Campaigns, Outreach, Reports
    // =======================================================================
    if (url.pathname === "/api/growth/track" && request.method === "POST") {
      if (!env.RADIO_DB) return Response.json({ ok: false }, { status: 503 });
      try {
        await ensureRadioSchema(env.RADIO_DB);
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const validTypes = new Set<GrowthEventType>(["visit", "signup", "activation", "return"]);
        const eventType = validTypes.has(body.eventType as GrowthEventType) ? String(body.eventType) : "visit";
        const userId = await getRequestUserId(request, env);
        await env.RADIO_DB.prepare(
          `INSERT INTO growth_events (id, event_type, utm_source, utm_medium, utm_campaign, referral_code, path, user_id, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          eventType,
          sanitizeUtmValue(body.utmSource, "direct"),
          sanitizeUtmValue(body.utmMedium, "none"),
          sanitizeUtmValue(body.utmCampaign, "organic"),
          String(body.referralCode || "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20),
          String(body.path || "/").slice(0, 120),
          userId,
          new Date().toISOString()
        ).run();
        return Response.json({ ok: true }, { status: 201 });
      } catch {
        return Response.json({ error: "خطا در ثبت رویداد." }, { status: 500 });
      }
    }

    if (url.pathname === "/api/growth/my-referral" && request.method === "GET") {
      const userId = await getRequestUserId(request, env);
      if (!userId) return Response.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const code = deriveReferralCode(userId);
      const rows = await env.RADIO_DB.prepare(`SELECT status, points_awarded FROM growth_referrals WHERE referrer_user_id = ?`).bind(userId).all<{ status: string; points_awarded: number }>();
      const valid = (rows.results || []).filter((r) => r.status !== "flagged_fraud");
      const activatedCount = valid.filter((r) => r.status === "activated").length;
      const points = valid.reduce((a, r) => a + Number(r.points_awarded || 0), 0);
      return Response.json({
        referralCode: code,
        referralUrl: `${url.origin}/?ref=${encodeURIComponent(code)}&utm_source=referral&utm_medium=ambassador`,
        registeredCount: valid.length,
        activatedCount,
        points,
        tierLabel: getAmbassadorTier(points),
      });
    }

    if (url.pathname === "/api/growth/claim-referral" && request.method === "POST") {
      const userId = await getRequestUserId(request, env);
      if (!userId) return Response.json({ error: "ابتدا وارد حساب کاربری شوید." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      const body = (await request.json().catch(() => ({}))) as { referralCode?: string };
      const rawCode = String(body.referralCode || "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
      if (!rawCode.startsWith("NV-") || rawCode.length < 6) return Response.json({ error: "کد دعوت نامعتبر است." }, { status: 400 });
      await ensureRadioSchema(env.RADIO_DB);
      const existing = await env.RADIO_DB.prepare(`SELECT status FROM growth_referrals WHERE referred_user_id = ? LIMIT 1`).bind(userId).first<{ status: string }>();
      if (existing) return Response.json({ ok: true, alreadyClaimed: true, status: existing.status });
      const users = await env.RADIO_DB.prepare(`SELECT id FROM users LIMIT 500`).all<{ id: string }>();
      const referrer = (users.results || []).find((u) => deriveReferralCode(u.id) === rawCode);
      if (!referrer) return Response.json({ error: "صاحب کد دعوت یافت نشد." }, { status: 404 });
      const now = new Date().toISOString();
      if (referrer.id === userId) {
        await env.RADIO_DB.prepare(`INSERT INTO growth_referrals (id, referrer_user_id, referrer_code, referred_user_id, status, fraud_reason, points_awarded, created_at) VALUES (?, ?, ?, ?, 'flagged_fraud', ?, 0, ?)`)
          .bind(`ref-${Date.now()}`, referrer.id, rawCode, userId, "دعوت از حساب خود مجاز نیست.", now).run();
        return Response.json({ error: "امکان ثبت کد دعوت خودتان وجود ندارد." }, { status: 400 });
      }
      const oneHourAgoIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const recentRow = await env.RADIO_DB.prepare(
        `SELECT COUNT(*) AS cnt FROM growth_referrals WHERE referrer_user_id = ? AND created_at >= ?`
      ).bind(referrer.id, oneHourAgoIso).first<{ cnt: number }>();
      const flagged = Number(recentRow?.cnt || 0) >= 10;
      const status = flagged ? "flagged_fraud" : "registered";
      const fraudReason = flagged ? "تعداد بالای ثبت‌نام در بازه کوتاه — نیازمند بررسی مدیر." : null;
      const points = flagged ? 0 : 15;
      await env.RADIO_DB.prepare(
        `INSERT INTO growth_referrals (id, referrer_user_id, referrer_code, referred_user_id, status, fraud_reason, points_awarded, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(`ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, referrer.id, rawCode, userId, status, fraudReason, points, now).run();
      return Response.json({ ok: true, status, pointsAwarded: points }, { status: 201 });
    }

    if (url.pathname === "/api/admin/growth/dashboard" && request.method === "GET") {
      if (!(await isRequestAdminOrMuseAgent(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const [cmpRes, oppRes, outRes, socRes, refRes, evRes, repRes, usersRes] = await Promise.all([
        env.RADIO_DB.prepare(`SELECT * FROM growth_campaigns ORDER BY created_at DESC LIMIT 80`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM growth_opportunities ORDER BY score DESC LIMIT 100`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM growth_outreach ORDER BY created_at DESC LIMIT 100`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM growth_social_drafts ORDER BY created_at DESC LIMIT 100`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM growth_referrals ORDER BY created_at DESC LIMIT 100`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM growth_events ORDER BY created_at DESC LIMIT 1000`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM growth_reports ORDER BY created_at DESC LIMIT 30`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT id, display_name FROM users LIMIT 500`).all<{ id: string; display_name: string }>(),
      ]);
      const events = evRes.results || [];
      const sourceMap = new Map<string, GrowthAttributionRow>();
      const campaignMap = new Map<string, GrowthAttributionRow>();
      let visits = 0, signups = 0, activations = 0, returns = 0;
      for (const e of events) {
        const t = String(e.event_type);
        if (t === "visit") visits += 1;
        if (t === "signup") signups += 1;
        if (t === "activation") activations += 1;
        if (t === "return") returns += 1;
        const sk = String(e.utm_source || "direct");
        const ck = String(e.utm_campaign || "organic");
        const sr = sourceMap.get(sk) || { key: sk, visits: 0, signups: 0, activations: 0, returns: 0 };
        const cr = campaignMap.get(ck) || { key: ck, visits: 0, signups: 0, activations: 0, returns: 0 };
        if (t === "visit") { sr.visits += 1; cr.visits += 1; }
        if (t === "signup") { sr.signups += 1; cr.signups += 1; }
        if (t === "activation") { sr.activations += 1; cr.activations += 1; }
        if (t === "return") { sr.returns += 1; cr.returns += 1; }
        sourceMap.set(sk, sr);
        campaignMap.set(ck, cr);
      }
      const userMap = new Map((usersRes.results || []).map((u) => [u.id, u.display_name]));
      const refs = (refRes.results || []).map((r) => ({
        id: String(r.id), referrerUserId: String(r.referrer_user_id), referrerCode: String(r.referrer_code),
        referredUserId: String(r.referred_user_id), status: String(r.status), fraudReason: r.fraud_reason ? String(r.fraud_reason) : null,
        pointsAwarded: Number(r.points_awarded || 0), createdAt: String(r.created_at),
      }));
      const ambMap = new Map<string, { totalReferred: number; activatedCount: number; flaggedCount: number; points: number }>();
      for (const r of refs) {
        const c = ambMap.get(r.referrerUserId) || { totalReferred: 0, activatedCount: 0, flaggedCount: 0, points: 0 };
        if (r.status === "flagged_fraud") c.flaggedCount += 1;
        else { c.totalReferred += 1; if (r.status === "activated") c.activatedCount += 1; c.points += r.pointsAwarded; }
        ambMap.set(r.referrerUserId, c);
      }
      const ambassadors = Array.from(ambMap.entries()).map(([uid, v]) => ({
        userId: uid, displayName: userMap.get(uid) || "کاربر نوا", referralCode: deriveReferralCode(uid),
        tierLabel: getAmbassadorTier(v.points), ...v,
      })).sort((a, b) => b.points - a.points);
      const campaigns = (cmpRes.results || []).map((c) => ({
        id: String(c.id), name: String(c.name), channel: String(c.channel), objective: String(c.objective),
        utmCampaign: String(c.utm_campaign), budgetLimitTomans: Number(c.budget_limit_tomans || 0),
        spentTomans: Number(c.spent_tomans || 0), status: String(c.status), approvalRequired: Boolean(c.approval_required),
        notes: String(c.notes || ""), createdAt: String(c.created_at), updatedAt: String(c.updated_at),
      }));
      const opportunities = (oppRes.results || []).map((o) => ({
        id: String(o.id), title: String(o.title), sourceUrl: String(o.source_url), category: String(o.category),
        audienceFit: Number(o.audience_fit || 7), authority: Number(o.authority || 6), costType: String(o.cost_type),
        estimatedReach: Number(o.estimated_reach || 6), score: Number(o.score || 60), tailoredPitch: String(o.tailored_pitch || ""),
        status: String(o.status), resultNote: String(o.result_note || ""), antiSpamChecked: Boolean(o.anti_spam_checked),
        createdAt: String(o.created_at), updatedAt: String(o.updated_at),
      }));
      const outreach = (outRes.results || []).map((o) => ({
        id: String(o.id), name: String(o.name), role: String(o.role), publicContactChannel: String(o.public_contact_channel),
        contactHandleOrUrl: String(o.contact_handle_or_url), audienceNote: String(o.audience_note || ""),
        tailoredMessage: String(o.tailored_message || ""), consentStatus: String(o.consent_status),
        status: String(o.status), followUpDate: o.follow_up_date ? String(o.follow_up_date) : null,
        lastOutcome: String(o.last_outcome || ""), createdAt: String(o.created_at), updatedAt: String(o.updated_at),
      }));
      const socialDrafts = (socRes.results || []).map((d) => {
        let hashtags: string[] = [];
        try { hashtags = JSON.parse(String(d.hashtags_json || "[]")); } catch { hashtags = []; }
        return {
          id: String(d.id), sourceKind: String(d.source_kind), sourceTitle: String(d.source_title), channel: String(d.channel),
          title: String(d.title), caption: String(d.caption), hashtags, thumbnailHint: String(d.thumbnail_hint || ""),
          contentHash: String(d.content_hash), scheduledDate: d.scheduled_date ? String(d.scheduled_date) : null,
          status: String(d.status), duplicateWarning: d.duplicate_warning ? String(d.duplicate_warning) : null, createdAt: String(d.created_at),
        };
      });
      const reports = (repRes.results || []).map((r) => {
        let nextActions: string[] = [];
        let metricsSnapshot = {};
        try { nextActions = JSON.parse(String(r.next_actions_json || "[]")); } catch { nextActions = []; }
        try { metricsSnapshot = JSON.parse(String(r.metrics_snapshot_json || "{}")); } catch { metricsSnapshot = {}; }
        return { id: String(r.id), period: String(r.period), headline: String(r.headline), summary: String(r.summary), nextActions, metricsSnapshot, createdAt: String(r.created_at) };
      });
      return Response.json({
        campaigns, opportunities, outreach, socialDrafts, referrals: refs, ambassadors, reports,
        attributionBySource: Array.from(sourceMap.values()).sort((a, b) => b.visits - a.visits),
        attributionByCampaign: Array.from(campaignMap.values()).sort((a, b) => b.visits - a.visits),
        totals: {
          visits, signups, activations, returns, totalUsers: (usersRes.results || []).length,
          validReferrals: refs.filter((r) => r.status !== "flagged_fraud").length,
          flaggedReferrals: refs.filter((r) => r.status === "flagged_fraud").length,
          totalBudgetTomans: campaigns.reduce((a, c) => a + c.budgetLimitTomans, 0),
          totalSpentTomans: campaigns.reduce((a, c) => a + c.spentTomans, 0),
          opportunitiesCount: opportunities.length,
          opportunitiesPublished: opportunities.filter((o) => o.status === "published" || o.status === "measured").length,
          partneredOutreach: outreach.filter((o) => o.status === "partnered").length,
        },
        integrations: {
          telegram: Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHANNEL_ID),
          youtube: Boolean(env.YOUTUBE_CLIENT_ID && env.YOUTUBE_CLIENT_SECRET && env.YOUTUBE_REFRESH_TOKEN),
          instagram: Boolean(env.INSTAGRAM_ACCESS_TOKEN && env.INSTAGRAM_ACCOUNT_ID),
          gsc: Boolean(env.GSC_SITE_URL && env.GSC_ACCESS_TOKEN),
          gemini: Boolean(env.GEMINI_API_KEY),
        },
      });
    }

    if (url.pathname === "/api/admin/growth/campaigns" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const name = String(body.name || "").trim().slice(0, 120);
      if (!name) return Response.json({ error: "نام کمپین الزامی است." }, { status: 400 });
      const budget = Math.max(0, Math.floor(Number(body.budgetLimitTomans) || 0));
      const now = new Date().toISOString();
      const id = `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await env.RADIO_DB.prepare(
        `INSERT INTO growth_campaigns (id, name, channel, objective, utm_campaign, budget_limit_tomans, spent_tomans, status, approval_required, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`
      ).bind(id, name, String(body.channel || "چندکاناله").slice(0, 60), String(body.objective || "جذب کاربر واقعی").slice(0, 240), sanitizeUtmValue(body.utmCampaign || name, "campaign"), budget, budget > 0 ? "awaiting_approval" : "draft", budget > 0 ? 1 : 0, String(body.notes || "").slice(0, 400), now, now).run();
      if (budget > 0) {
        await env.RADIO_DB.prepare(`INSERT INTO ai_manager_approvals (id, task_id, target_kind, target_id, agent_id, title, summary, payload_preview, access_level, status, created_at) VALUES (?, NULL, 'campaign', ?, 'content', ?, ?, ?, 2, 'pending', ?)`)
          .bind(`aprv-${Date.now()}`, id, `تایید سقف بودجه کمپین: ${name}`, `سقف بودجه: ${budget}`, `کانال: ${String(body.channel || "چندکاناله")}`, now).run();
      }
      return Response.json({ ok: true, id }, { status: 201 });
    }

    const gCmpMatch = url.pathname.match(/^\/api\/admin\/growth\/campaigns\/([^/]+)$/);
    if (gCmpMatch && request.method === "PATCH") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const id = decodeURIComponent(gCmpMatch[1]);
      const body = (await request.json().catch(() => ({}))) as { status?: GrowthCampaignStatus; spentTomans?: number };
      const cur = await env.RADIO_DB.prepare(`SELECT budget_limit_tomans, spent_tomans, status FROM growth_campaigns WHERE id = ?`).bind(id).first<{ budget_limit_tomans: number; spent_tomans: number; status: string }>();
      if (!cur) return Response.json({ error: "کمپین یافت نشد." }, { status: 404 });
      const validCampaignStatuses = new Set(["draft", "awaiting_approval", "approved", "active", "paused", "completed"]);
      if (body.status && !validCampaignStatuses.has(body.status)) {
        return Response.json({ error: "وضعیت کمپین معتبر نیست." }, { status: 400 });
      }
      if (body.status === "active" && cur.status === "awaiting_approval") {
        return Response.json({ error: "کمپین هنوز منتظر تأیید بودجه است و فعال نمی‌شود؛ ابتدا از مرکز تأییدها تصمیم بگیرید." }, { status: 409 });
      }
      const nextSpent = typeof body.spentTomans === "number" ? Math.max(0, Math.floor(body.spentTomans)) : Number(cur.spent_tomans);
      if (Number(cur.budget_limit_tomans) > 0 && nextSpent > Number(cur.budget_limit_tomans)) {
        return Response.json({ error: "هزینه از سقف بودجه تاییدشده بیشتر است." }, { status: 400 });
      }
      await env.RADIO_DB.prepare(`UPDATE growth_campaigns SET status = ?, spent_tomans = ?, updated_at = ? WHERE id = ?`)
        .bind(body.status || cur.status, nextSpent, new Date().toISOString(), id).run();
      return Response.json({ ok: true, notice: "وضعیت/هزینه کمپین فقط ثبت دستی شد؛ تبلیغی اجرا یا هزینه‌ای پرداخت نشد." });
    }

    if (url.pathname === "/api/admin/growth/opportunities" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const title = String(body.title || "").trim().slice(0, 160);
      const rawUrl = String(body.sourceUrl || "").trim();
      if (!title || !/^https?:\/\//i.test(rawUrl)) return Response.json({ error: "عنوان و نشانی معتبر الزامی است." }, { status: 400 });
      const fit = Math.max(1, Math.min(10, Number(body.audienceFit) || 7));
      const auth = Math.max(1, Math.min(10, Number(body.authority) || 6));
      const reach = Math.max(1, Math.min(10, Number(body.estimatedReach) || 6));
      const costType: GrowthCostType = body.costType === "paid" ? "paid" : body.costType === "low_cost" ? "low_cost" : "free";
      const now = new Date().toISOString();
      const id = `opp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await env.RADIO_DB.prepare(
        `INSERT INTO growth_opportunities (id, title, source_url, category, audience_fit, authority, cost_type, estimated_reach, score, status, result_note, anti_spam_checked, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'discovered', ?, 1, ?, ?)`
      ).bind(id, title, rawUrl.slice(0, 300), String(body.category || "blog") as GrowthOpportunityCategory, fit, auth, costType, reach, computeOpportunityScore(fit, auth, costType, reach), String(body.resultNote || "").slice(0, 400), now, now).run();
      return Response.json({ ok: true, id }, { status: 201 });
    }

    const gOppMatch = url.pathname.match(/^\/api\/admin\/growth\/opportunities\/([^/]+)$/);
    if (gOppMatch && request.method === "PATCH") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const id = decodeURIComponent(gOppMatch[1]);
      const body = (await request.json().catch(() => ({}))) as { status?: GrowthOpportunityStatus; resultNote?: string };
      const oppRow = await env.RADIO_DB.prepare(`SELECT id FROM growth_opportunities WHERE id = ?`).bind(id).first();
      if (!oppRow) return Response.json({ error: "فرصت یافت نشد." }, { status: 404 });
      const validOppStatuses = new Set(["discovered", "contacted", "approved", "published", "measured", "declined"]);
      if (body.status && !validOppStatuses.has(body.status)) {
        return Response.json({ error: "وضعیت فرصت معتبر نیست." }, { status: 400 });
      }
      await env.RADIO_DB.prepare(`UPDATE growth_opportunities SET status = COALESCE(?, status), result_note = COALESCE(?, result_note), updated_at = ? WHERE id = ?`)
        .bind(body.status || null, typeof body.resultNote === "string" ? body.resultNote.slice(0, 500) : null, new Date().toISOString(), id).run();
      return Response.json({ ok: true, notice: "وضعیت فرصت فقط ثبت دستی شد؛ تماسی از طرف سیستم گرفته نشد." });
    }

    const gOppPitchMatch = url.pathname.match(/^\/api\/admin\/growth\/opportunities\/([^/]+)\/pitch$/);
    if (gOppPitchMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const id = decodeURIComponent(gOppPitchMatch[1]);
      const opp = await env.RADIO_DB.prepare(`SELECT title, category, result_note FROM growth_opportunities WHERE id = ?`).bind(id).first<{ title: string; category: string; result_note: string }>();
      if (!opp) return Response.json({ error: "فرصت یافت نشد." }, { status: 404 });
      let pitch = `سلام و احترام، وب‌سایت نوا (https://studionava.ir) یک فضای فارسی رایگان برای تمرین آواز، دکلمه، تحلیل صدا و رادیوی آثار برگزیده است. خوشحال می‌شویم در صورت تناسب با مخاطبان «${opp.title}» آن را بررسی و معرفی کنید.`;
      if (env.GEMINI_API_KEY) {
        const aiRes = await callGeminiRest(env.GEMINI_API_KEY, { contents: [{ parts: [{ text: `پیام معرفی کوتاه، محترمانه و بدون اسپم به فارسی برای معرفی نوا (https://studionava.ir) به: ${opp.title}` }] }], generationConfig: { temperature: 0.5 } }, 15000);
        if (aiRes.ok) pitch = aiRes.text.trim().slice(0, 1500);
      }
      await env.RADIO_DB.prepare(`UPDATE growth_opportunities SET tailored_pitch = ?, updated_at = ? WHERE id = ?`).bind(pitch, new Date().toISOString(), id).run();
      return Response.json({ ok: true, tailoredPitch: pitch });
    }

    if (url.pathname === "/api/admin/growth/outreach" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const name = String(body.name || "").trim().slice(0, 120);
      const handle = String(body.contactHandleOrUrl || "").trim().slice(0, 200);
      if (!name || !handle) return Response.json({ error: "نام و راه ارتباطی عمومی الزامی است." }, { status: 400 });
      const now = new Date().toISOString();
      const id = `out-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await env.RADIO_DB.prepare(
        `INSERT INTO growth_outreach (id, name, role, public_contact_channel, contact_handle_or_url, audience_note, consent_status, status, follow_up_date, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', 'identified', ?, ?, ?)`
      ).bind(id, name, String(body.role || "instructor") as OutreachRole, String(body.publicContactChannel || "صفحه رسمی عمومی").slice(0, 80), handle, String(body.audienceNote || "").slice(0, 300), body.followUpDate ? String(body.followUpDate).slice(0, 30) : null, now, now).run();
      return Response.json({ ok: true, id }, { status: 201 });
    }

    const gOutMatch = url.pathname.match(/^\/api\/admin\/growth\/outreach\/([^/]+)$/);
    if (gOutMatch && request.method === "PATCH") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const id = decodeURIComponent(gOutMatch[1]);
      const body = (await request.json().catch(() => ({}))) as { status?: OutreachStatus; consentStatus?: OutreachConsentStatus; lastOutcome?: string };
      const curOut = await env.RADIO_DB.prepare(`SELECT consent_status FROM growth_outreach WHERE id = ?`).bind(id).first<{ consent_status: string }>();
      if (!curOut) return Response.json({ error: "مخاطب یافت نشد." }, { status: 404 });
      const validOutStatuses = new Set(["identified", "drafted", "awaiting_approval", "contacted", "replied", "partnered", "closed"]);
      const validConsentStatuses = new Set(["pending", "opted_in", "declined"]);
      if (body.status && !validOutStatuses.has(body.status)) {
        return Response.json({ error: "وضعیت مخاطب معتبر نیست." }, { status: 400 });
      }
      if (body.consentStatus && !validConsentStatuses.has(body.consentStatus)) {
        return Response.json({ error: "وضعیت رضایت مخاطب معتبر نیست." }, { status: 400 });
      }
      const effectiveConsent = body.consentStatus || curOut.consent_status;
      if (body.status === "contacted" && effectiveConsent === "declined") {
        return Response.json({ error: "به دلیل انصراف مخاطب، تماس مجدد مجاز نیست." }, { status: 400 });
      }
      await env.RADIO_DB.prepare(`UPDATE growth_outreach SET status = COALESCE(?, status), consent_status = COALESCE(?, consent_status), last_outcome = COALESCE(?, last_outcome), updated_at = ? WHERE id = ?`)
        .bind(body.status || null, body.consentStatus || null, typeof body.lastOutcome === "string" ? body.lastOutcome.slice(0, 400) : null, new Date().toISOString(), id).run();
      return Response.json({ ok: true, notice: "وضعیت مخاطب فقط ثبت دستی شد؛ پیامی از طرف سیستم ارسال نشد." });
    }

    const gOutPitchMatch = url.pathname.match(/^\/api\/admin\/growth\/outreach\/([^/]+)\/pitch$/);
    if (gOutPitchMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const id = decodeURIComponent(gOutPitchMatch[1]);
      const c = await env.RADIO_DB.prepare(`SELECT name, role, audience_note FROM growth_outreach WHERE id = ?`).bind(id).first<{ name: string; role: string; audience_note: string }>();
      if (!c) return Response.json({ error: "مخاطب یافت نشد." }, { status: 404 });
      let msg = `سلام ${c.name} عزیز، فعالیت هنری شما ارزشمند است. در وب‌سایت نوا (https://studionava.ir) ابزار رایگان تحلیل صدا و رادیوی معرفی هنرمندان را داریم و خوشحال می‌شویم در صورت تمایل همکاری داشته باشیم.`;
      if (env.GEMINI_API_KEY) {
        const aiRes = await callGeminiRest(env.GEMINI_API_KEY, { contents: [{ parts: [{ text: `پیام همکاری کوتاه، محترمانه و بدون اسپم به فارسی برای ${c.name} (${c.role}) درباره نوا (https://studionava.ir).` }] }], generationConfig: { temperature: 0.5 } }, 15000);
        if (aiRes.ok) msg = aiRes.text.trim().slice(0, 1500);
      }
      await env.RADIO_DB.prepare(`UPDATE growth_outreach SET tailored_message = ?, status = 'awaiting_approval', updated_at = ? WHERE id = ?`).bind(msg, new Date().toISOString(), id).run();
      return Response.json({ ok: true, tailoredMessage: msg });
    }

    if (url.pathname === "/api/admin/growth/social-drafts" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const sourceTitle = String(body.sourceTitle || "").trim().slice(0, 140);
      if (!sourceTitle) return Response.json({ error: "عنوان منبع الزامی است." }, { status: 400 });
      const channel: GrowthSocialChannel = body.channel === "youtube" ? "youtube" : body.channel === "telegram" ? "telegram" : "instagram";
      const caption =
        channel === "instagram"
          ? `${sourceTitle}\n\nصفحه رسمی اینستاگرام نوا: @${OFFICIAL_INSTAGRAM_HANDLE}\n${OFFICIAL_INSTAGRAM_URL}\nوب‌سایت نوا: https://studionava.ir`
          : `${sourceTitle}\n\nهمین حالا در وب‌سایت نوا تجربه کنید: https://studionava.ir`;
      const hash = computeContentHash(`${channel}|${sourceTitle}|${caption}`);
      const dup = await env.RADIO_DB.prepare(`SELECT id FROM growth_social_drafts WHERE content_hash = ? LIMIT 1`).bind(hash).first();
      const now = new Date().toISOString();
      const id = `soc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const hashtags = ["نوا", "موسیقی_فارسی", "آواز", ...(channel === "instagram" ? [OFFICIAL_INSTAGRAM_HANDLE] : [])];
      await env.RADIO_DB.prepare(
        `INSERT INTO growth_social_drafts (id, source_kind, source_title, channel, title, caption, hashtags_json, thumbnail_hint, content_hash, scheduled_date, status, duplicate_warning, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'awaiting_approval', ?, ?)`
      ).bind(id, String(body.sourceKind || "site"), sourceTitle, channel, sourceTitle, caption, JSON.stringify(hashtags), `کاور بنفش و صورتی: ${sourceTitle}`, hash, body.scheduledDate ? String(body.scheduledDate).slice(0, 30) : null, dup ? "محتوای مشابهی قبلاً ثبت شده است." : null, now).run();
      await env.RADIO_DB.prepare(
        `INSERT INTO ai_manager_approvals (id, task_id, target_kind, target_id, agent_id, title, summary, payload_preview, access_level, status, created_at)
         VALUES (?, NULL, 'social_draft', ?, ?, ?, ?, ?, 2, 'pending', ?)`
      ).bind(
        `aprv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        id,
        channel,
        `تایید انتشار محتوای ${channel === "instagram" ? "اینستاگرام" : channel === "youtube" ? "یوتوب" : "تلگرام"}: ${sourceTitle}`,
        caption.slice(0, 160),
        `${caption}\n\nهشتگ‌ها: ${hashtags.map((h) => "#" + h).join(" ")}`,
        now
      ).run();
      return Response.json({ ok: true, id }, { status: 201 });
    }

    if (url.pathname === "/api/admin/growth/reports/generate" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as { period?: string };
      const period = body.period === "daily" ? "daily" : "weekly";
      const sinceIso = new Date(Date.now() - (period === "daily" ? 86400000 : 7 * 86400000)).toISOString();
      const [evRes, refCnt, oppCnt, outCnt] = await Promise.all([
        env.RADIO_DB.prepare(`SELECT event_type FROM growth_events WHERE created_at >= ?`).bind(sinceIso).all<{ event_type: string }>(),
        env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM growth_referrals WHERE status != 'flagged_fraud' AND created_at >= ?`).bind(sinceIso).first<{ cnt: number }>(),
        env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM growth_opportunities WHERE status IN ('published','measured')`).first<{ cnt: number }>(),
        env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM growth_outreach WHERE status = 'partnered'`).first<{ cnt: number }>(),
      ]);
      const evs = evRes.results || [];
      const snap = {
        visits: evs.filter((e) => e.event_type === "visit").length,
        signups: evs.filter((e) => e.event_type === "signup").length,
        activations: evs.filter((e) => e.event_type === "activation").length,
        returns: evs.filter((e) => e.event_type === "return").length,
        validReferrals: Number(refCnt?.cnt || 0),
        opportunitiesPublished: Number(oppCnt?.cnt || 0),
        partneredOutreach: Number(outCnt?.cnt || 0),
      };
      const id = `rep-${Date.now()}`;
      const headline = period === "daily" ? "گزارش رشد روزانه نوا" : "گزارش رشد هفتگی نوا";
      const summary = `داده‌های واقعی ثبت‌شده: ${snap.visits} بازدید، ${snap.signups} ثبت‌نام، ${snap.activations} فعال‌سازی، ${snap.validReferrals} دعوت معتبر، ${snap.opportunitiesPublished} انتشار معرفی و ${snap.partneredOutreach} همکاری فعال.`;
      await env.RADIO_DB.prepare(`INSERT INTO growth_reports (id, period, headline, summary, next_actions_json, metrics_snapshot_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .bind(id, period, headline, summary, JSON.stringify(["انتشار لینک دارای شناسه منبع در کانال‌های فعال نوا", "بررسی فرصت‌های معرفی با امتیاز بالاتر از ۷۵", "یادآوری لینک دعوت به کاربران فعال"]), JSON.stringify(snap), new Date().toISOString()).run();
      return Response.json({ ok: true, id }, { status: 201 });
    }

    // =======================================================================
    // NAVA VOICE COMMANDER — D1 Sessions, STT/TTS Proxy & Confirmation Gate
    // =======================================================================
    const voiceProviders: VoiceProvidersStatus = {
      geminiStt: Boolean(env.GEMINI_API_KEY),
      geminiTts: Boolean(env.GEMINI_API_KEY),
      geminiOrchestrator: Boolean(env.GEMINI_API_KEY),
      browserFallback: true,
    };
    const parseVoiceRow = (row: Record<string, unknown>): VoiceSessionRecord => {
      let turns: VoiceTurnRecord[] = [];
      let pendingConfirmations: VoicePendingConfirmation[] = [];
      try { turns = JSON.parse(String(row.turns_json || "[]")); } catch { turns = []; }
      try { pendingConfirmations = JSON.parse(String(row.confirmations_json || "[]")); } catch { pendingConfirmations = []; }
      return {
        id: String(row.id),
        title: String(row.title),
        language: (row.language === "en-US" ? "en-US" : "fa-IR") as VoiceLanguage,
        contextSummary: String(row.context_summary || ""),
        activeDomain: row.active_domain ? (String(row.active_domain) as VoiceDomainId) : null,
        referencedTaskId: row.referenced_task_id ? String(row.referenced_task_id) : null,
        turns,
        pendingConfirmations,
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
      };
    };

    if (url.pathname === "/api/admin/voice-commander/sessions" && request.method === "GET") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const q = (url.searchParams.get("q") || "").trim().toLowerCase();
      const rows = await env.RADIO_DB.prepare(`SELECT * FROM voice_sessions ORDER BY updated_at DESC LIMIT 60`).all<Record<string, unknown>>();
      const all = (rows.results || []).map(parseVoiceRow);
      const filtered = q
        ? all.filter((s) => s.title.toLowerCase().includes(q) || s.contextSummary.toLowerCase().includes(q) || s.turns.some((t) => t.text.toLowerCase().includes(q)))
        : all;
      const pendingConfirmations = all.flatMap((s) => s.pendingConfirmations.filter((c) => c.status === "pending"));
      return Response.json({ sessions: filtered, pendingConfirmations, providers: voiceProviders });
    }

    if (url.pathname === "/api/admin/voice-commander/sessions" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as { title?: string; language?: string; continueTaskId?: string };
      const now = new Date().toISOString();
      const id = `vs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const session: VoiceSessionRecord = {
        id,
        title: String(body.title || "جلسه مکالمه صوتی جدید").slice(0, 80),
        language: body.language === "en-US" ? "en-US" : "fa-IR",
        contextSummary: body.continueTaskId ? `ادامه وظیفه ${body.continueTaskId}` : "",
        activeDomain: null,
        referencedTaskId: body.continueTaskId || null,
        turns: [],
        pendingConfirmations: [],
        createdAt: now,
        updatedAt: now,
      };
      await env.RADIO_DB.prepare(
        `INSERT INTO voice_sessions (id, title, language, context_summary, active_domain, referenced_task_id, turns_json, confirmations_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, '[]', '[]', ?, ?)`
      ).bind(session.id, session.title, session.language, session.contextSummary, null, session.referencedTaskId, now, now).run();
      return Response.json({ session, providers: voiceProviders }, { status: 201 });
    }

    if (url.pathname === "/api/admin/voice-commander/sessions" && request.method === "DELETE") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      await env.RADIO_DB.prepare(`DELETE FROM voice_sessions`).run();
      return Response.json({ ok: true });
    }

    const vcDelMatch = url.pathname.match(/^\/api\/admin\/voice-commander\/sessions\/([^/]+)$/);
    if (vcDelMatch && request.method === "DELETE") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      await env.RADIO_DB.prepare(`DELETE FROM voice_sessions WHERE id = ?`).bind(decodeURIComponent(vcDelMatch[1])).run();
      return Response.json({ ok: true });
    }

    if (url.pathname === "/api/admin/voice-commander/transcribe" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.GEMINI_API_KEY) {
        return Response.json({ error: "سرویس تبدیل گفتار به متن سمت سرور فعال نیست؛ از حالت مرورگر استفاده کنید.", code: "KEY_MISSING" }, { status: 503 });
      }
      const body = (await request.json().catch(() => ({}))) as { base64Audio?: string; mimeType?: string; language?: string };
      const rawBase64 = String(body.base64Audio || "").trim();
      if (!rawBase64 || rawBase64.length < 100 || rawBase64.length > 10_500_000) {
        return Response.json({ error: "فایل صوتی معتبر نیست یا حجم آن بیش از حد مجاز است." }, { status: 400 });
      }
      const mimeType = String(body.mimeType || "audio/webm").split(";")[0].trim();
      const prompt = body.language === "en-US"
        ? "Transcribe this spoken admin command accurately. Output only the words."
        : "این فرمان صوتی فارسی را دقیقاً و فقط به متن فارسی پیاده‌سازی کن.";
      const aiRes = await callGeminiRest(
        env.GEMINI_API_KEY,
        { contents: [{ parts: [{ inline_data: { mime_type: mimeType, data: rawBase64 } }, { text: prompt }] }], generationConfig: { temperature: 0.1 } },
        20000
      );
      if (!aiRes.ok) return Response.json({ error: "خطا در تشخیص گفتار سرور." }, { status: 502 });
      return Response.json({ transcript: aiRes.text.trim(), provider: "gemini-rest" });
    }

    if (url.pathname === "/api/admin/voice-commander/synthesize" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.GEMINI_API_KEY) {
        return Response.json({ error: "سرویس صدای سرور متصل نیست؛ از صدای مرورگر استفاده می‌شود.", code: "KEY_MISSING" }, { status: 503 });
      }
      const body = (await request.json().catch(() => ({}))) as { text?: string; voiceName?: VoiceAssistantName; language?: string };
      const text = String(body.text || "").trim().slice(0, 1200);
      if (!text) return Response.json({ error: "متن خالی است." }, { status: 400 });
      try {
        const ttsRes = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY,
            "User-Agent": "aistudio-build",
          },
          body: JSON.stringify({
            model: "gemini-3.8-flash-lite-tts",
            input: [{ type: "text", text }],
            response_format: { type: "audio" },
            generation_config: {
              speech_config: [{ language: body.language === "en-US" ? "en-US" : "fa-IR", voice: body.voiceName || "Kore" }],
            },
            store: false,
          }),
        });
        if (!ttsRes.ok) return Response.json({ error: "سرویس صدای سرور پاسخ نداد." }, { status: 502 });
        const ttsJson = (await ttsRes.json()) as { output_audio?: { data?: string; mime_type?: string } };
        if (!ttsJson.output_audio?.data) return Response.json({ error: "خروجی صوتی دریافت نشد." }, { status: 502 });
        return Response.json({ audioBase64: ttsJson.output_audio.data, mimeType: ttsJson.output_audio.mime_type || "audio/wav", provider: "gemini-3.8-flash-lite-tts" });
      } catch {
        return Response.json({ error: "خطا در تولید پاسخ صوتی." }, { status: 502 });
      }
    }

    if (url.pathname === "/api/admin/voice-commander/command" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as { text?: string; sessionId?: string; language?: string; detailLevel?: string };
      const text = String(body.text || "").trim().slice(0, 1500);
      if (!text) return Response.json({ error: "متن دستور خالی است." }, { status: 400 });
      const now = new Date().toISOString();

      let session: VoiceSessionRecord | null = null;
      if (body.sessionId) {
        const existing = await env.RADIO_DB.prepare(`SELECT * FROM voice_sessions WHERE id = ?`).bind(body.sessionId).first<Record<string, unknown>>();
        if (existing) session = parseVoiceRow(existing);
      }
      if (!session) {
        session = {
          id: `vs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: text.slice(0, 56),
          language: body.language === "en-US" ? "en-US" : "fa-IR",
          contextSummary: "",
          activeDomain: null,
          referencedTaskId: null,
          turns: [],
          pendingConfirmations: [],
          createdAt: now,
          updatedAt: now,
        };
      }

      const adminTurn: VoiceTurnRecord = {
        id: `vt-${Date.now()}-a`,
        role: "admin",
        text,
        spokenSummary: "",
        state: "analyzing",
        domains: buildVoiceFallbackDomains(text),
        createdTaskIds: [],
        actionType: "clarify",
        confirmationId: null,
        createdAt: now,
      };
      session.turns.push(adminTurn);

      const sensitive = detectSensitiveVoiceIntent(text);
      if (sensitive) {
        const confId = `vc-${Date.now()}`;
        const conf: VoicePendingConfirmation = {
          id: confId,
          sessionId: session.id,
          kind: sensitive.kind,
          title: sensitive.title,
          summary: sensitive.summary,
          accessLevel: sensitive.accessLevel,
          payload: { commandText: text, domains: adminTurn.domains, budgetLimitTomans: sensitive.detectedBudgetTomans || 0 },
          status: "pending",
          approvalId: null,
          createdAt: now,
          decidedAt: null,
        };
        session.pendingConfirmations.unshift(conf);
        const replyText = `${sensitive.title} شناسایی شد. ${sensitive.summary} لطفاً داخل همین پنل تأیید یا لغو کنید.`;
        session.turns.push({
          id: `vt-${Date.now()}-m`,
          role: "manager",
          text: replyText,
          spokenSummary: replyText,
          state: "attention",
          domains: adminTurn.domains,
          createdTaskIds: [],
          actionType: "sensitive_confirmation",
          confirmationId: confId,
          createdAt: now,
        });
        session.updatedAt = now;
        await env.RADIO_DB.prepare(
          `INSERT OR REPLACE INTO voice_sessions (id, title, language, context_summary, active_domain, referenced_task_id, turns_json, confirmations_json, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(session.id, session.title, session.language, session.contextSummary, adminTurn.domains[0] || null, session.referencedTaskId, JSON.stringify(session.turns.slice(-60)), JSON.stringify(session.pendingConfirmations.slice(0, 30)), session.createdAt, now).run();
        return Response.json({ session, replyText, spokenSummary: replyText, state: "attention" as VoiceCommanderState, actionType: "sensitive_confirmation" as VoiceActionType, domains: adminTurn.domains, createdTaskIds: [], cancelledTaskIds: [], pendingConfirmation: conf, providers: voiceProviders });
      }

      const [uCnt, vCnt, tCnt, aCnt, oCnt] = await Promise.all([
        env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM users`).first<{ cnt: number }>(),
        env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM growth_events WHERE event_type = 'visit'`).first<{ cnt: number }>(),
        env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM ai_manager_tasks WHERE status = 'queued'`).first<{ cnt: number }>(),
        env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM ai_manager_approvals WHERE status = 'pending'`).first<{ cnt: number }>(),
        env.RADIO_DB.prepare(`SELECT COUNT(*) AS cnt FROM growth_opportunities`).first<{ cnt: number }>(),
      ]);
      const domains = adminTurn.domains;
      const isReport = /(وضعیت|گزارش|بازدید|آمار|عملکرد|بررسی کن|چطوره|سئو)/.test(text);
      const createdTaskIds: string[] = [];
      let replyText = "";
      let spokenSummary = "";
      let actionType: VoiceActionType = isReport ? "status_report" : "create_tasks";
      if (isReport) {
        replyText = `گزارش واقعی فعلی نوا: ${Number(uCnt?.cnt || 0)} کاربر ثبت‌نام‌شده، ${Number(vCnt?.cnt || 0)} بازدید ثبت‌شده، ${Number(tCnt?.cnt || 0)} وظیفه در صف، ${Number(aCnt?.cnt || 0)} درخواست منتظر تأیید و ${Number(oCnt?.cnt || 0)} فرصت معرفی ثبت شده است.`;
        spokenSummary = replyText;
      } else {
        for (const d of domains.slice(0, 3)) {
          const meta = VOICE_DOMAIN_META[d] || VOICE_DOMAIN_META.content;
          const tid = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          await env.RADIO_DB.prepare(
            `INSERT INTO ai_manager_tasks (id, agent_id, title, instruction, source_command, idempotency_key, access_level, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', ?, ?)`
          ).bind(tid, meta.agentId, `${meta.label}: ${text.slice(0, 64)}`, text, `[فرمان صوتی] ${text}`, `voice-${tid}`, meta.agentId === "youtube" || meta.agentId === "instagram" || meta.agentId === "telegram" ? 2 : 1, now, now).run();
          createdTaskIds.push(tid);
        }
        replyText = `دستور شما به ${createdTaskIds.length} وظیفه در صف مرکزی مدیر هوشمند واگذار شد.`;
        spokenSummary = replyText;
      }
      session.turns.push({
        id: `vt-${Date.now()}-m`,
        role: "manager",
        text: replyText,
        spokenSummary,
        state: "completed",
        domains,
        createdTaskIds,
        actionType,
        confirmationId: null,
        createdAt: now,
      });
      session.contextSummary = `آخرین دستور: ${text.slice(0, 180)}`;
      session.activeDomain = domains[0] || null;
      session.updatedAt = now;
      await env.RADIO_DB.prepare(
        `INSERT OR REPLACE INTO voice_sessions (id, title, language, context_summary, active_domain, referenced_task_id, turns_json, confirmations_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(session.id, session.title, session.language, session.contextSummary, session.activeDomain, session.referencedTaskId, JSON.stringify(session.turns.slice(-60)), JSON.stringify(session.pendingConfirmations.slice(0, 30)), session.createdAt, now).run();
      return Response.json({ session, replyText, spokenSummary, state: "completed" as VoiceCommanderState, actionType, domains, createdTaskIds, cancelledTaskIds: [], pendingConfirmation: null, providers: voiceProviders });
    }

    const vcDecideMatch = url.pathname.match(/^\/api\/admin\/voice-commander\/confirmations\/([^/]+)\/decide$/);
    if (vcDecideMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const confId = decodeURIComponent(vcDecideMatch[1]);
      const body = (await request.json().catch(() => ({}))) as { decision?: string; specialAck?: boolean };
      if (body.decision !== "confirm" && body.decision !== "cancel") {
        return Response.json({ error: "تصمیم باید confirm یا cancel باشد." }, { status: 400 });
      }
      const rows = await env.RADIO_DB.prepare(`SELECT * FROM voice_sessions ORDER BY updated_at DESC LIMIT 60`).all<Record<string, unknown>>();
      const sessions = (rows.results || []).map(parseVoiceRow);
      let found: VoiceSessionRecord | undefined;
      let conf: VoicePendingConfirmation | undefined;
      for (const sess of sessions) {
        const hit = sess.pendingConfirmations.find((c) => c.id === confId);
        if (hit) { found = sess; conf = hit; break; }
      }
      if (!found || !conf) return Response.json({ error: "درخواست تأیید یافت نشد." }, { status: 404 });
      if (conf.status !== "pending") return Response.json({ error: "قبلاً تعیین تکلیف شده است." }, { status: 409 });
      if (body.decision === "confirm" && conf.accessLevel === 3 && !body.specialAck) {
        return Response.json({ error: "برای عملیات سطح ۳، تأیید صریح ویژه الزامی است." }, { status: 400 });
      }
      const now = new Date().toISOString();
      conf.status = body.decision === "confirm" ? "confirmed" : "cancelled";
      conf.decidedAt = now;

      if (conf.approvalId) {
        await env.RADIO_DB.prepare(
          `UPDATE ai_manager_approvals SET status = ?, decision_note = ?, decided_at = ? WHERE id = ? AND status = 'pending'`
        ).bind(
          body.decision === "confirm" ? "approved" : "rejected",
          body.decision === "confirm" ? "تأیید صریح داخل پنل فرمانده صوتی" : "لغو توسط مدیر",
          now,
          conf.approvalId
        ).run();
      }

      const createdTaskIds: string[] = [];
      let createdCampaignId: string | null = null;
      let replyText = "درخواست لغو شد و هیچ تغییری اعمال نشد.";
      if (body.decision === "confirm") {
        const cmdText = String(conf.payload?.commandText || conf.title);
        if (conf.kind === "financial_budget") {
          const budget = Math.max(0, Math.floor(Number(conf.payload?.budgetLimitTomans) || 0));
          createdCampaignId = `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          await env.RADIO_DB.prepare(
            `INSERT INTO growth_campaigns (id, name, channel, objective, utm_campaign, budget_limit_tomans, spent_tomans, status, approval_required, notes, created_at, updated_at)
             VALUES (?, ?, 'چندکاناله', 'ایجادشده با تأیید صریح مدیر در فرمانده صوتی', ?, ?, 0, 'approved', 1, 'بودجه تأیید شده؛ تبلیغی اجرا نشده است.', ?, ?)`
          ).bind(createdCampaignId, cmdText.slice(0, 80), sanitizeUtmValue(cmdText.slice(0, 32), "voice-campaign"), budget, now, now).run();
          replyText = "کمپین با سقف بودجه تأییدشده ثبت شد؛ اما هیچ تبلیغی اجرا و هیچ هزینه‌ای پرداخت نشد. اجرای تبلیغ قدم بعدیِ دستی/Muse است.";
        } else if (conf.kind === "permanent_delete") {
          replyText = "فقط تأیید شما ثبت شد و هیچ داده‌ای حذف نشد؛ چون رکورد دقیق حذف در این دستور مشخص نیست. حذف را از بخش مربوط به همان رکورد انجام دهید.";
        } else {
          const domains = Array.isArray(conf.payload?.domains) ? (conf.payload.domains as VoiceDomainId[]) : ["content"];
          const meta = VOICE_DOMAIN_META[domains[0]] || VOICE_DOMAIN_META.content;
          const tid = `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          await env.RADIO_DB.prepare(
            `INSERT INTO ai_manager_tasks (id, agent_id, title, instruction, source_command, idempotency_key, access_level, status, output_summary, approval_id, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', 'تأیید صریح داخل پنل ثبت شد؛ هنوز اجرا یا منتشر نشده است.', ?, ?, ?)`
          ).bind(tid, meta.agentId, `[تأییدشده] ${conf.title}`, cmdText, `[فرمان صوتی تأییدشده] ${cmdText}`, `vconf-${conf.id}`, conf.accessLevel, conf.approvalId || null, now, now).run();
          createdTaskIds.push(tid);
          replyText =
            conf.kind === "public_publish"
              ? "تأیید ثبت و یک وظیفه در صف مدیر هوشمند ساخته شد؛ اما هنوز چیزی منتشر نشد. قدم بعدی: وظیفه را از «مدیریت وظایف» اجرا کنید و خروجی را در مرکز تأییدها تأیید کنید تا انتشار واقعی انجام شود."
              : "تأیید ثبت و یک وظیفه در صف مدیر هوشمند ساخته شد؛ هنوز اجرا نشده است. قدم بعدی: اجرا از «مدیریت وظایف».";
        }
      }

      found.turns.push({
        id: `vt-${Date.now()}-c`,
        role: "manager",
        text: replyText,
        spokenSummary: replyText,
        state: "ready",
        domains: [],
        createdTaskIds,
        actionType: "sensitive_confirmation",
        confirmationId: confId,
        createdAt: now,
      });
      found.updatedAt = now;
      await env.RADIO_DB.prepare(`UPDATE voice_sessions SET turns_json = ?, confirmations_json = ?, updated_at = ? WHERE id = ?`)
        .bind(JSON.stringify(found.turns.slice(-60)), JSON.stringify(found.pendingConfirmations), now, found.id).run();
      await writeWorkerAiLog(
        env.RADIO_DB,
        "admin",
        "system",
        body.decision === "confirm" ? "تأیید عملیات حساس صوتی" : "لغو عملیات حساس صوتی",
        conf.accessLevel,
        body.decision === "confirm" ? "warning" : "info",
        `${conf.title} | ${replyText}`
      );
      return Response.json({ ok: true, session: found, confirmation: conf, replyText, createdTaskIds, createdCampaignId, executed: false });
    }

    const episodeMatch = request.method === "GET" ? url.pathname.match(/^\/radio\/episode\/([^/]+)\/?$/) : null;
    if (episodeMatch) {
      const episodeId = decodeURIComponent(episodeMatch[1]);
      let episode: Record<string, unknown> | null = null;
      if (env.RADIO_DB) {
        await ensureRadioSchema(env.RADIO_DB);
        episode = await env.RADIO_DB.prepare(
          `SELECT id, title, summary, description, transcript, host_name, category_label,
                  duration_seconds, mime_type, storage_type, published_at, updated_at
           FROM radio_episodes WHERE id = ? AND status = 'published'`
        )
          .bind(episodeId)
          .first<Record<string, unknown>>();
      }
      if (!episode) {
        return new Response("قسمت رادیویی یافت نشد.", {
          status: 404,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
      const assetResponse = await env.ASSETS.fetch(new Request(`${url.origin}/`, { headers: request.headers }));
      const contentType = assetResponse.headers.get("content-type") || "";
      if (assetResponse.ok && contentType.includes("text/html")) {
        const html = await assetResponse.text();
        const related = await loadSeoEpisodeLinks(env, 6, String(episode.id), String(episode.category_label || ""));
        const ext = String(episode.mime_type || "").includes("wav") ? "wav" : String(episode.mime_type || "").includes("webm") ? "webm" : "mp3";
        return new Response(
          injectEpisodeSeo(html, url.origin, {
            id: String(episode.id),
            title: String(episode.title),
            summary: String(episode.summary || ""),
            description: String(episode.description || ""),
            transcript: String(episode.transcript || ""),
            hostName: String(episode.host_name || ""),
            categoryLabel: String(episode.category_label || ""),
            durationSeconds: Number(episode.duration_seconds || 0),
            publishedAt: String(episode.published_at || ""),
            updatedAt: String(episode.updated_at || ""),
            audioUrl:
              String(episode.storage_type || "none") !== "none"
                ? `/api/radio2/audio/${encodeURIComponent(String(episode.id))}.${ext}`
                : undefined,
            audioMimeType: String(episode.mime_type || ""),
            related,
            indexable: isEpisodeIndexable({
              hasAudio: String(episode.storage_type || "none") !== "none",
              transcriptChars: String(episode.transcript || "").trim().length,
              title: String(episode.title || ""),
            }),
          }),
          {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" },
          }
        );
      }
      return assetResponse;
    }

    const isPageRequest = request.method === "GET" || request.method === "HEAD";
    if (isPageRequest) {
      const slashless = canonicalAppPath(url.pathname);
      if (slashless) {
        return Response.redirect(`${url.origin}${slashless}${url.search}`, 301);
      }
    }

    const seoRoute = request.method === "GET" ? seoRouteFor(url.pathname) : undefined;
    if (seoRoute) {
      const assetResponse = await env.ASSETS.fetch(request);
      const contentType = assetResponse.headers.get("content-type") || "";
      if (assetResponse.ok && contentType.includes("text/html")) {
        const html = await assetResponse.text();
        const episodes = await loadSeoEpisodeLinks(env, 60);
        return new Response(injectRouteSeo(html, url.origin, seoRoute, episodes), {
          status: assetResponse.status,
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" },
        });
      }
      return assetResponse;
    }

    // =======================================================================
    // NAVA RADIO INTELLIGENCE — D1 Mirrored Endpoints
    // =======================================================================
    const parseJsonArr = (v: unknown): string[] => {
      try {
        const parsed = JSON.parse(String(v || "[]"));
        return Array.isArray(parsed) ? parsed.map(String) : [];
      } catch {
        return [];
      }
    };

    if (url.pathname === "/api/admin/radio-intel/dashboard" && request.method === "GET") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const [sourcesR, contentR, licensesR, speakersR, scriptsR, qcR, progR, phR, aprvR, epsR] = await Promise.all([
        env.RADIO_DB.prepare(`SELECT * FROM radio_sources ORDER BY created_at DESC`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM radio_content ORDER BY created_at DESC LIMIT 120`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM radio_licenses ORDER BY created_at DESC LIMIT 120`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM radio_speakers ORDER BY created_at ASC`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM radio_scripts ORDER BY created_at DESC LIMIT 100`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM radio_quality_checks ORDER BY checked_at DESC LIMIT 100`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM radio_programs ORDER BY day_of_week ASC, start_minute ASC LIMIT 120`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM radio_intel_play_history ORDER BY played_at DESC LIMIT 100`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM radio_approvals ORDER BY created_at DESC LIMIT 120`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM radio_episodes ORDER BY created_at DESC LIMIT 100`).all<Record<string, unknown>>(),
      ]);
      return Response.json({
        sources: (sourcesR.results || []).map((r) => ({
          id: String(r.id), name: String(r.name), url: String(r.url), kind: String(r.kind),
          description: String(r.description || ""), requiresPerFileCheck: Boolean(r.requires_per_file_check),
          verifiedStatus: String(r.verified_status || "cataloged"), notes: String(r.notes || ""),
          lastCheckedAt: r.last_checked_at ? String(r.last_checked_at) : null, createdAt: String(r.created_at),
        })),
        content: (contentR.results || []).map((r) => ({
          id: String(r.id), sourceId: r.source_id ? String(r.source_id) : null, licenseId: r.license_id ? String(r.license_id) : null,
          title: String(r.title), kind: String(r.kind), topic: String(r.topic || ""), creatorName: String(r.creator_name || ""),
          contactPageUrl: String(r.contact_page_url || ""), audioUrl: r.audio_url ? String(r.audio_url) : null,
          processedAudioUrl: r.processed_audio_url ? String(r.processed_audio_url) : null, mimeType: String(r.mime_type || "audio/wav"),
          durationSeconds: Number(r.duration_seconds || 0), summary: String(r.summary || ""), sourcesCited: parseJsonArr(r.sources_cited_json),
          isTeacherSubmission: Boolean(r.is_teacher_submission), permissionRequested: Boolean(r.permission_requested),
          permissionGranted: Boolean(r.permission_granted), permissionNote: String(r.permission_note || ""),
          qualityStatus: String(r.quality_status || "unchecked"), status: String(r.status || "review_required"),
          createdAt: String(r.created_at), updatedAt: String(r.updated_at),
        })),
        licenses: (licensesR.results || []).map((r) => ({
          id: String(r.id), contentId: r.content_id ? String(r.content_id) : null, workTitle: String(r.work_title),
          composer: String(r.composer || ""), lyricist: String(r.lyricist || ""), performer: String(r.performer || ""),
          releaseYear: String(r.release_year || ""), recordingYear: String(r.recording_year || ""), rightsHolder: String(r.rights_holder || ""),
          licenseType: String(r.license_type || "unknown"), compositionRights: String(r.composition_rights || "unknown"),
          lyricsRights: String(r.lyrics_rights || "unknown"), performanceRights: String(r.performance_rights || "unknown"),
          recordingRights: String(r.recording_rights || "unknown"), publicDomainWork: Boolean(r.public_domain_work),
          publicDomainRecording: Boolean(r.public_domain_recording), streamingAllowed: Boolean(r.streaming_allowed),
          commercialUseAllowed: Boolean(r.commercial_use_allowed), editingAllowed: Boolean(r.editing_allowed),
          podcastAllowed: Boolean(r.podcast_allowed), attributionRequired: Boolean(r.attribution_required),
          attributionText: String(r.attribution_text || ""), sourceUrl: String(r.source_url || ""),
          geoRestrictions: String(r.geo_restrictions || ""), expiresAt: r.expires_at ? String(r.expires_at) : null,
          permissionDocumented: Boolean(r.permission_documented), permissionGrantedAt: r.permission_granted_at ? String(r.permission_granted_at) : null,
          permissionNotes: String(r.permission_notes || ""), complianceStatus: String(r.compliance_status || "blocked"),
          complianceWarnings: parseJsonArr(r.compliance_warnings_json), complianceBlockers: parseJsonArr(r.compliance_blockers_json),
          createdAt: String(r.created_at), updatedAt: String(r.updated_at),
        })),
        speakers: (speakersR.results || []).map((r) => ({
          id: String(r.id), name: String(r.name), roleTitle: String(r.role_title || ""), tone: String(r.tone || ""),
          geminiVoice: String(r.gemini_voice || "Kore"), bio: String(r.bio || ""), isFictionalAiPersona: Boolean(r.is_fictional_ai_persona),
          createdAt: String(r.created_at),
        })),
        scripts: (scriptsR.results || []).map((r) => ({
          id: String(r.id), mode: String(r.mode), topicId: String(r.topic_id), formatId: String(r.format_id),
          title: String(r.title), speakers: parseJsonArr(r.speakers_json), outline: String(r.outline || ""),
          scriptText: String(r.script_text || ""), researchNotes: String(r.research_notes || ""),
          sourcesCited: parseJsonArr(r.sources_cited_json), uncertainClaims: parseJsonArr(r.uncertain_claims_json),
          coverPrompt: String(r.cover_prompt || ""), description: String(r.description || ""),
          audioUrl: r.audio_url ? String(r.audio_url) : null, durationSeconds: Number(r.duration_seconds || 0),
          qualityCheckId: r.quality_check_id ? String(r.quality_check_id) : null, approvalId: r.approval_id ? String(r.approval_id) : null,
          status: String(r.status || "script_ready"), createdAt: String(r.created_at), updatedAt: String(r.updated_at),
        })),
        qualityChecks: (qcR.results || []).map((r) => ({
          id: String(r.id), targetType: String(r.target_type), targetId: String(r.target_id), targetTitle: String(r.target_title),
          presetId: String(r.preset_id), durationSeconds: Number(r.duration_seconds || 0), sampleRate: Number(r.sample_rate || 0),
          channels: Number(r.channels || 0), rmsDb: Number(r.rms_db || -96), peakDb: Number(r.peak_db || -96),
          noiseFloorDb: Number(r.noise_floor_db || -96), estimatedSnrDb: Number(r.estimated_snr_db || 0),
          clippingRatioPct: Number(r.clipping_ratio_pct || 0), silenceRatioPct: Number(r.silence_ratio_pct || 100),
          passed: Boolean(r.passed), issues: parseJsonArr(r.issues_json), recommendations: parseJsonArr(r.recommendations_json),
          checkedAt: String(r.checked_at),
        })),
        programs: (progR.results || []).map((r) => ({
          id: String(r.id), title: String(r.title), planKind: String(r.plan_kind), daypart: String(r.daypart),
          dayOfWeek: Number(r.day_of_week || 0), startMinute: Number(r.start_minute || 0), durationMinutes: Number(r.duration_minutes || 30),
          contentKind: String(r.content_kind), itemRefId: r.item_ref_id ? String(r.item_ref_id) : null, itemTitle: String(r.item_title),
          isFallback: Boolean(r.is_fallback), licenseVerified: Boolean(r.license_verified), qualityVerified: Boolean(r.quality_verified),
          createdAt: String(r.created_at),
        })),
        playHistory: (phR.results || []).map((r) => ({
          id: String(r.id), itemRefId: String(r.item_ref_id), itemTitle: String(r.item_title),
          contentKind: String(r.content_kind), playedAt: String(r.played_at), durationSeconds: Number(r.duration_seconds || 0),
        })),
        approvals: (aprvR.results || []).map((r) => ({
          id: String(r.id), targetType: String(r.target_type), targetId: String(r.target_id), title: String(r.title),
          summary: String(r.summary || ""), licenseStatus: String(r.license_status || "blocked"),
          qualityStatus: String(r.quality_status || "unchecked"), status: String(r.status || "pending"),
          decisionNote: String(r.decision_note || ""), createdAt: String(r.created_at), decidedAt: r.decided_at ? String(r.decided_at) : null,
        })),
        episodes: (epsR.results || []),
        geminiConfigured: Boolean(env.GEMINI_API_KEY),
        storageMode: env.RADIO_AUDIO ? "r2" : "d1",
        officialInstagram: {
          handle: OFFICIAL_INSTAGRAM_HANDLE,
          url: OFFICIAL_INSTAGRAM_URL,
          apiConnected: Boolean(env.INSTAGRAM_ACCESS_TOKEN && env.INSTAGRAM_ACCOUNT_ID),
        },
        educationalTopics: EDUCATIONAL_TOPICS,
        talkShowFormats: TALK_SHOW_FORMATS,
        presets: AUDIO_PROCESSING_PRESETS,
      });
    }

    if (url.pathname === "/api/admin/radio-intel/sources" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const name = String(body.name || "").trim().slice(0, 120);
      const srcUrl = String(body.url || "").trim().slice(0, 500);
      if (!name || !isSafeExternalHttpUrl(srcUrl)) return Response.json({ error: "نام و نشانی امن الزامی است." }, { status: 400 });
      const id = `src-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date().toISOString();
      await env.RADIO_DB.prepare(
        `INSERT INTO radio_sources (id, name, url, kind, description, requires_per_file_check, verified_status, notes, created_at)
         VALUES (?, ?, ?, ?, ?, 1, 'cataloged', ?, ?)`
      ).bind(id, name, srcUrl, String(body.kind || "creative_commons"), String(body.description || "").slice(0, 400), String(body.notes || "نیازمند بررسی جداگانه هر فایل").slice(0, 400), now).run();
      return Response.json({ source: { id, name, url: srcUrl } }, { status: 201 });
    }

    if (url.pathname === "/api/admin/radio-intel/licenses/check" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      return Response.json({ compliance: evaluateRadioLicenseCompliance(body) });
    }

    if (url.pathname === "/api/admin/radio-intel/licenses" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const workTitle = String(body.workTitle || "").trim().slice(0, 160);
      if (!workTitle) return Response.json({ error: "نام اثر الزامی است." }, { status: 400 });
      const sourceUrl = String(body.sourceUrl || "").trim();
      if (sourceUrl && !isSafeExternalHttpUrl(sourceUrl)) return Response.json({ error: "نشانی منبع معتبر نیست." }, { status: 400 });
      const compliance = evaluateRadioLicenseCompliance({
        licenseType: String(body.licenseType || "unknown") as RadioIntelLicenseType,
        compositionRights: String(body.compositionRights || "unknown") as RadioIntelRightStatus,
        lyricsRights: String(body.lyricsRights || "unknown") as RadioIntelRightStatus,
        performanceRights: String(body.performanceRights || "unknown") as RadioIntelRightStatus,
        recordingRights: String(body.recordingRights || "unknown") as RadioIntelRightStatus,
        publicDomainWork: Boolean(body.publicDomainWork),
        publicDomainRecording: Boolean(body.publicDomainRecording),
        streamingAllowed: body.streamingAllowed !== false,
        commercialUseAllowed: Boolean(body.commercialUseAllowed),
        editingAllowed: Boolean(body.editingAllowed),
        attributionText: String(body.attributionText || ""),
        sourceUrl,
        permissionDocumented: Boolean(body.permissionDocumented),
        freeDownloadOnly: Boolean(body.freeDownloadOnly),
      });
      const id = `rlic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date().toISOString();
      await env.RADIO_DB.prepare(
        `INSERT INTO radio_licenses (
          id, content_id, work_title, composer, lyricist, performer, release_year, recording_year, rights_holder,
          license_type, composition_rights, lyrics_rights, performance_rights, recording_rights,
          public_domain_work, public_domain_recording, streaming_allowed, commercial_use_allowed, editing_allowed,
          podcast_allowed, attribution_required, attribution_text, source_url, geo_restrictions, expires_at,
          permission_documented, permission_granted_at, permission_notes, compliance_status, compliance_warnings_json,
          compliance_blockers_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        id, body.contentId ? String(body.contentId) : null, workTitle, String(body.composer || ""), String(body.lyricist || ""),
        String(body.performer || ""), String(body.releaseYear || ""), String(body.recordingYear || ""), String(body.rightsHolder || ""),
        String(body.licenseType || "unknown"), String(body.compositionRights || "unknown"), String(body.lyricsRights || "unknown"),
        String(body.performanceRights || "unknown"), String(body.recordingRights || "unknown"),
        body.publicDomainWork ? 1 : 0, body.publicDomainRecording ? 1 : 0, body.streamingAllowed !== false ? 1 : 0,
        body.commercialUseAllowed ? 1 : 0, body.editingAllowed ? 1 : 0, body.podcastAllowed ? 1 : 0,
        body.attributionRequired ? 1 : 0, String(body.attributionText || ""), sourceUrl, String(body.geoRestrictions || ""),
        body.expiresAt ? String(body.expiresAt) : null, body.permissionDocumented ? 1 : 0,
        body.permissionGrantedAt ? String(body.permissionGrantedAt) : null, String(body.permissionNotes || ""),
        compliance.status, JSON.stringify(compliance.warnings), JSON.stringify(compliance.blockers), now, now
      ).run();
      return Response.json({ id, compliance }, { status: 201 });
    }

    if (url.pathname === "/api/admin/radio-intel/content" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const title = String(body.title || "").trim().slice(0, 160);
      if (!title) return Response.json({ error: "عنوان الزامی است." }, { status: 400 });
      const contactUrl = String(body.contactPageUrl || "").trim();
      if (contactUrl && !isSafeExternalHttpUrl(contactUrl)) return Response.json({ error: "نشانی تماس معتبر نیست." }, { status: 400 });
      const id = `cnt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date().toISOString();
      await env.RADIO_DB.prepare(
        `INSERT INTO radio_content (id, source_id, license_id, title, kind, topic, creator_name, contact_page_url, summary, is_teacher_submission, permission_requested, permission_granted, permission_note, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'review_required', ?, ?)`
      ).bind(id, body.sourceId ? String(body.sourceId) : null, body.licenseId ? String(body.licenseId) : null, title, String(body.kind || "educational"), String(body.topic || ""), String(body.creatorName || ""), contactUrl, String(body.summary || ""), body.isTeacherSubmission ? 1 : 0, body.permissionRequested ? 1 : 0, body.permissionGranted ? 1 : 0, String(body.permissionNote || ""), now, now).run();
      await env.RADIO_DB.prepare(
        `INSERT INTO radio_approvals (id, target_type, target_id, title, summary, license_status, quality_status, status, created_at)
         VALUES (?, 'content', ?, ?, ?, 'blocked', 'unchecked', 'pending', ?)`
      ).bind(`rapr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, id, `بررسی مجوز و کیفیت: ${title}`, String(body.summary || "در انتظار بررسی مجوز").slice(0, 180), now).run();
      return Response.json({ id }, { status: 201 });
    }

    if (url.pathname === "/api/admin/radio-intel/scheduler/generate" && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const planKind: RadioSchedulePlanKind = body.planKind === "weekly" ? "weekly" : body.planKind === "two_hour" ? "two_hour" : "daily";
      const [contentR, scriptsR, phR] = await Promise.all([
        env.RADIO_DB.prepare(`SELECT * FROM radio_content`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM radio_scripts`).all<Record<string, unknown>>(),
        env.RADIO_DB.prepare(`SELECT * FROM radio_intel_play_history ORDER BY played_at DESC LIMIT 40`).all<Record<string, unknown>>(),
      ]);
      const programs = buildSmartRadioSchedule({
        planKind,
        contents: (contentR.results || []).map((r) => ({
          id: String(r.id), sourceId: null, licenseId: null, title: String(r.title),
          kind: String(r.kind) as RadioIntelContentKind, topic: "", creatorName: "", contactPageUrl: "",
          audioUrl: null, processedAudioUrl: null, mimeType: "audio/wav", durationSeconds: Number(r.duration_seconds || 900),
          summary: "", sourcesCited: [], isTeacherSubmission: false, permissionRequested: false, permissionGranted: false,
          permissionNote: "", qualityStatus: String(r.quality_status || "unchecked") as "unchecked" | "passed" | "failed",
          status: String(r.status || "review_required") as RadioIntelContent["status"], createdAt: "", updatedAt: "",
        })),
        scripts: (scriptsR.results || []).map((r) => ({
          id: String(r.id), mode: String(r.mode) as "educational" | "talk_show", topicId: "", formatId: "",
          title: String(r.title), speakers: [], outline: "", scriptText: "", researchNotes: "", sourcesCited: [],
          uncertainClaims: [], coverPrompt: "", description: "", audioUrl: null, durationSeconds: Number(r.duration_seconds || 900),
          qualityCheckId: r.quality_check_id ? String(r.quality_check_id) : null, approvalId: null,
          status: String(r.status || "script_ready") as RadioIntelScript["status"], createdAt: "", updatedAt: "",
        })),
        playHistory: (phR.results || []).map((r) => ({
          id: String(r.id), itemRefId: String(r.item_ref_id), itemTitle: String(r.item_title),
          contentKind: String(r.content_kind) as RadioIntelContentKind, playedAt: String(r.played_at), durationSeconds: Number(r.duration_seconds || 0),
        })),
      });
      await env.RADIO_DB.prepare(`DELETE FROM radio_programs WHERE plan_kind = ?`).bind(planKind).run();
      for (const p of programs) {
        await env.RADIO_DB.prepare(
          `INSERT INTO radio_programs (id, title, plan_kind, daypart, day_of_week, start_minute, duration_minutes, content_kind, item_ref_id, item_title, is_fallback, license_verified, quality_verified, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(p.id, p.title, p.planKind, p.daypart, p.dayOfWeek, p.startMinute, p.durationMinutes, p.contentKind, p.itemRefId, p.itemTitle, p.isFallback ? 1 : 0, p.licenseVerified ? 1 : 0, p.qualityVerified ? 1 : 0, p.createdAt).run();
      }
      return Response.json({ programs, fallbackCount: programs.filter((p) => p.isFallback).length }, { status: 201 });
    }

    const riAprvMatch = url.pathname.match(/^\/api\/admin\/radio-intel\/approvals\/([^/]+)\/decide$/);
    if (riAprvMatch && request.method === "POST") {
      if (!(await isRequestAdmin(request, env))) return Response.json({ error: "دسترسی مدیریت تایید نشد." }, { status: 401 });
      if (!env.RADIO_DB) return Response.json({ error: "پایگاه‌داده متصل نیست." }, { status: 503 });
      await ensureRadioSchema(env.RADIO_DB);
      const id = decodeURIComponent(riAprvMatch[1]);
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const decision = body.decision === "approve" ? "approve" : body.decision === "reject" ? "reject" : null;
      if (!decision) return Response.json({ error: "تصمیم نامعتبر است." }, { status: 400 });
      const row = await env.RADIO_DB.prepare(`SELECT * FROM radio_approvals WHERE id = ?`).bind(id).first<Record<string, unknown>>();
      if (!row) return Response.json({ error: "یافت نشد." }, { status: 404 });
      if (decision === "approve" && String(row.license_status) === "blocked") {
        return Response.json({ error: "محتوای بدون مجوز معتبر اجازه انتشار ندارد." }, { status: 400 });
      }
      if (decision === "approve" && String(row.quality_status) === "failed") {
        return Response.json({ error: "فایل صوتی ناموفق در کنترل کیفیت اجازه انتشار ندارد." }, { status: 400 });
      }
      const now = new Date().toISOString();
      const nextStatus = decision === "approve" ? "approved" : "rejected";
      await env.RADIO_DB.prepare(`UPDATE radio_approvals SET status = ?, decision_note = ?, decided_at = ? WHERE id = ?`)
        .bind(nextStatus, String(body.decisionNote || "").slice(0, 400), now, id).run();
      if (String(row.target_type) === "script") {
        await env.RADIO_DB.prepare(`UPDATE radio_scripts SET status = ?, updated_at = ? WHERE id = ?`).bind(nextStatus, now, String(row.target_id)).run();
      } else if (String(row.target_type) === "content") {
        await env.RADIO_DB.prepare(`UPDATE radio_content SET status = ?, updated_at = ? WHERE id = ?`).bind(nextStatus, now, String(row.target_id)).run();
      }
      return Response.json({ ok: true, status: nextStatus });
    }

    const workerControlCenter = getWorkerIsolatedControlCenterStore();
    const radioPreviewResult = handleStage5RadioBridgePreview({
      url,
      method: request.method,
      lookupEntry: (slug, previewSamples) =>
        lookupLexiconBridgeEntry(getWorkerIsolatedLexiconEngine(), slug, url.origin, previewSamples),
      controlCenter: workerControlCenter,
    });
    if (radioPreviewResult) {
      return new Response(
        radioPreviewResult.body === null ? null : JSON.stringify(radioPreviewResult.body),
        {
          status: radioPreviewResult.status,
          headers: radioPreviewResult.headers,
        }
      );
    }

    const dailyPlanResult = handleStage6DailyPlanPreview({
      url,
      method: request.method,
      controlCenter: workerControlCenter,
    });
    if (dailyPlanResult) {
      return new Response(
        dailyPlanResult.body === null ? null : JSON.stringify(dailyPlanResult.body),
        {
          status: dailyPlanResult.status,
          headers: dailyPlanResult.headers,
        }
      );
    }

    if (
      url.pathname === "/api/v1/lexicon/radio-bridge/control-center" ||
      url.pathname.startsWith("/api/v1/lexicon/radio-bridge/control-center/")
    ) {
      // Control center is admin-only (read and write). OPTIONS stays open for CORS preflight.
      if (request.method !== "OPTIONS" && !(await isRequestAdmin(request, env))) {
        return Response.json(
          { apiVersion: "v1", ok: false, data: null, error: "دسترسی مدیریت لازم است." },
          { status: 401, headers: { "Cache-Control": "no-store" } }
        );
      }
      let parsedBody: unknown = undefined;
      if (request.method === "POST") {
        const rawText = await request.text();
        if (rawText.length > 8192) {
          return Response.json(
            { apiVersion: "v1", ok: false, data: null, error: "حجم بدنهٔ درخواست بیش از حد مجاز است." },
            { status: 413 }
          );
        }
        if (rawText.trim()) {
          try {
            parsedBody = JSON.parse(rawText);
          } catch {
            return Response.json(
              { apiVersion: "v1", ok: false, data: null, error: "ساختار JSON درخواست نامعتبر است." },
              { status: 400 }
            );
          }
        }
      }
      const workerEngine = getWorkerIsolatedLexiconEngine();
      const verifiedAudio = workerEngine.getAudioBankSummary("verified_canonical");
      const sampleAudio = workerEngine.getAudioBankSummary("sample_fixture");
      const controlCenterResult = handleStage7ControlCenter({
        url,
        method: request.method,
        body: parsedBody,
        store: workerControlCenter,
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
        return new Response(
          controlCenterResult.body === null ? null : JSON.stringify(controlCenterResult.body),
          {
            status: controlCenterResult.status,
            headers: controlCenterResult.headers,
          }
        );
      }
    }

    const lexiconResult = handlePublicLexiconApiRequest({
      url,
      method: request.method,
      origin: url.origin,
      engine: getWorkerIsolatedLexiconEngine(),
      rangeHeader: request.headers.get("range"),
    });
    if (lexiconResult) {
      const bodyPayload =
        lexiconResult.body === null
          ? null
          : lexiconResult.body instanceof Uint8Array
          ? lexiconResult.body
          : JSON.stringify(lexiconResult.body);
      return new Response(bodyPayload, {
        status: lexiconResult.status,
        headers: lexiconResult.headers,
      });
    }


    const fallback = await env.ASSETS.fetch(request);
    // not_found_handling = "single-page-application" answers every unknown
    // path with index.html and 200 (a soft 404). Real asset files keep their
    // own content type, so an HTML answer for a path the app does not render
    // is the SPA fallback: send it as a real 404 with noindex.
    if (
      isPageRequest &&
      !isKnownAppPath(url.pathname) &&
      (fallback.headers.get("content-type") || "").includes("text/html")
    ) {
      const html = request.method === "GET" ? await fallback.text() : "";
      return new Response(request.method === "GET" ? injectNotFoundSeo(html, url.origin) : null, {
        status: 404,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "public, max-age=300",
          "X-Robots-Tag": "noindex",
        },
      });
    }
    return fallback;
  },

  // Cron dispatch: daily 05:30 UTC = Telegram daily post (09:00 Tehran);
  // hourly = task & calendar runner.
  async scheduled(
    controller: { scheduledTime: number; cron: string },
    env: Env,
    ctx: { waitUntil: (promise: Promise<unknown>) => void }
  ): Promise<void> {
    if (controller.cron === "30 5 * * *") {
      ctx.waitUntil(
        runDailyTelegramPost(env, "cron").then((result) => {
          if (!result.ok) {
            console.error("Scheduled daily telegram post failed:", result.error);
          }
        })
      );
      ctx.waitUntil(runTopicBroadcasts(env).catch((err) => console.error("Topic broadcasts failed:", err)));
      return;
    }
    ctx.waitUntil(ensureTelegramWebhook(env).catch((err) => console.error("Webhook ensure failed:", err)));
    ctx.waitUntil(
      runTaskCalendarRunner(env, `cron:${controller.cron}`).then((summary) => {
        if (!summary.ok) {
          console.error("Scheduled task/calendar runner finished with failures:", summary.notice);
        }
      })
    );
  },
};

let workerLexiconEngineCache: ReturnType<typeof createIsolatedLexiconEngine> | null = null;
function getWorkerIsolatedLexiconEngine() {
  if (!workerLexiconEngineCache) {
    workerLexiconEngineCache = createIsolatedLexiconEngine({ seedSampleFixtures: true });
  }
  return workerLexiconEngineCache;
}

let workerControlCenterCache: ReturnType<typeof createIsolatedControlCenterStore> | null = null;
function getWorkerIsolatedControlCenterStore() {
  if (!workerControlCenterCache) {
    workerControlCenterCache = createIsolatedControlCenterStore();
  }
  return workerControlCenterCache;
}
