
'use client';

import { ReactNode, useState, useEffect, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  LayoutGrid, 
  BadgeCheck, 
  TrendingUp, 
  Store, 
  ShieldCheck, 
  Gift, 
  Wallet, 
  IndianRupee, 
  History, 
  PlaySquare, 
  Bell, 
  Lock, 
  FileText, 
  Shield, 
  Headphones, 
  RotateCcw,
  X,
  Menu,
  Gem,
  Search,
  LogOut,
  Plus,
  MonitorPlay,
  Inbox,
  Target,
  Zap,
  Settings,
  CreditCard,
  Briefcase,
  User as UserIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useUser, useFirestore, useDoc, useCollection } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { useVendorAuth } from '@/hooks/useVendorAuth';

interface DashboardShellProps {
  children: ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const pathname = usePathname();
  const { user } = useUser();
  const db = useFirestore();
  const { currentUser, logout } = useVendorAuth();
  const router = useRouter();
  
  const profileRef = useMemo(() => (db && user ? doc(db, 'candidates', user.uid) : null), [db, user]);
  const { data: profile } = useDoc<any>(profileRef);

  const alertsQuery = useMemo(() => (db && user ? query(collection(db, 'notifications'), where('userId', '==', user.uid)) : null), [db, user]);
  const { data: alerts } = useCollection<any>(alertsQuery);
  const unreadAlertsCount = useMemo(() => alerts?.filter((a: any) => a.unread).length || 0, [alerts]);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isPublicRoute = ['/apply', '/j', '/login', '/signup', '/terms', '/privacy', '/returns'].some(p => pathname.startsWith(p)) || pathname === '/';
  
  if (!isMounted) return (
      <div className="min-h-[100dvh] bg-[#060911] flex flex-col items-center justify-center gap-6 px-4">
          <Gem className="w-12 h-12 text-blue-600 animate-spin" />
          <p className="text-[10px] font-black uppercase tracking-[0.5em] text-slate-400 animate-pulse text-center">Loading JobConnect Pro...</p>
      </div>
  );
  if (isPublicRoute) return <main className="min-h-[100dvh] w-full overflow-x-hidden bg-white">{children}</main>;

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  const isAdmin = pathname.startsWith('/admin') || (currentUser?.role === 'admin' && !pathname.startsWith('/candidate'));
  const isGuest = Boolean(currentUser?.isGuest);

  const adminNavItems = [
    { href: '/admin/dashboard', label: 'ANALYTICS & AGENTS', icon: LayoutGrid },
    { type: 'separator', label: 'JOB SYSTEM • जॉब और ट्रेनिंग' },
    { href: '/admin/jobs', label: 'POST NEW JOB', icon: Plus },
    { href: '/admin/job-postings', label: 'JOB ARCHIVE', icon: Briefcase },
    { href: '/admin/job-applications', label: 'APPLICATIONS & TRAINING', icon: Inbox },
    { href: '/admin/training-management', label: 'TRAINING VIDEO', icon: MonitorPlay },
    { href: '/admin/multi-project', label: 'API NODES', icon: Target },
    { type: 'separator', label: 'FINANCE • पेमेंट और विड्रॉल' },
    { href: '/admin/gateways', label: 'GATEWAYS & PAYOUTS', icon: Zap },
    { href: '/admin/subscription-plans', label: 'TIERS & COMMISSIONS', icon: CreditCard },
    { type: 'separator', label: 'SYSTEM' },
    { href: '/admin/settings', label: 'GLOBAL SETTINGS', icon: Settings },
  ];

  const candidateNavItems = [
    { href: '/candidate/dashboard', label: 'MY HUB', icon: LayoutGrid },
    { href: '/candidate/id-card', label: 'PROFESSIONAL ID', icon: BadgeCheck },
    { href: '/candidate/performance', label: 'MY PERFORMANCE', icon: TrendingUp },
    { type: 'separator', label: 'VENDORS & TASKS' },
    { href: '/candidate/vendors', label: 'MY VENDORS', icon: Store },
    { href: '/candidate/kyc', label: 'VENDOR VERIFICATION', icon: ShieldCheck },
    { href: '/candidate/wallet', label: 'MY COMMISSION', icon: Gift },
    { type: 'separator', label: 'FINANCE & WALLET' },
    { href: '/candidate/wallet_main', href_actual: '/candidate/wallet', label: 'MY WALLET', icon: Wallet },
    { href: '/candidate/withdraw', label: 'WITHDRAW MONEY', icon: IndianRupee },
    { href: '/candidate/earnings', label: 'WITHDRAWAL HISTORY', icon: History },
    { type: 'separator', label: 'LEARNING & VAULT' },
    { href: '/candidate/training', label: 'TRAINING CENTER', icon: PlaySquare },
    { href: '/candidate/notifications', label: 'NOTIFICATIONS', icon: Bell, badge: unreadAlertsCount ? String(unreadAlertsCount) : '' },
    { href: '/candidate/vault', label: 'AUDIT VAULT', icon: Lock },
    { type: 'separator', label: 'LEGAL & SUPPORT' },
    { href: '/help-center', label: 'SUPPORT CENTER', icon: Headphones },
    { type: 'separator', label: 'PORTAL SWITCH' },
    { href: '/admin/dashboard', label: 'RETURN TO ADMIN NODE', icon: RotateCcw },
  ];

  const currentNavItems = isAdmin ? adminNavItems : candidateNavItems;

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#F5F7FB] text-slate-900 font-sans">
      <div 
        className={cn(
          "fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[60] transition-opacity duration-300 lg:hidden",
          isSidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={closeSidebar}
      />

      <aside className={cn(
        "fixed inset-y-0 left-0 w-[290px] max-w-[86vw] h-full flex flex-col z-[70] transition-transform duration-200 ease-out border-r-2 border-slate-200 bg-gradient-to-b from-[#EBF5FF] via-[#F1F5FF] to-[#FCE7F3] p-3.5 sm:p-4 shrink-0 shadow-2xl lg:translate-x-0 lg:static lg:w-[300px]",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col flex-1 min-h-0">
          <div className="sidebar-3d-box rounded-2xl p-3.5 flex items-center justify-between mb-4 shrink-0">
            <Link href="/" onClick={closeSidebar} className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#1E1B4B] via-[#0284C7] to-[#DB2777] flex items-center justify-center shadow-lg border border-white/50 shrink-0">
                <Gem className="w-5 h-5 text-white rotate-45" />
              </div>
              <div className="leading-tight min-w-0">
                <p className="font-black text-base tracking-tight text-slate-950 uppercase truncate">JOBCONNECT</p>
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-md bg-pink-100 text-pink-700 text-[10px] font-black tracking-wider uppercase">PRO 3D HUB</span>
              </div>
            </Link>
            <button onClick={closeSidebar} aria-label="Close navigation menu" className="lg:hidden w-9 h-9 rounded-xl bg-slate-100 border border-slate-300 text-slate-900 flex items-center justify-center shrink-0 shadow-sm">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mb-4 shrink-0">
            <button
              onClick={() => { closeSidebar(); router.push('/admin/dashboard'); }}
              className={cn(
                "w-full flex flex-col items-start justify-between gap-1.5 px-3 py-2.5 rounded-2xl text-xs font-black tracking-wide uppercase cursor-pointer",
                isAdmin ? "sidebar-3d-box-active text-white" : "sidebar-3d-box text-slate-900"
              )}
            >
              <div className="w-full flex items-center justify-between">
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span className={cn("px-1.5 py-0.5 rounded-md text-[9px] font-black", isAdmin ? "bg-white/20 text-white" : "bg-indigo-100 text-indigo-800")}>HQ</span>
              </div>
              <span className="truncate w-full text-left">ADMIN HUB</span>
            </button>
            <button
              onClick={() => { closeSidebar(); router.push('/candidate/dashboard'); }}
              className={cn(
                "w-full flex flex-col items-start justify-between gap-1.5 px-3 py-2.5 rounded-2xl text-xs font-black tracking-wide uppercase cursor-pointer",
                !isAdmin ? "sidebar-3d-box-active text-white" : "sidebar-3d-box text-slate-900"
              )}
            >
              <div className="w-full flex items-center justify-between">
                <UserIcon className="w-4 h-4 shrink-0" />
                <span className={cn("px-1.5 py-0.5 rounded-md text-[9px] font-black", !isAdmin ? "bg-white/20 text-white" : "bg-sky-100 text-sky-800")}>USER</span>
              </div>
              <span className="truncate w-full text-left">AGENT VIEW</span>
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto space-y-2.5 pr-1 pb-4 scrollbar-hide">
            {currentNavItems.map((item: any, idx: number) => {
              if (item.type === 'separator') {
                return (
                  <p key={`sep-${idx}`} className="text-[11px] font-black tracking-wider text-slate-700 px-2 pt-3 pb-0.5 uppercase flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 shadow-sm shrink-0"></span>
                    <span className="truncate">{item.label}</span>
                  </p>
                );
              }
              const isActive = pathname === (item.href_actual || item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={`nav-${idx}-${item.href}`}
                  href={item.href_actual || item.href!}
                  onClick={closeSidebar}
                  className={cn(
                    "w-full flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-2xl text-xs font-black tracking-wide uppercase",
                    isActive
                      ? "sidebar-3d-box-active text-white"
                      : "sidebar-3d-box text-slate-900"
                  )}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className={cn(
                        "w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm",
                        isActive
                          ? "bg-white/20 text-white border border-white/30"
                          : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                      )}
                    >
                      <Icon className="w-4 h-4 stroke-[2.5]" />
                    </span>
                    <span className="truncate font-black">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className={cn(
                      "px-2 py-0.5 rounded-lg text-[10px] font-black shrink-0",
                      isActive ? "bg-white text-indigo-700" : "bg-rose-600 text-white"
                    )}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-3 border-t-2 border-white/80 shrink-0">
          <div className="sidebar-3d-box rounded-2xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white text-xs font-black flex items-center justify-center shrink-0 shadow-md">
              {(profile?.name || currentUser?.ownerName || 'G')[0]}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black text-slate-950 leading-none truncate uppercase">
                {profile?.name || currentUser?.ownerName || (isAdmin ? 'ADMIN NODE' : 'GUEST USER')}
              </p>
              <p className="text-[10px] font-black text-emerald-700 mt-1 truncate uppercase">
                {isGuest ? '● GUEST MODE' : '● LIVE ACCOUNT'}
              </p>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <header className="h-16 sm:h-20 lg:h-24 px-3 sm:px-6 lg:px-10 flex items-center justify-between gap-2 sticky top-0 z-50 shrink-0 bg-white/85 backdrop-blur-md border-b-2 border-sky-100 shadow-sm">
          <div className="flex items-center gap-2.5 sm:gap-4 lg:gap-8 flex-1 min-w-0 max-w-4xl">
            <Button variant="ghost" size="icon" aria-label="Open navigation menu" className="rounded-xl lg:hidden shrink-0" onClick={toggleSidebar}>
              <Menu className="h-6 w-6" />
            </Button>

            <Link href="/" className="flex items-center gap-2 lg:hidden min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#1E1B4B] via-[#0284C7] to-[#DB2777] flex items-center justify-center shrink-0">
                <Gem className="w-4 h-4 text-white rotate-45" />
              </div>
              <span className="font-black text-xs sm:text-sm tracking-tight text-[#1E1B4B] uppercase truncate">JobConnect</span>
            </Link>
            
            <div className="flex-1 hidden md:block min-w-0">
              <div className="relative group">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-[#0284C7] transition-colors" />
                <Input 
                  placeholder="Search 3D Grid Systems..." 
                  className="h-11 lg:h-14 pl-14 border-none bg-slate-100 focus-visible:bg-white text-slate-900 placeholder:text-slate-500 font-bold text-sm rounded-[28px] shadow-inner transition-all w-full max-w-lg"
                />
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
             {isGuest && (
               <span className="px-2.5 py-1 rounded-xl text-[9px] sm:text-[10px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-200 hidden sm:inline-flex">
                 Guest Mode
               </span>
             )}
             <div className="hidden md:flex items-center bg-[#EBF5FF] p-1 rounded-2xl border-2 border-sky-200 shadow-inner">
                <span className="px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-gradient-to-r from-[#0284C7] to-[#DB2777] text-white shadow-md">
                   {isAdmin ? 'ADMIN CONTROL' : 'AGENT WORKSPACE'}
                </span>
             </div>
             {currentUser ? (
               <Button onClick={logout} variant="ghost" className="h-10 sm:h-11 px-3 sm:px-5 rounded-2xl font-black uppercase text-[10px] tracking-widest text-[#DB2777] hover:bg-pink-50">
                  <LogOut className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">{isGuest ? 'Exit Guest' : 'Sign Out'}</span>
               </Button>
             ) : (
               <Button asChild className="h-10 sm:h-11 px-4 sm:px-5 rounded-2xl font-black uppercase text-[10px] tracking-widest bg-indigo-600 hover:bg-indigo-700 text-white">
                  <Link href="/login">Sign In</Link>
               </Button>
             )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5 md:p-8 lg:p-10 scrollbar-hide bg-gradient-to-br from-[#EBF5FF] via-[#F5F3FF] to-[#FCE7F3]">
            {children}
        </div>
      </main>
    </div>
  );
}
