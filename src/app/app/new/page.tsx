'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useChallengeStore } from '@/stores/challengeStore';
import { Challenge, Rule, Recurrence, RequirementType, TimeWindow } from '@/types/challenge';
import { ArrowLeft, Plus, Trash2, Check } from 'lucide-react';
import { format } from 'date-fns';

const RECURRENCE_OPTIONS: { value: Recurrence; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'custom', label: 'Custom' },
];

const REQUIREMENT_OPTIONS: { value: RequirementType; label: string; emoji: string }[] = [
  { value: 'checkbox', label: 'Checkbox', emoji: '✅' },
  { value: 'photo', label: 'Photo', emoji: '📸' },
  { value: 'video', label: 'Video', emoji: '🎥' },
  { value: 'journal', label: 'Journal', emoji: '📝' },
  { value: 'mood', label: 'Mood', emoji: '😊' },
];

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function createEmptyRule(): Rule {
  return {
    id: crypto.randomUUID(),
    name: '',
    recurrence: 'daily',
    customDays: [],
    requirements: ['checkbox'],
    timeWindow: 'anytime',
    reminders: false,
  };
}

export default function NewChallengePage() {
  const router = useRouter();
  const { addChallenge } = useChallengeStore();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState('');
  const [rules, setRules] = useState<Rule[]>([createEmptyRule()]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const updateRule = (idx: number, patch: Partial<Rule>) => {
    setRules(prev => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const toggleRequirement = (idx: number, req: RequirementType) => {
    setRules(prev =>
      prev.map((r, i) => {
        if (i !== idx) return r;
        const has = r.requirements.includes(req);
        if (has && r.requirements.length === 1) return r;
        return { ...r, requirements: has ? r.requirements.filter(x => x !== req) : [...r.requirements, req] };
      })
    );
  };

  const toggleCustomDay = (idx: number, day: number) => {
    setRules(prev =>
      prev.map((r, i) => {
        if (i !== idx) return r;
        const days = r.customDays || [];
        return { ...r, customDays: days.includes(day) ? days.filter(d => d !== day) : [...days, day] };
      })
    );
  };

  const handleSave = async () => {
    if (!name.trim() || !endDate) return;
    setSaving(true);
    setSaveError('');
    const challenge: Challenge = {
      id: crypto.randomUUID(),
      name: name.trim(),
      description: description.trim() || undefined,
      startDate,
      endDate,
      rules: rules.filter(r => r.name.trim()),
      createdAt: new Date().toISOString(),
    };
    const err = await addChallenge(challenge);
    setSaving(false);
    if (err) {
      setSaveError(err);
    } else {
      router.push('/app');
    }
  };

  const canSave = name.trim() && endDate && rules.some(r => r.name.trim());

  return (
    <div className="px-4 pt-6 pb-6 max-w-lg mx-auto animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-xl font-black uppercase">New Challenge</h1>
      </div>

      {/* Challenge Info */}
      <div className="space-y-4 mb-8">
        <div>
          <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1.5 block">Name *</label>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g., 30-Day Fitness"
            className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground/50"
          />
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1.5 block">Description</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Optional description..."
            rows={2}
            className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground/50 resize-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1.5 block">Start *</label>
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 [color-scheme:dark]"
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1.5 block">End *</label>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 [color-scheme:dark]"
            />
          </div>
        </div>
      </div>

      {/* Rules */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Rules / Habits</h2>
          <button
            onClick={() => setRules(prev => [...prev, createEmptyRule()])}
            className="text-primary hover:opacity-80 transition-opacity"
          >
            <Plus size={20} />
          </button>
        </div>

        <div className="space-y-4">
          {rules.map((rule, idx) => (
            <div key={rule.id} className="bg-card border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <input
                  value={rule.name}
                  onChange={e => updateRule(idx, { name: e.target.value })}
                  placeholder={`Rule ${idx + 1} name`}
                  className="flex-1 bg-transparent text-sm font-semibold focus:outline-none placeholder:text-muted-foreground/50"
                />
                {rules.length > 1 && (
                  <button
                    onClick={() => setRules(prev => prev.filter((_, i) => i !== idx))}
                    className="text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>

              {/* Recurrence */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Recurrence</span>
                <div className="flex gap-2 mt-1.5 flex-wrap">
                  {RECURRENCE_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => updateRule(idx, { recurrence: opt.value })}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        rule.recurrence === opt.value
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom days */}
              {rule.recurrence === 'custom' && (
                <div className="flex gap-1.5">
                  {DAY_LABELS.map((label, day) => (
                    <button
                      key={day}
                      onClick={() => toggleCustomDay(idx, day)}
                      className={`w-9 h-9 rounded-lg text-xs font-bold transition-colors ${
                        (rule.customDays || []).includes(day)
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary text-muted-foreground'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              {/* Requirements */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Requirements</span>
                <div className="flex gap-2 mt-1.5 flex-wrap">
                  {REQUIREMENT_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => toggleRequirement(idx, opt.value)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
                        rule.requirements.includes(opt.value)
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                      }`}
                    >
                      <span>{opt.emoji}</span> {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time window + extras */}
              <div className="flex gap-3 flex-wrap">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Time</span>
                  <div className="flex gap-1.5 mt-1">
                    {(['anytime', 'morning', 'evening'] as TimeWindow[]).map(tw => (
                      <button
                        key={tw}
                        onClick={() => updateRule(idx, { timeWindow: tw })}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          rule.timeWindow === tw
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary text-muted-foreground'
                        }`}
                      >
                        {tw === 'anytime' ? '🕐 Any' : tw === 'morning' ? '🌅 AM' : '🌙 PM'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Min/week</span>
                  <input
                    type="number"
                    min={0}
                    value={rule.minimumCount || ''}
                    onChange={e => updateRule(idx, { minimumCount: e.target.value ? Number(e.target.value) : undefined })}
                    placeholder="—"
                    className="mt-1 w-16 bg-secondary rounded-lg px-2.5 py-1 text-xs text-center focus:outline-none focus:ring-1 focus:ring-primary/50"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Save */}
      {saveError && (
        <p className="text-destructive text-xs font-semibold mb-3 px-1">
          Error: {saveError}
        </p>
      )}
      <button
        onClick={handleSave}
        disabled={!canSave || saving}
        className={`w-full py-3.5 rounded-xl font-bold uppercase tracking-wide text-sm flex items-center justify-center gap-2 transition-all ${
          canSave && !saving
            ? 'bg-primary text-primary-foreground hover:opacity-90'
            : 'bg-muted text-muted-foreground cursor-not-allowed'
        }`}
      >
        <Check size={18} />
        {saving ? 'Saving...' : 'Create Challenge'}
      </button>
    </div>
  );
}
