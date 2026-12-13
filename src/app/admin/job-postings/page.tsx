
'use client';

import { useState, useMemo } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, doc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  Trash2, 
  Briefcase, 
  Loader2, 
  Search, 
  ArrowUpRight,
  Copy,
  CheckCircle2,
  Zap,
  Terminal
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import type { Job } from '@/lib/types';
import Link from 'next/link';

export default function JobPostingsPage() {
  const db = useFirestore();
  const { data: jobs, loading } = useCollection<Job>(
    db ? query(collection(db, 'jobs'), orderBy('createdAt', 'desc')) : null
  );
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredJobs = useMemo(() => {
    return jobs?.filter(job => 
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.companyName.toLowerCase().includes(searchTerm.toLowerCase())
    ) || [];
  }, [jobs, searchTerm]);

  const handleDeleteJob = (id: string) => {
    if (!db) return;
    deleteDoc(doc(db, 'jobs', id)).then(() => {
        toast({ title: "Node Terminated", description: "Signal permanently removed from grid.", variant: "destructive" });
    }).catch((err) => {
        console.error('Error deleting job:', err);
        toast({ title: "Signal Error", description: "Could not purge node data.", variant: "destructive" });
    });
  };

  const copyJobLink = (job: Job) => {
    const code = job.shortCode || job.id;
    const link = `${window.location.origin}/j/${code}`;
    navigator.clipboard.writeText(link)
      .then(() => {
        toast({ title: "Short Link Copied!", description: link });
      })
      .catch((err) => {
        console.error('Error copying job link:', err);
        toast({ title: "Copy Error", description: "Could not copy link.", variant: "destructive" });
      });
  };

  return (
    <div className="space-y-10 pb-20 max-w-7xl mx-auto animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
           <Badge className="bg-emerald-600 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-600/30">Master Node Archive</Badge>
           <h1 className="text-4xl lg:text-5xl font-black text-slate-900 tracking-tight uppercase leading-none">Recruitment <br/> Signals</h1>
           <p className="text-slate-500 font-medium text-sm">Manage global live opportunities and broadcast IDs.</p>
        </div>
        <div className="flex gap-4">
           <Button asChild className="h-14 px-8 rounded-2xl bg-indigo-600 hover:bg-indigo-700 shadow-xl font-black uppercase text-[10px] tracking-widest text-white transition-all active:scale-95">
              <Link href="/admin/jobs"><Plus className="mr-3 h-4 w-4" /> Post New Signal</Link>
           </Button>
        </div>
      </header>

      <Card className="border-none shadow-2xl rounded-3xl sm:rounded-[48px] overflow-hidden bg-white">
        <CardHeader className="bg-slate-50/50 p-5 sm:p-8 lg:p-10 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
           <div className="relative max-w-md w-full">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <Input 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search live signals..." 
                className="h-12 sm:h-14 pl-12 bg-white border-none rounded-2xl font-bold shadow-inner focus-visible:ring-indigo-600" 
              />
           </div>
           <div className="flex items-center gap-6">
              <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                 <Zap className="h-4 w-4 text-amber-500" /> Active Nodes: {filteredJobs.length}
              </div>
           </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table className="min-w-[720px]">
            <TableHeader className="bg-slate-50/80">
              <TableRow className="border-slate-100 hover:bg-transparent">
                <TableHead className="px-6 sm:px-10 py-5 font-black uppercase text-[10px] tracking-[0.2em] text-slate-400">Sync Inception</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-[0.2em] text-slate-400">Signal Identity</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-[0.2em] text-slate-400 text-center">Protocol Status</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-[0.2em] text-slate-400 text-right">Node Fee</TableHead>
                <TableHead className="text-right pr-6 sm:pr-10 font-black uppercase text-[10px] tracking-[0.2em] text-slate-400">Command</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                 <TableRow><TableCell colSpan={5} className="text-center py-24"><Loader2 className="animate-spin h-10 w-10 text-indigo-600 mx-auto" /></TableCell></TableRow>
              ) : filteredJobs.length === 0 ? (
                 <TableRow><TableCell colSpan={5} className="text-center py-24 font-black uppercase text-slate-300 tracking-widest">No signals detected in current grid.</TableCell></TableRow>
              ) : filteredJobs.map((job) => {
                const shortCode = job.shortCode || job.id;
                return (
                <TableRow key={job.id} className="hover:bg-slate-50/50 transition-colors border-slate-100 group">
                  <TableCell className="px-6 sm:px-10 py-6">
                     <div className="flex flex-col">
                        <span className="text-sm font-black text-slate-900">{job.createdAt ? format(new Date(job.createdAt), 'dd MMM yyyy') : 'Recently'}</span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase mt-1">{job.createdAt ? format(new Date(job.createdAt), 'hh:mm aa') : ''}</span>
                     </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-4">
                       <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-slate-900 overflow-hidden shadow-lg shrink-0 flex items-center justify-center border-2 border-slate-100">
                          {job.posterUrl ? <img src={job.posterUrl} className="h-full w-full object-cover" alt="Poster" /> : <Briefcase className="h-6 w-6 text-white" />}
                       </div>
                       <div className="min-w-0">
                          <div className="font-black text-slate-900 text-sm sm:text-base uppercase leading-tight tracking-tight">{job.title}</div>
                          <div className="text-[10px] font-bold text-indigo-600 uppercase mt-1.5 tracking-widest flex flex-wrap items-center gap-2">
                             <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> {job.companyName}</span>
                             <Link href={`/j/${shortCode}`} className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono lowercase hover:underline">
                               /j/{shortCode}
                             </Link>
                          </div>
                       </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge className="bg-emerald-50 text-emerald-600 border-none uppercase text-[8px] font-black tracking-widest px-4 py-1.5 rounded-full shadow-sm flex items-center justify-center gap-2 mx-auto w-fit">
                        <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse"></span> {job.status || 'LIVE'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-sm font-black text-slate-900">₹ {job.trainingFee || 0}</span>
                  </TableCell>
                  <TableCell className="text-right pr-6 sm:pr-10">
                     <div className="flex items-center justify-end gap-2">
                        <Button onClick={() => copyJobLink(job)} variant="ghost" size="icon" className="h-10 w-10 sm:h-12 sm:w-12 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-2xl" title="Copy Short Apply Link">
                           <Copy className="h-4 w-4 sm:h-5 sm:w-5" />
                        </Button>
                        <Button asChild variant="ghost" size="icon" className="h-10 w-10 sm:h-12 sm:w-12 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-2xl shadow-sm" title="Open Apply Form">
                            <Link href={`/j/${shortCode}`}><ArrowUpRight className="h-5 w-5 sm:h-6 sm:w-6" /></Link>
                        </Button>
                        <Button onClick={() => handleDeleteJob(job.id)} variant="ghost" size="icon" className="h-10 w-10 sm:h-12 sm:w-12 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all" title="Delete Job">
                           <Trash2 className="h-5 w-5 sm:h-6 sm:w-6" />
                        </Button>
                     </div>
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
