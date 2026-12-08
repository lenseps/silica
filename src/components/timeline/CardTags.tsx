import type { CSSProperties } from "react";
import "./CardTags.css";

/** Тег в разрешённом виде для отображения на карточке. */
export interface DisplayTag {
  id: string;
  name: string;
  background?: string;
  color?: string;
}

interface CardTagsProps {
  tags: DisplayTag[];
}

/** Сколько тегов показывать по имени, остальные — «+N» (раскрытие в тултипе карточки). */
const MAX_VISIBLE = 2;

/**
 * Ряд тегов внутри карточки записи: до MAX_VISIBLE пилюль с именами,
 * излишек — пилюля «+N». При нехватке места ряд обрезается по ширине карточки.
 */
export default function CardTags({ tags }: CardTagsProps) {
  if (tags.length === 0) return null;

  const visible = tags.slice(0, MAX_VISIBLE);
  const rest = tags.length - visible.length;

  const chipStyle = (tag: DisplayTag): CSSProperties | undefined =>
    tag.background && tag.color
      ? { background: tag.background, color: tag.color }
      : undefined;

  return (
    <span className="card-tags">
      {visible.map((tag) => (
        <span key={tag.id} className="card-tags__chip" style={chipStyle(tag)}>
          {tag.name}
        </span>
      ))}
      {rest > 0 && (
        <span className="card-tags__chip card-tags__chip--more">+{rest}</span>
      )}
    </span>
  );
}
