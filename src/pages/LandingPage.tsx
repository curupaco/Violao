import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Dumbbell,
  Layers,
  ListMusic,
  MessageCircle,
  MoreVertical,
  Music2,
  Settings,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
  Wrench,
} from 'lucide-react';
import {
  AcousticRosetteSvg,
  ExercisesPhoneMockup,
  KidsPhoneMockup,
  MaterialsPhoneMockup,
  RepertoirePhoneMockup,
  ToolsPhoneMockup,
} from '../components/LandingMockups';
import { ThemeToggleButton } from '../components/ThemeToggleButton';

const WHATSAPP_MESSAGE =
  'Olá! Vi a apresentação do app Violão — Cifras & Estudos e gostaria de saber mais.';
const WHATSAPP_URL = `https://wa.me/5511966989160?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Zero anúncios ou distrações',
    description:
      'Interface limpa, feita apenas para você enxergar a cifra, os acordes e o ritmo sem pop-ups atrapalhando no meio da música.',
  },
  {
    icon: Smartphone,
    title: 'Tela sempre acesa',
    description:
      'Enquanto você lê uma música, pratica um exercício ou consulta uma apostila, a tela permanece ligada automaticamente.',
  },
  {
    icon: WifiOff,
    title: 'Funciona offline e sincronizado',
    description:
      'Estude em viagens, sítios ou salas de ensaio sem internet. Quando voltar a conectar, tudo sincroniza entre celular e computador.',
  },
  {
    icon: Layers,
    title: 'Tudo conectado em um só lugar',
    description:
      'Os acordes da cifra são desenhados na hora, e os treinos de troca de acordes puxam músicas direto do seu repertório.',
  },
];

const DAILY_STEPS = [
  {
    step: '01',
    title: 'Afinar o violão',
    duration: '1 min',
    description:
      'Abra Ferramentas e afine corda por corda pelo microfone ou ouvindo a nota de referência.',
  },
  {
    step: '02',
    title: 'Sessão Guiada',
    duration: '15 min',
    description:
      'Passe pelos 4 blocos (Aquecimento, Mão Direita, Troca de Acordes e Ritmo/Escala) no seu BPM atual.',
  },
  {
    step: '03',
    title: 'Tirar dúvidas nos Materiais',
    duration: 'Sob demanda',
    description:
      'Consulte rapidamente o marcador de Campo Harmônico, pestana ou escalas sem sair do app.',
  },
  {
    step: '04',
    title: 'Tocar no Repertório',
    duration: '5+ min',
    description:
      'Finalize aplicando o que treinou em 1 ou 2 músicas com rolagem automática e diagramas na tela.',
  },
];

export function LandingPage() {
  useEffect(() => {
    const prev = document.title;
    document.title = 'Conheça o Violão — Cifras & Estudos';
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 overflow-x-hidden">
      {/* Cabeçalho fixo */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md pt-safe">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#topo" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/15 text-amber-400">
              <Music2 className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-zinc-100">
                Violão
              </span>
              <span className="block text-[11px] text-zinc-400">
                Cifras & Estudos
              </span>
            </div>
          </a>

          <nav className="hidden items-center gap-6 text-xs font-medium text-zinc-400 md:flex">
            <a href="#pilares" className="transition hover:text-amber-300">
              Pilares
            </a>
            <a href="#modulos" className="transition hover:text-amber-300">
              Módulos
            </a>
            <a href="#rotina" className="transition hover:text-amber-300">
              Na prática
            </a>
            <a href="#instalar" className="transition hover:text-amber-300">
              Instalar
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggleButton />
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-400"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Falar no WhatsApp</span>
              <span className="sm:hidden">WhatsApp</span>
            </a>
          </div>
        </div>
      </header>

      <main id="topo">
        {/* ==================== HERO ACÚSTICO ==================== */}
        <section className="relative border-b border-zinc-800/70">
          {/* Decoração acústica sutil */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-28 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-amber-500/10 blur-3xl" />
            <AcousticRosetteSvg className="absolute top-6 right-[-110px] h-[380px] w-[380px] opacity-60 lg:right-8" />
          </div>

          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                Para estudantes e professores de violão
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-zinc-100 sm:text-5xl sm:leading-[1.12]">
                Seu estúdio completo de violão em um{' '}
                <span className="text-amber-400">único aplicativo</span>.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">
                Reúna suas cifras simplificadas, treinos diários cronometrados,
                apostilas de apoio, afinador e metrônomo em uma experiência
                leve, sem anúncios e que funciona até sem internet.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#modulos"
                  className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-5 py-3 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400"
                >
                  Conhecer os módulos
                  <ArrowRight className="h-4 w-4" />
                </a>

                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:border-amber-500/40 hover:text-amber-300"
                >
                  <MessageCircle className="h-4 w-4 text-amber-400" />
                  Conversar no WhatsApp
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />5
                  módulos integrados
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  46 exercícios guiados
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  12 apostilas organizadas
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Modo Kids com o Flyn
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Funciona offline
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <RepertoirePhoneMockup />
            </div>
          </div>
        </section>

        {/* ==================== 4 PILARES ==================== */}
        <section
          id="pilares"
          className="border-b border-zinc-800/70 bg-zinc-900/25 py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Por que foi criado
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
                Feito para tocar, não para brigar com a tela
              </h2>
              <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
                Em vez de alternar entre cinco aplicativos diferentes na hora de
                estudar ou dar aula, você encontra todo o fluxo de prática
                conectado.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PILLARS.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-zinc-800/80 bg-zinc-900/55 p-5 space-y-3"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-zinc-100">{title}</h3>
                  <p className="text-xs leading-relaxed text-zinc-400">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== VITRINE DOS 5 MÓDULOS ==================== */}
        <section id="modulos" className="border-b border-zinc-800/70 py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-16">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Conheça por dentro
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
                Os 5 módulos do aplicativo
              </h2>
              <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
                Cada aba foi desenhada para um momento específico do estudo com
                o violão.
              </p>
            </div>

            {/* Módulo 1: Repertório */}
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
                  <ListMusic className="h-4 w-4" />
                  Módulo 1 • Repertório e Leitor de Cifras
                </div>
                <h3 className="text-xl font-bold text-zinc-100 sm:text-2xl">
                  Suas cifras organizadas, no seu tom e com os acordes certos na
                  tela
                </h3>
                <p className="text-sm leading-relaxed text-zinc-300">
                  Ao colar uma cifra, o aplicativo preenche automaticamente
                  título, artista, tom e sugestão de batida. Você organiza por
                  fase de estudo (Aprendendo, Dominada ou Fila) e lê com total
                  conforto.
                </p>
                <ul className="space-y-2 text-xs text-zinc-300 sm:text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Diagramas inteligentes:</strong> mostra apenas os
                      acordes da música e atualiza na hora quando você muda o
                      tom.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Visual flexível:</strong> fixe os acordes no topo
                      ou embaixo, em formato <em>Todos</em>, <em>1 linha</em> ou{' '}
                      <em>Ocultar</em>, e toque em qualquer acorde para ampliar.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Rolagem automática</strong> e ajuste de tamanho da
                      letra para tocar sem tirar as mãos do violão.
                    </span>
                  </li>
                </ul>
              </div>
              <div className="lg:col-span-6">
                <RepertoirePhoneMockup />
              </div>
            </div>

            {/* Módulo 2: Exercícios */}
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="order-2 lg:order-1 lg:col-span-6">
                <ExercisesPhoneMockup />
              </div>
              <div className="order-1 space-y-4 lg:order-2 lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
                  <Dumbbell className="h-4 w-4" />
                  Módulo 2 • Exercícios Guiados & Biblioteca
                </div>
                <h3 className="text-xl font-bold text-zinc-100 sm:text-2xl">
                  Rotina diária em 4 blocos para evoluir com constância
                </h3>
                <p className="text-sm leading-relaxed text-zinc-300">
                  Ideal para quem quer estudar 10, 15 ou 20 minutos por dia com
                  direção clara: Aquecimento, Mão Direita, Troca de Acordes e
                  Ritmo ou Escala, com transição automática de 5 segundos entre
                  blocos.
                </p>
                <ul className="space-y-2 text-xs text-zinc-300 sm:text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>46 exercícios na Biblioteca Livre</strong> com
                      guia visual animado no braço do violão e padrão de
                      batida/dedilhado.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Troca de acordes real:</strong> puxe os acordes de
                      qualquer música do seu Repertório para treinar as
                      transições daquela canção.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Progresso registrado:</strong> salva seu recorde
                      de BPM, sugere subir +5 BPM e acompanha sua sequência de
                      dias.
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Módulo 3: Materiais */}
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
                  <BookOpen className="h-4 w-4" />
                  Módulo 3 • Materiais de Apoio
                </div>
                <h3 className="text-xl font-bold text-zinc-100 sm:text-2xl">
                  12 apostilas e manuais organizados para consultar na hora
                </h3>
                <p className="text-sm leading-relaxed text-zinc-300">
                  Um acervo pronto dividido em 4 categorias:{' '}
                  <strong>Iniciantes</strong>, <strong>Técnica</strong>,{' '}
                  <strong>Teoria e Ouvido</strong> e{' '}
                  <strong>Cifras e Repertório</strong>. Encontre rapidamente o
                  assunto que precisa sem perder tempo procurando arquivos.
                </p>
                <ul className="space-y-2 text-xs text-zinc-300 sm:text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Busca por assunto:</strong> digite termos como{' '}
                      <em>CAGED</em>, <em>pestana</em> ou{' '}
                      <em>campo harmônico</em> para achar a apostila certa.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Leitor integrado:</strong> abre direto no app com
                      zoom, salto por página e retomada automática de onde você
                      parou.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Marcadores nomeados:</strong> salve páginas-chave
                      (ex.: <em>Campo Harmônico — p. 28</em>) ou abra/baixe o
                      PDF quando quiser.
                    </span>
                  </li>
                </ul>
              </div>
              <div className="lg:col-span-6">
                <MaterialsPhoneMockup />
              </div>
            </div>

            {/* Módulo 4: Ferramentas */}
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="order-2 lg:order-1 lg:col-span-6">
                <ToolsPhoneMockup />
              </div>
              <div className="order-1 space-y-4 lg:order-2 lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
                  <Wrench className="h-4 w-4" />
                  Módulo 4 • Ferramentas (Afinador & Metrônomo)
                </div>
                <h3 className="text-xl font-bold text-zinc-100 sm:text-2xl">
                  Afinador preciso e metrônomo completo em um toque
                </h3>
                <p className="text-sm leading-relaxed text-zinc-300">
                  Duas ferramentas indispensáveis reunidas na mesma tela com
                  troca instantânea no topo, prontas para o início de cada
                  treino ou aula.
                </p>
                <ul className="space-y-2 text-xs text-zinc-300 sm:text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Afinador em tempo real:</strong> modo{' '}
                      <em>Violão (EADGBE)</em> com trava por corda e som de
                      referência, além do modo <em>Cromático</em>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Metrônomo de 30 a 240 BPM:</strong> pulso visual
                      com tempo forte destacado, Tap Tempo, compassos{' '}
                      <code>2/4</code> a <code>6/8</code> e subdivisão em
                      colcheias.
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Módulo 5: Modo Kids com o Flyn */}
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
                  <Sparkles className="h-4 w-4" />
                  Modo Kids • Com a raposinha Flyn
                </div>
                <h3 className="text-xl font-bold text-zinc-100 sm:text-2xl">
                  Colorido, lúdico e sem medo de errar para crianças
                </h3>
                <p className="text-sm leading-relaxed text-zinc-300">
                  Com um toque em Ajustes, o aplicativo ganha a paleta alegre do
                  Flyn, botões maiores e uma trilha diária de 3 passos com
                  estrelinhas e álbum de 8 adesivos — sem punição se pular um
                  dia.
                </p>
                <ul className="space-y-2 text-xs text-zinc-300 sm:text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Dedos coloridos nos acordes:</strong> cada dedo
                      tem uma cor fixa (1 azul, 2 verde, 3 laranja, 4 roxo) para
                      facilitar o aprendizado visual.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Músicas e treinos de 1 corda:</strong> filtre
                      apenas o conteúdo infantil com o selo{' '}
                      <em>1 Corda</em>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>Flyn no Afinador e Metrônomo:</strong> reage com
                      animações quando a corda afina ou no pulso da batida.
                    </span>
                  </li>
                </ul>
              </div>
              <div className="lg:col-span-6">
                <KidsPhoneMockup />
              </div>
            </div>

            {/* Módulo 6: Ajustes & Conforto */}
            <div className="rounded-3xl border border-zinc-800/90 bg-zinc-900/45 p-6 sm:p-8">
              <div className="grid items-center gap-6 md:grid-cols-12">
                <div className="space-y-2 md:col-span-7">
                  <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
                    <Settings className="h-3.5 w-3.5" />
                    Módulo 5 • Ajustes & Conforto Visual
                  </div>
                  <h3 className="text-xl font-bold text-zinc-100">
                    Do seu jeito em qualquer ambiente
                  </h3>
                  <p className="text-sm leading-relaxed text-zinc-300">
                    Alterne entre <strong>tema escuro e tema claro</strong> em
                    qualquer tela do aplicativo, defina o tamanho padrão da
                    letra das cifras com prévia ao vivo e faça cópia de
                    segurança do seu repertório sempre que quiser.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2.5 text-center md:col-span-5">
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5">
                    <p className="text-xs font-bold text-amber-300">Claro / Escuro</p>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      Em todas as telas
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5">
                    <p className="text-xs font-bold text-amber-300">Fonte padrão</p>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      12px até 28px
                    </p>
                  </div>
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5">
                    <p className="text-xs font-bold text-amber-300">Backup</p>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      Exportação fácil
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== ROTINA NA PRÁTICA + PROFESSORES ==================== */}
        <section
          id="rotina"
          className="border-b border-zinc-800/70 bg-zinc-900/25 py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Na prática
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
                Uma rotina de 20 minutos que realmente funciona
              </h2>
              <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
                Tanto para quem estuda sozinho quanto para professores que
                acompanham alunos entre uma aula e outra.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {DAILY_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-zinc-800/80 bg-zinc-900/55 p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-amber-400">
                      Passo {item.step}
                    </span>
                    <span className="rounded-md bg-zinc-950 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
                      {item.duration}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-zinc-100">
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-zinc-400">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5 sm:p-6">
              <h3 className="text-sm font-bold text-amber-300">
                Como professores podem usar com seus alunos
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                Padronize cifras simplificadas no tom certo da aula, indique
                metas objetivas de BPM nos exercícios (ex.: subir +5 BPM na
                semana) e aponte exatamente qual categoria ou página das
                apostilas revisar em casa.
              </p>
            </div>
          </div>
        </section>

        {/* ==================== INSTALAÇÃO NO CELULAR ==================== */}
        <section id="instalar" className="border-b border-zinc-800/70 py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Sempre à mão
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
                Instale direto na tela inicial do celular
              </h2>
              <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
                Sem precisar baixar nada da loja: funciona em tela cheia como um
                aplicativo nativo.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-zinc-100">
                  <MoreVertical className="h-4 w-4 text-amber-400" />
                  No Android (Google Chrome)
                </div>
                <ol className="space-y-1.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  <li>1. Abra o endereço do aplicativo no Chrome.</li>
                  <li>2. Toque no menu de 3 pontos no canto superior direito.</li>
                  <li>
                    3. Escolha <strong>Adicionar à tela inicial</strong> (ou{' '}
                    <strong>Instalar aplicativo</strong>) e confirme.
                  </li>
                </ol>
              </div>

              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-zinc-100">
                  <Share2 className="h-4 w-4 text-amber-400" />
                  No iPhone / iPad (Safari)
                </div>
                <ol className="space-y-1.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  <li>1. Abra o endereço do aplicativo no Safari.</li>
                  <li>
                    2. Toque no botão <strong>Compartilhar</strong> (quadrado
                    com seta para cima).
                  </li>
                  <li>
                    3. Role para baixo, toque em{' '}
                    <strong>Adicionar à Tela de Início</strong> e confirme.
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== FECHAMENTO E WHATSAPP ==================== */}
        <section className="relative py-16 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-zinc-900/70 p-7 text-center shadow-2xl sm:p-12">
              <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-amber-500/15 blur-3xl" />

              <div className="relative space-y-5">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/35 bg-amber-500/15 text-amber-400">
                  <Music2 className="h-6 w-6" />
                </div>

                <h2 className="text-2xl font-extrabold tracking-tight text-zinc-100 sm:text-3xl">
                  Quer conhecer melhor ou tirar dúvidas sobre o projeto?
                </h2>

                <p className="mx-auto max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                  Se você é estudante ou professor de violão e gostou da
                  proposta, me chame no WhatsApp para conversar e ver o
                  aplicativo funcionando de perto.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-6 py-3.5 text-sm font-bold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Falar no WhatsApp
                  </a>

                  <Link
                    to="/"
                    className="inline-flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950 px-6 py-3.5 text-sm font-semibold text-zinc-200 transition hover:border-amber-500/40 hover:text-amber-300"
                  >
                    Acessar o app
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-800/80 py-6 text-center text-xs text-zinc-500">
        Violão — Cifras & Estudos • Feito para estudar violão sem distrações.
      </footer>
    </div>
  );
}
