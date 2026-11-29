import { z } from 'zod';

export const CONTACT_TOPICS = ['order', 'partnership', 'other'] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

const PHONE = /^[6-9]\d{9}$/;

/**
 * A message from the contact page. At least one way to reply (a valid email or an Indian mobile number)
 * is required. `website` is a hidden field real visitors never fill in: if a bot does, the message is
 * quietly dropped.
 */
export const contactSchema = z
  .object({
    name: z.string().trim().min(2, 'Please enter your name').max(100),
    // A blank field means "not given", not an invalid value.
    email: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
      z.string().trim().toLowerCase().max(200).email('Enter a valid email address').optional(),
    ),
    phone: z.preprocess(
      (v) => (typeof v === 'string' && v.replace(/[\s-]/g, '') === '' ? undefined : v),
      z
        .string()
        .transform((v) => v.replace(/[\s-]/g, ''))
        .pipe(z.string().regex(PHONE, 'Enter a valid 10-digit mobile number'))
        .optional(),
    ),
    topic: z.enum(CONTACT_TOPICS, { message: 'Choose a topic' }),
    message: z.string().trim().min(10, 'Tell us a little more (at least 10 characters)').max(2000),
    website: z.string().max(200).optional().default(''),
  })
  .refine((v) => Boolean(v.email || v.phone), {
    message: 'Add an email or a phone number so we can reply',
    path: ['email'],
  });

export type ContactInput = z.infer<typeof contactSchema>;
