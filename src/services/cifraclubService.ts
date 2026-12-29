import type { CifraClubImportResult } from '../../shared/cifraclub';
import { supabase } from '../lib/supabase';

export type { CifraClubImportResult };

export async function importFromCifraClub(
  url: string,
): Promise<CifraClubImportResult> {
  if (!supabase) {
    throw new Error('Supabase não configurado.');
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const accessToken = session?.access_token;
  if (!accessToken) {
    throw new Error('Sessão expirada. Faça login novamente.');
  }

  const res = await fetch(
    `/api/cifraclub?url=${encodeURIComponent(url.trim())}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const errorMessage =
      payload &&
      typeof payload === 'object' &&
      'error' in payload &&
      typeof (payload as { error?: unknown }).error === 'string'
        ? (payload as { error: string }).error
        : 'Falha ao importar cifra do Cifra Club.';
    throw new Error(errorMessage);
  }

  return payload as CifraClubImportResult;
}
