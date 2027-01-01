# Violão — Cifras & Estudos (PWA)

Aplicativo web pessoal (PWA) mobile-first com tema escuro/claro para organizar repertório de cifras em **ChordPro**, praticar técnica com sessões guiadas, consultar apostilas de apoio e usar afinador e metrônomo em um único lugar — com suporte offline e **Screen Wake Lock** para manter a tela acesa durante o estudo.

> **Quer apresentar o aplicativo para alunos, professores ou músicos?**  
> Veja o guia completo de uso e apresentação em **[documentation.md](./documentation.md)** (sem jargão técnico).

## Módulos do Aplicativo

1. **Repertório (`/`, `/songs/new`, `/songs/:id`)**
   - Cadastro e edição em ChordPro com colagem inteligente de cifras (extração automática de título, artista, tom e batida).
   - Busca instantânea por título, artista ou tag, além de filtros por status (`Aprendendo`, `Dominada`, `Fila`).
   - Leitor com transposição de tom (persistida por música), rolagem automática configurável, ajuste de fonte e **diagramas de acordes dinâmicos** exibindo apenas os acordes da música atual (modos *Todos*, *1 linha* ou *Ocultar*, fixáveis no topo ou rodapé, e modal ampliado ao tocar no acorde).

2. **Exercícios (`/exercises`)**
   - **Sessão Guiada:** rotina configurável em 4 blocos (Aquecimento, Mão Direita, Troca de Acordes e Ritmo/Escala), com atalhos de 10, 15 ou 20 minutos, transição automática de 5s com aviso sonoro e troca de acordes conectada às músicas do repertório.
   - **Biblioteca Livre:** 46 exercícios divididos em 5 categorias e níveis progressivos, com guia visual animado do braço, padrão de batida/dedilhado, metrônomo integrado, Tap Tempo, recorde de BPM, sugestão de `+5 BPM` e histórico de sequência e tempo semanal.

3. **Materiais (`/materials`, `/materials/:id`)**
   - Acervo organizado com **12 apostilas em PDF** distribuídas em 4 categorias (*Iniciantes*, *Técnica*, *Teoria e Ouvido*, *Cifras e Repertório*).
   - Busca instantânea por título, autor ou assunto, leitor PDF embutido (`pdfjs-dist`) com carregamento sob demanda, zoom, salto por página, retomada automática da última página lida, **marcadores nomeados** e opções de abrir em nova aba ou baixar.

4. **Ferramentas (`/tools`)**
   - Tela unificada com troca rápida entre **Afinador** (detecção de pitch YIN em tempo real, modo Violão `EADGBE` com trava de corda e tom de referência + modo Cromático) e **Metrônomo** (Web Audio lookahead, 30–240 BPM, Tap Tempo, compassos `2/4` a `6/8` e subdivisão).

5. **Ajustes (`/settings`)**
   - Alternância de tema claro/escuro (também acessível no cabeçalho de todos os módulos), toggle **Modo Kids (com o Flyn)**, tamanho padrão da fonte, backup do repertório em `.json` e saída da conta.

6. **Modo Kids (com o mascote Flyn)**
   - Tema exclusivo `data-theme="kids"` com paleta lúdica (creme, laranja, azul petróleo e marinho), sem afetar o modo adulto (`dark`/`light`).
   - Mascote vetorial em camadas (`FlynMascot.tsx`) com 6 expressões (`idle`, `happy`, `confused`, `beat`, `thumbsup`, `sleepy`) e suporte opcional a sprites `/assets/flyn/flyn-{mood}.webp`.
   - Dedos coloridos nos diagramas de acordes (`1` azul petróleo, `2` verde, `3` laranja, `4` roxo) + mini legenda.
   - Filtro por flags `is_kids` e `one_string` (badge **1 Corda**) em músicas e exercícios (incluindo 4 exercícios dedicados de 1 corda).
   - Gamificação offline-first: **Missão do Dia** em 3 passos (`+3 estrelas`), barra **Treinos da Semana** sem punição, confete (`canvas-confetti`), arpejo de vitória via Web Audio API e **Álbum de 8 Adesivos**.

## Stack & Arquitetura

- **Frontend:** React 19 + Vite 6 + TypeScript + Tailwind CSS v4
- **PWA / Offline:** `vite-plugin-pwa` (Workbox) + cache local em `localStorage`
- **Cifras:** `chordsheetjs` (ChordPro, transposição e parser)
- **PDF:** `pdfjs-dist` (renderização em canvas sob demanda)
- **Áudio & Gamificação:** Web Audio API (afinador YIN, metrônomo lookahead e arpejo de vitória) + `canvas-confetti`
- **Backend / Auth:** Supabase (PostgreSQL + RLS + Supabase Auth)
- **Hospedagem:** Cloudflare Pages (`public/_redirects`)

```mermaid
flowchart LR
  UI["App PWA (React + Vite)"] -->|"Leitura e escrita imediata"| Cache["Cache Local (localStorage)"]
  UI -->|"Sincronização autenticada (RLS)"| DB["Supabase PostgreSQL"]
  UI -->|"Carregamento sob demanda"| PDFs["Apostilas estáticas (public/materials)"]
  SW["Service Worker (Workbox)"] -->|"App Shell offline"| UI
```

## Configuração Local

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Configure o banco de dados no Supabase:
   - Abra o **SQL Editor** do seu projeto Supabase.
   - Execute todo o script `supabase/schema.sql` (cria as tabelas `songs` com flags `is_kids`/`one_string`, `practice_sessions`, `exercise_progress`, `material_progress` e `kids_progress` com políticas RLS e `grant`s explícitos para `authenticated`).
   - Em **Authentication → Users**, crie o usuário pessoal (e-mail e senha).

3. Configure as variáveis de ambiente:
   ```bash
   cp .env.example .env
   ```
   Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no `.env` (nunca coloque senhas de banco em variáveis `VITE_*`).

4. Execute os comandos de desenvolvimento e verificação:
   ```bash
   npm run dev
   npm run typecheck
   npm run build
   ```

## Deploy no Cloudflare Pages

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Environment variables:** `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`
- **SPA Routing:** `public/_redirects` (`/* /index.html 200`) já está configurado.
- **Arquivos estáticos:** os PDFs em `public/materials/` devem respeitar o limite de **25 MiB por arquivo** do Cloudflare Pages.
