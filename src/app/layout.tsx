
import type { ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { Inter, Poppins } from 'next/font/google';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from '@/firebase';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { DashboardShell } from '@/components/DashboardShell';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '600', '700', '900'],
  variable: '--font-headline',
});

export const metadata: Metadata = {
  title: 'JobConnect Pro',
  description: 'Unified Recruitment & Partner Network Portal',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

/**
 * Root Layout (Server Component)
 * 
 * Handles the base HTML structure and font variables.
 * Client-side logic is moved to DashboardShell to prevent hydration errors.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable}`} suppressHydrationWarning>
      <body className="bg-slate-50 dark:bg-[#060b16] text-slate-900 dark:text-slate-100 min-h-[100dvh] w-full overflow-x-hidden antialiased transition-colors duration-300" suppressHydrationWarning>
        <ThemeProvider>
          <FirebaseClientProvider>
            <AuthProvider>
              <DashboardShell>
                {children}
              </DashboardShell>
              <Toaster />
            </AuthProvider>
          </FirebaseClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
