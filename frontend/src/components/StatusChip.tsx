import type { TaskStatus } from '@/types';

interface Props {
  status: TaskStatus;
  onClick?: () => void;
  className?: string;
}

const LABELS: Record<TaskStatus, string> = {
  ToDo: 'To Do',
  InProgress: 'In Progress',
  Done: 'Done',
};

const CLASSES: Record<TaskStatus, string> = {
  ToDo:       'chip-todo badge-dot',
  InProgress: 'chip-prog badge-dot',
  Done:       'chip-done badge-dot',
};

/** Click-to-cycle status chip. Pass onClick to advance through statuses. */
export function StatusChip({ status, onClick, className = '' }: Props) {
  const base = `${CLASSES[status]} ${className}`;
  if (onClick) {
    return (
      <button
        type="button"
        className={`${base} cursor-pointer hover:opacity-80 transition-opacity`}
        title="Click to advance status"
        onClick={onClick}
      >
        {LABELS[status]}
      </button>
    );
  }
  return <span className={base}>{LABELS[status]}</span>;
}
