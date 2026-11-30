import PageHead from '@/components/admin/PageHead';
import { CopyButton, TrackingLinkForm, TrackingLinkToggle } from '@/components/admin/TrackingLinkAdmin';
import DeleteButton from '@/components/admin/DeleteButton';
import { inr } from '@/components/admin/format';
import { Card } from '@/components/ui/Surface';
import { Table, Th, Td, Empty } from '@/components/ui/Table';
import { H3 } from '@/components/ui/Type';
import Badge from '@/components/ui/Badge';
import { publicEnv } from '@/lib/env';
import { requireAdminPage } from '@/server/services/admin-auth';
import { listTrackingLinks } from '@/server/services/tracking';

export const dynamic = 'force-dynamic';

export default async function AdminLinksPage() {
  await requireAdminPage();
  const links = await listTrackingLinks();
  const siteUrl = publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');

  return (
    <main className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pb-28 pt-[clamp(32px,4.5vw,64px)]">
      <PageHead
        eyebrow="Channels"
        title="Tracking links"
        lede="Make a link for each place you share it, such as Instagram, WhatsApp or email. See how many people opened it and how many bought."
      />

      <Card className="mb-4">
        <H3 className="mb-5">Make a new link</H3>
        <TrackingLinkForm siteUrl={siteUrl} />
      </Card>

      <div className="mt-14 mb-4 text-eyebrow font-medium uppercase text-ink-3">Your links</div>
      <Table label="Tracking links">
        <thead>
          <tr>
            <Th>Name</Th>
            <Th>Shared on</Th>
            <Th>Campaign</Th>
            <Th>Link</Th>
            <Th num>Visits</Th>
            <Th num>Orders</Th>
            <Th num>Sales</Th>
            <Th>Status</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {links.length === 0 ? (
            <tr>
              <td colSpan={10}>
                <Empty>No tracking links yet. Create one above.</Empty>
              </td>
            </tr>
          ) : (
            links.map((l) => {
              const url = `${siteUrl}/t/${l.slug}`;
              return (
                <tr key={l.slug}>
                  <Td>
                    <strong className="font-medium">{l.name}</strong>
                    <div className="text-caption text-ink-3">
                      Opens {l.destination === 'checkout' ? 'checkout' : 'home page'}
                    </div>
                  </Td>
                  <Td>{l.platform}</Td>
                  <Td>{l.utmCampaign ?? '—'}</Td>
                  <Td>
                    <code className="font-sans text-caption">/t/{l.slug}</code>
                  </Td>
                  <Td num>{l.clicks}</Td>
                  <Td num>{l.orders}</Td>
                  <Td num>{inr(l.revenue)}</Td>
                  <Td>
                    <Badge tone={l.active ? 'success' : 'neutral'}>{l.active ? 'On' : 'Off'}</Badge>
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-2">
                      <CopyButton url={url} label="Copy link" />
                      <TrackingLinkToggle slug={l.slug} active={l.active} />
                      <DeleteButton url={`/api/admin/links/${l.slug}`} what={`link ${l.slug}`} />
                    </div>
                  </Td>
                </tr>
              );
            })
          )}
        </tbody>
      </Table>
    </main>
  );
}
