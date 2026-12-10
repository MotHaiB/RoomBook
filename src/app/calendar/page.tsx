import { StateMessage } from "@/components/ui/StateMessage";

// Tạm thời – S2 Lịch theo ngày (design/screens.md) sẽ thay trang này.
export default function CalendarPage() {
  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-6 px-4 py-6 md:px-6 lg:px-10">
      <h1 className="text-h1">Lịch đặt phòng</h1>
      <StateMessage icon="calendar" title="Đang xây dựng" description="Màn hình lịch theo ngày sẽ có ở bước tiếp theo." />
    </main>
  );
}
