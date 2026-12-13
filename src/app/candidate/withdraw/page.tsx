
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  IndianRupee, 
  ArrowUpRight, 
  Wallet, 
  Loader2, 
  CheckCircle2, 
  Landmark, 
  Zap, 
  Lock, 
  ShieldCheck,
  AlertCircle,
  Clock
} from 'lucide-react';
import { useUser, useFirestore, useDoc, useCollection } from '@/firebase';
import { doc, collection, query, where, addDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export default function WithdrawMoneyPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  
  const { data: profile, loading } = useDoc<any>(db && user ? doc(db, 'candidates', user.uid) : null);
  const { data: history } = useCollection<any>(db && user ? query(collection(db, 'payouts'), where('candidateUid', '==', user.uid)) : null);

  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [upiId, setUpiId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (profile?.upiId) setUpiId(profile.upiId);
  }, [profile]);

  const paidPayouts = history?.filter((p: any) => ['Paid', 'Completed', 'Approved'].includes(p.status)) || [];
  const pendingPayouts = history?.filter((p: any) => ['Requested', 'Processing', 'Pending'].includes(p.status)) || [];
  const withdrawnTotal = paidPayouts.reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
  const processingTotal = pendingPayouts.reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
  const availableBalance = Math.max(0, Number(profile?.walletBalance || 0) - processingTotal);
  const isFirstWithdrawal = paidPayouts.length === 0;
  const minWithdrawalAmount = isFirstWithdrawal ? 20000 : 500;

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !db || !profile) return;

    const amt = Number(withdrawAmount);
    if (isFirstWithdrawal && (availableBalance < 20000 || !amt || amt < 20000)) {
      toast({
        title: "पहला विड्रॉल ₹20,000 से कम नहीं होगा",
        description: "फर्स्ट पेमेंट के लिए कम से कम ₹20,000 बैलेंस और विड्रॉल अमाउंट जरूरी है।",
        variant: "destructive"
      });
      return;
    }

    if (!isFirstWithdrawal && (!amt || amt < 500)) {
      toast({ title: "Signal Rejected", description: "Minimum withdrawal amount is ₹500!", variant: "destructive" });
      return;
    }

    if (amt > availableBalance) {
      toast({
        title: "Insufficient Balance",
        description: `Available balance is ₹${availableBalance.toLocaleString()} (after processing payouts).`,
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    const payoutData = {
        candidateUid: user.uid,
        candidateName: profile.name || user.displayName || 'Candidate',
        amount: amt,
        upiId: upiId,
        status: 'Requested',
        requestedAt: new Date().toISOString(),
        method: upiId ? 'UPI Transfer' : 'Bank Transfer',
        accountDetails: upiId || `${profile.bankName || 'Bank'} • ****${String(profile.accountNumber || 'XXXX').slice(-4)}`,
        isFirstPayout: isFirstWithdrawal
    };

    try {
        await addDoc(collection(db, 'payouts'), payoutData);
        setWithdrawAmount("");
        toast({ title: "विड्रॉल रिक्वेस्ट भेजी गई!", description: `₹${amt.toLocaleString()} प्रोसेसिंग में है।` });
    } catch (err) {
        console.error('Error submitting withdrawal request:', err);
        toast({ title: "Sync Fault", variant: "destructive" });
    } finally {
        setIsSubmitting(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-96"><Loader2 className="animate-spin h-10 w-10 text-blue-600" /></div>;

  return (
    <div className="space-y-8 sm:space-y-12 pb-20 max-w-7xl mx-auto animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
           <Badge className="bg-indigo-600 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-600/20">Finance Protocol</Badge>
           <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tighter uppercase leading-[0.95]">INSTANT <br/> PAYOUT NODE.</h1>
           <p className="text-slate-600 font-bold text-sm sm:text-base mt-2">
             {isFirstWithdrawal
               ? 'पहला विड्रॉल कम से कम ₹20,000 होने पर ही होगा।'
               : 'अपनी कमाई सीधे बैंक या UPI में विड्रॉ करें।'}
           </p>
        </div>
        <Card className="p-6 sm:p-8 rounded-[32px] border border-slate-200 shadow-sm bg-white flex items-center gap-6">
             <div className="text-right">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Available Balance</p>
                <p className="text-3xl font-black text-emerald-600">₹ {availableBalance.toLocaleString()}</p>
             </div>
             <div className="h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-sm">
                <Wallet className="h-7 w-7" />
             </div>
        </Card>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* WITHDRAW FORM */}
        <div className="lg:col-span-7">
           <Card className="border border-slate-200 shadow-xl rounded-[36px] overflow-hidden bg-white">
              <CardHeader className="bg-slate-50/70 p-6 sm:p-10 border-b border-slate-100">
                 <CardTitle className="text-2xl font-black text-slate-900 uppercase">Initiate Payout</CardTitle>
                 <CardDescription className="text-xs font-bold text-slate-500 mt-1">
                   {isFirstWithdrawal
                     ? 'पहला विड्रॉल नियम: ₹20,000 से कम बैलेंस होने पर विड्रॉल नहीं होगा।'
                     : 'न्यूनतम विड्रॉल अमाउंट: ₹500'}
                 </CardDescription>
              </CardHeader>
              <CardContent className="p-6 sm:p-10">
                 <form onSubmit={handleWithdraw} className="space-y-8">
                    <div className="p-6 sm:p-8 rounded-[28px] bg-[#0a0f1e] text-white space-y-5 relative overflow-hidden">
                       <div className="flex flex-wrap justify-between items-center gap-4 relative z-10">
                          <div>
                             <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Available Balance</span>
                             <span className="text-4xl sm:text-5xl font-black text-emerald-400 tracking-tight">₹ {availableBalance.toLocaleString()}</span>
                          </div>
                          <button 
                            type="button"
                            onClick={() => setWithdrawAmount(String(availableBalance))}
                            className="px-5 h-12 rounded-2xl bg-white/10 hover:bg-white/20 text-xs font-black uppercase tracking-widest border border-white/15 transition-all"
                          >
                             MAX
                          </button>
                       </div>
                       <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/10 relative z-10">
                          <div>
                             <span className="text-[10px] font-black text-slate-400 uppercase block">Withdrawn (विड्रॉ हुआ)</span>
                             <span className="text-lg font-black text-emerald-300">₹ {withdrawnTotal.toLocaleString()}</span>
                          </div>
                          <div>
                             <span className="text-[10px] font-black text-slate-400 uppercase block">Processing (प्रोसेसिंग)</span>
                             <span className="text-lg font-black text-amber-400">₹ {processingTotal.toLocaleString()}</span>
                          </div>
                       </div>
                    </div>

                    <div className="space-y-6">
                       <div className="space-y-2">
                          <Label className="text-xs font-black uppercase text-slate-700 ml-1">Target UPI ID (Optional if Bank Linked)</Label>
                          <div className="relative">
                             <Zap className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                             <Input 
                                value={upiId}
                                onChange={e => setUpiId(e.target.value)}
                                placeholder="name@bank" 
                                className="h-14 pl-12 rounded-2xl border-2 border-slate-200 bg-white font-black text-base text-slate-900" 
                             />
                          </div>
                       </div>

                       <div className="space-y-2">
                          <Label className="text-xs font-black uppercase text-slate-700 ml-1">
                            Withdrawal Amount (Min ₹{minWithdrawalAmount.toLocaleString()}) *
                          </Label>
                          <div className="relative">
                             <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                             <Input 
                                type="number"
                                min={minWithdrawalAmount}
                                max={availableBalance}
                                value={withdrawAmount}
                                onChange={e => setWithdrawAmount(e.target.value)}
                                placeholder={String(minWithdrawalAmount)} 
                                className="h-14 pl-12 rounded-2xl border-2 border-slate-200 bg-white font-black text-xl text-emerald-700" 
                             />
                          </div>
                       </div>
                    </div>

                    <Button 
                      type="submit" 
                      disabled={isSubmitting || availableBalance < minWithdrawalAmount}
                      className="w-full h-16 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-base sm:text-lg rounded-2xl shadow-xl transition-all"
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

        {/* INFO PANELS */}
        <div className="lg:col-span-5 space-y-10">
           <Card className="border-none shadow-xl rounded-[48px] bg-[#0a0f1e] text-white p-12 relative overflow-hidden group">
              <div className="relative z-10 space-y-8">
                 <div className="bg-blue-600/20 w-fit p-5 rounded-3xl border border-blue-500/20 shadow-xl">
                    <ShieldCheck className="h-10 w-10 text-blue-400 animate-pulse" />
                 </div>
                 <h3 className="text-3xl font-black uppercase tracking-tight leading-none">Security <br/> Master ID.</h3>
                 <p className="text-slate-400 text-sm font-medium leading-relaxed uppercase tracking-tighter">
                    Payout nodes are verified against your professional ID and KYC records. Signal processing time: <span className="text-white font-black">2-4 Hours</span>.
                 </p>
              </div>
              <Lock className="absolute -right-12 -bottom-12 h-72 w-72 opacity-5 text-white rotate-12 transition-transform group-hover:scale-110 duration-1000" />
           </Card>

           <div className="p-10 bg-indigo-50 border-4 border-white rounded-[56px] shadow-inner space-y-8">
              <div className="flex items-center gap-4">
                 <Clock className="h-6 w-6 text-indigo-600" />
                 <p className="text-[10px] font-black uppercase text-indigo-900 tracking-widest">Active Audit Nodes</p>
              </div>
              <div className="space-y-4">
                 <div className="flex justify-between items-end pb-4 border-b border-white/40">
                    <span className="text-xs font-bold text-slate-600 uppercase">Processing (प्रोसेसिंग)</span>
                    <span className="text-xl font-black text-amber-600">₹ {processingTotal.toLocaleString()}</span>
                 </div>
                 <div className="flex justify-between items-end pb-4 border-b border-white/40">
                    <span className="text-xs font-bold text-slate-600 uppercase">Withdrawn (कुल विड्रॉ हुआ)</span>
                    <span className="text-xl font-black text-emerald-600">₹ {withdrawnTotal.toLocaleString()}</span>
                 </div>
                 <div className="flex justify-between items-end">
                    <span className="text-xs font-bold text-slate-600 uppercase">Available Balance (बाकी बैलेंस)</span>
                    <span className="text-xl font-black text-blue-700">₹ {availableBalance.toLocaleString()}</span>
                 </div>
              </div>
           </div>

           <div className="px-6 flex items-center gap-4 text-slate-500">
              <AlertCircle className="h-5 w-5 shrink-0 text-amber-500" />
              <p className="text-xs font-bold leading-relaxed">
                 पहला विड्रॉल ₹20,000 से कम होने पर नहीं होगा। पहला पेमेंट पूरा होने के बाद ₹500 से विड्रॉल किया जा सकता है।
              </p>
           </div>
        </div>
      </div>
    </div>
  );
}
