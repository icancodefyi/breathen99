import { describe, expect, it } from 'vitest';
import { creatorPasswordFor, hashPassword, passwordVersion, verifyPassword } from './creator-password';
import { createCreatorToken, readCreatorToken } from './creator-session';
import { createSessionToken, readSessionToken } from './admin-session';

const SECRET = 's'.repeat(40);

describe('creator passwords', () => {
  it('uses the first name, skipping titles', () => {
    expect(creatorPasswordFor('samana')).toBe('samana@bre@then99!');
    expect(creatorPasswordFor('Dr. Samana Khan')).toBe('samana@bre@then99!');
    expect(creatorPasswordFor('Dr.Samana')).toBe('samana@bre@then99!');
  });

  it('stores a salted hash that only the right password matches', () => {
    const a = hashPassword('samana@bre@then99!');
    expect(a).not.toContain('samana');
    expect(a).not.toBe(hashPassword('samana@bre@then99!'));
    expect(verifyPassword('samana@bre@then99!', a)).toBe(true);
    expect(verifyPassword('riya@bre@then99!', a)).toBe(false);
    expect(verifyPassword('x', 'broken')).toBe(false);
  });

  it('changes the version when the password is saved again', () => {
    expect(passwordVersion(hashPassword('a-password-1'))).not.toBe(passwordVersion(hashPassword('a-password-1')));
  });
});

describe('creator sessions', () => {
  const session = { slug: 'dr-samana', version: 'v1' };

  it('reads back its own token and refuses expired or edited ones', () => {
    const token = createCreatorToken(SECRET, session, 60, 0);
    expect(readCreatorToken(token, SECRET, 1000)).toEqual(session);
    expect(readCreatorToken(token, SECRET, 61_000)).toBeNull();
    expect(readCreatorToken(token + 'x', SECRET, 1000)).toBeNull();
    expect(readCreatorToken(token, 't'.repeat(40), 1000)).toBeNull();
  });

  it('cannot be used as an admin session, nor the other way round', () => {
    expect(readSessionToken(createCreatorToken(SECRET, session), SECRET)).toBeNull();
    expect(readCreatorToken(createSessionToken(SECRET), SECRET)).toBeNull();
  });
});
