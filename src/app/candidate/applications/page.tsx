
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Briefcase, 
  Search, 
  Filter, 
  ExternalLink, 
  Clock, 
  CheckCircle2, 
  XCircle,
  AlertCircle
} from 'lucide-react';
import { Input } from '@/components/ui/input';

const applications = [
  { id: '1', role: 'Data Entry Specialist', vendor: 'R.K. Solutions', date: '21 Oct 2025', status: 'Pending', type: 'Work from Home', pay: '₹ 650/day' },
  { id: '2', role: 'Customer Support', vendor: 'Global Connect', date: '18 Oct 2025', status: 'Approved', type: 'Voice Process', pay: '₹ 800/day' },
  { id: '3', role: 'Sales Executive', vendor: 'Vision Enterprise', date: '15 Oct 2025', status: 'In Review', type: 'Field Work', pay: '₹ 1,200/day' },
  { id: '4', role: 'Form Processing', vendor: 'Direct Data', date: '10 Oct 2025', status: 'Completed', type: 'Online Task', pay: '₹ 450/day' },
];

export default function MyApplicationsPage() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved': return 'bg-emerald-100 text-emerald-700';
      case 'Pending': return 'bg-amber-100 text-amber-700';
      case 'In Review': return 'bg-blue-100 text-blue-700';
      case 'Completed': return 'bg-purple-100 text-purple-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Approved': return <CheckCircle2 className="h-3 w-3 mr-1" />;
      case 'Pending': return <Clock className="h-3 w-3 mr-1" />;
      case 'In Review': return <Search className="h-3 w-3 mr-1" />;
      case 'Completed': return <CheckCircle2 className="h-3 w-3 mr-1" />;
      default: return <AlertCircle className="h-3 w-3 mr-1" />;
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
           <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">My Applications</h2>
           <p className="text-slate-500 font-medium text-sm">Track the status of your submitted quotations and job roles.</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 font-black uppercase text-[10px] tracking-widest rounded-xl h-10 px-6">
           <Briefcase className="mr-2 h-4 w-4" /> Browse More Jobs
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-6">
         <Card className="border-none shadow-sm rounded-[32px] overflow-hidden">
            <CardHeader className="bg-white border-b border-slate-50 p-8">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                     <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                     <Input placeholder="Search applications..." className="pl-10 h-10 bg-slate-50 border-none rounded-xl" />
                  </div>
                  <div className="flex items-center gap-2">
                     <Button variant="outline" size="sm" className="rounded-xl font-bold text-[10px] uppercase h-10 border-2">
                        <Filter className="mr-2 h-3.5 w-3.5" /> Filter
                     </Button>
                  </div>
               </div>
            </CardHeader>
            <CardContent className="p-0">
               <Table>
                  <TableHeader className="bg-slate-50/50">
                     <TableRow className="hover:bg-transparent border-slate-100">
                        <TableHead className="px-8 py-5 text-[10px] font-black uppercase text-slate-400 tracking-widest">Job Role</TableHead>
                        <TableHead className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Vendor</TableHead>
                        <TableHead className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Date Applied</TableHead>
                        <TableHead className="text-[10px] font-black uppercase text-slate-400 tracking-widest text-center">Status</TableHead>
                        <TableHead className="text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Quote</TableHead>
                        <TableHead className="text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Actions</TableHead>
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {applications.map((app) => (
                        <TableRow key={app.id} className="hover:bg-slate-50/50 transition-colors border-slate-100">
                           <TableCell className="px-8 py-6">
                              <div className="flex flex-col">
                                 <span className="text-sm font-black text-slate-900">{app.role}</span>
                                 <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight mt-0.5">{app.type}</span>
                              </div>
                           </TableCell>
                           <TableCell>
                              <span className="text-xs font-bold text-slate-600">{app.vendor}</span>
                           </TableCell>
                           <TableCell>
                              <span className="text-xs font-medium text-slate-500">{app.date}</span>
                           </TableCell>
                           <TableCell className="text-center">
                              <Badge className={`rounded-full px-3 py-1 font-black text-[9px] uppercase tracking-widest border-none ${getStatusColor(app.status)}`}>
                                 <span className="flex items-center">
                                    {getStatusIcon(app.status)}
                                    {app.status}
                                 </span>
                              </Badge>
                           </TableCell>
                           <TableCell className="text-right">
                              <span className="text-sm font-black text-emerald-600">{app.pay}</span>
                           </TableCell>
                           <TableCell className="text-right pr-8">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                                 <ExternalLink className="h-4 w-4" />
                              </Button>
                           </TableCell>
                        </TableRow>
                     ))}
                  </TableBody>
               </Table>
            </CardContent>
         </Card>

         <div className="flex items-center justify-center gap-4 p-8 bg-blue-600 rounded-[32px] text-white shadow-xl shadow-blue-600/20">
            <div className="bg-white/20 p-3 rounded-2xl">
               <AlertCircle className="h-6 w-6" />
            </div>
            <div>
               <h4 className="font-black text-sm uppercase tracking-tight">Need help with an application?</h4>
               <p className="text-[11px] font-bold opacity-80 mt-1">If your application is pending for more than 48 hours, contact the admin support team.</p>
            </div>
            <Button className="ml-auto bg-white text-blue-600 hover:bg-blue-50 font-black uppercase text-[10px] tracking-widest rounded-xl h-10">Contact Support</Button>
         </div>
      </div>
    </div>
  );
}
