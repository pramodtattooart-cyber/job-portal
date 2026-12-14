'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useFirestore } from '@/firebase';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function ShortJobLinkPage() {
  const params = useParams();
  const router = useRouter();
  const db = useFirestore();
  const rawCode = Array.isArray(params?.code) ? params.code[0] : params?.code;
  const code = (rawCode || '').trim();
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    if (!code) {
      setNotFound(true);
      return;
    }
    if (!db) return;

    const resolveShortLink = async () => {
      try {
        // 1. Direct lookup by doc ID (for short-ID jobs and legacy IDs)
        const directSnap = await getDoc(doc(db, 'jobs', code));
        if (directSnap.exists()) {
          if (active) router.replace(`/apply/form?jobId=${encodeURIComponent(directSnap.id)}`);
          return;
        }

        // 2. Lookup by shortCode (case-insensitive uppercase match)
        const upperCode = code.toUpperCase();
        const q = query(collection(db, 'jobs'), where('shortCode', '==', upperCode));
        const querySnap = await getDocs(q);
        if (!querySnap.empty) {
          const matchedId = querySnap.docs[0].id;
          if (active) router.replace(`/apply/form?jobId=${encodeURIComponent(matchedId)}`);
          return;
        }

        // 3. Fallback: route directly to apply form with code as jobId so user is never blocked
        if (active) {
          router.replace(`/apply/form?jobId=${encodeURIComponent(code)}`);
        }
      } catch (err) {
        console.error('Short link resolution error:', err);
        if (active) {
          router.replace(`/apply/form?jobId=${encodeURIComponent(code)}`);
        }
      }
    };

    resolveShortLink();
    return () => {
      active = false;
    };
  }, [code, db, router]);

  if (notFound) {
    return (
      <div className="min-h-[100dvh] bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-xl p-8 max-w-md w-full text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-black text-slate-900 uppercase">Invalid Job Link</h1>
          <p className="text-sm text-slate-500">This short link is missing a job code.</p>
          <Button asChild className="w-full h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-xs tracking-widest">
            <Link href="/">Go to Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-sky-50 via-white to-indigo-50 text-slate-900 flex flex-col items-center justify-center p-6 text-center gap-4">
      <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-xl border-2 border-white">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
      <p className="text-sm font-black uppercase tracking-[0.25em] text-sky-800">
        Opening Job Application Form...
      </p>
    </div>
  );
}
