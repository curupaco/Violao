# Violão — Cifras & Estudos (PWA)

Aplicativo web pessoal (PWA) mobile-first em dark mode para gerenciar, importar e ler cifras simplificadas no formato **ChordPro**, com suporte offline e **Screen Wake Lock API** para manter a tela do celular acesa durante o treino.

## Stack
- **Frontend:** React 19 + Vite + TypeScript + Tailwind CSS v4
- **PWA / Offline:** `vite-plugin-pwa` (Workbox) + cache local em `localStorage`
- **Motor de Cifras:** `chordsheetjs` (ChordPro, transposição e conversão de cifras coladas)
- **Backend / Auth:** Supabase (PostgreSQL + RLS + Supabase Auth)
- **Hospedagem:** Cloudflare Pages (`public/_redirects`)

## Configuração Local

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Configure o banco de dados no Supabase:
   - Abra o **SQL Editor** no seu projeto Supabase.
   - Execute o conteúdo de `supabase/schema.sql`.
   - Em **Authentication → Users**, crie o seu usuário pessoal (e-mail e senha).

3. Configure as variáveis de ambiente:
   ```bash
   cp .env.example .env
   ```
   Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no arquivo `.env`.

4. Rode em desenvolvimento:
   ```bash
   npm run dev
   ```

## Deploy no Cloudflare Pages
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Environment variables:** `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`
- O arquivo `public/_redirects` (`/* /index.html 200`) já está configurado para SPA routing.
