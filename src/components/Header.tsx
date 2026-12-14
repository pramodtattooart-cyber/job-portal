'use client';

import { User, LogOut, Diamond, Shield, Settings } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { isAdminRole } from '@/lib/rbac';
import { Button } from './ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function Header() {
  const [isMounted, setIsMounted] = useState(false);
  const pathname = usePathname();
  const { currentUser, logout } = useAuth();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return (
      <header className="sticky top-0 z-50 w-full border-b bg-white dark:bg-slate-950 shadow-sm">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="bg-[#1a233a] p-1.5 rounded-lg">
              <Diamond className="h-5 w-5 text-white rotate-45" />
            </div>
            <span className="font-black text-xl text-[#1a233a] dark:text-white tracking-tighter uppercase">
              Partner Portal
            </span>
          </div>
        </div>
      </header>
    );
  }

  const isAgentRoute =
    pathname.startsWith('/candidate') || pathname.startsWith('/help-center');
  const canShowAdminLinks = isAdminRole(currentUser?.role) && !isAgentRoute;

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white dark:bg-slate-950 shadow-sm">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center space-x-2">
          <div className="bg-[#1a233a] p-1.5 rounded-lg">
            <Diamond className="h-5 w-5 text-white rotate-45" />
          </div>
          <span className="font-black text-xl text-[#1a233a] dark:text-white tracking-tighter uppercase">
            Partner Portal
          </span>
        </Link>

        <div className="flex items-center space-x-4">
          {currentUser ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="secondary"
                  size="sm"
                  className="rounded-full gap-2 border font-bold uppercase text-[10px] tracking-widest px-3"
                >
                  <User className="h-4 w-4" />
                  <span>Account</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="text-[10px] font-black uppercase text-gray-400">
                  Manage Account
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {canShowAdminLinks && (
                  <DropdownMenuItem asChild className="font-bold text-xs uppercase cursor-pointer">
                    <Link href="/admin/dashboard" className="flex items-center">
                      <Shield className="mr-2 h-3.5 w-3.5 text-blue-600" /> Admin Dashboard
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild className="font-bold text-xs uppercase cursor-pointer">
                  <Link href="/candidate/dashboard" className="flex items-center">
                    <User className="mr-2 h-3.5 w-3.5 text-emerald-600" /> Agent Dashboard
                  </Link>
                </DropdownMenuItem>
                {canShowAdminLinks && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild className="font-bold text-xs uppercase cursor-pointer">
                      <Link href="/admin/settings" className="flex items-center">
                        <Settings className="mr-2 h-3.5 w-3.5 text-indigo-600" /> Admin Settings
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={logout}
                  className="text-destructive font-bold text-xs uppercase cursor-pointer"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              asChild
              size="sm"
              className="bg-[#1a233a] hover:bg-[#252f4a] font-bold uppercase text-[10px] tracking-widest px-6 h-9"
            >
              <Link href="/login">Portal Login</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
