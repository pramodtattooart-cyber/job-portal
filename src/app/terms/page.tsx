'use client';

import { useLocalStorage } from '@/hooks/useLocalStorage';
import type { PolicyContent } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, ScrollText, Diamond } from 'lucide-react';

export default function TermsPage() {
  const [policies] = useLocalStorage<PolicyContent>('dukaango-policies', { terms: '', privacy: '', returns: '' });

  return (
    <div className="container mx-auto px-4 py-20 max-w-4xl">
       <Card className="border-none shadow-4xl rounded-[64px] bg-white overflow-hidden p-10 lg:p-20">
          <CardHeader className="text-center space-y-6 pb-12 border-b">
             <div className="bg-sky-50 h-16 w-16 rounded-3xl flex items-center justify-center mx-auto text-sky-600 shadow-sm -rotate-12">
                <ScrollText className="h-8 w-8" />
             </div>
             <CardTitle className="text-5xl font-black text-slate-900 uppercase tracking-tighter">Terms of Service</CardTitle>
             <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400">Global Activation Matrix Agreement</p>
          </CardHeader>
          <CardContent className="pt-12 prose prose-slate max-w-none">
             {policies.terms ? (
                <div dangerouslySetInnerHTML={{ __html: policies.terms }} className="text-slate-600 font-medium leading-loose text-lg" />
             ) : (
                <div className="py-20 text-center space-y-6 opacity-30">
                    <FileText className="h-16 w-16 mx-auto text-slate-200" />
                    <p className="text-sm font-black uppercase tracking-[0.5em] text-slate-300">Terms Node Sync Required</p>
                </div>
             )}
          </CardContent>
       </Card>
    </div>
  );
}
