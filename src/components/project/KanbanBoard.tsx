"use client";

import React, { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Edit2, GripVertical, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/app-store";
import { cn } from "@/lib/utils";
import {
  LiquidGlassButton,
  LiquidGlassInput,
  LiquidGlassTaskCard,
  type TaskCardItem,
} from "@/components/liquid";

export interface BoardColumnData {
  id: string;
  name: string;
  color: string;
  position: number;
}

export interface BoardTaskData extends TaskCardItem {
  projectId: string;
  columnId: string | null;
  position: number;
  startDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

function SortableTaskItem({
  task,
  onOpen,
  canEdit,
}: {
  task: BoardTaskData;
  onOpen: (id: string) => void;
  canEdit: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `task:${task.id}`,
    data: { type: "task", task },
    disabled: !canEdit,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.25 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <LiquidGlassTaskCard task={task} onClick={() => onOpen(task.id)} />
    </div>
  );
}

function KanbanColumn({
  column,
  tasks,
  canEdit,
  onOpenTask,
  onQuickAddTask,
  onRenameColumn,
  onDeleteColumn,
}: {
  column: BoardColumnData;
  tasks: BoardTaskData[];
  canEdit: boolean;
  onOpenTask: (id: string) => void;
  onQuickAddTask: (columnId: string, title: string) => Promise<void>;
  onRenameColumn: (columnId: string, name: string) => Promise<void>;
  onDeleteColumn: (columnId: string) => Promise<void>;
}) {
  const {
    attributes,
    listeners,
    setNodeRef: setColRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `col:${column.id}`,
    data: { type: "column", column },
    disabled: !canEdit,
  });

  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `drop:${column.id}`,
    data: { type: "column-drop", columnId: column.id },
  });

  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [colName, setColName] = useState(column.name);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  async function submitNewTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onQuickAddTask(column.id, newTitle.trim());
    setNewTitle("");
    setAdding(false);
  }

  async function submitRename() {
    setEditingName(false);
    if (colName.trim() && colName.trim() !== column.name) {
      await onRenameColumn(column.id, colName.trim());
    } else {
      setColName(column.name);
    }
  }

  return (
    <div
      ref={setColRef}
      style={style}
      data-column-id={column.id}
      className={cn(
        "w-[84vw] sm:w-[320px] shrink-0 flex flex-col rounded-[26px] liquid-chrome liquid-rim p-3.5 max-h-[calc(100vh-16rem)] relative overflow-hidden transition-all duration-200",
        isOver && "ring-2 ring-violet-400/70 bg-violet-500/[0.08]"
      )}
    >
      {/* Column chromatic top hairline */}
      <div
        className="absolute top-0 left-0 right-0 h-[2px] opacity-80"
        style={{ backgroundColor: column.color }}
      />

      {/* Column Header */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-2 border-b border-slate-900/6 dark:border-white/[0.08]">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {canEdit && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label="Drag column"
              className="text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-grab active:cursor-grabbing"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </button>
          )}
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
            style={{ backgroundColor: column.color }}
          />
          {editingName ? (
            <input
              autoFocus
              value={colName}
              onChange={(e) => setColName(e.target.value)}
              onBlur={submitRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") submitRename();
                if (e.key === "Escape") {
                  setColName(column.name);
                  setEditingName(false);
                }
              }}
              className="liquid-input h-7 px-2 rounded-lg text-xs font-semibold w-full"
            />
          ) : (
            <h3 className="text-[13.5px] font-semibold text-slate-900 dark:text-white truncate">
              {column.name}
            </h3>
          )}
          <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full liquid-recessed text-slate-600 dark:text-slate-300">
            {tasks.length}
          </span>
        </div>

        {canEdit && (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setEditingName(true)}
              aria-label={`Rename ${column.name}`}
              className="p-1.5 rounded-lg text-slate-400 hover:text-violet-400 hover:bg-white/10 cursor-pointer transition-colors"
            >
              <Edit2 className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteColumn(column.id)}
              aria-label={`Delete ${column.name}`}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Cards Container */}
      <div
        ref={setDropRef}
        className={cn(
          "flex-1 overflow-y-auto space-y-2.5 pr-0.5 min-h-[72px] rounded-xl transition-colors",
          isOver && "bg-violet-500/[0.05]"
        )}
      >
        <SortableContext
          items={tasks.map((t) => `task:${t.id}`)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.map((task) => (
            <SortableTaskItem
              key={task.id}
              task={task}
              onOpen={onOpenTask}
              canEdit={canEdit}
            />
          ))}
        </SortableContext>
      </div>

      {/* Quick Add */}
      {canEdit && (
        <div className="pt-2.5 mt-2 border-t border-slate-900/6 dark:border-white/[0.07]">
          {adding ? (
            <form onSubmit={submitNewTask} className="space-y-2">
              <LiquidGlassInput
                autoFocus
                placeholder="Enter task title..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
              <div className="flex gap-2">
                <LiquidGlassButton type="submit" size="xs" className="flex-1">
                  Add Card
                </LiquidGlassButton>
                <LiquidGlassButton
                  size="xs"
                  variant="ghost"
                  onClick={() => {
                    setAdding(false);
                    setNewTitle("");
                  }}
                >
                  Cancel
                </LiquidGlassButton>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-300 hover:bg-white/[0.07] hover:text-violet-400 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add task
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function KanbanBoard({
  boardId,
  projectId,
  columns: initialColumns,
  tasks: initialTasks,
  canEdit,
  onMutated,
}: {
  boardId: string;
  projectId: string;
  columns: BoardColumnData[];
  tasks: BoardTaskData[];
  canEdit: boolean;
  onMutated: () => void;
}) {
  const { setActiveTaskId } = useAppStore();
  const [columns, setColumns] = useState<BoardColumnData[]>(initialColumns);
  const [tasks, setTasks] = useState<BoardTaskData[]>(initialTasks);
  const [activeTask, setActiveTask] = useState<BoardTaskData | null>(null);
  const [addingCol, setAddingCol] = useState(false);
  const [newColName, setNewColName] = useState("");

  React.useEffect(() => {
    if (!activeTask) {
      // Reconcile the optimistic board state with the latest server query after mutations.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setColumns(initialColumns);
      setTasks(initialTasks);
    }
  }, [initialColumns, initialTasks, activeTask]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const tasksByColumn = useMemo(() => {
    const map = new Map<string, BoardTaskData[]>();
    for (const c of columns) map.set(c.id, []);
    for (const t of tasks) {
      if (t.columnId && map.has(t.columnId)) {
        map.get(t.columnId)!.push(t);
      }
    }
    for (const [, list] of map) {
      list.sort((a, b) => a.position - b.position);
    }
    return map;
  }, [columns, tasks]);

  function handleDragStart(event: DragStartEvent) {
    const id = String(event.active.id);
    if (id.startsWith("task:")) {
      const taskId = id.replace("task:", "");
      const found = tasks.find((t) => t.id === taskId) ?? null;
      setActiveTask(found);
    }
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    if (!activeId.startsWith("task:")) return;
    const taskId = activeId.replace("task:", "");
    const dragged = tasks.find((t) => t.id === taskId);
    if (!dragged) return;

    let targetColumnId: string | null = null;
    if (overId.startsWith("drop:")) {
      targetColumnId = overId.replace("drop:", "");
    } else if (overId.startsWith("col:")) {
      targetColumnId = overId.replace("col:", "");
    } else if (overId.startsWith("task:")) {
      const overTaskId = overId.replace("task:", "");
      const overTask = tasks.find((t) => t.id === overTaskId);
      targetColumnId = overTask?.columnId ?? null;
    }

    if (targetColumnId && targetColumnId !== dragged.columnId) {
      const targetCol = columns.find((c) => c.id === targetColumnId);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, columnId: targetColumnId, status: targetCol?.name ?? t.status }
            : t
        )
      );
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const prevTasksSnapshot = [...tasks];
    const prevColsSnapshot = [...columns];
    setActiveTask(null);

    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    if (activeId.startsWith("col:") && overId.startsWith("col:")) {
      const fromColId = activeId.replace("col:", "");
      const toColId = overId.replace("col:", "");
      if (fromColId === toColId) return;

      const oldIndex = columns.findIndex((c) => c.id === fromColId);
      const newIndex = columns.findIndex((c) => c.id === toColId);
      const reordered = arrayMove(columns, oldIndex, newIndex).map((c, idx) => ({
        ...c,
        position: idx,
      }));
      setColumns(reordered);

      const res = await fetch("/api/columns/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          boardId,
          columnIds: reordered.map((c) => c.id),
        }),
      });
      if (!res.ok) {
        setColumns(prevColsSnapshot);
        toast.error("Failed to reorder columns");
      } else {
        onMutated();
      }
      return;
    }

    if (!activeId.startsWith("task:")) return;
    const taskId = activeId.replace("task:", "");
    const movedTask = tasks.find((t) => t.id === taskId);
    if (!movedTask || !movedTask.columnId) return;

    const targetColTasks = tasks
      .filter((t) => t.columnId === movedTask.columnId)
      .sort((a, b) => a.position - b.position);

    let targetIndex = targetColTasks.length - 1;
    if (overId.startsWith("task:")) {
      const overTaskId = overId.replace("task:", "");
      const idx = targetColTasks.findIndex((t) => t.id === overTaskId);
      if (idx >= 0) targetIndex = idx;
    }

    const fromIndex = targetColTasks.findIndex((t) => t.id === taskId);
    const reorderedCol =
      fromIndex >= 0
        ? arrayMove(targetColTasks, fromIndex, targetIndex)
        : targetColTasks;

    const finalPosition = Math.max(
      0,
      reorderedCol.findIndex((t) => t.id === taskId)
    );

    setTasks((prev) =>
      prev.map((t) => {
        const idx = reorderedCol.findIndex((x) => x.id === t.id);
        return idx >= 0 ? { ...t, position: idx } : t;
      })
    );

    try {
      const res = await fetch(`/api/tasks/${taskId}/move`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          columnId: movedTask.columnId,
          position: finalPosition,
        }),
      });
      if (!res.ok) throw new Error("Move failed");
      onMutated();
    } catch {
      setTasks(prevTasksSnapshot);
      toast.error("Could not move task — changes reverted");
    }
  }

  async function handleQuickAddTask(columnId: string, title: string) {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId, columnId, title }),
    });
    if (!res.ok) {
      const d = await res.json();
      toast.error(d.error || "Failed to create task");
      return;
    }
    toast.success("Task created");
    onMutated();
  }

  async function handleCreateColumn(e: React.FormEvent) {
    e.preventDefault();
    if (!newColName.trim()) return;
    const res = await fetch("/api/columns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ boardId, name: newColName.trim() }),
    });
    if (!res.ok) {
      const d = await res.json();
      toast.error(d.error || "Failed to create column");
      return;
    }
    setNewColName("");
    setAddingCol(false);
    toast.success("Column added");
    onMutated();
  }

  async function handleRenameColumn(columnId: string, name: string) {
    const res = await fetch(`/api/columns/${columnId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      toast.success("Column renamed");
      onMutated();
    }
  }

  async function handleDeleteColumn(columnId: string) {
    const res = await fetch(`/api/columns/${columnId}`, {
      method: "DELETE",
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Cannot delete column");
      return;
    }
    toast.success("Column deleted (tasks preserved)");
    onMutated();
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex items-start gap-4 overflow-x-auto pb-4">
        <SortableContext
          items={columns.map((c) => `col:${c.id}`)}
          strategy={horizontalListSortingStrategy}
        >
          {columns.map((col) => (
            <KanbanColumn
              key={col.id}
              column={col}
              tasks={tasksByColumn.get(col.id) ?? []}
              canEdit={canEdit}
              onOpenTask={setActiveTaskId}
              onQuickAddTask={handleQuickAddTask}
              onRenameColumn={handleRenameColumn}
              onDeleteColumn={handleDeleteColumn}
            />
          ))}
        </SortableContext>

        {canEdit && (
          <div className="w-72 shrink-0">
            {addingCol ? (
              <form
                onSubmit={handleCreateColumn}
                className="liquid-chrome liquid-rim rounded-[26px] p-4 space-y-3"
              >
                <LiquidGlassInput
                  autoFocus
                  placeholder="Column name..."
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                />
                <div className="flex gap-2">
                  <LiquidGlassButton type="submit" size="xs" className="flex-1">
                    Add Column
                  </LiquidGlassButton>
                  <LiquidGlassButton
                    size="xs"
                    variant="ghost"
                    onClick={() => setAddingCol(false)}
                  >
                    Cancel
                  </LiquidGlassButton>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAddingCol(true)}
                className="w-full h-14 rounded-[26px] liquid-recessed border-dashed flex items-center justify-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-300 hover:text-violet-400 hover:border-violet-400/40 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Column
              </button>
            )}
          </div>
        )}
      </div>

      <DragOverlay>
        {activeTask ? <LiquidGlassTaskCard task={activeTask} isDragging /> : null}
      </DragOverlay>
    </DndContext>
  );
}
