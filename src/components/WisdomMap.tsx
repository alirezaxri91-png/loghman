import { useState } from 'react';
import { BookOpen, ArrowUpLeft } from 'lucide-react';
import { WISDOM_EDGES, WISDOM_NODES, WisdomNode } from '../data/wisdomMap';
import {
  SURAH_LUQMAN_VERSES,
  SurahVerse,
  WisdomConceptId,
  toPersianDigits,
} from '../data/surahLuqman';

interface WisdomMapProps {
  onSelectVerse: (verse: SurahVerse) => void;
}

export default function WisdomMap({ onSelectVerse }: WisdomMapProps) {
  const [selectedId, setSelectedId] = useState<WisdomConceptId>('wisdom');

  const activeNode: WisdomNode =
    WISDOM_NODES.find((n) => n.id === selectedId) || WISDOM_NODES[0];

  const connectedEdges = WISDOM_EDGES.filter(
    (e) => e.from === selectedId || e.to === selectedId,
  );
  const connectedIds = new Set<WisdomConceptId>(
    connectedEdges.map((e) => (e.from === selectedId ? e.to : e.from)),
  );

  const relatedVerses = SURAH_LUQMAN_VERSES.filter((v) =>
    activeNode.verses.includes(v.number),
  );

  return (
    <section
      id="wisdom-map"
      className="relative w-full bg-[#FFFFFF] text-[#141414] border-t border-[#141414]/10 py-16 md:py-24"
      aria-label="نقشه مفهومی سوره لقمان"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#141414]/12">
          <div>
            <span className="font-persian text-xs font-semibold text-[#1F3DFF] block mb-1.5">
              پیوند مفاهیم
            </span>
            <h2 className="font-persian text-3xl sm:text-4xl font-extrabold text-[#141414]">
              نقشهٔ حکمت‌های سورهٔ لقمان
            </h2>
          </div>
          <p className="font-persian text-sm text-[#6F6F6A] max-w-md">
            روی هر مفهوم کلیک کن تا پیوندهای آن و آیات مرتبطش را ببینی.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 mt-8 items-stretch">
          {/* Interactive Network Canvas */}
          <div className="lg:col-span-7 studio-grid-bg border border-[#141414]/12 rounded-3xl p-4 sm:p-6 flex flex-col justify-between">
            <div className="hidden sm:block relative w-full aspect-[1000/620]">
              <svg
                viewBox="0 0 1000 620"
                className="w-full h-full"
                role="img"
                aria-label="شبکه مفاهیم سوره لقمان"
              >
                {WISDOM_EDGES.map((edge) => {
                  const fromNode = WISDOM_NODES.find((n) => n.id === edge.from)!;
                  const toNode = WISDOM_NODES.find((n) => n.id === edge.to)!;
                  const isActive = edge.from === selectedId || edge.to === selectedId;
                  const mx = (fromNode.x + toNode.x) / 2;
                  const my = (fromNode.y + toNode.y) / 2 - 22;

                  return (
                    <path
                      key={`${edge.from}-${edge.to}`}
                      d={`M ${fromNode.x} ${fromNode.y} Q ${mx} ${my} ${toNode.x} ${toNode.y}`}
                      fill="none"
                      stroke={isActive ? '#1F3DFF' : '#141414'}
                      strokeOpacity={isActive ? 0.85 : 0.16}
                      strokeWidth={isActive ? 2.2 : 1}
                      strokeDasharray={isActive ? undefined : '4 5'}
                    />
                  );
                })}

                {WISDOM_NODES.map((node) => {
                  const isSelected = node.id === selectedId;
                  const isConnected = connectedIds.has(node.id);
                  const r = isSelected ? 34 : isConnected ? 27 : 22;

                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedId(node.id)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={node.persianLabel}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedId(node.id);
                        }
                      }}
                    >
                      {isSelected && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={44}
                          fill="none"
                          stroke="#1F3DFF"
                          strokeOpacity={0.35}
                          strokeWidth={1.5}
                        />
                      )}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={r}
                        fill={isSelected ? '#1F3DFF' : isConnected ? '#FFFFFF' : '#F2F2F0'}
                        stroke={isSelected ? '#1F3DFF' : isConnected ? '#1F3DFF' : '#141414'}
                        strokeOpacity={isSelected || isConnected ? 1 : 0.3}
                        strokeWidth={isSelected || isConnected ? 2 : 1.2}
                      />
                      <text
                        x={node.x}
                        y={node.y + (isSelected ? 52 : 41)}
                        textAnchor="middle"
                        fill={isSelected ? '#1F3DFF' : '#141414'}
                        fontSize={isSelected ? 16 : 13.5}
                        fontWeight={isSelected ? 700 : 500}
                        className="font-persian select-none"
                      >
                        {node.persianLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Mobile Node Selector */}
            <div className="sm:hidden grid grid-cols-2 gap-2.5 my-1">
              {WISDOM_NODES.map((node) => {
                const isSelected = node.id === selectedId;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    className={`min-h-[44px] px-3.5 py-3 text-right rounded-2xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#1F3DFF] text-[#FFFFFF] border-[#1F3DFF] font-semibold'
                        : 'bg-[#FFFFFF] text-[#141414] border-[#141414]/12'
                    }`}
                  >
                    <span className="font-persian text-sm block">{node.persianLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail Panel */}
          <div className="lg:col-span-5 bg-[#F2F2F0] border border-[#141414]/12 rounded-3xl p-5 sm:p-6 md:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#141414]/10">
                <span className="font-persian text-xs font-semibold text-[#1F3DFF]">
                  مفهوم برگزیده
                </span>
                <span className="font-persian text-xs text-[#6F6F6A]">
                  {toPersianDigits(relatedVerses.length)} آیه مرتبط
                </span>
              </div>

              <h3 className="font-persian text-3xl font-bold text-[#141414] mt-5">
                {activeNode.persianLabel}
              </h3>
              <p className="font-persian text-sm sm:text-base text-[#141414] mt-2 leading-relaxed">
                {activeNode.summary}
              </p>
              <p className="font-persian text-sm text-[#6F6F6A] mt-3 leading-[1.85]">
                {activeNode.deepInsight}
              </p>

              <div className="mt-6 pt-5 border-t border-[#141414]/10 space-y-2.5 max-h-[290px] overflow-y-auto pl-1">
                {relatedVerses.map((v) => (
                  <button
                    key={v.number}
                    type="button"
                    onClick={() => onSelectVerse(v)}
                    className="w-full text-right p-4 rounded-2xl bg-[#FFFFFF] border border-[#141414]/10 hover:border-[#1F3DFF] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between text-xs font-persian text-[#6F6F6A] mb-1.5">
                      <span className="font-semibold text-[#141414]">
                        آیه {toPersianDigits(v.number)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#1F3DFF] group-hover:underline">
                        <span>توضیحات بیشتر</span>
                        <ArrowUpLeft className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <p className="font-quran text-lg leading-[2] text-[#141414]">{v.arabic}</p>
                    <p className="font-persian text-xs text-[#6F6F6A] mt-1.5 leading-relaxed">
                      {v.translation}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#141414]/10">
              <button
                type="button"
                onClick={() => relatedVerses[0] && onSelectVerse(relatedVerses[0])}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-persian bg-[#1F3DFF] text-[#FFFFFF] font-semibold hover:bg-[#1530C8] transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>باز کردن توضیحات آیه {toPersianDigits(relatedVerses[0]?.number || 12)}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
