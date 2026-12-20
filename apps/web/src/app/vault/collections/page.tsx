import type { Metadata } from "next";
import { CollectionsShelfView } from "@/features/collections/collections-shelf-view";

export const metadata: Metadata = {
  title: "Collections · UIDeck",
};

export default function CollectionsPage() {
  return <CollectionsShelfView />;
}
