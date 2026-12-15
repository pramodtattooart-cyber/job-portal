'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import {
  Diamond,
  Loader2,
  Smartphone,
  ShieldCheck,
  Mail,
  KeyRound,
  User,
  AlertCircle,
  UserPlus,
  Gift,
  CheckCircle2,
} from 'lucide-react';
import Link from 'next/link';
import { useVendorAuth } from '@/hooks/useVendorAuth';
import { isAdminEmail, isAdminRole } from '@/lib/rbac';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  getStoredPendingReferralCode,
  normalizeReferralCode,
  storePendingReferralCode,
} from '@/lib/referral-system';

const signupSchema = z.object({
  ownerName: z.string().min(2, 'कृपया अपना पूरा नाम लिखें।'),
  phone: z.string().regex(/^\+?[0-9\s-]{10,15}$/, 'कृपया सही 10 अंकों का मोबाइल नंबर डालें।'),
  email: z.string().email('कृपया सही ईमेल पता दर्ज करें।'),
  password: z.string().min(6, 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।'),
  referralCode: z.string().max(64).optional(),
});

type SignupFormValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const { signup, currentUser, loading, authError, clearAuthError } = useVendorAuth();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [referrerStatus, setReferrerStatus] = useState<{
    checking: boolean;
    valid: boolean;
    agentName?: string;
    error?: string;
  }>({ checking: false, valid: false });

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

  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { ownerName: '', phone: '', email: '', password: '', referralCode: '' },
  });

  // Auto-capture ?ref=JCP10001 from referral link or stored referral
  useEffect(() => {
    const captured = getStoredPendingReferralCode();
    if (captured) {
      form.setValue('referralCode', captured);
    }
  }, [form]);

  const watchedReferral = form.watch('referralCode') || '';

  useEffect(() => {
    const clean = normalizeReferralCode(watchedReferral);
    if (!clean || clean.length < 4) {
      setReferrerStatus({ checking: false, valid: false });
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setReferrerStatus({ checking: true, valid: false });
      try {
        const res = await fetch(`/api/referrals/verify?code=${encodeURIComponent(clean)}`);
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok && json.valid) {
          storePendingReferralCode(clean);
          setReferrerStatus({
            checking: false,
            valid: true,
            agentName: json.agentName || 'Verified Partner',
          });
        } else {
          setReferrerStatus({
            checking: false,
            valid: false,
            error: json.error || 'Referral ID not found.',
          });
        }
      } catch {
        if (!cancelled) {
          setReferrerStatus({ checking: false, valid: false });
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [watchedReferral]);

  useEffect(() => {
    if (authError?.code === 'auth/email-already-in-use') {
      form.setError('email', {
        type: 'manual',
        message: authError.message,
      });
    }
  }, [authError, form]);

  const enteredEmail = form.watch('email');

  const onSubmit = async (data: SignupFormValues) => {
    clearAuthError();
    if (isAdminEmail(data.email)) {
      form.setError('email', {
        type: 'manual',
        message: 'यह ईमेल रिज़र्व्ड है। कृपया अपना सामान्य एजेंट ईमेल इस्तेमाल करें।',
      });
      return;
    }

    const cleanRef = normalizeReferralCode(data.referralCode);
    if (cleanRef && referrerStatus.error && !referrerStatus.valid) {
      form.setError('referralCode', {
        type: 'manual',
        message: referrerStatus.error,
      });
      return;
    }

    setIsSubmitting(true);
    const success = await signup({ ...data, referralCode: cleanRef });
    if (!success) {
      setIsSubmitting(false);
    }
  };

  if (loading || currentUser) {
    return (
      <div className="flex justify-center items-center h-screen bg-gradient-to-br from-sky-50 via-white to-indigo-50">
        <Loader2 className="animate-spin h-10 w-10 text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-[100dvh] bg-gradient-to-br from-sky-50 via-white to-indigo-50/70 p-4 py-10">
      <Card className="w-full max-w-5xl box-3d-global rounded-[32px] lg:rounded-[44px] overflow-hidden bg-white animate-in fade-in zoom-in-95 duration-500">
        <div className="grid lg:grid-cols-5 h-full">
          <div className="hidden lg:flex lg:col-span-2 bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 border-r-2 border-sky-200 p-10 flex-col justify-between text-slate-900 relative overflow-hidden">
            <div className="relative z-10 space-y-6">
              <div className="bg-gradient-to-br from-sky-500 to-indigo-600 p-4 rounded-2xl w-fit shadow-lg border-2 border-white">
                <Diamond className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-4xl font-black tracking-tight leading-tight text-slate-900">
                Create Your <br /> Partner Account
              </h3>
              <p className="text-slate-700 text-sm font-bold leading-relaxed">
                अपना अकाउंट बनाएं — आपका यूनिक <strong>Referral ID (JCP1000X)</strong> और{' '}
                <strong>Personal Referral Link</strong> तुरंत तैयार हो जाएगा।
              </p>

              {/* Live Clean ID Preview */}
              <div className="rounded-3xl bg-white/95 border-2 border-sky-200 p-5 shadow-md space-y-2.5">
                <p className="text-[11px] font-black uppercase tracking-widest text-sky-700">
                  Auto-Generated Referral ID Format
                </p>
                <p className="text-2xl font-mono font-black tracking-[0.14em] text-indigo-700">
                  JCP1000X
                </p>
                <p className="text-xs font-semibold text-slate-600">
                  अकाउंट बनते ही आपका यूनिक JCP Referral ID, QR Code और कमीशन डैशबोर्ड लाइव हो जाएगा।
                </p>
              </div>
            </div>

            <div className="relative z-10 p-4 bg-white/90 rounded-2xl border-2 border-emerald-200 shadow-sm">
              <div className="flex items-center gap-3 text-emerald-700">
                <ShieldCheck className="h-5 w-5 shrink-0" />
                <span className="text-xs font-black tracking-wide">
                  Unique Sequential ID &amp; Admin-Verified Commission
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 p-6 sm:p-10 lg:p-12 space-y-6">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-black uppercase tracking-wider">
                <UserPlus className="h-3.5 w-3.5" /> New User Registration
              </div>
              <CardTitle className="text-3xl font-black text-slate-900 tracking-tight uppercase">
                नया अकाउंट बनाएं (Sign Up)
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm font-bold text-slate-500">
                अपना नाम, मोबाइल नंबर, ईमेल और पासवर्ड डालकर तुरंत अकाउंट क्रिएट करें
              </CardDescription>
            </div>

            {authError && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
                  <p className="text-xs font-bold leading-relaxed">{authError.message}</p>
                </div>
                {authError.code === 'auth/email-already-in-use' && (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="shrink-0 border-red-300 bg-white text-red-700 hover:bg-red-100 font-black uppercase text-[10px] tracking-widest rounded-xl"
                  >
                    <Link href={enteredEmail ? `/login?email=${encodeURIComponent(enteredEmail)}` : '/login'}>
                      Sign In
                    </Link>
                  </Button>
                )}
              </div>
            )}

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="ownerName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-black uppercase text-slate-700 ml-1">
                          Full Name (पूरा नाम) *
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input
                              placeholder="आपका पूरा नाम"
                              {...field}
                              className="h-13 pl-11 rounded-2xl bg-white border-2 border-slate-200 font-bold text-slate-900"
                            />
                          </div>
                        </FormControl>
                        <FormMessage className="text-xs font-bold" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-black uppercase text-slate-700 ml-1">
                          Mobile Number (मोबाइल) *
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input
                              placeholder="10 digit mobile number"
                              {...field}
                              className="h-13 pl-11 rounded-2xl bg-white border-2 border-slate-200 font-bold text-slate-900"
                            />
                          </div>
                        </FormControl>
                        <FormMessage className="text-xs font-bold" />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-black uppercase text-slate-700 ml-1">
                        Email Address (ईमेल) *
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input
                            type="email"
                            autoComplete="email"
                            placeholder="name@example.com"
                            {...field}
                            className="h-13 pl-11 rounded-2xl bg-white border-2 border-slate-200 font-bold text-slate-900"
                          />
                        </div>
                      </FormControl>
                      <FormMessage className="text-xs font-bold" />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-black uppercase text-slate-700 ml-1">
                          Password (पासवर्ड • Min 6) *
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input
                              type="password"
                              autoComplete="new-password"
                              placeholder="••••••••"
                              {...field}
                              className="h-13 pl-11 rounded-2xl bg-white border-2 border-slate-200 font-bold text-slate-900"
                            />
                          </div>
                        </FormControl>
                        <FormMessage className="text-xs font-bold" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="referralCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-black uppercase text-indigo-700 ml-1">
                          Referral ID (Optional • e.g. JCP10001)
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Gift className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-500" />
                            <Input
                              placeholder="JCP10001"
                              {...field}
                              onChange={(e) =>
                                field.onChange(normalizeReferralCode(e.target.value))
                              }
                              className="h-13 pl-11 rounded-2xl bg-indigo-50/40 border-2 border-indigo-200 font-mono font-black uppercase text-slate-900"
                            />
                          </div>
                        </FormControl>
                        {referrerStatus.checking && (
                          <p className="text-[11px] font-bold text-sky-700">Verifying referral ID...</p>
                        )}
                        {referrerStatus.valid && (
                          <p className="text-[11px] font-black text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Referred by: {referrerStatus.agentName}
                          </p>
                        )}
                        {!referrerStatus.checking && referrerStatus.error && (
                          <p className="text-[11px] font-bold text-rose-600">{referrerStatus.error}</p>
                        )}
                        <FormMessage className="text-xs font-bold" />
                      </FormItem>
                    )}
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white h-14 font-black uppercase text-sm tracking-widest shadow-xl rounded-2xl transition-all"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? <Loader2 className="animate-spin h-5 w-5" /> : 'Create Account / अकाउंट बनाएं'}
                </Button>
              </form>
            </Form>

            <div className="text-center pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-bold text-slate-600">
                पहले से अकाउंट है?{' '}
                <Link href="/login" className="text-indigo-600 font-black hover:underline">
                  Sign In (लॉगिन करें)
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
      </Card>
    </div>
  );
}
