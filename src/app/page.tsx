import Link from "next/link";

// Tạm thời – sẽ thay bằng S1 (Danh sách phòng), xem design/screens.md.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-content flex-1 flex-col gap-4 px-4 py-8 md:px-6 lg:px-10">
      <h1 className="text-h1">Đặt phòng học</h1>
      <p className="text-text-muted">Giao diện đang được xây dựng.</p>
      <Link href="/styleguide" className="text-label text-primary underline-offset-4 hover:underline">
        Xem design tokens →
      </Link>
    </main>
  );
}
