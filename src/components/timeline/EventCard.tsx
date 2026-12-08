import type { CSSProperties } from "react";
import type { Event } from "@/types/models";
import { humanDuration } from "@/lib/timeline/format";
import CardTags, { type DisplayTag } from "./CardTags";
import { useCardTooltip } from "./useCardTooltip";
import "./EventCard.css";

interface EventCardProps {
  event: Event;
  left: number;
  width: number;
  background: string;
  color: string;
  tags: DisplayTag[];
  onClick: () => void;
}

export default function EventCard({
  event,
  left,
  width,
  background,
  color,
  tags,
  onClick,
}: EventCardProps) {
  const { ref, pos, show, hide } = useCardTooltip();

  const style = {
    left: `${left}%`,
    width: `${width}%`,
    "--card-bg": background,
    "--card-fg": color,
  } as CSSProperties;

  const duration = humanDuration(event.start_at, event.end_at);

  return (
    <div
      className="event"
      style={style}
      ref={ref}
      onMouseEnter={show}
      onMouseLeave={hide}
      onClick={(e) => {
        e.stopPropagation();
        hide();
        onClick();
      }}
    >
      <span className="event__title">{event.title}</span>
      <span className="event__meta">{duration}</span>
      <CardTags tags={tags} />

      {pos && (
        <div className="card-tooltip" style={pos}>
          <div className="card-tooltip__title">{event.title}</div>
          {event.annotation && (
            <div className="card-tooltip__text">{event.annotation}</div>
          )}
          <div className="card-tooltip__meta">{duration}</div>
          {tags.length > 0 && (
            <div className="card-tooltip__tags">
              Теги: {tags.map((tag) => tag.name).join(", ")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
