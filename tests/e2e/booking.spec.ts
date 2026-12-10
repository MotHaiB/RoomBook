import { expect, test, type Page } from "@playwright/test";

/** Ngày mở cửa (thứ Hai–thứ Bảy) sau hôm nay `offset` ngày trở lên – không phụ thuộc giờ chạy test. */
function openDay(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const pad = (h: number) => `${String(h).padStart(2, "0")}:00`;

async function openForm(page: Page, date: string, room: string, hours: number[]) {
  await page.goto(`/calendar?date=${date}&room=${room}`);
  for (const h of hours) await page.getByTestId(`slot-${room}-${h}`).click();
  await page.getByTestId("open-booking-form").click();
  await expect(page.getByTestId("booking-form")).toBeVisible();
}

test.describe("Đặt phòng (S3/S4)", () => {
  test("đặt thành công: toast, màn thành công, slot thành 'Của bạn'", async ({ page }, info) => {
    const date = openDay(2);
    const hour = info.project.name === "mobile" ? 7 : 10; // mỗi project một khung 2 tiếng riêng, không chồng nhau
    await openForm(page, date, "A101", [hour, hour + 1]);

    const submit = page.getByTestId("submit-booking");
    await expect(submit).toBeDisabled(); // chưa nhập tên
    await page.getByTestId("booked-by-input").fill("Nguyễn Văn E2E");
    await submit.click();

    await expect(page.getByTestId("booking-success")).toContainText("Đặt phòng thành công!");
    await expect(page.getByTestId("toast-success")).toHaveText(`Đã đặt A101 · ${pad(hour)}–${pad(hour + 2)}`);

    await page.getByRole("button", { name: "Xong" }).click();
    await expect(page.getByTestId("booking-form")).toBeHidden();
    await expect(page.getByTestId(`slot-A101-${hour}`)).toHaveAttribute("aria-label", /của bạn/);
  });

  test("vượt sức chứa: báo lỗi, gợi ý phòng đủ chỗ", async ({ page }) => {
    await openForm(page, openDay(2), "B201", [16]);
    await page.getByTestId("attendees-input").fill("12");
    await page.getByTestId("attendees-input").blur();

    await expect(page.getByText("B201 chỉ chứa tối đa 8 người.")).toBeVisible();
    await page.getByTestId("booked-by-input").fill("Nhóm E2E");
    await expect(page.getByTestId("submit-booking")).toBeDisabled();

    await page.getByTestId("suggest-A101").click();
    await expect(page.getByLabel("Phòng", { exact: true })).toHaveValue("A101");
    await expect(page.getByTestId("submit-booking")).toBeEnabled();
  });

  test("trùng giờ: banner lỗi 409 và gợi ý phòng khác", async ({ page, request }, info) => {
    const date = openDay(3);
    const hour = info.project.name === "mobile" ? 13 : 14;
    await openForm(page, date, "A102", [hour]);
    await page.getByTestId("booked-by-input").fill("Người chậm chân");

    // Người khác đặt đúng khung đó trong lúc form đang mở.
    const res = await request.post("/api/bookings", {
      data: {
        roomId: "A102",
        bookedBy: "Người nhanh tay",
        start: `${date}T${pad(hour)}`,
        end: `${date}T${pad(hour + 1)}`,
        attendees: 2,
      },
    });
    expect(res.status()).toBe(201);

    await page.getByTestId("submit-booking").click();
    const banner = page.getByTestId("booking-error");
    await expect(banner).toContainText(`Khung ${pad(hour)}–${pad(hour + 1)} ở A102 vừa có người đặt.`);
    await expect(banner.getByTestId("suggest-B201")).toBeVisible();
    await expect(banner.getByRole("button", { name: "Chọn giờ khác" })).toBeVisible();

    // Chọn phòng gợi ý rồi gửi lại → thành công.
    await banner.getByTestId("suggest-B201").click();
    await page.getByTestId("submit-booking").click();
    await expect(page.getByTestId("toast-success")).toHaveText(`Đã đặt B201 · ${pad(hour)}–${pad(hour + 1)}`);
  });
});
