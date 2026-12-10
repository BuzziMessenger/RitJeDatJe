import express from 'express';
import http from 'http';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.post('/api/translate', async (req, res) => {
  try {
    const { text, sourceLang, targetLang } = req.body as {
      text?: string;
      sourceLang?: string;
      targetLang?: string;
    };

    const cleanText = (text ?? '').trim();
    if (!cleanText) {
      res.status(400).json({ error: 'Geen tekst opgegeven om te vertalen.' });
      return;
    }
    if (cleanText.length > 1000) {
      res.status(400).json({ error: 'Tekst is te lang (maximaal 1000 tekens).' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live vertaalservice is momenteel niet geconfigureerd. Gebruik het offline zakboekje hieronder.',
      });
      return;
    }

    const sourceLabel = sourceLang?.trim() || 'automatisch gedetecteerde taal';
    const targetLabel = targetLang?.trim() || 'Zweeds';

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Vertaal de volgende chauffeurs- of klanttekst van ${sourceLabel} naar ${targetLabel}. Context: vrachtwagenchauffeur bij laden/lossen, douane, magazijn, terminal of onderweg met een klant.\n\nTekst:\n"${cleanText}"`,
      config: {
        systemInstruction:
          'Je bent een nauwkeurige, beleefde tolk voor internationale vrachtwagenchauffeurs en logistieke klanten. Vertaal natuurlijk en direct bruikbaar aan het laadperron of aan de balie. Geef ook een korte uitspraakhulp in het Nederlands indien nuttig.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            translatedText: {
              type: Type.STRING,
              description: 'De directe, natuurlijke vertaling in de doeltaal.',
            },
            detectedSourceLanguage: {
              type: Type.STRING,
              description: 'Naam van de herkende brontaal in het Nederlands.',
            },
            phoneticHint: {
              type: Type.STRING,
              description: 'Korte, praktische uitspraaktip voor een Nederlandse chauffeur.',
            },
            backTranslationNl: {
              type: Type.STRING,
              description: 'Terugvertaling of samenvatting in het Nederlands ter controle.',
            },
          },
          required: ['translatedText', 'detectedSourceLanguage', 'phoneticHint', 'backTranslationNl'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      translatedText?: string;
      detectedSourceLanguage?: string;
      phoneticHint?: string;
      backTranslationNl?: string;
    };

    if (!parsed.translatedText) {
      res.status(502).json({ error: 'Geen vertaling ontvangen van de vertaalservice.' });
      return;
    }

    res.json(parsed);
  } catch (err) {
    console.error('Translate API error:', err);
    const message =
      err instanceof Error ? err.message : 'Vertaling mislukt door een serverfout.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`NordicCab server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
