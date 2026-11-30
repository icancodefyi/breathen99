import { describe, expect, it } from 'vitest';
import { cleanTag, decodeAttribution, encodeAttribution, utmFromParams } from './attribution';

describe('cleanTag', () => {
  it('lowercases and keeps safe characters', () => {
    expect(cleanTag('  Instagram ')).toBe('instagram');
    expect(cleanTag('diwali_reel-2.0')).toBe('diwali_reel-2.0');
  });

  it('drops anything that is not a plain tag', () => {
    expect(cleanTag('<script>')).toBeNull();
    expect(cleanTag('a b')).toBeNull();
    expect(cleanTag('')).toBeNull();
    expect(cleanTag(null)).toBeNull();
  });

  it('caps the length at 60 characters', () => {
    expect(cleanTag('a'.repeat(100))?.length).toBe(60);
  });
});

describe('utmFromParams', () => {
  it('reads the three UTM tags and ignores the rest', () => {
    const p = new URLSearchParams('utm_source=Instagram&utm_medium=story&utm_campaign=&x=1');
    expect(utmFromParams(p)).toEqual({ utmSource: 'instagram', utmMedium: 'story', utmCampaign: null });
  });
});

describe('attribution cookie', () => {
  const attr = { creatorSlug: 'riya', utmSource: 'instagram', utmMedium: 'story', utmCampaign: null };
  const secret = 'x'.repeat(40);

  it('round-trips with the right secret', () => {
    expect(decodeAttribution(encodeAttribution(attr, secret), secret)).toEqual(attr);
  });

  it('rejects a cookie signed with another secret', () => {
    expect(decodeAttribution(encodeAttribution(attr, 'y'.repeat(40)), secret)).toBeNull();
  });

  it('rejects a forged creator name typed in by the visitor', () => {
    const forged = encodeURIComponent(
      `${Buffer.from(JSON.stringify({ ...attr, creatorSlug: 'someone-else' })).toString('base64url')}.abc`,
    );
    expect(decodeAttribution(forged, secret)).toBeNull();
  });

  it('treats missing or tampered values as no attribution', () => {
    expect(decodeAttribution(undefined, secret)).toBeNull();
    expect(decodeAttribution('not-json', secret)).toBeNull();
    expect(decodeAttribution(encodeURIComponent('{"creatorSlug":5}'), secret)).toBeNull();
    expect(decodeAttribution(encodeAttribution(attr, secret), '')).toBeNull();
  });
});
