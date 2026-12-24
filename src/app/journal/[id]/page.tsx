import { EssayView } from "@/components/EssayView";

export default async function EssayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EssayView id={id} />;
}
