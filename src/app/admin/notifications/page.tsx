import PageHead from '@/components/admin/PageHead';
import NotificationRecipients from '@/components/admin/NotificationRecipients';
import EmailCheck from '@/components/admin/EmailCheck';
import { Card } from '@/components/ui/Surface';
import { H3 } from '@/components/ui/Type';
import { requireAdminPage } from '@/server/services/admin-auth';
import { getNotificationRecipients } from '@/server/services/notification-recipients';

export const dynamic = 'force-dynamic';

export default async function AdminNotificationsPage() {
  await requireAdminPage();
  const emails = await getNotificationRecipients();
  return (
    <main className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pb-28 pt-[clamp(32px,4.5vw,64px)]">
      <PageHead
        eyebrow="Team"
        title="Notifications"
        lede="These addresses get a new-order alert for every paid order, and every message sent through the contact page."
      />
      <Card>
        <H3 className="mb-5">Who receives alerts</H3>
        <NotificationRecipients initial={emails} />
        <EmailCheck defaultTo={emails[0] ?? ''} />
      </Card>
    </main>
  );
}
