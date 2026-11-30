"use client";

import React, { useState, useEffect } from "react";
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
} from "@hello-pangea/dnd";
import {
  GripVertical,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  LayoutGrid,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export interface MetaBoxItem {
  id: string;
  title: string;
  component: React.ReactNode;
  defaultColumn: "main" | "sidebar";
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  isDraggable?: boolean;
}

interface WordPressDragDropContainerProps {
  storageKey: string;
  boxes: MetaBoxItem[];
}

export const WordPressDragDropContainer = ({
  storageKey,
  boxes,
}: WordPressDragDropContainerProps) => {
  const [mounted, setMounted] = useState(false);
  const [mainBoxIds, setMainBoxIds] = useState<string[]>([]);
  const [sidebarBoxIds, setSidebarBoxIds] = useState<string[]>([]);
  const [collapsedBoxes, setCollapsedBoxes] = useState<Record<string, boolean>>({});

  const boxMap = React.useMemo(() => {
    const map = new Map<string, MetaBoxItem>();
    boxes.forEach((b) => map.set(b.id, b));
    return map;
  }, [boxes]);

  // Load order and collapsed states from localStorage on mount
  useEffect(() => {
    setMounted(true);
    const savedLayout = localStorage.getItem(`wp_layout_${storageKey}`);
    const savedCollapsed = localStorage.getItem(`wp_collapsed_${storageKey}`);

    if (savedCollapsed) {
      try {
        setCollapsedBoxes(JSON.parse(savedCollapsed));
      } catch (e) {
        console.error(e);
      }
    }

    if (savedLayout) {
      try {
        const parsed = JSON.parse(savedLayout);
        if (parsed.main && parsed.sidebar) {
          // Filter out stale IDs and append any new box IDs
          const validMain = parsed.main.filter((id: string) => boxMap.has(id));
          const validSidebar = parsed.sidebar.filter((id: string) => boxMap.has(id));
          
          const handledIds = new Set([...validMain, ...validSidebar]);
          boxes.forEach((b) => {
            if (!handledIds.has(b.id)) {
              if (b.defaultColumn === "sidebar") validSidebar.push(b.id);
              else validMain.push(b.id);
            }
          });

          setMainBoxIds(validMain);
          setSidebarBoxIds(validSidebar);
          return;
        }
      } catch (e) {
        console.error(e);
      }
    }

    // Default column assignment
    const defaultMain: string[] = [];
    const defaultSidebar: string[] = [];
    boxes.forEach((b) => {
      if (b.defaultColumn === "sidebar") defaultSidebar.push(b.id);
      else defaultMain.push(b.id);
    });
    setMainBoxIds(defaultMain);
    setSidebarBoxIds(defaultSidebar);
  }, [storageKey, boxes, boxMap]);

  // Save layout to localStorage
  const saveLayout = (mainIds: string[], sidebarIds: string[]) => {
    setMainBoxIds(mainIds);
    setSidebarBoxIds(sidebarIds);
    localStorage.setItem(
      `wp_layout_${storageKey}`,
      JSON.stringify({ main: mainIds, sidebar: sidebarIds })
    );
  };

  const toggleCollapse = (id: string) => {
    const next = { ...collapsedBoxes, [id]: !collapsedBoxes[id] };
    setCollapsedBoxes(next);
    localStorage.setItem(`wp_collapsed_${storageKey}`, JSON.stringify(next));
  };

  const handleResetLayout = () => {
    const defaultMain: string[] = [];
    const defaultSidebar: string[] = [];
    boxes.forEach((b) => {
      if (b.defaultColumn === "sidebar") defaultSidebar.push(b.id);
      else defaultMain.push(b.id);
    });
    setMainBoxIds(defaultMain);
    setSidebarBoxIds(defaultSidebar);
    setCollapsedBoxes({});
    localStorage.removeItem(`wp_layout_${storageKey}`);
    localStorage.removeItem(`wp_collapsed_${storageKey}`);
  };

  const moveBox = (id: string, direction: "up" | "down", column: "main" | "sidebar") => {
    const list = column === "main" ? [...mainBoxIds] : [...sidebarBoxIds];
    const index = list.indexOf(id);
    if (index === -1) return;

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    const [moved] = list.splice(index, 1);
    list.splice(targetIndex, 0, moved);

    if (column === "main") {
      saveLayout(list, sidebarBoxIds);
    } else {
      saveLayout(mainBoxIds, list);
    }
  };

  const onDragEnd = (result: DropResult) => {
    const { source, destination } = result;
    if (!destination) return;

    const sourceCol = source.droppableId;
    const destCol = destination.droppableId;

    if (sourceCol === destCol) {
      const list = sourceCol === "main" ? [...mainBoxIds] : [...sidebarBoxIds];
      const [removed] = list.splice(source.index, 1);
      list.splice(destination.index, 0, removed);

      if (sourceCol === "main") {
        saveLayout(list, sidebarBoxIds);
      } else {
        saveLayout(mainBoxIds, list);
      }
    } else {
      const sourceList = sourceCol === "main" ? [...mainBoxIds] : [...sidebarBoxIds];
      const destList = destCol === "main" ? [...mainBoxIds] : [...sidebarBoxIds];

      const [removed] = sourceList.splice(source.index, 1);
      destList.splice(destination.index, 0, removed);

      if (sourceCol === "main") {
        saveLayout(sourceList, destList);
      } else {
        saveLayout(destList, sourceList);
      }
    }
  };

  if (!mounted) {
    // Render initial static SSR structure
    const defaultMain = boxes.filter((b) => b.defaultColumn === "main");
    const defaultSidebar = boxes.filter((b) => b.defaultColumn === "sidebar");

    return (
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-4">
          <div className="lg:col-span-3 min-w-0 space-y-6">
            {defaultMain.map((box) => (
              <div key={box.id}>{box.component}</div>
            ))}
          </div>
          <div className="lg:col-span-1 min-w-0 space-y-6">
            {defaultSidebar.map((box) => (
              <div key={box.id}>{box.component}</div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Screen Options Reset Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-card/70 backdrop-blur-xl border border-border/60 rounded-2xl px-4 py-2.5 text-xs text-muted-foreground shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)]">
        <span className="flex items-center gap-2 font-semibold text-foreground/85">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
            <LayoutGrid className="h-3.5 w-3.5" />
          </div>
          WordPress Meta Box Layout: Drag handles or use arrows to reorder sections.
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleResetLayout}
          className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Layout
        </Button>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid gap-6 lg:grid-cols-4">
          {/* Main Area Column (3 cols) */}
          <Droppable droppableId="main">
            {(provided, snapshot) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className={`lg:col-span-3 min-w-0 space-y-6 transition-colors duration-200 rounded-2xl p-1 ${
                  snapshot.isDraggingOver ? "bg-primary/5 border border-dashed border-primary/30" : ""
                }`}
              >
                {mainBoxIds.map((id, index) => {
                  const box = boxMap.get(id);
                  if (!box) return null;
                  const isCollapsed = collapsedBoxes[id] ?? box.defaultCollapsed ?? false;

                  if (box.isDraggable === false) {
                    return (
                      <div key={id} className="space-y-6">
                        {box.component}
                      </div>
                    );
                  }

                  return (
                    <Draggable key={id} draggableId={id} index={index}>
                      {(dragProvided, dragSnapshot) => (
                        <div
                          ref={dragProvided.innerRef}
                          {...dragProvided.draggableProps}
                          className={`transition-shadow duration-150 ${
                            dragSnapshot.isDragging ? "opacity-90 shadow-2xl scale-[1.01] z-50" : ""
                          }`}
                        >
                          <MetaBoxWrapper
                            box={box}
                            isCollapsed={isCollapsed}
                            onToggleCollapse={() => toggleCollapse(id)}
                            onMoveUp={() => moveBox(id, "up", "main")}
                            onMoveDown={() => moveBox(id, "down", "main")}
                            canMoveUp={index > 0}
                            canMoveDown={index < mainBoxIds.length - 1}
                            dragHandleProps={dragProvided.dragHandleProps}
                          />
                        </div>
                      )}
                    </Draggable>
                  );
                })}
                {provided.placeholder}
              </div>
            )}
          </Droppable>

          {/* Sidebar Column (1 col) */}
          <Droppable droppableId="sidebar">
            {(provided, snapshot) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className={`lg:col-span-1 min-w-0 space-y-6 transition-colors duration-200 rounded-xl p-1 ${
                  snapshot.isDraggingOver ? "bg-primary/5 border border-dashed border-primary/30" : ""
                }`}
              >
                {sidebarBoxIds.map((id, index) => {
                  const box = boxMap.get(id);
                  if (!box) return null;
                  const isCollapsed = collapsedBoxes[id] ?? box.defaultCollapsed ?? false;

                  if (box.isDraggable === false) {
                    return (
                      <div key={id} className="space-y-6">
                        {box.component}
                      </div>
                    );
                  }

                  return (
                    <Draggable key={id} draggableId={id} index={index}>
                      {(dragProvided, dragSnapshot) => (
                        <div
                          ref={dragProvided.innerRef}
                          {...dragProvided.draggableProps}
                          className={`transition-shadow duration-150 ${
                            dragSnapshot.isDragging ? "opacity-90 shadow-2xl scale-[1.01] z-50" : ""
                          }`}
                        >
                          <MetaBoxWrapper
                            box={box}
                            isCollapsed={isCollapsed}
                            onToggleCollapse={() => toggleCollapse(id)}
                            onMoveUp={() => moveBox(id, "up", "sidebar")}
                            onMoveDown={() => moveBox(id, "down", "sidebar")}
                            canMoveUp={index > 0}
                            canMoveDown={index < sidebarBoxIds.length - 1}
                            dragHandleProps={dragProvided.dragHandleProps}
                          />
                        </div>
                      )}
                    </Draggable>
                  );
                })}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </div>
      </DragDropContext>
    </div>
  );
};

interface MetaBoxWrapperProps {
  box: MetaBoxItem;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  dragHandleProps?: any;
}

const MetaBoxWrapper = ({
  box,
  isCollapsed,
  onToggleCollapse,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  dragHandleProps,
}: MetaBoxWrapperProps) => {
  return (
    <div className="relative group">
      {/* Handle Header bar overlay if component has internal card header */}
      <div className="flex items-center justify-between bg-muted/40 hover:bg-muted/70 border border-border/60 border-b-0 rounded-t-2xl px-4 py-2 transition-all duration-200">
        <div className="flex items-center gap-2 text-xs font-bold text-foreground/80 select-none cursor-grab active:cursor-grabbing" {...dragHandleProps}>
          <GripVertical className="h-4 w-4 text-muted-foreground/60 group-hover:text-primary transition-colors" />
          <span className="tracking-tight">{box.title}</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onMoveUp}
            disabled={!canMoveUp}
            title="Move Up"
            className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background/80 disabled:opacity-25"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onMoveDown}
            disabled={!canMoveDown}
            title="Move Down"
            className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background/80 disabled:opacity-25"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </Button>
          {box.collapsible !== false && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onToggleCollapse}
              title={isCollapsed ? "Expand Section" : "Collapse Section"}
              className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background/80 ml-0.5"
            >
              {isCollapsed ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Main Content Body */}
      <div className={`transition-all duration-200 overflow-hidden ${isCollapsed ? "max-h-0 opacity-0" : "max-h-[5000px] opacity-100"} [&>div]:rounded-t-none [&>div]:border-t-0`}>
        {box.component}
      </div>
    </div>
  );
};
