'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Globe,
  ShieldCheck,
  Lock,
  RefreshCw,
  Code,
  Send,
  Copy,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Save,
  ArrowRight,
  KeyRound,
  Link2,
} from 'lucide-react';
import { useUser, useFirestore, useDoc, useCollection } from '@/firebase';
import { doc, setDoc, collection, query, limit } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

function generateSecureSecret(): string {
  const bytes = new Uint8Array(20);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `DKG_SYNC_${hex}`;
}

export default function ExternalWebsiteBridgeHub() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();

  const bridgeDocRef = useMemo(
    () => (db && user ? doc(db, 'system_config', 'webhook_bridge') : null),
    [db, user]
  );
  const candidatesQuery = useMemo(
    () => (db && user ? query(collection(db, 'candidates'), limit(100)) : null),
    [db, user]
  );

  const { data: bridgeConfig, loading: configLoading } = useDoc<any>(bridgeDocRef);
  const { data: candidates } = useCollection<any>(candidatesQuery);

  const [originUrl, setOriginUrl] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [webhookSecret, setWebhookSecret] = useState('');
  const [externalWebsiteUrl, setExternalWebsiteUrl] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [saving, setSaving] = useState(false);
  const [codeTab, setCodeTab] = useState<'js' | 'php' | 'curl'>('js');

  // Live test sync form state
  const [testReferralId, setTestReferralId] = useState('');
  const [testVendorName, setTestVendorName] = useState('');
  const [testShopName, setTestShopName] = useState('');
  const [testMobile, setTestMobile] = useState('');
  const [testCity, setTestCity] = useState('');
  const [testAddress, setTestAddress] = useState('');
  const [testWebsite, setTestWebsite] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string; payload?: any } | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOriginUrl(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (bridgeConfig) {
      setEnabled(bridgeConfig.enabled !== false);
      setWebhookSecret(bridgeConfig.webhookSecret || '');
      setExternalWebsiteUrl(bridgeConfig.externalWebsiteUrl || '');
    } else if (!configLoading && !webhookSecret) {
      setWebhookSecret(generateSecureSecret());
    }
  }, [bridgeConfig, configLoading]);

  const syncEndpointUrl = `${originUrl || 'https://your-portal-domain.com'}/api/referrals/vendor-sync`;
  const verifyEndpointUrl = `${originUrl || 'https://your-portal-domain.com'}/api/referrals/verify?code=REF-XXXXXX`;

  const availableReferralIds = useMemo(() => {
    return (candidates || [])
      .map((c) => ({
        code: String(c.referralId || c.candidateId || '').trim().toUpperCase(),
        name: c.name || c.email || 'Agent',
      }))
      .filter((item) => item.code.length >= 3);
  }, [candidates]);

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label} Copied!`, description: 'Ready to paste in your external website.' });
  };

  const handleSaveConfig = async () => {
    if (!db || !user) return;
    const cleanSecret = webhookSecret.trim();
    if (cleanSecret.length < 12) {
      toast({
        title: 'Secret Too Short',
        description: 'Webhook Secret must be at least 12 characters.',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      await setDoc(
        doc(db, 'system_config', 'webhook_bridge'),
        {
          enabled,
          webhookSecret: cleanSecret,
          externalWebsiteUrl: externalWebsiteUrl.trim(),
          updatedAt: new Date().toISOString(),
          updatedBy: user.email || user.uid,
        },
        { merge: true }
      );
      toast({
        title: 'Bridge Saved & Active!',
        description: 'Your external website can now send vendor referrals live to this portal.',
      });
    } catch (err) {
      console.error('Failed to save webhook bridge config:', err);
      toast({ title: 'Save Failed', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleRunLiveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bridgeConfig?.webhookSecret) {
      toast({
        title: 'Save Config First',
        description: 'Please click "Save Bridge Config" before running a live test.',
        variant: 'destructive',
      });
      return;
    }
    if (!testReferralId.trim() || (!testVendorName.trim() && !testShopName.trim())) {
      toast({
        title: 'Missing Fields',
        description: 'Enter a valid agent Referral ID and Vendor/Shop Name.',
        variant: 'destructive',
      });
      return;
    }

    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/referrals/vendor-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-webhook-secret': webhookSecret.trim(),
        },
        body: JSON.stringify({
          referralId: testReferralId.trim().toUpperCase(),
          vendorName: testVendorName.trim(),
          shopName: testShopName.trim() || testVendorName.trim(),
          mobile: testMobile.trim(),
          city: testCity.trim(),
          address: testAddress.trim(),
          website: testWebsite.trim() || externalWebsiteUrl.trim() || originUrl,
          category: 'External Website Vendor',
          status: 'Verified',
          commission: 250,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setTestResult({
          ok: true,
          message: `Synced! Vendor "${json.shopName}" is now LIVE under Agent "${json.referredBy}" (${json.referralId}).`,
          payload: json,
        });
        toast({ title: 'Live Webhook Sync Worked!', description: `Linked to ${json.referredBy}` });
      } else {
        setTestResult({
          ok: false,
          message: json.error || 'Sync failed.',
          payload: json,
        });
      }
    } catch (err: any) {
      setTestResult({ ok: false, message: err?.message || 'Network error during test sync.' });
    } finally {
      setTesting(false);
    }
  };

  const jsSnippet = `// Paste this inside your external website's Vendor / Referral ID submit handler:
async function syncVendorReferralToPortal(vendorData) {
  const response = await fetch("${syncEndpointUrl}", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-webhook-secret": "PASTE_YOUR_WEBHOOK_SECRET_HERE"
    },
    body: JSON.stringify({
      referralId: vendorData.referralId,     // e.g. "REF-XXXXXX"
      vendorName: vendorData.ownerName,      // Vendor Owner Name
      shopName: vendorData.shopName,         // Shop / Business Name
      mobile: vendorData.mobile,             // Vendor Phone
      email: vendorData.email,               // Vendor Email
      category: vendorData.category,         // e.g. "Grocery", "Electronics"
      address: vendorData.address,           // Full Shop Address
      city: vendorData.city,
      state: vendorData.state,
      pincode: vendorData.pincode,
      website: window.location.origin,       // Your External Website URL
      externalVendorId: vendorData.id,       // Vendor ID on your website
      status: "Verified",
      commission: 250
    })
  });
  return await response.json();
}`;

  const phpSnippet = `<?php
// Paste in your external PHP website when a vendor saves a Referral ID:
$payload = [
  "referralId" => $referralId,
  "vendorName" => $vendorName,
  "shopName" => $shopName,
  "mobile" => $mobile,
  "email" => $email,
  "category" => $category,
  "address" => $address,
  "city" => $city,
  "state" => $state,
  "pincode" => $pincode,
  "website" => "${externalWebsiteUrl || 'https://your-vendor-website.com'}",
  "externalVendorId" => $vendorId,
  "status" => "Verified",
  "commission" => 250
];

$ch = curl_init("${syncEndpointUrl}");
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_HTTPHEADER => [
    "Content-Type: application/json",
    "x-webhook-secret: PASTE_YOUR_WEBHOOK_SECRET_HERE"
  ],
  CURLOPT_POSTFIELDS => json_encode($payload)
]);
$result = curl_exec($ch);
curl_close($ch);`;

  const curlSnippet = `curl -X POST "${syncEndpointUrl}" \\
  -H "Content-Type: application/json" \\
  -H "x-webhook-secret: PASTE_YOUR_WEBHOOK_SECRET_HERE" \\
  -d '{
    "referralId": "REF-XXXXXX",
    "vendorName": "Vendor Name",
    "shopName": "Shop Name",
    "mobile": "9876543210",
    "category": "Retail",
    "address": "Main Market Road",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001",
    "website": "${externalWebsiteUrl || 'https://your-vendor-website.com'}",
    "status": "Verified",
    "commission": 250
  }'`;

  const activeSnippet = codeTab === 'js' ? jsSnippet : codeTab === 'php' ? phpSnippet : curlSnippet;

  return (
    <div className="space-y-10 pb-24 max-w-7xl mx-auto animate-in fade-in duration-700">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 box-3d-sky p-8 lg:p-10 rounded-[36px] text-slate-900 relative overflow-hidden">
        <div className="space-y-3 relative z-10">
          <Badge className="bg-gradient-to-r from-sky-600 to-indigo-600 text-white border-none px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-widest shadow-sm">
            External Website Referral Bridge
          </Badge>
          <h1 className="text-3xl lg:text-5xl font-black tracking-tight uppercase leading-none text-slate-950">
            WEBSITE REFERRAL <span className="text-sky-700">SYNC HUB</span>
          </h1>
          <p className="text-slate-700 font-bold text-sm max-w-2xl">
            अपनी दूसरी वेबसाइट को इस पोर्टल से जोड़ें — जैसे ही कोई वेंडर वहां किसी जॉब यूज़र का Referral ID डालेगा, उस वेंडर का नाम और पूरा डिटेल तुरंत इस पोर्टल में LIVE दिखने लगेगा।
          </p>
        </div>
        <Button asChild className="relative z-10 h-12 px-6 btn-3d-primary text-white rounded-2xl font-black uppercase text-xs tracking-widest">
          <Link href="/admin/referrals">
            View Synced Vendors <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Bridge Config + Endpoints */}
        <div className="lg:col-span-6 space-y-8">
          <Card className="border-none shadow-sm rounded-[36px] bg-white overflow-hidden">
            <CardHeader className="p-8 border-b border-slate-100 bg-slate-50/60 flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="text-xl font-black text-slate-900 uppercase">
                  1. Bridge Credentials &amp; Endpoints
                </CardTitle>
                <CardDescription className="text-xs font-bold text-slate-500 mt-1">
                  Save your secret key to activate real-time vendor syncing
                </CardDescription>
              </div>
              <Badge
                className={cn(
                  'rounded-full px-3.5 py-1 font-black text-[10px] uppercase border-none',
                  bridgeConfig?.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                )}
              >
                {bridgeConfig?.enabled ? 'Bridge Active' : 'Not Saved Yet'}
              </Badge>
            </CardHeader>
            <CardContent className="p-8 space-y-6">
              <div className="space-y-2">
                <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                  Live Webhook Endpoint URL (POST)
                </Label>
                <div className="flex gap-2">
                  <Input
                    readOnly
                    value={syncEndpointUrl}
                    className="h-12 rounded-2xl bg-slate-50 border-2 border-slate-200 font-black text-xs text-slate-900"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => copyText(syncEndpointUrl, 'Webhook URL')}
                    className="h-12 w-12 rounded-2xl border-2 shrink-0"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                  Optional Referral ID Verify URL (GET)
                </Label>
                <div className="flex gap-2">
                  <Input
                    readOnly
                    value={verifyEndpointUrl}
                    className="h-12 rounded-2xl bg-slate-50 border-2 border-slate-200 font-bold text-xs text-slate-700"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => copyText(verifyEndpointUrl, 'Verify URL')}
                    className="h-12 w-12 rounded-2xl border-2 shrink-0"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5 text-indigo-600" /> Webhook Secret Key (x-webhook-secret)
                  </Label>
                  <button
                    type="button"
                    onClick={() => setWebhookSecret(generateSecureSecret())}
                    className="text-[11px] font-black text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" /> Regenerate
                  </button>
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-rose-500" />
                    <Input
                      type={showSecret ? 'text' : 'password'}
                      value={webhookSecret}
                      onChange={(e) => setWebhookSecret(e.target.value)}
                      placeholder="Enter or generate strong secret key"
                      className="h-12 pl-11 pr-11 rounded-2xl border-2 border-slate-200 font-black text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecret(!showSecret)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900"
                    >
                      {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => copyText(webhookSecret, 'Webhook Secret')}
                    className="h-12 w-12 rounded-2xl border-2 shrink-0"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-blue-600" /> Your External Website URL (Optional)
                </Label>
                <Input
                  value={externalWebsiteUrl}
                  onChange={(e) => setExternalWebsiteUrl(e.target.value)}
                  placeholder="https://your-existing-vendor-website.com"
                  className="h-12 rounded-2xl border-2 border-slate-200 font-bold text-sm"
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-xs font-black text-slate-900 uppercase">Enable External Vendor Sync</p>
                  <p className="text-[11px] font-bold text-slate-500">
                    Allow your external website to push vendor details using this secret
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={enabled ? 'default' : 'outline'}
                  onClick={() => setEnabled(!enabled)}
                  className={cn(
                    'rounded-xl font-black uppercase text-[10px]',
                    enabled && 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  )}
                >
                  {enabled ? 'Enabled' : 'Disabled'}
                </Button>
              </div>

              <Button
                onClick={handleSaveConfig}
                disabled={saving}
                className="w-full h-13 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg"
              >
                {saving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Bridge Config
              </Button>
            </CardContent>
          </Card>

          {/* Live End-to-End Test Form */}
          <Card className="border-none shadow-sm rounded-[36px] bg-white overflow-hidden">
            <CardHeader className="p-8 border-b border-slate-100 bg-emerald-50/50">
              <CardTitle className="text-xl font-black text-slate-900 uppercase flex items-center gap-2">
                <Send className="h-5 w-5 text-emerald-600" /> 2. Live Webhook Test
              </CardTitle>
              <CardDescription className="text-xs font-bold text-slate-600 mt-1">
                Test the exact external website API right here and watch the vendor appear live under that user&apos;s Referral ID
              </CardDescription>
            </CardHeader>
            <CardContent className="p-8">
              <form onSubmit={handleRunLiveTest} className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-[11px] font-black uppercase text-slate-600">
                    Agent Referral ID *
                  </Label>
                  <Input
                    value={testReferralId}
                    onChange={(e) => setTestReferralId(e.target.value)}
                    placeholder="e.g. REF-XXXXXX"
                    className="h-11 rounded-xl border-2 border-slate-200 font-black uppercase"
                  />
                  {availableReferralIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {availableReferralIds.slice(0, 6).map((item) => (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => setTestReferralId(item.code)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black text-[10px] uppercase cursor-pointer"
                        >
                          {item.code} ({item.name})
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-black uppercase text-slate-600">Vendor Owner Name *</Label>
                    <Input
                      value={testVendorName}
                      onChange={(e) => setTestVendorName(e.target.value)}
                      placeholder="Vendor full name"
                      className="h-11 rounded-xl border-2 border-slate-200 font-bold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-black uppercase text-slate-600">Shop Name *</Label>
                    <Input
                      value={testShopName}
                      onChange={(e) => setTestShopName(e.target.value)}
                      placeholder="Shop / Business name"
                      className="h-11 rounded-xl border-2 border-slate-200 font-bold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-black uppercase text-slate-600">Mobile</Label>
                    <Input
                      value={testMobile}
                      onChange={(e) => setTestMobile(e.target.value)}
                      placeholder="9876543210"
                      className="h-11 rounded-xl border-2 border-slate-200 font-bold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-black uppercase text-slate-600">City</Label>
                    <Input
                      value={testCity}
                      onChange={(e) => setTestCity(e.target.value)}
                      placeholder="City"
                      className="h-11 rounded-xl border-2 border-slate-200 font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-black uppercase text-slate-600">Address</Label>
                    <Input
                      value={testAddress}
                      onChange={(e) => setTestAddress(e.target.value)}
                      placeholder="Shop address"
                      className="h-11 rounded-xl border-2 border-slate-200 font-bold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-black uppercase text-slate-600">Source Website</Label>
                    <Input
                      value={testWebsite}
                      onChange={(e) => setTestWebsite(e.target.value)}
                      placeholder="https://myvendorwebsite.com"
                      className="h-11 rounded-xl border-2 border-slate-200 font-bold"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={testing}
                  className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black uppercase text-xs tracking-widest"
                >
                  {testing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                  Send Live Test Vendor Sync
                </Button>

                {testResult && (
                  <div
                    className={cn(
                      'p-4 rounded-2xl border-2 text-xs font-bold',
                      testResult.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    )}
                  >
                    <p className="font-black uppercase mb-1">
                      {testResult.ok ? 'Success' : 'Failed'}
                    </p>
                    <p>{testResult.message}</p>
                  </div>
                )}
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right: Copy-Paste Code for External Website */}
        <div className="lg:col-span-6">
          <Card className="border-none shadow-2xl rounded-[36px] bg-slate-950 text-white overflow-hidden h-full flex flex-col">
            <CardHeader className="p-8 border-b border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 bg-indigo-600 rounded-2xl flex items-center justify-center">
                    <Code className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-black uppercase tracking-tight">
                      3. External Website Code
                    </CardTitle>
                    <CardDescription className="text-xs font-bold text-slate-400 mt-0.5">
                      Paste this in your existing website where vendors enter a Referral ID
                    </CardDescription>
                  </div>
                </div>

                <div className="flex gap-1.5 bg-slate-900 p-1 rounded-xl border border-white/10">
                  {(['js', 'php', 'curl'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setCodeTab(tab)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-[10px] font-black uppercase cursor-pointer transition',
                        codeTab === tab ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                      )}
                    >
                      {tab === 'js' ? 'JavaScript' : tab === 'php' ? 'PHP' : 'cURL'}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-8 space-y-6 flex-1 flex flex-col">
              <div className="rounded-2xl bg-indigo-950/60 border border-indigo-500/30 p-4 text-xs font-bold text-indigo-100 space-y-1.5">
                <p className="font-black uppercase text-indigo-300 flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5" /> कैसे काम करता है (How It Works):
                </p>
                <p>1. इस पोर्टल के हर जॉब यूज़र के पास अपना खुद का Referral ID होता है (My Referral ID पेज पर)।</p>
                <p>2. जब वह Referral ID आपकी दूसरी वेबसाइट पर कोई वेंडर डालता है, तो आपकी वेबसाइट नीचे वाला API कॉल भेजती है।</p>
                <p>3. तुरंत उस वेंडर का पूरा नाम, शॉप, मोबाइल, पता और वेबसाइट डिटेल यहाँ यूज़र के डैशबोर्ड और एडमिन पैनल में LIVE दिखने लगता है।</p>
              </div>

              <div className="relative flex-1">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => copyText(activeSnippet, 'Integration Code')}
                  className="absolute top-3 right-3 bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl font-black uppercase text-[10px]"
                >
                  <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Code
                </Button>
                <pre className="bg-black/60 p-6 pt-14 rounded-2xl border border-white/10 font-mono text-xs text-emerald-300 overflow-x-auto leading-relaxed h-full min-h-[360px]">
                  <code>{activeSnippet}</code>
                </pre>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 pt-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>
                  Cryptographically verified with single-use SHA-256 signature. Replace{' '}
                  <code className="text-white">PASTE_YOUR_WEBHOOK_SECRET_HERE</code> with your saved secret key above.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
