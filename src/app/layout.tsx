import type { Metadata } from "next";
import "./globals.css";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: `${settings.venueName} — Court Booking`,
    description: settings.tagline,
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, session] = await Promise.all([getSettings(), getSession()]);

  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <SiteHeader venueName={settings.venueName} session={session} />
        <main className="flex-1">{children}</main>
        <SiteFooter venueName={settings.venueName} />
      </body>
    </html>
  );
}
