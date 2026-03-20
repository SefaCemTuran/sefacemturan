import Link from 'next/link';
import { getActivePrivacyPolicies } from '@/lib/privacy';

export default async function Home() {
  const policies = await getActivePrivacyPolicies();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16 sm:px-10">
        <div className="max-w-2xl">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.24em] text-slate-500">
            Sefa Cem Turan
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Uygulama gizlilik politikalari
          </h1>
          <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">
            Bu sayfada yayimladigim mobil uygulamalarin guncel gizlilik politikalarina
            ulasabilirsiniz.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {policies.map((policy) => (
            <Link
              key={policy.id}
              href={`/privacy/${policy.id}`}
              className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                  Aktif
                </span>
                <span className="text-xs text-slate-400">{policy.updatedAt}</span>
              </div>

              <h2 className="mt-5 text-xl font-semibold text-slate-950 transition group-hover:text-slate-700">
                {policy.title}
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-600">
                Surum {policy.version} yayinda. Ayrintili politika metnini goruntulemek icin
                tiklayin.
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-10">
          <Link
            href="/privacy"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 transition hover:text-slate-950"
          >
            Tum gizlilik politikalarini gor
          </Link>
        </div>
      </div>
    </main>
  );
}
