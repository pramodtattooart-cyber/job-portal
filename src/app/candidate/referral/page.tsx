'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Users,
  Share2,
  Copy,
  Gift,
  TrendingUp,
  CheckCircle2,
  Mail,
  MessageCircle,
  Clock,
  Zap,
  Loader2,
  X,
  Eye,
  Store,
  MapPin,
  Phone,
  Globe,
  Search,
  Inbox,
  RefreshCw,
  Check,
  Wand2,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser, useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, setDoc, collection, query, where, limit } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { normalizeCustomReferId, reserveUniqueReferId } from '@/lib/id-generator';

function parseDateMs(val: any): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val?.toMillis === 'function') return val.toMillis();
  if (typeof val?.seconds === 'number') return val.seconds * 1000;
  const parsed = Date.parse(String(val));
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatDate(val: any): string {
  const ms = parseDateMs(val);
  if (!ms) return 'Recent';
  return new Date(ms).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isVendorVerified(status?: string): boolean {
  const s = String(status || '').toUpperCase();
  return s === 'VERIFIED' || s === 'APPROVED' || s === 'ACTIVE';
}

export default function ReferralPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();

  const profileRef = useMemo(
    () => (db && user ? doc(db, 'candidates', user.uid) : null),
    [db, user]
  );
  const vendorsQuery = useMemo(
    () =>
      db && user
        ? query(collection(db, 'vendors'), where('candidateUid', '==', user.uid), limit(200))
        : null,
    [db, user]
  );

  const { data: profile, loading } = useDoc<any>(profileRef);
  const { data: rawVendors, loading: vendorsLoading } = useCollection<any>(vendorsQuery);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedVendor, setSelectedVendor] = useState<any | null>(null);
  const [customCodeInput, setCustomCodeInput] = useState('');
  const [savingId, setSavingId] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [idError, setIdError] = useState<string | null>(null);

  const primaryReferralId = useMemo(() => {
    if (profile?.referralId) return String(profile.referralId).trim().toUpperCase();
    if (profile?.candidateId) return String(profile.candidateId).trim().toUpperCase();
    if (user?.uid) return `DG-${user.uid.slice(0, 6).toUpperCase()}`;
    return '';
  }, [profile, user]);

  const secondaryCandidateId = useMemo(() => {
    if (!profile?.candidateId) return '';
    const code = String(profile.candidateId).trim().toUpperCase();
    return code !== primaryReferralId ? code : '';
  }, [profile, primaryReferralId]);

  // Ensure the user's Referral ID is always registered in referral_codes for external website sync
  useEffect(() => {
    if (!db || !user || !primaryReferralId) return;
    const displayName = profile?.name || user.displayName || user.email?.split('@')[0] || 'Partner';
    const codes = Array.from(new Set([primaryReferralId, secondaryCandidateId].filter(Boolean)));
    const nowIso = new Date().toISOString();

    if (profile && !profile.referralId) {
      setDoc(doc(db, 'candidates', user.uid), { referralId: primaryReferralId }, { merge: true }).catch(() => {});
    }

    codes.forEach((code) => {
      setDoc(
        doc(db, 'referral_codes', code),
        {
          code,
          candidateUid: user.uid,
          candidateName: displayName,
          candidateId: profile?.candidateId || primaryReferralId,
          referralId: primaryReferralId,
          active: true,
          updatedAt: nowIso,
        },
        { merge: true }
      ).catch(() => {});
    });
  }, [db, user, profile, primaryReferralId, secondaryCandidateId]);

  const referredVendors = useMemo(() => {
    const sorted = [...(rawVendors || [])].sort(
      (a, b) => parseDateMs(b.createdAt || b.updatedAt) - parseDateMs(a.createdAt || a.updatedAt)
    );
    const term = searchTerm.trim().toLowerCase();
    if (!term) return sorted;
    return sorted.filter((v) =>
      [
        v.shopName,
        v.name,
        v.ownerName,
        v.mobile,
        v.email,
        v.city,
        v.address,
        v.category,
        v.referredByCode,
        v.sourceWebsite,
        v.externalVendorId,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(term))
    );
  }, [rawVendors, searchTerm]);

  const stats = useMemo(() => {
    const list = rawVendors || [];
    const verified = list.filter((v) => isVendorVerified(v.status)).length;
    const externalSynced = list.filter((v) => v.syncedFromExternal).length;
    const totalCommission = list.reduce(
      (sum, v) => sum + (isVendorVerified(v.status) ? Number(v.commission || 0) : 0),
      0
    );
    return {
      total: list.length,
      verified,
      externalSynced,
      totalCommission,
    };
  }, [rawVendors]);

  const copyCode = (codeToCopy: string) => {
    if (!codeToCopy) return;
    navigator.clipboard.writeText(codeToCopy);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
    toast({
      title: 'Refer ID Copied!',
      description: `${codeToCopy} कॉपी हो गया है — इसे दूसरी वेबसाइट पर वेंडर को दें।`,
    });
  };

  const handleShare = () => {
    const text = `Use my Refer ID ${primaryReferralId} when registering your vendor account.`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ title: 'My Refer ID', text }).catch(() => copyCode(primaryReferralId));
    } else {
      copyCode(primaryReferralId);
    }
  };

  const handleCreateReferId = async (useCustom: boolean) => {
    if (!db || !user) return;
    setIdError(null);
    setSavingId(true);
    try {
      const displayName = profile?.name || user.displayName || user.email?.split('@')[0] || 'Agent';
      const result = await reserveUniqueReferId(db, {
        uid: user.uid,
        displayName,
        email: user.email,
        candidateId: profile?.candidateId,
        preferredCode: useCustom ? customCodeInput : undefined,
      });
      if (!result.ok || !result.referId) {
        setIdError(result.error || 'Could not create Refer ID.');
        toast({
          title: 'Refer ID Not Available',
          description: result.error || 'कृपया दूसरा Refer ID चुनें।',
          variant: 'destructive',
        });
        return;
      }
      setCustomCodeInput('');
      toast({
        title: `Refer ID Ready: ${result.referId}`,
        description: 'आपका नया यूनिक Refer ID सफलतापूर्वक क्रिएट और सेव हो गया है।',
      });
    } catch (err) {
      console.error('Refer ID creation error:', err);
      setIdError('Network error while creating Refer ID. Please try again.');
    } finally {
      setSavingId(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-blue-600 h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-20 max-w-7xl mx-auto animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <Badge className="bg-emerald-600 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-widest shadow-lg">
            Live External Referral Sync
          </Badge>
          <h2 className="text-4xl lg:text-5xl font-black text-slate-900 tracking-tight uppercase leading-none">
            MY REFERRAL ID &amp; VENDORS
          </h2>
          <p className="text-slate-600 font-bold text-sm max-w-2xl">
            जब भी कोई वेंडर आपकी दूसरी वेबसाइट पर आपका Referral ID डालेगा, उस वेंडर का पूरा नाम और डिटेल यहां तुरंत LIVE दिखाई देगा।
          </p>
        </div>
        <Button
          onClick={handleShare}
          className="h-14 px-8 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl"
        >
          <Share2 className="mr-2 h-4 w-4" /> Share Referral ID
        </Button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: BIG & BOLD Refer ID Card + ID Creator */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="box-3d-blue rounded-[36px] overflow-hidden relative">
            <div className="p-7 sm:p-8 text-center space-y-6 relative z-10">
              <div className="bg-gradient-to-br from-sky-500 to-indigo-600 h-16 w-16 rounded-2xl flex items-center justify-center mx-auto text-white shadow-lg border-2 border-white">
                <Zap className="h-8 w-8" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-indigo-700">
                  Active on External Websites
                </p>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
                  Your Official Refer ID
                </h3>
              </div>

              {/* BIG BOLD REFER ID DISPLAY */}
              <div className="p-5 bg-white rounded-3xl border-2 border-indigo-300 shadow-md space-y-4">
                <p className="font-mono font-black text-3xl sm:text-4xl text-slate-950 tracking-[0.14em] break-all select-all tabular-nums leading-tight">
                  {primaryReferralId}
                </p>
                <Button
                  type="button"
                  onClick={() => copyCode(primaryReferralId)}
                  className="w-full h-12 rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white font-black text-sm shadow-md"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-5 w-5 mr-2" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-5 w-5 mr-2" /> Copy Refer ID
                    </>
                  )}
                </Button>
              </div>

              {/* Create / Customize Clean Refer ID */}
              <div className="p-4 bg-white/90 rounded-2xl border border-sky-200 text-left space-y-3">
                <p className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Wand2 className="h-4 w-4 text-indigo-600" /> Create / Customize Your Refer ID
                </p>
                <div className="flex gap-2">
                  <Input
                    value={customCodeInput}
                    onChange={(e) => {
                      setIdError(null);
                      setCustomCodeInput(normalizeCustomReferId(e.target.value));
                    }}
                    placeholder="e.g. DG-RAHUL-2026"
                    className="h-11 bg-slate-50 border-2 border-slate-200 rounded-xl font-mono font-black text-sm uppercase tracking-wider"
                  />
                  <Button
                    type="button"
                    disabled={savingId || !customCodeInput.trim()}
                    onClick={() => handleCreateReferId(true)}
                    className="h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shrink-0"
                  >
                    {savingId ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={savingId}
                  onClick={() => handleCreateReferId(false)}
                  className="w-full h-10 rounded-xl border-2 border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 font-black text-xs"
                >
                  {savingId ? (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-1.5" />
                  )}
                  Auto-Generate Clean Unique ID
                </Button>
                {idError && (
                  <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {idError}
                  </p>
                )}
              </div>

              {secondaryCandidateId && (
                <div className="flex items-center justify-between gap-2 px-4 py-3 bg-white/90 rounded-2xl border border-indigo-200 text-left">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-500">Agent ID (Also Works)</p>
                    <p className="text-base font-mono font-black text-indigo-800 uppercase tabular-nums truncate">
                      {secondaryCandidateId}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyCode(secondaryCandidateId)}
                    className="rounded-xl border-2 font-black text-xs shrink-0"
                  >
                    <Copy className="h-3.5 w-3.5 mr-1" /> Copy
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 pt-1">
                <SocialBtn
                  icon={MessageCircle}
                  label="WhatsApp"
                  color="bg-emerald-600"
                  onClick={() => copyCode(primaryReferralId)}
                />
                <SocialBtn
                  icon={Mail}
                  label="Copy ID"
                  color="bg-sky-600"
                  onClick={() => copyCode(primaryReferralId)}
                />
                <SocialBtn
                  icon={Share2}
                  label="Share"
                  color="bg-indigo-600"
                  onClick={handleShare}
                />
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <MetricBox
              label="Total Vendors"
              val={stats.total}
              icon={Users}
              color="bg-indigo-100 text-indigo-700"
            />
            <MetricBox
              label="External Syncs"
              val={stats.externalSynced}
              icon={Globe}
              color="bg-blue-100 text-blue-700"
            />
            <MetricBox
              label="Verified"
              val={stats.verified}
              icon={CheckCircle2}
              color="bg-emerald-100 text-emerald-700"
            />
            <MetricBox
              label="Commission"
              val={`₹${stats.totalCommission.toLocaleString('en-IN')}`}
              icon={TrendingUp}
              color="bg-amber-100 text-amber-700"
            />
          </div>
        </div>

        {/* Right: Live Synced Vendors Table */}
        <div className="lg:col-span-8">
          <Card className="border-none shadow-sm rounded-[40px] overflow-hidden bg-white h-full">
            <CardHeader className="p-8 border-b border-slate-100 bg-slate-50/50 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-2xl font-black text-slate-900 uppercase tracking-tight">
                    Referred Vendors (Live Feed)
                  </CardTitle>
                  <CardDescription className="text-xs font-bold text-slate-500 mt-1">
                    जिस वेंडर ने दूसरी वेबसाइट पर आपका Referral ID ऐड किया, उसकी पूरी जानकारी
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200 w-fit">
                  <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">
                    Real-Time Sync On
                  </span>
                </div>
              </div>

              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by vendor name, shop name, mobile, city, or website..."
                  className="pl-11 h-12 bg-white border-2 border-slate-200 rounded-2xl font-bold"
                />
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {vendorsLoading ? (
                <div className="py-20 flex justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                </div>
              ) : referredVendors.length === 0 ? (
                <div className="py-20 px-6 text-center space-y-3">
                  <Inbox className="h-12 w-12 text-slate-300 mx-auto" />
                  <p className="text-base font-black text-slate-800 uppercase">अभी कोई वेंडर रेफरल नहीं आया है</p>
                  <p className="text-xs font-bold text-slate-500 max-w-md mx-auto">
                    अपना Referral ID (<span className="text-indigo-700">{primaryReferralId}</span>) दूसरी वेबसाइट पर डालते ही वेंडर का नाम, मोबाइल, पता और पूरा डिटेल यहां अपने आप शो हो जाएगा।
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-slate-50/70">
                      <TableRow className="border-slate-100 hover:bg-transparent">
                        <TableHead className="px-6 py-4 font-black uppercase text-[10px] tracking-widest text-slate-500">
                          Vendor &amp; Shop Details
                        </TableHead>
                        <TableHead className="font-black uppercase text-[10px] tracking-widest text-slate-500">
                          Contact &amp; Location
                        </TableHead>
                        <TableHead className="font-black uppercase text-[10px] tracking-widest text-slate-500 text-center">
                          Status
                        </TableHead>
                        <TableHead className="text-right pr-6 font-black uppercase text-[10px] tracking-widest text-slate-500">
                          Action
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {referredVendors.map((v) => {
                        const verified = isVendorVerified(v.status);
                        const rejected = String(v.status || '').toUpperCase() === 'REJECTED';
                        const shop = v.shopName || v.name || 'Vendor';
                        const owner = v.ownerName && v.ownerName !== shop ? v.ownerName : '';
                        const locationText =
                          v.fullFormattedAddress ||
                          [v.address, v.city, v.state, v.pincode].filter(Boolean).join(', ') ||
                          'Not Provided';

                        return (
                          <TableRow key={v.id} className="hover:bg-slate-50/70 border-slate-100">
                            <TableCell className="px-6 py-5">
                              <div className="flex items-start gap-3.5">
                                <div className="h-11 w-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                  <Store className="h-5 w-5" />
                                </div>
                                <div className="space-y-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <p className="text-sm font-black text-slate-900 uppercase">{shop}</p>
                                    {v.syncedFromExternal && (
                                      <Badge className="bg-blue-100 text-blue-700 border-none text-[9px] font-black uppercase">
                                        <Globe className="h-2.5 w-2.5 mr-1" /> External Website
                                      </Badge>
                                    )}
                                  </div>
                                  {owner && (
                                    <p className="text-xs font-bold text-slate-700">Owner: {owner}</p>
                                  )}
                                  <p className="text-[10px] font-bold text-slate-500 uppercase">
                                    Ref Used: <span className="text-indigo-700">{v.referredByCode || primaryReferralId}</span>
                                    {v.category ? ` • ${v.category}` : ''}
                                  </p>
                                  <p className="text-[10px] font-bold text-slate-400">
                                    {formatDate(v.createdAt)}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="py-5">
                              <div className="space-y-1">
                                <p className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                                  <Phone className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                  {v.mobile || 'N/A'}
                                </p>
                                <p className="text-xs font-bold text-slate-600 flex items-start gap-1.5 max-w-[240px]">
                                  <MapPin className="h-3.5 w-3.5 text-indigo-500 shrink-0 mt-0.5" />
                                  <span className="line-clamp-2">{locationText}</span>
                                </p>
                              </div>
                            </TableCell>
                            <TableCell className="text-center py-5">
                              <Badge
                                className={cn(
                                  'rounded-full px-3 py-1 font-black text-[9px] uppercase tracking-widest border-none',
                                  verified
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : rejected
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-amber-100 text-amber-700'
                                )}
                              >
                                <span className="flex items-center gap-1">
                                  {verified ? (
                                    <CheckCircle2 className="h-3 w-3" />
                                  ) : rejected ? (
                                    <X className="h-3 w-3" />
                                  ) : (
                                    <Clock className="h-3 w-3" />
                                  )}
                                  {v.status || 'Pending'}
                                </span>
                              </Badge>
                              <p className="text-xs font-black text-emerald-600 mt-1.5">
                                + ₹{Number(v.commission || 0).toLocaleString('en-IN')}
                              </p>
                            </TableCell>
                            <TableCell className="text-right pr-6 py-5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedVendor(v)}
                                className="rounded-xl border-2 font-black text-[10px] uppercase hover:bg-indigo-600 hover:text-white hover:border-indigo-600"
                              >
                                <Eye className="h-3.5 w-3.5 mr-1" /> Full Details
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Full Vendor Details Modal */}
      <Dialog open={Boolean(selectedVendor)} onOpenChange={(open) => !open && setSelectedVendor(null)}>
        <DialogContent className="max-w-2xl rounded-3xl p-6 sm:p-8 max-h-[90dvh] overflow-y-auto">
          {selectedVendor && (
            <div className="space-y-6">
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Badge className="bg-indigo-100 text-indigo-700 border-none font-black text-[10px] uppercase">
                    Ref ID: {selectedVendor.referredByCode || primaryReferralId}
                  </Badge>
                  {selectedVendor.syncedFromExternal && (
                    <Badge className="bg-blue-100 text-blue-700 border-none font-black text-[10px] uppercase">
                      Synced From External Website
                    </Badge>
                  )}
                </div>
                <DialogTitle className="text-2xl font-black text-slate-900 uppercase">
                  {selectedVendor.shopName || selectedVendor.name || 'Vendor Details'}
                </DialogTitle>
                <DialogDescription className="font-bold text-slate-600">
                  Complete vendor details received against your Referral ID
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <DetailTile label="Vendor / Owner Name" value={selectedVendor.ownerName || selectedVendor.name} />
                <DetailTile label="Shop / Business Name" value={selectedVendor.shopName || selectedVendor.name} />
                <DetailTile label="Mobile Number" value={selectedVendor.mobile} />
                <DetailTile label="Email Address" value={selectedVendor.email} />
                <DetailTile label="Business Category" value={selectedVendor.category} />
                <DetailTile label="Plan / Package" value={selectedVendor.planName} />
                <DetailTile label="City" value={selectedVendor.city} />
                <DetailTile label="District" value={selectedVendor.district} />
                <DetailTile label="State" value={selectedVendor.state} />
                <DetailTile label="Pincode" value={selectedVendor.pincode} />
                <DetailTile label="External Vendor ID" value={selectedVendor.externalVendorId} />
                <DetailTile label="Source Website" value={selectedVendor.sourceWebsite} />
                <DetailTile label="Status" value={selectedVendor.status || 'Pending'} />
                <DetailTile
                  label="Commission"
                  value={`₹ ${Number(selectedVendor.commission || 0).toLocaleString('en-IN')}`}
                />
                <DetailTile label="Synced Date & Time" value={formatDate(selectedVendor.createdAt)} />
                <DetailTile label="GPS / Location" value={selectedVendor.gps} />
              </div>

              <DetailTile
                label="Full Address"
                value={
                  selectedVendor.fullFormattedAddress ||
                  [
                    selectedVendor.address,
                    selectedVendor.city,
                    selectedVendor.district,
                    selectedVendor.state,
                    selectedVendor.pincode,
                  ]
                    .filter(Boolean)
                    .join(', ')
                }
              />

              {selectedVendor.notes && <DetailTile label="Additional Notes" value={selectedVendor.notes} />}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DetailTile({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
      <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">{label}</p>
      <p className="text-sm font-black text-slate-900 mt-1 break-words">{value || 'Not Provided'}</p>
    </div>
  );
}

function SocialBtn({ icon: Icon, label, color, onClick }: any) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-2 group cursor-pointer">
      <div
        className={cn(
          'h-12 w-12 rounded-2xl flex items-center justify-center text-white shadow-md transition-transform group-hover:scale-105',
          color
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <span className="text-[10px] font-black uppercase tracking-wider text-slate-600">{label}</span>
    </button>
  );
}

function MetricBox({ label, val, icon: Icon, color }: any) {
  return (
    <Card className="border-none shadow-sm rounded-3xl bg-white p-5">
      <div className="flex items-center gap-3">
        <div className={cn('p-3 rounded-2xl', color)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider truncate">{label}</p>
          <p className="text-xl font-black text-slate-900 mt-0.5 truncate">{val}</p>
        </div>
      </div>
    </Card>
  );
}
