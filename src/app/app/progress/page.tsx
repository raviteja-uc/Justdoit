'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useChallengeStore } from '@/stores/challengeStore';
import { format, differenceInCalendarDays, parseISO, addDays } from 'date-fns';
import { Flame, AlertTriangle, TrendingUp } from 'lucide-react';

export default function ProgressPage() {
  const { challenges, entries } = useChallengeStore();
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(challenges[0]?.id || '');
  const challenge = challenges.find(c => c.id === selectedId);

  const stats = useMemo(() => {
    if (!challenge) return null;

    const challengeEntries = entries.filter(e => e.challengeId === challenge.id);
    const start = parseISO(challenge.startDate);
    const end = parseISO(challenge.endDate);
    const today = new Date();
    const effectiveEnd = today < end ? today : end;
    const totalDays = Math.max(1, differenceInCalendarDays(effectiveEnd, start) + 1);

    const ruleStats = challenge.rules.map(rule => {
      const completedDays = challengeEntries.filter(e =>
        e.ruleEntries.some(re => re.ruleId === rule.id && re.completed)
      ).length;
      return {
        rule,
        completedDays,
        rate: Math.round((completedDays / totalDays) * 100),
      };
    });

    const daysWithFullCompletion = challengeEntries.filter(e => {
      if (e.ruleEntries.length === 0) return false;
      return e.ruleEntries.every(re => re.completed);
    }).length;

    const overallRate = Math.round((daysWithFullCompletion / totalDays) * 100);

    let currentStreak = 0;
    const entryDates = new Set(challengeEntries.filter(e => e.ruleEntries.every(re => re.completed)).map(e => e.date));
    for (let i = 0; i <= totalDays; i++) {
      const d = format(addDays(effectiveEnd, -i), 'yyyy-MM-dd');
      if (entryDates.has(d)) {
        currentStreak++;
      } else {
        break;
      }
    }

    const missedDays: string[] = [];
    for (let i = 0; i < totalDays; i++) {
      const d = format(addDays(start, i), 'yyyy-MM-dd');
      if (!entryDates.has(d)) {
        missedDays.push(d);
      }
    }

    return { ruleStats, overallRate, currentStreak, daysWithFullCompletion, totalDays, missedDays };
  }, [challenge, entries]);

  if (challenges.length === 0) {
    return (
      <div className="px-4 pt-12 max-w-lg mx-auto text-center animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <TrendingUp className="text-primary" size={28} />
        </div>
        <h2 className="text-xl font-bold mb-2">No progress yet</h2>
        <p className="text-muted-foreground text-sm mb-6">Create a challenge to start tracking.</p>
        <button
          onClick={() => router.push('/app/new')}
          className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold text-sm"
        >
          Create Challenge
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-6 max-w-lg mx-auto animate-fade-in">
      <h1 className="text-xl font-black uppercase mb-4">Progress</h1>

      {/* Selector */}
      {challenges.length > 1 && (
        <select
          value={selectedId}
          onChange={e => setSelectedId(e.target.value)}
          className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-primary/50 [color-scheme:dark]"
        >
          {challenges.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      )}

      {stats && (
        <div className="space-y-4">
          {/* Overview cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-card border border-border rounded-xl p-3 text-center">
              <div className="text-2xl font-black text-primary">{stats.overallRate}%</div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-1">Complete</div>
            </div>
            <div className="bg-card border border-border rounded-xl p-3 text-center">
              <div className="flex items-center justify-center gap-1">
                <Flame className="text-primary animate-streak-pulse" size={20} />
                <span className="text-2xl font-black">{stats.currentStreak}</span>
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-1">Streak</div>
            </div>
            <div className="bg-card border border-border rounded-xl p-3 text-center">
              <div className="text-2xl font-black">{stats.daysWithFullCompletion}<span className="text-muted-foreground text-sm">/{stats.totalDays}</span></div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-1">Days</div>
            </div>
          </div>

          {/* Rule breakdown */}
          <div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">Per Rule</h2>
            <div className="space-y-2">
              {stats.ruleStats.map(rs => (
                <div key={rs.rule.id} className="bg-card border border-border rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold">{rs.rule.name}</span>
                    <span className="text-xs font-bold text-primary">{rs.rate}%</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div
                      className="h-2 rounded-full bg-primary transition-all duration-500"
                      style={{ width: `${rs.rate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Missed days */}
          {stats.missedDays.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-1.5">
                <AlertTriangle size={12} /> Missed Days ({stats.missedDays.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {stats.missedDays.slice(0, 20).map(d => (
                  <span key={d} className="bg-destructive/10 text-destructive text-[10px] font-semibold px-2 py-1 rounded-md">
                    {format(parseISO(d), 'MMM d')}
                  </span>
                ))}
                {stats.missedDays.length > 20 && (
                  <span className="text-muted-foreground text-[10px] font-semibold px-2 py-1">
                    +{stats.missedDays.length - 20} more
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
