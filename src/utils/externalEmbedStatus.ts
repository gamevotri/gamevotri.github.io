export const EXTERNAL_EMBED_BLOCKED_MESSAGE =
  'Trò chơi này tạm thời chưa thể chơi được ở khu vực của bạn! Hãy thử lại sau nhé';

export const EXTERNAL_EMBED_LOAD_TIMEOUT_MS = 14_000;
export const EXTERNAL_EMBED_PROBE_TIMEOUT_MS = 12_000;

export type ExternalEmbedStatus = 'loading' | 'loaded' | 'blocked';

export interface CspViolationReportLike {
  type?: string | null;
  url?: string | null;
  body?: {
    disposition?: string | null;
    effectiveDirective?: string | null;
    blockedURL?: string | null;
    documentURL?: string | null;
  } | null;
}

export function resolveExternalEmbedInitialStatus(
  online: boolean | undefined,
): ExternalEmbedStatus {
  return online === false ? 'blocked' : 'loading';
}

export function shouldBlockFromProbeFailure(params: {
  isAbortError: boolean;
  iframeLoaded: boolean;
  online: boolean;
}): boolean {
  if (!params.online) return true;
  if (!params.isAbortError) return true;
  return !params.iframeLoaded;
}

function tryParseHostname(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    return new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function hostMatchesTarget(candidateHost: string, targetHost: string): boolean {
  if (candidateHost === targetHost) return true;
  if (candidateHost.endsWith(`.${targetHost}`)) return true;
  if (targetHost.endsWith(`.${candidateHost}`)) return true;
  return false;
}

export function isFrameAncestorsViolationForUrl(
  report: CspViolationReportLike | null | undefined,
  targetUrl: string,
): boolean {
  if (!report || report.type !== 'csp-violation') return false;
  const body = report.body;
  if (!body) return false;
  if (body.disposition !== 'enforce') return false;
  if (body.effectiveDirective !== 'frame-ancestors') return false;

  const targetHost = tryParseHostname(targetUrl);
  if (!targetHost) return false;

  const candidateUrls = [body.blockedURL, body.documentURL, report.url];
  for (const candidate of candidateUrls) {
    const candidateHost = tryParseHostname(candidate);
    if (candidateHost && hostMatchesTarget(candidateHost, targetHost)) {
      return true;
    }
  }
  return false;
}
