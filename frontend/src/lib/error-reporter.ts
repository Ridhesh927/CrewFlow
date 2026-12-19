export interface ClientErrorReport {
  digest?: string;
  route: string;
  boundary: 'global' | 'dashboard';
}

export function reportClientError(report: ClientErrorReport): void {
  const payload = {
    digest: report.digest,
    route: report.route,
    boundary: report.boundary,
    timestamp: new Date().toISOString(),
  };

  const endpoint = process.env.NEXT_PUBLIC_ERROR_REPORTING_URL;
  if (endpoint && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    try {
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      navigator.sendBeacon(endpoint, blob);
      return;
    } catch {
      // Fall through to console logging
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    console.error('[ClientError]', payload);
  }
}
