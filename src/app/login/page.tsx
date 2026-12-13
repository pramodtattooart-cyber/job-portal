
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LogIn, Mail, KeyRound, Diamond, Globe, Loader2, ShieldCheck, AlertCircle, UserPlus, Copy, Beaker, Zap, Users, Shield } from 'lucide-react';
import Link from 'next/link';
import { useVendorAuth } from '@/hooks/useVendorAuth';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const loginSchema = z.object({
  role: z.enum(['admin', 'candidate']).default('candidate'),
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const GoogleIcon = () => (
  <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
    <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
  </svg>
);

function LoginContent() {
  const { login, signInWithGoogle, continueAsGuest, resetPassword, currentUser, loading, domainError, authError, clearAuthError } = useVendorAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [guestLoadingRole, setGuestLoadingRole] = useState<'candidate' | 'admin' | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    clearAuthError();
    return () => clearAuthError();
  }, [clearAuthError]);

  useEffect(() => {
    if (!loading && currentUser) {
      const dest = currentUser.role === 'admin' ? '/admin/dashboard' : '/candidate/dashboard';
      router.push(dest);
    }
  }, [currentUser, loading, router]);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { role: 'candidate', email: searchParams.get('email') || '', password: '' },
  });

  useEffect(() => {
    const emailParam = searchParams.get('email');
    if (emailParam) {
      form.setValue('email', emailParam);
    }
  }, [searchParams, form]);

  const selectedRole = form.watch('role');

  const onSubmit = async (data: LoginFormValues) => {
    clearAuthError();
    setIsSubmitting(true);
    const success = await login(data.email, data.password);
    if (!success) {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    const success = await signInWithGoogle();
    if (!success) {
      setIsGoogleLoading(false);
    }
  };

  const handleGuestLogin = async (role: 'candidate' | 'admin') => {
    setGuestLoadingRole(role);
    const success = await continueAsGuest(role);
    if (!success) {
      setGuestLoadingRole(null);
    }
  };

  const handleForgotPassword = async () => {
    const email = form.getValues('email');
    setIsResetting(true);
    await resetPassword(email);
    setIsResetting(false);
  };

  const handleDemoLogin = (role: 'admin' | 'candidate') => {
      const email = role === 'admin' ? 'admin@jobconnect.pro' : 'candidate@jobconnect.pro';
      const password = 'password123';
      form.setValue('role', role);
      form.setValue('email', email);
      form.setValue('password', password);
      toast({ title: "Demo Credentials Loaded", description: `Pre-filled ${role} email and password.` });
  };

  const isBusy = isSubmitting || isGoogleLoading || guestLoadingRole !== null;
  
  if (loading || currentUser) {
    return (
        <div className="flex flex-col justify-center items-center h-screen bg-slate-50 dark:bg-[#020617] gap-4">
            <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
            <p className="font-black uppercase text-[10px] tracking-[0.4em] text-slate-400 animate-pulse">Synchronizing Security Tokens...</p>
        </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-[#020617] p-4 lg:p-8">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 bg-white dark:bg-slate-900 shadow-4xl rounded-[40px] lg:rounded-[64px] overflow-hidden border-none animate-in fade-in zoom-in-95 duration-700">
        
        {/* Left Side: Brand Visual */}
        <div className="hidden lg:flex flex-col justify-between p-16 bg-[#0a0f1e] text-white relative overflow-hidden group">
            <div className="relative z-10 space-y-6">
                <div className="bg-blue-600 p-4 rounded-2xl w-fit shadow-2xl rotate-12 group-hover:rotate-0 transition-transform duration-700">
                    <Diamond className="h-10 w-10 text-white" />
                </div>
                <h2 className="text-6xl font-black uppercase tracking-tighter leading-[0.85]">Access <br/> Control.</h2>
                <p className="text-slate-400 font-medium text-lg max-w-sm">Connect to the global recruitment matrix and scale your workforce earning node.</p>
            </div>
            
            <div className="relative z-10 p-8 bg-white/5 rounded-3xl border border-white/10 space-y-6">
                <div className="flex items-center gap-3">
                   <Beaker className="h-5 w-5 text-indigo-400" />
                   <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-300">Prototype Quick Access</h4>
                </div>
                <div className="grid grid-cols-2 gap-4">
                   <Button onClick={() => handleDemoLogin('admin')} variant="ghost" className="h-12 bg-white/10 hover:bg-white/20 text-white border-none rounded-xl font-black uppercase text-[8px] tracking-widest gap-2">
                      <Zap className="h-3 w-3 text-amber-400" /> Admin Node
                   </Button>
                   <Button onClick={() => handleDemoLogin('candidate')} variant="ghost" className="h-12 bg-white/10 hover:bg-white/20 text-white border-none rounded-xl font-black uppercase text-[8px] tracking-widest gap-2">
                      <Zap className="h-3 w-3 text-emerald-400" /> User Node
                   </Button>
                </div>
            </div>

            <div className="relative z-10 space-y-4">
                <div className="flex items-center gap-3 text-emerald-500 bg-emerald-500/10 w-fit px-4 py-2 rounded-full border border-emerald-500/20">
                    <ShieldCheck className="h-4 w-4" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Protocol v4.0.2 Stable</span>
                </div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">© 2025 JOB CONNECT PRO</p>
            </div>
            
            <Diamond className="absolute -right-20 -bottom-20 h-96 w-96 opacity-5 rotate-45 group-hover:scale-110 transition-transform duration-1000" />
        </div>

        {/* Right Side: Login Form */}
        <div className="p-8 lg:p-16 space-y-8 lg:space-y-10 overflow-y-auto max-h-[90vh] scrollbar-hide">
            
            <div className="text-center lg:text-left space-y-2">
              <h3 className="text-3xl lg:text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">Initialize <br className="hidden lg:block"/> Entry Signal</h3>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Partner Authentication Hub</p>
            </div>

            {authError && (
              <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
                <p className="text-xs font-bold leading-relaxed">{authError.message}</p>
              </div>
            )}

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* ROLE SWITCHER */}
                <div className="grid grid-cols-2 gap-4 p-1.5 bg-slate-50 dark:bg-slate-800 rounded-2xl border-2 border-slate-100 dark:border-slate-700">
                    <button 
                        type="button" 
                        onClick={() => form.setValue('role', 'candidate')}
                        className={cn(
                            "h-12 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all flex items-center justify-center gap-2",
                            selectedRole === 'candidate' ? "bg-white dark:bg-slate-700 text-indigo-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
                        )}
                    >
                        <Users className="h-3.5 w-3.5" /> Candidate
                    </button>
                    <button 
                        type="button" 
                        onClick={() => form.setValue('role', 'admin')}
                        className={cn(
                            "h-12 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all flex items-center justify-center gap-2",
                            selectedRole === 'admin' ? "bg-white dark:bg-slate-700 text-indigo-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
                        )}
                    >
                        <Shield className="h-3.5 w-3.5" /> Partner
                    </button>
                </div>

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-2">Digital Signal (Email)</FormLabel>
                      <FormControl>
                        <div className="relative group">
                          <Mail className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-600 transition-colors" />
                          <Input placeholder="name@domain.com" {...field} className="pl-14 h-16 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-black text-sm shadow-inner" />
                        </div>
                      </FormControl>
                      <FormMessage className="text-[9px] font-bold uppercase ml-2" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center justify-between px-2">
                        <FormLabel className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Secure Key (Password)</FormLabel>
                        <button
                          type="button"
                          onClick={handleForgotPassword}
                          disabled={isResetting || isBusy}
                          className="text-[10px] font-black uppercase tracking-wider text-blue-600 hover:underline disabled:opacity-50"
                        >
                          {isResetting ? 'Sending...' : 'Forgot Password?'}
                        </button>
                      </div>
                      <FormControl>
                        <div className="relative group">
                          <KeyRound className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-600 transition-colors" />
                          <Input type="password" placeholder="••••••••" {...field} className="pl-14 h-16 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-black text-sm shadow-inner" />
                        </div>
                      </FormControl>
                      <FormMessage className="text-[9px] font-bold uppercase ml-2" />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full bg-slate-900 dark:bg-blue-600 hover:bg-black dark:hover:bg-blue-700 h-16 lg:h-18 font-black uppercase text-sm lg:text-base tracking-[0.25em] shadow-2xl rounded-2xl active:scale-95 transition-all" disabled={isBusy}>
                  {isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : "Sign In"}
                </Button>
              </form>
            </Form>

            <div className="space-y-3 rounded-3xl border-2 border-indigo-100 bg-indigo-50/50 dark:bg-slate-800/60 dark:border-slate-700 p-4">
              <div className="flex items-center justify-between px-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-indigo-700 dark:text-indigo-300">Instant Guest Access (No Signup Needed)</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Button
                  type="button"
                  onClick={() => handleGuestLogin('candidate')}
                  disabled={isBusy}
                  className="h-12 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black uppercase text-[10px] tracking-widest gap-2 shadow-md"
                >
                  {guestLoadingRole === 'candidate' ? <Loader2 className="animate-spin h-4 w-4" /> : <><Users className="h-4 w-4" /> Guest Candidate</>}
                </Button>
                <Button
                  type="button"
                  onClick={() => handleGuestLogin('admin')}
                  disabled={isBusy}
                  variant="outline"
                  className="h-12 bg-white dark:bg-slate-900 border-2 border-indigo-200 hover:bg-indigo-50 text-indigo-700 dark:text-indigo-300 rounded-xl font-black uppercase text-[10px] tracking-widest gap-2"
                >
                  {guestLoadingRole === 'admin' ? <Loader2 className="animate-spin h-4 w-4" /> : <><Shield className="h-4 w-4" /> Guest Admin</>}
                </Button>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <Separator className="w-full bg-slate-100 dark:bg-slate-800" />
              </div>
              <div className="relative flex justify-center text-[10px] font-black uppercase">
                <span className="bg-white dark:bg-slate-900 px-6 text-slate-400 tracking-widest">Or social node</span>
              </div>
            </div>

            <Button 
                variant="outline" 
                onClick={handleGoogleLogin}
                className="w-full h-14 lg:h-16 rounded-2xl border-4 font-black uppercase text-[10px] tracking-widest active:scale-95 transition-all hover:bg-slate-50 border-blue-600/10 text-blue-600"
                disabled={isBusy}
            >
                {isGoogleLoading ? <Loader2 className="animate-spin h-4 w-4" /> : <><GoogleIcon /> Continue with Google</>}
            </Button>

            <div className="text-center pt-2">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                Don&apos;t have an account?{' '}
                <Link href="/signup" className="text-blue-600 font-black hover:underline">
                  Create New Account
                </Link>
              </p>
            </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-screen"><Loader2 className="h-10 w-10 animate-spin text-blue-600" /></div>}>
      <LoginContent />
    </Suspense>
  );
}
