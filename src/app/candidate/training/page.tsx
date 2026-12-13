
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  PlayCircle, 
  CheckCircle2, 
  Lock, 
  Clock, 
  ChevronRight, 
  Video, 
  Award,
  Send,
  Play,
  MonitorPlay,
  Calendar,
  Zap,
  Activity,
  Crown,
  Loader2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { useUser, useFirestore, useDoc, useCollection } from '@/firebase';
import { doc, updateDoc, collection } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export default function TrainingPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  
  const { data: profile, loading: profileLoading } = useDoc<any>(db && user ? doc(db, 'candidates', user.uid) : null);
  const { data: courses } = useCollection<any>(db && user ? collection(db, 'training_courses') : null);
  
  const [activeCourse, setActiveCourse] = useState<any>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => { setIsClient(true); }, []);

  useEffect(() => {
    if (courses?.length && !activeCourse) {
        setActiveCourse(courses[0]);
    }
  }, [courses, activeCourse]);

  if (!isClient || profileLoading) return <div className="flex items-center justify-center h-96"><Loader2 className="animate-spin text-blue-600 h-10 w-10" /></div>;

  const isSubscribed = profile?.subscription?.status === 'Active';

  if (!isSubscribed) {
      return (
          <div className="min-h-[80vh] flex items-center justify-center p-6">
            <Card className="max-w-2xl w-full border-none shadow-3xl rounded-[64px] p-20 text-center space-y-12 bg-white overflow-hidden relative group">
                <div className="absolute top-0 right-0 p-12 opacity-5"><Crown className="h-64 w-64 rotate-12" /></div>
                <div className="h-32 w-32 bg-[#0a0f1e] rounded-[48px] flex items-center justify-center mx-auto text-white shadow-3xl rotate-12 relative z-10 group-hover:rotate-0 transition-transform duration-700">
                    <Lock className="h-16 w-16" />
                </div>
                <div className="space-y-6 relative z-10">
                    <h2 className="text-5xl font-black text-slate-900 uppercase tracking-tighter leading-none">Curriculum Node <br/> Access Denied</h2>
                    <p className="text-slate-500 font-medium text-xl max-w-md mx-auto">
                        Premium training modules are restricted to active subscribers. Unlock elite modules to scale your earning potential.
                    </p>
                </div>
                <div className="p-10 bg-indigo-50 rounded-[40px] border-4 border-white shadow-inner flex flex-col items-center gap-6 relative z-10">
                    <Zap className="h-12 w-12 text-indigo-600 animate-pulse" />
                    <p className="text-xs font-black text-indigo-900 uppercase tracking-widest leading-tight text-center">Elite training increases <br/> <span className="text-indigo-600">Success Rate by 400%</span></p>
                    <Button asChild className="w-full h-20 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-[0.3em] rounded-3xl shadow-2xl shadow-indigo-600/30 text-lg">
                        <Link href="/candidate/pricing">Unlock Full Matrix <ChevronRight className="ml-2 h-6 w-6" /></Link>
                    </Button>
                </div>
            </Card>
          </div>
      );
  }

  const completedModules = profile?.completedModules || [];
  const currentProgress = courses?.length ? (completedModules.length / courses.length) * 100 : 0;

  const handleMarkAsComplete = async () => {
    if (!user || !db || !activeCourse) return;
    if (completedModules.includes(activeCourse.id)) return;

    const newCompleted = [...completedModules, activeCourse.id];
    updateDoc(doc(db, 'candidates', user.uid), {
      completedModules: newCompleted,
      trainingProgress: Math.round((newCompleted.length / courses.length) * 100)
    }).then(() => {
      toast({ title: "Node Synchronized!", description: "Module progress recorded in career ledger." });
    }).catch((err) => {
      console.error('Error marking training module complete:', err);
      toast({ title: "Sync Failed", description: "Could not save training progress.", variant: "destructive" });
    });
  };

  return (
    <div className="space-y-12 pb-20 max-w-7xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-3">
           <div className="flex items-center gap-3 mb-2">
              <Badge className="bg-emerald-600 text-white border-none px-4 py-1.5 rounded-full font-black text-[10px] uppercase tracking-[0.3em] shadow-xl shadow-emerald-600/20">Active Access Node</Badge>
              <Badge className="bg-indigo-600 text-white border-none px-4 py-1.5 rounded-full font-black text-[10px] uppercase tracking-[0.3em]">Elite Tier</Badge>
           </div>
           <h2 className="text-6xl font-black text-slate-900 tracking-tighter uppercase leading-[0.85]">LMS <br/> Mastery Node.</h2>
        </div>
        
        <Card className="bg-white p-8 rounded-[48px] shadow-sm border border-slate-100 flex items-center gap-8">
            <div className="text-right">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Knowledge Integration</p>
                <p className="text-3xl font-black text-blue-600 leading-none">{Math.round(currentProgress)}%</p>
            </div>
            <div className="w-40">
                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden shadow-inner">
                    <div className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-1000" style={{ width: `${currentProgress}%` }}></div>
                </div>
            </div>
        </Card>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-8 space-y-10">
           {activeCourse ? (
             <Card className="border-none shadow-3xl rounded-[64px] overflow-hidden bg-white">
                <div className="relative aspect-video bg-black group">
                   <img 
                     src={`https://img.youtube.com/vi/${activeCourse.videoUrl?.split('/').pop()}/maxresdefault.jpg`} 
                     alt="Poster" 
                     className="w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-all duration-1000"
                   />
                   <div className="absolute inset-0 flex items-center justify-center">
                      <div className="h-28 w-28 bg-white rounded-full flex items-center justify-center text-blue-600 shadow-3xl hover:scale-110 active:scale-95 transition-all cursor-pointer" onClick={() => window.open(activeCourse.videoUrl, '_blank')}>
                         <Play className="h-12 w-12 fill-blue-600 ml-1" />
                      </div>
                   </div>
                </div>
                <CardContent className="p-16 space-y-10">
                   <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
                      <div className="flex-1 space-y-4">
                         <Badge className="bg-rose-50 text-rose-600 border-none uppercase text-[9px] font-black px-3 tracking-widest">{activeCourse.category}</Badge>
                         <h3 className="text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none">{activeCourse.title}</h3>
                         <p className="text-slate-500 font-medium text-lg leading-relaxed">{activeCourse.description}</p>
                      </div>
                      <Button 
                        onClick={handleMarkAsComplete}
                        disabled={completedModules.includes(activeCourse.id)}
                        className={cn(
                            "h-20 px-12 rounded-[32px] font-black uppercase tracking-[0.2em] transition-all active:scale-95",
                            completedModules.includes(activeCourse.id) ? "bg-emerald-100 text-emerald-700" : "bg-blue-600 hover:bg-blue-700 text-white shadow-2xl shadow-blue-600/30"
                        )}
                      >
                        {completedModules.includes(activeCourse.id) ? <><CheckCircle2 className="mr-3 h-6 w-6" /> Node Synced</> : "Finalize Module"}
                      </Button>
                   </div>
                </CardContent>
             </Card>
           ) : (
               <div className="p-32 text-center text-slate-300 font-black uppercase tracking-[0.5em]">No Module Selected</div>
           )}
        </div>

        <div className="lg:col-span-4 space-y-8">
           <Card className="border-none shadow-xl rounded-[48px] overflow-hidden bg-white">
              <CardHeader className="p-10 pb-6 border-b border-slate-50 bg-slate-50/50">
                 <CardTitle className="text-sm font-black uppercase tracking-[0.4em] flex items-center gap-4 text-slate-400">
                    <MonitorPlay className="h-5 w-5 text-blue-600" /> Lesson Roadmap
                 </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                 <div className="space-y-4">
                    {courses?.map((course: any, idx: number) => {
                       const isDone = completedModules.includes(course.id);
                       const isActive = activeCourse?.id === course.id;
                       return (
                          <button
                             key={course.id}
                             onClick={() => setActiveCourse(course)}
                             className={cn(
                                "w-full text-left p-6 rounded-[32px] transition-all duration-300 flex items-center justify-between border-4",
                                isActive 
                                  ? "bg-[#0a0f1e] text-white border-[#0a0f1e] shadow-2xl scale-[1.02]" 
                                  : isDone
                                    ? "bg-emerald-50 border-emerald-50 text-emerald-700"
                                    : "bg-white border-slate-50 hover:border-indigo-100"
                             )}
                          >
                             <div className="flex items-center gap-5">
                                <div className={cn(
                                   "h-12 w-12 rounded-2xl flex items-center justify-center",
                                   isActive ? "bg-white/10" : isDone ? "bg-emerald-100" : "bg-slate-100"
                                )}>
                                   {isDone ? <CheckCircle2 className="h-6 w-6" /> : <PlayCircle className={cn("h-6 w-6", isActive ? "text-white" : "text-slate-300")} />}
                                </div>
                                <div>
                                   <p className={cn("text-[11px] font-black uppercase tracking-widest", isActive ? "text-white" : "text-slate-900")}>{course.title}</p>
                                   <p className={cn("text-[9px] font-bold uppercase mt-1", isActive ? "text-slate-400" : "text-slate-400")}>{course.category}</p>
                                </div>
                             </div>
                             <ChevronRight className={cn("h-4 w-4 opacity-50", isActive ? "text-white" : "text-slate-300")} />
                          </button>
                       );
                    })}
                 </div>
              </CardContent>
           </Card>
        </div>
      </div>
    </div>
  );
}
