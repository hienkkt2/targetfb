import express from "express";
import { GoogleGenAI } from "@google/genai";
import { Type } from "@google/genai";

const app = express();
app.use(express.json());

// API route for generating targeting
app.post("/api/generate-target", async (req, res) => {
  try {
    const { productName } = req.body;
    const userApiKey = req.headers['x-api-key'] as string;

    if (!productName) {
      return res.status(400).json({ error: "Product name is required" });
    }

    const apiKey = userApiKey || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(401).json({ error: "GEMINI_API_KEY is missing." });
    }

    const genAI = new GoogleGenAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash", // Dùng model ổn định nhất cho Vercel
    });

    const prompt = `Bạn là một chuyên gia chạy quảng cáo Facebook Ads. Hãy tạo chiến dịch nhắm mục tiêu cho: "${productName}". 
    Yêu cầu: Sở thích (10-15), Hành vi, Nhân khẩu học, Quy mô ước tính, Audience Pointer (0-100), Gợi ý nội dung. 
    Trả về định dạng JSON tiếng Việt.`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            estimatedSize: { type: Type.STRING },
            gender: { type: Type.STRING },
            ageRange: { type: Type.STRING },
            locations: { type: Type.ARRAY, items: { type: Type.STRING } },
            detailedTargeting: {
              type: Type.OBJECT,
              properties: {
                interests: { type: Type.ARRAY, items: { type: Type.STRING } },
                behaviors: { type: Type.ARRAY, items: { type: Type.STRING } },
                demographics: { type: Type.ARRAY, items: { type: Type.STRING } }
              }
            },
            adContentBrief: { type: Type.STRING },
            audiencePointer: { type: Type.NUMBER }
          }
        }
      }
    });

    res.json(JSON.parse(result.response.text()));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default app;
