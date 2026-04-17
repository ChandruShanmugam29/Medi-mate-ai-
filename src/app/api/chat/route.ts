import OpenAI from "openai";
import { CHAT_SYSTEM_PROMPT } from "@/lib/ai/prompts";

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

async function callWithRetry(fn: () => Promise<any>, maxRetries = 3): Promise<any> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      const status = err?.status || err?.response?.status;
      if ((status === 429 || status === 400) && i < maxRetries - 1) {
        const wait = Math.pow(2, i + 1) * 1000; // 2s, 4s, 8s
        console.log(`Rate limited, retrying in ${wait}ms (attempt ${i + 2}/${maxRetries})`);
        await new Promise(r => setTimeout(r, wait));
        continue;
      }
      throw err;
    }
  }
}

export async function POST(req: Request) {
  try {
    if (!process.env.OPENROUTER_API_KEY) {
      console.error("Chat API error: OPENROUTER_API_KEY is not set");
      return new Response("AI service not configured", { status: 503 });
    }

    const { messages } = await req.json();

    if (!messages || messages.length === 0) {
      return new Response("No messages provided", { status: 400 });
    }

    // Build chat history for OpenAI-compatible API
    const chatMessages: OpenAI.ChatCompletionMessageParam[] = [
      { role: "system", content: CHAT_SYSTEM_PROMPT },
      ...messages.map((m: { role: string; content: string }) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    ];

    let fullText = "";
    let errMsg = "";
    try {
      const completion = await callWithRetry(() =>
        client.chat.completions.create({
          model: "google/gemma-3-27b-it:free",
          messages: chatMessages,
        })
      );
      fullText = completion.choices[0]?.message?.content || "";
    } catch (aiErr: unknown) {
      errMsg = aiErr instanceof Error ? aiErr.message : String(aiErr);
      console.error("OpenRouter API error:", errMsg);
    }

    if (errMsg) {
      if (errMsg.includes("429") || errMsg.toLowerCase().includes("quota") || errMsg.toLowerCase().includes("rate")) {
        return new Response(
          "⚠️ AI is busy right now (free tier limit). Please wait 30 seconds and try again.",
          { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } }
        );
      }
      return new Response(
        "I'm having trouble connecting to the AI service right now. Please try again in a moment.",
        { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } }
      );
    }

    return new Response(fullText, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (err) {
    console.error("Chat API unexpected error:", err);
    return new Response("Internal server error", { status: 500 });
  }
}
