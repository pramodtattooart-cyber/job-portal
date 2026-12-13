
'use client';

import { useState, useEffect } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import type { PolicyContent, HelpRequest } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Save, FileText, MessageSquare, Inbox } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/ui/badge';

const POLICIES_KEY = 'dukaango-policies';
const HELP_REQUESTS_KEY = 'dukaango-help-requests';

export default function SiteContentPage() {
  const [policies, setPolicies] = useLocalStorage<PolicyContent>(POLICIES_KEY, { terms: '', privacy: '', returns: '' });
  const [helpRequests] = useLocalStorage<HelpRequest[]>(HELP_REQUESTS_KEY, []);
  
  const [termsContent, setTermsContent] = useState('');
  const [privacyContent, setPrivacyContent] = useState('');
  const [returnsContent, setReturnsContent] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    setTermsContent(policies.terms);
    setPrivacyContent(policies.privacy);
    setReturnsContent(policies.returns);
  }, [policies]);
  
  const sortedHelpRequests = [...helpRequests].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handleSavePolicies = () => {
    setPolicies({
      terms: termsContent,
      privacy: privacyContent,
      returns: returnsContent,
    });
    toast({
      title: 'Policies Saved',
      description: 'The site policies have been updated successfully.',
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileText className="mr-2 h-6 w-6 text-primary" />
            Site Content Management
          </CardTitle>
          <CardDescription>
            Edit legal policy pages and view vendor help requests.
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs defaultValue="policies" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="policies"><FileText className="mr-2 h-4 w-4"/>Policies</TabsTrigger>
          <TabsTrigger value="help-requests">
            <Inbox className="mr-2 h-4 w-4"/>
            Help Requests 
            {helpRequests.length > 0 && <Badge className="ml-2">{helpRequests.length}</Badge>}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="policies" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Edit Policies</CardTitle>
              <CardDescription>Enter the content for your site&apos;s policies. You can use basic HTML tags like &lt;b&gt; or &lt;p&gt; for formatting.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <label htmlFor="terms" className="text-lg font-medium">Terms & Conditions</label>
                <Textarea
                  id="terms"
                  value={termsContent}
                  onChange={(e) => setTermsContent(e.target.value)}
                  rows={10}
                  className="mt-2 font-mono"
                  placeholder="Enter your Terms & Conditions here..."
                />
              </div>
              <div>
                <label htmlFor="privacy" className="text-lg font-medium">Privacy Policy</label>
                <Textarea
                  id="privacy"
                  value={privacyContent}
                  onChange={(e) => setPrivacyContent(e.target.value)}
                  rows={10}
                  className="mt-2 font-mono"
                  placeholder="Enter your Privacy Policy here..."
                />
              </div>
              <div>
                <label htmlFor="returns" className="text-lg font-medium">Return Policy</label>
                <Textarea
                  id="returns"
                  value={returnsContent}
                  onChange={(e) => setReturnsContent(e.target.value)}
                  rows={10}
                  className="mt-2 font-mono"
                  placeholder="Enter your Return & Refund Policy here..."
                />
              </div>
              <Button onClick={handleSavePolicies}>
                <Save className="mr-2 h-4 w-4"/>
                Save All Policies
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="help-requests" className="mt-4">
            <Card>
                 <CardHeader>
                    <CardTitle>Vendor Help Requests</CardTitle>
                    <CardDescription>Review and address support tickets from vendors.</CardDescription>
                </CardHeader>
                <CardContent>
                    {sortedHelpRequests.length === 0 ? (
                        <div className="text-center py-10 text-muted-foreground">
                            <MessageSquare className="mx-auto h-12 w-12 mb-4" />
                            <p>No help requests yet.</p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>From</TableHead>
                                    <TableHead>Subject</TableHead>
                                    <TableHead className="hidden md:table-cell">Message</TableHead>
                                    <TableHead>Received</TableHead>
                                    <TableHead className="text-right">Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sortedHelpRequests.map(req => (
                                    <TableRow key={req.id}>
                                        <TableCell>
                                            <div className="font-medium">{req.vendorName}</div>
                                            <div className="text-xs text-muted-foreground font-mono">{req.vendorId.slice(0, 8)}...</div>
                                        </TableCell>
                                        <TableCell className="max-w-[150px] truncate" title={req.subject}>{req.subject}</TableCell>
                                        <TableCell className="hidden md:table-cell max-w-sm truncate" title={req.message}>{req.message}</TableCell>
                                        <TableCell>{formatDistanceToNow(new Date(req.createdAt), { addSuffix: true })}</TableCell>
                                        <TableCell className="text-right"><Badge>{req.status}</Badge></TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
