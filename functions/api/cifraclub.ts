import {
  fetchAndExtractCifraClub,
  verifySupabaseToken,
} from '../../shared/cifraclub';

interface PagesContext {
  request: Request;
  env: Record<string, string | undefined>;
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { request, env } = context;

  const supabaseUrl = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY;

  const isAuthorized = await verifySupabaseToken(
    request.headers.get('Authorization'),
    supabaseUrl,
    supabaseAnonKey,
  );

  if (!isAuthorized) {
    return Response.json(
      { error: 'Não autorizado. Faça login novamente.' },
      { status: 401 },
    );
  }

  const targetUrl = new URL(request.url).searchParams.get('url');
  if (!targetUrl) {
    return Response.json(
      { error: 'Informe a URL do Cifra Club.' },
      { status: 400 },
    );
  }

  try {
    const result = await fetchAndExtractCifraClub(targetUrl);
    return Response.json(result, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Erro ao importar cifra do Cifra Club.';
    return Response.json({ error: message }, { status: 422 });
  }
}
