import { ChatCircleText, Compass, Cube, Star, User, type Icon } from '@phosphor-icons/react';
import type { TopicIcon } from '../types';

export const TOPIC_ICONS: Record<TopicIcon, Icon> = {
  chat: ChatCircleText,
  person: User,
  shapes: Cube,
  compass: Compass,
};

export function Stars({
  value,
  size = 18,
  className = '',
}: {
  value: number;
  size?: number;
  className?: string;
}) {
  return (
    <span className={`stars ${className}`} role="img" aria-label={`Звёзд: ${value} из 3`}>
      {[1, 2, 3].map((index) => (
        <Star
          key={index}
          size={size}
          weight={index <= value ? 'fill' : 'regular'}
          className={index <= value ? 'star is-filled' : 'star'}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}
