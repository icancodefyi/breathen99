'use client';
import { useRouter } from 'next/navigation';

export default function CreatorLogoutButton() {
  const router = useRouter();
  async function logout() {
    await fetch('/api/creators/logout', { method: 'POST' });
    router.refresh();
  }
  return (
    <button
      type="button"
      onClick={logout}
      className="cursor-pointer rounded-(--radius-pill) border border-line-strong bg-transparent px-5 py-2.5 font-sans text-small font-medium text-ink hover:border-ink hover:bg-white"
    >
      Sign out
    </button>
  );
}
