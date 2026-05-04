import { notFound } from 'next/navigation';
import { getPrivacyPolicyById, getPrivacyPolicyIds } from '@/lib/privacy';
import PrivacyPolicyViewer from './PrivacyPolicyViewer';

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
    title: `${policy.title} | ${policy.companyName} Privacy`,
    description: `Gizlilik politikası - Versiyon ${policy.version}`,
  };
}

export default async function PrivacyPolicyPage({ params }: PageProps) {
  const { privacyID } = await params;
  const policy = await getPrivacyPolicyById(privacyID);

  if (!policy) {
    notFound();
  }

  const { default: MDXContent } = await import(`@/data/${policy.mdx}.mdx`);

  return (
    <PrivacyPolicyViewer policy={policy}>
      <MDXContent />
    </PrivacyPolicyViewer>
  );
}
