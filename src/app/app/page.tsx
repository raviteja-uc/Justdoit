'use client';

import { useRouter } from 'next/navigation';
import { useChallengeStore } from '@/stores/challengeStore';
import { PlusCircle, Flame, ChevronRight, Zap, Pencil } from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function HomePage() {
  const { challenges } = useChallengeStore();
  const router = useRouter();
  const today = format(new Date(), 'yyyy-MM-dd');

  const activeChallenges = challenges.filter(c => today >= c.startDate && today <= c.endDate);

  return (
    <div className="px-4 pt-12 pb-6 max-w-lg mx-auto animate-fade-in">
      <div className="mb-8">
        <h1 className="text-4xl font-black uppercase leading-none">
          Just Do It<span className="text-primary">.</span>
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {format(new Date(), 'EEEE, MMMM d')}
        </p>
      </div>

      {activeChallenges.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
            <Zap className="text-primary" size={28} />
          </div>
          <h2 className="text-xl font-bold mb-2">No active challenges</h2>
          <p className="text-muted-foreground text-sm mb-6 max-w-[260px]">
            Create your first challenge and start building unstoppable habits.
          </p>
          <button
            onClick={() => router.push('/app/new')}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold text-sm uppercase tracking-wide hover:opacity-90 transition-opacity"
          >
            <PlusCircle size={18} />
            New Challenge
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
              Active Challenges
            </h2>
            <button
              onClick={() => router.push('/app/new')}
              className="text-primary hover:opacity-80 transition-opacity"
            >
              <PlusCircle size={20} />
            </button>
          </div>

          {activeChallenges.map(challenge => (
            <div key={challenge.id} className="w-full bg-card border border-border rounded-xl p-4 flex items-center justify-between">
              <button
                onClick={() => router.push(`/app/check-in?id=${challenge.id}`)}
                className="flex items-center gap-3 flex-1 text-left min-w-0"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Flame className="text-primary" size={20} />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">{challenge.name}</p>
                  <p className="text-muted-foreground text-xs">
                    {challenge.rules.length} rule{challenge.rules.length !== 1 ? 's' : ''} · ends {format(parseISO(challenge.endDate), 'MMM d')}
                  </p>
                </div>
              </button>
              <div className="flex items-center gap-1 shrink-0 ml-2">
                <button
                  onClick={() => router.push(`/app/challenges/${challenge.id}/edit`)}
                  className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                  title="Edit challenge"
                >
                  <Pencil size={15} />
                </button>
                <ChevronRight size={18} className="text-muted-foreground" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
