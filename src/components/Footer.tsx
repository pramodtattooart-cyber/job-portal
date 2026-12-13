
'use client';

import Link from 'next/link';
import { Copyright, Shield, Diamond } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Separator } from './ui/separator';

export function Footer() {
  const [isClient, setIsClient] = useState(false);
  const [currentYear, setCurrentYear] = useState<number | null>(null);

  useEffect(() => {
    setIsClient(true);
    setCurrentYear(new Date().getFullYear());
  }, []); 

  if (!isClient || currentYear === null) return null;

  return (
    <footer className="bg-white text-gray-500 py-12 border-t mt-auto">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
            <div className="flex items-center gap-3">
                <div className="bg-gray-100 p-2 rounded-xl">
                    <Diamond className="h-5 w-5 text-gray-400 rotate-45" />
                </div>
                <div>
                    <h4 className="font-black text-gray-900 uppercase tracking-tighter text-sm">Business Partner Portal</h4>
                    <p className="text-[10px] font-bold uppercase text-gray-400">Job & Activation Management System</p>
                </div>
            </div>

            <div className="flex flex-wrap gap-8 text-[11px] font-black uppercase tracking-widest">
                <Link href="/" className="hover:text-primary transition-colors">Home</Link>
                <Link href="/terms" className="hover:text-primary transition-colors">Terms</Link>
                <Link href="/privacy" className="hover:text-primary transition-colors">Privacy</Link>
                <Link href="/admin/dashboard" className="text-blue-600 flex items-center gap-1">
                    <Shield className="h-3 w-3" /> Admin
                </Link>
            </div>
        </div>

        <Separator className="my-8" />
        
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
              <Copyright className="inline h-3 w-3 mr-1" />
              <span>{currentYear} Business Partner Portal. All rights reserved.</span>
            </div>
            <div className="text-[9px] font-black text-gray-300 uppercase tracking-[0.2em]">
                Secured by Enterprise Shield
            </div>
        </div>
      </div>
    </footer>
  );
}
