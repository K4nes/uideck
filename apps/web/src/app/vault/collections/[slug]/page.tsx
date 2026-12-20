import { Suspense } from "react";
import { CollectionDetailView } from "@/features/collections/collection-detail-view";

async function CollectionDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CollectionDetailView slug={decodeURIComponent(slug)} />;
}

export default function CollectionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-6 py-12 lg:px-12" />
      }
    >
      <CollectionDetailLoader params={params} />
    </Suspense>
  );
}
