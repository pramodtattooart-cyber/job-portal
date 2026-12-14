'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useUser, useFirestore, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Download,
  ShieldCheck,
  Palette,
  Loader2,
  Diamond,
  Copy,
  Check,
  Share2,
  RefreshCw,
  Layout,
  Smartphone,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { QRCodeSVG } from 'qrcode.react';
import { cn } from '@/lib/utils';
import { format, differenceInYears } from 'date-fns';
import { reserveUniqueReferId } from '@/lib/id-generator';

const THEMES = [
  {
    name: 'Sky Indigo',
    header: 'from-sky-500 via-blue-600 to-indigo-600',
    accent: 'text-indigo-700',
    softBg: 'bg-sky-50 border-sky-200',
    swatch: 'from-sky-500 to-indigo-600',
  },
  {
    name: 'Emerald Mint',
    header: 'from-emerald-500 via-teal-600 to-cyan-600',
    accent: 'text-emerald-700',
    softBg: 'bg-emerald-50 border-emerald-200',
    swatch: 'from-emerald-500 to-teal-600',
  },
  {
    name: 'Lavender Violet',
    header: 'from-violet-500 via-purple-600 to-indigo-600',
    accent: 'text-violet-700',
    softBg: 'bg-violet-50 border-violet-200',
    swatch: 'from-violet-500 to-purple-600',
  },
  {
    name: 'Coral Rose',
    header: 'from-rose-500 via-pink-500 to-orange-500',
    accent: 'text-rose-700',
    softBg: 'bg-rose-50 border-rose-200',
    swatch: 'from-rose-500 to-orange-500',
  },
  {
    name: 'Sunset Amber',
    header: 'from-amber-500 via-orange-500 to-rose-500',
    accent: 'text-amber-700',
    softBg: 'bg-amber-50 border-amber-200',
    swatch: 'from-amber-500 to-orange-600',
  },
];

function getInitials(name?: string, email?: string): string {
  const source = (name || email?.split('@')[0] || 'AG').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export default function ProfessionalIdPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const idCardRef = useRef<HTMLDivElement>(null);

  const profileRef = useMemo(() => (db && user ? doc(db, 'candidates', user.uid) : null), [db, user]);
  const { data: profile, loading } = useDoc<any>(profileRef);

  const [activeTheme, setActiveTheme] = useState(THEMES[0]);
  const [layout, setLayout] = useState<'portrait' | 'landscape'>('portrait');
  const [isClient, setIsClient] = useState(false);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const displayName = profile?.name || user?.displayName || user?.email?.split('@')[0] || 'Partner';
  const agentId = profile?.candidateId ? String(profile.candidateId).trim().toUpperCase() : '';
  const referId = profile?.referralId
    ? String(profile.referralId).trim().toUpperCase()
    : agentId;

  const copyReferral = () => {
    if (!referId) return;
    navigator.clipboard
      .writeText(referId)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
        toast({
          title: 'Refer ID Copied!',
          description: `${referId} कॉपी हो गया है — इसे वेंडर्स के साथ शेयर करें।`,
        });
      })
      .catch(() => {
        toast({ title: 'Copy Error', description: 'Could not copy Refer ID.', variant: 'destructive' });
      });
  };

  const handleShare = () => {
    if (!referId) return;
    const text = `My Official Refer ID is ${referId} (${displayName}).`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ title: 'My Official Refer ID', text }).catch(() => copyReferral());
    } else {
      copyReferral();
    }
  };

  const handleGenerateCleanId = async () => {
    if (!db || !user) return;
    setGenerating(true);
    try {
      const res = await reserveUniqueReferId(db, {
        uid: user.uid,
        displayName,
        email: user.email,
        candidateId: agentId || undefined,
      });
      if (res.ok && res.referId) {
        toast({
          title: `Official ID Ready: ${res.referId}`,
          description: 'आपका यूनिक Refer ID और Digital ID कार्ड अपडेट हो गया है।',
        });
      }
    } catch (err) {
      console.error('Error generating clean ID:', err);
      toast({ title: 'ID Creation Failed', variant: 'destructive' });
    } finally {
      setGenerating(false);
    }
  };

  const calculateAge = (dobString?: string) => {
    if (!dobString) return 'N/A';
    try {
      const years = differenceInYears(new Date(), new Date(dobString));
      return Number.isFinite(years) && years > 0 ? `${years} Yrs` : 'N/A';
    } catch {
      return 'N/A';
    }
  };

  const handlePrint = () => {
    window.print();
    toast({ title: 'Print Dialog Opened', description: 'Save as PDF or print your official ID card.' });
  };

  if (!isClient || loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
        <Loader2 className="animate-spin h-10 w-10 text-indigo-600" />
        <p className="text-xs font-bold text-slate-500">Loading your Digital ID Card...</p>
      </div>
    );
  }

  const age = calculateAge(profile?.dob);
  const avatarSrc = profile?.selfieUrl || user?.photoURL || '';
  const initials = getInitials(displayName, user?.email || undefined);
  const joinedLabel = profile?.createdAt
    ? (() => {
        try {
          return format(new Date(profile.createdAt), 'MMM yyyy');
        } catch {
          return 'Active';
        }
      })()
    : 'Active';

  return (
    <div className="space-y-8 pb-20 max-w-7xl mx-auto print:p-0">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 print:hidden">
        <div className="space-y-1.5">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-indigo-700">
            Official Partner Identity
          </p>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Digital ID Card &amp; Refer ID
          </h1>
          <p className="text-slate-600 font-semibold text-sm sm:text-base">
            आपका वेरिफाइड एजेंट आईडी कार्ड और साफ-सुथरा Refer ID।
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            disabled={generating}
            onClick={handleGenerateCleanId}
            variant="outline"
            className="h-12 px-5 rounded-2xl bg-white hover:bg-emerald-50 border-2 border-emerald-300 text-emerald-800 font-black text-xs shadow-sm"
          >
            {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Generate Clean ID
          </Button>
          <Button
            type="button"
            onClick={handlePrint}
            className="h-12 px-6 bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white rounded-2xl font-black text-xs shadow-lg"
          >
            <Download className="mr-2 h-4 w-4" /> Print / Save PDF ID
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-4 space-y-6 print:hidden">
          <Card className="box-3d-global rounded-[28px] bg-white p-6 space-y-6">
            {/* Theme Selector */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <Palette className="h-5 w-5 text-indigo-600" />
                <h2 className="text-sm font-black text-slate-900">Card Color Theme</h2>
              </div>
              <div className="grid grid-cols-5 gap-2.5">
                {THEMES.map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => setActiveTheme(t)}
                    className={cn(
                      'h-11 rounded-xl bg-gradient-to-br transition-all border-2',
                      t.swatch,
                      activeTheme.name === t.name
                        ? 'border-slate-900 scale-105 shadow-md'
                        : 'border-white opacity-75 hover:opacity-100'
                    )}
                    title={t.name}
                    aria-label={t.name}
                  />
                ))}
              </div>
            </div>

            {/* Orientation Toggle */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <Layout className="h-5 w-5 text-sky-600" />
                <h2 className="text-sm font-black text-slate-900">Card Layout</h2>
              </div>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setLayout('portrait')}
                  className={cn(
                    'py-2 rounded-lg text-xs font-black transition-all',
                    layout === 'portrait' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  Portrait
                </button>
                <button
                  type="button"
                  onClick={() => setLayout('landscape')}
                  className={cn(
                    'py-2 rounded-lg text-xs font-black transition-all',
                    layout === 'landscape' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  Landscape
                </button>
              </div>
            </div>

            {/* Big Bold Refer ID Box */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2.5">
                <Smartphone className="h-5 w-5 text-emerald-600" />
                <h2 className="text-sm font-black text-slate-900">Official Refer ID</h2>
              </div>
              <div className="p-4 bg-gradient-to-r from-sky-50 to-indigo-50 rounded-2xl border-2 border-indigo-200 space-y-3">
                <p className="font-mono font-black text-2xl sm:text-3xl text-slate-950 tracking-[0.12em] break-all select-all tabular-nums text-center">
                  {referId || 'PENDING'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    onClick={copyReferral}
                    className="h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs"
                  >
                    {copied ? <Check className="mr-1.5 h-4 w-4" /> : <Copy className="mr-1.5 h-4 w-4" />}
                    {copied ? 'Copied' : 'Copy ID'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleShare}
                    className="h-10 rounded-xl border-2 border-indigo-200 bg-white text-indigo-800 font-black text-xs"
                  >
                    <Share2 className="mr-1.5 h-4 w-4" /> Share
                  </Button>
                </div>
              </div>
            </div>

            <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200 flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                यह आईडी आपके रियल प्रोफाइल और KYC रिकॉर्ड से जुड़ा हुआ है। QR कोड स्कैन करके तुरंत वेरिफिकेशन किया जा सकता है।
              </p>
            </div>
          </Card>
        </div>

        {/* ID Card Preview Area */}
        <div className="lg:col-span-8 flex justify-center">
          <div
            ref={idCardRef}
            className={cn(
              'relative overflow-hidden box-3d-global bg-white transition-all duration-300 print:shadow-none print:m-0',
              layout === 'portrait'
                ? 'w-full max-w-[420px] rounded-[36px]'
                : 'w-full max-w-[660px] rounded-[32px]'
            )}
          >
            {/* Header Strip */}
            <div className={cn('bg-gradient-to-r p-6 sm:p-7 text-white', activeTheme.header)}>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-xl border border-white/30">
                    <Diamond className="h-6 w-6 text-white rotate-45" />
                  </div>
                  <div>
                    <p className="text-lg font-black tracking-tight leading-none">Dukaango · JobConnect</p>
                    <p className="text-xs font-bold text-white/85 mt-0.5">Authorized Partner Identity</p>
                  </div>
                </div>
                <span className="text-[11px] font-black uppercase tracking-widest bg-white/20 px-3 py-1 rounded-lg border border-white/30">
                  Official ID
                </span>
              </div>
            </div>

            <CardContent
              className={cn(
                'p-6 sm:p-8',
                layout === 'landscape' ? 'grid sm:grid-cols-12 gap-6 items-center' : 'space-y-6 text-center'
              )}
            >
              {/* Avatar + Name */}
              <div className={cn(layout === 'landscape' ? 'sm:col-span-5 text-center space-y-3' : 'space-y-4')}>
                <div className="relative inline-block mx-auto">
                  <div className={cn('p-1.5 rounded-[28px] border-2 shadow-lg bg-white', activeTheme.softBg)}>
                    <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-[22px] overflow-hidden flex items-center justify-center bg-gradient-to-br from-sky-500 to-indigo-600 text-white text-3xl font-black">
                      {avatarSrc ? (
                        <img
                          src={avatarSrc}
                          alt={displayName}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        initials
                      )}
                    </div>
                  </div>
                  <div className="absolute -bottom-2 -right-2 bg-emerald-500 p-2 rounded-xl border-4 border-white shadow-md text-white">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                </div>

                <div>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                    {displayName}
                  </h3>
                  <p className={cn('text-sm font-mono font-black tracking-wider mt-1 tabular-nums', activeTheme.accent)}>
                    Agent ID: {agentId || 'PENDING'}
                  </p>
                </div>
              </div>

              {/* Big Bold Refer ID + Details + QR */}
              <div className={cn(layout === 'landscape' ? 'sm:col-span-7 space-y-4' : 'space-y-5')}>
                {/* BIG BOLD REFER ID ON THE CARD */}
                <div className={cn('rounded-2xl border-2 p-4 text-center space-y-1', activeTheme.softBg)}>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600">
                    Official Refer ID
                  </p>
                  <p className="text-2xl sm:text-3xl font-mono font-black tracking-[0.14em] text-slate-950 break-all tabular-nums">
                    {referId || 'PENDING'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left">
                  <IDMeta label="Status" val={profile?.kycStatus || 'Active'} />
                  <IDMeta label="Role" val="Field Partner" />
                  <IDMeta label="Joined" val={joinedLabel} />
                  <IDMeta label="City / Age" val={profile?.city || age} />
                </div>

                {/* Light 3D QR Verification Footer */}
                <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-sky-50 via-white to-indigo-50 p-4 rounded-2xl border-2 border-sky-200 text-left">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] font-black uppercase tracking-wider text-indigo-700">
                      Scan to Verify
                    </p>
                    <p className="text-xs font-bold text-slate-600 leading-snug">
                      Ref: <span className="font-mono text-slate-900">{referId || user?.uid?.slice(0, 8)}</span>
                    </p>
                  </div>
                  <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm shrink-0">
                    <QRCodeSVG value={`https://dukaango.com/?ref=${encodeURIComponent(referId || user?.uid || '')}`} size={64} />
                  </div>
                </div>
              </div>
            </CardContent>
          </div>
        </div>
      </div>
    </div>
  );
}

function IDMeta({ label, val }: { label: string; val: string }) {
  return (
    <div className="space-y-0.5 min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="text-sm font-black text-slate-900 truncate">{val}</p>
    </div>
  );
}
