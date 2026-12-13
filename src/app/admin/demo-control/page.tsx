
'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Zap, 
  RefreshCw, 
  PlayCircle, 
  ShieldCheck, 
  Database, 
  FileText, 
  Loader2, 
  AlertTriangle,
  Beaker,
  CheckCircle2,
  XCircle,
  Activity,
  History,
  Smartphone,
  PieChart
} from 'lucide-react';
import { DemoEngine } from '@/lib/demo-engine';
import { useToast } from '@/hooks/use-toast';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { cn } from '@/lib/utils';

export default function DemoControlCenter() {
  const { toast } = useToast();
  const [isDemoMode, setIsDemoMode] = useLocalStorage('jobconnect-demo-mode', false);
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<any[]>([]);

  const handleGenerateData = () => {
    setIsRunning(true);
    setTimeout(() => {
        setIsDemoMode(true);
        setIsRunning(false);
        toast({ title: "Demo Grid Initialized", description: "150+ simulated nodes injected into the local grid." });
    }, 1500);
  };

  const handleReset = () => {
    setTestResults([]);
    toast({ title: "Grid Reset", description: "All simulated signals purged.", variant: "destructive" });
  };

  const runFullWorkflow = async () => {
    setIsRunning(true);
    const results = await DemoEngine.runWorkflowSimulation();
    setTestResults(results);
    setIsRunning(false);
    toast({ title: "Workflow Audit Complete", description: "End-to-end signal integrity verified." });
  };

  return (
    <div className="space-y-12 pb-20 max-w-7xl mx-auto animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 bg-[#020617] p-12 rounded-[60px] shadow-3xl overflow-hidden relative group">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_right,_rgba(30,58,138,0.2),_transparent_50%)]"></div>
        <div className="relative z-10 space-y-4">
           <Badge className="bg-indigo-600 text-white border-none px-5 py-1.5 rounded-full font-black text-[10px] uppercase tracking-[0.3em] shadow-2xl">
              Simulation Protocol 4.0
           </Badge>
           <h1 className="text-5xl lg:text-7xl font-black text-white tracking-tighter uppercase leading-[0.85]">Demo <br/> Controller.</h1>
           <p className="text-slate-400 font-medium text-lg max-w-xl">Simulate end-to-end recruiter-to-worker signals in a safe, non-production environment.</p>
        </div>
        <div className="relative z-10">
           <div className={cn(
             "p-1 rounded-[32px] border-4 transition-all duration-500",
             isDemoMode ? "border-emerald-500 bg-emerald-500/10 shadow-2xl shadow-emerald-500/20" : "border-slate-800 bg-slate-900"
           )}>
              <Button 
                onClick={() => setIsDemoMode(!isDemoMode)}
                className={cn(
                    "h-16 px-10 rounded-[28px] font-black uppercase text-[12px] tracking-[0.3em] transition-all",
                    isDemoMode ? "bg-emerald-500 text-white" : "bg-slate-800 text-slate-400 hover:text-white"
                )}
              >
                {isDemoMode ? <><ShieldCheck className="mr-3 h-5 w-5" /> DEMO ACTIVE</> : <><RefreshCw className="mr-3 h-5 w-5" /> ACTIVATE DEMO</>}
              </Button>
           </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4 space-y-8">
           <Card className="border-none shadow-sm rounded-[48px] bg-white p-10 space-y-10">
              <div className="space-y-6">
                 <div className="flex items-center gap-4">
                    <div className="bg-indigo-50 p-3 rounded-2xl text-indigo-600 shadow-sm"><Database className="h-6 w-6" /></div>
                    <h3 className="text-xl font-black uppercase tracking-tight">Node Generation</h3>
                 </div>
                 <Button onClick={handleGenerateData} disabled={isRunning} className="w-full h-16 bg-[#0a0f1e] hover:bg-indigo-900 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl">
                    {isRunning ? <Loader2 className="animate-spin h-5 w-5" /> : "Populate Demo Ledger"}
                 </Button>
                 <Button variant="outline" onClick={handleReset} className="w-full h-16 rounded-2xl border-4 font-black uppercase text-[10px] tracking-widest text-red-500 border-red-50 hover:bg-red-50">
                    Purge Simulation Data
                 </Button>
              </div>

              <div className="space-y-6 pt-6 border-t border-slate-50">
                 <div className="flex items-center gap-4">
                    <div className="bg-blue-50 p-3 rounded-2xl text-blue-600 shadow-sm"><Activity className="h-6 w-6" /></div>
                    <h3 className="text-xl font-black uppercase tracking-tight">Automated Tests</h3>
                 </div>
                 <Button onClick={runFullWorkflow} disabled={isRunning} className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-2xl">
                    Run Complete Workflow
                 </Button>
              </div>
           </Card>

           <div className="p-10 bg-indigo-50 border-4 border-white rounded-[48px] shadow-inner space-y-6">
              <div className="flex items-center gap-3">
                 <Zap className="h-5 w-5 text-indigo-600" />
                 <p className="text-[10px] font-black uppercase text-indigo-900 tracking-widest">Protocol Intelligence</p>
              </div>
              <p className="text-sm font-bold text-slate-700 leading-relaxed uppercase tracking-tighter">
                Running &quot;Full Workflow&quot; will simulate a new candidate&apos;s journey from registration to first payout in <span className="text-indigo-600">under 5 seconds</span>.
              </p>
           </div>
        </div>

        <div className="lg:col-span-8">
           <Card className="border-none shadow-sm rounded-[56px] overflow-hidden bg-white h-full">
              <CardHeader className="p-12 border-b border-slate-50 bg-slate-50/50">
                 <CardTitle className="text-2xl font-black text-slate-900 uppercase tracking-tight">Simulation Audit Ledger</CardTitle>
                 <CardDescription className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2">Real-time signal verification results</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                 {testResults.length === 0 ? (
                    <div className="py-40 text-center space-y-6">
                        <div className="bg-slate-50 h-24 w-24 rounded-[40px] flex items-center justify-center mx-auto text-slate-200">
                           <History className="h-12 w-12" />
                        </div>
                        <p className="text-slate-300 font-black uppercase text-xs tracking-[0.5em]">No audit logs detected.</p>
                    </div>
                 ) : (
                    <table className="w-full text-left">
                       <thead className="bg-slate-50/80">
                          <tr className="border-slate-100">
                             <th className="px-12 py-8 font-black uppercase text-[10px] tracking-widest text-slate-400">Node/Test</th>
                             <th className="font-black uppercase text-[10px] tracking-widest text-slate-400">Expected Vector</th>
                             <th className="font-black uppercase text-[10px] tracking-widest text-slate-400">Actual Signal</th>
                             <th className="text-right pr-12 font-black uppercase text-[10px] tracking-widest text-slate-400">Status</th>
                          </tr>
                       </thead>
                       <tbody className="divide-y divide-slate-100">
                          {testResults.map((res, i) => (
                             <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-12 py-8 font-black text-slate-900 text-sm uppercase">{res.name}</td>
                                <td className="text-xs font-bold text-slate-400 uppercase">{res.expected}</td>
                                <td className="text-xs font-black text-indigo-600 uppercase">{res.actual}</td>
                                <td className="text-right pr-12">
                                   <Badge className={cn(
                                       "rounded-full px-4 py-1.5 font-black text-[9px] uppercase tracking-widest border-none",
                                       res.status === 'Pass' ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                                   )}>
                                      {res.status === 'Pass' ? <CheckCircle2 className="mr-1.5 h-3 w-3" /> : <XCircle className="mr-1.5 h-3 w-3" />}
                                      {res.status}
                                   </Badge>
                                </td>
                             </tr>
                          ))}
                       </tbody>
                    </table>
                 )}
              </CardContent>
           </Card>
        </div>
      </div>
    </div>
  );
}
