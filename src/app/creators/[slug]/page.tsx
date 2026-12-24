import LoginForm from '@/components/admin/LoginForm';
import CreatorDashboard from '@/components/creator/CreatorDashboard';
import { publicEnv } from '@/lib/env';
import { creatorSlugParamSchema } from '@/lib/validation/admin';
import { getSignedInCreator } from '@/server/services/creator-auth';
import { getCreatorDashboard } from '@/server/services/creators';

export const dynamic = 'force-dynamic';

export default async function CreatorPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug.toLowerCase();
  const valid = creatorSlugParamSchema.safeParse(slug).success;
  const creator = valid ? await getSignedInCreator(slug) : null;
  const data = creator ? await getCreatorDashboard(creator.slug) : null;

  if (data) return <CreatorDashboard data={data} siteUrl={publicEnv.NEXT_PUBLIC_SITE_URL} />;

  // Signed out. An unknown link name gets the same form, so creator names cannot be probed.
  return (
    <main className="mx-auto max-w-[420px] px-5 pb-[104px] pt-[clamp(48px,8vw,96px)]">
      <h1 className="mb-2 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Your dashboard</h1>
      <p className="mb-6 mt-0 text-small text-ink-3">Enter the password breathEN gave you.</p>
      <LoginForm
        endpoint={`/api/creators/${encodeURIComponent(slug)}/login`}
        redirectTo={`/creators/${encodeURIComponent(slug)}`}
      />
    </main>
  );
}
