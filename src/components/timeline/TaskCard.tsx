import type { CSSProperties } from "react";
import type { Task } from "@/types/models";
import { formatDayMonth } from "@/lib/timeline/format";
import CardTags, { type DisplayTag } from "./CardTags";
import { useCardTooltip } from "./useCardTooltip";
import "./TaskCard.css";

interface TaskCardProps {
  task: Task;
  left: number;
  width: number;
  background: string;
  color: string;
  tags: DisplayTag[];
  onClick: () => void;
}

const clampPercent = (v: number) => Math.min(100, Math.max(0, v));

export default function TaskCard({
  task,
  left,
  width,
  background,
  color,
  tags,
  onClick,
}: TaskCardProps) {
  const { ref, pos, show, hide } = useCardTooltip();

  const style = {
    left: `${left}%`,
    width: `${width}%`,
    "--card-bg": background,
    "--card-fg": color,
  } as CSSProperties;

  const startMs = new Date(task.start_at).getTime();
  const endMs = new Date(task.end_at).getTime();
  const deadlineMs = task.deadline ? new Date(task.deadline).getTime() : null;
  const spanMs = Math.max(1, endMs - startMs);
  const pinLeft =
    deadlineMs === null ? null : clampPercent(((deadlineMs - startMs) / spanMs) * 100);

  const metaLine = task.deadline
    ? `Дедлайн: ${formatDayMonth(new Date(task.deadline))}`
    : task.status;

  return (
    <div
      className="task"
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
      {pinLeft !== null && (
        <div
          className="task__pin"
          style={{ "--pin-x": `${pinLeft}%` } as CSSProperties}
        >
          <div className="task__dot" />
          <div className="task__stick" />
        </div>
      )}
      <div className="task__block">
        <span className="task__title">{task.title}</span>
        <span className="task__meta">{metaLine}</span>
        <CardTags tags={tags} />
      </div>

      {pos && (
        <div className="card-tooltip" style={pos}>
          <div className="card-tooltip__title">{task.title}</div>
          {task.annotation && (
            <div className="card-tooltip__text">{task.annotation}</div>
          )}
          <div className="card-tooltip__meta">{metaLine}</div>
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
