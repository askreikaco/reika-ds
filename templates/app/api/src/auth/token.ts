import { createHash, timingSafeEqual } from 'node:crypto';

// Machine token: `Authorization: Bearer <APP_TOKEN>`. Both sides are hashed first so the compare is fixed-length.
const digest = (value: string): Buffer => createHash('sha256').update(value, 'utf8').digest();

export function bearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header);
  return match ? match[1] : null;
}

// Missing or empty expected token = machine auth disabled (always false).
export function tokenMatches(presented: string, expected: string | null): boolean {
  if (!expected) return false;
  return timingSafeEqual(digest(presented), digest(expected));
}
