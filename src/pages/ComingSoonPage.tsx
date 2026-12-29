import { Construction } from 'lucide-react';
import { BottomNav } from '../components/BottomNav';

interface ComingSoonPageProps {
  title: string;
  description: string;
}

export function ComingSoonPage({ title, description }: ComingSoonPageProps) {
  return (
    <div className="min-h-screen bg-zinc-950 pb-24 pt-safe">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 px-4 py-3.5 backdrop-blur-md">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-lg font-bold tracking-tight text-zinc-100">
            {title}
          </h1>
        </div>
      </header>

      <main className="mx-auto flex max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/25 bg-amber-500/10 text-amber-400">
          <Construction className="h-7 w-7" />
        </div>
        <h2 className="text-base font-semibold text-zinc-100">
          Módulo em breve
        </h2>
        <p className="mt-2 max-w-xs text-sm text-zinc-400">{description}</p>
      </main>

      <BottomNav />
    </div>
  );
}
