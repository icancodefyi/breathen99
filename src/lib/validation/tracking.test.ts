import { describe, expect, it } from 'vitest';
import { notificationRecipientsSchema, trackingLinkCreateSchema } from './admin';

const link = {
  name: 'Diwali newsletter',
  platform: 'Email',
  utmSource: 'newsletter',
  utmMedium: 'email',
  utmCampaign: 'diwali-2026',
  destination: 'home' as const,
};

describe('trackingLinkCreateSchema', () => {
  it('accepts a complete link', () => {
    expect(trackingLinkCreateSchema.safeParse(link).success).toBe(true);
  });

  it('allows the medium and campaign to be left blank', () => {
    expect(trackingLinkCreateSchema.safeParse({ ...link, utmMedium: '', utmCampaign: '' }).success).toBe(true);
  });

  it('needs a utm source and a known destination', () => {
    expect(trackingLinkCreateSchema.safeParse({ ...link, utmSource: '' }).success).toBe(false);
    expect(trackingLinkCreateSchema.safeParse({ ...link, destination: 'shop' }).success).toBe(false);
  });

  it('rejects characters that would break a UTM tag', () => {
    expect(trackingLinkCreateSchema.safeParse({ ...link, utmSource: '<script>' }).success).toBe(false);
  });
});

describe('notificationRecipientsSchema', () => {
  it('accepts valid addresses', () => {
    expect(notificationRecipientsSchema.safeParse({ emails: ['a@example.com', 'b@example.org'] }).success).toBe(true);
  });

  it('rejects an address that is not valid', () => {
    expect(notificationRecipientsSchema.safeParse({ emails: ['not-an-email'] }).success).toBe(false);
  });
});
