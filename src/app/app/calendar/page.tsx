'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useChallengeStore } from '@/stores/challengeStore';
import { supabase } from '@/integrations/supabase/client';
import { MOOD_CONFIG, MoodType } from '@/types/challenge';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
  subMonths,
  isSameDay,
} from 'date-fns';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export default function CalendarPage() {
  const router = useRouter();
  const { challenges, entries } = useChallengeStore();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(challenges[0]?.id || '');
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});

  const challenge = challenges.find(c => c.id === selectedChallengeId);

  const days = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const startPadding = getDay(startOfMonth(currentMonth));

  const getEntryForDate = (dateStr: string) => {
    return entries.find(e => e.challengeId === selectedChallengeId && e.date === dateStr);
  };

  const selectedEntry = selectedDate ? getEntryForDate(selectedDate) : null;

  useEffect(() => {
    setSignedUrls({});
    if (!selectedEntry) return;

    const paths: string[] = [];
    selectedEntry.ruleEntries.forEach(re => {
      if (re.photoUrl) paths.push(re.photoUrl);
      if (re.videoUrl) paths.push(re.videoUrl);
    });
    if (paths.length === 0) return;

    Promise.all(
      paths.map(path =>
        supabase.storage
          .from('checkin-media')
          .createSignedUrl(path, 3600)
          .then(({ data }) => ({ path, url: data?.signedUrl || '' }))
      )
    ).then(results => {
      const map: Record<string, string> = {};
      results.forEach(({ path, url }) => { if (url) map[path] = url; });
      setSignedUrls(map);
    });
  }, [selectedEntry]);

  const getCompletionStatus = (dateStr: string): 'complete' | 'partial' | 'missed' | 'none' => {
    const entry = getEntryForDate(dateStr);
    if (!entry || !challenge) return 'none';
    const total = entry.ruleEntries.length;
    if (total === 0) return 'none';
    const completed = entry.ruleEntries.filter(r => r.completed).length;
    if (completed === total) return 'complete';
    if (completed > 0) return 'partial';
    return 'missed';
  };

  const statusIcons: Record<string, string> = {
    complete: '✅',
    partial: '🟡',
    missed: '🔴',
    none: '',
  };

  return (
    <div className="px-4 pt-6 pb-6 max-w-lg mx-auto animate-fade-in">
      <h1 className="text-xl font-black uppercase mb-4">Calendar</h1>

      {/* Challenge selector */}
      {challenges.length > 1 && (
        <div className="mb-4">
          <select
            value={selectedChallengeId}
            onChange={e => setSelectedChallengeId(e.target.value)}
            className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 [color-scheme:dark]"
          >
            {challenges.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Month nav */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => setCurrentMonth(prev => subMonths(prev, 1))} className="text-muted-foreground hover:text-foreground transition-colors p-1">
          <ChevronLeft size={20} />
        </button>
        <h2 className="font-bold text-sm">{format(currentMonth, 'MMMM yyyy')}</h2>
        <button onClick={() => setCurrentMonth(prev => addMonths(prev, 1))} className="text-muted-foreground hover:text-foreground transition-colors p-1">
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={i} className="text-center text-[10px] font-bold text-muted-foreground uppercase py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: startPadding }).map((_, i) => (
          <div key={`pad-${i}`} />
        ))}
        {days.map(day => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const entry = getEntryForDate(dateStr);
          const status = getCompletionStatus(dateStr);
          const isToday = isSameDay(day, new Date());
          const isSelected = selectedDate === dateStr;

          return (
            <button
              key={dateStr}
              onClick={() => setSelectedDate(dateStr)}
              className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs transition-all relative ${
                isSelected
                  ? 'ring-2 ring-primary bg-primary/10'
                  : isToday
                  ? 'bg-secondary'
                  : 'hover:bg-secondary/50'
              }`}
            >
              <span className={`font-semibold ${isToday ? 'text-primary' : ''}`}>{format(day, 'd')}</span>
              {entry?.mood && (
                <span className="text-[10px] leading-none mt-0.5">{MOOD_CONFIG[entry.mood].emoji}</span>
              )}
              {status !== 'none' && (
                <span className="text-[8px] leading-none">{statusIcons[status]}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Day detail panel */}
      {selectedDate && (
        <div className="mt-4 bg-card border border-border rounded-xl p-4 animate-scale-in">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm">{format(new Date(selectedDate + 'T00:00:00'), 'EEEE, MMMM d')}</h3>
            <button onClick={() => setSelectedDate(null)} className="text-muted-foreground hover:text-foreground">
              <X size={16} />
            </button>
          </div>

          {selectedEntry ? (
            <div className="space-y-3">
              {selectedEntry.mood && (
                <div className="flex items-center gap-2">
                  <span className="text-lg">{MOOD_CONFIG[selectedEntry.mood].emoji}</span>
                  <span className="text-sm font-semibold">{MOOD_CONFIG[selectedEntry.mood].label}</span>
                </div>
              )}

              <div className="space-y-3">
                {selectedEntry.ruleEntries.map(re => {
                  const rule = challenge?.rules.find(r => r.id === re.ruleId);
                  const photoUrl = re.photoUrl ? signedUrls[re.photoUrl] : undefined;
                  const videoUrl = re.videoUrl ? signedUrls[re.videoUrl] : undefined;
                  return (
                    <div key={re.ruleId} className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <span>{re.completed ? '✅' : '❌'}</span>
                        <span className={re.completed ? '' : 'text-muted-foreground'}>{rule?.name || 'Unknown rule'}</span>
                      </div>
                      {photoUrl && (
                        <img
                          src={photoUrl}
                          alt={`Progress photo — ${rule?.name}`}
                          className="w-full rounded-lg object-cover max-h-64 border border-border"
                        />
                      )}
                      {videoUrl && (
                        <video
                          src={videoUrl}
                          controls
                          className="w-full rounded-lg max-h-64 border border-border"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {selectedEntry.journal && (
                <div className="bg-secondary rounded-lg p-3 text-sm text-muted-foreground">
                  {selectedEntry.journal}
                </div>
              )}

              <button
                onClick={() => router.push(`/app/check-in?id=${selectedChallengeId}&date=${selectedDate}`)}
                className="text-primary text-xs font-bold uppercase tracking-wide hover:opacity-80"
              >
                Edit Entry →
              </button>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-muted-foreground text-sm mb-2">No entry for this day.</p>
              <button
                onClick={() => router.push(`/app/check-in?id=${selectedChallengeId}&date=${selectedDate}`)}
                className="text-primary text-xs font-bold uppercase tracking-wide hover:opacity-80"
              >
                Add Entry →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
