import type { Metadata } from "next";
import DemoExperience from "../case-study/DemoExperience";

export const metadata: Metadata = {
  title: "Demo | AutConnect",
  description: "Explore six professional workflows using fictional records.",
};

export default function DemoPage() {
  return <DemoExperience />;
}
