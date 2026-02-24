// Placeholder visual para indicar dónde caerá la tarea al hacer drag & drop
let placeholderEl = null;

export function bindEvents(
  container,
  {
    onAddTask,
    onDeleteTask,
    onReset,
    onMoveTask,
    onEditTask,
    onAddList,
    onRenameColumn,
    onDeleteColumn,
    onSearch,
    onBeginRenameColumnInline,
    onCommitRenameColumnInline,
    onCancelRenameColumnInline,
  },
) {
  /**
   * Event delegation:
   * Como el board se re-renderiza con innerHTML, no podemos “guardar” listeners en cada botón.
   * En su lugar escuchamos en el contenedor y detectamos qué se clickeó con closest().
   */

  // -------------------------
  // Clicks (acciones UI)
  // -------------------------
  container.addEventListener("click", (e) => {
    const addBtn = e.target.closest("button[data-action='add']");
    if (addBtn) return onAddTask(addBtn.dataset.column);

    const delBtn = e.target.closest("button[data-action='delete']");
    if (delBtn) return onDeleteTask(delBtn.dataset.taskId);

    const resetBtn = e.target.closest("button[data-action='reset']");
    if (resetBtn) return onReset();

    const editBtn = e.target.closest("button[data-action='edit']");
    if (editBtn) return onEditTask(editBtn.dataset.taskId);

    const addListBtn = e.target.closest("button[data-action='add-list']");
    if (addListBtn) return onAddList();

    const renameColBtn = e.target.closest(
      "button[data-action='rename-column']",
    );
    if (renameColBtn) return onRenameColumn(renameColBtn.dataset.column);

    const delColBtn = e.target.closest("button[data-action='delete-column']");
    if (delColBtn) return onDeleteColumn(delColBtn.dataset.column);

    // Inline rename (modo input) - botones
    const saveInline = e.target.closest(
      "button[data-action='rename-column-save']",
    );
    if (saveInline)
      return onCommitRenameColumnInline?.(saveInline.dataset.column);

    const cancelInline = e.target.closest(
      "button[data-action='rename-column-cancel']",
    );
    if (cancelInline) return onCancelRenameColumnInline?.();
  });

  // -------------------------
  // Search input (teclas)
  // -------------------------
  container.addEventListener("input", (e) => {
    const searchEl = e.target.closest("input[data-action='search']");
    if (!searchEl) return;
    onSearch?.(searchEl.value);
  });

  // -------------------------
  // Inline rename (doble click)
  // -------------------------
  container.addEventListener("dblclick", (e) => {
    const titleEl = e.target.closest("[data-action='rename-column-inline']");
    if (!titleEl) return;
    onBeginRenameColumnInline?.(titleEl.dataset.column);
  });

  // Enter/Escape dentro del input inline de la columna
  container.addEventListener("keydown", (e) => {
    const input = e.target.closest("input[data-action='rename-column-input']");
    if (!input) return;

    if (e.key === "Enter") onCommitRenameColumnInline?.(input.dataset.column);
    if (e.key === "Escape") onCancelRenameColumnInline?.();
  });

  // -------------------------
  // Drag & Drop (tareas)
  // -------------------------

  container.addEventListener("dragstart", (e) => {
    const taskEl = e.target.closest(".task");
    if (!taskEl) return;

    // Si el usuario empieza a arrastrar desde un botón (edit/delete),
    // evitamos que se “dispare” el drag accidentalmente.
    if (e.target.closest("button")) return;

    // Nota: en algunos navegadores dataTransfer puede ser null (casos raros)
    if (!e.dataTransfer) return;

    e.dataTransfer.setData("text/plain", taskEl.dataset.taskId);
    e.dataTransfer.effectAllowed = "move";

    taskEl.classList.add("dragging");
    ensurePlaceholder();
  });

  container.addEventListener("dragend", (e) => {
    const taskEl = e.target.closest(".task");
    if (taskEl) taskEl.classList.remove("dragging");
    removePlaceholder();
  });

  container.addEventListener("dragover", (e) => {
    // Permitimos drop en toda la columna (incluye espacios vacíos)
    const columnEl = e.target.closest(".column[data-column]");
    if (!columnEl) return;

    const tasksEl = columnEl.querySelector(".tasks[data-column]");
    if (!tasksEl) return;

    // Necesario para que el drop funcione
    e.preventDefault();

    const afterEl = getDragAfterElement(tasksEl, e.clientY);
    ensurePlaceholder();

    if (!afterEl) tasksEl.appendChild(placeholderEl);
    else tasksEl.insertBefore(placeholderEl, afterEl);
  });

  container.addEventListener("drop", (e) => {
    const columnEl = e.target.closest(".column[data-column]");
    if (!columnEl) return;

    const tasksEl = columnEl.querySelector(".tasks[data-column]");
    if (!tasksEl) return;

    e.preventDefault();

    const taskId = e.dataTransfer?.getData("text/plain");
    if (!taskId) {
      removePlaceholder();
      return;
    }

    const toColumnId = tasksEl.dataset.column;

    // Índice = posición del placeholder dentro del contenedor de tareas
    const toIndex = placeholderEl
      ? [...tasksEl.children].indexOf(placeholderEl)
      : tasksEl.children.length;

    removePlaceholder();
    onMoveTask(taskId, toColumnId, toIndex);
  });
}

// =========================
// Helpers privados
// =========================

function ensurePlaceholder() {
  if (placeholderEl) return;
  placeholderEl = document.createElement("div");
  placeholderEl.className = "drop-placeholder";
}

function removePlaceholder() {
  if (placeholderEl?.parentElement)
    placeholderEl.parentElement.removeChild(placeholderEl);
}

/**
 * Devuelve el elemento "después del cual" hay que insertar el placeholder,
 * calculándolo según la posición vertical del mouse.
 */
function getDragAfterElement(container, y) {
  const candidates = [...container.querySelectorAll(".task:not(.dragging)")];

  return candidates.reduce(
    (closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = y - (box.top + box.height / 2);

      if (offset < 0 && offset > closest.offset) {
        return { offset, element: child };
      }
      return closest;
    },
    { offset: Number.NEGATIVE_INFINITY, element: null },
  ).element;
}
