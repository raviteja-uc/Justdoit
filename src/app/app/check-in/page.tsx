'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useChallengeStore } from '@/stores/challengeStore';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { MoodType, MOOD_CONFIG, RuleEntry, DailyEntry } from '@/types/challenge';
import { format } from 'date-fns';
import { ArrowLeft, Camera, Video, Save, ImageIcon } from 'lucide-react';

function buildRuleEntries(ruleIds: string[], existingEntry?: DailyEntry): RuleEntry[] {
  return ruleIds.map(ruleId => {
    const existingRule = existingEntry?.ruleEntries.find(re => re.ruleId === ruleId);
    return {
      ruleId,
      completed: existingRule?.completed ?? false,
      photoUrl: existingRule?.photoUrl,
      videoUrl: existingRule?.videoUrl,
    };
  });
}

async function getSignedUrl(path: string): Promise<string> {
  const { data } = await supabase.storage.from('checkin-media').createSignedUrl(path, 3600);
  return data?.signedUrl || '';
}

function DailyCheckinContent() {
  const params = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { challenges, getEntry, saveEntry } = useChallengeStore();

  const challengeId = params.get('id') || '';
  const dateParam = params.get('date') || format(new Date(), 'yyyy-MM-dd');

  const challenge = challenges.find(c => c.id === challengeId);
  const existingEntry = getEntry(challengeId, dateParam);

  const [mood, setMood] = useState<MoodType | undefined>(existingEntry?.mood);
  const [journal, setJournal] = useState(existingEntry?.journal || '');
  const [ruleEntries, setRuleEntries] = useState<RuleEntry[]>(
    buildRuleEntries((challenge?.rules || []).map(r => r.id), existingEntry)
  );
  const [photoPreview, setPhotoPreview] = useState<Record<string, string>>({});
  const [videoPreview, setVideoPreview] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (!challenge) {
      setMood(undefined);
      setJournal('');
      setRuleEntries([]);
      setPhotoPreview({});
      setVideoPreview({});
      return;
    }

    const built = buildRuleEntries(challenge.rules.map(r => r.id), existingEntry);
    setMood(existingEntry?.mood);
    setJournal(existingEntry?.journal || '');
    setRuleEntries(built);

    built.forEach(re => {
      if (re.photoUrl) {
        getSignedUrl(re.photoUrl).then(url => {
          if (url) setPhotoPreview(prev => ({ ...prev, [re.ruleId]: url }));
        });
      }
      if (re.videoUrl) {
        getSignedUrl(re.videoUrl).then(url => {
          if (url) setVideoPreview(prev => ({ ...prev, [re.ruleId]: url }));
        });
      }
    });
  }, [challengeId, dateParam, challenge, existingEntry]);

  const toggleRule = (ruleId: string) => {
    setRuleEntries(prev => prev.map(re => (re.ruleId === ruleId ? { ...re, completed: !re.completed } : re)));
  };

  const uploadMedia = async (file: File): Promise<{ path: string; previewUrl: string } | null> => {
    if (!user) return null;
    const ext = file.name.split('.').pop();
    const path = `${user.id}/${challengeId}/${dateParam}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from('checkin-media').upload(path, file);
    if (error) { console.error(error); return null; }
    const previewUrl = await getSignedUrl(path);
    return { path, previewUrl };
  };

  const photoLibraryRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const photoCameraRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const videoRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleMediaFile = async (file: File, ruleId: string, type: 'photo' | 'video') => {
    const result = await uploadMedia(file);
    if (result) {
      if (type === 'photo') {
        setRuleEntries(prev => prev.map(re => (re.ruleId === ruleId ? { ...re, photoUrl: result.path } : re)));
        if (result.previewUrl) setPhotoPreview(prev => ({ ...prev, [ruleId]: result.previewUrl }));
      } else {
        setRuleEntries(prev => prev.map(re => (re.ruleId === ruleId ? { ...re, videoUrl: result.path } : re)));
        if (result.previewUrl) setVideoPreview(prev => ({ ...prev, [ruleId]: result.previewUrl }));
      }
    }
  };

  const handleSave = async () => {
    if (!challenge) return;
    setSaveError('');
    const entry: DailyEntry = {
      id: existingEntry?.id || crypto.randomUUID(),
      challengeId,
      date: dateParam,
      mood,
      journal: journal.trim() || undefined,
      ruleEntries,
      createdAt: existingEntry?.createdAt || new Date().toISOString(),
    };
    const err = await saveEntry(entry);
    if (err) {
      setSaveError(err);
    } else {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  if (!challenge) {
    return (
      <div className="px-4 pt-12 max-w-lg mx-auto text-center animate-fade-in">
        <p className="text-muted-foreground mb-4">Select a challenge to check in.</p>
        {challenges.length > 0 ? (
          <div className="space-y-2">
            {challenges.map(c => (
              <button
                key={c.id}
                onClick={() => router.push(`/app/check-in?id=${c.id}`)}
                className="w-full bg-card border border-border rounded-xl p-4 text-left font-semibold text-sm card-hover"
              >
                {c.name}
              </button>
            ))}
          </div>
        ) : (
          <button onClick={() => router.push('/app/new')} className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold text-sm">
            Create a Challenge First
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="px-4 pt-6 pb-6 max-w-lg mx-auto animate-fade-in">
      <div className="flex items-center gap-3 mb-1">
        <button onClick={() => router.push('/app')} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-xl font-black uppercase truncate">{challenge.name}</h1>
      </div>
      <p className="text-muted-foreground text-xs mb-6 ml-9">
        {format(new Date(dateParam + 'T00:00:00'), 'EEEE, MMMM d, yyyy')}
      </p>

      {/* Rules */}
      <div className="space-y-3 mb-6">
        <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Today's Rules</h2>
        {challenge.rules.map(rule => {
          const entry = ruleEntries.find(re => re.ruleId === rule.id);
          return (
            <div key={rule.id} className="bg-card border border-border rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => toggleRule(rule.id)}
                  className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all ${
                    entry?.completed
                      ? 'bg-primary border-primary'
                      : 'border-muted-foreground/40 hover:border-primary/60'
                  }`}
                >
                  {entry?.completed && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-primary-foreground">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>
                <span className={`font-semibold text-sm ${entry?.completed ? 'line-through text-muted-foreground' : ''}`}>
                  {rule.name}
                </span>
              </div>

              <div className="ml-9 space-y-2">
                {rule.requirements.includes('photo') && (
                  <div>
                    {/* Hidden inputs: one for library (no capture), one for camera */}
                    <input
                      ref={el => { photoLibraryRefs.current[rule.id] = el; }}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async e => {
                        const file = e.target.files?.[0];
                        if (file) await handleMediaFile(file, rule.id, 'photo');
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={el => { photoCameraRefs.current[rule.id] = el; }}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={async e => {
                        const file = e.target.files?.[0];
                        if (file) await handleMediaFile(file, rule.id, 'photo');
                        e.target.value = '';
                      }}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => photoLibraryRefs.current[rule.id]?.click()}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          entry?.photoUrl ? 'bg-[hsl(var(--status-complete)/0.2)] text-[hsl(var(--status-complete))]' : 'bg-secondary text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <ImageIcon size={14} /> {entry?.photoUrl ? 'Change Photo' : 'Choose Photo'}
                      </button>
                      <button
                        onClick={() => photoCameraRefs.current[rule.id]?.click()}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <Camera size={14} /> Take Photo
                      </button>
                    </div>
                    {photoPreview[rule.id] && (
                      <img
                        src={photoPreview[rule.id]}
                        alt="Progress photo"
                        className="mt-2 w-full max-h-48 object-cover rounded-lg border border-border"
                      />
                    )}
                  </div>
                )}
                {rule.requirements.includes('video') && (
                  <div>
                    <input
                      ref={el => { videoRefs.current[rule.id] = el; }}
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={async e => {
                        const file = e.target.files?.[0];
                        if (file) await handleMediaFile(file, rule.id, 'video');
                        e.target.value = '';
                      }}
                    />
                    <button
                      onClick={() => videoRefs.current[rule.id]?.click()}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        entry?.videoUrl ? 'bg-[hsl(var(--status-complete)/0.2)] text-[hsl(var(--status-complete))]' : 'bg-secondary text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Video size={14} /> {entry?.videoUrl ? 'Change Video' : 'Video'}
                    </button>
                    {videoPreview[rule.id] && (
                      <video
                        src={videoPreview[rule.id]}
                        controls
                        className="mt-2 w-full max-h-48 rounded-lg border border-border"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Mood */}
      {challenge.rules.some(r => r.requirements.includes('mood')) && (
        <div className="mb-6">
          <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">How are you feeling?</h2>
          <div className="flex gap-2 justify-between">
            {(Object.entries(MOOD_CONFIG) as [MoodType, typeof MOOD_CONFIG[MoodType]][]).map(([key, cfg]) => (
              <button
                key={key}
                onClick={() => setMood(key)}
                className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-xl transition-all ${
                  mood === key
                    ? `${cfg.colorClass}/20 ring-2 ring-offset-1 ring-offset-background ring-current`
                    : 'bg-secondary hover:bg-secondary/80'
                }`}
              >
                <span className="text-xl">{cfg.emoji}</span>
                <span className="text-[10px] font-semibold">{cfg.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Journal */}
      {challenge.rules.some(r => r.requirements.includes('journal')) && (
        <div className="mb-6">
          <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">Journal</h2>
          <textarea
            value={journal}
            onChange={e => setJournal(e.target.value)}
            placeholder="Write about your day..."
            rows={4}
            className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground/50 resize-none"
          />
        </div>
      )}

      {/* Save */}
      {saveError && (
        <p className="text-destructive text-xs font-semibold mb-3 px-1">Error: {saveError}</p>
      )}
      <button
        onClick={handleSave}
        className={`w-full py-3.5 rounded-xl font-bold uppercase tracking-wide text-sm flex items-center justify-center gap-2 transition-all ${
          saved
            ? 'bg-[hsl(var(--status-complete))] text-primary-foreground'
            : 'bg-primary text-primary-foreground hover:opacity-90'
        }`}
      >
        <Save size={18} />
        {saved ? 'Saved!' : 'Save Entry'}
      </button>
    </div>
  );
}

export default function CheckInPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <DailyCheckinContent />
    </Suspense>
  );
}
