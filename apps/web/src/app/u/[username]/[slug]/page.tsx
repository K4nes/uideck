import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { loadPublicCollection } from "@/features/collections/public-collection-server";
import { PublicCollectionView } from "@/features/collections/public-collection-view";

interface PublicShelfPageProps {
  params: Promise<{ username: string; slug: string }>;
}

export async function generateMetadata({
  params,
}: PublicShelfPageProps): Promise<Metadata> {
  const { username, slug } = await params;
  const shelf = await loadPublicCollection(
    decodeURIComponent(username),
    decodeURIComponent(slug),
  );

  if (!shelf) {
    return {
      title: "Collection not found — UIDeck",
      robots: { index: false, follow: false },
    };
  }

  const title = `${shelf.collection.name} — @${shelf.username} · UIDeck`;
  const countLabel =
    shelf.collection.itemCount === 1
      ? "1 UI library"
      : `${shelf.collection.itemCount} UI libraries`;
  const description = `${countLabel} curated by @${shelf.username} on UIDeck.`;
  const firstImage = shelf.libraries.find((item) => item.screenshotUrl)
    ?.screenshotUrl;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      ...(firstImage ? { images: [{ url: firstImage }] } : {}),
    },
    twitter: {
      card: firstImage ? "summary_large_image" : "summary",
      title,
      description,
      ...(firstImage ? { images: [firstImage] } : {}),
    },
  };
}

async function PublicShelfLoader({ params }: PublicShelfPageProps) {
  const { username, slug } = await params;
  const shelf = await loadPublicCollection(
    decodeURIComponent(username),
    decodeURIComponent(slug),
  );

  if (!shelf) {
    notFound();
  }

  return <PublicCollectionView shelf={shelf} />;
}

export default function PublicShelfPage({ params }: PublicShelfPageProps) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" aria-busy="true" />}>
      <PublicShelfLoader params={params} />
    </Suspense>
  );
}
