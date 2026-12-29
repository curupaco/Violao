import { Database, Terminal } from 'lucide-react';

export function SupabaseSetupNotice() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6 text-zinc-100">
      <div className="w-full max-w-md space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Configure o Supabase</h1>
            <p className="text-xs text-zinc-400">
              Variáveis de ambiente ausentes
            </p>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-zinc-300">
          Para iniciar o aplicativo <strong>Violão</strong>, copie o arquivo{' '}
          <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-amber-300">
            .env.example
          </code>{' '}
          para{' '}
          <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-amber-300">
            .env
          </code>{' '}
          e preencha as credenciais do seu projeto Supabase:
        </p>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 font-mono text-xs text-zinc-300">
          <div className="mb-2 flex items-center gap-1.5 text-zinc-500">
            <Terminal className="h-3.5 w-3.5" />
            <span>.env</span>
          </div>
          <pre className="overflow-x-auto leading-relaxed">
{`VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon`}
          </pre>
        </div>

        <p className="text-xs text-zinc-400">
          Em seguida, execute o script{' '}
          <code className="text-zinc-200">supabase/schema.sql</code> no SQL
          Editor do Supabase e reinicie o servidor Vite.
        </p>
      </div>
    </div>
  );
}
