import OpenAI from "openai";
import { MEDICINE_EXPLANATION_PROMPT } from "@/lib/ai/prompts";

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
        console.log(`OCR rate limited, retrying in ${wait}ms (attempt ${i + 2}/${maxRetries})`);
        await new Promise(r => setTimeout(r, wait));
        continue;
      }
      throw err;
    }
  }
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const image = formData.get("image") as File;

    if (!image) {
      return Response.json({ error: "No image provided" }, { status: 400 });
    }

    const buffer = await image.arrayBuffer();
    const base64Data = Buffer.from(buffer).toString("base64");
    const mimeType = image.type || "image/jpeg";

    // Use a vision-capable free model via OpenRouter with retry
    const completion = await callWithRetry(() =>
      client.chat.completions.create({
        model: "google/gemma-3-27b-it:free",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: MEDICINE_EXPLANATION_PROMPT },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${base64Data}`,
                },
              },
            ],
          },
        ],
      })
    );

    const text = completion.choices[0]?.message?.content || "";
    const clean = text.replace(/```json|```/g, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(clean);
    } catch {
      // Attempt to extract JSON from partial response
      const jsonMatch = clean.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Could not parse AI response as JSON");
      }
    }

    // Ensure dosageSchedule and suggestedReminderTimes always exist
    if (!parsed.dosageSchedule) {
      parsed.dosageSchedule = parsed.suggestedReminderTimes?.map((time: string) => ({
        time,
        dose: parsed.dosage?.perDose || "1 tablet",
        mealContext: time.includes("AM") ? "After breakfast" : "After dinner",
        instructions: ""
      })) || [];
    }
    if (!parsed.suggestedReminderTimes && parsed.dosageSchedule?.length) {
      parsed.suggestedReminderTimes = parsed.dosageSchedule.map((d: any) => d.time);
    }

    return Response.json(parsed);
  } catch (error: any) {
    console.error("OCR Error:", error);
    const msg = error.message || "Failed to process image";
    // Give user-friendly message for rate limits
    if (msg.includes("429") || msg.toLowerCase().includes("rate") || msg.toLowerCase().includes("quota")) {
      return Response.json({ error: "AI is busy (free tier limit). Please wait 30 seconds and try scanning again." }, { status: 429 });
    }
    return Response.json({ error: msg }, { status: 500 });
  }
}
