
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { HelpCircle, Send } from 'lucide-react';
import type { HelpRequest, ProfileData } from '@/lib/types';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const helpSchema = z.object({
  subject: z.string().min(5, 'Subject must be at least 5 characters').max(100),
  message: z.string().min(20, 'Message must be at least 20 characters').max(1000),
});
type HelpFormValues = z.infer<typeof helpSchema>;

const HELP_REQUESTS_KEY = 'dukaango-help-requests';
const PROFILE_KEY = 'dukaango-profile';

export default function HelpCenterPage() {
  const [profile] = useLocalStorage<ProfileData>(PROFILE_KEY, {});
  const [helpRequests, setHelpRequests] = useLocalStorage<HelpRequest[]>(HELP_REQUESTS_KEY, []);
  const [isClient, setIsClient] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    setIsClient(true);
  }, []);

  const form = useForm<HelpFormValues>({
    resolver: zodResolver(helpSchema),
    defaultValues: { subject: '', message: '' },
  });
  
  if (isClient && !profile.myVendorId) {
    return (
        <Card className="text-center">
            <CardHeader><CardTitle>Access Denied</CardTitle></CardHeader>
            <CardContent>
                <p>This page is only for registered vendors.</p>
                <Button asChild className="mt-4"><Link href="/settings">Go to Business Settings</Link></Button>
            </CardContent>
        </Card>
    )
  }

  const handleSubmit = (data: HelpFormValues) => {
    if (!profile.myVendorId) {
      toast({ title: 'Error', description: 'Could not identify vendor.', variant: 'destructive' });
      return;
    }
    const newRequest: HelpRequest = {
        id: crypto.randomUUID(),
        vendorId: profile.myVendorId!,
        vendorName: profile.businessName || 'Unknown Vendor',
        subject: data.subject,
        message: data.message,
        createdAt: new Date().toISOString(),
        status: 'New',
    };

    setHelpRequests(prev => [newRequest, ...prev]);
    toast({
        title: 'Message Sent!',
        description: "Your request has been sent to the admin. We'll get back to you shortly.",
    });
    form.reset();
    router.push('/settings');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <HelpCircle className="mr-2 h-6 w-6 text-primary" />
          Help Center
        </CardTitle>
        <CardDescription>
          Have a question or need support? Send a message to the platform administrator.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <FormField
              control={form.control} name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <FormControl><Input placeholder="e.g., Issue with my product listing" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control} name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Your Message</FormLabel>
                  <FormControl><Textarea placeholder="Please describe your issue in detail..." {...field} rows={8} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? 'Sending...' : 'Send Message'}
              <Send className="ml-2 h-4 w-4" />
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
