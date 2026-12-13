'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useUser } from '@/firebase';
import { useVendorAuth } from '@/hooks/useVendorAuth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ShieldAlert, ShieldCheck, Loader2, ArrowLeft, LogIn } from 'lucide-react';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useUser();
  const { loading: contextLoading, continueAsGuest } = useVendorAuth();
  const [hasAdminClaim, setHasAdminClaim] = useState(false);
  const [checkingClaims, setCheckingClaims] = useState(true);
  const [isSwitching, setIsSwitching] = useState(false);

  useEffect(() => {
    let active = true;
    if (authLoading) return;

    if (!user) {
      setHasAdminClaim(false);
      setCheckingClaims(false);
      return;
    }

    if (user.email === 'admin@jobconnect.pro') {
      setHasAdminClaim(true);
      setCheckingClaims(false);
      return;
    }

    setCheckingClaims(true);
    user
      .getIdTokenResult()
      .then((result) => {
        if (active) {
          setHasAdminClaim(Boolean(result.claims?.admin === true));
        }
      })
      .catch((err) => {
        console.error('Error checking admin token claims:', err);
        if (active) setHasAdminClaim(false);
      })
      .finally(() => {
        if (active) setCheckingClaims(false);
      });

    return () => {
      active = false;
    };
  }, [user, authLoading]);

  const handleSwitchToGuestAdmin = async () => {
    setIsSwitching(true);
    try {
      await continueAsGuest('admin');
    } finally {
      setIsSwitching(false);
    }
  };

  if (authLoading || contextLoading || checkingClaims) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
        <p className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400">
          Verifying Admin Authorization...
        </p>
      </div>
    );
  }

  const isAuthorizedAdmin = Boolean(user && (user.email === 'admin@jobconnect.pro' || hasAdminClaim));

  if (!isAuthorizedAdmin) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4">
        <Card className="border-none shadow-2xl rounded-[40px] bg-white overflow-hidden">
          <CardHeader className="p-10 bg-slate-900 text-white text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center mx-auto">
              <ShieldAlert className="h-8 w-8 text-amber-400" />
            </div>
            <CardTitle className="text-2xl font-black uppercase tracking-tight">
              Admin Access Required
            </CardTitle>
            <CardDescription className="text-slate-300 font-medium">
              {user
                ? `You are currently signed in as ${user.email || 'a candidate account'}, which does not have Admin permissions.`
                : 'Please sign in with an Admin account or enter Guest Admin mode to inspect the Admin Hub.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-8 space-y-4">
            <Button
              onClick={handleSwitchToGuestAdmin}
              disabled={isSwitching}
              className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-xs tracking-widest shadow-lg"
            >
              {isSwitching ? (
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
              ) : (
                <ShieldCheck className="h-5 w-5 mr-2" />
              )}
              Switch to Guest Admin
            </Button>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-2xl border-2 font-black uppercase text-[10px] tracking-widest"
              >
                <Link href="/candidate/dashboard">
                  <ArrowLeft className="h-4 w-4 mr-2" /> Candidate Hub
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-2xl border-2 font-black uppercase text-[10px] tracking-widest"
              >
                <Link href="/login">
                  <LogIn className="h-4 w-4 mr-2" /> Admin Sign In
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
