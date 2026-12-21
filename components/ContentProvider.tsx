"use client";
import { createContext, useContext } from "react";
import { defaultContent } from "@/lib/default-content";
import type { PortfolioContent } from "@/lib/models";
const Context = createContext<PortfolioContent>(defaultContent);
export const useContent = () => useContext(Context);
export default function ContentProvider({
  content,
  children,
}: {
  content: PortfolioContent;
  children: React.ReactNode;
}) {
  return <Context.Provider value={content}>{children}</Context.Provider>;
}
