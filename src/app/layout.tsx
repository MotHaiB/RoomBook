import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import ChatWidget from "@/components/ChatWidget";
import { BottomTabBar } from "@/components/layout/BottomTabBar";
import { TopNav } from "@/components/layout/TopNav";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: "RoomBook – Đặt phòng học",
  description: "Đặt phòng học, phòng lab và hỏi trợ lý AI.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <TopNav />
        {/* pb-24: chừa chỗ cho tab bar dưới trên mobile */}
        <div className="flex flex-1 flex-col pb-24 md:pb-0">{children}</div>
        <BottomTabBar />
        <ChatWidget />
      </body>
    </html>
  );
}
