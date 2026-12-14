'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  IndianRupee,
  ArrowUpRight,
  Wallet,
  Loader2,
  Zap,
  Lock,
  ShieldCheck,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { useUser, useFirestore, useDoc, useCollection } from '@/firebase';
import { doc, collection, query, where, addDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

export default function WithdrawMoneyPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();

  const profileRef = useMemo(() => (db && user ? doc(db, 'candidates', user.uid) : null), [db, user]);
  const { data: profile, loading } = useDoc<any>(profileRef);

  const historyQuery = useMemo(
    () => (db && user ? query(collection(db, 'payouts'), where('candidateUid', '==', user.uid)) : null),
    [db, user]
  );
  const { data: history } = useCollection<any>(historyQuery);

  const paymentConfigRef = useMemo(() => (db ? doc(db, 'site_settings', 'payment_config') : null), [db]);
  const { data: paymentConfig } = useDoc<any>(paymentConfigRef);

  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [upiId, setUpiId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (profile?.upiId) setUpiId(profile.upiId);
  }, [profile]);

  const firstMinRule = useMemo(() => {
    const n = Number(paymentConfig?.firstWithdrawalMin);
    return Number.isFinite(n) && n >= 0 ? n : 20000;
  }, [paymentConfig]);

  const regularMinRule = useMemo(() => {
    const n = Number(paymentConfig?.minWithdrawalAmount);
    return Number.isFinite(n) && n > 0 ? n : 500;
  }, [paymentConfig]);

  const paidPayouts = history?.filter((p: any) => ['Paid', 'Completed', 'Approved'].includes(p.status)) || [];
  const pendingPayouts = history?.filter((p: any) => ['Requested', 'Processing', 'Pending'].includes(p.status)) || [];
  const withdrawnTotal = paidPayouts.reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
  const processingTotal = pendingPayouts.reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
  const availableBalance = Math.max(0, Number(profile?.walletBalance || 0) - processingTotal);
  const isFirstWithdrawal = paidPayouts.length === 0;
  const minWithdrawalAmount = isFirstWithdrawal ? firstMinRule : regularMinRule;

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !db || !profile) return;

    const amt = Number(withdrawAmount);
    if (isFirstWithdrawal && (availableBalance < firstMinRule || !amt || amt < firstMinRule)) {
      toast({
        title: `पहला विड्रॉल ₹${firstMinRule.toLocaleString()} से कम नहीं होगा`,
        description: `फर्स्ट पेमेंट के लिए कम से कम ₹${firstMinRule.toLocaleString()} बैलेंस और विड्रॉल अमाउंट जरूरी है।`,
        variant: 'destructive',
      });
      return;
    }

    if (!isFirstWithdrawal && (!amt || amt < regularMinRule)) {
      toast({
        title: 'Minimum Amount Required',
        description: `Minimum withdrawal amount is ₹${regularMinRule.toLocaleString()}!`,
        variant: 'destructive',
      });
      return;
    }

    if (amt > availableBalance) {
      toast({
        title: 'Insufficient Balance',
        description: `Available balance is ₹${availableBalance.toLocaleString()} (after processing payouts).`,
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    const payoutData = {
      candidateUid: user.uid,
      candidateName: profile.name || user.displayName || 'Agent',
      amount: amt,
      upiId: upiId.trim(),
      status: 'Requested',
      requestedAt: new Date().toISOString(),
      method: upiId.trim() ? 'UPI Transfer' : 'Bank Transfer',
      accountDetails:
        upiId.trim() ||
        `${profile.bankName || 'Bank'} • ****${String(profile.accountNumber || 'XXXX').slice(-4)}`,
      isFirstPayout: isFirstWithdrawal,
    };

    try {
      await addDoc(collection(db, 'payouts'), payoutData);
      setWithdrawAmount('');
      toast({
        title: 'विड्रॉल रिक्वेस्ट भेजी गई!',
        description: `₹${amt.toLocaleString()} प्रोसेसिंग में है।`,
      });
    } catch (err) {
      console.error('Error submitting withdrawal request:', err);
      toast({ title: 'Sync Fault', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin h-10 w-10 text-sky-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20 max-w-7xl mx-auto animate-in fade-in duration-500">
      <header className="box-3d-sky rounded-[36px] p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <Badge className="bg-sky-600 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-widest">
            Live Payout Center
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-950 tracking-tight uppercase leading-none">
            Instant Payouts
          </h1>
          <p className="text-slate-700 font-bold text-sm sm:text-base">
            {isFirstWithdrawal
              ? `पहला विड्रॉल कम से कम ₹${firstMinRule.toLocaleString()} होने पर खुलेगा।`
              : `अपनी कमाई सीधे बैंक या UPI में विड्रॉ करें (Min ₹${regularMinRule.toLocaleString()})।`}
          </p>
        </div>

        <div className="bg-white/95 border-2 border-emerald-200 p-5 sm:p-6 rounded-3xl shadow-md flex items-center gap-5 shrink-0">
          <div className="text-right">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Available Balance</p>
            <p className="text-3xl font-black text-emerald-700">₹ {availableBalance.toLocaleString()}</p>
          </div>
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md border-2 border-white">
            <Wallet className="h-7 w-7" />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* WITHDRAW FORM */}
        <div className="lg:col-span-7">
          <Card className="box-3d-global rounded-[36px] overflow-hidden bg-white">
            <CardHeader className="bg-gradient-to-r from-sky-50 to-emerald-50 p-6 sm:p-8 border-b-2 border-sky-100">
              <CardTitle className="text-2xl font-black text-slate-950 uppercase">Request Withdrawal</CardTitle>
              <CardDescription className="text-xs font-bold text-slate-600 mt-1">
                {isFirstWithdrawal
                  ? `पहला विड्रॉल नियम: कम से कम ₹${firstMinRule.toLocaleString()} उपलब्ध बैलेंस जरूरी है।`
                  : `न्यूनतम विड्रॉल अमाउंट: ₹${regularMinRule.toLocaleString()}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 sm:p-8">
              <form onSubmit={handleWithdraw} className="space-y-7">
                <div className="box-3d-emerald rounded-[28px] p-6 space-y-5">
                  <div className="flex flex-wrap justify-between items-center gap-4">
                    <div>
                      <span className="text-[10px] font-black text-emerald-800 uppercase tracking-widest block mb-1">
                        Available Balance
                      </span>
                      <span className="text-4xl sm:text-5xl font-black text-slate-950 tracking-tight">
                        ₹ {availableBalance.toLocaleString()}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setWithdrawAmount(String(availableBalance))}
                      className="px-5 h-12 rounded-2xl bg-white hover:bg-emerald-50 text-emerald-800 text-xs font-black uppercase tracking-widest border-2 border-emerald-300 shadow-sm transition-all cursor-pointer"
                    >
                      MAX
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-emerald-200/80">
                    <div className="bg-white/85 rounded-2xl p-3.5 border border-emerald-200">
                      <span className="text-[10px] font-black text-slate-600 uppercase block">
                        Withdrawn (विड्रॉ हुआ)
                      </span>
                      <span className="text-lg font-black text-emerald-700">₹ {withdrawnTotal.toLocaleString()}</span>
                    </div>
                    <div className="bg-white/85 rounded-2xl p-3.5 border border-amber-200">
                      <span className="text-[10px] font-black text-slate-600 uppercase block">
                        Processing (प्रोसेसिंग)
                      </span>
                      <span className="text-lg font-black text-amber-700">₹ {processingTotal.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label className="text-xs font-black uppercase text-slate-800 ml-1">
                      Target UPI ID (Optional if Bank Linked)
                    </Label>
                    <div className="relative">
                      <Zap className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-sky-600" />
                      <Input
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="name@bank"
                        className="input-3d-light h-14 pl-12 rounded-2xl font-black text-base text-slate-950"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-black uppercase text-slate-800 ml-1">
                      Withdrawal Amount (Min ₹{minWithdrawalAmount.toLocaleString()}) *
                    </Label>
                    <div className="relative">
                      <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald-600" />
                      <Input
                        type="number"
                        min={minWithdrawalAmount}
                        max={availableBalance}
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        placeholder={String(minWithdrawalAmount)}
                        className="input-3d-light h-14 pl-12 rounded-2xl font-black text-xl text-emerald-700"
                      />
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting || availableBalance < minWithdrawalAmount}
                  className="btn-3d-emerald w-full h-16 text-white font-black uppercase tracking-widest text-base rounded-2xl"
                >
                  {isSubmitting ? (
                    <Loader2 className="animate-spin h-7 w-7" />
                  ) : availableBalance < minWithdrawalAmount ? (
                    <span className="flex items-center gap-2">
                      <Lock className="h-5 w-5" /> Min ₹{minWithdrawalAmount.toLocaleString()} Required
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <ArrowUpRight className="h-6 w-6" /> Request Payout
                    </span>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* LIGHT 3D INFO PANELS */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="box-3d-lavender rounded-[36px] p-8 relative overflow-hidden">
            <div className="relative z-10 space-y-5">
              <div className="bg-gradient-to-br from-indigo-500 to-violet-600 w-fit p-4 rounded-2xl text-white shadow-lg border-2 border-white">
                <ShieldCheck className="h-8 w-8" />
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-950 uppercase tracking-tight leading-tight">
                Verified Direct Settlement
              </h3>
              <p className="text-slate-700 text-sm font-bold leading-relaxed">
                सभी पेआउट आपके वेरिफाइड प्रोफाइल और KYC के आधार पर सीधे बैंक या UPI में ट्रांसफर किए जाते हैं। सामान्य समय:{' '}
                <span className="text-indigo-700 font-black">2-4 घंटे</span>।
              </p>
            </div>
          </Card>

          <div className="box-3d-sky rounded-[36px] p-7 space-y-5">
            <div className="flex items-center gap-3">
              <Clock className="h-6 w-6 text-sky-700" />
              <p className="text-xs font-black uppercase text-sky-900 tracking-widest">Live Payout Summary</p>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center bg-white/90 rounded-2xl p-4 border border-sky-100">
                <span className="text-xs font-bold text-slate-600 uppercase">Processing (प्रोसेसिंग)</span>
                <span className="text-xl font-black text-amber-600">₹ {processingTotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center bg-white/90 rounded-2xl p-4 border border-sky-100">
                <span className="text-xs font-bold text-slate-600 uppercase">Withdrawn (कुल विड्रॉ हुआ)</span>
                <span className="text-xl font-black text-emerald-600">₹ {withdrawnTotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center bg-white/90 rounded-2xl p-4 border border-sky-100">
                <span className="text-xs font-bold text-slate-600 uppercase">Available Balance (बाकी बैलेंस)</span>
                <span className="text-xl font-black text-sky-700">₹ {availableBalance.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="box-3d-orange rounded-3xl p-5 flex items-start gap-3.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
            <p className="text-xs font-bold text-slate-800 leading-relaxed">
              पहला विड्रॉल ₹{firstMinRule.toLocaleString()} से कम होने पर नहीं होगा। पहला पेमेंट पूरा होने के बाद ₹
              {regularMinRule.toLocaleString()} से विड्रॉल किया जा सकता है।
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
