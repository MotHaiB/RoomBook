import { Suspense } from "react";
import { CalendarView } from "@/components/calendar/CalendarView";
import { TimeGridSkeleton } from "@/components/calendar/TimeGrid";

// CalendarView đọc ?date=&room= bằng useSearchParams → bọc Suspense để trang vẫn prerender được khung.
export default function CalendarPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-content px-4 py-4 md:px-6 lg:px-10 lg:py-8">
          <TimeGridSkeleton columns={1} />
        </main>
      }
    >
      <CalendarView />
    </Suspense>
  );
}
