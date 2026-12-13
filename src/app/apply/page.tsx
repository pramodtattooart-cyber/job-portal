'use client';

import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useFirestore, useDoc, useCollection } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Briefcase, 
  MapPin, 
  IndianRupee, 
  ShieldCheck, 
  Clock, 
  GraduationCap, 
  Zap, 
  ChevronRight, 
  Diamond,
  ArrowLeft,
  Share2,
  Video,
  MonitorPlay,
  Award,
  Users
} from 'lucide-react';
import type { Job } from '@/lib/types';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import Link from 'next/link';

function JobDetailsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const jobId = searchParams.get('jobId');
  const db = useFirestore();
  
  const { data: job, loading } = useDoc<Job>(db && jobId ? doc(db, 'jobs', jobId) : null);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50"><Zap className="animate-pulse h-12 w-12 text-blue-600" /></div>;

  if (!job || job.status !== 'Published') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <Card className="max-w-md w-full p-12 text-center rounded-[48px] shadow-2xl border-none">
          <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Signal Lost</h2>
          <p className="text-slate-500 mt-4 font-medium leading-relaxed">The recruitment node you are looking for has been terminated or expired.</p>
          <Button onClick={() => router.push('/')} className="w-full mt-10 h-14 bg-blue-600 rounded-2xl font-black uppercase text-xs">Return to Home</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-white">
      {/* Dynamic Landing Page */}
      <section className="relative w-full min-h-[340px] sm:min-h-[420px] lg:min-h-[480px] bg-[#0a0f1e] overflow-hidden flex items-end">
        {job.bannerUrl || job.posterUrl ? (
          <Image src={job.bannerUrl || job.posterUrl || ''} alt="Banner" fill className="object-cover opacity-60" unoptimized />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 to-black opacity-80" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent" />
        <div className="relative z-10 w-full p-5 sm:p-10 lg:p-16">
          <div className="max-w-6xl mx-auto w-full space-y-4 sm:space-y-6">
             <div className="flex flex-wrap items-center gap-3 sm:gap-4">
               {job.logoUrl && <Image src={job.logoUrl} alt="Logo" width={64} height={64} className="rounded-2xl border-2 border-white shadow-2xl bg-white" unoptimized />}
               <Badge className="bg-indigo-600 text-white border-none font-black px-4 py-1 rounded-full uppercase text-[10px] tracking-widest shadow-xl">LIVE OPPORTUNITY</Badge>
             </div>
             <h1 className="text-3xl sm:text-5xl lg:text-7xl font-black text-white tracking-tighter uppercase leading-[0.95] drop-shadow-2xl">{job.title}</h1>
             <div className="flex flex-wrap gap-4 sm:gap-8">
               <HeroStat icon={MapPin} label="Deployment" val={job.location} />
               <HeroStat icon={IndianRupee} label="Earning Matrix" val={`₹ ${job.salaryMin?.toLocaleString()} - ${job.salaryMax?.toLocaleString()}`} />
               <HeroStat icon={Briefcase} label="Post Nature" val={job.jobType} />
             </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto p-4 sm:p-8 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 lg:gap-16">
        <div className="lg:col-span-8 space-y-10 sm:space-y-16">
          <div className="space-y-5">
            <SectionHeader title="Operational Summary" sub="Mission Objectives" />
            <p className="text-base sm:text-xl lg:text-2xl text-slate-600 font-medium leading-relaxed italic border-l-4 sm:border-l-8 border-indigo-600 pl-5 sm:pl-8">&quot;{job.description}&quot;</p>
          </div>

          <div className="space-y-6">
            <SectionHeader title="Responsibilities" sub="Action Matrix" />
            <div className="grid gap-3 sm:gap-4">
              {job.responsibilities?.split('\n').map((r, i) => (
                <div key={i} className="flex gap-4 items-start p-4 sm:p-6 bg-slate-50 rounded-2xl sm:rounded-3xl border-2 sm:border-4 border-white shadow-inner group hover:bg-indigo-50 transition-all">
                  <div className="h-3 w-3 rounded-full bg-indigo-600 mt-2 shrink-0 group-hover:scale-125 transition-transform" />
                  <p className="text-sm sm:text-lg font-bold text-slate-700">{r}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <SectionHeader title="Salary & Yield" sub="Earnings Node" />
            <div className="p-6 sm:p-10 bg-[#0a0f1e] text-white rounded-3xl sm:rounded-[48px] shadow-3xl relative overflow-hidden group">
               <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-10">
                  <YieldBox label="Net Yield" val={`₹ ${job.salaryMax?.toLocaleString()}`} sub="Max Potential" />
                  <YieldBox label="Earning Model" val={job.earningsType} sub="Commission Structure" />
                  <YieldBox label="Cycle" val={job.salaryPeriod} sub="Payout Interval" />
                  <YieldBox label="Training Node" val={job.trainingFee > 0 ? `₹ ${job.trainingFee}` : 'FREE ACCESS'} sub="Integration Fee" />
               </div>
               <Diamond className="absolute -right-20 -bottom-20 h-64 w-64 opacity-5 rotate-12 transition-transform group-hover:scale-110 duration-1000" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-8">
          <Card className="border-none shadow-2xl rounded-3xl sm:rounded-[48px] bg-slate-50 p-6 sm:p-8 lg:p-10 space-y-8 lg:sticky lg:top-8">
            <div className="space-y-5">
              <Badge className="bg-indigo-600/10 text-indigo-600 font-black uppercase text-[9px] px-3 py-1 rounded-full border-none">Node Summary</Badge>
              <div className="space-y-5">
                <SideStat icon={GraduationCap} label="Qualification" val={job.qualification} />
                <SideStat icon={Award} label="Experience" val={job.experience} />
                <SideStat icon={Users} label="Vacancies" val={String(job.vacancies || 0)} />
                <SideStat icon={Clock} label="Window" val={job.workingHours || 'Flexible'} />
              </div>
            </div>

            <Button asChild className="w-full h-16 sm:h-20 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-base sm:text-xl rounded-2xl sm:rounded-[32px] shadow-2xl shadow-indigo-600/30 active:scale-95 transition-all">
              <Link href={`/apply/form?jobId=${job.id}`}>Apply Now <ChevronRight className="ml-2 h-6 w-6 sm:h-8 sm:w-8" /></Link>
            </Button>

            <div className="text-center">
              <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.5em]">Identity Secured node</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function HeroStat({ icon: Icon, label, val }: any) {
  return (
    <div className="space-y-1">
      <p className="text-[10px] font-black uppercase tracking-widest text-indigo-200 drop-shadow-md">{label}</p>
      <p className="text-base sm:text-xl font-black text-white uppercase flex items-center gap-2 tracking-tight">
        <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-indigo-300 shrink-0" /> {val}
      </p>
    </div>
  );
}

function SectionHeader({ title, sub }: any) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div className="h-1.5 w-10 bg-indigo-600 rounded-full" />
        <p className="text-[10px] font-black uppercase tracking-[0.4em] text-indigo-600">{sub}</p>
      </div>
      <h3 className="text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none">{title}</h3>
    </div>
  );
}

function SideStat({ icon: Icon, label, val }: any) {
  return (
    <div className="flex items-center gap-5">
      <div className="h-12 w-12 rounded-2xl bg-white flex items-center justify-center text-indigo-600 shadow-sm border-2 border-slate-100"><Icon className="h-6 w-6" /></div>
      <div>
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
        <p className="text-sm font-black text-slate-900 uppercase">{val}</p>
      </div>
    </div>
  );
}

function YieldBox({ label, val, sub }: any) {
  return (
    <div className="space-y-1">
      <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{label}</p>
      <p className="text-3xl font-black tracking-tight">{val}</p>
      <p className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest">{sub}</p>
    </div>
  );
}

export default function JobDetailsPage() {
  return <Suspense><JobDetailsContent /></Suspense>;
}
