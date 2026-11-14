/** URL rules shared by the main process (navigation policy) and the shell (new tabs). */

export function originOf(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export function isClientUrl(url: string, clientUrl: string): boolean {
  const origin = originOf(url);
  return origin !== null && origin === originOf(clientUrl);
}

/**
 * Resolve a URL a tab asked to open: relative paths resolve against the client.
 * Returns null for anything that is not a client page.
 */
export function resolveClientUrl(input: string, clientUrl: string): string | null {
  let resolved: string;
  try {
    resolved = new URL(input, clientUrl).toString();
  } catch {
    return null;
  }
  return isClientUrl(resolved, clientUrl) ? resolved : null;
}

export type NavigationDecision = "allow" | "external";

/**
 * Top-level navigation inside a tab. The client and the sign-in site stay in the
 * tab. While a tab is off the client (in a sign-in flow, e.g. OAuth), it may go
 * anywhere so redirects back to the client work. Leaving the client for any
 * other site opens the system browser instead.
 */
export function navigationDecision(
  fromUrl: string,
  toUrl: string,
  origins: { clientUrl: string; authUrl: string | null },
): NavigationDecision {
  const to = originOf(toUrl);
  if (to === null) return "external";
  const client = originOf(origins.clientUrl);
  const auth = origins.authUrl ? originOf(origins.authUrl) : null;
  if (to === client || (auth !== null && to === auth)) return "allow";
  const from = originOf(fromUrl);
  if (from !== null && from !== client) return "allow";
  return "external";
}
