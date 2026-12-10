import { expect, test, type Page, type Route } from "@playwright/test";

/** Giả lập /api/chat – E2E không gọi Gemini thật. Trả lần lượt các phản hồi trong `replies`. */
async function mockChat(page: Page, replies: Array<{ status: number; body: object; delayMs?: number }>) {
  const bodies: unknown[] = [];
  let i = 0;
  await page.route("**/api/chat", async (route: Route) => {
    bodies.push(route.request().postDataJSON());
    const r = replies[Math.min(i++, replies.length - 1)];
    if (r.delayMs) await new Promise((res) => setTimeout(res, r.delayMs));
    await route.fulfill({ status: r.status, contentType: "application/json", body: JSON.stringify(r.body) });
  });
  return bodies;
}

const messages = (page: Page) => page.getByTestId("chat-messages");

test.describe("Trợ lý AI (S7)", () => {
  test("chip gợi ý gửi luôn, hiện đang trả lời rồi câu trả lời", async ({ page }) => {
    const bodies = await mockChat(page, [
      { status: 200, body: { reply: "A102 và B201 còn trống chiều mai.", bookingCreated: false }, delayMs: 400 },
    ]);
    await page.goto("/assistant");
    await expect(page.getByRole("heading", { name: "Mình giúp gì cho bạn?" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mở trợ lý đặt phòng" })).toHaveCount(0); // không có nút nổi trùng

    await page.getByRole("button", { name: "Chiều mai còn phòng nào cho 6 người?" }).click();
    await expect(messages(page)).toContainText("Chiều mai còn phòng nào cho 6 người?");
    await expect(page.getByTestId("chat-typing")).toBeVisible();
    await expect(messages(page)).toContainText("A102 và B201 còn trống chiều mai.");
    await expect(page.getByTestId("chat-typing")).toHaveCount(0);
    expect(bodies[0]).toEqual({ messages: [{ role: "user", content: "Chiều mai còn phòng nào cho 6 người?" }] });
  });

  test("Enter gửi, Shift+Enter xuống dòng; nút gửi khoá khi rỗng", async ({ page }) => {
    const bodies = await mockChat(page, [{ status: 200, body: { reply: "Chào bạn!", bookingCreated: false } }]);
    await page.goto("/assistant");
    const input = page.getByTestId("chat-input");
    await expect(page.getByTestId("chat-send")).toBeDisabled();

    await input.fill("Dòng 1");
    await input.press("Shift+Enter");
    await input.pressSequentially("Dòng 2");
    await expect(input).toHaveValue("Dòng 1\nDòng 2");
    await input.press("Enter");

    await expect(messages(page)).toContainText("Chào bạn!");
    await expect(input).toHaveValue("");
    expect(bodies[0]).toEqual({ messages: [{ role: "user", content: "Dòng 1\nDòng 2" }] });
  });

  test("lỗi: bong bóng 'Trợ lý đang bận' + Gửi lại thành công", async ({ page }) => {
    const bodies = await mockChat(page, [
      { status: 502, body: { error: "Chatbot đang bận" } },
      { status: 200, body: { reply: "Nội quy: giữ trật tự, tắt đèn khi về.", bookingCreated: false } },
    ]);
    await page.goto("/assistant");
    await page.getByRole("button", { name: "Nội quy phòng lab là gì?" }).click();

    const error = page.getByTestId("chat-error");
    await expect(error).toContainText("Trợ lý đang bận, bạn thử lại nhé");
    await error.getByRole("button", { name: "Gửi lại" }).click();

    await expect(messages(page)).toContainText("Nội quy: giữ trật tự");
    await expect(error).toHaveCount(0);
    expect(bodies[1]).toEqual(bodies[0]); // gửi lại đúng hội thoại cũ
  });

  test("hội thoại dùng chung với nút chat nổi ở trang khác", async ({ page }) => {
    await mockChat(page, [{ status: 200, body: { reply: "Bạn muốn đặt phòng nào?", bookingCreated: false } }]);
    await page.goto("/assistant");
    await page.getByTestId("chat-input").fill("Mình muốn đặt phòng");
    await page.getByTestId("chat-input").press("Enter");
    await expect(messages(page)).toContainText("Bạn muốn đặt phòng nào?");

    await page.goto("/");
    await page.getByRole("button", { name: "Mở trợ lý đặt phòng" }).click();
    const widget = page.getByTestId("chat-widget");
    await expect(widget).toContainText("Mình muốn đặt phòng");
    await expect(widget).toContainText("Bạn muốn đặt phòng nào?");

    await widget.getByRole("button", { name: "Cuộc trò chuyện mới" }).click();
    await expect(widget.getByRole("heading", { name: "Mình giúp gì cho bạn?" })).toBeVisible();
  });
});
