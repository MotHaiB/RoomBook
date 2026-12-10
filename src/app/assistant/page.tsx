import { StateMessage } from "@/components/ui/StateMessage";

// Tạm thời – S7 Trợ lý AI (design/screens.md) sẽ thay trang này.
export default function AssistantPage() {
  return (
    <main className="mx-auto flex w-full max-w-content flex-col gap-6 px-4 py-6 md:px-6 lg:px-10">
      <h1 className="text-h1">Trợ lý AI</h1>
      <StateMessage icon="bot" title="Đang xây dựng" description="Khung chat sẽ có sau khi làm xong lịch và form đặt phòng." />
    </main>
  );
}
