import { Works24SearchEngine } from "@/components/search/Works24SearchEngine";
import { FeaturedOpportunities } from "@/components/home/FeaturedOpportunitues";

export default function HomePage() {
  return (
    <>
      <Works24SearchEngine />
      <FeaturedOpportunities />
    </>
  );
}