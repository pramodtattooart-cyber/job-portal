
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Store, 
  Search, 
  Filter, 
  Download, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Phone,
  Loader2,
  Plus,
  ShieldCheck,
  Zap,
  Star,
  ChevronRight
} from 'lucide-react';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import Link from 'next/link';

function getTimestampMs(val: any): number {
  if (!val) return 0;
  if (typeof val?.toMillis === 'function') return val.toMillis();
  const parsed = new Date(val).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export default function MyVendorsPage() {
  const { user } = useUser();
  const db = useFirestore();
  const vendorsQuery = useMemo(
    () => (db && user ? query(collection(db, 'vendors'), where('candidateUid', '==', user.uid)) : null),
    [db, user]
  );
  const { data: rawVendors, loading } = useCollection<any>(vendorsQuery);

  const vendors = useMemo(() => {
    if (!rawVendors) return [];
    return [...rawVendors].sort((a, b) => getTimestampMs(b.createdAt) - getTimestampMs(a.createdAt));
  }, [rawVendors]);

  const [searchTerm, setSearchTerm] = useState('');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => setIsClient(true), []);

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return vendors;
    return vendors.filter((v) =>
      String(v.name || '').toLowerCase().includes(term) ||
      String(v.mobile || '').toLowerCase().includes(term)
    );
  }, [vendors, searchTerm]);

  if (!isClient || loading) return <div className="flex items-center justify-center h-96"><Loader2 className="animate-spin h-10 w-10 text-blue-600" /></div>;

  return (
    <div className="space-y-12 pb-20 max-w-7xl mx-auto animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-2">
           <Badge className="bg-amber-600 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-widest shadow-xl shadow-amber-600/20">Official Merchant Feed</Badge>
           <h1 className="text-5xl font-black text-slate-900 tracking-tighter uppercase leading-[0.9]">MY VENDOR <br/> NETWORK.</h1>
           <p className="text-slate-500 font-medium text-lg mt-2">Manage all shopkeepers and businesses you have successfully onboarded to the platform.</p>
        </div>
        <div className="flex gap-4">
            <Button asChild className="h-16 px-10 bg-indigo-600 hover:bg-indigo-700 text-white rounded-3xl font-black uppercase text-[10px] tracking-widest shadow-2xl transition-all active:scale-95">
                <Link href="/candidate/dashboard"><Plus className="mr-3 h-5 w-5" /> Onboard New Vendor</Link>
            </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
         <MetricBox label="Active Nodes" val={vendors?.filter(v => v.status === 'VERIFIED').length || 0} sub="Verified Shops" icon={ShieldCheck} color="text-emerald-600 bg-emerald-50" />
         <MetricBox label="Pending Audit" val={vendors?.filter(v => v.status === 'PENDING').length || 0} sub="Awaiting KYC" icon={Clock} color="text-amber-600 bg-amber-50" />
         <MetricBox label="Total Yield" val={`₹ ${(vendors?.length || 0) * 250}`} sub="Earnings Generated" icon={Zap} color="text-blue-600 bg-blue-50" />
         <MetricBox label="Growth Rating" val="A+" sub="Elite Partner" icon={Star} color="text-purple-600 bg-purple-50" />
      </div>

      <Card className="border-none shadow-sm rounded-[56px] overflow-hidden bg-white h-full">
        <CardHeader className="p-10 lg:p-12 border-b border-slate-50 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="relative max-w-lg w-full">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <Input 
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Search by Shop Name or Mobile Node..." 
                    className="h-16 pl-16 rounded-[28px] border-none bg-white font-bold shadow-inner focus-visible:ring-4 focus-visible:ring-blue-50 transition-all" 
                />
            </div>
            <div className="flex gap-4">
                <Button variant="outline" className="h-14 px-8 rounded-2xl border-4 font-black uppercase text-[10px] tracking-widest bg-white">
                    <Download className="mr-2 h-4 w-4" /> Export Ledger
                </Button>
            </div>
        </CardHeader>
        <CardContent className="p-0">
           <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50/80">
                  <TableRow className="border-slate-100 hover:bg-transparent">
                    <TableHead className="px-12 py-8 font-black uppercase text-[10px] tracking-[0.3em] text-slate-400">Vendor Node Identity</TableHead>
                    <TableHead className="font-black uppercase text-[10px] tracking-[0.3em] text-slate-400 text-center">Protocol Status</TableHead>
                    <TableHead className="font-black uppercase text-[10px] tracking-[0.3em] text-slate-400 text-center">Joined</TableHead>
                    <TableHead className="text-right pr-12 font-black uppercase text-[10px] tracking-[0.3em] text-slate-400">Commission (₹)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered?.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-40 font-black uppercase text-slate-300 tracking-[0.4em]">No merchant nodes detected.</TableCell></TableRow>
                  ) : (
                    filtered?.map((v: any) => (
                        <TableRow key={v.id} className="hover:bg-slate-50/50 transition-colors border-slate-100 group">
                           <TableCell className="px-12 py-8">
                                <div className="flex items-center gap-6">
                                    <div className="h-14 w-14 rounded-2xl bg-slate-100 flex items-center justify-center shadow-sm group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                        <Store className="h-7 w-7" />
                                    </div>
                                    <div>
                                        <p className="text-base font-black text-slate-900 uppercase tracking-tight">{v.name}</p>
                                        <p className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-2 mt-1.5">
                                            <Phone className="h-3 w-3 text-indigo-400" /> {v.mobile} • {v.category}
                                        </p>
                                    </div>
                                </div>
                           </TableCell>
                           <TableCell className="text-center">
                              <Badge className={cn(
                                "rounded-full px-5 py-1.5 font-black text-[9px] uppercase tracking-widest border-none shadow-sm",
                                v.status === 'VERIFIED' ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                              )}>
                                 <span className="flex items-center gap-2">
                                    {v.status === 'VERIFIED' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                                    {v.status}
                                 </span>
                              </Badge>
                           </TableCell>
                           <TableCell className="text-center">
                                <p className="text-xs font-black text-slate-900 uppercase">{v.createdAt ? new Date(v.createdAt).toLocaleDateString() : 'N/A'}</p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">Sync Date</p>
                           </TableCell>
                           <TableCell className="text-right pr-12">
                                <span className="text-xl font-black text-emerald-600">+ ₹ {v.commission || 250}</span>
                           </TableCell>
                        </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
           </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MetricBox({ label, val, sub, icon: Icon, color }: any) {
    return (
        <Card className="border-none shadow-sm bg-white rounded-[40px] p-10 group hover:shadow-xl transition-all duration-500">
            <div className="flex items-center gap-6">
                <div className={cn("h-14 w-14 rounded-[22px] flex items-center justify-center shadow-lg transition-transform group-hover:rotate-12", color)}>
                    <Icon className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
                    <p className="text-3xl font-black text-slate-900 tracking-tighter leading-none">{val}</p>
                </div>
            </div>
            <div className="mt-8 pt-6 border-t border-slate-50 flex justify-between items-center">
               <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{sub}</span>
               <ChevronRight className="h-3 w-3 text-slate-200" />
            </div>
        </Card>
    )
}
