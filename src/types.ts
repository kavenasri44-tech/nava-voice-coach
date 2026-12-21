export type PracticeCategory = 'singing' | 'voiceover' | 'dialogue' | 'instrument';

export interface PracticeText {
  id: string;
  title: string;
  category: PracticeCategory;
  sectionGroup?: 'singing' | 'poetry' | 'epic' | 'media' | 'instrument';
  farsiCategory: string;
  text: string;
  author: string;
  difficulty: 'easy' | 'medium' | 'hard';
  farsiDifficulty: string;
  suggestedTempo: string;
  radioEligible?: boolean;
  isCustom?: boolean;
  weekLabel?: string;
  isWeeklyPick?: boolean;
}

export interface InstrumentPreset {
  id: string;
  name: string;
  farsiCategory: string;
  suggestedTuning: string;
  coachFocus: string;
  samplePieces: string[];
}

export interface AnalysisResult {
  score_overall: number;
  score_pitch: number;
  score_pacing: number;
  score_articulation: number;
  score_emotion: number;
  transcription: string;
  feedback_farsi: string;
  strengths: string[];
  weaknesses: string[];
  step_by_step_exercises: string[];
  date: string;
  text_match_ok?: boolean;
  literary_authentic?: boolean;
  radioEligible?: boolean;
  radioEligibilityToken?: string;
}

export interface AnalysisHistoryEntry {
  id: string;
  date: string;
  title: string;
  category: PracticeCategory;
  score_overall: number;
  score_pitch: number;
  score_pacing: number;
  score_articulation: number;
  score_emotion: number;
  durationSeconds: number;
  radioQualified: boolean;
}

export interface RadioBroadcastTrack {
  id: string;
  performerName: string;
  title: string;
  author: string;
  farsiCategory: string;
  category?: string;
  scoreOverall: number;
  coachFeedback: string;
  durationSeconds: number;
  likes: number;
  audioUrl: string;
  status?: 'pending' | 'approved';
  createdAt: string;
}

export interface VoiceCoach {
  id: string;
  name: string;
  role: string;
  farsiRole: string;
  bio: string;
  avatarEmoji: string;
  accentColor: string;
  systemPrompt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export type UserSpecialty = 'all' | 'singing' | 'voiceover' | 'instrument';

export interface UserProfile {
  id: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  specialty: UserSpecialty;
  favoriteInstrument: string;
  bio: string;
  avatarId?: string;
  createdAt: string;
  updatedAt: string;
}
