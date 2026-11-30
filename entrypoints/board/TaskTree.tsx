import * as React from 'react';
import {
  Sortable,
  SortableContent,
  SortableItem,
  SortableItemHandle,
  SortableOverlay,
  useSortableItem,
} from '../../components/ui/sortable';
import {
  type Topic,
  type TaskNode,
  type CheckState,
  MAX_DEPTH,
  canIndent,
  canOutdent,
  checkState,
  countNodes,
  progress,
} from '../../utils/tree';

const INDENT = 18; // px per tier
const CLAMP_H = 44; // 2 lines (leading-5 = 20px) + 4px vertical padding

export type TaskLabel = HTMLSpanElement & { relayout?: () => void };

export interface TaskTreeProps {
  topic: Topic | null;
  rev: number;
  focusedTaskId: string | null;
  expandedIds: Set<string>;
  getEditTargetId: () => string | null;
  overlayContainer: Element | null;
  fmtRemaining: (endsAt: number) => string;
  onFocusTask: (id: string, label: HTMLElement) => void;
  onToggleFold: (id: string) => void;
  onToggleDone: (id: string) => void;
  onToggleEdit: (id: string) => void;
  onOpenEdit: (id: string) => void;
  onAddSubtask: (parentId: string) => void;
  onIndent: (id: string) => void;
  onOutdent: (id: string) => void;
  onDelete: (node: TaskNode) => void;
  onOpenTimer: (id: string) => void;
  onDragStartTask: (id: string) => void;
  onReorder: (activeId: string, overId: string) => void;
}

const cbClass = (s: CheckState) =>
  'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] leading-none ' +
  (s === 'all'
    ? 'border-green-600 bg-green-600 text-white'
    : 'border-neutral-300 bg-white text-transparent hover:border-neutral-400');

const cbGlyph = (s: CheckState) => (s === 'all' ? '✓' : '');

const textClass = (done: boolean) =>
  'block w-full whitespace-pre-wrap break-words rounded-md border border-transparent px-1 py-0.5 text-sm leading-5 outline-none' +
  (done ? ' text-neutral-400 line-through' : '');

const badgeClass = (p: { done: number; total: number }) =>
  'shrink-0 text-[10px] tabular-nums ' +
  (p.total === 0
    ? 'text-neutral-400'
    : p.done === p.total
      ? 'text-green-600'
      : p.done > 0
        ? 'text-amber-600'
        : 'text-neutral-400');

function ChevronIcon({ collapsed }: { collapsed?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d={collapsed ? 'm9 18 6-6-6-6' : 'm6 9 6 6 6-6'} />
    </svg>
  );
}

function GripIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="9" cy="5" r="1" fill="currentColor" />
      <circle cx="9" cy="12" r="1" fill="currentColor" />
      <circle cx="9" cy="19" r="1" fill="currentColor" />
      <circle cx="15" cy="5" r="1" fill="currentColor" />
      <circle cx="15" cy="12" r="1" fill="currentColor" />
      <circle cx="15" cy="19" r="1" fill="currentColor" />
    </svg>
  );
}

interface TaskRowProps {
  topic: Topic;
  node: TaskNode;
  depth: number;
  canDrag: boolean;
  rev: number;
  focusedTaskId: string | null;
  expandedIds: Set<string>;
  getEditTargetId: () => string | null;
  fmtRemaining: (endsAt: number) => string;
  onFocusTask: (id: string, label: HTMLElement) => void;
  onToggleFold: (id: string) => void;
  onToggleDone: (id: string) => void;
  onToggleEdit: (id: string) => void;
  onOpenEdit: (id: string) => void;
  onAddSubtask: (parentId: string) => void;
  onIndent: (id: string) => void;
  onOutdent: (id: string) => void;
  onDelete: (node: TaskNode) => void;
  onOpenTimer: (id: string) => void;
}

function TaskRow({
  topic,
  node,
  depth,
  canDrag,
  rev,
  focusedTaskId,
  expandedIds,
  getEditTargetId,
  fmtRemaining,
  onFocusTask,
  onToggleFold,
  onToggleDone,
  onToggleEdit,
  onOpenEdit,
  onAddSubtask,
  onIndent,
  onOutdent,
  onDelete,
  onOpenTimer,
}: TaskRowProps) {
  const { listeners } = useSortableItem();
  const labelRef = React.useRef<TaskLabel | null>(null);
  const expandBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const [expanded, setExpanded] = React.useState(() => expandedIds.has(node.id));

  const layoutText = React.useCallback(() => {
    const label = labelRef.current;
    const expandBtn = expandBtnRef.current;
    if (!label || !expandBtn) return;
    const isOpen = expandedIds.has(node.id);
    const overflowing = label.scrollHeight > CLAMP_H + 1;
    const clamped =
      !isOpen &&
      label.ownerDocument.activeElement !== label &&
      getEditTargetId() !== node.id;
    const clamp = clamped && overflowing;
    const borderV = label.offsetHeight - label.clientHeight;
    label.style.maxHeight = clamp ? `${CLAMP_H + borderV}px` : '';
    label.style.overflow = clamp ? 'hidden' : '';
    expandBtn.style.display = overflowing ? '' : 'none';
    expandBtn.textContent = isOpen ? '⤡' : '⤢';
  }, [expandedIds, getEditTargetId, node.id]);

  React.useLayoutEffect(() => {
    const label = labelRef.current;
    if (label) {
      label.relayout = layoutText;
    }
    layoutText();
  }, [layoutText, node.text, rev, expanded]);

  const state = checkState(node);
  const prog = progress(node);
  const timerDone = !!node.timer && node.timer.endsAt <= Date.now();
  const showIndent = canIndent(topic, node.id);
  const showOutdent = canOutdent(topic, node.id);

  const handleRowMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canDrag) return;
    if ((e.target as HTMLElement).closest('button, input, textarea, [data-timer-id], [data-no-drag]')) {
      return;
    }
    (listeners?.onMouseDown as ((ev: React.MouseEvent) => void) | undefined)?.(e);
  };

  const handleRowTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!canDrag) return;
    if ((e.target as HTMLElement).closest('button, input, textarea, [data-timer-id], [data-no-drag]')) {
      return;
    }
    (listeners?.onTouchStart as ((ev: React.TouchEvent) => void) | undefined)?.(e);
  };

  return (
    <div
      data-id={node.id}
      className={
        'row group flex min-w-full items-center gap-1 rounded-md px-1 py-0.5 hover:bg-neutral-100' +
        (node.id === focusedTaskId ? ' row-active' : '') +
        (timerDone ? ' row-timer-done' : '')
      }
      style={{ paddingLeft: `${(depth - 1) * INDENT + 4}px` }}
      onMouseDown={handleRowMouseDown}
      onTouchStart={handleRowTouchStart}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button, [data-timer-id]')) return;
        labelRef.current?.focus();
      }}
    >
      {canDrag ? (
        <SortableItemHandle
          data-drag-handle={node.id}
          title="Drag to reorder (same level)"
          aria-label={`Reorder ${node.text || 'task'}`}
          className="flex h-5 w-4 shrink-0 items-center justify-center rounded text-neutral-300 group-hover:text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          onClick={(e) => e.stopPropagation()}
        >
          <GripIcon />
        </SortableItemHandle>
      ) : (
        <span className="h-5 w-4 shrink-0" aria-hidden="true" />
      )}

      {node.children.length > 0 ? (
        <button
          type="button"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          title={node.collapsed ? 'Expand subtasks' : 'Collapse subtasks'}
          data-fold={node.id}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFold(node.id);
          }}
        >
          <ChevronIcon collapsed={node.collapsed} />
        </button>
      ) : (
        <span className="h-6 w-6 shrink-0" />
      )}

      <button
        type="button"
        className={cbClass(state)}
        title={
          node.children.length
            ? state === 'all'
              ? 'Uncheck all subtasks'
              : 'Check all subtasks'
            : node.done
              ? 'Mark as not done'
              : 'Mark as done'
        }
        onClick={(e) => {
          e.stopPropagation();
          onToggleDone(node.id);
        }}
      >
        {cbGlyph(state)}
      </button>

      <div className="min-w-[220px] flex-1">
        <span
          ref={labelRef}
          className={textClass(node.done)}
          tabIndex={0}
          data-label={node.id}
          data-placeholder={depth === 1 ? 'Task…' : 'Subtask…'}
          onFocus={(e) => {
            onFocusTask(node.id, e.currentTarget);
            layoutText();
          }}
          onBlur={() => layoutText()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              onOpenEdit(node.id);
            }
          }}
        >
          {node.text}
        </span>
      </div>

      <button
        ref={expandBtnRef}
        type="button"
        className="shrink-0 rounded-md px-1 text-[10px] leading-4 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
        title="Expand / collapse text"
        style={{ display: 'none' }}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          const next = !expandedIds.has(node.id);
          if (next) expandedIds.add(node.id);
          else expandedIds.delete(node.id);
          setExpanded(next);
          layoutText();
        }}
      />

      <span data-badge={node.id} className={badgeClass(prog)}>
        {prog.total ? `${prog.done}/${prog.total}` : ''}
      </span>

      {node.timer && (
        <span
          data-timer-id={node.id}
          data-ends={String(node.timer.endsAt)}
          data-state={timerDone ? 'done' : 'running'}
          className={
            'shrink-0 cursor-pointer rounded border border-neutral-200 px-1 text-[10px] tabular-nums text-neutral-500' +
            (timerDone ? ' timer-done' : '')
          }
          title="Timer — click to change or cancel"
          onClick={(e) => {
            e.stopPropagation();
            onOpenTimer(node.id);
          }}
        >
          {timerDone ? '⏰ time’s up' : `⏱ ${fmtRemaining(node.timer.endsAt)}`}
        </span>
      )}

      <span className="flex shrink-0 items-center gap-0.5 opacity-0 group-hover:opacity-100">
        <button
          type="button"
          data-edit={node.id}
          className="rounded-md px-1 text-xs text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          title="Edit task"
          onClick={(e) => {
            e.stopPropagation();
            onToggleEdit(node.id);
          }}
        >
          ✎
        </button>
        {depth < MAX_DEPTH && (
          <button
            type="button"
            className="rounded-md px-1 text-xs text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
            title="Add subtask"
            onClick={(e) => {
              e.stopPropagation();
              onAddSubtask(node.id);
            }}
          >
            ＋
          </button>
        )}
        {showIndent && (
          <button
            type="button"
            className="rounded-md px-1 text-xs text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
            title="Indent (Tab)"
            onClick={(e) => {
              e.stopPropagation();
              onIndent(node.id);
            }}
          >
            →
          </button>
        )}
        {showOutdent && (
          <button
            type="button"
            className="rounded-md px-1 text-xs text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
            title="Outdent (Shift+Tab)"
            onClick={(e) => {
              e.stopPropagation();
              onOutdent(node.id);
            }}
          >
            ←
          </button>
        )}
        <button
          type="button"
          className="rounded-md px-1 text-xs text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          title="Delete task"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(node);
          }}
        >
          ×
        </button>
      </span>
    </div>
  );
}

function DragOverlayRow({
  node,
  depth,
  isFocused,
  fmtRemaining,
}: {
  node: TaskNode;
  depth: number;
  isFocused: boolean;
  fmtRemaining: (endsAt: number) => string;
}) {
  const state = checkState(node);
  const prog = progress(node);
  const childCount = countNodes(node.children);
  const timerDone = !!node.timer && node.timer.endsAt <= Date.now();

  return (
    <div
      data-drag-overlay="true"
      className={
        'flex items-center gap-1 rounded-md border bg-white/95 px-1 py-0.5 font-sans text-neutral-800 shadow-lg ring-1 ring-neutral-900/5 ' +
        (timerDone
          ? 'border-orange-600 bg-amber-50/95'
          : isFocused
            ? 'border-green-600 bg-green-50/95'
            : 'border-neutral-300')
      }
      style={{ paddingLeft: `${(depth - 1) * INDENT + 4}px` }}
    >
      <span className="flex h-5 w-4 shrink-0 items-center justify-center text-neutral-500">
        <GripIcon />
      </span>
      {node.children.length > 0 ? (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center text-neutral-400">
          <ChevronIcon collapsed={node.collapsed} />
        </span>
      ) : (
        <span className="h-6 w-6 shrink-0" />
      )}
      <span className={cbClass(state)}>{cbGlyph(state)}</span>
      <span
        className={
          'min-w-0 flex-1 truncate px-1 py-0.5 text-sm leading-5' +
          (node.done ? ' text-neutral-400 line-through' : '')
        }
      >
        {node.text || (depth === 1 ? 'Task…' : 'Subtask…')}
      </span>
      {childCount > 0 && (
        <span className="shrink-0 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-500">
          +{childCount}
        </span>
      )}
      {prog.total > 0 && (
        <span className={badgeClass(prog)}>{`${prog.done}/${prog.total}`}</span>
      )}
      {node.timer && (
        <span
          className={
            'shrink-0 rounded border px-1 text-[10px] tabular-nums ' +
            (timerDone
              ? 'border-amber-400 bg-amber-100 text-amber-800'
              : 'border-neutral-200 text-neutral-500')
          }
        >
          {timerDone ? '⏰ time’s up' : `⏱ ${fmtRemaining(node.timer.endsAt)}`}
        </span>
      )}
    </div>
  );
}

interface SiblingListProps extends Omit<TaskTreeProps, 'topic'> {
  topic: Topic;
  nodes: TaskNode[];
  depth: number;
}

function SiblingList(props: SiblingListProps) {
  const {
    topic,
    nodes,
    depth,
    rev,
    focusedTaskId,
    overlayContainer,
    fmtRemaining,
    onDragStartTask,
    onReorder,
  } = props;

  // Fresh array identity whenever rev changes (utils/tree mutates lists in place),
  // while staying referentially stable during an active drag.
  const itemsValue = React.useMemo(() => [...nodes], [nodes, rev]);
  const canDrag = itemsValue.length > 1;

  return (
    <Sortable
      value={itemsValue}
      getItemValue={(n) => n.id}
      getItemLabel={(n) => n.text || 'Untitled task'}
      orientation="vertical"
      onDragStart={(e) => {
        onDragStartTask(String(e.active.id));
      }}
      onMove={({ activeIndex, overIndex }) => {
        const activeNode = itemsValue[activeIndex];
        const overNode = itemsValue[overIndex];
        if (activeNode && overNode) {
          onReorder(activeNode.id, overNode.id);
        }
      }}
    >
      <SortableContent className="flex min-w-full flex-col">
        {itemsValue.map((node) => (
          <SortableItem
            key={node.id}
            value={node.id}
            className="flex min-w-full flex-col"
          >
            <TaskRow
              topic={topic}
              node={node}
              depth={depth}
              canDrag={canDrag}
              rev={rev}
              focusedTaskId={focusedTaskId}
              expandedIds={props.expandedIds}
              getEditTargetId={props.getEditTargetId}
              fmtRemaining={fmtRemaining}
              onFocusTask={props.onFocusTask}
              onToggleFold={props.onToggleFold}
              onToggleDone={props.onToggleDone}
              onToggleEdit={props.onToggleEdit}
              onOpenEdit={props.onOpenEdit}
              onAddSubtask={props.onAddSubtask}
              onIndent={props.onIndent}
              onOutdent={props.onOutdent}
              onDelete={props.onDelete}
              onOpenTimer={props.onOpenTimer}
            />
            {!node.collapsed && node.children.length > 0 && (
              <SiblingList
                {...props}
                nodes={node.children}
                depth={depth + 1}
              />
            )}
          </SortableItem>
        ))}
      </SortableContent>
      <SortableOverlay container={overlayContainer}>
        {({ value }) => {
          const activeNode = itemsValue.find((n) => n.id === value);
          if (!activeNode) return null;
          return (
            <DragOverlayRow
              node={activeNode}
              depth={depth}
              isFocused={focusedTaskId === activeNode.id}
              fmtRemaining={fmtRemaining}
            />
          );
        }}
      </SortableOverlay>
    </Sortable>
  );
}

export function TaskTree(props: TaskTreeProps) {
  const { topic } = props;
  if (!topic || topic.tasks.length === 0) return null;
  return <SiblingList {...props} topic={topic} nodes={topic.tasks} depth={1} />;
}
