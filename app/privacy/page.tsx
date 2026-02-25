import Link from 'next/link';
import { getAllPrivacyPolicies } from '@/lib/privacy';

export const metadata = {
  title: 'Gizlilik Politikaları | Sefa Cem Turan',
  description: 'Tüm gizlilik politikaları listesi',
};

export default async function PrivacyListPage() {
  const policies = await getAllPrivacyPolicies();

  return (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <h1 className="text-3xl font-bold mb-8">Gizlilik Politikaları</h1>

      <div className="space-y-4">
        {policies.map((policy) => (
          <Link
            key={policy.id}
            href={`/privacy/${policy.id}`}
            className="block p-6 border rounded-lg hover:border-blue-500 transition-colors"
          >
            <div className="flex justify-between items-start mb-2">
              <h2 className="text-xl font-semibold">{policy.title}</h2>
              {policy.isActive && (
                <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">
                  Aktif
                </span>
              )}
            </div>
            <div className="text-gray-600 text-sm">
              <span>Versiyon {policy.version}</span>
              <span className="mx-2">•</span>
              <span>{policy.updatedAt}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
