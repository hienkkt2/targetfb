import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API route for generating targeting
  app.post("/api/generate-target", async (req, res) => {
    try {
      const { productName } = req.body;
      const userApiKey = req.headers['x-api-key'] as string;

      if (!productName) {
        return res.status(400).json({ error: "Product name is required" });
      }

      // Priority: 1. User provided key in header, 2. Environment variable
      const apiKey = userApiKey || process.env.GEMINI_API_KEY;

      if (!apiKey) {
        return res.status(401).json({ error: "GEMINI_API_KEY is missing. Please provide it in settings or set it in the environment." });
      }

      const requestAi = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const prompt = `Bạn là một chuyên gia chạy quảng cáo Facebook Ads (Ads Manager) dày dạn kinh nghiệm. 
        Hãy tạo một chiến dịch nhắm mục tiêu (Targeting) cực kỳ CHI TIẾT và CHÍNH XÁC cho sản phẩm: "${productName}".
        
        YÊU CẦU BẮT BUỘC:
        1. **Sở thích (Interests)**: Liệt kê ít nhất 10-15 sở thích cụ thể.
        2. **Hành vi (Behaviors)**: Tập trung vào hành vi người dùng, thiết bị.
        3. **Nhân khẩu học (Demographics)**: Tập trung vào học vấn, hôn nhân, công việc.
        4. **Quy mô đối tượng (estimatedSize)**: Con số ước tính tại Việt Nam.
        5. **Audience Pointer**: 0-100.
        6. **Gợi ý nội dung**: Đưa ra một câu hook hoặc mô tả ngắn hấp dẫn cho quảng cáo.
        7. **Ngôn ngữ**: Toàn bộ nội dung trả về PHẢI là tiếng Việt. Đặc biệt phần giới tính chỉ sử dụng: "Nam", "Nữ", hoặc "Tất cả".

        Mọi thông tin phản hồi phải bằng TIẾNG VIỆT và tuân thủ đúng định dạng JSON đã yêu cầu.`;

      const response = await requestAi.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              audienceName: { type: Type.STRING },
              estimatedSize: {
                type: Type.OBJECT,
                properties: {
                  min: { type: Type.NUMBER },
                  max: { type: Type.NUMBER },
                  label: { type: Type.STRING }
                }
              },
              demographics: {
                type: Type.OBJECT,
                properties: {
                  age: {
                    type: Type.OBJECT,
                    properties: {
                      min: { type: Type.NUMBER },
                      max: { type: Type.NUMBER }
                    }
                  },
                  genders: { type: Type.ARRAY, items: { type: Type.STRING } },
                  locations: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
              },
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

      const text = response.text;
      if (!text) {
        throw new Error("No response text from Gemini");
      }
      const result = JSON.parse(text);
      res.json(result);
    } catch (error) {
      console.error("Error generating targeting:", error);
      res.status(500).json({ error: "Failed to generate targeting information. Please check your API key." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

const serverApp = startServer();
export default serverApp;
