import { EmployerKanbanAtsView } from "@/components/employer/EmployerKanbanAtsView";

export const instant = false;

interface EmployerAtsPageProps {
  params: Promise<{ listingId: string }>;
}

export default async function EmployerAtsPage({
  params,
}: EmployerAtsPageProps) {
  const { listingId } = await params;
  return <EmployerKanbanAtsView listingId={listingId} />;
}