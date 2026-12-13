/** Public profile URL: /@username. */
export const profileHref = (p: { username?: string | null; id: string }) => `/@${p.username || p.id}`;
