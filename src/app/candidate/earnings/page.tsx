
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { 
  CreditCard, 
  IndianRupee, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Wallet, 
  History,
  Download,
  AlertCircle,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';

export default function EarningsPage() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return null;

  return (
    <div className="space-y-8 pb-12">
      <header>
        <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Earnings & Wallet</h2>
        <p className="text-slate-500 font-medium text-sm">Manage your income, track commissions, and request payouts.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Wallet Balance Card */}
        <Card className="lg:col-span-1 border-none shadow-2xl rounded-[40px] bg-gradient-to-br from-[#0f172a] to-[#1e293b] text-white overflow-hidden relative">
           <div className="relative z-10 p-10">
              <div className="flex justify-between items-start mb-10">
                 <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-md">
                    <Wallet className="h-6 w-6 text-blue-400" />
                 </div>
                 <Badge className="bg-emerald-500 text-white border-none rounded-full px-3 py-1 font-black text-[9px] uppercase tracking-widest">Live</Badge>
              </div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">Total Balance</p>
              <h3 className="text-5xl font-black mt-2 tracking-tighter">₹ 12,450.00</h3>
              
              <div className="grid grid-cols-2 gap-4 mt-12">
                 <div>
                    <p className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Withdrawn</p>
                    <p className="text-lg font-bold text-slate-300 mt-1">₹ 3,950</p>
                 </div>
                 <div>
                    <p className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Processing</p>
                    <p className="text-lg font-bold text-amber-500 mt-1">₹ 8,500</p>
                 </div>
              </div>

              <Button className="w-full mt-10 h-14 bg-blue-600 hover:bg-blue-700 font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-blue-600/20">
                 Request Withdrawal <ArrowUpRight className="ml-2 h-5 w-5" />
              </Button>
           </div>
           {/* Decorative elements */}
           <div className="absolute -right-20 -bottom-20 h-64 w-64 bg-blue-600/20 rounded-full blur-3xl"></div>
           <div className="absolute top-0 right-0 p-10 opacity-5">
              <IndianRupee className="h-40 w-40" />
           </div>
        </Card>

        {/* Breakdown & Stats */}
        <div className="lg:col-span-2 space-y-6">
           <div className="grid md:grid-cols-2 gap-6">
              <Card className="border-none shadow-sm rounded-[32px] p-8">
                 <div className="flex items-center gap-4">
                    <div className="bg-emerald-100 p-3 rounded-2xl text-emerald-600">
                       <ArrowDownLeft className="h-5 w-5" />
                    </div>
                    <div>
                       <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">This Month Income</p>
                       <p className="text-2xl font-black text-slate-900 mt-0.5">₹ 8,240</p>
                    </div>
                 </div>
                 <div className="mt-6 space-y-2">
                    <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                       <span>Monthly Goal</span>
                       <span>82%</span>
                    </div>
                    <Progress value={82} className="h-1.5 bg-slate-100" />
                 </div>
              </Card>

              <Card className="border-none shadow-sm rounded-[32px] p-8">
                 <div className="flex items-center gap-4">
                    <div className="bg-blue-100 p-3 rounded-2xl text-blue-600">
                       <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                       <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Active Quotations</p>
                       <p className="text-2xl font-black text-slate-900 mt-0.5">04</p>
                    </div>
                 </div>
                 <div className="mt-6 flex gap-2">
                    <Badge className="bg-blue-50 text-blue-600 border-none rounded-lg text-[9px] font-black uppercase">+ 2 new tasks</Badge>
                 </div>
              </Card>
           </div>

           <Card className="border-none shadow-sm rounded-[32px] overflow-hidden">
              <CardHeader className="bg-white border-b border-slate-50 p-8 flex flex-row items-center justify-between">
                 <div>
                    <CardTitle className="text-lg font-black text-slate-900 uppercase">Recent Transactions</CardTitle>
                    <CardDescription className="text-xs font-medium text-slate-400">History of your payouts and commissions</CardDescription>
                 </div>
                 <Button variant="outline" size="sm" className="rounded-xl border-2 h-10 px-4 font-bold text-[10px] uppercase">
                    <Download className="mr-2 h-4 w-4" /> Statement
                 </Button>
              </CardHeader>
              <CardContent className="p-0">
                 <Table>
                    <TableBody>
                       <TransactionRow label="Quotation Payment - #4587" date="21 Oct, 2025" amount="+ ₹ 2,500" status="Success" />
                       <TransactionRow label="Referral Bonus (Amit K.)" date="19 Oct, 2025" amount="+ ₹ 500" status="Success" />
                       <TransactionRow label="Withdrawal to Bank" date="15 Oct, 2025" amount="- ₹ 3,950" status="Processing" isDebit />
                       <TransactionRow label="Data Entry Task #12" date="12 Oct, 2025" amount="+ ₹ 450" status="Success" />
                    </TableBody>
                 </Table>
              </CardContent>
           </Card>
        </div>
      </div>
    </div>
  );
}

function TransactionRow({ label, date, amount, status, isDebit = false }: any) {
   return (
      <TableRow className="hover:bg-slate-50/50 border-slate-100">
         <TableCell className="px-8 py-5">
            <div className="flex items-center gap-4">
               <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${isDebit ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-600'}`}>
                  {isDebit ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownLeft className="h-5 w-5" />}
               </div>
               <div>
                  <p className="text-sm font-black text-slate-900">{label}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">{date}</p>
               </div>
            </div>
         </TableCell>
         <TableCell className="text-right">
            <p className={`text-sm font-black ${isDebit ? 'text-slate-900' : 'text-emerald-600'}`}>{amount}</p>
         </TableCell>
         <TableCell className="text-right pr-8">
            <Badge variant="outline" className={`rounded-full px-3 py-1 font-black text-[8px] uppercase tracking-widest border-none ${status === 'Success' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
               {status}
            </Badge>
         </TableCell>
      </TableRow>
   )
}
