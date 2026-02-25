import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getPrivacyPolicyById, getPrivacyPolicyIds } from '@/lib/privacy';

interface PageProps {
  params: Promise<{ privacyID: string }>;
}

export async function generateStaticParams() {
  const ids = await getPrivacyPolicyIds();
  return ids.map((id) => ({ privacyID: id }));
}

export async function generateMetadata({ params }: PageProps) {
  const { privacyID } = await params;
  const policy = await getPrivacyPolicyById(privacyID);

  if (!policy) {
    return { title: 'Bulunamadı' };
  }

  return {
    title: `${policy.title} | Sefa Cem Turan`,
    description: `Gizlilik politikası - Versiyon ${policy.version}`,
  };
}

export default async function PrivacyPolicyPage({ params }: PageProps) {
  const { privacyID } = await params;
  const policy = await getPrivacyPolicyById(privacyID);

  if (!policy) {
    notFound();
  }

  const { default: MDXContent } = await import(`@/data/privacy-wikishorts.mdx`);

  return (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <Link
        href="/privacy"
        className="text-blue-600 hover:underline mb-6 inline-block"
      >
        ← Tüm gizlilik politikalarına dön
      </Link>

      <article className="mb-8">
        <header className="mb-8">
          <h1 className="text-3xl font-bold mb-2">{policy.title}</h1>
          <div className="text-gray-600">
            <span>Versiyon: {policy.version}</span>
            <span className="mx-2">|</span>
            <span>Güncellenme: {policy.updatedAt}</span>
          </div>
        </header>

        <div className="prose prose-lg max-w-none">
          <MDXContent />
        </div>
      </article>
    </div>
  );
}
