
import { GoogleGenAI, Type } from "@google/genai";

/**
 * محرك التجزئة الفائق - مصمم للتعامل مع ملفات JSON الضخمة والنصوص المليونية
 */
const chunkText = (text: string, size: number = 20000): string[] => {
  const chunks: string[] = [];
  // تقسيم ذكي يحاول عدم كسر أسطر الـ JSON أو الفقرات
  let startIndex = 0;
  while (startIndex < text.length) {
    let endIndex = startIndex + size;
    if (endIndex < text.length) {
      // البحث عن أقرب نهاية سطر لضمان عدم كسر البيانات
      const lastNewline = text.lastIndexOf('\n', endIndex);
      if (lastNewline > startIndex) {
        endIndex = lastNewline;
      }
    }
    chunks.push(text.substring(startIndex, endIndex));
    startIndex = endIndex;
  }
  return chunks;
};

const processSingleChunk = async (ai: any, chunk: string): Promise<any[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{
        parts: [{
          text: `حلل البيانات التالية واستخرج منها قائمة المنتجات بدقة 100%. 
          يجب أن يكون الرد JSON Array حصراً.
          المفاتيح المطلوبة (مختصرة للسرعة):
          n: الاسم، p: السعر الأساسي، s: سعر العرض (إن وجد)، k: SKU، d: وصف HTML احترافي، m: ميتا ديسكربشن SEO، u: رابط الصورة.
          
          البيانات المتاحة: ${chunk}`
        }]
      }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              n: { type: Type.STRING },
              p: { type: Type.NUMBER },
              s: { type: Type.NUMBER },
              k: { type: Type.STRING },
              d: { type: Type.STRING },
              m: { type: Type.STRING },
              u: { type: Type.STRING }
            },
            required: ["n", "p", "d"]
          }
        },
        systemInstruction: "أنت خبير في هيكلة بيانات التجارة الإلكترونية الضخمة. وظيفتك هي تحويل النصوص والـ JSON غير المنظم إلى بيانات نظيفة جاهزة للمتاجر. لا تخرج عن التنسيق المطلوب أبداً."
      }
    });

    const text = response.text;
    if (!text) return [];
    
    const parsed = JSON.parse(text.trim());
    return parsed.map((item: any) => ({
      name: item.n || "منتج غير مسمى",
      price: Number(item.p) || 0,
      sale_price: Number(item.s) || 0,
      sku: item.k || `SKU-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      description: item.d || "",
      meta_description: item.m || item.n || "",
      thumb: item.u || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=1000&auto=format&fit=crop",
      slug: (item.n || "").toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')
    }));
  } catch (err) {
    console.error("Chunk Processing Error:", err);
    return [];
  }
};

export const processMegaDataWithAI = async (
  input: string,
  onProgress: (current: number, total: number) => void
): Promise<any[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const chunks = chunkText(input);
  let results: any[] = [];

  for (let i = 0; i < chunks.length; i++) {
    onProgress(i + 1, chunks.length);
    const chunkData = await processSingleChunk(ai, chunks[i]);
    results = [...results, ...chunkData];
  }

  return results;
};
