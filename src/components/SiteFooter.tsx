export function SiteFooter({ venueName }: { venueName: string }) {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row">
        <p>
          © {new Date().getFullYear()} {venueName}. All rights reserved.
        </p>
        <p>Built with Next.js, Prisma &amp; Stripe.</p>
      </div>
    </footer>
  );
}
