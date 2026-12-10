import type { Metadata } from "next";
import { AssistantView } from "@/components/chat/AssistantView";

export const metadata: Metadata = { title: "Trợ lý AI – RoomBook" };

/** S7 – Trợ lý AI toàn màn hình (design/screens.md). */
export default function AssistantPage() {
  return <AssistantView />;
}
