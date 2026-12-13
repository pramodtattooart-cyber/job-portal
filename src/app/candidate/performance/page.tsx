
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  Zap, 
  Target, 
  Award, 
  Users, 
  CheckCircle2, 
  Clock, 
  BarChart3, 
  Loader2 
} from 'lucide-react';
import { useUser, useFirestore, useDoc, useCollection } from '@/firebase';
import { doc, collection, query, where } from 'firebase/firestore';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { cn } from '@/lib/utils';

const dummyChartData = [
  { name: 'Mon', vendors: 2, earnings: 500 },
  { name: 'Tue', vendors: 5, earnings: 1250 },
  { name: 'Wed', vendors: 3, earnings: 750 },
  { name: 'Thu', vendors: 8, earnings: 2000 },
  { name: 'Fri', vendors: 4, earnings: 1000 },
  { name: 'Sat', vendors: 10, earnings: 2500 },
  { name: 'Sun', vendors: 6, earnings: 1500 },
];

export default function PerformancePage() {
  const { user } = useUser();
  const db = useFirestore();
  const { data: profile, loading } = useDoc<any>(db && user ? doc(db, 'candidates', user.uid) : null);
  const { data: vendors } = useCollection<any>(db && user ? query(collection(db, 'vendors'), where('candidateUid', '==', user.uid)) : null);

  const [isClient, setIsClient] = useState(false);
  useEffect(() => setIsClient(true), []);

  if (!isClient || loading) return <div className="flex items-center justify-center h-96"><Loader2 className="animate-spin h-10 w-10 text-blue-600" /></div>;

  return (
    <div className="space-y-10 pb-20 max-w-7xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
           <Badge className="bg-emerald-100 text-emerald-700 border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-widest">Efficiency Audit</Badge>
           <h1 className="text-4xl font-black text-slate-900 tracking-tight uppercase leading-none">MY PERFORMANCE <br/> ANALYTICS</h1>
           <p className="text-slate-500 font-medium text-sm">Real-time breakdown of your network growth and conversion velocity.</p>
        </div>
        <div className="flex items-center gap-4 bg-white p-5 rounded-3xl border shadow-sm">
            <div className="text-right">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Network Score</p>
                <p className="text-2xl font-black text-emerald-600">94/100</p>
            </div>
            <div className="h-12 w-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600"><Award className="h-6 w-6" /></div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
         <StatsCard label="Onboarding velocity" val="5.2/Day" sub="Last 7 Days" icon={Zap} color="text-blue-600 bg-blue-50" />
         <StatsCard label="Success Rate" val="98.2%" sub="Verified Nodes" icon={CheckCircle2} color="text-emerald-600 bg-emerald-50" />
         <StatsCard label="Network Reach" val={vendors?.length || 0} sub="Total Vendors" icon={Users} color="text-amber-600 bg-amber-50" />
      </div>

      <Card className="border-none shadow-sm rounded-[40px] overflow-hidden bg-white p-10">
         <CardHeader className="p-0 pb-10">
            <div className="flex justify-between items-center">
                <div>
                   <CardTitle className="text-2xl font-black text-slate-900 uppercase">Conversion Trajectory</CardTitle>
                   <CardDescription className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-1">Weekly earning signal matrix</CardDescription>
                </div>
                <div className="bg-slate-900 text-white p-3 rounded-2xl shadow-xl"><BarChart3 className="h-6 w-6" /></div>
            </div>
         </CardHeader>
         <CardContent className="p-0 h-80">
            <ResponsiveContainer width="100%" height="100%">
               <AreaChart data={dummyChartData}>
                  <defs>
                    <linearGradient id="colorEarn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontBold: 700, fill: '#94a3b8'}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontBold: 700, fill: '#94a3b8'}} />
                  <Tooltip contentStyle={{borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)'}} />
                  <Area type="monotone" dataKey="earnings" stroke="#3B82F6" strokeWidth={4} fillOpacity={1} fill="url(#colorEarn)" />
               </AreaChart>
            </ResponsiveContainer>
         </CardContent>
      </Card>
    </div>
  );
}

function StatsCard({ label, val, sub, icon: Icon, color }: any) {
    return (
        <Card className="border-none shadow-sm bg-white rounded-[32px] p-8 group hover:shadow-xl transition-all duration-500">
            <div className="flex items-center justify-between mb-6">
                <div className={cn("p-4 rounded-2xl shadow-lg transition-transform group-hover:rotate-12", color)}>
                    <Icon className="h-6 w-6" />
                </div>
                <Badge className="bg-slate-50 text-slate-400 border-none font-black text-[9px] uppercase tracking-tighter">{sub}</Badge>
            </div>
            <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
                <p className="text-4xl font-black text-slate-900 tracking-tighter leading-none">{val}</p>
            </div>
        </Card>
    )
}
