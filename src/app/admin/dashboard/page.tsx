
'use client';

import { useMemo } from 'react';
import { useFirestore, useCollection, useUser } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { 
  Users, 
  TrendingUp, 
  Activity, 
  ArrowUpRight,
  IndianRupee,
  CreditCard,
  Store,
  Gem
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export default function AdminDashboardPage() {
  const { user } = useUser();
  const db = useFirestore();
  
  const { data: candidates, loading: candLoading } = useCollection<any>(db && user ? query(collection(db, 'candidates'), orderBy('createdAt', 'desc')) : null);
  const { data: vendors } = useCollection<any>(db && user ? collection(db, 'vendors') : null);
  const { data: txns } = useCollection<any>(db && user ? collection(db, 'transactions') : null);
  const { data: payouts } = useCollection<any>(db && user ? collection(db, 'payouts') : null);

  const stats = useMemo(() => {
    return {
        agents: candidates?.length || 0,
        vendors: vendors?.length || 0,
        revenue: txns?.filter((t:any) => t.status === 'Success').reduce((acc: number, t: any) => acc + (t.amount || 0), 0) || 0,
        payouts: payouts?.filter((p:any) => p.status === 'Paid').reduce((acc: number, p: any) => acc + (p.amount || 0), 0) || 0
    };
  }, [candidates, vendors, txns, payouts]);

  return (
    <div className="space-y-10 pb-24 max-w-7xl mx-auto animate-in fade-in duration-1000">
      <div className="bg-indigo-600 rounded-[48px] p-8 lg:p-14 text-white relative overflow-hidden group">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
           <div className="space-y-4">
              <Badge className="bg-white/15 text-pink-200 border-white/25 px-5 py-1.5 rounded-full font-black text-[10px] uppercase tracking-[0.4em] backdrop-blur-md">
                 Executive Control Hub
              </Badge>
              <h1 className="text-4xl lg:text-7xl font-black tracking-tighter uppercase leading-[0.85]">Operations <br/> <span className="text-pink-400">Analytics.</span></h1>
              <p className="text-sky-100/80 font-medium text-lg max-w-xl">
                 Real-time synchronization matrix and global administrative audit ledger.
              </p>
           </div>
        </div>
        <Activity className="absolute -right-10 -bottom-10 h-80 w-80 opacity-5 text-white rotate-12 transition-transform group-hover:scale-110 duration-1000" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPIBox title="Verified Agents" val={stats.agents} trend="+12.5%" icon={Users} color="border-b-blue-600 text-blue-600" />
        <KPIBox title="Total Vendors" val={stats.vendors} trend="+8.2%" icon={Store} color="border-b-pink-600 text-pink-600" />
        <KPIBox title="Collected Fees" val={`₹ ${(stats.revenue / 1000).toFixed(1)}K`} trend="+15.0%" icon={IndianRupee} color="border-b-indigo-900 text-indigo-900" />
        <KPIBox title="Payout Volume" val={`₹ ${(stats.payouts / 1000).toFixed(1)}K`} trend="+6.8%" icon={CreditCard} color="border-b-pink-400 text-pink-400" />
      </div>

      <Card className="border-none shadow-sm rounded-[48px] overflow-hidden bg-white">
         <CardHeader className="p-10 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-50/50">
            <div>
               <CardTitle className="text-2xl font-black text-indigo-900 uppercase tracking-tight">Active Agent Directory</CardTitle>
               <CardDescription className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Global field force matrix</CardDescription>
            </div>
         </CardHeader>
         <CardContent className="p-0">
            <div className="overflow-x-auto">
               <table className="w-full text-left">
                  <thead className="bg-slate-50/80">
                     <tr className="border-b border-slate-100">
                        <th className="px-10 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Agent Node</th>
                        <th className="text-[10px] font-black uppercase tracking-widest text-slate-400">Region</th>
                        <th className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Status</th>
                        <th className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Income</th>
                        <th className="text-right pr-10 text-[10px] font-black uppercase tracking-widest text-slate-400">Command</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                     {candLoading ? (
                        <tr><td colSpan={5} className="text-center py-20 text-slate-300 font-bold uppercase animate-pulse">Syncing Directory...</td></tr>
                     ) : (candidates?.length === 0) ? (
                        <tr><td colSpan={5} className="text-center py-20 text-slate-400 font-black uppercase">No active nodes detected in the grid.</td></tr>
                     ) : candidates?.map((cand: any) => (
                        <AgentRow key={cand.uid} name={cand.name || 'Partner Node'} id={cand.candidateId} city={cand.hometown || 'Global'} status={cand.kycStatus} income={cand.totalEarnings || 0} />
                     ))}
                  </tbody>
               </table>
            </div>
         </CardContent>
      </Card>
    </div>
  );
}

function KPIBox({ title, val, trend, icon: Icon, color }: any) {
  return (
    <Card className={cn("border-none shadow-sm rounded-[32px] p-8 group border-b-4 bg-white", color)}>
       <div className="flex items-center justify-between mb-6">
          <div className="p-4 rounded-2xl bg-slate-50 shadow-sm transition-transform group-hover:rotate-12 text-slate-900">
             <Icon className="h-6 w-6" />
          </div>
          <Badge className="bg-slate-50 text-indigo-900 border-none font-black text-[9px] uppercase tracking-tighter">{trend}</Badge>
       </div>
       <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{title}</p>
          <p className="text-4xl font-black text-slate-900 tracking-tighter">{val}</p>
       </div>
    </Card>
  );
}

function AgentRow({ name, id, city, status, income }: any) {
  return (
    <tr className="hover:bg-slate-50/50 transition-colors border-slate-100 group">
       <td className="px-10 py-6">
          <div className="flex items-center gap-4">
             <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-xs uppercase shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-all">
                {name?.[0] || 'A'}
             </div>
             <div>
                <p className="text-sm font-black text-indigo-900 uppercase tracking-tight">{name}</p>
                <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mt-0.5">{id}</p>
             </div>
          </div>
       </td>
       <td className="text-xs font-bold text-slate-500 uppercase tracking-widest">{city}</td>
       <td className="text-center">
          <Badge className={cn(
              "rounded-full px-3 py-1 font-black text-[8px] uppercase tracking-widest border-none shadow-sm",
              status === 'Verified' ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
          )}>{status}</Badge>
       </td>
       <td className="text-right font-black text-emerald-600 text-base pr-4">₹ {income.toLocaleString()}</td>
       <td className="text-right pr-10">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl bg-slate-100 text-slate-400 hover:bg-white hover:text-indigo-600 shadow-sm transition-all">
             <ArrowUpRight className="h-5 w-5" />
          </Button>
       </td>
    </tr>
  )
}
