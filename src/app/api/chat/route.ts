import { GoogleGenAI } from "@google/genai";
import { DEFAULT_MODEL, parseChatRequest, runChat } from "@/lib/chat";
import * as store from "@/lib/store";

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return Response.json({ error: "Chatbot chưa được cấu hình (thiếu GEMINI_API_KEY)." }, { status: 500 });

  const body = await request.json().catch(() => null);
  const parsed = parseChatRequest(body);
  if ("error" in parsed) return Response.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await runChat(parsed.messages, {
      ai: new GoogleGenAI({ apiKey }),
      deps: store,
      model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
    });
    return Response.json(result);
  } catch (err) {
    console.error("[api/chat]", err);
    return Response.json({ error: "Chatbot đang bận, bạn thử lại sau nhé." }, { status: 502 });
  }
}
