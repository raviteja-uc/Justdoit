import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 text-center">
      <div>
        <h1 className="text-6xl font-black text-primary mb-4">404</h1>
        <p className="text-muted-foreground mb-6">Page not found.</p>
        <Link
          href="/app"
          className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold text-sm"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}
