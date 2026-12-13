'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, doc, updateDoc, query, where, getDocs } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  CreditCard, 
  IndianRupee, 
  CheckCircle2, 
  Clock, 
  Settings, 
  Save,
  TrendingUp,
  Landmark,
  Zap,
  Download
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { PayoutRecord } from '@/lib/types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export default function AdminPaymentsPage() {
  const db = useFirestore();
  const { data: payouts, loading: payoutsLoading } = useCollection<PayoutRecord>(db ? collection(db, 'payouts') : null);
  const { toast } = useToast();

  const [commission, setCommission] = useState(10);

  const pendingPayouts = payouts?.filter(p => p.status === 'Requested' || p.status === 'Processing') || [];
  const totalPaid = payouts?.filter(p => p.status === 'Paid').reduce((sum, p) => sum + p.amount, 0) || 0;

  const handleProcessPayout = (id: string, candidateUid: string, amount: number) => {
    if (!db) return;

    // 1. Update Payout Record
    updateDoc(doc(db, 'payouts', id), { 
      status: 'Paid', 
      processedAt: new Date().toISOString(),
      transactionId: 'TXN_' + Math.random().toString(36).substr(2, 9).toUpperCase()
    }).then(async () => {
      // 2. Deduct from Candidate Wallet
      const candidateRef = doc(db, 'candidates', candidateUid);
      const snap = await getDocs(query(collection(db, 'candidates'), where('uid', '==', candidateUid)));
      if (!snap.empty) {
        const candidateData = snap.docs[0].data();
        const currentBalance = candidateData.walletBalance || 0;
        await updateDoc(doc(db, 'candidates', snap.docs[0].id), { walletBalance: currentBalance - amount });
      }
      
      toast({ title: "Payment Success", description: `Amount of ₹${amount} has been paid.` });
    }).catch((err) => {
      console.error('Error processing payout:', err);
      toast({ title: "Error", description: "Failed to process payment.", variant: "destructive" });
    });
  };

  return (
    <div className="space-y-10 pb-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
           <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Financial Operations</h2>
           <p className="text-slate-500 font-medium text-sm mt-1">Manage platform revenue, partner payouts and gateway settings.</p>
        </div>
        <div className="flex gap-3">
           <Button variant="outline" className="h-12 px-6 rounded-2xl font-black uppercase text-[10px] tracking-widest border-2">
              <Download className="mr-2 h-4 w-4" /> Export Ledger
           </Button>
        </div>
      </header>

      {/* Financial Stats */}
      <div className="grid md:grid-cols-3 gap-6">
         <StatsCard label="Pending Payouts" val={`₹ ${pendingPayouts.reduce((sum, p) => sum + p.amount, 0).toLocaleString()}`} color="bg-amber-100 text-amber-700" icon={Clock} />
         <StatsCard label="Completed Payouts" val={`₹ ${totalPaid.toLocaleString()}`} color="bg-emerald-100 text-emerald-700" icon={CheckCircle2} />
         <StatsCard label="Platform Revenue" val="₹ 4.25 L" color="bg-blue-100 text-blue-700" icon={TrendingUp} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
         {/* Payout Requests List */}
         <div className="lg:col-span-8">
            <Card className="border-none shadow-sm rounded-[40px] overflow-hidden bg-white">
               <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between bg-slate-50/50">
                  <div>
                     <CardTitle className="text-xl font-black text-slate-900 uppercase">Payout Requests</CardTitle>
                     <CardDescription className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active withdrawal requests from partners</CardDescription>
                  </div>
                  <Badge className="bg-blue-600 text-white border-none uppercase text-[9px] font-black px-3">{pendingPayouts.length} New</Badge>
               </CardHeader>
               <CardContent className="p-0">
                  <Table>
                     <TableHeader className="bg-slate-50/80">
                        <TableRow className="border-slate-100 hover:bg-transparent">
                           <TableHead className="px-8 font-black uppercase text-[10px] tracking-widest py-5">Partner</TableHead>
                           <TableHead className="font-black uppercase text-[10px] tracking-widest">Amount</TableHead>
                           <TableHead className="font-black uppercase text-[10px] tracking-widest">Method</TableHead>
                           <TableHead className="text-right pr-8 font-black uppercase text-[10px] tracking-widest">Action</TableHead>
                        </TableRow>
                     </TableHeader>
                     <TableBody>
                        {payoutsLoading ? (
                           <TableRow><TableCell colSpan={4} className="text-center py-12 text-slate-300 font-bold animate-pulse">Fetching Payouts...</TableCell></TableRow>
                        ) : pendingPayouts.length === 0 ? (
                           <TableRow><TableCell colSpan={4} className="text-center py-12 text-slate-400 font-bold uppercase text-xs tracking-widest">No pending requests.</TableCell></TableRow>
                        ) : pendingPayouts.map((p) => (
                           <TableRow key={p.id} className="hover:bg-slate-50/50 transition-colors border-slate-100">
                              <TableCell className="px-8 py-6">
                                 <div className="font-black text-slate-900">{p.candidateName}</div>
                                 <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{format(new Date(p.requestedAt), 'dd MMM, HH:mm')}</div>
                              </TableCell>
                              <TableCell>
                                 <div className="text-lg font-black text-emerald-600">₹ {p.amount.toLocaleString()}</div>
                              </TableCell>
                              <TableCell>
                                 <div className="flex items-center gap-2">
                                    <div className="bg-blue-50 p-1.5 rounded-lg text-blue-600"><Landmark className="h-3 w-3" /></div>
                                    <span className="text-[10px] font-bold text-slate-600 uppercase">{p.method} • {p.accountDetails.slice(-4)}</span>
                                 </div>
                              </TableCell>
                              <TableCell className="text-right pr-8">
                                 <Button onClick={() => handleProcessPayout(p.id, p.candidateUid, p.amount)} size="sm" className="h-10 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-black text-[9px] uppercase shadow-lg shadow-emerald-600/20">Mark as Paid</Button>
                              </TableCell>
                           </TableRow>
                        ))}
                     </TableBody>
                  </Table>
               </CardContent>
            </Card>
         </div>

         {/* Settings & Gateways */}
         <div className="lg:col-span-4 space-y-8">
            <Card className="border-none shadow-sm rounded-[32px] bg-white">
               <CardHeader className="p-8 pb-4">
                  <div className="flex items-center gap-3">
                     <div className="bg-blue-100 p-2.5 rounded-2xl text-blue-600"><Settings className="h-5 w-5" /></div>
                     <CardTitle className="text-sm font-black uppercase text-slate-900 tracking-tight">Financial Settings</CardTitle>
                  </div>
               </CardHeader>
               <CardContent className="p-8 pt-0 space-y-6">
                  <div className="space-y-2">
                     <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Platform Commission (%)</Label>
                     <div className="flex gap-2">
                        <Input value={commission} onChange={e => setCommission(Number(e.target.value))} className="h-12 bg-slate-50 border-slate-100 font-bold rounded-xl" />
                        <Button variant="outline" className="h-12 w-12 rounded-xl border-2"><Save className="h-4 w-4" /></Button>
                     </div>
                  </div>
                  <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex items-start gap-3">
                     <Zap className="h-4 w-4 text-blue-600 shrink-0 mt-1" />
                     <p className="text-[10px] font-bold text-blue-700 leading-relaxed uppercase">Commission is automatically deducted before adding to partner wallet.</p>
                  </div>
               </CardContent>
            </Card>

            <Card className="border-none shadow-sm rounded-[32px] bg-white overflow-hidden">
               <CardHeader className="p-8 pb-4 bg-slate-900 text-white">
                  <div className="flex items-center gap-3">
                     <CreditCard className="h-5 w-5 text-blue-400" />
                     <CardTitle className="text-sm font-black uppercase tracking-tight">Active Gateways</CardTitle>
                  </div>
               </CardHeader>
               <CardContent className="p-8 space-y-6">
                  <GatewayToggle label="Razorpay" active={true} />
                  <GatewayToggle label="Paytm Business" active={true} />
                  <GatewayToggle label="Cashfree Payouts" active={false} />
                  <Button className="w-full h-12 bg-blue-600 hover:bg-blue-700 font-black uppercase text-[10px] tracking-widest rounded-2xl shadow-xl shadow-blue-600/20">Add New Gateway</Button>
               </CardContent>
            </Card>
         </div>
      </div>
    </div>
  );
}

function GatewayToggle({ label, active }: any) {
   return (
      <div className="flex items-center justify-between p-4 rounded-2xl border-2 border-slate-50 hover:border-blue-100 transition-all cursor-pointer">
         <div className="flex items-center gap-3">
            <div className={cn("h-2 w-2 rounded-full", active ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-slate-300")} />
            <span className="text-[11px] font-black uppercase text-slate-700 tracking-tight">{label}</span>
         </div>
         <Switch checked={active} />
      </div>
   )
}

function StatsCard({ label, val, color, icon: Icon }: any) {
    return (
        <Card className="border-none shadow-sm rounded-[32px] bg-white p-8 group hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
                <div>
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
                   <p className="text-3xl font-black text-slate-900 tracking-tighter">{val}</p>
                </div>
                <div className={`p-4 rounded-2xl transition-transform group-hover:scale-110 shadow-sm ${color}`}><Icon className="h-6 w-6" /></div>
            </div>
        </Card>
    )
}
