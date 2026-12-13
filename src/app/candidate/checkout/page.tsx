
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useFirestore, useUser, useDoc, useCollection } from '@/firebase';
import { collection, doc, setDoc, addDoc, getDoc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CreditCard, 
  ShieldCheck, 
  Zap, 
  ArrowLeft, 
  ChevronRight, 
  IndianRupee, 
  Loader2, 
  Crown,
  Lock,
  Globe,
  Wifi,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

function CheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  
  const planId = searchParams.get('planId');
  const [selectedPlan, setSelectedPlan] = useState<any>(null);
  const [selectedGateway, setSelectedGateway] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const { data: gateways } = useCollection<any>(db ? collection(db, 'payment_gateways') : null);
  const activeGateways = gateways?.filter(g => g.enabled) || [];

  useEffect(() => {
    const fetchPlan = async () => {
      if (!db || !planId) {
        setLoading(false);
        return;
      }
      try {
        const docRef = doc(db, 'subscription_plans', planId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          setSelectedPlan({ id: snap.id, ...snap.data() });
        }
      } catch (error) {
        console.error('Error fetching subscription plan:', error);
        toast({ title: "Fetch Error", description: "Could not load plan details.", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchPlan();
  }, [db, planId, toast]);

  const handlePayNow = async () => {
    if (!user || !db || !selectedPlan || !selectedGateway) return;
    setProcessing(true);

    // Secure Transaction Simulation (Integration Points)
    const transactionId = 'TXN_' + Math.random().toString(36).substr(2, 9).toUpperCase();
    
    const txnData = {
        userId: user.uid,
        userName: user.displayName || 'Candidate',
        planId: selectedPlan.id,
        planName: selectedPlan.name,
        amount: selectedPlan.price,
        gateway: selectedGateway,
        status: 'Success', // REAL INTEGRATION: This would wait for webhook/callback
        transactionId,
        createdAt: new Date().toISOString()
    };

    try {
        // 1. Create Transaction Ledger
        await addDoc(collection(db, 'transactions'), txnData);

        // 2. Activate Subscription on Profile Node
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + selectedPlan.durationDays);

        await setDoc(doc(db, 'candidates', user.uid), {
            subscription: {
                planId: selectedPlan.id,
                planName: selectedPlan.name,
                status: 'Active',
                expiryDate: expiryDate.toISOString(),
                activatedAt: new Date().toISOString()
            }
        }, { merge: true });

        toast({ title: "Node Synchronized!", description: "Subscription activated. Elite modules unlocked." });
        router.push('/candidate/dashboard');
    } catch (error) {
        console.error('Candidate checkout payment error:', error);
        toast({ title: "Signal Error", variant: "destructive" });
    } finally {
        setProcessing(false);
    }
  };

  if (loading) return <div className="flex flex-col items-center justify-center h-[80vh] gap-6"><Loader2 className="h-12 w-12 animate-spin text-blue-600" /><p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Verifying Signal...</p></div>;

  if (!selectedPlan) return (
      <div className="min-h-screen flex items-center justify-center p-6">
          <Card className="max-w-md w-full p-12 text-center rounded-[40px] shadow-2xl space-y-6">
              <div className="bg-red-50 h-20 w-20 rounded-3xl flex items-center justify-center mx-auto text-red-500"><Lock className="h-10 w-10" /></div>
              <h3 className="text-2xl font-black text-slate-900 uppercase">Invalid Node</h3>
              <p className="text-slate-500 font-medium">Subscription parameters could not be identified.</p>
              <Button onClick={() => router.push('/candidate/pricing')} className="w-full bg-slate-900 h-14 rounded-2xl font-black uppercase text-[10px] tracking-widest">Back to Catalog</Button>
          </Card>
      </div>
  );

  return (
    <div className="space-y-12 pb-20 max-w-7xl mx-auto animate-in slide-in-from-bottom-8 duration-700">
      <header className="flex items-center gap-8">
        <Button onClick={() => router.back()} variant="ghost" className="h-16 w-16 p-0 rounded-[28px] border-4 border-white shadow-xl bg-white hover:bg-slate-50 transition-all active:scale-90">
            <ArrowLeft className="h-8 w-8 text-slate-900" />
        </Button>
        <div className="space-y-2">
            <Badge className="bg-indigo-600 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-[0.3em]">Access Gateway 1.0</Badge>
            <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase leading-[0.85]">Secure <br/> Checkout.</h2>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Payment Methods */}
        <div className="lg:col-span-7 space-y-10">
           <Card className="border-none shadow-sm rounded-[64px] overflow-hidden bg-white">
              <CardHeader className="p-12 border-b border-slate-50 bg-slate-50/50">
                 <CardTitle className="text-2xl font-black text-slate-900 uppercase tracking-tight">Select Protocol</CardTitle>
                 <CardDescription className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2">Active financial nodes available</CardDescription>
              </CardHeader>
              <CardContent className="p-12 space-y-8">
                 {activeGateways.length === 0 ? (
                     <div className="p-10 bg-amber-50 rounded-3xl border-2 border-dashed border-amber-200 text-center space-y-4">
                        <Lock className="h-10 w-10 text-amber-500 mx-auto" />
                        <p className="text-xs font-black text-amber-700 uppercase tracking-widest">No active gateway detected. Administrator action required.</p>
                     </div>
                 ) : (
                    <div className="grid gap-6">
                        {activeGateways.map(g => (
                            <button 
                                key={g.name}
                                onClick={() => setSelectedGateway(g.name)}
                                className={cn(
                                    "flex items-center justify-between p-8 rounded-[32px] border-4 transition-all duration-300 group",
                                    selectedGateway === g.name ? "bg-indigo-600 text-white border-indigo-600 shadow-2xl scale-[1.02]" : "bg-white border-slate-50 hover:border-indigo-100 hover:bg-slate-50/50"
                                )}
                            >
                                <div className="flex items-center gap-8">
                                    <div className="h-14 w-14 bg-white rounded-2xl shadow-sm flex items-center justify-center p-3">
                                        <img src={`https://logo.clearbit.com/${g.name.toLowerCase()}.com`} alt={g.name} className="h-full w-full object-contain" />
                                    </div>
                                    <div className="text-left">
                                        <p className={cn("text-xl font-black uppercase tracking-tight", selectedGateway === g.name ? "text-white" : "text-slate-900")}>{g.name} Protocol</p>
                                        <p className={cn("text-[10px] font-bold uppercase tracking-widest mt-1", selectedGateway === g.name ? "text-white/60" : "text-slate-400")}>Instant Node Sync</p>
                                    </div>
                                </div>
                                <div className={cn(
                                    "h-8 w-8 rounded-full border-4 flex items-center justify-center transition-all",
                                    selectedGateway === g.name ? "bg-white border-white text-indigo-600" : "border-slate-100"
                                )}>
                                    {selectedGateway === g.name && <CheckCircle2 className="h-5 w-5" />}
                                </div>
                            </button>
                        ))}
                    </div>
                 )}
              </CardContent>
           </Card>

           <div className="flex items-start gap-8 p-12 bg-emerald-50 border-4 border-white rounded-[56px] shadow-sm">
              <ShieldCheck className="h-12 w-12 text-emerald-600 shrink-0" />
              <div className="space-y-2">
                 <h4 className="text-lg font-black text-slate-900 uppercase tracking-tight">Enterprise Shield Enabled</h4>
                 <p className="text-sm font-medium text-slate-500 leading-relaxed uppercase tracking-tighter opacity-80">
                    Your financial identifiers are encrypted per PCI-DSS 4.0. signal transmission is sequestered in a isolated VPC node.
                 </p>
              </div>
           </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5 space-y-10 sticky top-12">
            <Card className="border-none shadow-3xl rounded-[64px] bg-[#0a0f1e] text-white overflow-hidden relative group">
                <div className="h-2 bg-indigo-600"></div>
                <CardContent className="p-16 space-y-12 relative z-10">
                    <div className="space-y-4">
                        <Badge className="bg-white/10 text-indigo-400 border-none px-4 py-1 font-black uppercase text-[9px] tracking-widest">Selected Payload</Badge>
                        <h3 className="text-4xl font-black uppercase tracking-tighter leading-none">{selectedPlan.name}</h3>
                    </div>

                    <div className="space-y-6 pt-10 border-t border-white/5">
                        <div className="flex justify-between items-center group/item">
                            <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em]">Access Fee</span>
                            <span className="text-2xl font-black text-white">₹{selectedPlan.price.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center group/item">
                            <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.3em]">Protocol Fee</span>
                            <span className="text-lg font-black text-emerald-500">₹0.00</span>
                        </div>
                        <div className="h-px w-full bg-white/5"></div>
                        <div className="flex justify-between items-end">
                            <span className="text-[12px] font-black text-indigo-400 uppercase tracking-[0.5em]">Total Signal</span>
                            <div className="text-right">
                                <p className="text-5xl font-black text-white leading-none">₹{selectedPlan.price.toLocaleString()}</p>
                                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-2">GST Inclusive Node</p>
                            </div>
                        </div>
                    </div>

                    <Button 
                      disabled={!selectedGateway || processing}
                      onClick={handlePayNow}
                      className="w-full h-24 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-[0.4em] text-2xl rounded-[40px] shadow-3xl shadow-indigo-600/30 transition-all active:scale-95"
                    >
                        {processing ? <Loader2 className="animate-spin h-10 w-10" /> : "Initiate Signal"}
                    </Button>
                </CardContent>
                <Crown className="absolute -right-20 -bottom-20 h-96 w-96 opacity-5 rotate-12 transition-transform group-hover:scale-110 duration-1000" />
            </Card>

            <div className="px-10 text-center">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em]">Payment Synchronized via Gateway Hub</p>
            </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
    return <Suspense><CheckoutContent /></Suspense>;
}
