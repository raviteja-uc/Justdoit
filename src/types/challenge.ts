export type Recurrence = 'daily' | 'weekly' | 'monthly' | 'custom';

export type RequirementType = 'checkbox' | 'photo' | 'video' | 'journal' | 'mood';

export type MoodType = 'amazing' | 'good' | 'okay' | 'bad' | 'terrible';

export type TimeWindow = 'anytime' | 'morning' | 'evening';

export interface Rule {
  id: string;
  name: string;
  recurrence: Recurrence;
  customDays?: number[]; // 0=Sun, 1=Mon, ...
  requirements: RequirementType[];
  minimumCount?: number; // e.g., 2x/week
  timeWindow: TimeWindow;
  reminders: boolean;
}

export interface Challenge {
  id: string;
  name: string;
  description?: string;
  startDate: string; // ISO date
  endDate: string;
  rules: Rule[];
  createdAt: string;
}

export interface RuleEntry {
  ruleId: string;
  completed: boolean;
  photoUrl?: string;
  videoUrl?: string;
}

export interface DailyEntry {
  id: string;
  challengeId: string;
  date: string; // ISO date YYYY-MM-DD
  mood?: MoodType;
  journal?: string;
  ruleEntries: RuleEntry[];
  createdAt: string;
}

export const MOOD_CONFIG: Record<MoodType, { emoji: string; label: string; colorClass: string }> = {
  amazing: { emoji: '🤩', label: 'Amazing', colorClass: 'bg-mood-amazing' },
  good: { emoji: '😊', label: 'Good', colorClass: 'bg-mood-good' },
  okay: { emoji: '😐', label: 'Okay', colorClass: 'bg-mood-okay' },
  bad: { emoji: '😔', label: 'Bad', colorClass: 'bg-mood-bad' },
  terrible: { emoji: '😢', label: 'Terrible', colorClass: 'bg-mood-terrible' },
};
