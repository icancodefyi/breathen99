import { Suspense } from 'react';
import ThankYouClient from '@/components/checkout/ThankYouClient';

export default function ThankYouPage() {
  // useSearchParams (read inside the client component) needs a Suspense boundary on a static page.
  return (
    <Suspense fallback={null}>
      <ThankYouClient />
    </Suspense>
  );
}
