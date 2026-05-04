import Link from 'next/link';
import { getAllPrivacyPolicies } from '@/lib/privacy';

export const metadata = {
  title: 'Privacy Policies | Legal Tech',
  description: 'Master list of all privacy policies',
};

export default async function PrivacyListPage() {
  const policies = await getAllPrivacyPolicies();

  return (
    <div className="min-h-screen bg-[var(--bg-paper)] text-[var(--foreground)] font-[var(--font-serif)]">
      <div className="max-w-[1200px] mx-auto py-16 px-6 lg:px-8">
        <header className="mb-16 max-w-2xl">
          <Link href="/" className="inline-flex items-center text-sm font-[var(--font-mono)] text-[var(--text-secondary)] hover:text-[var(--navy)] transition-colors mb-6">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Home
          </Link>
          <h1 className="font-[var(--font-display)] text-4xl lg:text-5xl font-bold text-[var(--navy)] tracking-tight mb-4">
            Legal & Privacy Center
          </h1>
          <p className="text-lg text-[var(--text-secondary)]">
            Review the privacy policies and data practices for all our products and services.
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {policies.map((policy) => (
            <Link
              key={policy.id}
              href={`/privacy/${policy.id}`}
              className="group flex flex-col bg-[var(--sidebar-bg)] border border-[var(--border)] rounded-2xl p-6 lg:p-8 hover:border-[var(--navy)] hover:shadow-lg transition-all duration-300 relative overflow-hidden h-full"
            >
              {/* Top Accent Line */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--navy)] to-[var(--amber)] opacity-0 group-hover:opacity-100 transition-opacity" />

              <div className="flex justify-between items-start mb-6">
                <div className="font-[var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--navy)] bg-[var(--navy-light)] px-3 py-1 rounded-full">
                  {policy.companyName}
                </div>
                <div className="flex gap-2">
                  <span className="font-[var(--font-mono)] text-[10px] px-2 py-1 rounded-md border border-[var(--border)] text-[var(--text-secondary)]">
                    {policy.language}
                  </span>
                  <span className={`text-[10px] px-2 py-1 rounded-md font-[var(--font-mono)] uppercase tracking-wider ${
                    policy.status === "Active" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                    policy.status === "Draft" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                    "bg-slate-50 text-slate-700 border border-slate-200"
                  }`}>
                    {policy.status}
                  </span>
                </div>
              </div>

              <h2 className="font-[var(--font-display)] text-2xl font-bold text-[var(--navy)] mb-4 group-hover:text-[var(--amber)] transition-colors leading-snug">
                {policy.title}
              </h2>

              {policy.tldr && policy.tldr[0] && (
                <p className="text-sm text-[var(--text-secondary)] mb-8 line-clamp-3 leading-relaxed flex-1">
                  {policy.tldr[0]}
                </p>
              )}

              <div className="mt-auto border-t border-[var(--border)] pt-4 flex justify-between items-center text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
                <span>v{policy.version}</span>
                <span className="flex items-center">
                  Updated {policy.updatedAt}
                  <svg className="w-4 h-4 ml-2 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-[var(--navy)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
