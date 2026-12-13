'use client';

import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function BackButton() {
  const router = useRouter();

  function goBack() {
    if (window.history.length > 1) {
      router.back();
      return;
    }

    router.push('/');
  }

  return (
    <button className="back-link" type="button" onClick={goBack}>
      <ArrowLeft size={15} /> Back to games
    </button>
  );
}
