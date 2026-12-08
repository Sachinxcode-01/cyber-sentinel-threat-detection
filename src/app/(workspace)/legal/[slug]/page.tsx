import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LEGAL_DOCUMENTS, getLegalDocumentBySlug } from '@/data/legal-compliance';
import { LegalDocumentView } from '@/features/legal/components/LegalDocumentView';

export function generateStaticParams() {
  return LEGAL_DOCUMENTS.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = getLegalDocumentBySlug(slug);
  if (!doc) {
    return { title: 'Policy Not Found' };
  }
  return {
    title: doc.title,
    description: doc.summary,
  };
}

export default async function LegalSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = getLegalDocumentBySlug(slug);
  if (!doc) {
    notFound();
  }
  return <LegalDocumentView doc={doc} />;
}
