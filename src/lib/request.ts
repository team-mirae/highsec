/** fetch with a time limit. On the server it also names the app, as ESI and zKillboard ask. */
export function request(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  // In a browser this header would trigger a CORS preflight that ESI rejects.
  if (typeof window === "undefined") {
    headers.set("User-Agent", "highsec (+https://github.com/team-mirae/highsec)");
  }
  return fetch(url, { ...init, headers, signal: AbortSignal.timeout(10_000) });
}
