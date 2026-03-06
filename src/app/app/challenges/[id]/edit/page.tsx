'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useChallengeStore } from '@/stores/challengeStore';
import { Rule, Recurrence, RequirementType, TimeWindow } from '@/types/challenge';
import { ArrowLeft, Plus, Trash2, Check, AlertTriangle, Loader2 } from 'lucide-react';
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

export default function EditChallengePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const { challenges, updateChallenge, deleteChallenge, loading } = useChallengeStore();

  const challenge = challenges.find(c => c.id === id);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [rules, setRules] = useState<Rule[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [ruleToDelete, setRuleToDelete] = useState<string | null>(null);

  useEffect(() => {
    if (challenge) {
      setName(challenge.name);
      setDescription(challenge.description || '');
      setStartDate(challenge.startDate);
      setEndDate(challenge.endDate);
      setRules(challenge.rules.map(r => ({ ...r })));
    }
  }, [challenge?.id]);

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

  const confirmDeleteRule = (ruleId: string) => setRuleToDelete(ruleId);

  const doDeleteRule = () => {
    if (!ruleToDelete) return;
    setRules(prev => prev.filter(r => r.id !== ruleToDelete));
    setRuleToDelete(null);
  };

  const handleSave = async () => {
    if (!name.trim() || !endDate) return;
    setSaving(true);
    setSaveError('');
    const err = await updateChallenge(
      id,
      { name: name.trim(), description: description.trim() || undefined, startDate, endDate },
      rules.filter(r => r.name.trim())
    );
    setSaving(false);
    if (err) {
      setSaveError(err);
    } else {
      router.push('/app');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    const err = await deleteChallenge(id);
    setDeleting(false);
    if (err) {
      setSaveError(err);
      setShowDeleteConfirm(false);
    } else {
      router.replace('/app');
    }
  };

  const canSave = name.trim() && endDate && rules.some(r => r.name.trim());

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="px-4 pt-12 max-w-lg mx-auto text-center animate-fade-in">
        <p className="text-muted-foreground mb-4">Challenge not found.</p>
        <button onClick={() => router.push('/app')} className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold text-sm">
          Go Home
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-6 max-w-lg mx-auto animate-fade-in">
      {/* Delete rule confirm */}
      {ruleToDelete && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center px-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full space-y-4">
            <div className="flex items-center gap-3">
              <AlertTriangle size={22} className="text-destructive shrink-0" />
              <p className="font-semibold text-sm">Delete this rule?</p>
            </div>
            <p className="text-muted-foreground text-xs">This will remove the rule from the challenge. Existing check-in data referencing it will be ignored.</p>
            <div className="flex gap-3">
              <button onClick={() => setRuleToDelete(null)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-secondary text-secondary-foreground">Cancel</button>
              <button onClick={doDeleteRule} className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-destructive text-white">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete challenge confirm */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center px-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full space-y-4">
            <div className="flex items-center gap-3">
              <AlertTriangle size={22} className="text-destructive shrink-0" />
              <p className="font-semibold text-sm">Delete "{challenge.name}"?</p>
            </div>
            <p className="text-muted-foreground text-xs">This will permanently delete the challenge, all its rules, and all check-in history. This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-secondary text-secondary-foreground">Cancel</button>
              <button onClick={handleDelete} disabled={deleting} className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-destructive text-white flex items-center justify-center gap-2 disabled:opacity-60">
                {deleting && <Loader2 size={14} className="animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-xl font-black uppercase flex-1">Edit Challenge</h1>
        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-destructive bg-destructive/10 hover:bg-destructive/20 transition-colors"
        >
          <Trash2 size={14} /> Delete
        </button>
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
                <button
                  onClick={() => rules.length > 1 ? confirmDeleteRule(rule.id) : undefined}
                  className={`transition-colors ${rules.length > 1 ? 'text-muted-foreground hover:text-destructive' : 'text-muted-foreground/20 cursor-not-allowed'}`}
                  title={rules.length === 1 ? 'At least one rule required' : 'Delete rule'}
                >
                  <Trash2 size={16} />
                </button>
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

              {rule.recurrence === 'custom' && (
                <div className="flex gap-1.5 flex-wrap">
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

              {/* Time window */}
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

      {saveError && (
        <p className="text-destructive text-xs font-semibold mb-3 px-1">Error: {saveError}</p>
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
        {saving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
    </div>
  );
}
