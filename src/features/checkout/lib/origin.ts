// Comprobación de origen sin dependencias de servidor para poder probarla con `node --test`.

export type OriginCheckInput = {
  origin: string | null;
  secFetchSite: string | null;
  host: string | null;
  forwardedHost: string | null;
  siteUrl: string | undefined;
};

/** Extrae el host normalizado de un valor suelto o de una URL completa. */
function readHost(value: string | null | undefined): string | null {
  const first = value?.split(",")[0]?.trim();
  if (!first) return null;
  try {
    return new URL(first.includes("://") ? first : `https://${first}`).host;
  } catch {
    return null;
  }
}

/**
 * Detrás de un proxy (Render, Cloudflare) `request.url` apunta al host interno
 * y al puerto del contenedor (`https://0.0.0.0:10000`). Por eso el origen del
 * navegador se compara por host contra los encabezados reenviados y la URL
 * pública configurada, nunca contra `request.url`.
 */
export function isAllowedSameOrigin(input: OriginCheckInput): boolean {
  if (!input.origin) return true;
  if (input.secFetchSite === "cross-site") return false;

  let originHost: string;
  try {
    originHost = new URL(input.origin).host;
  } catch {
    return false;
  }

  const allowedHosts = [readHost(input.forwardedHost), readHost(input.host), readHost(input.siteUrl)];
  return allowedHosts.some((host) => host !== null && host === originHost);
}
