'use client';

import { useLocalStorage } from '@/hooks/useLocalStorage';
import type { PolicyContent } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Shield, Diamond } from 'lucide-react';

export default function PrivacyPolicyPage() {
  const [policies] = useLocalStorage<PolicyContent>('dukaango-policies', { terms: '', privacy: '', returns: '' });

  return (
    <div className="container mx-auto px-4 py-20 max-w-4xl">
       <Card className="border-none shadow-3xl rounded-[64px] bg-white overflow-hidden p-10 lg:p-20">
          <CardHeader className="text-center space-y-6 pb-12 border-b">
             <div className="bg-indigo-50 h-16 w-16 rounded-3xl flex items-center justify-center mx-auto text-indigo-600 shadow-sm rotate-12">
                <Shield className="h-8 w-8" />
             </div>
             <CardTitle className="text-5xl font-black text-slate-900 uppercase tracking-tighter">Privacy Protocol</CardTitle>
             <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400">Secure Data Node Verification</p>
          </CardHeader>
          <CardContent className="pt-12 prose prose-slate max-w-none">
             {policies.privacy ? (
                <div dangerouslySetInnerHTML={{ __html: policies.privacy }} className="text-slate-600 font-medium leading-loose text-lg" />
             ) : (
                <div className="py-20 text-center space-y-6 opacity-30">
                    <FileText className="h-16 w-16 mx-auto text-slate-200" />
                    <p className="text-sm font-black uppercase tracking-[0.5em] text-slate-300">Privacy Policy Signal Offline</p>
                </div>
             )}
          </CardContent>
       </Card>
    </div>
  );
}
