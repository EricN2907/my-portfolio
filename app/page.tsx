import Portfolio from "@/components/Portfolio";
import { publishedContent } from "@/lib/server/content";
export default async function Home(){return <Portfolio content={await publishedContent()}/>;}
