import type { CSSProperties } from 'react';

interface FoxMascotProps {
  size?: number;
  className?: string;
}

export function FoxMascot({ size = 180, className = '' }: FoxMascotProps) {
  return (
    <div
      className={`fox ${className}`}
      style={{ '--fox-size': `${size}px` } as CSSProperties}
      aria-hidden="true"
    >
      <span className="fox__ear fox__ear--left" />
      <span className="fox__ear fox__ear--right" />
      <div className="fox__head">
        <span className="fox__cheek fox__cheek--left" />
        <span className="fox__cheek fox__cheek--right" />
        <span className="fox__muzzle">
          <span className="fox__nose" />
          <span className="fox__smile" />
        </span>
        <span className="fox__glasses">
          <span className="fox__lens">
            <span className="fox__eye" />
          </span>
          <span className="fox__bridge" />
          <span className="fox__lens">
            <span className="fox__eye" />
          </span>
        </span>
      </div>
      <div className="fox__bow">
        <span className="fox__bow-wing fox__bow-wing--left" />
        <span className="fox__bow-knot" />
        <span className="fox__bow-wing fox__bow-wing--right" />
      </div>
    </div>
  );
}
