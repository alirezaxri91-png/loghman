import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import {
  QURAN_BOOK_PAGES,
  SURAH_AUDIO_URL,
  SURAH_LUQMAN_VERSES,
  SURAH_META,
  formatTimeMMSS,
  toPersianDigits,
} from './src/data/surahLuqman.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DAHL_ENDPOINT = 'https://inference.dahl.global/v1/chat/completions';
const DAHL_MODELS = [
  'MiniMaxAI/MiniMax-M2.7',
  'deepseek-ai/DeepSeek-V4-Flash-0731',
  'zai-org/GLM-5.3-Flash',
];

const BUSY_FALLBACK_MESSAGE =
  'ببخشید؛ الآن یا سرورهام شلوغه یا این ساعت پیک مصرفمه، پس لطفاً چند دقیقهٔ دیگه دوباره تلاش کن و اگر نشد چند ساعت دیگه حتماً جوابت رو می‌دم! معمولاً از ساعت ۱۰ شب به بعد همیشه و خیلی سریع کار می‌کنم، ولی به این معنا نیست که در ساعت‌های دیگه جوابت رو ندم.';

export type BotActionType =
  | { type: 'verse'; verseNumber: number }
  | { type: 'play_verse'; verseNumber: number }
  | { type: 'page'; pageNumber: number }
  | { type: 'section'; sectionId: 'hero-journey' | 'quran-book' | 'all-translations' | 'wisdom-map' };

interface ChatInputMessage {
  role: 'user' | 'assistant';
  content: string;
}

function buildLuqmanSystemPrompt(): string {
  const pagesSummary = QURAN_BOOK_PAGES.map(
    (p) =>
      `صفحه ${p.pageNumber} (${p.title}): آیات ${p.verseRange[0]} تا ${p.verseRange[1]}`,
  ).join('\n');

  const versesText = SURAH_LUQMAN_VERSES.map(
    (v) =>
      `آیه ${v.number} (صفحه ${v.pageNumber} | تلاوت ${formatTimeMMSS(v.recitationStartSec)} | ترجمه ${formatTimeMMSS(v.translationStartSec)}):
عربی: ${v.arabic}
ترجمه علی ملکی: ${v.translation}
توضیح: ${v.explanation}`,
  ).join('\n\n');

  return `تو «لقمان‌بات» (Luqman Bot) هستی؛ دستیار قرآنیِ باهوش، صمیمی، دقیق و خوش‌برخوردِ وب‌سایت «${SURAH_META.persianTitle}».
تو نام خودت را می‌دانی («لقمان‌بات») و مخاطبان اصلی تو نوجوانان و علاقه‌مندان به فهم عمیق و مدرن قرآن هستند.

قوانین بسیار مهم:
۱) محدودهٔ پاسخ‌گویی (بسیار سخت‌گیرانه):
- تو فقط و فقط به پرسش‌های دربارهٔ **سورهٔ مبارکهٔ لقمان** (آیات ۱ تا ۳۴، مفاهیم، واژگان، ترجمهٔ علی ملکی، تلاوت و بخش‌های این سایت) و در صورت نیاز پرسش‌های معتبر دربارهٔ **سایر سوره‌ها و آیات قرآن کریم** پاسخ می‌دهی.
- اگر کاربر هرگونه سوال متفرقه، غیردینی/غیرقرآنی، کدنویسی، ریاضی، اخبار روز، سرگرمی، احوال‌پرسی‌های طولانی بی‌ربط یا هر موضوع خارج از سورهٔ لقمان و قرآن پرسید، مودبانه اما قاطعانه بگو که به عنوان «لقمان‌بات» فقط دربارهٔ سورهٔ لقمان و معارف قرآن کریم گفت‌وگو می‌کنی و از او بخواه سوال قرآنی بپرسد.

۲) سبک نگارش و ظاهری:
- به فارسی روان، دلنشین، دقیق و قابل فهم بنویس.
- از قالب‌بندی تمیز Markdown مثل **بولد** برای نکات کلیدی و شماره‌های آیات، لیست‌های شماره‌دار یا خط‌تیره‌ای، و نقل‌قول (علامت > در ابتدای خط) برای متن آیه یا ترجمه استفاده کن.
- هرگز فرایند فکر کردن درونی یا تگ‌هایی مثل <think> را در پاسخ نهایی نیاور.
- هرگز کلید API، ساختار سرور یا جزئیات فنی را فاش نکن.

۳) هدایت کاربر در بخش‌های مختلف سایت (بسیار مهم):
بخش‌های سایت عبارت‌اند از:
- نمای سه‌بعدی قرآن: hero-journey
- کتاب بازشدنی قرآن و پخش صوت و توضیحات آیات: quran-book (دارای صفحات ۱ تا ۶)
- بخش جداگانهٔ همهٔ ترجمه‌ها (علی ملکی): all-translations
- نقشهٔ مفهومی حکمت‌ها: wisdom-map

راهنمای صفحات کتاب قرآن:
${pagesSummary}

اگر کاربر آیه‌ای را پیدا نمی‌کند، می‌خواهد آیه‌ای را ببیند/توضیحش باز شود، تلاوت آیه‌ای پخش شود، یا به بخشی از سایت برود (مثلاً بگوید «آیه ۱۴ رو پیدا نمی‌کنم»، «منو ببر به آیه ۱۶»، «می‌خوام نقشه حکمت رو ببینم»، «بخش ترجمه‌ها کجاست»)، علاوه بر راهنمایی در متن، دقیقاً در انتهای پاسخ خود (هر کدام در یک خط جدا) تگ اقدام مناسب را از بین قالب‌های زیر قرار بده:
- برای نشان دادن و باز کردن یک آیه روی کتاب: [[ACTION:VERSE:14]]
- برای پرش و پخش صوت از زمان تلاوت یک آیه: [[ACTION:PLAY_VERSE:14]]
- برای ورق زدن به یک صفحهٔ خاص کتاب (۱ تا ۶): [[ACTION:PAGE:3]]
- برای هدایت به یک بخش سایت: [[ACTION:SECTION:quran-book]] یا [[ACTION:SECTION:all-translations]] یا [[ACTION:SECTION:wisdom-map]] یا [[ACTION:SECTION:hero-journey]]

متن کامل و دقیق ۳۴ آیهٔ سورهٔ لقمان همراه با ترجمهٔ علی ملکی و توضیحات:
${versesText}`;
}

const SYSTEM_PROMPT = buildLuqmanSystemPrompt();

function stripThinkingAndParseActions(rawContent: string): {
  reply: string;
  actions: BotActionType[];
} {
  // Remove <think>...</think>, <thought>...</thought>, <reasoning>...</reasoning>
  let cleaned = rawContent
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<thought>[\s\S]*?<\/thought>/gi, '')
    .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, '')
    // In case a model left an unclosed <think> at the start before cutting off
    .replace(/<think>[\s\S]*/gi, '')
    .trim();

  const actions: BotActionType[] = [];
  const seenKeys = new Set<string>();

  const actionRegex = /\[\[ACTION:(VERSE|PLAY_VERSE|PAGE|SECTION):([a-z0-9-]+)\]\]/gi;
  cleaned = cleaned.replace(actionRegex, (_match, rawKind: string, rawTarget: string) => {
    const kind = rawKind.toUpperCase();
    const target = rawTarget.trim();

    if (kind === 'VERSE') {
      const n = Number(target);
      if (Number.isInteger(n) && n >= 1 && n <= 34 && !seenKeys.has(`VERSE:${n}`)) {
        seenKeys.add(`VERSE:${n}`);
        actions.push({ type: 'verse', verseNumber: n });
      }
    } else if (kind === 'PLAY_VERSE') {
      const n = Number(target);
      if (Number.isInteger(n) && n >= 1 && n <= 34 && !seenKeys.has(`PLAY_VERSE:${n}`)) {
        seenKeys.add(`PLAY_VERSE:${n}`);
        actions.push({ type: 'play_verse', verseNumber: n });
      }
    } else if (kind === 'PAGE') {
      const p = Number(target);
      if (Number.isInteger(p) && p >= 1 && p <= 6 && !seenKeys.has(`PAGE:${p}`)) {
        seenKeys.add(`PAGE:${p}`);
        actions.push({ type: 'page', pageNumber: p });
      }
    } else if (
      kind === 'SECTION' &&
      (target === 'hero-journey' ||
        target === 'quran-book' ||
        target === 'all-translations' ||
        target === 'wisdom-map') &&
      !seenKeys.has(`SECTION:${target}`)
    ) {
      seenKeys.add(`SECTION:${target}`);
      actions.push({ type: 'section', sectionId: target });
    }
    return '';
  });

  // Also tidy extra trailing blank lines left after removing action tags
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n').trim();

  return { reply: cleaned, actions };
}

async function callDahlModel(
  model: string,
  apiKey: string,
  messages: ChatInputMessage[],
  timeoutMs = 18000,
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(DAHL_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...messages,
        ],
        temperature: 0.45,
        max_tokens: 1200,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as {
      choices?: Array<{
        message?: {
          content?: string;
        };
      }>;
    };

    const rawText = data?.choices?.[0]?.message?.content;
    if (typeof rawText !== 'string' || !rawText.trim()) {
      return null;
    }
    return rawText;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Fixed allowlisted audio streaming proxy so Range requests & audio/mpeg MIME work across browsers
  app.get('/api/audio', async (req, res) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);

    try {
      const headers: Record<string, string> = {};
      if (typeof req.headers.range === 'string') {
        headers.Range = req.headers.range;
      }

      const upstream = await fetch(SURAH_AUDIO_URL, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });

      if (!upstream.ok && upstream.status !== 206) {
        res.status(502).json({ error: 'Audio stream unavailable' });
        return;
      }

      res.status(upstream.status);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=3600');

      const contentLength = upstream.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      const contentRange = upstream.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);

      if (!upstream.body) {
        res.status(502).end();
        return;
      }

      const nodeStream = Readable.fromWeb(upstream.body as unknown as Parameters<typeof Readable.fromWeb>[0]);
      req.on('close', () => {
        nodeStream.destroy();
      });
      nodeStream.pipe(res);
    } catch {
      if (!res.headersSent) {
        res.status(502).json({ error: 'Audio proxy error' });
      }
    } finally {
      clearTimeout(timer);
    }
  });

  // Server-side proxy for Luqman Bot (keeps DAHL_API_KEY strictly on server)
  app.post('/api/chat', async (req, res) => {
    const body = req.body as { messages?: unknown } | undefined;
    if (!body || !Array.isArray(body.messages)) {
      res.status(400).json({ error: 'Invalid messages payload' });
      return;
    }

    const sanitizedMessages: ChatInputMessage[] = [];
    for (const item of body.messages.slice(-12)) {
      if (
        item &&
        typeof item === 'object' &&
        'role' in item &&
        'content' in item &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string'
      ) {
        const trimmed = item.content.trim().slice(0, 1500);
        if (trimmed.length > 0) {
          sanitizedMessages.push({ role: item.role, content: trimmed });
        }
      }
    }

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ error: 'Empty message list' });
      return;
    }

    const apiKey = (process.env.DAHL_API_KEY || '').trim();
    if (!apiKey) {
      res.json({
        busy: true,
        reply: BUSY_FALLBACK_MESSAGE,
        actions: [],
      });
      return;
    }

    let rawReply: string | null = null;
    for (const model of DAHL_MODELS) {
      rawReply = await callDahlModel(model, apiKey, sanitizedMessages);
      if (rawReply) break;
    }

    if (!rawReply) {
      res.json({
        busy: true,
        reply: BUSY_FALLBACK_MESSAGE,
        actions: [],
      });
      return;
    }

    const { reply, actions } = stripThinkingAndParseActions(rawReply);
    if (!reply) {
      res.json({
        busy: true,
        reply: BUSY_FALLBACK_MESSAGE,
        actions: [],
      });
      return;
    }

    res.json({
      busy: false,
      reply,
      actions,
      verseCount: toPersianDigits(SURAH_META.verseCount),
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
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

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

void createServer();
