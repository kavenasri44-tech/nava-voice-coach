export interface PracticeText {
  id: string;
  title: string;
  category: 'singing' | 'voiceover' | 'dialogue';
  sectionGroup?: 'singing' | 'poetry' | 'epic' | 'media';
  farsiCategory: string;
  text: string;
  author: string;
  difficulty: 'easy' | 'medium' | 'hard';
  farsiDifficulty: string;
  suggestedTempo: string;
  radioEligible?: boolean;
  isCustom?: boolean;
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
  category: 'singing' | 'voiceover' | 'dialogue';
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
  scoreOverall: number;
  coachFeedback: string;
  durationSeconds: number;
  likes: number;
  audioUrl: string;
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
