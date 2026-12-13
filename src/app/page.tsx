
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Diamond, ShieldCheck, ChevronRight, Zap, Sparkles, UserCheck, Shield, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useVendorAuth } from '@/hooks/useVendorAuth';

export default function LandingPage() {
  const router = useRouter();
  const { continueAsGuest, currentUser } = useVendorAuth();
  const [showAdminBtn, setShowAdminBtn] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [guestLoading, setGuestLoading] = useState<'candidate' | 'admin' | null>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleGuestEntry = async (role: 'candidate' | 'admin') => {
    setGuestLoading(role);
    const ok = await continueAsGuest(role);
    if (ok) {
      router.push(role === 'admin' ? '/admin/dashboard' : '/candidate/dashboard');
    } else {
      setGuestLoading(null);
    }
  };

  if (!isClient) return null;

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      {/* NAVIGATION */}
      <nav className="h-20 lg:h-24 border-b flex items-center px-6 lg:px-12 justify-between sticky top-0 bg-white/90 backdrop-blur-xl z-50">
        <div className="flex items-center gap-3 lg:gap-4">
          <div className="bg-indigo-600 p-2 lg:p-3 rounded-xl rotate-45 shadow-xl shadow-indigo-600/20">
            <Diamond className="h-5 w-5 lg:h-6 lg:w-6 text-white" />
          </div>
          <h1 className="text-xl lg:text-2xl font-black text-slate-900 uppercase tracking-tighter">
            JobConnect <span className="text-indigo-600">Pro</span>
          </h1>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          {currentUser ? (
            <Button
              onClick={() => router.push(currentUser.role === 'admin' ? '/admin/dashboard' : '/candidate/dashboard')}
              className="bg-indigo-600 text-white font-black uppercase text-[10px] tracking-widest h-11 px-6 rounded-2xl hover:bg-indigo-700 transition-all"
            >
              Open Dashboard
            </Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => router.push('/login')} className="font-black uppercase text-[10px] tracking-widest text-slate-600">Sign In</Button>
              <Button onClick={() => router.push('/signup')} className="bg-slate-900 text-white font-black uppercase text-[10px] tracking-widest h-11 px-6 sm:px-8 rounded-2xl hover:bg-indigo-600 transition-all">Sign Up</Button>
            </>
          )}
        </div>
      </nav>

      {/* UNIFIED PROTOCOL SECTION */}
      <section className="py-20 lg:py-32 px-6 lg:px-12 max-w-5xl mx-auto text-center space-y-12">
        <div className="space-y-6">
          <Badge className="bg-indigo-50 text-indigo-600 border-none px-6 py-2 rounded-full font-black text-[10px] lg:text-[12px] uppercase tracking-[0.4em] shadow-sm">
            Unified Recruitment Protocol
          </Badge>
          <h2 className="text-5xl lg:text-8xl font-black text-slate-900 tracking-tighter leading-[0.9] uppercase">
            Connect. <br/> Scale. <br/> <span className="text-indigo-600">Earn.</span>
          </h2>
          <p className="text-lg lg:text-2xl text-slate-500 font-medium max-w-2xl mx-auto leading-relaxed">
            हमारा प्लेटफॉर्म भारत के युवाओं को सीधे बड़े ब्रांड्स और वेंडर्स के साथ जोड़ता है। बिना किसी बिचौलिए के, सीधा काम और सीधा पेमेंट। अपनी स्किल्स को अपडेट करें और आज ही अपनी पहली अर्निंग सिग्नल कैप्चर करें।
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-4 pt-4">
          <Button asChild className="h-16 px-10 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-[0.2em] text-sm rounded-[24px] shadow-2xl shadow-indigo-600/30 active:scale-95 transition-all border-b-4 border-indigo-800 group">
            <Link href="/apply">
              Enter Main Directory <ChevronRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={guestLoading !== null}
            onClick={() => handleGuestEntry('candidate')}
            className="h-16 px-8 border-2 border-indigo-200 bg-indigo-50/50 hover:bg-indigo-100 text-indigo-700 font-black uppercase tracking-[0.15em] text-xs rounded-[24px] active:scale-95 transition-all gap-2"
          >
            {guestLoading === 'candidate' ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
            Guest Candidate
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={guestLoading !== null}
            onClick={() => handleGuestEntry('admin')}
            className="h-16 px-8 border-2 border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-black uppercase tracking-[0.15em] text-xs rounded-[24px] active:scale-95 transition-all gap-2"
          >
            {guestLoading === 'admin' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
            Guest Admin
          </Button>

          {/* HIDDEN ADMIN GATEWAY REVEALED VIA SECRET DOT */}
          {showAdminBtn && (
            <Button asChild className="h-16 px-10 bg-slate-900 hover:bg-black text-white font-black uppercase text-xs tracking-[0.2em] rounded-[24px] shadow-2xl shadow-slate-900/20 active:scale-95 transition-all border-b-4 border-slate-700 animate-in slide-in-from-bottom-4">
              <Link href="/admin/dashboard">Admin Gateway Signal</Link>
            </Button>
          )}
        </div>
      </section>

      {/* FEATURES GRID */}
      <section className="py-20 bg-slate-50 px-6 lg:px-12">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12">
          <FeatureCard icon={Zap} title="Instant Activation" desc="एक बार वेरिफिकेशन के बाद तुरंत अर्निंग टास्क शुरू करें।" />
          <FeatureCard icon={ShieldCheck} title="Verified Payments" desc="सीधे आपके डिजिटल वॉलेट में सुरक्षित और समय पर पेमेंट।" />
          <FeatureCard icon={Sparkles} title="Elite Training" desc="बड़े ब्रांड्स के साथ काम करने के लिए मास्टर ट्रेनिंग प्राप्त करें।" />
        </div>
      </section>

      {/* FOOTER WITH SECRET DOT */}
      <footer className="py-12 border-t border-slate-100 px-6 lg:px-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8 relative">
          {/* THE SECRET DOT NODE - BOTTOM LEFT */}
          <div 
            onClick={() => setShowAdminBtn(!showAdminBtn)}
            className="absolute -left-4 bottom-0 h-6 w-6 bg-slate-100 rounded-full cursor-pointer hover:bg-indigo-600 transition-colors opacity-20 z-50"
            title="System Command Node"
          ></div>

          <div className="flex items-center gap-3">
            <div className="bg-slate-900 p-2 rounded-lg rotate-45"><Diamond className="h-4 w-4 text-white" /></div>
            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">© 2025 JobConnect Pro • Cloud v4.0.2 Stable</p>
          </div>

          <div className="flex gap-8 text-[10px] font-black uppercase text-slate-400 tracking-widest">
            <Link href="/terms" className="hover:text-indigo-600 transition-colors">Terms Node</Link>
            <Link href="/privacy" className="hover:text-indigo-600 transition-colors">Privacy Node</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc }: any) {
  return (
    <div className="p-10 bg-white rounded-[32px] shadow-sm hover:shadow-xl transition-all border border-slate-100 space-y-6 group hover:-translate-y-2">
      <div className="h-14 w-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500">
        <Icon className="h-7 w-7" />
      </div>
      <div className="space-y-2">
        <h4 className="text-xl font-black text-slate-900 uppercase tracking-tight">{title}</h4>
        <p className="text-slate-500 font-medium leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}
