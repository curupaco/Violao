import type { ReactNode } from 'react';
import {
  BookOpen,
  Bookmark,
  Clock,
  Dumbbell,
  Flame,
  Gauge,
  ListMusic,
  Play,
  Radio,
  Search,
  Settings,
  Smartphone,
  Star,
  Wrench,
} from 'lucide-react';
import { getChordDiagram } from '../lib/chordDiagrams';
import { ChordDiagram, KidsFingerLegend } from './ChordDiagram';
import { FLYN_SPEECHES, FlynMascot } from './FlynMascot';

function PhoneFrame({
  children,
  activeNav,
}: {
  children: ReactNode;
  activeNav: 'repertoire' | 'exercises' | 'materials' | 'tools';
}) {
  return (
    <div className="mx-auto w-full max-w-[300px] rounded-[2.2rem] border-[3px] border-zinc-800 bg-zinc-950 p-2.5 shadow-2xl shadow-black/40">
      {/* Alto-falante superior */}
      <div className="mx-auto mb-2.5 h-1.5 w-14 rounded-full bg-zinc-800" />

      {/* Tela interna */}
      <div className="overflow-hidden rounded-[1.5rem] border border-zinc-800/80 bg-zinc-950">
        <div className="min-h-[372px] p-3">{children}</div>

        {/* Barra inferior simulada */}
        <div className="grid grid-cols-5 border-t border-zinc-800/90 bg-zinc-950/95 px-1 py-2 text-[8px] font-medium">
          <div
            className={`flex flex-col items-center gap-0.5 ${
              activeNav === 'repertoire' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <ListMusic className="h-3.5 w-3.5" />
            <span>Repertório</span>
          </div>
          <div
            className={`flex flex-col items-center gap-0.5 ${
              activeNav === 'exercises' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <Dumbbell className="h-3.5 w-3.5" />
            <span>Exercícios</span>
          </div>
          <div
            className={`flex flex-col items-center gap-0.5 ${
              activeNav === 'materials' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Materiais</span>
          </div>
          <div
            className={`flex flex-col items-center gap-0.5 ${
              activeNav === 'tools' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>Ferram.</span>
          </div>
          <div className="flex flex-col items-center gap-0.5 text-zinc-500">
            <Settings className="h-3.5 w-3.5" />
            <span>Ajustes</span>
          </div>
        </div>
      </div>

      {/* Indicador inferior */}
      <div className="mx-auto mt-2 h-1 w-20 rounded-full bg-zinc-800" />
    </div>
  );
}

export function AcousticRosetteSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 360"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Boca do violão e anéis da roseta */}
      <circle
        cx="180"
        cy="180"
        r="116"
        stroke="var(--svg-accent)"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      <circle
        cx="180"
        cy="180"
        r="104"
        stroke="var(--svg-accent)"
        strokeOpacity="0.35"
        strokeWidth="3"
        strokeDasharray="6 6"
      />
      <circle
        cx="180"
        cy="180"
        r="92"
        stroke="var(--svg-accent)"
        strokeOpacity="0.2"
        strokeWidth="1.2"
      />
      <circle
        cx="180"
        cy="180"
        r="76"
        stroke="var(--svg-fret)"
        strokeOpacity="0.6"
        strokeWidth="1.5"
      />

      {/* 6 cordas verticais sutis */}
      {[-35, -21, -7, 7, 21, 35].map((offset, idx) => (
        <line
          key={offset}
          x1={180 + offset}
          y1="12"
          x2={180 + offset}
          y2="348"
          stroke="var(--svg-string)"
          strokeOpacity="0.28"
          strokeWidth={1.6 - idx * 0.14}
        />
      ))}
    </svg>
  );
}

const PREVIEW_CHORDS = ['G', 'Em', 'C', 'D'];

export function RepertoirePhoneMockup() {
  return (
    <PhoneFrame activeNav="repertoire">
      <div className="space-y-2.5">
        {/* Topo da música */}
        <div className="flex items-center justify-between gap-2 border-b border-zinc-800/80 pb-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-zinc-100">
              Manhã de Sol
            </p>
            <p className="truncate text-[10px] text-zinc-400">
              Exemplo • Tom: G
            </p>
          </div>
          <div className="flex items-center gap-1">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-zinc-900 text-emerald-400">
              <Smartphone className="h-3 w-3" />
            </span>
            <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
              ↓ ↓ ↑ ↑ ↓ ↑
            </span>
          </div>
        </div>

        {/* Barra de diagramas reais dos acordes da música */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-2">
          <div className="mb-1.5 flex items-center justify-between text-[9px]">
            <span className="font-semibold uppercase tracking-wider text-zinc-400">
              Acordes (4)
            </span>
            <span className="rounded bg-amber-500 px-1.5 py-0.5 font-semibold text-zinc-950">
              Todos
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {PREVIEW_CHORDS.map((name) => {
              const diagram = getChordDiagram(name);
              return (
                <div
                  key={name}
                  className="flex flex-col items-center rounded-lg border border-zinc-800/80 bg-zinc-950 py-1"
                >
                  <span className="font-mono text-[10px] font-bold text-amber-300">
                    {name}
                  </span>
                  {diagram && (
                    <div className="w-[48px]">
                      <ChordDiagram
                        diagram={diagram}
                        size="xs"
                        coloredFingers={false}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Trecho da cifra alinhado */}
        <div className="space-y-2 rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-2.5 font-mono text-[11px]">
          <span className="inline-block rounded bg-amber-500/15 px-1.5 py-0.5 font-sans text-[9px] font-semibold uppercase text-amber-300">
            Refrão
          </span>
          <div>
            <p className="font-bold text-amber-400">
              G&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Em
            </p>
            <p className="text-zinc-100">Quando o dia clarear no quintal</p>
          </div>
          <div>
            <p className="font-bold text-amber-400">
              C&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;D
            </p>
            <p className="text-zinc-100">Cada acorde encontra o seu lugar</p>
          </div>
        </div>

        {/* Controles do leitor */}
        <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
          <div className="flex items-center justify-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 font-medium text-zinc-200">
            <Play className="h-3 w-3 text-amber-400" />
            Rolagem
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 font-mono font-semibold text-amber-300">
            Tom - / +
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 font-mono font-medium text-zinc-300">
            A- / A+
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}

export function ExercisesPhoneMockup() {
  const blocks = [
    { label: '1. Aquecimento', title: 'Digitação 1-2-3-4', time: '3 min', bpm: '70 BPM' },
    { label: '2. Mão Direita', title: 'Dedilhado p-i-m-a', time: '4 min', bpm: '75 BPM' },
    { label: '3. Troca de Acordes', title: 'G → Em → C → D', time: '4 min', bpm: '80 BPM' },
    { label: '4. Ritmo ou Escala', title: 'Pentatônica de Am', time: '4 min', bpm: '85 BPM' },
  ];

  return (
    <PhoneFrame activeNav="exercises">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-zinc-100">Exercícios</p>
            <p className="text-[10px] text-zinc-400">Sessão Guiada • 15 min</p>
          </div>
          <div className="flex gap-1.5 text-[10px]">
            <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 font-mono font-semibold text-zinc-200">
              <Flame className="h-3 w-3 text-amber-400" />7 dias
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 font-mono font-semibold text-zinc-200">
              <Clock className="h-3 w-3 text-emerald-400" />
              95m
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          {blocks.map((b) => (
            <div
              key={b.label}
              className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-zinc-900/60 px-2.5 py-2"
            >
              <div className="min-w-0">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-amber-400">
                  {b.label}
                </p>
                <p className="truncate text-[11px] font-bold text-zinc-100">
                  {b.title}
                </p>
              </div>
              <div className="shrink-0 text-right font-mono text-[9px]">
                <p className="font-semibold text-amber-300">{b.bpm}</p>
                <p className="text-zinc-400">{b.time}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Mini guia do braço */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-2">
          <p className="mb-1 text-[9px] font-semibold text-zinc-400">
            Guia visual do braço • 6ª corda • Casa 2 • Dedo 2
          </p>
          <div className="grid grid-cols-4 gap-1 rounded-lg border border-zinc-800 bg-zinc-950 p-1.5">
            {[1, 2, 3, 4].map((fret) => (
              <div
                key={fret}
                className="flex h-6 items-center justify-center rounded border border-zinc-800/70"
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
                    fret === 2
                      ? 'bg-amber-400 text-zinc-950'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {fret}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2 text-[11px] font-bold text-zinc-950">
          <Play className="h-3 w-3 fill-current" />
          Iniciar Sessão Guiada (15 min)
        </div>
      </div>
    </PhoneFrame>
  );
}

export function MaterialsPhoneMockup() {
  return (
    <PhoneFrame activeNav="materials">
      <div className="space-y-2.5">
        <div>
          <p className="text-xs font-bold text-zinc-100">Materiais</p>
          <p className="text-[10px] text-zinc-400">
            12 apostilas e manuais de apoio
          </p>
        </div>

        {/* Busca */}
        <div className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[10px] text-zinc-400">
          <Search className="h-3 w-3 text-zinc-500" />
          <span>CAGED, pestana, campo harmônico...</span>
        </div>

        {/* Categorias */}
        <div className="flex flex-wrap gap-1 text-[9px] font-medium">
          <span className="rounded-full bg-amber-500 px-2 py-0.5 font-semibold text-zinc-950">
            Todas (12)
          </span>
          <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-400">
            Iniciantes
          </span>
          <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-400">
            Técnica
          </span>
          <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-zinc-400">
            Teoria
          </span>
        </div>

        {/* Card de apostila com marcador */}
        <div className="space-y-2 rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-2.5">
          <div className="flex items-center justify-between text-[9px]">
            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-300">
              Teoria e Ouvido
            </span>
            <span className="text-zinc-400">46 págs</span>
          </div>
          <p className="text-[11px] font-bold text-zinc-100">
            Estudo de Campo Harmônico & CAGED
          </p>
          <div className="flex flex-wrap gap-1.5 text-[9px]">
            <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-medium text-emerald-300">
              Parou na pág. 28
            </span>
            <span className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-medium text-amber-300">
              <Bookmark className="h-2.5 w-2.5" />3 marcadores
            </span>
          </div>
        </div>

        {/* Mini leitor embutido */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-2 space-y-1.5">
          <div className="flex items-center justify-between text-[9px] text-zinc-400">
            <span>Leitor integrado • Zoom 125%</span>
            <span className="font-mono text-amber-300">p. 28 / 46</span>
          </div>
          <div className="space-y-1 rounded-lg bg-white p-2 text-[8px] text-zinc-800">
            <div className="h-1.5 w-24 rounded bg-amber-500/70" />
            <div className="h-1 w-full rounded bg-zinc-300" />
            <div className="h-1 w-5/6 rounded bg-zinc-300" />
            <div className="h-1 w-4/6 rounded bg-zinc-300" />
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}

export function ToolsPhoneMockup() {
  return (
    <PhoneFrame activeNav="tools">
      <div className="space-y-3">
        {/* Seletor de ferramentas */}
        <div className="grid grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-900 p-0.5 text-[10px] font-semibold">
          <div className="flex items-center justify-center gap-1 rounded-lg bg-amber-500 py-1.5 text-zinc-950">
            <Radio className="h-3 w-3" />
            Afinador
          </div>
          <div className="flex items-center justify-center gap-1 rounded-lg py-1.5 text-zinc-400">
            <Gauge className="h-3 w-3" />
            Metrônomo
          </div>
        </div>

        {/* Medidor semicircular */}
        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/5 p-3 text-center">
          <svg viewBox="0 0 200 100" className="mx-auto w-36 h-auto">
            <path
              d="M 20 88 A 80 80 0 0 1 180 88"
              fill="none"
              stroke="var(--svg-track)"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M 90 10 A 80 80 0 0 1 110 10"
              fill="none"
              stroke="#10b981"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <line
              x1="100"
              y1="88"
              x2="100"
              y2="18"
              stroke="#10b981"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="100" cy="88" r="5" fill="#10b981" />
          </svg>
          <p className="font-mono text-2xl font-extrabold text-emerald-400">
            A2
          </p>
          <p className="text-[10px] font-semibold text-emerald-300">
            Afinado • 110.0 Hz (0¢)
          </p>
        </div>

        {/* 6 cordas */}
        <div className="grid grid-cols-6 gap-1 text-center font-mono text-[10px]">
          {['E', 'A', 'D', 'G', 'B', 'e'].map((str, idx) => (
            <div
              key={str}
              className={`rounded-lg border py-1 font-bold ${
                idx === 1
                  ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300'
              }`}
            >
              {str}
            </div>
          ))}
        </div>

        {/* Prévia do Metrônomo */}
        <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 px-2.5 py-2">
          <div>
            <p className="text-[9px] font-semibold uppercase text-zinc-400">
              Metrônomo • 4/4
            </p>
            <p className="font-mono text-xs font-bold text-zinc-100">90 BPM</p>
          </div>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4].map((beat) => (
              <span
                key={beat}
                className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[9px] font-bold ${
                  beat === 1
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'border border-zinc-800 bg-zinc-950 text-zinc-500'
                }`}
              >
                {beat}
              </span>
            ))}
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}

export function KidsPhoneMockup() {
  const cDiagram = getChordDiagram('C');
  return (
    <div
      className="mx-auto w-full max-w-[300px] rounded-[2.2rem] border-[3px] border-[#E4B77E] bg-[#FFF0D8] p-2.5 shadow-2xl shadow-black/30 text-[#193B60]"
      style={
        {
          '--svg-nut': '#754323',
          '--svg-fret': '#DFC3A0',
          '--svg-string': '#754323',
          '--svg-muted': '#754323',
          '--svg-open': '#087F9C',
          '--color-zinc-400': '#4B627D',
        } as React.CSSProperties
      }
    >
      <div className="mx-auto mb-2.5 h-1.5 w-14 rounded-full bg-[#E4B77E]" />
      <div className="overflow-hidden rounded-[1.5rem] border border-[#F3D6AE] bg-[#FFF0D8] p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-extrabold text-[#193B60]">
              Missão do Dia
            </p>
            <p className="text-[10px] text-[#4B627D]">Com o mascote Flyn</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F47B20] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
            <Star className="h-2.5 w-2.5 fill-current" />9 ★
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-[#F47B20]/40 bg-white p-2">
          <FlynMascot mood="happy" size="sm" />
          <p className="text-[10px] font-bold leading-snug text-[#193B60]">
            {FLYN_SPEECHES.missionComplete}
          </p>
        </div>

        <div className="space-y-1 text-[10px] font-bold">
          <div className="flex items-center justify-between rounded-xl bg-emerald-500/15 px-2.5 py-1.5 text-emerald-800">
            <span>✓ 1. Acordar o Violão</span>
            <span>OK</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-emerald-500/15 px-2.5 py-1.5 text-emerald-800">
            <span>✓ 2. Brilha Brilha (1 Corda)</span>
            <span>OK</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#F3D6AE] bg-white px-2.5 py-1.5 text-[#193B60]">
            <span>3. Tocar 1 Música</span>
            <span className="rounded bg-[#087F9C] px-1.5 py-0.5 text-[9px] text-white">
              Abrir
            </span>
          </div>
        </div>

        {cDiagram && (
          <div className="rounded-xl border border-[#F3D6AE] bg-white p-2 space-y-1">
            <KidsFingerLegend />
            <div className="mx-auto w-[62px]">
              <ChordDiagram diagram={cDiagram} size="xs" coloredFingers />
            </div>
          </div>
        )}
      </div>
      <div className="mx-auto mt-2 h-1 w-20 rounded-full bg-[#E4B77E]" />
    </div>
  );
}
