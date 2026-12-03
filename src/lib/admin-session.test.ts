import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createSessionToken, passwordMatches, readSessionToken, verifySessionToken } from './admin-session';

const SECRET = 'x'.repeat(40);
const NOW = 1_800_000_000_000;

describe('session tokens', () => {
  it('accepts a fresh token', () => {
    expect(verifySessionToken(createSessionToken(SECRET, 60, NOW), SECRET, NOW + 1000)).toBe(true);
  });
  it('rejects an expired token', () => {
    expect(verifySessionToken(createSessionToken(SECRET, 60, NOW), SECRET, NOW + 61_000)).toBe(false);
  });
  it('rejects a token signed with another secret', () => {
    expect(verifySessionToken(createSessionToken('y'.repeat(40), 60, NOW), SECRET, NOW)).toBe(false);
  });
  it('rejects a tampered payload (cannot extend expiry)', () => {
    const [, sig] = createSessionToken(SECRET, 60, NOW).split('.');
    const forged = Buffer.from(JSON.stringify({ exp: 9_999_999_999 })).toString('base64url');
    expect(verifySessionToken(`${forged}.${sig}`, SECRET, NOW)).toBe(false);
  });
  it.each([undefined, null, '', 'abc', 'a.b.c', '.', 'a.'])('rejects malformed token %s', (t) => {
    expect(verifySessionToken(t as string, SECRET, NOW)).toBe(false);
  });
  it('rejects oversized tokens', () => {
    expect(verifySessionToken('a'.repeat(600), SECRET, NOW)).toBe(false);
  });
});

describe('session roles', () => {
  it('defaults to admin and reads the role back', () => {
    expect(readSessionToken(createSessionToken(SECRET, 60, NOW), SECRET, NOW)).toEqual({ role: 'admin' });
    expect(readSessionToken(createSessionToken(SECRET, 60, NOW, 'orders'), SECRET, NOW)).toEqual({ role: 'orders' });
  });
  it('treats a token made before roles existed as an admin', () => {
    const payload = Buffer.from(JSON.stringify({ exp: Math.floor(NOW / 1000) + 60 })).toString('base64url');
    const sig = createSessionToken(SECRET, 60, NOW).split('.')[1];
    const good = createHmac('sha256', SECRET).update(payload).digest('base64url');
    expect(sig).toBeTruthy();
    expect(readSessionToken(`${payload}.${good}`, SECRET, NOW)).toEqual({ role: 'admin' });
  });
  it('rejects a token with an unknown role', () => {
    const payload = Buffer.from(JSON.stringify({ exp: Math.floor(NOW / 1000) + 60, role: 'root' })).toString(
      'base64url',
    );
    const sig = createHmac('sha256', SECRET).update(payload).digest('base64url');
    expect(readSessionToken(`${payload}.${sig}`, SECRET, NOW)).toBeNull();
  });
  it('rejects a role changed in the payload', () => {
    const [, sig] = createSessionToken(SECRET, 60, NOW, 'orders').split('.');
    const forged = Buffer.from(JSON.stringify({ exp: Math.floor(NOW / 1000) + 60, role: 'admin' })).toString(
      'base64url',
    );
    expect(readSessionToken(`${forged}.${sig}`, SECRET, NOW)).toBeNull();
  });
});

describe('passwordMatches', () => {
  it('matches only the exact password', () => {
    expect(passwordMatches('correct horse', 'correct horse')).toBe(true);
    expect(passwordMatches('correct horsE', 'correct horse')).toBe(false);
    expect(passwordMatches('', 'correct horse')).toBe(false);
    expect(passwordMatches('correct horse ', 'correct horse')).toBe(false);
  });
});
