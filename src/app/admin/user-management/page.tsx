'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useCollection, useUser } from '@/firebase';
import { collection, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  Search, 
  ShieldCheck, 
  Trash2, 
  Edit, 
  MoreHorizontal, 
  CheckCircle2, 
  XCircle,
  Clock,
  Filter
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import type { CandidateProfile } from '@/lib/types';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function UserManagementPage() {
  const { user } = useUser();
  const db = useFirestore();
  // Only fetch collection when auth state is resolved
  const { data: candidates, loading } = useCollection<CandidateProfile>(db && user ? collection(db, 'candidates') : null);
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCandidates = candidates?.filter(c => 
    c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.candidateId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleKycStatus = (id: string, status: CandidateProfile['kycStatus']) => {
    if (!db) return;
    updateDoc(doc(db, 'candidates', id), { kycStatus: status })
      .then(() => {
        toast({ title: "Updated", description: `User status marked as ${status}` });
      })
      .catch((err) => {
        console.error('Error updating user KYC status:', err);
        toast({ title: "Error", description: "Failed to update KYC status.", variant: "destructive" });
      });
  };

  return (
    <div className="space-y-8 pb-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
           <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight uppercase">Candidate Directory</h2>
           <p className="text-slate-500 font-medium text-sm">Manage all business partners and track their verification status.</p>
        </div>
        <div className="flex items-center gap-3">
           <Button variant="outline" className="h-12 px-6 rounded-2xl font-black uppercase text-[10px] tracking-widest border-2">
              <Filter className="mr-2 h-4 w-4" /> Filter Status
           </Button>
           <Button className="h-12 px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 shadow-xl shadow-blue-600/20 font-black uppercase text-[10px] tracking-widest text-white">
              Export User List
           </Button>
        </div>
      </header>

      <Card className="border-none shadow-sm rounded-[40px] overflow-hidden bg-white dark:bg-slate-900">
        <CardHeader className="p-8 pb-4 border-b border-slate-50 dark:border-slate-800">
           <div className="relative max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <Input 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by ID, Name or Email..." 
                className="h-14 pl-12 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold focus-visible:ring-blue-600" 
              />
           </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/50 dark:bg-slate-800/50">
              <TableRow className="border-slate-100 dark:border-slate-800 hover:bg-transparent">
                <TableHead className="px-8 font-black uppercase text-[10px] tracking-widest py-6">Partner Info</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-widest">Candidate ID</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-widest">KYC Status</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-widest text-center">Earnings</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-widest text-right pr-8">Control</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                 <TableRow><TableCell colSpan={5} className="text-center py-20 text-slate-400 font-black uppercase text-xs animate-pulse">Loading Partners...</TableCell></TableRow>
              ) : filteredCandidates?.length === 0 ? (
                 <TableRow><TableCell colSpan={5} className="text-center py-20 text-slate-400 font-black uppercase text-xs">No partners found.</TableCell></TableRow>
              ) : filteredCandidates?.map((candidate) => (
                <TableRow key={candidate.uid} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors border-slate-100 dark:border-slate-800">
                  <TableCell className="px-8 py-6">
                    <div className="flex items-center gap-4">
                       <Avatar className="h-12 w-12 border-2 border-slate-50 dark:border-slate-700">
                          <AvatarImage src={`https://picsum.photos/seed/${candidate.uid}/100/100`} />
                          <AvatarFallback className="font-black text-slate-400">RK</AvatarFallback>
                       </Avatar>
                       <div>
                          <div className="font-black text-slate-900 dark:text-white leading-none mb-1">{candidate.name || 'Anonymous User'}</div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{candidate.email || 'No email provided'}</div>
                       </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-black text-blue-600 text-xs tracking-widest">{candidate.candidateId}</span>
                  </TableCell>
                  <TableCell>
                    <Badge className={cn(
                      "border-none uppercase text-[9px] font-black tracking-widest px-3 py-1",
                      candidate.kycStatus === 'Verified' ? "bg-emerald-100 text-emerald-700" :
                      candidate.kycStatus === 'Pending' ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-500"
                    )}>
                      {candidate.kycStatus === 'Verified' ? <CheckCircle2 className="h-2 w-2 mr-1 inline" /> : <Clock className="h-2 w-2 mr-1 inline" />}
                      {candidate.kycStatus}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="font-black text-slate-900 dark:text-white">₹ {candidate.walletBalance?.toLocaleString() || '0'}</div>
                    <div className="text-[9px] font-bold text-emerald-500 uppercase tracking-tight">Available</div>
                  </TableCell>
                  <TableCell className="text-right pr-8">
                     <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                           <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-xl">
                              <MoreHorizontal className="h-5 w-5" />
                           </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 rounded-2xl p-2 border-slate-100 dark:border-slate-800 shadow-2xl">
                           <DropdownMenuLabel className="text-[9px] font-black uppercase text-slate-400 tracking-widest px-2">Verification Actions</DropdownMenuLabel>
                           <DropdownMenuSeparator />
                           <DropdownMenuItem onClick={() => handleKycStatus(candidate.uid, 'Verified')} className="font-bold text-xs uppercase cursor-pointer rounded-xl text-emerald-600">
                              <CheckCircle2 className="mr-2 h-4 w-4" /> Approve KYC
                           </DropdownMenuItem>
                           <DropdownMenuItem onClick={() => handleKycStatus(candidate.uid, 'Pending')} className="font-bold text-xs uppercase cursor-pointer rounded-xl text-amber-600">
                              <Clock className="mr-2 h-4 w-4" /> Reset to Pending
                           </DropdownMenuItem>
                           <DropdownMenuSeparator />
                           <DropdownMenuItem className="font-bold text-xs uppercase cursor-pointer rounded-xl text-blue-600">
                              <ShieldCheck className="mr-2 h-4 w-4" /> View Documents
                           </DropdownMenuItem>
                           <DropdownMenuItem className="font-bold text-xs uppercase cursor-pointer rounded-xl text-red-600">
                              <XCircle className="mr-2 h-4 w-4" /> Block Partner
                           </DropdownMenuItem>
                        </DropdownMenuContent>
                     </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}