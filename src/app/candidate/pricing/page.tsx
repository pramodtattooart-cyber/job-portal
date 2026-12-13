
'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useUser, useCollection, useDoc } from '@/firebase';
import { collection, doc, query, where } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Crown, 
  CheckCircle2, 
  ChevronRight, 
  Zap, 
  Sparkles, 
  IndianRupee, 
  Loader2, 
  Lock,
  PlayCircle,
  Star,
  ShieldCheck
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

export default function CandidatePricingPortal() {
  const { user } = useUser();
  const db = useFirestore();
  const router = useRouter();
  const { data: plans, loading } = useCollection<any>(db ? collection(db, 'subscription_plans') : null);
  const { data: profile } = useDoc<any>(db && user ? doc(db, 'candidates', user.uid) : null);

  const [isClient, setIsClient] = useState(false);
  useEffect(() => setIsClient(true), []);

  if (!isClient || loading) return <div className="flex flex-col items-center justify-center h-[80vh] gap-6"><Loader2 className="h-16 w-16 animate-spin text-blue-600" /><p className="text-[12px] font-black uppercase tracking-[0.5em] text-slate-400">Syncing Tier Options...</p></div>;

  const currentPlanId = profile?.subscription?.planId;

  return (
    <div className="space-y-16 pb-20 max-w-7xl mx-auto animate-in fade-in duration-1000">
      <header className="text-center space-y-6">
        <div className="flex items-center justify-center gap-3">
            <Badge className="bg-indigo-600 text-white border-none px-6 py-2 rounded-full font-black text-[11px] uppercase tracking-[0.4em] shadow-2xl shadow-indigo-600/30">
               Elite Access Tunnel
            </Badge>
        </div>
        <h2 className="text-7xl font-black text-slate-900 tracking-tighter uppercase leading-[0.8]">Elevate Your <br/> <span className="text-indigo-600">Earnings Node.</span></h2>
        <p className="text-slate-500 font-medium text-xl max-w-3xl mx-auto leading-relaxed">
          Subscribing to a training tier unlocks premium high-payout tasks, HD video modules, and priority administrative audit.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
          {plans?.map((plan) => (
              <Card key={plan.id} className={cn(
                  "border-none shadow-sm bg-white rounded-[64px] overflow-hidden group hover:shadow-3xl transition-all duration-700 relative flex flex-col",
                  currentPlanId === plan.id && "ring-8 ring-indigo-600/10 scale-105 shadow-3xl"
              )}>
                  {plan.price > 1000 && (
                      <div className="absolute top-8 right-8 z-10">
                          <Badge className="bg-amber-500 text-white font-black uppercase text-[8px] tracking-[0.3em] px-3 py-1 shadow-lg shadow-amber-500/30 rotate-12">MOST POPULAR</Badge>
                      </div>
                  )}
                  <CardHeader className="p-16 pb-10 border-b border-slate-50 bg-slate-50/40">
                      <div className="h-18 w-18 bg-indigo-600 rounded-[28px] flex items-center justify-center text-white shadow-2xl mb-8 group-hover:rotate-12 transition-transform duration-500">
                          <Crown className="h-9 w-9" />
                      </div>
                      <CardTitle className="text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none mb-4">{plan.name}</CardTitle>
                      <div className="flex items-baseline gap-2">
                         <span className="text-5xl font-black text-slate-900">₹{plan.price.toLocaleString()}</span>
                         <span className="text-sm font-black text-slate-400 uppercase tracking-widest">/ {plan.durationDays} Days</span>
                      </div>
                  </CardHeader>
                  <CardContent className="p-16 space-y-8 flex-1">
                      <div className="space-y-5">
                          {plan.benefits?.map((b: string, i: number) => (
                              <div key={i} className="flex items-center gap-5">
                                  <div className="h-7 w-7 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                      <CheckCircle2 className="h-4 w-4" />
                                  </div>
                                  <span className="text-sm font-black text-slate-600 uppercase tracking-tight">{b}</span>
                              </div>
                          ))}
                      </div>
                  </CardContent>
                  <CardFooter className="p-16 pt-0">
                      <Button 
                        onClick={() => router.push(`/candidate/checkout?planId=${plan.id}`)}
                        disabled={currentPlanId === plan.id}
                        className={cn(
                            "w-full h-20 font-black uppercase tracking-[0.3em] text-lg rounded-[32px] transition-all active:scale-95 shadow-2xl",
                            currentPlanId === plan.id ? "bg-emerald-100 text-emerald-600 opacity-100" : "bg-[#0a0f1e] hover:bg-indigo-600 text-white shadow-[#0a0f1e]/30"
                        )}
                      >
                          {currentPlanId === plan.id ? (
                              <><ShieldCheck className="mr-3 h-6 w-6" /> Node Active</>
                          ) : (
                              <>Initiate Access <ChevronRight className="ml-3 h-6 w-6" /></>
                          )}
                      </Button>
                  </CardFooter>
              </Card>
          ))}
      </div>

      {/* Comparison Node */}
      <Card className="border-none shadow-sm rounded-[64px] bg-[#0a0f1e] p-20 text-white relative overflow-hidden group">
          <div className="relative z-10 grid md:grid-cols-2 gap-20">
              <div className="space-y-8">
                  <div className="bg-indigo-600/20 w-fit p-6 rounded-[32px] border border-indigo-500/20 shadow-xl">
                      <Sparkles className="h-10 w-10 text-indigo-400 animate-pulse" />
                  </div>
                  <h3 className="text-5xl font-black uppercase tracking-tighter leading-none">Enterprise <br/> Level 1 Portal.</h3>
                  <p className="text-slate-400 text-xl font-medium leading-relaxed uppercase tracking-tighter">
                      Certified partners experience a <span className="text-white font-black">400% increase</span> in daily task availability. Your investment node ROI initializes in just <span className="text-white font-black">48 hours</span>.
                  </p>
              </div>
              <div className="space-y-12 flex flex-col justify-center">
                  <FeatureLine icon={Zap} label="Instant Node Activation" />
                  <FeatureLine icon={PlayCircle} iconColor="text-purple-400" label="Unlimited Training Modules" />
                  <FeatureLine icon={ShieldCheck} iconColor="text-emerald-400" label="Priority Administrative Review" />
              </div>
          </div>
          <Crown className="absolute -right-20 -bottom-20 h-96 w-96 opacity-5 rotate-12 transition-transform group-hover:scale-110 duration-1000" />
      </Card>
    </div>
  );
}

function FeatureLine({ icon: Icon, label, iconColor = "text-indigo-400" }: any) {
    return (
        <div className="flex items-center gap-6 group/item">
            <div className={cn("p-4 rounded-2xl bg-white/5 border border-white/10 shadow-xl transition-all group-hover/item:scale-110", iconColor)}>
                <Icon className="h-8 w-8" />
            </div>
            <span className="text-xl font-black uppercase tracking-widest">{label}</span>
        </div>
    )
}
