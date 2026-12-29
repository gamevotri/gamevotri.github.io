const DISMISSED_UPDATE_KEY = 'gvt_dismissed_update_version';

export function getCurrentBuildId(): string {
  try {
    return typeof __APP_BUILD_ID__ === 'string' ? __APP_BUILD_ID__.trim() : '';
  } catch {
    return '';
  }
}

export function buildVersionCheckUrl(baseUrl: string, timestamp: number = Date.now()): string {
  const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${cleanBase}version.json?t=${timestamp}`;
}

export function parseRemoteVersion(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const raw = (payload as {version?: unknown}).version;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function shouldNotifyAppUpdate(
  currentVersion: string,
  remoteVersion: string | null | undefined,
  dismissedVersion?: string | null,
): boolean {
  const current = currentVersion.trim();
  const remote = typeof remoteVersion === 'string' ? remoteVersion.trim() : '';
  const dismissed = typeof dismissedVersion === 'string' ? dismissedVersion.trim() : '';
  if (!current || !remote) return false;
  if (remote === current) return false;
  if (dismissed && remote === dismissed) return false;
  return true;
}

export function getDismissedUpdateVersion(): string | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    return window.sessionStorage.getItem(DISMISSED_UPDATE_KEY);
  } catch {
    return null;
  }
}

export function dismissUpdateVersion(version: string): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(DISMISSED_UPDATE_KEY, version);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export async function fetchLatestBuildVersion(
  baseUrl: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  try {
    const res = await fetchImpl(buildVersionCheckUrl(baseUrl), {
      cache: 'no-store',
      headers: {'Cache-Control': 'no-cache'},
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return parseRemoteVersion(data);
  } catch {
    return null;
  }
}

export async function reloadAppForUpdate(): Promise<void> {
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
  } catch {
    // Ignore cache API errors
  }
  if (typeof window !== 'undefined') {
    window.location.reload();
  }
}
