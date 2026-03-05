'use client';

import { ReactNode, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useAuth } from '@/contexts/AuthContext';
import {
  Home, PlusCircle, CheckSquare, Calendar, TrendingUp,
  Menu, X, Sun, Moon, LogOut,
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/app', icon: Home, label: 'Home' },
  { path: '/app/new', icon: PlusCircle, label: 'Create' },
  { path: '/app/check-in', icon: CheckSquare, label: 'Check-in' },
  { path: '/app/calendar', icon: Calendar, label: 'Calendar' },
  { path: '/app/progress', icon: TrendingUp, label: 'Progress' },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const avatarLetter = user?.email?.[0]?.toUpperCase() ?? '?';
  const isDark = theme === 'dark';

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    router.replace('/login');
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Floating hamburger — top right */}
      <button
        onClick={() => setMenuOpen(true)}
        className="fixed top-4 right-4 z-40 w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shadow-sm"
        aria-label="Open settings"
      >
        <Menu size={20} />
      </button>

      {/* Page content */}
      <main className="flex-1 pb-20 overflow-y-auto">
        {children}
      </main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-lg border-t border-border safe-bottom z-30">
        <div className="flex items-center justify-around max-w-lg mx-auto h-16">
          {NAV_ITEMS.map(({ path, icon: Icon, label }) => {
            const active = pathname === path;
            return (
              <button
                key={path}
                onClick={() => router.push(path)}
                className={`flex flex-col items-center gap-1 px-3 py-1 rounded-lg transition-colors ${
                  active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon size={22} strokeWidth={active ? 2.5 : 1.8} />
                <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Settings panel */}
      {menuOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
          />

          {/* Slide-in panel from right */}
          <div className="fixed top-0 right-0 bottom-0 z-50 w-72 bg-card border-l border-border flex flex-col shadow-2xl animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border">
              <span className="font-black uppercase text-sm tracking-widest">Settings</span>
              <button
                onClick={() => setMenuOpen(false)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Profile */}
            <div className="px-5 py-5 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-black text-xl shrink-0">
                  {avatarLetter}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mb-0.5">Signed in as</p>
                  <p className="text-sm font-semibold truncate">{user?.email}</p>
                </div>
              </div>
            </div>

            {/* Options */}
            <div className="flex-1 px-5 py-5 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2">Appearance</p>
              <button
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-secondary hover:bg-secondary/70 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {isDark
                    ? <Moon size={17} className="text-primary" />
                    : <Sun size={17} className="text-primary" />}
                  <span className="text-sm font-semibold">
                    {isDark ? 'Dark Mode' : 'Light Mode'}
                  </span>
                </div>
                <div className={`relative w-11 h-6 rounded-full transition-colors ${isDark ? 'bg-primary' : 'bg-muted-foreground/30'}`}>
                  <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${isDark ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </div>
              </button>
            </div>

            {/* Sign out */}
            <div className="px-5 pb-10 pt-2">
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-destructive bg-destructive/10 hover:bg-destructive/20 transition-colors font-semibold text-sm"
              >
                <LogOut size={17} />
                Sign Out
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
