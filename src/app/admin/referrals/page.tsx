'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  TrendingUp, 
  Search, 
  Filter, 
  Download, 
  ArrowUpRight,
  IndianRupee,
  Loader2,
  Target,
  MapPin,
  Store,
  Diamond,
  Clock,
  CheckCircle2,
  X
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useFirestore, useCollection, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { format } from 'date-fns';

export default function AdminReferralManagement() {
  const { user } = useUser();
  const db = useFirestore();
  const { data: candidates, loading } = useCollection<any>(db && user ? collection(db, 'candidates') : null);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCandidates = useMemo(() => {
    return candidates?.filter((c: any) => 
        c.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
        c.candidateId?.toLowerCase().includes(searchTerm.toLowerCase())
    ) || [];
  }, [candidates, searchTerm]);

  const netCommission = candidates?.reduce((s: number, r: any) => s + (r.totalEarnings || 0), 0) || 0;

  return (
    <div className="space-y-12 pb-20 max-w-7xl mx-auto animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-3">
           <Badge className="bg-pink-600 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-[0.3em] shadow-xl shadow-pink-600/20">Growth Auditor</Badge>
           <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase leading-[0.85]">Referral <br/> Analytics.</h2>
           <p className="text-slate-500 font-medium text-lg max-w-2xl">Track network expansion nodes and commission disbursements from live database signals.</p>
        </div>
        <div className="flex gap-4 w-full md:w-auto">
           <Button variant="outline" className="h-16 px-10 rounded-3xl border-4 font-black uppercase text-[10px] tracking-widest bg-white shadow-sm transition-all active:scale-95">
              <Download className="mr-3 h-5 w-5 text-pink-600" /> Export Network Data
           </Button>
        </div>
      </header>

      {/* Grid Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
         <StatsCard label="Global Network" val={candidates?.length || 0} sub="Total Nodes" icon={Users} color="bg-indigo-50 text-indigo-600" />
         <StatsCard label="Net Commission" val={`₹ ${(netCommission / 1000).toFixed(1)}K`} sub="Disbursed" icon={IndianRupee} color="bg-emerald-50 text-emerald-600" />
         <StatsCard label="Active Promoters" val={candidates?.length || 0} sub="Verified Nodes" icon={Target} color="bg-pink-50 text-pink-600" />
         <StatsCard label="Growth Signal" val="+24%" sub="Monthly Lift" icon={TrendingUp} color="bg-blue-50 text-blue-600" />
      </div>

      {/* Main Ledger */}
      <Card className="border-none shadow-sm rounded-[64px] overflow-hidden bg-white">
        <CardHeader className="p-12 border-b border-slate-50 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="relative max-w-lg w-full">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <Input 
                    value={searchTerm} 
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Search Referrer by Name or Node ID..." 
                    className="h-16 pl-16 rounded-[28px] border-none bg-white font-bold shadow-inner focus-visible:ring-2 focus-visible:ring-pink-100 transition-all" 
                />
            </div>
            <div className="flex items-center gap-4">
                <Button variant="outline" className="h-14 px-8 rounded-2xl border-4 font-black uppercase text-[10px] tracking-widest bg-white flex items-center gap-2">
                    <Filter className="h-4 w-4 text-slate-400" /> Audit Filter
                </Button>
            </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow className="border-slate-100 hover:bg-transparent">
                <TableHead className="px-12 py-8 font-black uppercase text-[10px] tracking-[0.3em] text-slate-400">Referrer Node</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-[0.3em] text-slate-400 text-center">Status</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-[0.3em] text-slate-400 text-right">Total Earned</TableHead>
                <TableHead className="text-right pr-12 font-black uppercase text-[10px] tracking-[0.3em] text-slate-400">Command</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-40"><Loader2 className="animate-spin h-12 w-12 text-pink-600 mx-auto" /></TableCell></TableRow>
              ) : filteredCandidates?.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-40 font-black uppercase text-slate-300">No network signals detected.</TableCell></TableRow>
              ) : filteredCandidates?.map((r: any) => (
                <ReferralRow 
                  key={r.uid}
                  name={r.name || 'Master Node'} 
                  id={r.candidateId} 
                  shopName={r.businessName}
                  area={r.hometown || r.city}
                  date={r.createdAt ? format(new Date(r.createdAt), 'dd MMM') : 'Recently'} 
                  status={r.kycStatus === 'Verified' ? 'Verified' : r.kycStatus === 'Pending' ? 'Pending' : 'Rejected'} 
                  amount={r.totalEarnings || 0} 
                  photo={r.selfieUrl}
                  uid={r.uid}
                />
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function ReferralRow({ name, id, shopName, area, date, status, amount, photo, uid }: any) {
    return (
        <TableRow className="hover:bg-slate-50/50 border-slate-100 transition-all duration-300 group">
            <TableCell className="px-12 py-10">
                <div className="flex items-center gap-6">
                    <Avatar className="h-16 w-16 border-4 border-slate-50 shadow-sm group-hover:scale-110 transition-transform">
                        <AvatarImage src={photo || `https://picsum.photos/seed/${uid}/200/200`} />
                        <AvatarFallback className="font-black text-pink-600">{name?.[0] || 'U'}</AvatarFallback>
                    </Avatar>
                    <div>
                        <div className="flex items-center gap-2">
                           <p className="text-base font-black text-slate-900 uppercase leading-none">{shopName || name}</p>
                           {shopName && <Badge className="bg-blue-50 text-blue-600 border-none text-[7px] font-black h-4 px-1.5 uppercase">Agency Node</Badge>}
                        </div>
                        <p className="text-[10px] font-bold text-slate-500 mt-1 flex items-center gap-1.5">
                            <MapPin className="h-3 w-3 text-indigo-400" /> {area || "Location Node"}
                        </p>
                        <p className="text-[9px] font-bold text-slate-300 uppercase tracking-widest mt-1">Ref ID: {id} • {date}</p>
                    </div>
                </div>
            </TableCell>
            <TableCell className="text-center">
                <Badge className={cn(
                    "rounded-full px-4 py-1 font-black text-[8px] uppercase tracking-widest border-none shadow-sm",
                    status === 'Verified' ? "bg-emerald-100 text-emerald-700" : 
                    status === 'Pending' ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"
                )}>
                   <span className="flex items-center gap-1.5">
                      {status === 'Verified' ? <CheckCircle2 className="h-3 w-3" /> : status === 'Pending' ? <Clock className="h-3 w-3" /> : <X className="h-3 w-3" />}
                      {status}
                   </span>
                </Badge>
            </TableCell>
            <TableCell className="text-right">
                <span className={cn("text-2xl font-black", amount > 0 ? "text-emerald-600" : "text-slate-300")}>₹ {amount.toLocaleString()}</span>
            </TableCell>
            <TableCell className="text-right pr-12">
               <Button variant="ghost" size="icon" className="h-12 w-12 text-slate-300 hover:text-pink-600 hover:bg-pink-50 rounded-2xl transition-all active:scale-90" asChild>
                  <Link href={`/admin/user-management?id=${uid}`}><ArrowUpRight className="h-6 w-6" /></Link>
               </Button>
            </TableCell>
        </TableRow>
    )
}

function StatsCard({ label, val, sub, icon: Icon, color }: any) {
    return (
        <Card className="border-none shadow-sm bg-white rounded-[48px] p-10 group hover:shadow-2xl transition-all duration-500">
            <div className="flex items-center gap-6">
                <div className={cn("h-16 w-16 rounded-[24px] flex items-center justify-center shadow-lg transition-transform group-hover:rotate-12", color)}>
                    <Icon className="h-8 w-8" />
                </div>
                <div className="space-y-1">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
                    <p className="text-4xl font-black text-slate-900 tracking-tighter leading-none">{val}</p>
                </div>
            </div>
            <div className="mt-8 pt-6 border-t border-slate-50">
               <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full"></span> {sub}
               </p>
            </div>
        </Card>
    )
}
