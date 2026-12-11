import { Fragment, KeyboardEvent, ReactNode, useEffect, useRef, useState } from 'react';
import {
  Send,
  BookOpen,
  Play,
  Compass,
  RotateCcw,
  Copy,
  Check,
  MessageSquareText,
  ArrowUpLeft,
  Info,
} from 'lucide-react';
import { SURAH_LUQMAN_VERSES, toPersianDigits } from '../data/surahLuqman';

export type BotAction =
  | { type: 'verse'; verseNumber: number }
  | { type: 'play_verse'; verseNumber: number }
  | { type: 'page'; pageNumber: number }
  | {
      type: 'section';
      sectionId: 'hero-journey' | 'quran-book' | 'all-translations' | 'wisdom-map';
    };

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: BotAction[];
  busy?: boolean;
  createdAt: number;
}

interface LuqmanBotSectionProps {
  onExecuteAction: (action: BotAction, openDetails?: boolean) => void;
}

const STORAGE_KEY = 'luqman_bot_history_v1';

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-luqman-bot',
  role: 'assistant',
  content: `سلام! من **لقمان‌بات** هستم؛ همراه قرآنی تو در سورهٔ مبارکهٔ **لقمان**.

هر پرسشی دربارهٔ معنی آیات ۱ تا ۳۴، پندهای حکیمانهٔ لقمان، ترجمهٔ **علی ملکی** یا سایر سوره‌های قرآن کریم داری بپرس. اگر هم دنبال آیه یا بخشی از سایت می‌گردی (مثلاً بگو *«آیه ۱۴ رو پیدا نمی‌کنم»*)، تو رو مستقیم به همون بخش می‌برم!`,
  createdAt: 1,
};

const QUICK_PROMPTS = [
  'آیه ۱۴ رو پیدا نمی‌کنم، منو ببر اونجا',
  'خلاصهٔ پندهای لقمان به پسرش چیه؟',
  'منظور از دانهٔ خردل در آیه ۱۶ چیه؟',
  'پنج راز آینده در آیه ۳۴ چیا هستن؟',
  'آیه ۱۹ دربارهٔ لحن صدا چی می‌گه؟',
  'منو ببر به نقشهٔ حکمت',
];

const SECTION_LABELS: Record<
  'hero-journey' | 'quran-book' | 'all-translations' | 'wisdom-map',
  string
> = {
  'hero-journey': 'نمای سه‌بعدی قرآن',
  'quran-book': 'کتاب قرآن و آیات',
  'all-translations': 'بخش همهٔ ترجمه‌ها',
  'wisdom-map': 'نقشهٔ حکمت',
};

function renderInlineMarkdown(text: string): ReactNode[] {
  // Tokenize **bold**, __bold__, *italic*, and `code` cleanly without HTML injection
  const tokens: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|`[^`]+`)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }
    const raw = match[0];
    const key = `md-${keyCounter++}`;
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={key} className="font-bold text-[#141414]">
          {raw.slice(2, -2)}
        </strong>,
      );
    } else if (raw.startsWith('__') && raw.endsWith('__')) {
      tokens.push(
        <strong key={key} className="font-bold text-[#141414]">
          {raw.slice(2, -2)}
        </strong>,
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(
        <em key={key} className="italic text-[#1F3DFF] not-italic font-medium">
          {raw.slice(1, -1)}
        </em>,
      );
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={key}
          className="px-1.5 py-0.5 mx-0.5 rounded-lg bg-[#F2F2F0] text-[#1F3DFF] text-[0.9em] font-persian"
        >
          {raw.slice(1, -1)}
        </code>,
      );
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }
  return tokens;
}

function RichPersianMarkdown({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push(
        <h4
          key={`h-${i}`}
          className="font-persian font-extrabold text-[#141414] text-sm sm:text-base mt-3 mb-1"
        >
          {renderInlineMarkdown(headingMatch[2])}
        </h4>,
      );
      i++;
      continue;
    }

    // Blockquotes
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote
          key={`q-${i}`}
          className="my-2 px-4 py-3 rounded-2xl bg-[#F2F2F0] text-[#141414] text-sm leading-[1.9] border border-[#141414]/8"
        >
          {quoteLines.map((ql, idx) => (
            <p key={idx} className={idx > 0 ? 'mt-1.5' : ''}>
              {renderInlineMarkdown(ql)}
            </p>
          ))}
        </blockquote>,
      );
      continue;
    }

    // Unordered Lists (- or *)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-2 space-y-1.5 pr-4 list-disc marker:text-[#1F3DFF]">
          {items.map((item, idx) => (
            <li key={idx} className="text-sm sm:text-[15px] leading-[1.85]">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered Lists (1. or ۱.)
    if (/^[\d۰-۹]+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[\d۰-۹]+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[\d۰-۹]+[.)]\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-2 space-y-1.5 pr-5 list-decimal marker:text-[#1F3DFF] marker:font-semibold">
          {items.map((item, idx) => (
            <li key={idx} className="text-sm sm:text-[15px] leading-[1.85]">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Regular paragraph
    blocks.push(
      <p key={`p-${i}`} className="text-sm sm:text-[15px] leading-[1.9]">
        {renderInlineMarkdown(trimmed)}
      </p>,
    );
    i++;
  }

  return <div className="space-y-2">{blocks}</div>;
}

function extractFallbackVerseActions(userText: string): BotAction[] {
  const normalized = userText.replace(/[۰-۹]/g, (d) =>
    String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)),
  );
  const match = /(?:آیه|آیهٔ|ایه)\s*(\d{1,2})/.exec(normalized);
  if (!match) return [];
  const n = Number(match[1]);
  if (n >= 1 && n <= 34) {
    return [{ type: 'verse', verseNumber: n }];
  }
  return [];
}

function hasNavigationIntent(userText: string): boolean {
  return /(پیدا\s*نمی|پیدا\s*کن|ببر|کجاست|کجا\s*ست|نشون|بفرست|پخش\s*کن|بشنوم|برو\s*به)/.test(
    userText,
  );
}

export default function LuqmanBotSection({ onExecuteAction }: LuqmanBotSectionProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [WELCOME_MESSAGE];
  });

  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Persist chat locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore storage quota errors
    }
  }, [messages]);

  // Smooth scroll inside the chat feed only
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleClearChat = () => {
    setMessages([{ ...WELCOME_MESSAGE, createdAt: Date.now() }]);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || isThinking) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: Date.now(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textOverride) setInput('');
    setIsThinking(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== WELCOME_MESSAGE.id)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (!res.ok) {
        throw new Error('Chat request failed');
      }

      const data = (await res.json()) as {
        reply?: string;
        actions?: BotAction[];
        busy?: boolean;
      };

      const fallbackActions =
        (!data.actions || data.actions.length === 0) && hasNavigationIntent(text)
          ? extractFallbackVerseActions(text)
          : [];

      const finalActions =
        data.actions && data.actions.length > 0 ? data.actions : fallbackActions;

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content:
          data.reply ||
          'ببخشید؛ الآن یا سرورهام شلوغه یا این ساعت پیک مصرفمه، پس لطفاً چند دقیقهٔ دیگه دوباره تلاش کن و اگر نشد چند ساعت دیگه حتماً جوابت رو می‌دم! معمولاً از ساعت ۱۰ شب به بعد همیشه و خیلی سریع کار می‌کنم، ولی به این معنا نیست که در ساعت‌های دیگه جوابت رو ندم.',
        actions: finalActions,
        busy: Boolean(data.busy),
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Auto-navigate smoothly when user asked to be taken to a verse/page/section
      if (finalActions.length > 0 && hasNavigationIntent(text) && !data.busy) {
        const primaryAction = finalActions[0];
        window.setTimeout(() => {
          onExecuteAction(primaryAction, false);
        }, 550);
      }
    } catch {
      const fallbackActions = hasNavigationIntent(text)
        ? extractFallbackVerseActions(text)
        : [];
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content:
            'ببخشید؛ الآن یا سرورهام شلوغه یا این ساعت پیک مصرفمه، پس لطفاً چند دقیقهٔ دیگه دوباره تلاش کن و اگر نشد چند ساعت دیگه حتماً جوابت رو می‌دم! معمولاً از ساعت ۱۰ شب به بعد همیشه و خیلی سریع کار می‌کنم، ولی به این معنا نیست که در ساعت‌های دیگه جوابت رو ندم.',
          actions: fallbackActions,
          busy: true,
          createdAt: Date.now(),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const renderActionButton = (action: BotAction, idx: number) => {
    if (action.type === 'verse') {
      const verse = SURAH_LUQMAN_VERSES.find((v) => v.number === action.verseNumber);
      return (
        <Fragment key={`act-v-${action.verseNumber}-${idx}`}>
          <button
            type="button"
            onClick={() => onExecuteAction(action, false)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-persian font-semibold bg-[#1F3DFF] text-[#FFFFFF] hover:bg-[#1530C8] transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>
              نمایش آیه {toPersianDigits(action.verseNumber)}
              {verse ? ` (صفحه ${toPersianDigits(verse.pageNumber)})` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onExecuteAction(action, true)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-persian font-medium bg-[#F2F2F0] text-[#141414] hover:bg-[#141414] hover:text-[#FFFFFF] transition-colors cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" />
            <span>توضیحات آیه {toPersianDigits(action.verseNumber)}</span>
          </button>
        </Fragment>
      );
    }

    if (action.type === 'play_verse') {
      return (
        <button
          key={`act-pv-${action.verseNumber}-${idx}`}
          type="button"
          onClick={() => onExecuteAction(action, false)}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-persian font-semibold bg-[#1F3DFF] text-[#FFFFFF] hover:bg-[#1530C8] transition-colors cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" />
          <span>پخش تلاوت آیه {toPersianDigits(action.verseNumber)}</span>
        </button>
      );
    }

    if (action.type === 'page') {
      return (
        <button
          key={`act-pg-${action.pageNumber}-${idx}`}
          type="button"
          onClick={() => onExecuteAction(action, false)}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-persian font-semibold bg-[#1F3DFF] text-[#FFFFFF] hover:bg-[#1530C8] transition-colors cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>رفتن به صفحه {toPersianDigits(action.pageNumber)} قرآن</span>
        </button>
      );
    }

    return (
      <button
        key={`act-sec-${action.sectionId}-${idx}`}
        type="button"
        onClick={() => onExecuteAction(action, false)}
        className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-persian font-semibold bg-[#141414] text-[#FFFFFF] hover:bg-[#1F3DFF] transition-colors cursor-pointer"
      >
        <Compass className="w-3.5 h-3.5" />
        <span>برو به {SECTION_LABELS[action.sectionId]}</span>
        <ArrowUpLeft className="w-3.5 h-3.5" />
      </button>
    );
  };

  return (
    <section
      id="luqman-bot"
      className="relative w-full bg-[#FFFFFF] text-[#141414] border-t border-[#141414]/10 py-12 sm:py-16 md:py-24"
      aria-label="بخش پرسش قرآنی لقمان‌بات"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 sm:pb-8">
          <div>
            <span className="font-persian text-xs font-semibold text-[#1F3DFF] block mb-1.5">
              پرسش قرآنی هوشمند
            </span>
            <h2 className="font-persian text-2xl sm:text-4xl font-extrabold text-[#141414]">
              گفت‌وگو با لقمان‌بات
            </h2>
          </div>
          <p className="font-persian text-xs sm:text-sm text-[#6F6F6A] max-w-lg">
            پرسش‌هایت دربارهٔ آیات سورهٔ لقمان و معارف قرآن را بپرس تا هم توضیح دقیق بگیری و هم به بخش یا آیهٔ مورد نظرت هدایت شوی.
          </p>
        </div>

        {/* Soft Rounded Chat Workspace */}
        <div className="bg-[#F2F2F0] border border-[#141414]/10 rounded-[28px] sm:rounded-[34px] overflow-hidden shadow-[0_24px_60px_-24px_rgba(20,20,20,0.12)]">
          {/* Chat Header */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-7 py-4 bg-[#FFFFFF] border-b border-[#141414]/10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#1F3DFF] text-[#FFFFFF] flex items-center justify-center shrink-0 shadow-xs">
                <MessageSquareText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-persian text-sm sm:text-base font-bold text-[#141414] truncate">
                  لقمان‌بات
                </h3>
                <p className="font-persian text-[11px] sm:text-xs text-[#6F6F6A] truncate">
                  آگاه به ۳۴ آیهٔ سورهٔ لقمان · ترجمه علی ملکی
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClearChat}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-persian bg-[#F2F2F0] hover:bg-[#141414] hover:text-[#FFFFFF] text-[#141414] transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>گفت‌وگوی جدید</span>
            </button>
          </div>

          {/* Messages Scroll Area */}
          <div
            ref={scrollContainerRef}
            className="h-[400px] sm:h-[460px] overflow-y-auto px-3.5 sm:px-7 py-5 space-y-4"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[92%] sm:max-w-[78%] rounded-3xl px-4 sm:px-5 py-3.5 sm:py-4 ${
                      isUser
                        ? 'bg-[#1F3DFF] text-[#FFFFFF] rounded-bl-lg'
                        : 'bg-[#FFFFFF] text-[#141414] border border-[#141414]/10 rounded-br-lg shadow-2xs'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 mb-1.5">
                      <span
                        className={`font-persian text-[11px] font-bold ${
                          isUser ? 'text-[#FFFFFF]/85' : 'text-[#1F3DFF]'
                        }`}
                      >
                        {isUser ? 'تو' : 'لقمان‌بات'}
                      </span>

                      {!isUser && (
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          aria-label="کپی پاسخ"
                          className="w-7 h-7 flex items-center justify-center rounded-lg text-[#6F6F6A] hover:text-[#141414] hover:bg-[#F2F2F0] transition-colors cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3.5 h-3.5 text-[#1F3DFF]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>

                    {isUser ? (
                      <p className="font-persian text-sm sm:text-[15px] leading-[1.85] whitespace-pre-wrap">
                        {msg.content}
                      </p>
                    ) : (
                      <div className="font-persian text-[#141414]/90">
                        <RichPersianMarkdown content={msg.content} />
                      </div>
                    )}

                    {!isUser && msg.actions && msg.actions.length > 0 && (
                      <div className="mt-3.5 pt-3 border-t border-[#141414]/10 flex flex-wrap items-center gap-2">
                        {msg.actions.map((act, idx) => renderActionButton(act, idx))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Hidden-reasoning Thinking Indicator */}
            {isThinking && (
              <div className="flex justify-start">
                <div className="bg-[#FFFFFF] border border-[#141414]/10 rounded-3xl rounded-br-lg px-5 py-3.5 flex items-center gap-3 shadow-2xs">
                  <div className="flex items-center gap-1" aria-hidden="true">
                    <span className="w-2 h-2 rounded-full bg-[#1F3DFF] animate-bounce [animation-delay:-0.25s]" />
                    <span className="w-2 h-2 rounded-full bg-[#1F3DFF] animate-bounce [animation-delay:-0.12s]" />
                    <span className="w-2 h-2 rounded-full bg-[#1F3DFF] animate-bounce" />
                  </div>
                  <span className="font-persian text-xs sm:text-sm text-[#6F6F6A]">
                    لقمان‌بات در حال اندیشیدن و بررسی آیات...
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Starter Prompts Strip */}
          <div className="px-3.5 sm:px-7 py-3 bg-[#FFFFFF]/70 border-t border-[#141414]/8 flex items-center gap-2 overflow-x-auto">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isThinking}
                onClick={() => void sendMessage(prompt)}
                className="shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-2xl text-xs font-persian bg-[#FFFFFF] border border-[#141414]/12 hover:border-[#1F3DFF] hover:text-[#1F3DFF] text-[#141414] transition-colors cursor-pointer disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-3.5 sm:p-5 bg-[#FFFFFF] border-t border-[#141414]/10 flex items-end gap-2.5 sm:gap-3"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={1200}
              placeholder="سوال خودت رو دربارهٔ سورهٔ لقمان یا قرآن بنویس..."
              className="flex-1 min-h-[48px] max-h-32 resize-none bg-[#F2F2F0] border border-[#141414]/10 rounded-2xl px-4 py-3 text-sm font-persian text-[#141414] placeholder:text-[#6F6F6A] focus:outline-none focus:border-[#1F3DFF] focus:bg-[#FFFFFF] transition-colors"
            />
            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              aria-label="ارسال پرسش"
              className="w-12 h-12 shrink-0 flex items-center justify-center rounded-2xl bg-[#1F3DFF] text-[#FFFFFF] hover:bg-[#1530C8] disabled:opacity-40 transition-all cursor-pointer disabled:cursor-not-allowed shadow-xs"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
