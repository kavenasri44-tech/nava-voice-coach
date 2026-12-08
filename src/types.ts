export interface PracticeText {
  id: string;
  title: string;
  category: 'singing' | 'voiceover' | 'dialogue';
  farsiCategory: string;
  text: string;
  author: string;
  difficulty: 'easy' | 'medium' | 'hard';
  farsiDifficulty: string;
  suggestedTempo: string;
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
