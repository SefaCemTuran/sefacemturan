import { promises as fs } from 'fs';
import { join } from 'path';
import { PrivacyPolicy } from '@/types';

async function getDataFile() {
  const filePath = join(process.cwd(), 'data/privacy-policies.json');
  const file = await fs.readFile(filePath, 'utf8');
  return JSON.parse(file) as PrivacyPolicy[];
}

export async function getPrivacyPolicyById(id: string): Promise<PrivacyPolicy | undefined> {
  const policies = await getDataFile();
  return policies.find((policy) => policy.id === id);
}

export async function getAllPrivacyPolicies(): Promise<PrivacyPolicy[]> {
  const policies = await getDataFile();
  return policies;
}

export async function getActivePrivacyPolicies(): Promise<PrivacyPolicy[]> {
  const policies = await getDataFile();
  return policies.filter((policy) => policy.isActive);
}

export async function getPrivacyPolicyIds(): Promise<string[]> {
  const policies = await getDataFile();
  return policies.map((policy) => policy.id);
}
