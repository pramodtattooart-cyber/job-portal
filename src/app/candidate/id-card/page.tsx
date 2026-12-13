
'use client';

import { useState, useEffect, useRef } from 'react';
import { useUser, useFirestore, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Download, 
  User, 
  ShieldCheck, 
  QrCode, 
  Palette, 
  Printer, 
  Loader2, 
  Diamond,
  Calendar,
  MapPin,
  RefreshCw,
  Layout,
  Sparkles,
  Smartphone,
  Copy,
  Share2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { QRCodeSVG } from 'qrcode.react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { format, differenceInYears } from 'date-fns';

const THEMES = [
  { name: 'Indigo', class: 'from-indigo-600 to-blue-700', text: 'text-indigo-600', bg: 'bg-indigo-50' },
  { name: 'Emerald', class: 'from-emerald-600 to-teal-700', text: 'text-emerald-600', bg: 'bg-emerald-50' },
  { name: 'Rose', class: 'from-rose-600 to-pink-700', text: 'text-rose-600', bg: 'bg-rose-50' },
  { name: 'Slate', class: 'from-slate-800 to-black', text: 'text-slate-800', bg: 'bg-slate-100' },
  { name: 'Amber', class: 'from-amber-500 to-orange-600', text: 'text-amber-600', bg: 'bg-amber-50' },
];

export default function ProfessionalIdPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const idCardRef = useRef<HTMLDivElement>(null);
  
  const { data: profile, loading } = useDoc<any>(db && user ? doc(db, 'candidates', user.uid) : null);

  const [activeTheme, setActiveTheme] = useState(THEMES[0]);
  const [layout, setLayout] = useState<'portrait' | 'landscape'>('portrait');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => { setIsClient(true); }, []);

  const copyReferral = () => {
    if (profile?.candidateId) {
        navigator.clipboard.writeText(profile.candidateId)
          .then(() => {
            toast({ title: "Referral ID Copied!", description: "Share with your network to earn commissions." });
          })
          .catch((err) => {
            console.error('Error copying referral ID:', err);
            toast({ title: "Copy Error", description: "Could not copy referral ID.", variant: "destructive" });
          });
    }
  };

  const calculateAge = (dobString: string) => {
    if (!dobString) return 'N/A';
    try {
      return differenceInYears(new Date(), new Date(dobString));
    } catch (e) {
      console.error('Error calculating age from DOB:', e);
      return 'N/A';
    }
  };

  const handlePrint = () => {
    window.print();
    toast({ title: "Signal Sent to Printer", description: "Generating high-resolution ID node." });
  };

  if (!isClient || loading) return <div className="flex flex-col items-center justify-center h-[80vh] gap-4"><Loader2 className="animate-spin h-10 w-10 text-indigo-600" /><p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400">Rendering ID Node...</p></div>;

  const age = calculateAge(profile?.dob);
  const workerId = profile?.workerId || 'JOB-001245';
  const referralId = profile?.candidateId || 'JF-PRM1245';

  return (
    <div className="space-y-12 pb-20 max-w-7xl mx-auto print:p-0">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 print:hidden">
        <div className="space-y-2">
           <Badge className="bg-indigo-600 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-widest shadow-xl">Identity Protocol</Badge>
           <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase leading-[0.9]">Digital <br/> Identity.</h2>
           <p className="text-slate-500 font-medium text-lg mt-2">Verified professional identification node for field operations.</p>
        </div>
        <div className="flex gap-4">
           <Button onClick={handlePrint} className="h-16 px-10 bg-[#0a0f1e] hover:bg-indigo-900 text-white rounded-3xl font-black uppercase text-[10px] tracking-widest shadow-2xl transition-all active:scale-95">
              <Download className="mr-3 h-5 w-5" /> Download PDF ID
           </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Designer Controls */}
        <div className="lg:col-span-4 space-y-8 print:hidden">
           <Card className="border-none shadow-sm rounded-[48px] bg-white p-10 space-y-10">
              <div className="space-y-6">
                 <div className="flex items-center gap-3">
                    <Palette className="h-5 w-5 text-indigo-600" />
                    <h4 className="text-sm font-black uppercase text-slate-900 tracking-widest">Theme Palette</h4>
                 </div>
                 <div className="grid grid-cols-5 gap-3">
                    {THEMES.map((t) => (
                       <button 
                         key={t.name}
                         onClick={() => setActiveTheme(t)}
                         className={cn(
                           "h-12 rounded-2xl transition-all border-4",
                           activeTheme.name === t.name ? "border-indigo-600 scale-110 shadow-lg" : "border-transparent opacity-60 hover:opacity-100",
                           t.class
                         )}
                         title={t.name}
                       />
                    ))}
                 </div>
              </div>

              <div className="space-y-6">
                  <div className="flex items-center gap-3">
                    <Smartphone className="h-5 w-5 text-indigo-600" />
                    <h4 className="text-sm font-black uppercase text-slate-900 tracking-widest">Referral Link</h4>
                  </div>
                  <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-2xl border-2 border-slate-100">
                      <span className="flex-1 font-black text-xs text-indigo-600 uppercase tracking-widest truncate pl-2">{referralId}</span>
                      <Button variant="ghost" size="icon" onClick={copyReferral} className="h-10 w-10 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-xl"><Copy className="h-4 w-4" /></Button>
                  </div>
                  <Button variant="outline" className="w-full h-14 rounded-2xl font-black uppercase text-[10px] tracking-widest border-2"><Share2 className="mr-2 h-4 w-4" /> Share Referral Signal</Button>
              </div>

              <div className="p-8 bg-slate-50 rounded-[32px] border-4 border-white shadow-inner">
                 <div className="flex items-center gap-3 text-indigo-600 mb-2">
                    <ShieldCheck className="h-5 w-5" />
                    <h5 className="font-black uppercase text-[10px] tracking-widest">Verified Data</h5>
                 </div>
                 <p className="text-[10px] font-bold text-slate-400 leading-relaxed uppercase">
                    This ID is synchronized with your KYC records. Any manual tampering with visual nodes will invalidate the authentication signal.
                 </p>
              </div>
           </Card>
        </div>

        {/* ID Card Display Area */}
        <div className="lg:col-span-8 flex justify-center">
            <div 
              ref={idCardRef}
              className={cn(
                "relative overflow-hidden shadow-4xl transition-all duration-700 bg-white print:shadow-none print:m-0",
                layout === 'portrait' ? "w-[400px] h-[600px] rounded-[50px]" : "w-[600px] h-[400px] rounded-[50px]"
              )}
            >
                {/* Header Gradient */}
                <div className={cn("absolute top-0 left-0 right-0 h-1/3 bg-gradient-to-br", activeTheme.class)}>
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.1),_transparent_50%)]"></div>
                    <div className="p-10 flex justify-between items-start">
                        <div className="flex items-center gap-3">
                           <div className="bg-white/20 p-2 rounded-xl backdrop-blur-md border border-white/30">
                              <Diamond className="h-6 w-6 text-white rotate-45" />
                           </div>
                           <h1 className="text-white font-black uppercase tracking-tighter text-xl leading-none">JobConnect <br/> <span className="opacity-70 text-sm">Pro Network</span></h1>
                        </div>
                        <Badge className="bg-white/20 text-white border-white/30 font-black uppercase text-[8px] tracking-[0.3em] backdrop-blur-md">OFFICIAL ID</Badge>
                    </div>
                </div>

                <div className="absolute inset-0 flex flex-col pt-[15%] px-10 text-center">
                    {/* User Avatar Node */}
                    <div className="relative inline-block mx-auto mb-8">
                        <div className={cn("p-2 rounded-[40px] shadow-2xl bg-white", activeTheme.bg)}>
                            <div className="h-40 w-40 rounded-[32px] overflow-hidden relative border-4 border-white">
                                <Image src={profile?.selfieUrl || `https://picsum.photos/seed/${user?.uid}/400/400`} alt="Avatar" fill className="object-cover" />
                            </div>
                        </div>
                        <div className="absolute -bottom-3 -right-3 bg-emerald-500 p-3 rounded-2xl border-4 border-white shadow-xl text-white">
                            <ShieldCheck className="h-6 w-6" />
                        </div>
                    </div>

                    {/* Identity Data */}
                    <div className="space-y-6">
                        <div>
                            <h3 className="text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none">{profile?.name || user?.displayName || 'Partner Node'}</h3>
                            <p className={cn("text-sm font-black uppercase tracking-[0.4em] mt-3", activeTheme.text)}>Worker ID: {workerId}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-6 bg-slate-50/50 p-6 rounded-[32px] border border-slate-100">
                            <IDMeta label="AGE Node" val={`${age} Years`} />
                            <IDMeta label="Account Status" val={profile?.kycStatus || 'Active'} />
                            <IDMeta label="Joined" val={profile?.createdAt ? format(new Date(profile.createdAt), 'MMM yyyy') : 'Recently'} />
                            <IDMeta label="Job Role" val="Field Agent" />
                        </div>
                    </div>

                    {/* QR Node */}
                    <div className="mt-auto mb-10 flex items-center justify-between gap-8 bg-slate-900 p-6 rounded-[32px] text-white">
                        <div className="text-left space-y-1">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Authentication</p>
                            <p className="text-xs font-bold text-slate-300">Scan to verify signal <br/> in the cloud vault.</p>
                        </div>
                        <div className="bg-white p-2 rounded-xl">
                            <QRCodeSVG value={`https://jobconnect.pro/verify/${user?.uid}`} size={60} />
                        </div>
                    </div>
                </div>
                
                {/* Visual Flair */}
                <Sparkles className="absolute -left-10 -bottom-10 h-48 w-48 opacity-5 text-indigo-600 animate-pulse" />
            </div>
        </div>
      </div>
    </div>
  );
}

function IDMeta({ label, val }: { label: string, val: string }) {
    return (
        <div className="text-left space-y-1">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
            <p className="text-sm font-bold text-slate-800 uppercase truncate">{val}</p>
        </div>
    )
}
