
'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { 
  CreditCard, 
  ShieldCheck, 
  Zap, 
  Settings2, 
  Save, 
  Loader2, 
  Globe,
  Lock,
  ExternalLink,
  Wifi
} from 'lucide-react';
import { useFirestore, useUser } from '@/firebase';
import { doc, setDoc, collection } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useCollection } from '@/firebase';

export default function PaymentGatewayManager() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const { data: gateways, loading } = useCollection<any>(db && user ? collection(db, 'payment_gateways') : null);

  const [saving, setSaving] = useState<string | null>(null);

  const handleSaveGateway = async (name: string, data: any) => {
    if (!db) return;
    setSaving(name);
    
    setDoc(doc(db, 'payment_gateways', name.toLowerCase()), {
        ...data,
        name,
        updatedAt: new Date().toISOString()
    }, { merge: true })
    .then(() => {
        toast({ title: `${name} Configured`, description: "Gateway parameters synchronized with node server." });
    })
    .catch((err) => {
        console.error(`Error configuring gateway ${name}:`, err);
        toast({ title: `${name} Sync Failed`, description: "Could not save gateway configuration.", variant: "destructive" });
    })
    .finally(() => setSaving(null));
  };

  const getGateway = (name: string) => gateways?.find(g => g.name === name) || { enabled: false, mode: 'Test', apiKey: '', apiSecret: '', merchantId: '' };

  return (
    <div className="space-y-10 pb-20 max-w-7xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-3">
           <Badge className="bg-blue-600 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-[0.3em] shadow-xl shadow-blue-600/20">Financial Protocol 3.0</Badge>
           <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase leading-[0.85]">Gateway <br/> Orchestrator.</h2>
           <p className="text-slate-500 font-medium text-lg">Manage API integration for Razorpay, Cashfree and Paytm nodes.</p>
        </div>
        <Card className="bg-white p-6 rounded-[32px] shadow-sm border border-slate-100 flex items-center gap-6">
            <div className="text-right">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Nodes</p>
                <p className="text-2xl font-black text-emerald-600">{gateways?.filter(g => g.enabled).length || 0} / 3</p>
            </div>
            <div className="bg-emerald-50 p-3 rounded-2xl text-emerald-600"><Wifi className="h-6 w-6" /></div>
        </Card>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Gateway List */}
        <div className="lg:col-span-8 space-y-8">
           <GatewayCard 
             name="Razorpay" 
             config={getGateway('Razorpay')} 
             saving={saving === 'Razorpay'}
             onSave={(data) => handleSaveGateway('Razorpay', data)}
           />
           <GatewayCard 
             name="Cashfree" 
             config={getGateway('Cashfree')} 
             saving={saving === 'Cashfree'}
             onSave={(data) => handleSaveGateway('Cashfree', data)}
           />
           <GatewayCard 
             name="Paytm" 
             config={getGateway('Paytm')} 
             saving={saving === 'Paytm'}
             onSave={(data) => handleSaveGateway('Paytm', data)}
           />
        </div>

        {/* Info Sidebar */}
        <div className="lg:col-span-4 space-y-8">
           <Card className="border-none shadow-xl rounded-[48px] bg-slate-900 text-white p-10 relative overflow-hidden group">
              <div className="relative z-10 space-y-8">
                 <div className="bg-blue-600/20 w-fit p-5 rounded-3xl border border-blue-500/20 shadow-xl">
                    <ShieldCheck className="h-8 w-8 text-blue-400 animate-pulse" />
                 </div>
                 <h3 className="text-3xl font-black uppercase tracking-tight leading-none">Security <br/> Policy</h3>
                 <p className="text-slate-400 text-sm font-medium leading-relaxed uppercase tracking-tighter">
                    Credentials are encrypted using AES-256 GCM. Webhook signatures are verified per transaction to prevent injection.
                 </p>
              </div>
              <Lock className="absolute -right-10 -bottom-10 h-64 w-64 opacity-5 text-white rotate-12 transition-transform group-hover:scale-110 duration-1000" />
           </Card>

           <div className="p-8 bg-blue-50 border-4 border-dashed border-blue-100 rounded-[40px] space-y-4">
              <p className="text-[10px] font-black uppercase text-blue-600 tracking-widest">Integration Guide</p>
              <p className="text-sm font-bold text-slate-700 leading-relaxed uppercase tracking-tighter">
                 Always use **Test Mode** first. Once verified, provide Live Keys and switch the toggle. Webhook URL:
              </p>
              <div className="bg-white p-4 rounded-2xl border-2 border-blue-100 font-mono text-[10px] text-blue-600 break-all">
                 https://api.jobconnect.pro/v1/webhooks/payments
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function GatewayCard({ name, config, onSave, saving }: any) {
    const [localData, setLocalData] = useState(config);
    
    // Sync when config loads
    useState(() => setLocalData(config));

    return (
        <Card className="border-none shadow-sm rounded-[48px] overflow-hidden bg-white group hover:shadow-2xl transition-all duration-500">
            <CardHeader className="p-10 border-b border-slate-50 bg-slate-50/50 flex flex-row items-center justify-between">
                <div className="flex items-center gap-6">
                    <div className="h-16 w-16 bg-white rounded-3xl shadow-lg flex items-center justify-center p-3">
                        <img src={`https://logo.clearbit.com/${name.toLowerCase()}.com`} alt={name} className="h-full w-full object-contain" />
                    </div>
                    <div>
                        <CardTitle className="text-2xl font-black text-slate-900 uppercase tracking-tight">{name}</CardTitle>
                        <CardDescription className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Payment Node Integration</CardDescription>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <Badge className={cn("px-4 py-1.5 rounded-xl font-black uppercase text-[9px] border-none shadow-sm", localData.enabled ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-400")}>
                        {localData.enabled ? 'ACTIVE' : 'DISABLED'}
                    </Badge>
                    <Switch checked={localData.enabled} onCheckedChange={(v) => setLocalData({...localData, enabled: v})} />
                </div>
            </CardHeader>
            <CardContent className="p-10 space-y-8">
                <div className="grid md:grid-cols-2 gap-10">
                    <div className="space-y-3">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">API Key / Client ID</Label>
                        <Input value={localData.apiKey} onChange={e => setLocalData({...localData, apiKey: e.target.value})} placeholder={`Your ${name} API Key`} className="h-16 bg-slate-50 border-none font-bold rounded-2xl px-6 shadow-inner" />
                    </div>
                    <div className="space-y-3">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Secret Key / Secret ID</Label>
                        <Input type="password" value={localData.apiSecret} onChange={e => setLocalData({...localData, apiSecret: e.target.value})} placeholder="••••••••••••••••" className="h-16 bg-slate-50 border-none font-bold rounded-2xl px-6 shadow-inner" />
                    </div>
                    <div className="space-y-3">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Merchant ID (Optional)</Label>
                        <Input value={localData.merchantId} onChange={e => setLocalData({...localData, merchantId: e.target.value})} placeholder="MID-XXXXX" className="h-16 bg-slate-50 border-none font-bold rounded-2xl px-6 shadow-inner" />
                    </div>
                    <div className="space-y-3">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Operational Mode</Label>
                        <div className="flex gap-4 p-2 bg-slate-50 rounded-2xl">
                            {['Test', 'Live'].map(mode => (
                                <Button 
                                  key={mode}
                                  type="button"
                                  onClick={() => setLocalData({...localData, mode})}
                                  variant="ghost" 
                                  className={cn("flex-1 h-12 rounded-xl font-black uppercase text-[10px] tracking-widest", localData.mode === mode ? "bg-white text-blue-600 shadow-sm" : "text-slate-400")}
                                >
                                    {mode} Mode
                                </Button>
                            ))}
                        </div>
                    </div>
                </div>
            </CardContent>
            <CardFooter className="p-10 pt-0 flex justify-between gap-4">
                <Button variant="outline" className="h-14 px-8 rounded-2xl border-4 font-black uppercase text-[10px] tracking-widest flex items-center gap-2">
                    <ExternalLink className="h-4 w-4" /> Gateway Portal
                </Button>
                <div className="flex gap-4">
                   <Button variant="outline" className="h-14 px-8 rounded-2xl border-4 font-black uppercase text-[10px] tracking-widest text-blue-600 border-blue-50">
                        Test Connection
                    </Button>
                    <Button onClick={() => onSave(localData)} disabled={saving} className="h-14 px-12 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-600/30">
                        {saving ? <Loader2 className="animate-spin h-4 w-4" /> : <><Save className="mr-3 h-4 w-4" /> Synchronize Config</>}
                    </Button>
                </div>
            </CardFooter>
        </Card>
    );
}
