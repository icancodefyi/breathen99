import Button from '@/components/ui/Button';
import Field, { CONTROL } from '@/components/ui/Field';
import Badge from '@/components/ui/Badge';
import { Card, Stat } from '@/components/ui/Surface';
import { Table, Th, Td, Empty } from '@/components/ui/Table';
import { Caption, Display, Eyebrow, H2, H3, Lede } from '@/components/ui/Type';
import { requireAdminPage } from '@/server/services/admin-auth';

export const dynamic = 'force-dynamic';

const COLOURS: [string, string, string][] = [
  ['ink', 'bg-ink', '#0b0b0c'],
  ['ink-2', 'bg-ink-2', '#4c4c52'],
  ['ink-3', 'bg-ink-3', '#8b8b92'],
  ['surface', 'bg-surface', '#f4f4f2'],
  ['surface-2', 'bg-surface-2', '#eaeae6'],
  ['white', 'bg-white', '#ffffff'],
  ['red', 'bg-red', '#e4231b'],
  ['red-deep', 'bg-red-deep', '#b01712'],
  ['b-1', 'bg-b-1', '#f04a2e'],
  ['b-3', 'bg-b-3', '#a3151a'],
  ['b-5', 'bg-b-5', '#2a0a08'],
  ['sky-top', 'bg-sky-top', '#5b8cbc'],
  ['success', 'bg-success', '#15703a'],
  ['warning', 'bg-warning', '#7a5700'],
  ['danger', 'bg-danger', '#b01712'],
  ['info', 'bg-info', '#1a4fb0'],
];

const TYPE: { token: string; cls: string; sample: string }[] = [
  { token: 'text-display-xl', cls: 'text-display-xl font-medium', sample: 'Breathe freely.' },
  { token: 'text-display', cls: 'text-display font-medium', sample: 'Everything you need.' },
  { token: 'text-h2', cls: 'text-h2 font-medium', sample: 'Built for every breath.' },
  { token: 'text-h3', cls: 'text-h3 font-medium', sample: 'Order summary' },
  { token: 'text-h4', cls: 'text-h4 font-medium', sample: 'Pack of 3' },
  { token: 'text-body-lg', cls: 'text-body-lg text-ink-2', sample: 'Lead paragraph for a section.' },
  { token: 'text-body', cls: 'text-body', sample: 'Body copy for reading, at 16px with comfortable line height.' },
  { token: 'text-small', cls: 'text-small text-ink-2', sample: 'Small supporting text.' },
  { token: 'text-caption', cls: 'text-caption text-ink-3', sample: 'Caption, hints and footnotes.' },
  { token: 'text-eyebrow', cls: 'text-eyebrow font-medium uppercase text-ink-3', sample: 'Eyebrow label' },
];

export default async function DesignSystemPage() {
  await requireAdminPage();
  return (
    <main className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pb-28 pt-[clamp(32px,4.5vw,64px)]">
      <Eyebrow>Design system</Eyebrow>
      <Display>
        One set of rules, <span>used everywhere.</span>
      </Display>
      <div className="mt-4">
        <Lede>
          Every colour, size, radius and motion value lives in src/styles/tokens.css. Tailwind reads those values, and
          every page uses the components below. Change a token and it changes everywhere.
        </Lede>
      </div>

      <Section title="Colour" note="Canvas, ink, brand red and the breath scale. Status colours only show a state.">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
          {COLOURS.map(([name, cls, hex]) => (
            <div key={name} className="overflow-hidden rounded-(--radius-tile) bg-white">
              <div className={`h-20 ${cls} ${name === 'white' ? 'border-b border-line' : ''}`} />
              <div className="p-3">
                <div className="text-small font-medium text-ink">{name}</div>
                <div className="text-caption text-ink-3">{hex}</div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Type" note="Weights: 400 for body and labels, 500 for anything emphasised. Nothing heavier.">
        <div className="grid gap-6">
          {TYPE.map((t) => (
            <div key={t.token} className="grid gap-2 border-t border-line pt-5 md:grid-cols-[180px_1fr] md:gap-6">
              <Caption className="font-medium">{t.token}</Caption>
              <div className={t.cls}>{t.sample}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Buttons" note="Pills only. One primary action per view.">
        <div className="flex flex-wrap items-center gap-3">
          <Button href="#" variant="primary">
            Primary
          </Button>
          <Button href="#" variant="dark">
            Dark
          </Button>
          <Button href="#" variant="light">
            Light
          </Button>
          <Button href="#" variant="link">
            Text link
          </Button>
          <Button href="#" variant="dark" size="sm">
            Small
          </Button>
          <Button href="#" variant="dark" arrow>
            With arrow
          </Button>
        </div>
      </Section>

      <Section title="Form fields" note="One control style for every input, select and textarea.">
        <div className="grid gap-5 md:grid-cols-2">
          <Field id="ds-name" label="Full name" required>
            {(p) => <input {...p} type="text" placeholder="Riya Sharma" />}
          </Field>
          <Field id="ds-phone" label="Mobile" prefix="+91" hint="10 digits, no spaces needed.">
            {(p) => <input {...p} type="tel" placeholder="98192 50202" />}
          </Field>
          <Field id="ds-state" label="State">
            {(p) => (
              <select {...p}>
                <option>Maharashtra</option>
              </select>
            )}
          </Field>
          <Field id="ds-bad" label="Email" error="Enter a valid email address">
            {(p) => <input {...p} type="email" defaultValue="riya@" />}
          </Field>
          <div className="md:col-span-2">
            <Field id="ds-msg" label="Message">
              {(p) => <textarea {...p} rows={3} placeholder="Tell us a little more" />}
            </Field>
          </div>
        </div>
        <div className="mt-5">
          <span className={`${CONTROL} inline-block w-72`}>Shared control class</span>
        </div>
      </Section>

      <Section title="Surfaces" note="Panels are soft grey with a 28px radius. Stat tiles sit inside them.">
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <H3 className="mb-2">Surface panel</H3>
            <Caption>Default panel for grouped content.</Caption>
          </Card>
          <Card tone="white">
            <H3 className="mb-2">White panel</H3>
            <Caption>Hairline border, for dense screens.</Caption>
          </Card>
          <Card tone="dark">
            <H3 className="mb-2">Dark panel</H3>
            <Caption className="text-white/60">Highlights a total or key figure.</Caption>
          </Card>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <Stat label="Revenue" value="₹48,215" tone="dark" />
          <Stat label="Paid orders" value="37" />
          <Stat label="To ship" value="4" accent />
        </div>
      </Section>

      <Section title="Status" note="Badges are for states only: paid, to ship, cancelled and so on.">
        <div className="flex flex-wrap gap-2">
          <Badge tone="success">Paid</Badge>
          <Badge tone="warning">Awaiting payment</Badge>
          <Badge tone="danger">Failed</Badge>
          <Badge tone="info">Shipped</Badge>
          <Badge tone="neutral">New</Badge>
          <Badge tone="dark">Live</Badge>
        </div>
      </Section>

      <Section title="Tables" note="Soft panel, small uppercase headings, hairline rows.">
        <Table label="Sample orders">
          <thead>
            <tr>
              <Th>Order</Th>
              <Th>Customer</Th>
              <Th num>Total</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <Td>A1B2C3D4</Td>
              <Td>Riya Sharma</Td>
              <Td num>₹1,215</Td>
              <Td>
                <Badge tone="success">Paid</Badge>
              </Td>
            </tr>
          </tbody>
        </Table>
        <div className="mt-4">
          <Table label="Empty example">
            <tbody>
              <tr>
                <td>
                  <Empty>No orders match these filters.</Empty>
                </td>
              </tr>
            </tbody>
          </Table>
        </div>
      </Section>

      <Section title="Shape and motion" note="Radii, shadows and easing, from the same token file.">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-(--radius-card) bg-surface p-6">
            <Caption>Card radius 28px</Caption>
          </div>
          <div className="rounded-(--radius-tile) bg-surface p-6 shadow-(--shadow-float)">
            <Caption>Tile radius 24px, float shadow</Caption>
          </div>
          <div className="rounded-(--radius-field) border border-line-strong bg-white p-6 shadow-(--shadow-lift)">
            <Caption>Field radius 16px, lift shadow</Caption>
          </div>
        </div>
      </Section>

      <H2 className="mt-16 text-h3">Rules</H2>
      <ul className="mt-4 grid max-w-[70ch] list-disc gap-2 pl-5 text-body text-ink-2">
        <li>Use tokens only. No raw colours, sizes or radii in components.</li>
        <li>Weights: 400 and 500. Do not use bold or 600+.</li>
        <li>Headings are tightly tracked. Labels are small, uppercase and open.</li>
        <li>Buttons and inputs are pills or 16px-radius fields, never square.</li>
        <li>Red is for the one primary action and the brand mark. Status colours only show states.</li>
      </ul>
    </main>
  );
}

function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="mt-16">
      <div className="mb-6">
        <H2 className="text-h3">{title}</H2>
        <Caption className="mt-1.5">{note}</Caption>
      </div>
      {children}
    </section>
  );
}
