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
  const content = policy.content;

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
          {content.split('\n').map((line, i) => {
            if (line.startsWith('# ')) {
              return <h1 key={i} className="text-2xl font-bold mt-6 mb-4">{line.slice(2)}</h1>;
            }
            if (line.startsWith('## ')) {
              return <h2 key={i} className="text-xl font-bold mt-5 mb-3">{line.slice(3)}</h2>;
            }
            if (line.startsWith('### ')) {
              return <h3 key={i} className="text-lg font-semibold mt-4 mb-2">{line.slice(4)}</h3>;
            }
            if (line.startsWith('**') && line.endsWith('**')) {
              return <p key={i} className="font-bold my-2">{line.slice(2, -2)}</p>;
            }
            if (line.startsWith('* ') || line.startsWith('- ')) {
              return <li key={i} className="ml-4 my-1">{line.slice(2)}</li>;
            }
            if (line.trim() === '---') {
              return <hr key={i} className="my-6" />;
            }
            if (line.trim() === '') {
              return <br key={i} />;
            }
            if (line.includes('[') && line.includes('](')) {
              const parts = line.split(/(\[[^\]]+\]\([^)]+\))/);
              return (
                <p key={i} className="my-2">
                  {parts.map((part, j) => {
                    const linkMatch = part.match(/\[([^\]]+)\]\(([^)]+)\)/);
                    if (linkMatch) {
                      return (
                        <a key={j} href={linkMatch[2]} className="text-blue-600 hover:underline">
                          {linkMatch[1]}
                        </a>
                      );
                    }
                    return part;
                  })}
                </p>
              );
            }
            return <p key={i} className="my-2">{line}</p>;
          })}
        </div>
      </article>
    </div>
  );
}
