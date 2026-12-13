
'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { IndianRupee, ExternalLink, Filter, Download, Search, Clock, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import type { PayoutRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

export default function AdminWithdrawalsPage() {
  const db = useFirestore();
  
  // Real-time fetching from 'payouts' collection, ordered by most recent
  const { data: payouts, loading } = useCollection<PayoutRecord>(
    db ? query(collection(db, 'payouts'), orderBy('requestedAt', 'desc')) : null
  );
  
  const [searchTerm, setSearchTerm] = useState('');

  const filteredPayouts = payouts?.filter(p => 
    p.candidateName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.id.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="space-y-10 pb-12 max-w-7xl mx-auto">
       <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
           <Badge className="bg-emerald-500 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-[0.2em] shadow-lg shadow-emerald-500/20">
              Live Financial Ledger
           </Badge>
           <h2 className="text-4xl font-black text-slate-900 tracking-tight uppercase leading-none">Withdrawal <br/> Operations</h2>
           <p className="text-slate-500 font-medium text-sm">Monitor partner payout requests and historical fund transfers across the platform.</p>
        </div>
        <div className="flex gap-3">
           <Button variant="outline" className="h-14 px-8 rounded-2xl font-black uppercase text-[10px] tracking-widest border-2 bg-white hover:bg-slate-50 shadow-sm transition-all active:scale-95">
              <Download className="mr-3 h-4 w-4 text-blue-600" /> Export Statement
           </Button>
        </div>
      </header>

      {/* Summary Mini Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <SummaryCard 
            label="Total Settled" 
            val={`₹ ${payouts?.filter(p => p.status === 'Paid').reduce((s, p) => s + p.amount, 0).toLocaleString() || '0'}`} 
            color="text-emerald-600"
            sub="All time payouts"
         />
         <SummaryCard 
            label="In Process" 
            val={`₹ ${payouts?.filter(p => p.status === 'Requested').reduce((s, p) => s + p.amount, 0).toLocaleString() || '0'}`} 
            color="text-amber-600"
            sub="Awaiting bank clearance"
         />
         <SummaryCard 
            label="Active Requests" 
            val={payouts?.filter(p => p.status === 'Requested').length || 0} 
            color="text-blue-600"
            sub="New withdrawal tasks"
         />
      </div>

      <Card className="border-none shadow-2xl rounded-[48px] overflow-hidden bg-white">
        <CardHeader className="p-10 border-b border-slate-50 bg-slate-50/50">
           <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="relative max-w-lg flex-1">
                 <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                 <Input 
                    placeholder="Search by Partner Name or Transaction ID..." 
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="h-16 pl-14 rounded-[24px] border-none bg-white font-bold shadow-inner focus-visible:ring-blue-600 text-slate-700" 
                 />
              </div>
              <div className="flex gap-4">
                 <Button variant="outline" className="h-16 px-8 rounded-3xl font-black uppercase text-[10px] tracking-widest border-2 bg-white flex items-center gap-2">
                    <Filter className="h-4 w-4 text-slate-400" /> Filter By Status
                 </Button>
              </div>
           </div>
        </CardHeader>
        
        <CardContent className="p-0">
          {loading ? (
             <div className="py-32 text-center space-y-4">
                <Loader2 className="animate-spin h-10 w-10 text-blue-600 mx-auto" />
                <p className="text-slate-300 font-black uppercase text-xs tracking-[0.5em]">Synchronizing Ledger...</p>
             </div>
          ) : filteredPayouts.length === 0 ? (
             <div className="text-center py-32 space-y-6">
                <div className="bg-slate-50 h-24 w-24 rounded-[32px] flex items-center justify-center mx-auto text-slate-200 shadow-inner">
                    <IndianRupee className="h-12 w-12" />
                </div>
                <div className="space-y-1">
                   <p className="text-slate-400 font-black uppercase text-xs tracking-widest">No financial records detected</p>
                   <p className="text-slate-300 text-[10px] font-medium uppercase">Try a different search term or check back later</p>
                </div>
             </div>
          ) : (
            <Table>
              <TableHeader className="bg-slate-50/80">
                <TableRow className="border-slate-100 hover:bg-transparent">
                  <TableHead className="px-10 py-6 font-black uppercase text-[10px] tracking-[0.2em] text-slate-400">Transaction Details</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-[0.2em] text-slate-400">Business Partner</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-[0.2em] text-slate-400">Net Amount</TableHead>
                  <TableHead className="font-black uppercase text-[10px] tracking-[0.2em] text-slate-400 text-center">Current Status</TableHead>
                  <TableHead className="text-right pr-10 font-black uppercase text-[10px] tracking-[0.2em] text-slate-400">Receipt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPayouts.map((payout) => (
                  <TableRow key={payout.id} className="hover:bg-slate-50/50 transition-colors border-slate-100 group">
                    <TableCell className="px-10 py-8">
                        <div className="flex flex-col">
                            <span className="text-[11px] font-black text-blue-600 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                                <span className="h-1.5 w-1.5 bg-blue-600 rounded-full animate-pulse"></span>
                                ID: {payout.id.slice(0, 10).toUpperCase()}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-2">
                                <Clock className="h-3 w-3" />
                                {format(new Date(payout.requestedAt), 'dd MMM yyyy, HH:mm')}
                            </span>
                        </div>
                    </TableCell>
                    <TableCell>
                        <div className="font-black text-slate-900 text-sm">{payout.candidateName}</div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mt-1.5 bg-slate-100 w-fit px-2 py-0.5 rounded-lg border border-slate-200">
                           {payout.method} • {payout.accountDetails}
                        </div>
                    </TableCell>
                    <TableCell>
                        <div className="text-xl font-black text-slate-900 flex items-baseline gap-1">
                           <span className="text-sm font-bold text-slate-400">₹</span>
                           {payout.amount.toLocaleString()}
                        </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className={cn(
                        "rounded-full px-4 py-1.5 font-black text-[9px] uppercase tracking-widest border-none shadow-sm",
                        payout.status === 'Paid' ? "bg-emerald-100 text-emerald-700" : 
                        payout.status === 'Requested' ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"
                      )}>
                        <span className="flex items-center gap-2">
                           {payout.status === 'Paid' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                           {payout.status}
                        </span>
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right pr-10">
                       <Button size="sm" variant="ghost" className="h-12 w-12 p-0 rounded-2xl text-slate-300 group-hover:text-blue-600 group-hover:bg-blue-50 transition-all active:scale-90 border border-transparent hover:border-blue-100">
                         <ExternalLink className="h-5 w-5" />
                       </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
        <CardFooter className="bg-slate-50 p-10 flex justify-between border-t border-slate-100">
           <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
              <AlertCircle className="h-4 w-4" />
              End-to-End Encrypted Financial Records
           </div>
           <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.5em]">JobConnect Pro Financial Operations</p>
        </CardFooter>
      </Card>
    </div>
  );
}

function SummaryCard({ label, val, color, sub }: any) {
   return (
      <Card className="border-none shadow-sm rounded-[32px] bg-white p-8 group hover:shadow-xl transition-all duration-500">
         <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-3">{label}</p>
         <h4 className={cn("text-3xl font-black tracking-tighter", color)}>{val}</h4>
         <p className="text-[9px] font-bold text-slate-300 uppercase mt-4 tracking-widest">{sub}</p>
      </Card>
   )
}
