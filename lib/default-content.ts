import initial from "@/data/initial-content.json";
import { contentSchema } from "./models";
export const defaultContent = contentSchema.parse(initial);
