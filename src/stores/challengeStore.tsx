'use client';

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { Challenge, DailyEntry, Rule, RequirementType, Recurrence, TimeWindow } from '@/types/challenge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface ChallengeStore {
  challenges: Challenge[];
  entries: DailyEntry[];
  loading: boolean;
  addChallenge: (c: Challenge) => Promise<string | null>;
  deleteChallenge: (id: string) => Promise<void>;
  saveEntry: (e: DailyEntry) => Promise<string | null>;
  getEntry: (challengeId: string, date: string) => DailyEntry | undefined;
  getEntriesForChallenge: (challengeId: string) => DailyEntry[];
}

const ChallengeContext = createContext<ChallengeStore | null>(null);

function dbToChallenge(row: any, rules: any[]): Challenge {
  return {
    id: row.id,
    name: row.name,
    description: row.description || undefined,
    startDate: row.start_date,
    endDate: row.end_date,
    createdAt: row.created_at,
    rules: rules.map(r => ({
      id: r.id,
      name: r.name,
      recurrence: r.recurrence as Recurrence,
      customDays: r.custom_days || undefined,
      requirements: buildRequirements(r),
      minimumCount: r.minimum_count || undefined,
      timeWindow: r.time_window as TimeWindow,
      reminders: r.reminders,
    })),
  };
}

function buildRequirements(r: any): RequirementType[] {
  const reqs: RequirementType[] = [];
  if (r.requires_checkbox) reqs.push('checkbox');
  if (r.requires_photo) reqs.push('photo');
  if (r.requires_video) reqs.push('video');
  if (r.requires_journal) reqs.push('journal');
  if (r.requires_mood) reqs.push('mood');
  return reqs.length > 0 ? reqs : ['checkbox'];
}

function dbToEntry(row: any): DailyEntry {
  const data = row.data as any;
  return {
    id: row.id,
    challengeId: row.challenge_id,
    date: row.date,
    mood: data?.mood,
    journal: data?.journal,
    ruleEntries: data?.ruleEntries || [],
    createdAt: row.created_at,
  };
}

export function ChallengeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [entries, setEntries] = useState<DailyEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setChallenges([]);
      setEntries([]);
      setLoading(false);
      return;
    }
    fetchAll();
  }, [user?.id]);

  async function fetchAll() {
    setLoading(true);
    const [{ data: challengeRows }, { data: ruleRows }, { data: entryRows }] = await Promise.all([
      supabase.from('challenges').select('*').order('created_at', { ascending: false }),
      supabase.from('rules').select('*'),
      supabase.from('entries').select('*'),
    ]);

    if (challengeRows && ruleRows) {
      const mapped = challengeRows.map(c =>
        dbToChallenge(c, ruleRows.filter(r => r.challenge_id === c.id))
      );
      setChallenges(mapped);
    }

    if (entryRows) {
      setEntries(entryRows.map(dbToEntry));
    }
    setLoading(false);
  }

  const addChallenge = useCallback(async (c: Challenge): Promise<string | null> => {
    if (!user) return 'Not logged in';

    const { data: inserted, error } = await supabase.from('challenges').insert({
      name: c.name,
      description: c.description || null,
      start_date: c.startDate,
      end_date: c.endDate,
      user_id: user.id,
    }).select().single();

    if (error || !inserted) {
      console.error('addChallenge error:', error);
      return error?.message || 'Failed to save challenge';
    }

    if (c.rules.length > 0) {
      const ruleInserts = c.rules.map(r => ({
        challenge_id: inserted.id,
        user_id: user.id,
        name: r.name,
        recurrence: r.recurrence,
        custom_days: r.customDays || null,
        time_window: r.timeWindow,
        requires_checkbox: r.requirements.includes('checkbox'),
        requires_photo: r.requirements.includes('photo'),
        requires_video: r.requirements.includes('video'),
        requires_journal: r.requirements.includes('journal'),
        requires_mood: r.requirements.includes('mood'),
        minimum_count: r.minimumCount || null,
        reminders: r.reminders,
      }));
      const { error: rulesError } = await supabase.from('rules').insert(ruleInserts);
      if (rulesError) {
        console.error('rules insert error:', rulesError);
        return rulesError.message;
      }
    }

    await fetchAll();
    return null;
  }, [user]);

  const deleteChallenge = useCallback(async (id: string) => {
    await supabase.from('challenges').delete().eq('id', id);
    await fetchAll();
  }, []);

  const saveEntry = useCallback(async (entry: DailyEntry): Promise<string | null> => {
    if (!user) return 'Not logged in';

    const data = {
      mood: entry.mood,
      journal: entry.journal,
      ruleEntries: entry.ruleEntries,
    };

    const { error } = await supabase.from('entries').upsert({
      id: entry.id,
      user_id: user.id,
      challenge_id: entry.challengeId,
      date: entry.date,
      data: data as any,
    }, { onConflict: 'user_id,challenge_id,date' });

    if (error) {
      console.error('saveEntry error:', error);
      return error.message;
    }
    await fetchAll();
    return null;
  }, [user]);

  const getEntry = useCallback((challengeId: string, date: string) => {
    return entries.find(e => e.challengeId === challengeId && e.date === date);
  }, [entries]);

  const getEntriesForChallenge = useCallback((challengeId: string) => {
    return entries.filter(e => e.challengeId === challengeId);
  }, [entries]);

  return (
    <ChallengeContext.Provider value={{ challenges, entries, loading, addChallenge, deleteChallenge, saveEntry, getEntry, getEntriesForChallenge }}>
      {children}
    </ChallengeContext.Provider>
  );
}

export function useChallengeStore() {
  const ctx = useContext(ChallengeContext);
  if (!ctx) throw new Error('useChallengeStore must be within ChallengeProvider');
  return ctx;
}
