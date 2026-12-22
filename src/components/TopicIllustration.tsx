import type { TopicId } from '../types';

const INK = '#18213a';
const ORANGE = '#ff6b2c';
const CREAM = '#fff8ee';
const SKY = '#dcecf7';
const LEMON = '#ffe9a8';
const MINT = '#d9f1e2';
const PEACH = '#ffe3d2';
const TEAL = '#2a9d8f';

const DISPLAY = "'Balsamiq Sans', 'Nunito', sans-serif";
const BODY = "'Nunito', 'Segoe UI', sans-serif";

function Star({ x, y, size = 10, fill = ORANGE }: { x: number; y: number; size?: number; fill?: string }) {
  return (
    <path
      d={`M ${x} ${y - size} Q ${x + size * 0.2} ${y - size * 0.2} ${x + size} ${y} Q ${x + size * 0.2} ${y + size * 0.2} ${x} ${y + size} Q ${x - size * 0.2} ${y + size * 0.2} ${x - size} ${y} Q ${x - size * 0.2} ${y - size * 0.2} ${x} ${y - size} Z`}
      fill={fill}
      stroke={INK}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
  );
}

function PronounsPicture() {
  return (
    <svg viewBox="0 0 420 260" role="img" aria-labelledby="ill-pronouns-title" className="topic-illustration">
      <title id="ill-pronouns-title">Местоимение «она» заменяет слово «Маша»</title>
      <rect x="22" y="30" width="272" height="164" rx="26" fill={INK} />
      <rect x="16" y="22" width="272" height="164" rx="26" fill={CREAM} stroke={INK} strokeWidth="4" />
      <text x="38" y="70" fontFamily={BODY} fontWeight="800" fontSize="18" fill={INK}>
        Маша пришла из школы.
      </text>
      <rect x="34" y="100" width="58" height="38" rx="13" fill={ORANGE} stroke={INK} strokeWidth="3.5" />
      <text x="63" y="127" textAnchor="middle" fontFamily={BODY} fontWeight="900" fontSize="21" fill={INK}>
        Она
      </text>
      <text x="102" y="127" fontFamily={BODY} fontWeight="800" fontSize="19" fill={INK}>
        сделала уроки.
      </text>
      <path d="M63 98 V91 Q63 83 74 83 H286" fill="none" stroke={INK} strokeWidth="3" strokeDasharray="7 7" strokeLinecap="round" />
      <path d="M281 75 L296 83 L281 91" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="306" y="78" width="104" height="82" rx="20" fill={INK} />
      <rect x="300" y="72" width="104" height="82" rx="20" fill={SKY} stroke={INK} strokeWidth="4" />
      <text x="352" y="101" textAnchor="middle" fontFamily={BODY} fontWeight="800" fontSize="14" fill={INK}>
        она =
      </text>
      <text x="352" y="132" textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="27" fill={INK}>
        Маша
      </text>
      <Star x={48} y={222} size={11} fill={LEMON} />
      <Star x={330} y={196} size={9} fill={ORANGE} />
      <circle cx="376" cy="214" r="6" fill={SKY} stroke={INK} strokeWidth="3" />
      <circle cx="88" cy="226" r="4" fill={ORANGE} />
    </svg>
  );
}

function PersonalPicture() {
  const cards = [
    { label: 'Я', caption: '1-е л., ед. ч.', fill: ORANGE, x: 13 },
    { label: 'ТЫ', caption: '2-е л., ед. ч.', fill: LEMON, x: 115 },
    { label: 'ОН', caption: '3-е л., ед. ч.', fill: SKY, x: 217 },
    { label: 'МЫ', caption: '1-е л., мн. ч.', fill: MINT, x: 319 },
  ];
  return (
    <svg viewBox="0 0 420 260" role="img" aria-labelledby="ill-personal-title" className="topic-illustration">
      <title id="ill-personal-title">Личные местоимения: я, ты, он, мы</title>
      {cards.map((card, index) => (
        <g key={card.label} transform={`translate(${card.x} 40)`}>
          <rect x="6" y="7" width="88" height="176" rx="22" fill={INK} />
          <rect x="0" y="0" width="88" height="176" rx="22" fill={card.fill} stroke={INK} strokeWidth="4" />
          {index < 3 ? (
            <>
              <circle cx="44" cy="57" r="27" fill={CREAM} stroke={INK} strokeWidth="3.5" />
              {index === 0 && (
                <>
                  <path d="M17 54 Q19 24 44 25 Q69 24 71 54 Q60 37 44 37 Q28 37 17 54 Z" fill={INK} />
                  <path d="M65 28 L77 22 L74 36 Z" fill={ORANGE} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
                </>
              )}
              {index === 1 && (
                <>
                  <path d="M17 56 Q16 26 44 25 Q72 26 71 56 Q62 40 52 42 Q44 34 34 42 Q23 42 17 56 Z" fill={INK} />
                  <circle cx="67" cy="35" r="8" fill={INK} />
                </>
              )}
              {index === 2 && (
                <>
                  <path d="M19 50 Q25 26 47 27 Q64 28 69 46 Q55 38 42 37 Q28 39 19 50 Z" fill={INK} />
                  <circle cx="34" cy="58" r="9" fill="none" stroke={INK} strokeWidth="3" />
                  <circle cx="54" cy="58" r="9" fill="none" stroke={INK} strokeWidth="3" />
                  <path d="M43 58 H45" stroke={INK} strokeWidth="3" strokeLinecap="round" />
                  <circle cx="34" cy="58" r="3" fill={INK} />
                  <circle cx="54" cy="58" r="3" fill={INK} />
                </>
              )}
              {index !== 2 && (
                <>
                  <circle cx="35" cy="58" r="3.3" fill={INK} />
                  <circle cx="53" cy="58" r="3.3" fill={INK} />
                </>
              )}
              <path d="M37 69 Q44 76 51 69" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="31" cy="58" r="20" fill={LEMON} stroke={INK} strokeWidth="3.5" />
              <path d="M13 54 Q15 35 31 36 Q46 36 49 51 Q38 43 28 45 Q20 47 13 54 Z" fill={INK} />
              <circle cx="57" cy="58" r="20" fill={CREAM} stroke={INK} strokeWidth="3.5" />
              <path d="M39 55 Q41 35 57 36 Q74 37 77 55 Q66 44 56 45 Q46 46 39 55 Z" fill={INK} />
              <circle cx="24" cy="58" r="2.7" fill={INK} />
              <circle cx="38" cy="58" r="2.7" fill={INK} />
              <circle cx="50" cy="58" r="2.7" fill={INK} />
              <circle cx="64" cy="58" r="2.7" fill={INK} />
              <path d="M26 68 Q31 73 36 68" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
              <path d="M52 68 Q57 73 62 68" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            </>
          )}
          <text
            x="44"
            y="126"
            textAnchor="middle"
            fontFamily={DISPLAY}
            fontWeight="700"
            fontSize={card.label.length > 1 ? 27 : 34}
            fill={INK}
          >
            {card.label}
          </text>
          <text
            x="44"
            y="151"
            textAnchor="middle"
            fontFamily={BODY}
            fontWeight="800"
            fontSize="10.5"
            fill={INK}
          >
            {card.caption}
          </text>
        </g>
      ))}
      <Star x={30} y={25} size={9} fill={LEMON} />
      <Star x={393} y={234} size={8} fill={ORANGE} />
      <circle cx="395" cy="24" r="5" fill={SKY} stroke={INK} strokeWidth="2.5" />
    </svg>
  );
}

function NounsPicture() {
  return (
    <svg viewBox="0 0 420 260" role="img" aria-labelledby="ill-nouns-title" className="topic-illustration">
      <title id="ill-nouns-title">Кошка отвечает на вопрос «кто?», а книга на вопрос «что?»</title>
      {/* Кто? */}
      <rect x="22" y="32" width="186" height="198" rx="28" fill={INK} />
      <rect x="16" y="26" width="186" height="198" rx="28" fill={CREAM} stroke={INK} strokeWidth="4" />
      <rect x="34" y="42" width="74" height="30" rx="15" fill={ORANGE} stroke={INK} strokeWidth="3" />
      <text x="71" y="63" textAnchor="middle" fontFamily={BODY} fontWeight="900" fontSize="16" fill={INK}>
        КТО?
      </text>
      {/* Кошка */}
      <path d="M66 108 L74 66 L102 92 Z" fill={ORANGE} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M152 108 L144 66 L116 92 Z" fill={ORANGE} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M75 90 L79 76 L91 87 Z" fill={LEMON} />
      <path d="M143 90 L139 76 L127 87 Z" fill={LEMON} />
      <circle cx="109" cy="130" r="43" fill={ORANGE} stroke={INK} strokeWidth="4" />
      <path d="M87 114 Q96 105 108 108 M131 114 Q122 105 110 108" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="94" cy="126" r="5" fill={INK} />
      <circle cx="124" cy="126" r="5" fill={INK} />
      <circle cx="95.6" cy="124.4" r="1.7" fill="#fff" />
      <circle cx="125.6" cy="124.4" r="1.7" fill="#fff" />
      <path d="M105 137 L113 137 L109 142 Z" fill={INK} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M109 142 Q102 151 95 145 M109 142 Q116 151 123 145" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M70 134 L88 138 M70 146 L88 145 M148 134 L130 138 M148 146 L130 145" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      <text x="109" y="204" textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="24" fill={INK}>
        кошка
      </text>
      {/* Что? */}
      <rect x="226" y="32" width="186" height="198" rx="28" fill={INK} />
      <rect x="220" y="26" width="186" height="198" rx="28" fill={CREAM} stroke={INK} strokeWidth="4" />
      <rect x="238" y="42" width="76" height="30" rx="15" fill={TEAL} stroke={INK} strokeWidth="3" />
      <text x="276" y="63" textAnchor="middle" fontFamily={BODY} fontWeight="900" fontSize="16" fill="#fff">
        ЧТО?
      </text>
      {/* Книга */}
      <path d="M313 96 Q286 84 262 96 L262 158 Q286 146 313 160 Z" fill={SKY} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M313 96 Q340 84 364 96 L364 158 Q340 146 313 160 Z" fill={LEMON} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M313 97 V160" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M273 110 Q290 102 303 109 M273 124 Q290 116 303 123 M273 138 Q290 130 303 137" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M323 109 Q336 102 353 110 M323 123 Q336 116 353 124 M323 137 Q336 130 353 138" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      <text x="313" y="204" textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="24" fill={INK}>
        книга
      </text>
      <Star x={212} y={20} size={8} fill={LEMON} />
      <circle cx="36" cy="236" r="4" fill={TEAL} />
      <circle cx="388" cy="236" r="4" fill={ORANGE} />
    </svg>
  );
}

function CasesPicture() {
  const cx = 210;
  const cy = 130;
  const radius = 102;
  const labels = [
    { text: 'И.п.', angle: -60 },
    { text: 'Р.п.', angle: 0 },
    { text: 'Д.п.', angle: 60 },
    { text: 'В.п.', angle: 120 },
    { text: 'Т.п.', angle: 180 },
    { text: 'П.п.', angle: 240 },
  ];
  const fills = [LEMON, SKY, MINT, PEACH, CREAM, '#ffd0b5'];

  const point = (angleDeg: number, r: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  const sectors = labels.map((label, index) => {
    const start = label.angle - 30;
    const end = label.angle + 30;
    const p1 = point(start, radius);
    const p2 = point(end, radius);
    return {
      d: `M ${cx} ${cy} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${radius} ${radius} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`,
      fill: fills[index],
    };
  });

  return (
    <svg viewBox="0 0 420 260" role="img" aria-labelledby="ill-cases-title" className="topic-illustration">
      <title id="ill-cases-title">Колесо с шестью падежами русского языка</title>
      <circle cx={cx + 5} cy={cy + 6} r={radius} fill={INK} />
      {sectors.map((sector) => (
        <path key={sector.d} d={sector.d} fill={sector.fill} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      ))}
      <circle cx={cx} cy={cy} r={radius} fill="none" stroke={INK} strokeWidth="4" />
      {labels.map((label) => {
        const pos = point(label.angle, 72);
        return (
          <text
            key={label.text}
            x={pos.x}
            y={pos.y + 6}
            textAnchor="middle"
            fontFamily={DISPLAY}
            fontWeight="700"
            fontSize="18"
            fill={INK}
          >
            {label.text}
          </text>
        );
      })}
      <circle cx={cx} cy={cy} r="43" fill={CREAM} stroke={INK} strokeWidth="4" />
      <text x={cx} y={cy + 3} textAnchor="middle" fontFamily={DISPLAY} fontWeight="700" fontSize="38" fill={INK}>
        6
      </text>
      <text x={cx} y={cy + 21} textAnchor="middle" fontFamily={BODY} fontWeight="900" fontSize="11.5" fill={INK}>
        падежей
      </text>
      <Star x={48} y={56} size={10} fill={LEMON} />
      <Star x={378} y={214} size={9} fill={ORANGE} />
      <circle cx="390" cy="48" r="6" fill={SKY} stroke={INK} strokeWidth="3" />
      <circle cx="26" cy="208" r="5" fill={MINT} stroke={INK} strokeWidth="3" />
    </svg>
  );
}

export function TopicIllustration({ topicId }: { topicId: TopicId }) {
  if (topicId === 'pronouns') return <PronounsPicture />;
  if (topicId === 'personal') return <PersonalPicture />;
  if (topicId === 'nouns') return <NounsPicture />;
  return <CasesPicture />;
}
