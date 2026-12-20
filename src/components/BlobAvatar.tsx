import React, { useEffect, useRef } from 'react';

interface BlobAvatarProps {
  color: string;
  size?: number | string;
  showEyes?: boolean;
  glow?: boolean;
  dimmed?: boolean;
  lookDirection?: { x: number; y: number };
  trackMouse?: boolean;
  className?: string;
}

export const BlobAvatar: React.FC<BlobAvatarProps> = ({
  color,
  size = 24,
  showEyes = true,
  glow = false,
  dimmed = false,
  lookDirection,
  trackMouse = false,
  className = '',
}) => {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const faceRef = useRef<HTMLSpanElement | null>(null);
  const faceAngleDeg = lookDirection
    ? (Math.atan2(lookDirection.y, lookDirection.x) * 180) / Math.PI - 90
    : 0;

  useEffect(() => {
    if (!trackMouse || !showEyes) return;
    const onMouseMove = (e: MouseEvent) => {
      const root = rootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const vx = e.clientX - (rect.left + rect.width / 2);
      const vy = e.clientY - (rect.top + rect.height / 2);
      const dist = Math.hypot(vx, vy);
      if (dist < 1) return;

      const strength = Math.min(1, dist / 48);
      const sx = (vx / dist) * strength;
      const sy = (vy / dist) * strength;

      const faceTransform = faceRef.current?.style.transform ?? '';
      const match = faceTransform.match(/rotate\(([-\d.]+)deg\)/);
      const deg = match ? parseFloat(match[1]) : faceAngleDeg;
      const rad = (deg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);

      const lx = sx * cos + sy * sin;
      const ly = -sx * sin + sy * cos;
      const t = `translate(${(lx * 8.5).toFixed(2)}px, ${(ly * 8.5).toFixed(2)}px)`;
      root.querySelectorAll<SVGElement | HTMLElement>('[data-pupil="true"]').forEach((pupil) => {
        pupil.style.transform = t;
      });
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, [trackMouse, showEyes, faceAngleDeg]);

  return (
    <span
      ref={rootRef}
      data-track-mouse={trackMouse ? 'true' : undefined}
      className={`${glow ? 'blob-active-glow ' : ''}${className}`.trim()}
      style={
        {
          '--blob-color': color,
          width: size,
          height: size,
          borderRadius: '50%',
          display: 'inline-flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          position: 'relative',
          flexShrink: 0,
          opacity: dimmed ? 0.48 : 1,
          background: `radial-gradient(circle at 35% 28%, rgba(255,255,255,0.28) 0%, transparent 45%), radial-gradient(circle at 50% 65%, rgba(0,0,0,0.22) 0%, transparent 65%), ${color}`,
          boxShadow: '0 2px 5px rgba(0,0,0,0.4), inset 0 -2px 4px rgba(0,0,0,0.28)',
          transition: 'transform 0.16s ease, box-shadow 0.16s ease',
        } as React.CSSProperties
      }
    >
      {showEyes && (
        <span
          ref={faceRef}
          data-face="true"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            transform: `rotate(${faceAngleDeg.toFixed(1)}deg)`,
            transition: 'transform 0.12s ease-out',
            pointerEvents: 'none',
          }}
        >
          <svg
            viewBox="0 0 100 46"
            style={{
              width: '68%',
              height: '31%',
              marginBottom: '13%',
              overflow: 'visible',
              display: 'block',
            }}
          >
            {[27, 73].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy={23} r={21} fill="#ffffff" />
                <circle
                  data-pupil="true"
                  cx={cx}
                  cy={23}
                  r={10}
                  fill="#171123"
                  style={{
                    transform: 'translateY(1.2px)',
                    transition: 'transform 0.06s ease-out',
                  }}
                />
              </g>
            ))}
          </svg>
        </span>
      )}
    </span>
  );
};
