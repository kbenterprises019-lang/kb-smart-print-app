import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(createGeminiClient()) });
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI service key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { mode, message, history } = req.body as {
      mode?: 'tech' | 'support';
      message?: string;
      history?: Array<{ role: 'user' | 'model'; text: string }>;
    };

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const systemInstruction =
      mode === 'tech'
        ? 'You are the KB Smart Print AI Technical Assistant. Help users format PDF, Word, Excel, PowerPoint documents, configure A4/A3 double-sided prints on Canon imageRUNNER ADVANCE 6575 III and Epson L3110, use Kannada Unicode fonts cleanly, and solve layout/margin/DPI questions. Reply concisely in plain readable prose or short steps. If the user writes in Kannada, reply in Kannada.'
        : 'You are KB Smart Print AI Customer Support. Help customers with orders, 24/7 cloud print queue behavior (orders wait safely when shop PC is offline and auto-print when back online), UPI verification, pricing (B&W A4 double-sided ₹1/page, single-sided ₹2/page, A3 is 2x; Colour A4 double-sided ₹8/page, single-sided ₹10/page; promo code KBSTUDY10 gives 10% off 100+ sheets), pickup QR codes, and 24-hour file auto-deletion. Be friendly and concise. If the user writes in Kannada, reply in Kannada.';

    const conversationContext = Array.isArray(history)
      ? history
          .slice(-8)
          .map((turn) => `${turn.role === 'user' ? 'User' : 'Assistant'}: ${turn.text}`)
          .join('\n')
      : '';

    const fullPrompt = conversationContext
      ? `${conversationContext}\nUser: ${message.trim()}\nAssistant:`
      : message.trim();

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: fullPrompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Empty response received from AI service.' });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reach AI service.';
      console.error('[/api/ai/chat] error:', msg);
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/ocr', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI OCR key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { imageDataUrl, languageHint } = req.body as {
      imageDataUrl?: string;
      languageHint?: string;
    };

    if (!imageDataUrl || typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
      res.status(400).json({ error: 'A valid base64 image data URL is required.' });
      return;
    }

    const commaIndex = imageDataUrl.indexOf(',');
    const meta = imageDataUrl.slice(5, commaIndex);
    const mimeType = meta.split(';')[0] || 'image/jpeg';
    const base64Data = imageDataUrl.slice(commaIndex + 1);

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: `Extract all visible text accurately from this image, preserving paragraphs and line breaks. ${languageHint ? `Language hint: ${languageHint}.` : 'Support both English and Kannada (ಕನ್ನಡ) Unicode text.'} Return only the extracted text without commentary.`,
          },
        ],
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const extracted = interaction.output_text?.trim() || '';
      res.json({ text: extracted });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'OCR extraction failed.';
      console.error('[/api/ai/ocr] error:', msg);
      res.status(502).json({ error: msg });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KB Smart Print server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
