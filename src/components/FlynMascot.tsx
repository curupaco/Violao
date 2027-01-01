import { useEffect, useState } from 'react';
import type { FlynMood } from '../types/kids';

export const FLYN_SPEECHES = {
  sleepy: 'Opa! Meu violão ainda tá dormindo... vamos acordar ele?',
  tuned: 'Aêêê! Essa ficou tinindo!',
  outOfTune:
    'Ops, essa corda escapou! Até eu erro essa, vamos tentar de novo?',
  missionComplete:
    'Mandou bem demais! Hoje você tocou melhor que eu!',
  stickerUnlocked: 'Olha só! Um adesivo novo pro nosso álbum!',
  emptyKidsList:
    'Hmm, ainda não temos músicas por aqui. Pede pro adulto marcar algumas como Kids!',
} as const;

interface FlynMascotProps {
  mood?: FlynMood;
  speech?: string;
  size?: 'sm' | 'md' | 'lg';
  pulse?: boolean;
  /** Quando true, tenta carregar /assets/flyn/flyn-{mood}.webp com fallback ao SVG master */
  useSpriteFallback?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-16 h-16',
  md: 'w-24 h-24',
  lg: 'w-32 h-32',
};

const MOOD_ANIMATION_CLASS: Record<FlynMood, string> = {
  idle: 'flyn-anim-idle',
  happy: 'flyn-anim-happy',
  confused: 'flyn-anim-confused',
  beat: 'flyn-anim-beat',
  thumbsup: 'flyn-anim-thumbsup',
  sleepy: 'flyn-anim-sleepy',
};

export function FlynMascot({
  mood = 'idle',
  speech,
  size = 'md',
  pulse = false,
  useSpriteFallback = false,
  className = '',
}: FlynMascotProps) {
  const [spriteFailed, setSpriteFailed] = useState(false);

  useEffect(() => {
    setSpriteFailed(false);
  }, [mood, useSpriteFallback]);

  const animClass = [
    MOOD_ANIMATION_CLASS[mood],
    mood === 'beat' && pulse ? 'flyn-pulse-hit' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const figure =
    useSpriteFallback && !spriteFailed ? (
      <img
        src={`/assets/flyn/flyn-${mood}.webp`}
        alt={`Mascote Flyn (${mood})`}
        onError={() => setSpriteFailed(true)}
        className={`${SIZE_CLASSES[size]} shrink-0 object-contain select-none ${animClass}`}
      />
    ) : (
      <svg
        viewBox="0 0 220 220"
        role="img"
        aria-label={`Flyn, a raposinha aprendiz de violão (${mood})`}
        className={`${SIZE_CLASSES[size]} shrink-0 select-none overflow-visible ${animClass}`}
      >
        {/* Sombra suave no chão */}
        <ellipse
          cx="108"
          cy="204"
          rx="52"
          ry="8"
          fill="#754323"
          fillOpacity="0.16"
        />

        {/* Camada 1: Cauda */}
        <g id="tail">
          <path
            id="tail-base"
            d="M 142 152 C 186 150, 206 116, 186 92 C 174 78, 152 94, 146 124 Z"
            fill="#F47B20"
            stroke="#193B60"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            id="tail-tip"
            d="M 186 92 C 194 98, 195 112, 184 122 C 176 115, 174 102, 186 92 Z"
            fill="#FFF0D8"
            stroke="#193B60"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </g>

        {/* Camada 2: Pernas */}
        <g id="legs">
          <g id="leg-left">
            <rect
              x="80"
              y="168"
              width="18"
              height="26"
              rx="8"
              fill="#C94F19"
              stroke="#193B60"
              strokeWidth="3"
            />
            <ellipse
              cx="87"
              cy="194"
              rx="13"
              ry="7"
              fill="#193B60"
            />
          </g>
          <g id="leg-right">
            <rect
              x="118"
              y="168"
              width="18"
              height="26"
              rx="8"
              fill="#C94F19"
              stroke="#193B60"
              strokeWidth="3"
            />
            <ellipse
              cx="129"
              cy="194"
              rx="13"
              ry="7"
              fill="#193B60"
            />
          </g>
        </g>

        {/* Camada 3: Corpo */}
        <g id="body">
          <ellipse
            cx="108"
            cy="144"
            rx="38"
            ry="34"
            fill="#F47B20"
            stroke="#193B60"
            strokeWidth="3"
          />
          <ellipse cx="108" cy="148" rx="22" ry="22" fill="#FFF0D8" />
        </g>

        {/* Camada 4: Moletom Azul Petróleo */}
        <g id="hoodie">
          <path
            d="M 68 124 C 66 154, 72 172, 108 172 C 144 172, 150 154, 148 124 C 144 110, 128 106, 108 106 C 88 106, 72 110, 68 124 Z"
            fill="#087F9C"
            stroke="#193B60"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Gola e cordões do moletom */}
          <path
            d="M 86 112 Q 108 124 130 112"
            fill="none"
            stroke="#193B60"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="99"
            y1="118"
            x2="99"
            y2="132"
            stroke="#FFF0D8"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="117"
            y1="118"
            x2="117"
            y2="132"
            stroke="#FFF0D8"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>

        {/* Camada 5: Cabeça */}
        <g
          id="head"
          transform={mood === 'confused' ? 'rotate(-7 108 74)' : undefined}
        >
          <g id="ears">
            {/* Orelha esquerda */}
            <path
              d="M 68 58 L 54 18 L 90 42 Z"
              fill="#F47B20"
              stroke="#193B60"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path d="M 69 51 L 60 27 L 83 43 Z" fill="#FFF0D8" />
            {/* Orelha direita (levemente abaixada no mood confused) */}
            <path
              d={
                mood === 'confused'
                  ? 'M 148 60 L 172 34 L 128 44 Z'
                  : 'M 148 58 L 162 18 L 126 42 Z'
              }
              fill="#F47B20"
              stroke="#193B60"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d={
                mood === 'confused'
                  ? 'M 146 54 L 162 38 L 134 45 Z'
                  : 'M 147 51 L 156 27 L 133 43 Z'
              }
              fill="#FFF0D8"
            />
          </g>

          {/* Rosto */}
          <ellipse
            cx="108"
            cy="74"
            rx="46"
            ry="38"
            fill="#F47B20"
            stroke="#193B60"
            strokeWidth="3"
          />
          {/* Bochechas creme */}
          <path
            d="M 63 78 C 66 102, 86 112, 108 112 C 130 112, 150 102, 153 78 C 138 74, 122 86, 108 86 C 94 86, 78 74, 63 78 Z"
            fill="#FFF0D8"
          />

          {/* Topete */}
          <g id="hair">
            <path
              d="M 96 38 Q 106 24 114 36 Q 122 28 122 40"
              fill="#C94F19"
              stroke="#193B60"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Olhos */}
          <g id="eyes">
            {mood === 'happy' ? (
              <>
                <path
                  d="M 81 70 Q 88 61 95 70"
                  fill="none"
                  stroke="#193B60"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <path
                  d="M 121 70 Q 128 61 135 70"
                  fill="none"
                  stroke="#193B60"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </>
            ) : mood === 'sleepy' ? (
              <>
                <path
                  d="M 81 70 Q 88 75 95 70"
                  fill="none"
                  stroke="#193B60"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M 121 70 Q 128 75 135 70"
                  fill="none"
                  stroke="#193B60"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </>
            ) : mood === 'thumbsup' ? (
              <>
                <circle cx="88" cy="69" r="5.5" fill="#193B60" />
                <circle cx="86.5" cy="67" r="2" fill="#FFFFFF" />
                <path
                  d="M 121 70 Q 128 62 135 70"
                  fill="none"
                  stroke="#193B60"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </>
            ) : (
              <>
                <circle cx="88" cy="69" r="5.5" fill="#193B60" />
                <circle cx="86.5" cy="67" r="2" fill="#FFFFFF" />
                <circle cx="128" cy="69" r="5.5" fill="#193B60" />
                <circle cx="126.5" cy="67" r="2" fill="#FFFFFF" />
              </>
            )}
          </g>

          {/* Sobrancelhas */}
          <g id="eyebrows">
            {mood === 'confused' ? (
              <>
                <path
                  d="M 80 57 Q 88 53 95 58"
                  fill="none"
                  stroke="#754323"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 121 59 Q 128 62 135 56"
                  fill="none"
                  stroke="#754323"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </>
            ) : (
              <>
                <path
                  d="M 81 58 Q 88 55 95 58"
                  fill="none"
                  stroke="#754323"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M 121 58 Q 128 55 135 58"
                  fill="none"
                  stroke="#754323"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </>
            )}
          </g>

          {/* Nariz */}
          <g id="nose">
            <ellipse cx="108" cy="83" rx="6" ry="4.5" fill="#193B60" />
            <ellipse cx="106.5" cy="81.8" rx="1.8" ry="1" fill="#FFFFFF" opacity="0.65" />
          </g>

          {/* Boca */}
          <g id="mouth">
            {mood === 'sleepy' ? (
              <ellipse
                cx="108"
                cy="95"
                rx="5.5"
                ry="6.5"
                fill="#C94F19"
                stroke="#193B60"
                strokeWidth="2.2"
              />
            ) : mood === 'confused' ? (
              <path
                d="M 101 94 Q 108 90 115 95"
                fill="none"
                stroke="#193B60"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M 98 92 Q 108 102 118 92"
                fill="none"
                stroke="#193B60"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}
          </g>
        </g>

        {/* Camada 6: Violão */}
        <g
          id="guitar"
          transform={
            mood === 'happy'
              ? 'translate(0, 6) rotate(-8 108 148)'
              : mood === 'sleepy'
                ? 'translate(4, 10) rotate(8 108 148)'
                : undefined
          }
        >
          <g id="neck">
            <rect
              x="122"
              y="108"
              width="58"
              height="10"
              rx="3"
              transform="rotate(-24 122 108)"
              fill="#754323"
              stroke="#193B60"
              strokeWidth="2.4"
            />
          </g>
          <g id="tuning-pegs">
            <rect
              x="170"
              y="80"
              width="16"
              height="14"
              rx="3"
              transform="rotate(-24 170 80)"
              fill="#C94F19"
              stroke="#193B60"
              strokeWidth="2.2"
            />
            <circle cx="174" cy="78" r="2.2" fill="#FFF0D8" />
            <circle cx="180" cy="75" r="2.2" fill="#FFF0D8" />
            <circle cx="186" cy="83" r="2.2" fill="#FFF0D8" />
          </g>
          <g id="body-guitar">
            <path
              d="M 68 144 C 60 130, 74 116, 88 122 C 95 125, 98 122, 105 119 C 118 113, 132 124, 128 139 C 125 148, 128 156, 120 164 C 108 175, 84 174, 72 161 C 66 155, 72 150, 68 144 Z"
              fill="#F47B20"
              stroke="#193B60"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Boca do violão */}
            <circle
              cx="102"
              cy="141"
              r="9.5"
              fill="#754323"
              stroke="#FFF0D8"
              strokeWidth="2"
            />
            {/* Cavalete */}
            <rect
              x="79"
              y="147"
              width="11"
              height="5"
              rx="1.5"
              transform="rotate(-24 79 147)"
              fill="#193B60"
            />
          </g>
          <g id="strings">
            <line
              x1="84"
              y1="147"
              x2="173"
              y2="87"
              stroke="#FFF0D8"
              strokeWidth="1.2"
              strokeOpacity="0.9"
            />
            <line
              x1="86"
              y1="150"
              x2="175"
              y2="90"
              stroke="#FFF0D8"
              strokeWidth="1.2"
              strokeOpacity="0.9"
            />
          </g>
        </g>

        {/* Camada 7: Braços */}
        <g id="arms">
          {mood === 'happy' ? (
            <>
              <path
                d="M 70 124 C 50 104, 48 82, 58 74"
                fill="none"
                stroke="#F47B20"
                strokeWidth="13"
                strokeLinecap="round"
              />
              <path
                d="M 70 124 C 50 104, 48 82, 58 74"
                fill="none"
                stroke="#193B60"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <path
                d="M 146 124 C 166 104, 168 82, 158 74"
                fill="none"
                stroke="#F47B20"
                strokeWidth="13"
                strokeLinecap="round"
              />
              <path
                d="M 146 124 C 166 104, 168 82, 158 74"
                fill="none"
                stroke="#193B60"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </>
          ) : mood === 'thumbsup' ? (
            <>
              <circle
                cx="78"
                cy="144"
                r="7"
                fill="#F47B20"
                stroke="#193B60"
                strokeWidth="2.5"
              />
              {/* Braço direito fazendo joinha */}
              <path
                d="M 144 128 C 162 122, 170 112, 170 102"
                fill="none"
                stroke="#F47B20"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <circle
                cx="170"
                cy="102"
                r="7"
                fill="#F47B20"
                stroke="#193B60"
                strokeWidth="2.5"
              />
              <rect
                x="167"
                y="87"
                width="6"
                height="12"
                rx="3"
                fill="#F47B20"
                stroke="#193B60"
                strokeWidth="2.2"
              />
            </>
          ) : (
            <>
              <circle
                cx="86"
                cy="146"
                r="7.5"
                fill="#F47B20"
                stroke="#193B60"
                strokeWidth="2.5"
              />
              <circle
                cx="132"
                cy="128"
                r="7.5"
                fill="#F47B20"
                stroke="#193B60"
                strokeWidth="2.5"
              />
            </>
          )}
        </g>

        {/* Efeitos visuais por humor */}
        {mood === 'confused' && (
          <g>
            <circle
              cx="172"
              cy="34"
              r="14"
              fill="#FFFFFF"
              stroke="#087F9C"
              strokeWidth="2.5"
            />
            <text
              x="172"
              y="40"
              textAnchor="middle"
              fill="#087F9C"
              fontSize="16"
              fontWeight="800"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              ?
            </text>
          </g>
        )}

        {mood === 'beat' && (
          <g fill="#087F9C" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif">
            <text x="26" y="48" fontSize="18">
              ♪
            </text>
            <text x="178" y="42" fontSize="16" fill="#F47B20">
              ♫
            </text>
          </g>
        )}

        {mood === 'happy' && (
          <g fill="#F47B20">
            <text x="26" y="42" fontSize="16">
              ★
            </text>
            <text x="180" y="38" fontSize="14" fill="#087F9C">
              ★
            </text>
          </g>
        )}

        {mood === 'sleepy' && (
          <g
            className="flyn-zzz"
            fill="#087F9C"
            fontWeight="800"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            <text x="158" y="44" fontSize="13">
              Z
            </text>
            <text x="172" y="31" fontSize="16">
              Z
            </text>
            <text x="188" y="20" fontSize="11">
              z
            </text>
          </g>
        )}
      </svg>
    );

  if (!speech) {
    return <div className={`inline-flex items-center ${className}`}>{figure}</div>;
  }

  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border-2 border-amber-500/35 bg-zinc-900 px-3.5 py-2.5 shadow-sm ${className}`}
    >
      {figure}
      <div className="relative flex-1 rounded-xl border border-amber-500/30 bg-zinc-950 px-3 py-2 text-xs font-semibold leading-relaxed text-zinc-100 sm:text-sm">
        {speech}
      </div>
    </div>
  );
}
