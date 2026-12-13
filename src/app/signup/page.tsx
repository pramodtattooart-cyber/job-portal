
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { UserPlus, Diamond, Loader2, Smartphone, ShieldCheck, Mail, KeyRound, User, Globe, Copy, UserCheck, Briefcase, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { useVendorAuth } from '@/hooks/useVendorAuth';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const signupSchema = z.object({
  role: z.enum(['admin', 'candidate']).default('candidate'),
  businessName: z.string().optional(),
  ownerName: z.string().min(2, 'Your full name is required.'),
  phone: z.string().regex(/^\+?[0-9\s-]{10,15}$/, "Enter a valid mobile number."),
  email: z.string().email('Invalid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
}).refine((data) => {
    if (data.role === 'admin' && (!data.businessName || data.businessName.length < 2)) {
        return false;
    }
    return true;
}, {
    message: "Agency/Business name is required for Admin role.",
    path: ["businessName"]
});

type SignupFormValues = z.infer<typeof signupSchema>;

const GoogleIcon = () => (
  <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
    <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
  </svg>
);

export default function SignupPage() {
  const { signup, signInWithGoogle, continueAsGuest, currentUser, loading, domainError, authError, clearAuthError } = useVendorAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [guestLoadingRole, setGuestLoadingRole] = useState<'candidate' | 'admin' | null>(null);
  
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


  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { role: 'candidate', businessName: '', ownerName: '', phone: '', email: '', password: '' },
  });

  useEffect(() => {
    if (authError?.code === 'auth/email-already-in-use') {
      form.setError('email', {
        type: 'manual',
        message: authError.message,
      });
    }
  }, [authError, form]);

  const selectedRole = form.watch('role');
  const enteredEmail = form.watch('email');

  const onSubmit = async (data: SignupFormValues) => {
    clearAuthError();
    setIsSubmitting(true);
    const success = await signup(data);
    if (success) {
       // Handled by useEffect
    } else {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignup = async () => {
    setIsGoogleLoading(true);
    const success = await signInWithGoogle();
    if (success) {
       // Handled by useEffect
    } else {
      setIsGoogleLoading(false);
    }
  };

  const handleGuestAccess = async (role: 'candidate' | 'admin') => {
    setGuestLoadingRole(role);
    const success = await continueAsGuest(role);
    if (!success) {
      setGuestLoadingRole(null);
    }
  };

  const isBusy = isSubmitting || isGoogleLoading || guestLoadingRole !== null;

  const copyDomain = () => {
      if (domainError) {
          navigator.clipboard.writeText(domainError);
          toast({ title: "Domain Copied" });
      }
  };
  
  if (loading || currentUser) {
    return <div className="flex justify-center items-center h-screen"><Loader2 className="animate-spin h-10 w-10 text-indigo-600" /></div>;
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50 p-4 py-12">
      <Card className="w-full max-w-5xl border-none shadow-4xl rounded-[64px] overflow-hidden bg-white animate-in fade-in zoom-in-95 duration-700">
        <div className="grid lg:grid-cols-5 h-full">
            <div className="hidden lg:flex lg:col-span-2 bg-[#0a0f1e] p-12 flex-col justify-between text-white relative overflow-hidden">
                <div className="relative z-10 space-y-8">
                    <div className="bg-indigo-600 p-4 rounded-2xl w-fit rotate-45 shadow-2xl">
                        <Diamond className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-4xl font-black uppercase tracking-tighter leading-tight">Join The <br/> Hub.</h3>
                    <p className="text-slate-400 text-sm font-bold uppercase tracking-widest leading-relaxed">Connect to India&apos;s most secure job and recruitment network.</p>
                </div>
                <div className="relative z-10 p-6 bg-white/5 rounded-3xl border border-white/10">
                   <div className="flex items-center gap-3 text-emerald-400">
                        <ShieldCheck className="h-5 w-5" />
                        <span className="text-[10px] font-black uppercase tracking-widest">v4.0.2 Secure</span>
                    </div>
                </div>
                <div className="absolute -right-20 -bottom-20 h-80 w-80 bg-indigo-600/10 rounded-full blur-3xl"></div>
            </div>

            <div className="lg:col-span-3 p-8 lg:p-16 space-y-8">
                {domainError && (
                    <div className="bg-indigo-600 text-white p-6 rounded-3xl space-y-4">
                        <p className="text-xs font-bold opacity-90">Google Login restricted. Use the manual form below to register instantly.</p>
                        <Button variant="ghost" onClick={copyDomain} className="w-full h-10 text-white hover:bg-white/10 font-black uppercase text-[9px] tracking-widest gap-2">
                            <Copy className="h-4 w-4" /> Copy Authorization Domain
                        </Button>
                    </div>
                )}

                <div className="space-y-2">
                    <CardTitle className="text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">Register ID</CardTitle>
                    <CardDescription className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">Choose your identity type to continue</CardDescription>
                </div>

                {authError && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
                            <p className="text-xs font-bold leading-relaxed">{authError.message}</p>
                        </div>
                        {authError.code === 'auth/email-already-in-use' && (
                            <Button asChild size="sm" variant="outline" className="shrink-0 border-red-300 bg-white text-red-700 hover:bg-red-100 font-black uppercase text-[10px] tracking-widest rounded-xl">
                                <Link href={enteredEmail ? `/login?email=${encodeURIComponent(enteredEmail)}` : '/login'}>
                                    Sign In
                                </Link>
                            </Button>
                        )}
                    </div>
                )}

                <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-2 gap-4 p-1.5 bg-slate-50 rounded-2xl border-2 border-slate-100">
                        <button 
                          type="button" 
                          onClick={() => form.setValue('role', 'candidate')}
                          className={cn("h-12 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all", selectedRole === 'candidate' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-400 hover:text-slate-600")}
                        >
                            Candidate
                        </button>
                        <button 
                          type="button" 
                          onClick={() => form.setValue('role', 'admin')}
                          className={cn("h-12 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all", selectedRole === 'admin' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-400 hover:text-slate-600")}
                        >
                            Partner/Admin
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField control={form.control} name="ownerName" render={({ field }) => (
                            <FormItem>
                                <FormLabel className="text-[9px] font-black uppercase text-slate-400 ml-2">Full Legal Name</FormLabel>
                                <FormControl><div className="relative"><User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /><Input placeholder="Full Name" {...field} className="h-14 pl-12 rounded-2xl bg-slate-50 border-none font-bold" /></div></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}/>
                        <FormField control={form.control} name="phone" render={({ field }) => (
                            <FormItem>
                                <FormLabel className="text-[9px] font-black uppercase text-slate-400 ml-2">Mobile Frequency</FormLabel>
                                <FormControl><div className="relative"><Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /><Input placeholder="Mobile No." {...field} className="h-14 pl-12 rounded-2xl bg-slate-50 border-none font-bold" /></div></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}/>
                    </div>

                    {selectedRole === 'admin' && (
                        <FormField control={form.control} name="businessName" render={({ field }) => (
                            <FormItem className="animate-in slide-in-from-top-2 duration-300">
                                <FormLabel className="text-[9px] font-black uppercase text-slate-400 ml-2">Agency/Business Node *</FormLabel>
                                <FormControl><div className="relative"><Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /><Input placeholder="Your Agency Name" {...field} className="h-14 pl-12 rounded-2xl bg-slate-50 border-none font-bold shadow-inner" /></div></FormControl>
                                <FormMessage />
                            </FormItem>
                        )}/>
                    )}

                    <FormField control={form.control} name="email" render={({ field }) => (
                        <FormItem>
                            <FormLabel className="text-[9px] font-black uppercase text-slate-400 ml-2">Portal Email</FormLabel>
                            <FormControl><div className="relative"><Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /><Input type="email" placeholder="name@domain.com" {...field} className="h-14 pl-12 rounded-2xl bg-slate-50 border-none font-bold shadow-inner" /></div></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>

                    <FormField control={form.control} name="password" render={({ field }) => (
                        <FormItem>
                            <FormLabel className="text-[9px] font-black uppercase text-slate-400 ml-2">Security Key</FormLabel>
                            <FormControl><div className="relative"><KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" /><Input type="password" placeholder="••••••••" {...field} className="h-14 pl-12 rounded-2xl bg-slate-50 border-none font-bold shadow-inner" /></div></FormControl>
                            <FormMessage />
                        </FormItem>
                    )}/>

                    <Button type="submit" className="w-full bg-[#0a0f1e] hover:bg-black h-16 font-black uppercase text-base tracking-[0.25em] shadow-2xl rounded-2xl active:scale-95 transition-all" disabled={isBusy}>
                        {isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : "Create Account"}
                    </Button>
                </form>
                </Form>

                <div className="space-y-3 rounded-3xl border-2 border-indigo-100 bg-indigo-50/50 p-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-indigo-700 px-1">Just Exploring? Continue as Guest</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Button
                          type="button"
                          onClick={() => handleGuestAccess('candidate')}
                          disabled={isBusy}
                          className="h-12 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black uppercase text-[10px] tracking-widest gap-2"
                        >
                          {guestLoadingRole === 'candidate' ? <Loader2 className="animate-spin h-4 w-4" /> : <><UserCheck className="h-4 w-4" /> Guest Candidate</>}
                        </Button>
                        <Button
                          type="button"
                          onClick={() => handleGuestAccess('admin')}
                          disabled={isBusy}
                          variant="outline"
                          className="h-12 bg-white border-2 border-indigo-200 hover:bg-indigo-50 text-indigo-700 rounded-xl font-black uppercase text-[10px] tracking-widest gap-2"
                        >
                          {guestLoadingRole === 'admin' ? <Loader2 className="animate-spin h-4 w-4" /> : <><Briefcase className="h-4 w-4" /> Guest Admin</>}
                        </Button>
                    </div>
                </div>

                <div className="relative">
                    <div className="absolute inset-0 flex items-center"><Separator className="w-full bg-slate-100" /></div>
                    <div className="relative flex justify-center text-[9px] font-black uppercase"><span className="bg-white px-6 text-slate-400 tracking-widest">Or social node</span></div>
                </div>

                <Button variant="outline" onClick={handleGoogleSignup} disabled={isBusy} className="w-full h-14 rounded-2xl border-4 font-black uppercase text-[10px] tracking-widest text-blue-600 border-blue-600/10">
                    {isGoogleLoading ? <Loader2 className="animate-spin h-4 w-4" /> : <><GoogleIcon /> Continue with Google</>}
                </Button>

                <div className="text-center pt-2">
                    <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest">
                        Already have an account? <Link href="/login" className="text-indigo-600 font-black hover:underline">Sign In</Link>
                    </p>
                </div>
            </div>
        </div>
      </Card>
    </div>
  );
}
