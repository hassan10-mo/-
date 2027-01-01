import { useEffect, useState } from 'react';
import { Leaf } from 'lucide-react';

interface PlantVisualProps {
  imageUrl?: string;
  illustrationKey?: string;
  accentHex?: string;
  alt: string;
  className?: string;
}

function BotanicalSvg({ kind, accent }: { kind: string; accent: string }) {
  const gradId = `bg-${kind}`;

  if (kind === 'calathea') {
    return (
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id={`${gradId}-wall`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F6F2E9" />
            <stop offset="100%" stopColor="#E6EFE8" />
          </linearGradient>
          <linearGradient id={`${gradId}-leaf`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B8F78" />
            <stop offset="100%" stopColor="#1E5E4F" />
          </linearGradient>
          <linearGradient id={`${gradId}-leaf-light`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#65B89E" />
            <stop offset="100%" stopColor="#2F7D69" />
          </linearGradient>
          <linearGradient id={`${gradId}-pot`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#EAE2D3" />
            <stop offset="60%" stopColor="#F5EFE3" />
            <stop offset="100%" stopColor="#D9CEBC" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${gradId}-wall)`} className="dark:opacity-20" />
        {/* Sunlit window glow */}
        <polygon points="0,0 130,0 90,230 0,230" fill="#FFFDF6" opacity="0.65" className="dark:opacity-10" />
        {/* Table surface */}
        <rect x="0" y="230" width="400" height="70" fill="#E6DDD0" className="dark:opacity-25" />
        <ellipse cx="200" cy="248" rx="64" ry="10" fill="#183326" opacity="0.14" />

        {/* Stems */}
        <g stroke="#2B6E5C" strokeWidth="4.5" strokeLinecap="round" fill="none">
          <path d="M196 196 Q170 150 128 118" />
          <path d="M204 196 Q236 146 274 116" />
          <path d="M200 196 Q198 135 200 84" />
          <path d="M194 196 Q156 168 116 162" />
          <path d="M206 196 Q244 166 284 158" />
          <path d="M198 196 Q178 138 156 96" />
          <path d="M202 196 Q226 138 244 96" />
        </g>

        {/* Rounded Calathea orbifolia leaves with silver stripes */}
        {[
          { cx: 156, cy: 90, rx: 38, ry: 30, rot: -22, fill: `url(#${gradId}-leaf)` },
          { cx: 244, cy: 88, rx: 40, ry: 31, rot: 22, fill: `url(#${gradId}-leaf)` },
          { cx: 118, cy: 132, rx: 40, ry: 28, rot: -34, fill: `url(#${gradId}-leaf-light)` },
          { cx: 282, cy: 130, rx: 40, ry: 28, rot: 34, fill: `url(#${gradId}-leaf-light)` },
          { cx: 200, cy: 76, rx: 42, ry: 36, rot: 0, fill: `url(#${gradId}-leaf)` },
          { cx: 150, cy: 158, rx: 34, ry: 24, rot: -18, fill: `url(#${gradId}-leaf)` },
          { cx: 250, cy: 156, rx: 35, ry: 24, rot: 18, fill: `url(#${gradId}-leaf-light)` },
          { cx: 200, cy: 132, rx: 36, ry: 28, rot: 4, fill: `url(#${gradId}-leaf-light)` },
        ].map((l, idx) => (
          <g key={idx} transform={`translate(${l.cx} ${l.cy}) rotate(${l.rot})`}>
            <ellipse cx="0" cy="0" rx={l.rx} ry={l.ry} fill={l.fill} />
            <line x1={-l.rx + 6} y1="0" x2={l.rx - 6} y2="0" stroke="#CBEFE2" strokeWidth="1.8" opacity="0.72" />
            <path d={`M ${-l.rx * 0.45} 0 Q ${-l.rx * 0.2} ${-l.ry * 0.55} 0 ${-l.ry * 0.85}`} stroke="#CBEFE2" strokeWidth="1.4" fill="none" opacity="0.6" />
            <path d={`M ${-l.rx * 0.1} 0 Q ${l.rx * 0.12} ${-l.ry * 0.55} ${l.rx * 0.3} ${-l.ry * 0.72}`} stroke="#CBEFE2" strokeWidth="1.4" fill="none" opacity="0.6" />
            <path d={`M ${-l.rx * 0.45} 0 Q ${-l.rx * 0.2} ${l.ry * 0.55} 0 ${l.ry * 0.85}`} stroke="#CBEFE2" strokeWidth="1.4" fill="none" opacity="0.55" />
            <path d={`M ${-l.rx * 0.1} 0 Q ${l.rx * 0.12} ${l.ry * 0.55} ${l.rx * 0.3} ${l.ry * 0.72}`} stroke="#CBEFE2" strokeWidth="1.4" fill="none" opacity="0.55" />
          </g>
        ))}

        {/* Ceramic cream pot */}
        <path d="M150 190 L250 190 L242 246 Q200 254 158 246 Z" fill={`url(#${gradId}-pot)`} />
        <ellipse cx="200" cy="190" rx="50" ry="7" fill="#3B2E25" />
      </svg>
    );
  }

  if (kind === 'thyme') {
    return (
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id={`${gradId}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DCEEF7" />
            <stop offset="100%" stopColor="#F5EFE3" />
          </linearGradient>
          <linearGradient id={`${gradId}-terra`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#BA6542" />
            <stop offset="55%" stopColor="#D67C55" />
            <stop offset="100%" stopColor="#A65334" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#${gradId}-sky)`} className="dark:opacity-20" />
        {/* Warm sunlit wall right side */}
        <rect x="260" y="0" width="140" height="232" fill="#EFE4D2" className="dark:opacity-20" />
        {/* Soft sunlight circle */}
        <circle cx="96" cy="58" r="38" fill="#FFF2BA" opacity="0.72" className="dark:opacity-20" />
        {/* Balcony stone ledge */}
        <rect x="0" y="226" width="400" height="74" fill="#DDD3C2" className="dark:opacity-25" />
        <ellipse cx="200" cy="248" rx="76" ry="10" fill="#183326" opacity="0.15" />

        {/* Back thyme sprigs */}
        <g stroke="#4E6D45" strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d="M168 184 Q146 132 126 96" />
          <path d="M180 184 Q166 124 162 84" />
          <path d="M222 184 Q240 128 256 88" />
          <path d="M236 184 Q264 138 286 108" />
          <path d="M200 184 Q198 118 202 74" />
        </g>

        {/* Tiny thyme leaflets */}
        {[
          [134, 108], [142, 120], [150, 134], [158, 148], [126, 96],
          [162, 92], [164, 108], [168, 124], [172, 140],
          [202, 82], [200, 98], [198, 114], [198, 130],
          [252, 96], [244, 112], [238, 128], [232, 144],
          [278, 118], [268, 132], [258, 146], [248, 158],
        ].map(([x, y], idx) => (
          <g key={idx}>
            <ellipse cx={x - 5} cy={y} rx="6" ry="3.2" fill={idx % 2 === 0 ? '#5C8F55' : '#73A666'} transform={`rotate(-30 ${x - 5} ${y})`} />
            <ellipse cx={x + 5} cy={y - 2} rx="6" ry="3.2" fill={idx % 2 === 0 ? '#4D7D47' : '#659958'} transform={`rotate(28 ${x + 5} ${y - 2})`} />
          </g>
        ))}

        {/* Lush foreground flat-leaf parsley clusters */}
        <g stroke="#2C6E42" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M188 186 Q156 154 126 144" />
          <path d="M196 186 Q184 146 172 126" />
          <path d="M210 186 Q226 144 242 128" />
          <path d="M218 186 Q252 156 278 150" />
          <path d="M200 186 L202 138" />
        </g>
        {[
          { x: 126, y: 144, s: 1.05, c: '#35854D' },
          { x: 152, y: 132, s: 0.95, c: '#48A05E' },
          { x: 176, y: 122, s: 1.05, c: '#2E7845' },
          { x: 204, y: 134, s: 1.15, c: '#3D9254' },
          { x: 234, y: 122, s: 1.0, c: '#4AA261' },
          { x: 256, y: 142, s: 1.05, c: '#2F7A47' },
          { x: 276, y: 154, s: 0.92, c: '#3F9456' },
          { x: 164, y: 160, s: 1.0, c: '#4AA261' },
          { x: 228, y: 158, s: 1.0, c: '#35854D' },
          { x: 196, y: 162, s: 0.95, c: '#54AE69' },
        ].map((p, idx) => (
          <g key={idx} transform={`translate(${p.x} ${p.y}) scale(${p.s})`}>
            <circle cx="-8" cy="-4" r="9" fill={p.c} />
            <circle cx="8" cy="-4" r="9" fill={p.c} />
            <circle cx="0" cy="-12" r="9" fill={p.c} />
            <circle cx="0" cy="0" r="8" fill={p.c} />
          </g>
        ))}

        {/* Terracotta pot */}
        <path d="M138 188 L262 188 L250 246 Q200 254 150 246 Z" fill={`url(#${gradId}-terra)`} />
        <rect x="132" y="178" width="136" height="16" rx="5" fill="#C96F49" />
        <ellipse cx="200" cy="180" rx="64" ry="6" fill="#463125" opacity="0.55" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 160 120" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F2FAF5" />
          <stop offset="100%" stopColor="#DFF2E6" />
        </linearGradient>
      </defs>
      <rect width="160" height="120" fill={`url(#${gradId})`} className="dark:opacity-20" />
      <circle cx="128" cy="28" r="24" fill="#FFEBA3" opacity="0.78" className="dark:opacity-25" />
      <path d="M58 84 L102 84 L96 108 L64 108 Z" fill="#DA8257" opacity="0.92" />
      <rect x="54" y="79" width="52" height="7" rx="3" fill="#C97046" />
      <g>
        <path d="M80 79 C78 62 66 48 54 42" fill="none" stroke="#286E4E" strokeWidth="3" strokeLinecap="round" />
        <path d="M80 79 C82 60 94 46 106 40" fill="none" stroke="#286E4E" strokeWidth="3" strokeLinecap="round" />
        <path d="M80 79 L80 30" fill="none" stroke="#286E4E" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="52" cy="40" rx="13" ry="8" fill={accent} opacity="0.82" transform="rotate(-32 52 40)" />
        <ellipse cx="108" cy="38" rx="13" ry="8" fill={accent} opacity="0.88" transform="rotate(30 108 38)" />
        <ellipse cx="80" cy="28" rx="11" ry="14" fill={accent} opacity="0.95" />
        <ellipse cx="64" cy="60" rx="11" ry="6" fill="#52A87B" opacity="0.85" transform="rotate(-20 64 60)" />
        <ellipse cx="96" cy="58" rx="11" ry="6" fill="#52A87B" opacity="0.85" transform="rotate(20 96 58)" />
      </g>
    </svg>
  );
}

export function PlantVisual({
  imageUrl,
  illustrationKey = 'monstera',
  accentHex = '#259460',
  alt,
  className = 'w-full h-full object-cover',
}: PlantVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={className}
      />
    );
  }

  return (
    <div className="w-full h-full relative bg-[#EAF5EE] dark:bg-[#192B22] flex items-center justify-center overflow-hidden transition-colors">
      <BotanicalSvg kind={illustrationKey} accent={accentHex} />
      <span className="sr-only">
        <Leaf className="w-4 h-4" />
        {alt}
      </span>
    </div>
  );
}
