import type { Metadata } from 'next';
import { ToastProvider } from '@/components/ui/Toast';

export const metadata: Metadata = {
  title: 'Creator dashboard — breathEN',
  robots: { index: false, follow: false },
};

export default function CreatorsLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <div className="min-h-screen bg-bg font-sans text-ink">
        <header className="flex items-center border-b border-line px-(--gutter) py-[22px]">
          <span className="text-[1.15rem] font-medium tracking-[-0.04em] text-ink [&_span]:text-red">
            breath<span>EN</span> creators
          </span>
        </header>
        {children}
      </div>
    </ToastProvider>
  );
}
