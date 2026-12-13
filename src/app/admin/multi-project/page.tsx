
'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Globe, 
  ShieldCheck, 
  Zap, 
  Activity, 
  Lock, 
  RefreshCw, 
  Terminal,
  Database,
  Link as LinkIcon,
  AlertTriangle,
  Loader2,
  Code,
  Braces,
  Radio,
  Send,
  Cpu,
  Fingerprint,
  Layers,
  KeyRound,
  LayoutDashboard,
  Copy,
  ExternalLink,
  Settings2,
  CheckCircle2,
  Diamond
} from 'lucide-react';
import { useAuth, useFirestore, useCollection } from '@/firebase';
import { collection, doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function IntegrationControlCenter() {
  const { user } = useAuth();
  const db = useFirestore();
  const { toast } = useToast();
  
  const [apiKey, setApiKey] = useState('DKG_PUB_' + Math.random().toString(36).substr(2, 16).toUpperCase());
  const [secretKey, setSecretKey] = useState('DKG_SEC_' + Math.random().toString(36).substr(2, 24).toUpperCase());

  const generateNewCredentials = () => {
    setApiKey('DKG_PUB_' + Math.random().toString(36).substr(2, 16).toUpperCase());
    setSecretKey('DKG_SEC_' + Math.random().toString(36).substr(2, 24).toUpperCase());
    toast({ title: "New Signal Node Generated", description: "Old credentials will be deprecated in 24 hours." });
  };

  const copyToClipboard = (text: string, label: string) => {
      navigator.clipboard.writeText(text);
      toast({ title: `${label} Copied!`, description: "Ready to be injected into Job Portal." });
  };

  return (
    <div className="space-y-12 pb-24 max-w-7xl mx-auto animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 bg-[#020617] p-12 lg:p-16 rounded-[60px] shadow-4xl overflow-hidden group">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_right,_rgba(79,70,229,0.15),_transparent_50%)]"></div>
        <div className="absolute -right-20 -bottom-20 h-96 w-96 bg-indigo-600/5 rounded-full blur-[100px]"></div>
        
        <div className="relative z-10 space-y-4">
           <div className="flex items-center gap-3">
              <Badge className="bg-indigo-600 text-white border-none px-5 py-1.5 rounded-full font-black text-[10px] uppercase tracking-[0.3em] shadow-2xl">
                 Master Hub Control
              </Badge>
              <Badge className="bg-white/5 text-slate-400 border border-white/10 px-4 py-1.5 rounded-full font-bold text-[10px] uppercase tracking-widest backdrop-blur-md">
                 v4.0 API Node
              </Badge>
           </div>
           <h1 className="text-5xl lg:text-7xl font-black text-white tracking-tighter uppercase leading-[0.85]">API <br/> Control <span className="text-indigo-600">Hub.</span></h1>
           <p className="text-slate-400 font-medium text-lg max-w-xl">Centralized architecture to bridge Dukaango Software functionality with external Job Portal nodes.</p>
        </div>
        
        <div className="relative z-10">
            <Button onClick={generateNewCredentials} className="h-20 px-12 bg-white text-slate-900 hover:bg-slate-100 rounded-[32px] font-black uppercase text-[12px] tracking-[0.3em] shadow-3xl active:scale-95 transition-all border-b-8 border-slate-200">
                <RefreshCw className="mr-4 h-6 w-6 text-indigo-600" /> Regen Credentials
            </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-10">
           <Card className="border-none shadow-sm rounded-[56px] overflow-hidden bg-white">
              <CardHeader className="p-12 border-b border-slate-50 bg-slate-50/50 flex flex-row items-center justify-between">
                 <div className="space-y-1">
                    <CardTitle className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Integration Signals</CardTitle>
                    <CardDescription className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Master identifiers for Job Portal sync</CardDescription>
                 </div>
                 <Badge className="bg-emerald-100 text-emerald-700 border-none rounded-full px-4 py-1.5 font-black text-[10px] uppercase tracking-widest">Authorized</Badge>
              </CardHeader>
              <CardContent className="p-12 space-y-10">
                 <div className="space-y-4">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Application ID Node</Label>
                    <div className="relative flex gap-2">
                        <div className="relative flex-1">
                           <Cpu className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-indigo-600" />
                           <Input readOnly value="APP_DUKAANGO_7782" className="h-18 pl-16 rounded-[28px] border-none bg-slate-50 font-black text-lg shadow-inner" />
                        </div>
                        <Button variant="outline" size="icon" onClick={() => copyToClipboard('APP_DUKAANGO_7782', 'App ID')} className="h-18 w-18 rounded-[28px] border-4 border-slate-50"><Copy className="h-5 w-5" /></Button>
                    </div>
                 </div>

                 <div className="space-y-4">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Master API Key (Public)</Label>
                    <div className="relative flex gap-2">
                        <div className="relative flex-1">
                           <KeyRound className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-indigo-600" />
                           <Input readOnly value={apiKey} className="h-18 pl-16 rounded-[28px] border-none bg-slate-50 font-black text-xs shadow-inner" />
                        </div>
                        <Button variant="outline" size="icon" onClick={() => copyToClipboard(apiKey, 'API Key')} className="h-18 w-18 rounded-[28px] border-4 border-slate-50"><Copy className="h-5 w-5" /></Button>
                    </div>
                 </div>

                 <div className="space-y-4">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Secret Signal (Private Node)</Label>
                    <div className="relative flex gap-2">
                        <div className="relative flex-1">
                           <Lock className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-red-500" />
                           <Input readOnly type="password" value={secretKey} className="h-18 pl-16 rounded-[28px] border-none bg-slate-50 font-black text-lg shadow-inner" />
                        </div>
                        <Button variant="outline" size="icon" onClick={() => copyToClipboard(secretKey, 'Secret Key')} className="h-18 w-18 rounded-[28px] border-4 border-slate-50"><Copy className="h-5 w-5" /></Button>
                    </div>
                 </div>
              </CardContent>
           </Card>

           <Card className="border-none shadow-sm rounded-[56px] bg-[#0a0f1e] text-white p-12 lg:p-16 relative overflow-hidden group">
              <div className="relative z-10 space-y-10">
                 <div className="bg-indigo-600/20 w-fit p-6 rounded-[28px] border border-indigo-500/20 shadow-xl">
                    <Fingerprint className="h-10 w-10 text-indigo-400 animate-pulse" />
                 </div>
                 <div className="space-y-6">
                    <h3 className="text-4xl font-black uppercase tracking-tighter leading-none">Bridge <br/> Permissions.</h3>
                    <p className="text-slate-400 text-lg font-medium leading-relaxed uppercase tracking-tighter max-lg">
                        Define which Dukaango modules are visible inside the Job Portal. Only authorized nodes can bridge data.
                    </p>
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <ModuleToggle label="Billing Node" active={true} />
                    <ModuleToggle label="Staff Matrix" active={false} />
                    <ModuleToggle label="Global Reports" active={true} />
                    <ModuleToggle label="LMS Training" active={true} />
                 </div>
              </div>
              <div className="absolute -right-16 -bottom-16 h-80 w-80 opacity-5 rotate-12 transition-transform group-hover:scale-110 duration-1000">
                <Layers className="h-full w-full" />
              </div>
           </Card>
        </div>

        <div className="lg:col-span-5 space-y-10">
           <Card className="border-none shadow-3xl rounded-[56px] bg-slate-900 text-white overflow-hidden flex flex-col h-full">
              <CardHeader className="p-12 border-b border-white/5 bg-gradient-to-r from-[#1a1f3c] to-[#0a0f1e]">
                 <div className="flex items-center gap-4">
                    <div className="h-12 w-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-xl">
                       <Code className="h-6 w-6" />
                    </div>
                    <div>
                       <CardTitle className="text-xl font-black uppercase tracking-tight leading-none">JS SDK Injector</CardTitle>
                       <CardDescription className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-2">Paste this code in your Job Portal</CardDescription>
                    </div>
                 </div>
              </CardHeader>
              <CardContent className="p-12 space-y-10 flex-1">
                 <div className="space-y-6">
                    <div className="flex items-center justify-between">
                       <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em]">Step 1: HTML Integration</p>
                    </div>
                    <div className="bg-black/40 p-6 rounded-3xl border border-white/5 font-mono text-[11px] text-emerald-400 shadow-inner overflow-x-auto leading-relaxed">
                       <code>
                          &lt;script src=&quot;https://cdn.dukaango.com/v4/sdk.js&quot;&gt;&lt;/script&gt;
                       </code>
                    </div>
                 </div>

                 <div className="space-y-6">
                    <div className="flex items-center justify-between">
                       <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em]">Step 2: Initialization</p>
                    </div>
                    <div className="bg-black/40 p-8 rounded-[40px] border border-white/5 font-mono text-[11px] text-indigo-300 shadow-inner overflow-x-auto leading-relaxed h-[220px]">
                       <pre>
{`Dukaango.init({
  appId: "APP_DUKAANGO_7782",
  apiKey: "${apiKey}",
  options: {
    container: "#dukaango-hub",
    responsive: true,
    modules: ["billing", "lms"]
  }
});`}
                       </pre>
                    </div>
                 </div>
              </CardContent>
              <CardFooter className="p-10 border-t border-white/5 flex justify-center bg-black/20">
                 <p className="text-[8px] font-black text-slate-600 uppercase tracking-[0.4em] flex items-center gap-2">
                    <ShieldCheck className="h-3 w-3" /> Encrypted Signal Bridge Active
                 </p>
              </CardFooter>
           </Card>
        </div>
      </div>
    </div>
  );
}

function ModuleToggle({ label, active }: any) {
    return (
        <div className={cn(
            "p-5 rounded-2xl border-2 flex items-center justify-between transition-all cursor-pointer group/node",
            active ? "bg-white/10 border-indigo-500/50" : "bg-transparent border-white/5 opacity-40 hover:opacity-100"
        )}>
            <div className="flex items-center gap-3">
                <div className={cn("h-2 w-2 rounded-full", active ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]" : "bg-slate-700")}></div>
                <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
            </div>
            {active ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <div className="h-4 w-4" />}
        </div>
    )
}
