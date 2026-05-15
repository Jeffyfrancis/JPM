

## Plan: Fix Critical Issues and Polish

After a thorough audit, here are the issues found and fixes needed.

---

### 1. Fix Dialog Accessibility Warnings (All Dialogs)

**Problem**: Every dialog triggers "Missing Description or aria-describedby" console warnings because no `DialogDescription` is provided.

**Fix**: Add a visually-hidden `DialogDescription` to the `DialogContent` component itself as a default, so all dialogs are automatically accessible without changing every file. Use `VisuallyHidden` from Radix.

**File**: `src/components/ui/dialog.tsx`

---

### 2. Auto-Calculate Project Progress

**Problem**: Project progress is a manual field that never updates when tasks are completed. Users must manually type a percentage.

**Fix**: Compute `progress` automatically from task completion ratio (`done / total * 100`) whenever tasks change. Remove the manual progress input from EditProjectDialog or make it override-only.

**Files**: `src/context/ProjectContext.tsx` (recalculate on task status change), `src/components/EditProjectDialog.tsx`

---

### 3. Add Task Description Editing

**Problem**: Tasks have a `description` field in the interface but the TaskDetailDialog has no way to view or edit it.

**Fix**: Add a textarea for description in TaskDetailDialog between the info grid and dependencies.

**File**: `src/components/TaskDetailDialog.tsx`

---

### 4. Fix Gantt Chart Task Bars

**Problem**: Tasks only have a `dueDate`, no start date, so they render as tiny dots in the Gantt chart. The status label overlaps.

**Fix**: Use the project's start date as the task's implicit start date (or creation date). Render the task bar from project start to task due date, giving it meaningful width. Offset the status label properly.

**File**: `src/pages/GanttPage.tsx`

---

### 5. Memoize `allTasks` in ProjectContext

**Problem**: `allTasks` is recomputed via `flatMap` on every render, causing unnecessary recalculations in all consumers.

**Fix**: Wrap in `useMemo`.

**File**: `src/context/ProjectContext.tsx`

---

### 6. Add Date Validation

**Problem**: No validation that end date is after start date when creating/editing projects. Users can set invalid date ranges.

**Fix**: Add validation in `AddProjectDialog` and `EditProjectDialog` submit handlers.

**Files**: `src/components/AddProjectDialog.tsx`, `src/components/EditProjectDialog.tsx`

---

### 7. Fix SearchDialog Missing Accessible Title

**Problem**: SearchDialog uses `DialogContent` without a `DialogTitle`, violating accessibility.

**Fix**: Add a visually hidden `DialogTitle`.

**File**: `src/components/SearchDialog.tsx`

---

### Summary

| # | Issue | Severity | Effort |
|---|-------|----------|--------|
| 1 | Dialog accessibility warnings | Medium | Small |
| 2 | Auto-calculate progress | High | Small |
| 3 | Task description editing | Medium | Small |
| 4 | Gantt task bar rendering | High | Small |
| 5 | Memoize allTasks | Low | Tiny |
| 6 | Date validation | Medium | Tiny |
| 7 | SearchDialog accessibility | Low | Tiny |

All fixes are small, targeted changes across 7-8 files.

