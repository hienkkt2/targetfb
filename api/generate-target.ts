import { GoogleGenAI, Type } from "@google/genai";

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { productName } = req.body;
    const userApiKey = req.headers['x-api-key'] as string;

    if (!productName) {
      return res.status(400).json({ error: "Product name is required" });
    }

    const apiKey = userApiKey || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(401).json({ error: "GEMINI_API_KEY is missing. Please provide it in settings or the UI." });
    }

    const ai = new GoogleGenAI({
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
      4. **Quy mô đối tượng (estimatedSize)**: Con số ước tính tại Việt Nam (VD: "5M - 10M", "1.2M - 2M").
      5. **Audience Pointer**: 0-100 (0 là hẹp, 100 là rộng).
      6. **Gợi ý nội dung**: Một câu mô tả hấp dẫn.
      7. **Ngôn ngữ**: TIẾNG VIỆT. Giới tính: "Nam", "Nữ", hoặc "Tất cả".

      Mọi thông tin phản hồi phải bằng TIẾNG VIỆT và tuân thủ đúng định dạng JSON đã yêu cầu.`;

    const response = await ai.models.generateContent({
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
    return res.status(200).json(result);
  } catch (error: any) {
    console.error("Error generating targeting:", error);
    return res.status(500).json({ error: error.message || "Failed to generate targeting information." });
  }
}
