import type { AiAccessLevel, AiAgentId, AiCalendarChannel, AiCalendarStatus, AiTaskStatus } from './aiManager.ts';
import { tehranDateKey } from './telegramDaily.ts';

export const RUNNER_MAX_TASKS_PER_RUN = 5;
export const RUNNER_MAX_CALENDAR_PER_RUN = 5;

export interface RunnerItemResult {
  kind: 'task' | 'calendar' | 'telegram_dispatch';
  id: string;
  title: string;
  outcome: string;
  detail: string;
}

export interface RunnerRunSummary {
  ok: boolean;
  source: string;
  startedAt: string;
  finishedAt: string;
  calendarConverted: number;
  tasksExecuted: number;
  tasksAwaitingApproval: number;
  telegramSent: number;
  readyForManualPublish: number;
  failed: number;
  skipped: number;
  notice: string;
  items: RunnerItemResult[];
}

export function emptyRunnerSummary(source: string): RunnerRunSummary {
  const now = new Date().toISOString();
  return {
    ok: true,
    source,
    startedAt: now,
    finishedAt: now,
    calendarConverted: 0,
    tasksExecuted: 0,
    tasksAwaitingApproval: 0,
    telegramSent: 0,
    readyForManualPublish: 0,
    failed: 0,
    skipped: 0,
    notice: '',
    items: [],
  };
}

export function finalizeRunnerSummary(summary: RunnerRunSummary): RunnerRunSummary {
  summary.finishedAt = new Date().toISOString();
  const parts: string[] = [];
  if (summary.calendarConverted) parts.push(`${summary.calendarConverted} آیتم تقویم به وظیفه تبدیل شد`);
  if (summary.tasksExecuted) parts.push(`${summary.tasksExecuted} وظیفه اجرا شد`);
  if (summary.tasksAwaitingApproval) parts.push(`${summary.tasksAwaitingApproval} خروجی به مرکز تأییدها رفت`);
  if (summary.telegramSent) parts.push(`${summary.telegramSent} پیام تلگرام واقعاً منتشر شد`);
  if (summary.readyForManualPublish)
    parts.push(`${summary.readyForManualPublish} خروجی آماده انتشار توسط Muse/دستی است و منتشرشده علامت نخورد`);
  if (summary.failed) parts.push(`${summary.failed} مورد با خطا مواجه شد`);
  if (summary.skipped) parts.push(`${summary.skipped} مورد رد شد (سطح ۳، زمان آینده یا سقف تلاش)`);
  summary.notice = parts.length
    ? `اجراکننده وظایف: ${parts.join('؛ ')}.`
    : 'اجراکننده وظایف اجرا شد؛ وظیفه یا آیتم تقویم سررسیدشده‌ای برای اجرا نبود.';
  summary.ok = summary.failed === 0;
  return summary;
}

/** Calendar dates are stored as YYYY-MM-DD (Tehran day) or full ISO datetime. */
export function isCalendarDue(scheduledDate: string, now = new Date()): boolean {
  const value = String(scheduledDate || '').trim();
  if (!value) return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value <= tehranDateKey(now);
  }
  const t = new Date(value).getTime();
  return !Number.isNaN(t) && t <= now.getTime();
}

export function isTaskDue(scheduledFor: string | null | undefined, now = new Date()): boolean {
  if (!scheduledFor) return true;
  const value = String(scheduledFor).trim();
  if (!value) return true;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value <= tehranDateKey(now);
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? true : t <= now.getTime();
}

export function agentForCalendarChannel(channel: AiCalendarChannel | string): AiAgentId {
  switch (channel) {
    case 'telegram':
      return 'telegram';
    case 'instagram':
      return 'instagram';
    case 'youtube':
      return 'youtube';
    case 'radio':
      return 'radio';
    default:
      return 'content';
  }
}

/**
 * Social publishing channels always need admin approval before anything is
 * published; site/radio calendar items only produce content (level 1).
 */
export function accessLevelForCalendarChannel(channel: AiCalendarChannel | string): AiAccessLevel {
  return channel === 'telegram' || channel === 'instagram' || channel === 'youtube' ? 2 : 1;
}

export function calendarTaskInstruction(entry: {
  title: string;
  channel: string;
  summary?: string;
  scheduledDate: string;
}): string {
  const channelLabel =
    entry.channel === 'telegram'
      ? 'کانال تلگرام نوا'
      : entry.channel === 'instagram'
        ? 'اینستاگرام نوا'
        : entry.channel === 'youtube'
          ? 'یوتیوب نوا'
          : entry.channel === 'radio'
            ? 'رادیو و پادکست نوا'
            : 'سایت استودیو نوا';
  return [
    `محتوای برنامه‌ریزی‌شده تقویم انتشار برای ${channelLabel} را آماده کن.`,
    `عنوان: ${entry.title}`,
    entry.summary ? `توضیح برنامه: ${entry.summary}` : '',
    `تاریخ برنامه: ${entry.scheduledDate}`,
    'خروجی باید متن کامل و آماده استفاده باشد و به بخش مرتبط studionava.ir لینک بدهد.',
    'ادعا نکن چیزی منتشر شده است؛ انتشار پس از تأیید مدیر انجام می‌شود.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function calendarStatusAfterTask(
  channel: string,
  taskStatus: AiTaskStatus | string
): AiCalendarStatus {
  if (taskStatus === 'awaiting_approval') return 'awaiting_approval';
  if (taskStatus === 'failed' || taskStatus === 'cancelled') return 'failed';
  if (taskStatus === 'completed') {
    // A completed content task is not a publication. Telegram only becomes
    // "published" after an approved dispatch actually sends; Instagram and
    // YouTube stay ready for Muse/manual publishing.
    return channel === 'telegram' ? 'awaiting_approval' : 'ready';
  }
  if (taskStatus === 'approved') return channel === 'telegram' ? 'awaiting_approval' : 'ready';
  return 'running';
}

export function readyNoticeForChannel(channel: string): string {
  if (channel === 'instagram') return 'خروجی اینستاگرام آماده انتشار توسط Muse/دستی است؛ منتشرشده علامت نخورد.';
  if (channel === 'youtube') return 'خروجی یوتیوب آماده انتشار توسط Muse/دستی است؛ منتشرشده علامت نخورد.';
  if (channel === 'telegram') return 'خروجی تلگرام در مرکز تأییدها است؛ پس از تأیید مدیر واقعاً ارسال می‌شود.';
  return 'خروجی آماده بررسی مدیر است؛ انتشار خودکار روی سایت انجام نشد.';
}
