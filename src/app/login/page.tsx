'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Mail, KeyRound, Diamond, Loader2, ShieldCheck, AlertCircle, Lock } from 'lucide-react';
import Link from 'next/link';
import { useVendorAuth } from '@/hooks/useVendorAuth';
import { isAdminRole } from '@/lib/rbac';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';

const loginSchema = z.object({
  email: z.string().email('कृपया सही ईमेल पता दर्ज करें।'),
  password: z.string().min(1, 'पासवर्ड जरूरी है।'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginContent() {
  const { login, resetPassword, currentUser, loading, authError, clearAuthError } = useVendorAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [showForgotBox, setShowForgotBox] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSentMsg, setResetSentMsg] = useState<string | null>(null);

  useEffect(() => {
    clearAuthError();
    return () => clearAuthError();
  }, [clearAuthError]);

  useEffect(() => {
    if (!loading && currentUser) {
      const dest = isAdminRole(currentUser.role) ? '/admin/dashboard' : '/candidate/dashboard';
      router.replace(dest);
    }
  }, [currentUser, loading, router]);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: searchParams.get('email') || '', password: '' },
  });

  useEffect(() => {
    const emailParam = searchParams.get('email');
    if (emailParam) {
      form.setValue('email', emailParam);
    }
  }, [searchParams, form]);

  const onSubmit = async (data: LoginFormValues) => {
    clearAuthError();
    setIsSubmitting(true);
    const success = await login(data.email, data.password);
    if (!success) {
      setIsSubmitting(false);
    }
  };

  const handleOpenForgot = () => {
    setResetEmail(form.getValues('email') || '');
    setResetSentMsg(null);
    setShowForgotBox((prev) => !prev);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = (resetEmail || form.getValues('email') || '').trim().toLowerCase();
    setIsResetting(true);
    setResetSentMsg(null);
    const ok = await resetPassword(targetEmail);
    setIsResetting(false);
    if (ok) {
      setResetSentMsg(
        `पासवर्ड रीसेट लिंक ${targetEmail} पर भेज दिया गया है। अपना ईमेल इनबॉक्स या स्पैम फ़ोल्डर चेक करें।`
      );
    }
  };

  if (loading || currentUser) {
    return (
      <div className="flex flex-col justify-center items-center h-screen bg-slate-50 gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-indigo-600" />
        <p className="font-black uppercase text-xs tracking-widest text-slate-500">
          Signing In...
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-[100dvh] bg-slate-50 p-4 lg:p-8">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 bg-white shadow-2xl rounded-[32px] lg:rounded-[48px] overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-500">
        {/* Left Side: Brand Panel */}
        <div className="hidden lg:flex flex-col justify-between p-14 bg-[#0a0f1e] text-white relative overflow-hidden">
          <div className="relative z-10 space-y-6">
            <div className="bg-indigo-600 p-4 rounded-2xl w-fit shadow-2xl">
              <Diamond className="h-9 w-9 text-white" />
            </div>
            <h2 className="text-5xl font-black uppercase tracking-tight leading-tight">
              Secure <br /> Account Login
            </h2>
            <p className="text-slate-300 font-bold text-base max-w-sm leading-relaxed">
              अपने ईमेल और पासवर्ड से लॉगिन करें। आपका असली डैशबोर्ड, कमाई, वॉलेट और एप्लीकेशन सुरक्षित रूप से जुड़े हैं।
            </p>
          </div>

          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-3 text-emerald-400 bg-emerald-500/10 w-fit px-4 py-2 rounded-full border border-emerald-500/20">
              <ShieldCheck className="h-4 w-4" />
              <span className="text-xs font-black uppercase tracking-wider">Verified Live Account System</span>
            </div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
              © {new Date().getFullYear()} JOBCONNECT PRO
            </p>
          </div>

          <Diamond className="absolute -right-20 -bottom-20 h-80 w-80 opacity-5 rotate-45" />
        </div>

        {/* Right Side: Real Email & Password Login Form */}
        <div className="p-6 sm:p-10 lg:p-14 space-y-6 flex flex-col justify-center">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-black uppercase tracking-wider">
              <Lock className="h-3.5 w-3.5" /> Account Sign In
            </div>
            <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tight">लॉगिन करें</h3>
            <p className="text-xs sm:text-sm font-bold text-slate-500">
              अपना रजिस्टर्ड ईमेल और पासवर्ड डालें (डिफ़ॉल्ट डोमेन पर तुरंत चलता है)
            </p>
          </div>

          {authError && (
            <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
              <p className="text-xs font-bold leading-relaxed">{authError.message}</p>
            </div>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-black uppercase text-slate-700 ml-1">
                      Email Address (ईमेल)
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                        <Input
                          type="email"
                          autoComplete="email"
                          placeholder="name@example.com"
                          {...field}
                          className="pl-12 h-14 bg-white border-2 border-slate-200 rounded-2xl font-bold text-base text-slate-900"
                        />
                      </div>
                    </FormControl>
                    <FormMessage className="text-xs font-bold ml-1" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between px-1">
                      <FormLabel className="text-xs font-black uppercase text-slate-700">
                        Password (पासवर्ड)
                      </FormLabel>
                      <button
                        type="button"
                        onClick={handleOpenForgot}
                        disabled={isResetting || isSubmitting}
                        className="text-xs font-black text-indigo-600 hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        Forgot Password? / पासवर्ड भूल गए?
                      </button>
                    </div>
                    <FormControl>
                      <div className="relative">
                        <KeyRound className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                        <Input
                          type="password"
                          autoComplete="current-password"
                          placeholder="••••••••"
                          {...field}
                          className="pl-12 h-14 bg-white border-2 border-slate-200 rounded-2xl font-bold text-base text-slate-900"
                        />
                      </div>
                    </FormControl>
                    <FormMessage className="text-xs font-bold ml-1" />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white h-14 font-black uppercase text-sm tracking-widest shadow-xl rounded-2xl border-b-4 border-indigo-900 transition-all"
                disabled={isSubmitting}
              >
                {isSubmitting ? <Loader2 className="animate-spin h-5 w-5" /> : 'Sign In / लॉगिन करें'}
              </Button>
            </form>
          </Form>

          {showForgotBox && (
            <form
              onSubmit={handleForgotPassword}
              className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 space-y-3"
            >
              <p className="text-xs font-black uppercase text-amber-900">
                Reset Your Password (पासवर्ड रीसेट करें)
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="अपना रजिस्टर्ड ईमेल डालें"
                  className="h-11 bg-white border-2 border-amber-300 rounded-xl font-bold text-sm"
                  required
                />
                <Button
                  type="submit"
                  disabled={isResetting}
                  className="h-11 px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black uppercase text-xs shrink-0"
                >
                  {isResetting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send Reset Link'}
                </Button>
              </div>
              {resetSentMsg && (
                <p className="text-xs font-black text-emerald-700">{resetSentMsg}</p>
              )}
            </form>
          )}

          <div className="text-center pt-3 border-t border-slate-100 space-y-2">
            <p className="text-xs font-bold text-slate-600">
              नया यूजर हैं? अभी अकाउंट बनाएं:{' '}
              <Link href="/signup" className="text-indigo-600 font-black hover:underline">
                Create New Account (Sign Up)
              </Link>
            </p>
            <p className="text-xs font-bold text-slate-500">
              <Link href="/" className="hover:text-slate-900 hover:underline">
                ← होम पेज पर वापस जाएं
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
    <Suspense
      fallback={
        <div className="flex justify-center items-center h-screen">
          <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
