'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Store, 
  Gift, 
  Wallet, 
  TrendingUp, 
  Lock, 
  Zap, 
  Loader2, 
  Diamond,
  ChevronRight,
  Activity,
  Landmark,
  CheckCircle2,
  Pencil
} from 'lucide-react';
import { useDoc, useFirestore, useUser, useCollection } from '@/firebase';
import { doc, collection, query, where, addDoc, increment, updateDoc, setDoc } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { Label } from '@/components/ui/label';

export default function CandidateDashboard() {
  const { user: authUser } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  
  const profileRef = useMemo(() => (db && authUser ? doc(db, 'candidates', authUser.uid) : null), [db, authUser]);
  const { data: profile, loading: profileLoading } = useDoc<any>(profileRef);

  const vendorsQuery = useMemo(() => (db && authUser ? query(collection(db, 'vendors'), where('candidateUid', '==', authUser.uid)) : null), [db, authUser]);
  const { data: vendors } = useCollection<any>(vendorsQuery);

  const [isClient, setIsClient] = useState(false);
  const [vendorName, setVendorName] = useState("");
  const [vendorMobile, setVendorMobile] = useState("");
  const [vendorCategory, setVendorCategory] = useState("Retail & Kirana QR");

  const [isEditingBank, setIsEditingBank] = useState(false);
  const [savingBank, setSavingBank] = useState(false);
  const [bankForm, setBankForm] = useState({
    bankHolder: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    upiId: '',
  });

  useEffect(() => { 
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (profile) {
      setBankForm({
        bankHolder: profile.bankHolder || profile.name || '',
        bankName: profile.bankName || '',
        accountNumber: profile.accountNumber || profile.bankAcc || '',
        ifscCode: profile.ifscCode || profile.bankIfsc || '',
        upiId: profile.upiId || '',
      });
    }
  }, [profile]);

  const handleSaveBankDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !authUser) {
      toast({ title: "Sign In Required", description: "Please sign in to save your bank account.", variant: "destructive" });
      return;
    }

    const holder = bankForm.bankHolder.trim();
    const bank = bankForm.bankName.trim();
    const acc = bankForm.accountNumber.trim();
    const ifsc = bankForm.ifscCode.trim().toUpperCase();
    const upi = bankForm.upiId.trim();

    if (!holder || !bank || acc.length < 6 || ifsc.length < 4) {
      toast({
        title: "Incomplete Bank Details",
        description: "Please enter Account Holder Name, Bank Name, Account Number, and IFSC Code.",
        variant: "destructive",
      });
      return;
    }

    setSavingBank(true);
    try {
      await setDoc(
        doc(db, 'candidates', authUser.uid),
        {
          bankHolder: holder,
          bankName: bank,
          accountNumber: acc,
          bankAcc: acc,
          ifscCode: ifsc,
          bankIfsc: ifsc,
          upiId: upi,
          bankUpdatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setIsEditingBank(false);
      toast({
        title: "Bank Account Saved!",
        description: "Your payout bank account is now linked to your dashboard.",
      });
    } catch (err) {
      console.error('Error saving bank account:', err);
      toast({
        title: "Save Failed",
        description: "Could not save bank account details. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingBank(false);
    }
  };

  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !authUser || !profile) return;
    if (!vendorName.trim() || !vendorMobile.trim()) {
      toast({ title: "Incomplete Signal", description: "Please enter Shop Name & Mobile!" });
      return;
    }

    try {
      const newVendor = {
        name: vendorName.trim(),
        category: vendorCategory,
        mobile: vendorMobile.trim(),
        status: "VERIFIED",
        commission: 250,
        candidateUid: authUser.uid,
        referredByWorkerId: profile.candidateId || 'NONE',
        createdAt: new Date().toISOString(),
      };
      
      await addDoc(collection(db, 'vendors'), newVendor);
      await updateDoc(doc(db, 'candidates', authUser.uid), {
        walletBalance: increment(250),
        totalEarnings: increment(250)
      });

      setVendorName("");
      setVendorMobile("");
      toast({ title: "Vendor Signal Captured!", description: "+₹250 Commission Credited." });
    } catch (err) {
      console.error('Error adding vendor:', err);
      toast({ title: "Sync Fault", variant: "destructive" });
    }
  };

  if (!isClient || profileLoading) return (
    <div className="flex flex-col items-center justify-center h-[70vh] gap-6">
        <div className="relative">
          <Loader2 className="h-16 w-16 animate-spin text-blue-600" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-6 w-6 flex items-center justify-center">
             <Diamond className="h-4 w-4 text-blue-400 rotate-45" />
          </div>
        </div>
        <p className="text-[12px] font-black uppercase tracking-[0.5em] text-slate-400 animate-pulse text-center">Synchronizing Master Hub Node...</p>
    </div>
  );

  const verifiedCount = vendors?.filter((v: any) => v.status === "VERIFIED").length || 0;
  const pendingCount = vendors?.filter((v: any) => v.status === "PENDING").length || 0;
  const stageUnlocked = profile?.kycStatus === 'Verified';
  const savedAccountNumber = profile?.accountNumber || profile?.bankAcc || '';
  const savedIfscCode = profile?.ifscCode || profile?.bankIfsc || '';
  const hasBankLinked = Boolean(profile?.bankName && savedAccountNumber && savedIfscCode);
  const maskedAccount =
    savedAccountNumber.length > 4
      ? `${'•'.repeat(Math.max(4, savedAccountNumber.length - 4))}${savedAccountNumber.slice(-4)}`
      : savedAccountNumber;

  return (
    <div className="space-y-6 sm:space-y-8 animate-in slide-in-from-bottom-8 duration-1000">
      <div className="bg-white px-5 sm:px-8 py-5 sm:py-6 rounded-3xl sm:rounded-[40px] flex flex-wrap items-center justify-between gap-4 sm:gap-6 shadow-sm border border-slate-100">
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl sm:rounded-[24px] bg-gradient-to-br from-[#1E1B4B] to-[#0284C7] flex items-center justify-center text-white shadow-lg rotate-12 shrink-0">
            <Activity className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
          </div>
          <div>
            <span className="px-3 py-1 rounded-full bg-sky-50 text-[#0284C7] text-[10px] font-black uppercase tracking-[0.25em] sm:tracking-[0.3em]">
              Partner Node • Grid Active
            </span>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tighter text-[#1E1B4B] mt-2 uppercase">
              WELCOME TO THE GRID.
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
           <div className="text-right hidden sm:block">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Master Agent ID</p>
              <p className="text-sm font-mono font-black text-[#1E1B4B]">{profile?.candidateId || 'SYNCING...'}</p>
           </div>
           <div
            className={cn(
              "px-4 sm:px-6 py-3 rounded-2xl text-[10px] font-black border-b-4 uppercase tracking-widest shadow-lg",
              stageUnlocked
                ? "bg-emerald-50 text-emerald-700 border-emerald-700"
                : "bg-amber-500 text-slate-950 border-amber-700"
            )}
          >
            {stageUnlocked ? "● GRID UNLOCKED (ACTIVE)" : "🔒 GRID LOCKED (PREVIEW)"}
          </div>
        </div>
      </div>

      {/* Bank Account Setup / Management Card (Always Available in User Dashboard) */}
      <Card className="bg-white rounded-3xl sm:rounded-[40px] shadow-sm border border-slate-100 overflow-hidden">
        <CardContent className="p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={cn(
                "w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm",
                hasBankLinked ? "bg-emerald-50 text-emerald-600" : "bg-indigo-50 text-indigo-600"
              )}>
                <Landmark className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-black text-[#1E1B4B] uppercase tracking-tight">
                    Bank Account Details
                  </h2>
                  <Badge className={cn(
                    "border-none text-[10px] font-black uppercase tracking-widest",
                    hasBankLinked ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"
                  )}>
                    {hasBankLinked ? "Linked" : "Not Added"}
                  </Badge>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
                  {hasBankLinked
                    ? "Your commission & salary payouts will be sent to this bank account."
                    : "Payouts receive karne ke liye apna bank account yahan add karein."}
                </p>
              </div>
            </div>

            {!isEditingBank && (
              <Button
                type="button"
                onClick={() => setIsEditingBank(true)}
                variant={hasBankLinked ? "outline" : "default"}
                className={cn(
                  "h-11 px-5 rounded-xl font-black uppercase text-xs tracking-wider shrink-0",
                  !hasBankLinked && "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md"
                )}
              >
                {hasBankLinked ? (
                  <>
                    <Pencil className="w-4 h-4 mr-2" /> Edit Bank Details
                  </>
                ) : (
                  <>
                    <Landmark className="w-4 h-4 mr-2" /> Add Bank Account
                  </>
                )}
              </Button>
            )}
          </div>

          {hasBankLinked && !isEditingBank && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-2 border-t border-slate-100">
              <div className="bg-slate-50 rounded-2xl p-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Account Holder</p>
                <p className="text-sm font-black text-[#1E1B4B] mt-1 truncate">{profile?.bankHolder || profile?.name || '—'}</p>
              </div>
              <div className="bg-slate-50 rounded-2xl p-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Bank Name</p>
                <p className="text-sm font-black text-[#1E1B4B] mt-1 truncate">{profile?.bankName}</p>
              </div>
              <div className="bg-slate-50 rounded-2xl p-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Account Number</p>
                <p className="text-sm font-mono font-black text-[#1E1B4B] mt-1">{maskedAccount}</p>
              </div>
              <div className="bg-slate-50 rounded-2xl p-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">IFSC / UPI</p>
                <p className="text-sm font-mono font-black text-[#1E1B4B] mt-1 truncate">
                  {savedIfscCode}{profile?.upiId ? ` • ${profile.upiId}` : ''}
                </p>
              </div>
            </div>
          )}

          {isEditingBank && (
            <form onSubmit={handleSaveBankDetails} className="pt-4 border-t border-slate-100 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Account Holder Name *</Label>
                  <input
                    type="text"
                    value={bankForm.bankHolder}
                    onChange={(e) => setBankForm((prev) => ({ ...prev, bankHolder: e.target.value }))}
                    placeholder="e.g. Rajesh Kumar Verma"
                    className="w-full h-12 bg-slate-50 border border-slate-200 font-bold rounded-xl px-4 text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Bank Name *</Label>
                  <input
                    type="text"
                    value={bankForm.bankName}
                    onChange={(e) => setBankForm((prev) => ({ ...prev, bankName: e.target.value }))}
                    placeholder="e.g. State Bank of India"
                    className="w-full h-12 bg-slate-50 border border-slate-200 font-bold rounded-xl px-4 text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">Account Number *</Label>
                  <input
                    type="text"
                    value={bankForm.accountNumber}
                    onChange={(e) => setBankForm((prev) => ({ ...prev, accountNumber: e.target.value }))}
                    placeholder="Enter bank account number"
                    className="w-full h-12 bg-slate-50 border border-slate-200 font-mono font-bold rounded-xl px-4 text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">IFSC Code *</Label>
                  <input
                    type="text"
                    value={bankForm.ifscCode}
                    onChange={(e) => setBankForm((prev) => ({ ...prev, ifscCode: e.target.value.toUpperCase() }))}
                    placeholder="e.g. SBIN0001234"
                    className="w-full h-12 bg-slate-50 border border-slate-200 font-mono font-bold uppercase rounded-xl px-4 text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                    required
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-1">UPI ID (Optional)</Label>
                  <input
                    type="text"
                    value={bankForm.upiId}
                    onChange={(e) => setBankForm((prev) => ({ ...prev, upiId: e.target.value }))}
                    placeholder="e.g. yourname@upi"
                    className="w-full h-12 bg-slate-50 border border-slate-200 font-bold rounded-xl px-4 text-sm text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={savingBank}
                  onClick={() => setIsEditingBank(false)}
                  className="h-11 px-6 rounded-xl font-black uppercase text-xs tracking-wider"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={savingBank}
                  className="h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase text-xs tracking-wider shadow-md"
                >
                  {savingBank ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                  ) : (
                    <><CheckCircle2 className="w-4 h-4 mr-2" /> Save Bank Account</>
                  )}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {!stageUnlocked ? (
        <Card className="bg-white rounded-[64px] p-16 lg:p-24 border-4 border-dashed border-amber-200 text-center space-y-8 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-10 opacity-5 group-hover:opacity-10 transition-opacity"><Diamond className="h-40 w-40 rotate-12" /></div>
          <div className="w-24 h-24 rounded-[40px] bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-xl border-b-8 border-amber-300 rotate-12">
            <Lock className="w-10 h-10" />
          </div>
          <div className="space-y-4">
            <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">EARNING MATRIX LOCKED</h2>
            <p className="text-lg text-slate-500 max-w-xl mx-auto font-medium leading-relaxed">
              Complete your Training Center modules & Admin Verification to unlock live vendor onboarding and instant commission payouts.
            </p>
          </div>
          <div className="pt-6">
            <Button asChild className="h-20 px-12 rounded-[32px] bg-[#2563EB] hover:bg-blue-700 text-white font-black uppercase tracking-[0.4em] text-lg shadow-3xl shadow-blue-900/40 border-b-8 border-blue-900">
               <Link href="/candidate/training">Unlock Grid Now <ChevronRight className="ml-3 h-6 w-6" /></Link>
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <KPICard 
              label="Available Wallet" 
              value={`₹ ${(profile?.walletBalance || 0).toLocaleString()}`} 
              icon={Wallet} 
              color="border-b-[#0284C7]" 
              iconColor="text-[#0284C7]"
              badge="Ready to Withdraw"
              href="/candidate/wallet"
            />
            <KPICard 
              label="My Commission" 
              value={`₹ ${(profile?.totalEarnings || 0).toLocaleString()}`} 
              icon={Gift} 
              color="border-b-[#DB2777]" 
              iconColor="text-[#DB2777]"
              badge="₹250 / Verified Vendor"
              href="/candidate/wallet"
            />
            <KPICard 
              label="My Vendors" 
              value={vendors?.length || 0} 
              icon={Store} 
              color="border-b-[#1E1B4B]" 
              iconColor="text-[#1E1B4B]"
              badge={`${verifiedCount} Verified • ${pendingCount} Pending`}
              href="/candidate/vendors"
            />
            <KPICard 
              label="Performance Score" 
              value="94%" 
              icon={TrendingUp} 
              color="border-b-[#F472B6]" 
              iconColor="text-[#F472B6]"
              badge="Top Partner Tier"
              href="/candidate/performance"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleAddVendor}
              className="lg:col-span-5 bg-white p-10 rounded-[56px] space-y-8 shadow-sm border border-slate-100"
            >
              <div className="flex items-center justify-between">
                <Badge className="bg-sky-50 text-[#0284C7] border-none px-4 py-1 font-black uppercase text-[10px] tracking-widest">
                  LIVE MERCHANT SYNC
                </Badge>
                <span className="text-xs font-black text-emerald-600">+₹250 Instant</span>
              </div>
              <h3 className="text-3xl font-black text-[#1E1B4B] uppercase tracking-tighter leading-none">Register New <br/> Vendor Node</h3>

              <div className="space-y-6">
                 <div className="space-y-3">
                   <Label className="text-[10px] font-black uppercase text-slate-400 ml-2">Shop / Business Name *</Label>
                   <input
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                    placeholder="e.g. Royal Kirana Store"
                    className="w-full h-16 bg-slate-50 border-none font-bold rounded-2xl px-6 shadow-inner text-base focus:ring-4 focus:ring-sky-100 outline-none transition-all"
                   />
                 </div>

                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                   <div className="space-y-3">
                     <Label className="text-[10px] font-black uppercase text-slate-400 ml-2">Owner Mobile *</Label>
                     <input
                        value={vendorMobile}
                        onChange={(e) => setVendorMobile(e.target.value)}
                        placeholder="+91 XXXXX XXXXX"
                        className="w-full h-16 bg-slate-50 border-none font-bold rounded-2xl px-6 shadow-inner text-base focus:ring-4 focus:ring-sky-100 outline-none transition-all"
                     />
                   </div>
                   <div className="space-y-3">
                     <Label className="text-[10px] font-black uppercase text-slate-400 ml-2">Category</Label>
                     <select
                        value={vendorCategory}
                        onChange={(e) => setVendorCategory(e.target.value)}
                        className="w-full h-16 px-6 rounded-2xl bg-slate-50 border-none text-base font-bold shadow-inner focus:ring-4 focus:ring-sky-100 transition-all outline-none"
                     >
                        <option>Retail & Kirana QR</option>
                        <option>Electronics POS</option>
                        <option>Medical / Clinic</option>
                        <option>Restaurant / Cafe</option>
                     </select>
                   </div>
                 </div>
              </div>

              <Button
                type="submit"
                className="w-full h-20 rounded-[32px] bg-[#1E1B4B] hover:bg-black text-white font-black uppercase tracking-[0.4em] text-lg active:translate-y-0.5 transition"
              >
                + Deploy Signal via API
              </Button>
            </form>

            <Card className="lg:col-span-7 bg-white p-10 rounded-[56px] flex flex-col h-full shadow-sm border border-slate-100">
              <div className="flex justify-between items-center pb-6 border-b border-slate-100">
                <div>
                  <h3 className="font-black text-2xl text-[#1E1B4B] uppercase tracking-tighter">Verified Network</h3>
                  <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-1">Live KYC & Commission Audit Feed</p>
                </div>
                <div className="flex items-center gap-2">
                   <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
                   <Badge className="bg-sky-50 text-[#0284C7] border-none px-4 py-2 font-black text-xs">
                     {vendors?.length || 0} Synced Nodes
                   </Badge>
                </div>
              </div>

              <div className="divide-y divide-slate-100 mt-4 max-h-[500px] overflow-y-auto pr-2 scrollbar-hide">
                {vendors?.map((v: any) => (
                  <div key={v.id} className="py-6 flex items-center justify-between gap-6 group transition-all">
                    <div className="min-w-0 flex items-center gap-6">
                       <div className="h-14 w-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-[#1E1B4B] group-hover:text-white transition-all shadow-sm">
                          <Store className="h-7 w-7" />
                       </div>
                       <div className="min-w-0">
                          <p className="font-black text-lg text-[#1E1B4B] truncate uppercase leading-none">{v.name}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">
                            {v.category} • {v.mobile}
                          </p>
                       </div>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge
                        className={cn(
                          "px-4 py-1.5 rounded-full text-[9px] font-black uppercase border-none shadow-sm",
                          v.status === "VERIFIED" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                        )}
                      >
                        {v.status}
                      </Badge>
                      <p className="text-xl font-black text-[#1E1B4B] mt-2 tracking-tighter">+₹{v.commission}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function KPICard({ label, value, icon: Icon, color, iconColor, badge, href }: any) {
  return (
    <Link href={href} className={cn("bg-white p-7 rounded-[40px] border-b-4 cursor-pointer group shadow-sm", color)}>
      <div className="flex items-center justify-between mb-4">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
        <div className={cn("p-3 rounded-2xl shadow-md transition-transform group-hover:rotate-12 bg-white", iconColor)}>
            <Icon className="w-5 h-5" />
        </div>
      </div>
      <p className="text-4xl font-black text-[#1E1B4B] tracking-tighter">{value}</p>
      <Badge className={cn("inline-block mt-6 text-[9px] font-black px-4 py-1 rounded-full border-none shadow-sm", iconColor.replace('text', 'bg').replace('500', '100'))}>
        {badge}
      </Badge>
    </Link>
  );
}
