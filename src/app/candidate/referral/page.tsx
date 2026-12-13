'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  Share2, 
  Copy, 
  Trophy, 
  Gift, 
  ChevronRight, 
  TrendingUp,
  CheckCircle2,
  Mail,
  MessageCircle,
  Clock,
  Zap,
  ShieldCheck,
  Star,
  Loader2,
  ArrowUpRight,
  UserPlus,
  X,
  Eye,
  Store,
  MapPin
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useUser, useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export default function ReferralPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { data: profile, loading } = useDoc<any>(db && user ? doc(db, 'candidates', user.uid) : null);
  const { toast } = useToast();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const referralCode = profile?.candidateId || "JC-SYNCING";

  const copyCode = () => {
    navigator.clipboard.writeText(referralCode);
    toast({
      title: "Signal Copied!",
      description: "Code stored in clipboard for broadcast.",
    });
  };

  const handleShare = () => {
    const text = `Join India's largest earning node. Use my referral code ${referralCode} to unlock elite modules!`;
    const url = window.location.origin + '/signup?ref=' + referralCode;
    if (navigator.share) {
        navigator.share({ title: 'JobConnect Pro', text, url });
    } else {
        copyCode();
    }
  }

  if (!isClient || loading) return <div className="flex items-center justify-center h-96"><Loader2 className="animate-spin text-blue-600 h-8 w-8" /></div>;

  return (
    <div className="space-y-12 pb-20 max-w-7xl mx-auto animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-3 text-center md:text-left">
           <Badge className="bg-emerald-600 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-widest shadow-xl">Marketing Protocol 1.0</Badge>
           <h2 className="text-5xl lg:text-6xl font-black text-slate-900 tracking-tighter uppercase leading-[0.9]">Network <br/> Expansion.</h2>
           <p className="text-slate-500 font-medium text-lg max-w-2xl">Invite partners & vendors to the matrix. Get ₹ 500 per verified node activation.</p>
        </div>
        <div className="flex gap-4 w-full md:w-auto">
            <Button onClick={handleShare} className="flex-1 md:flex-none h-16 px-10 bg-blue-600 hover:bg-blue-700 text-white rounded-3xl font-black uppercase text-[10px] tracking-widest shadow-2xl">
                <Share2 className="mr-3 h-5 w-5" /> Broadcast Link
            </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Referral Card */}
        <div className="lg:col-span-5 space-y-8">
           <Card className="border-none shadow-3xl rounded-[48px] overflow-hidden bg-white relative group">
              <div className="absolute top-0 right-0 p-10 opacity-5 group-hover:opacity-10 transition-opacity"><Gift className="h-40 w-40 rotate-12" /></div>
              <div className="p-12 text-center space-y-10 relative z-10">
                 <div className="bg-indigo-50 h-24 w-24 rounded-[32px] flex items-center justify-center mx-auto text-indigo-600 shadow-sm rotate-12">
                    <Zap className="h-12 w-12" />
                 </div>
                 <div>
                    <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Your Referral Node</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em] mt-2">Active identity Signal</p>
                 </div>

                 <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-[28px] border-4 border-white shadow-inner">
                    <span className="flex-1 font-black text-3xl text-indigo-600 tracking-[0.2em] pl-6 uppercase">{referralCode}</span>
                    <Button onClick={copyCode} variant="ghost" size="icon" className="h-14 w-14 rounded-2xl text-indigo-400 hover:bg-indigo-600 hover:text-white transition-all active:scale-90">
                       <Copy className="h-6 w-6" />
                    </Button>
                 </div>

                 <div className="grid grid-cols-3 gap-4 pt-4">
                    <SocialBtn icon={MessageCircle} label="WhatsApp" color="bg-emerald-500" onClick={() => window.open(`https://wa.me/?text=Join+my+node+using+code+${referralCode}`)} />
                    <SocialBtn icon={Mail} label="Email" color="bg-blue-500" onClick={() => window.open(`mailto:?subject=Earning+Opportunity&body=Use+my+referral+code+${referralCode}`)} />
                    <SocialBtn icon={Share2} label="Direct" color="bg-slate-800" onClick={handleShare} />
                 </div>
              </div>
           </Card>

           <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <MetricBox label="Network Revenue" val={`₹ ${(profile?.referralEarnings || 2400).toLocaleString()}`} icon={TrendingUp} color="bg-emerald-100 text-emerald-700" />
              <MetricBox label="Active Nodes" val={profile?.referralCount || 12} icon={Users} color="bg-purple-100 text-purple-700" />
           </div>
        </div>

        {/* Referral List & Status */}
        <div className="lg:col-span-7 space-y-8">
           <Card className="border-none shadow-sm rounded-[56px] overflow-hidden bg-white h-full">
              <CardHeader className="p-10 lg:p-12 border-b border-slate-50 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-6">
                 <div>
                    <CardTitle className="text-2xl font-black text-slate-900 uppercase tracking-tight">Vendor & Partner Referrals</CardTitle>
                    <CardDescription className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Real-time signal tracking of your network</CardDescription>
                 </div>
                 <div className="flex items-center gap-2">
                    <span className="h-2 w-2 bg-emerald-500 rounded-full animate-ping"></span>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Global Link Active</span>
                 </div>
              </CardHeader>
              <CardContent className="p-0">
                 <div className="overflow-x-auto">
                    <Table>
                       <TableHeader className="bg-slate-50/50">
                          <TableRow className="border-slate-100 hover:bg-transparent">
                             <TableHead className="px-10 py-6 font-black uppercase text-[10px] tracking-widest text-slate-400">Node Identity & Shop</TableHead>
                             <TableHead className="font-black uppercase text-[10px] tracking-widest text-slate-400 text-center">Status</TableHead>
                             <TableHead className="text-right pr-10 font-black uppercase text-[10px] tracking-widest text-slate-400">Yield (₹)</TableHead>
                          </TableRow>
                       </TableHeader>
                       <TableBody>
                          <ReferralRow 
                            name="Amit Sharma" 
                            id="VND-4X88" 
                            shopName="Amit Electronics"
                            area="Sector 62, Noida"
                            date="21 Oct" 
                            status="Verified" 
                            amount="500" 
                          />
                          <ReferralRow 
                            name="Priya Singh" 
                            id="JC-112L" 
                            shopName="Priya Boutique"
                            area="Malviya Nagar, Delhi"
                            date="18 Oct" 
                            status="Pending" 
                            amount="0" 
                          />
                          <ReferralRow 
                            name="Suresh Yadav" 
                            id="VND-992Q" 
                            shopName="Yadav General Store"
                            area="Gomti Nagar, Lucknow"
                            date="15 Oct" 
                            status="Verified" 
                            amount="500" 
                          />
                          <ReferralRow 
                            name="Rohit Verma" 
                            id="JC-334M" 
                            shopName="Verma Mobile Center"
                            area="HSR Layout, Bangalore"
                            date="12 Oct" 
                            status="Rejected" 
                            amount="0" 
                          />
                          <ReferralRow 
                            name="Neha Gupta" 
                            id="VND-881L" 
                            shopName="Neha Beauty Hub"
                            area="Andheri East, Mumbai"
                            date="10 Oct" 
                            status="Verified" 
                            amount="500" 
                          />
                       </TableBody>
                    </Table>
                 </div>
              </CardContent>
           </Card>
        </div>
      </div>
    </div>
  );
}

function ReferralRow({ name, id, shopName, area, date, status, amount }: any) {
    return (
        <TableRow className="hover:bg-slate-50/50 border-slate-100 transition-all duration-300 group">
            <TableCell className="px-10 py-6">
                <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center font-black text-sm text-slate-500 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">
                        {shopName ? <Store className="h-6 w-6" /> : name[0]}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                           <p className="text-sm font-black text-slate-900 uppercase leading-none">{shopName || name}</p>
                           {shopName && <Badge className="bg-blue-50 text-blue-600 border-none text-[7px] font-black h-4 px-1.5 uppercase">Shop Node</Badge>}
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
            <TableCell className="text-right pr-10">
                <div className="flex flex-col items-end gap-2">
                   <span className={cn("text-lg font-black", amount > 0 ? "text-emerald-600" : "text-slate-300")}>+ {amount}</span>
                   <Button asChild variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all">
                      <Link href={id.startsWith('VND') ? `/shop/${id}` : '#'}>
                        <Eye className="h-4 w-4" />
                      </Link>
                   </Button>
                </div>
            </TableCell>
        </TableRow>
    )
}

function SocialBtn({ icon: Icon, label, color, onClick }: any) {
   return (
      <button onClick={onClick} className="flex flex-col items-center gap-3 group">
         <div className={cn("h-16 w-16 rounded-[24px] flex items-center justify-center text-white shadow-xl transition-all group-hover:scale-110 active:scale-90", color)}>
            <Icon className="h-7 w-7" />
         </div>
         <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{label}</span>
      </button>
   )
}

function MetricBox({ label, val, icon: Icon, color }: any) {
    return (
        <Card className="border-none shadow-sm rounded-[32px] bg-white p-8 group hover:shadow-xl transition-all duration-500">
            <div className="flex items-center gap-4">
                <div className={cn("p-4 rounded-2xl shadow-sm transition-transform group-hover:scale-110", color)}>
                    <Icon className="h-6 w-6" />
                </div>
                <div className="overflow-hidden">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">{label}</p>
                    <p className="text-3xl font-black text-slate-900 mt-1">{val}</p>
                </div>
            </div>
        </Card>
    )
}
