import { Board } from "./domain/Board.js";
import { renderBoard } from "./ui/render.js";
import { bindEvents } from "./ui/events.js";
import { loadBoard, saveBoard, clearBoard } from "./storage/storage.js";

/**
 * Estado UI (no pertenece al dominio Board):
 * - searchQuery: texto del filtro
 * - edición inline de una columna
 * - estado del modal (modo + payload)
 */
let searchQuery = "";
let editingColumnId = null;
let editingColumnValue = "";

let modalMode = null;
let modalPayload = null;

const boardEl = document.getElementById("board");

// Board: se restaura desde storage si existe
const saved = loadBoard();
let board = saved ? Board.fromJSON(saved) : new Board();

/**
 * Render principal. Importante:
 * - renderBoard recrea el HTML (innerHTML)
 * - por eso wireModal se ejecuta después de cada render
 */
function refresh() {
  renderBoard(boardEl, board, {
    searchQuery,
    editingColumnId,
    editingColumnValue,
  });
  wireModal();
}

/**
 * Abre el modal unificado.
 * Si placeholder viene vacío, asumimos "confirmación" y ocultamos el input.
 */
function openModal({
  title,
  placeholder = "",
  value = "",
  hint = "",
  saveText = "Guardar",
  mode,
  payload = {},
}) {
  modalMode = mode;
  modalPayload = payload;

  const backdrop = boardEl.querySelector("[data-modal='backdrop']");
  const titleEl = boardEl.querySelector("[data-modal='title']");
  const inputEl = boardEl.querySelector("[data-modal='input']");
  const hintEl = boardEl.querySelector("[data-modal='hint']");
  const saveBtn = boardEl.querySelector("[data-modal='save']");

  const needsInput = Boolean(placeholder);
  inputEl.hidden = !needsInput;

  titleEl.textContent = title;
  hintEl.textContent = hint;
  saveBtn.textContent = saveText;

  inputEl.placeholder = placeholder;
  inputEl.value = value;

  backdrop.hidden = false;

  if (needsInput) {
    inputEl.focus();
    inputEl.select();
  } else {
    // En confirmaciones, el foco va al botón principal
    saveBtn.focus();
  }
}

function closeModal() {
  modalMode = null;
  modalPayload = null;

  const backdrop = boardEl.querySelector("[data-modal='backdrop']");
  backdrop.hidden = true;

  // Por si el modal venía de un confirm (input oculto)
  const inputEl = boardEl.querySelector("[data-modal='input']");
  if (inputEl) inputEl.hidden = false;
}

/**
 * Conecta listeners del modal.
 * Como el modal se re-renderiza junto con el board, hay que “re-wirearlo”.
 */
function wireModal() {
  const backdrop = boardEl.querySelector("[data-modal='backdrop']");
  if (!backdrop) return;

  const inputEl = boardEl.querySelector("[data-modal='input']");
  const cancelBtn = boardEl.querySelector("[data-modal='cancel']");
  const saveBtn = boardEl.querySelector("[data-modal='save']");
  if (!inputEl || !cancelBtn || !saveBtn) return;

  backdrop.onclick = (e) => {
    if (e.target === backdrop) closeModal();
  };

  cancelBtn.onclick = () => closeModal();

  saveBtn.onclick = () => {
    try {
      const value = inputEl.value;

      // Acciones con input
      if (modalMode === "create-task") {
        board.addTask({ title: value, columnId: modalPayload.columnId });
      } else if (modalMode === "edit-task") {
        board.updateTaskTitle(modalPayload.taskId, value);
      } else if (modalMode === "create-column") {
        board.addColumn(value);
      } else if (modalMode === "rename-column") {
        board.renameColumn(modalPayload.columnId, value);

        // Acciones de confirmación (sin input)
      } else if (modalMode === "confirm-delete-column") {
        board.deleteColumn(modalPayload.columnId);
      } else if (modalMode === "confirm-reset") {
        board.reset();
        clearBoard();
      }

      saveBoard(board);
      closeModal();
      refresh();
    } catch (err) {
      alert(err.message);
    }
  };

  // UX: Enter = aceptar / Escape = cerrar (funciona también si el input está oculto)
  document.onkeydown = (e) => {
    const bd = boardEl.querySelector("[data-modal='backdrop']");
    if (!bd || bd.hidden) return;

    if (e.key === "Escape") closeModal();
    if (e.key === "Enter") saveBtn.click();
  };
}

// =========================
// Bind UI -> acciones dominio
// =========================

bindEvents(boardEl, {
  // Tareas
  onAddTask: (columnId) =>
    openModal({
      title: "Nueva tarea",
      placeholder: "Título...",
      saveText: "Crear",
      mode: "create-task",
      payload: { columnId },
    }),

  onEditTask: (taskId) =>
    openModal({
      title: "Editar tarea",
      placeholder: "Nuevo título...",
      value: board.tasksById?.[taskId]?.title ?? "",
      saveText: "Guardar",
      mode: "edit-task",
      payload: { taskId },
    }),

  onDeleteTask: (taskId) => {
    board.deleteTask(taskId);
    saveBoard(board);
    refresh();
  },

  onMoveTask: (taskId, toColumnId, toIndex) => {
    board.moveTask({ taskId, toColumnId, toIndex });
    saveBoard(board);
    refresh();
  },

  // Columnas
  onAddList: () =>
    openModal({
      title: "Nueva lista",
      placeholder: "Nombre de la lista...",
      saveText: "Crear",
      mode: "create-column",
    }),

  onRenameColumn: (columnId) =>
    openModal({
      title: "Renombrar lista",
      placeholder: "Nuevo nombre...",
      value: board.columnMeta[columnId]?.title ?? "",
      saveText: "Guardar",
      mode: "rename-column",
      payload: { columnId },
    }),

  onDeleteColumn: (columnId) => {
    const name = board.columnMeta[columnId]?.title ?? "esta lista";

    openModal({
      title: "Borrar lista",
      placeholder: "", // confirmación (sin input)
      hint: `¿Borrar "${name}"? Se eliminarán todas sus tareas.`,
      saveText: "Confirmar",
      mode: "confirm-delete-column",
      payload: { columnId },
    });
  },

  // Reset
  onReset: () =>
    openModal({
      title: "Resetear tablero",
      placeholder: "", // confirmación (sin input)
      hint: "¿Resetear el tablero? Se borrará todo.",
      saveText: "Confirmar",
      mode: "confirm-reset",
    }),

  // Search (conserva el cursor al re-renderizar)
  onSearch: (value) => {
    searchQuery = value;

    const input = boardEl.querySelector("input[data-action='search']");
    const caret = input?.selectionStart ?? value.length;

    refresh();

    requestAnimationFrame(() => {
      const newInput = boardEl.querySelector("input[data-action='search']");
      if (!newInput) return;
      newInput.focus();
      newInput.setSelectionRange(caret, caret);
    });
  },

  // Inline rename (doble click al título)
  onBeginRenameColumnInline: (columnId) => {
    editingColumnId = columnId;
    editingColumnValue = board.columnMeta[columnId]?.title ?? "";
    refresh();

    requestAnimationFrame(() => {
      const input = boardEl.querySelector(
        "input[data-action='rename-column-input']",
      );
      input?.focus();
      input?.select();
    });
  },

  onCommitRenameColumnInline: (columnId) => {
    const input = boardEl.querySelector(
      "input[data-action='rename-column-input']",
    );
    const value = input?.value ?? editingColumnValue;

    try {
      board.renameColumn(columnId, value);
      saveBoard(board);
    } catch (err) {
      alert(err.message);
      return;
    }

    editingColumnId = null;
    editingColumnValue = "";
    refresh();
  },

  onCancelRenameColumnInline: () => {
    editingColumnId = null;
    editingColumnValue = "";
    refresh();
  },
});

// Primer render
refresh();
