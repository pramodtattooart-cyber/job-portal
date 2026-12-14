'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  ShieldCheck,
  Lock,
  Mail,
  KeyRound,
  UserPlus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  User,
} from 'lucide-react';
import { useVendorAuth } from '@/hooks/useVendorAuth';
import { isAdminEmail, isAdminRole } from '@/lib/rbac';
import { cn } from '@/lib/utils';

type AdminAuthTab = 'login' | 'create' | 'forgot';

export default function AdminLoginPage() {
  const { login, signup, resetPassword, logout, currentUser, loading, authError, clearAuthError } =
    useVendorAuth();
  const router = useRouter();

  const [tab, setTab] = useState<AdminAuthTab>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    clearAuthError();
    return () => clearAuthError();
  }, [clearAuthError]);

  useEffect(() => {
    if (!loading && currentUser) {
      if (isAdminRole(currentUser.role)) {
        router.replace('/admin/dashboard');
      } else {
        router.replace('/candidate/dashboard');
      }
    }
  }, [currentUser, loading, router]);

  const switchTab = (next: AdminAuthTab) => {
    setTab(next);
    setLocalError(null);
    setSuccessMsg(null);
    clearAuthError();
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMsg(null);
    clearAuthError();

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setLocalError('कृपया एडमिन ईमेल और पासवर्ड दोनों दर्ज करें।');
      return;
    }

    if (!isAdminEmail(cleanEmail)) {
      setLocalError(
        'यह ईमेल एडमिन अकाउंट के रूप में अधिकृत नहीं है। सामान्य एजेंट/वेंडर एडमिन पैनल ओपन नहीं कर सकते।'
      );
      return;
    }

    setSubmitting(true);
    const ok = await login(cleanEmail, password);
    if (ok) {
      router.replace('/admin/dashboard');
    } else {
      setSubmitting(false);
    }
  };

  const handleAdminSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMsg(null);
    clearAuthError();

    const cleanEmail = email.trim().toLowerCase();
    if (!name.trim()) {
      setLocalError('कृपया एडमिन का नाम लिखें।');
      return;
    }
    if (!isAdminEmail(cleanEmail)) {
      setLocalError(
        'केवल अधिकृत एडमिन ईमेल से ही एडमिन अकाउंट बनाया जा सकता है। एजेंट अकाउंट बनाने के लिए Sign Up पेज का उपयोग करें।'
      );
      return;
    }
    if (password.length < 6) {
      setLocalError('पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('दोनों पासवर्ड मेल नहीं खा रहे हैं।');
      return;
    }

    setSubmitting(true);
    const ok = await signup({
      ownerName: name.trim(),
      email: cleanEmail,
      password,
      phone: '',
    });
    if (ok) {
      router.replace('/admin/dashboard');
    } else {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSuccessMsg(null);
    clearAuthError();

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLocalError('कृपया सही एडमिन ईमेल पता दर्ज करें।');
      return;
    }

    setSubmitting(true);
    const ok = await resetPassword(cleanEmail);
    setSubmitting(false);
    if (ok) {
      setSuccessMsg(
        `पासवर्ड रीसेट लिंक ${cleanEmail} पर भेज दिया गया है। अपना इनबॉक्स (या स्पैम फ़ोल्डर) चेक करके नया पासवर्ड सेट करें।`
      );
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[100dvh] bg-slate-950 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-400" />
        <p className="text-xs font-black uppercase tracking-widest text-slate-400">
          Checking Admin Session...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-[#060b16] via-[#0f172a] to-[#1e1b4b] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-xl rounded-[36px] bg-white border-2 border-indigo-200 shadow-[0_12px_0_0_#1e1b4b,0_32px_60px_-15px_rgba(0,0,0,0.65)] overflow-hidden">
        <div className="bg-gradient-to-r from-[#1e1b4b] via-[#312e81] to-[#4f46e5] p-8 text-white space-y-4">
          <div className="flex items-center justify-between">
            <Badge className="bg-white/15 text-amber-300 border border-white/25 px-3.5 py-1 rounded-full font-black text-[10px] uppercase tracking-widest">
              <ShieldCheck className="h-3.5 w-3.5 mr-1.5" /> Protected Admin Gateway
            </Badge>
            <Link
              href="/"
              className="text-xs font-black uppercase text-indigo-200 hover:text-white flex items-center gap-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Home
            </Link>
          </div>
          <div>
            <h1 className="text-3xl font-black uppercase tracking-tight">Admin Panel Login</h1>
            <p className="text-xs sm:text-sm font-bold text-indigo-100 mt-1">
              बिना एडमिन ईमेल और पासवर्ड के एडमिन पैनल ओपन नहीं होगा। कोई भी एजेंट या वेंडर इसे नहीं खोल सकता।
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2">
            {(
              [
                ['login', 'Admin Login'],
                ['create', 'Create Account'],
                ['forgot', 'Forgot Password'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => switchTab(key)}
                className={cn(
                  'py-2.5 px-2 rounded-2xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer',
                  tab === key
                    ? 'bg-white text-indigo-900 shadow-lg'
                    : 'bg-white/10 text-indigo-100 hover:bg-white/20'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-7 sm:p-9 space-y-6">
          {(localError || authError) && (
            <div className="flex items-start gap-3 rounded-2xl border-2 border-rose-200 bg-rose-50 p-4 text-rose-700">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-rose-600" />
              <p className="text-xs font-black leading-relaxed">{localError || authError?.message}</p>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-emerald-600" />
              <p className="text-xs font-black leading-relaxed">{successMsg}</p>
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleAdminLogin} className="space-y-5">
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase text-slate-700">Admin Email Address *</Label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="pramodtattooart@gmail.com"
                    className="h-13 pl-11 rounded-2xl border-2 border-slate-200 font-bold"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-black uppercase text-slate-700">Admin Password *</Label>
                  <button
                    type="button"
                    onClick={() => switchTab('forgot')}
                    className="text-xs font-black text-indigo-600 hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-13 pl-11 rounded-2xl border-2 border-slate-200 font-bold"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase text-xs tracking-widest shadow-xl border-b-4 border-indigo-900"
              >
                {submitting ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <Lock className="h-4 w-4 mr-2" /> Sign In to Admin Panel
                  </>
                )}
              </Button>
            </form>
          )}

          {tab === 'create' && (
            <form onSubmit={handleAdminSignup} className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase text-slate-700">Admin Full Name *</Label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Admin Name"
                    className="h-13 pl-11 rounded-2xl border-2 border-slate-200 font-bold"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-black uppercase text-slate-700">Authorized Admin Email *</Label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="pramodtattooart@gmail.com"
                    className="h-13 pl-11 rounded-2xl border-2 border-slate-200 font-bold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase text-slate-700">Create Password *</Label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="h-13 rounded-2xl border-2 border-slate-200 font-bold"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase text-slate-700">Confirm Password *</Label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="h-13 rounded-2xl border-2 border-slate-200 font-bold"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase text-xs tracking-widest shadow-xl border-b-4 border-emerald-900"
              >
                {submitting ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 mr-2" /> Create Admin Account
                  </>
                )}
              </Button>
            </form>
          )}

          {tab === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-5">
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase text-slate-700">Registered Admin Email *</Label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="pramodtattooart@gmail.com"
                    className="h-13 pl-11 rounded-2xl border-2 border-slate-200 font-bold"
                    required
                  />
                </div>
                <p className="text-[11px] font-bold text-slate-500">
                  अगर आप पासवर्ड भूल गए हैं तो अपना ईमेल डालें — तुरंत पासवर्ड रीसेट लिंक आपके ईमेल पर आ जाएगा।
                </p>
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-14 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black uppercase text-xs tracking-widest shadow-xl border-b-4 border-amber-800"
              >
                {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Send Password Reset Link'}
              </Button>
            </form>
          )}

          {currentUser && currentUser.role !== 'admin' && (
            <div className="pt-3 border-t border-slate-100 text-center">
              <Button variant="outline" onClick={logout} className="rounded-xl font-black text-xs uppercase">
                Sign Out Current Agent Account
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
