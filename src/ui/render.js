export function renderBoard(
  container,
  board,
  { searchQuery = "", editingColumnId = null, editingColumnValue = "" } = {},
) {
  // Normalizamos la query para filtrar tareas (case-insensitive)
  const q = searchQuery.trim().toLowerCase();

  container.innerHTML = `
    ${renderTopbar({ searchQuery })}

    <main class="page">
      <section class="board board-scroll">
        ${board.columnsOrder
          .map((colId) =>
            renderColumn({
              board,
              colId,
              q,
              editingColumnId,
              editingColumnValue,
            }),
          )
          .join("")}

        ${renderGhostColumn()}
      </section>

      ${renderModal()}
    </main>
  `;
}

// =========================
// Templates
// =========================

function renderTopbar({ searchQuery }) {
  return `
    <header class="topbar">
      <div class="topbar-inner">
        <h1 class="app-title">Kanban Board</h1>

        <div class="topbar-actions">
          <div class="search-wrap">
            <span class="search-icon" aria-hidden="true">🔍</span>
            <input
              class="search"
              type="search"
              placeholder="Buscar tareas..."
              value="${escapeHtml(searchQuery)}"
              data-action="search"
            />
          </div>

          <button class="btn" data-action="add-list" type="button">
            <span class="btn-icon" aria-hidden="true">＋</span>
            Añadir lista
          </button>

          <button class="btn btn-danger" data-action="reset" type="button">Reset</button>
        </div>
      </div>
    </header>
  `;
}

function renderColumn({
  board,
  colId,
  q,
  editingColumnId,
  editingColumnValue,
}) {
  const title = board.columnMeta[colId]?.title ?? colId;

  // Para el badge usamos el total real de tareas (sin filtro)
  const allTasks = board.getTasksByColumn(colId);

  // Para la lista visible aplicamos filtro
  const visibleTasks = q
    ? allTasks.filter((t) => (t.title ?? "").toLowerCase().includes(q))
    : allTasks;

  const count = allTasks.length;
  const isEditing = editingColumnId === colId;

  return `
    <article class="column" data-column="${colId}">
      <header class="column-head">
        <div class="col-title-row">
          ${isEditing ? renderColumnTitleEdit(colId, editingColumnValue) : renderColumnTitleView(colId, title, count)}
        </div>

        <button class="add-task" data-action="add" data-column="${colId}" type="button">
          <span aria-hidden="true">＋</span> Añadir tarea
        </button>
      </header>

      <div class="tasks" data-column="${colId}">
        ${visibleTasks.map((t) => renderTask(t, colId)).join("")}
      </div>
    </article>
  `;
}

function renderColumnTitleEdit(colId, editingColumnValue) {
  return `
    <input
      class="col-title-input"
      data-action="rename-column-input"
      data-column="${colId}"
      value="${escapeHtml(editingColumnValue)}"
      autocomplete="off"
    />
    <div class="col-actions">
      <button class="icon-btn" title="Guardar"
        data-action="rename-column-save" data-column="${colId}" type="button">✓</button>
      <button class="icon-btn" title="Cancelar"
        data-action="rename-column-cancel" data-column="${colId}" type="button">✕</button>
    </div>
  `;
}

function renderColumnTitleView(colId, title, count) {
  return `
    <div class="col-title">
      <h2 class="col-title-text" data-action="rename-column-inline" data-column="${colId}">
        ${escapeHtml(title)}
      </h2>
      <span class="badge">${count}</span>
    </div>

    <div class="col-actions">
      <button class="icon-btn" title="Renombrar lista"
        data-action="rename-column" data-column="${colId}" type="button">✎</button>

      <button class="icon-btn icon-danger" title="Borrar lista"
        data-action="delete-column" data-column="${colId}" type="button">✖</button>
    </div>
  `;
}

function renderTask(task, colId) {
  return `
    <div class="task" draggable="true" data-task-id="${task.id}" data-column="${colId}">
      <div class="task-row">
        <p class="task-title">${escapeHtml(task.title)}</p>

        <div class="task-actions">
          <button class="icon-btn" title="Editar"
            data-action="edit" data-task-id="${task.id}" type="button">✎</button>
          <button class="icon-btn icon-danger" title="Eliminar"
            data-action="delete" data-task-id="${task.id}" type="button">✕</button>
        </div>
      </div>
    </div>
  `;
}

function renderGhostColumn() {
  return `
    <button class="ghost-column" data-action="add-list" type="button">
      <span class="ghost-plus" aria-hidden="true">＋</span>
      <span>Añadir otra lista</span>
    </button>
  `;
}

function renderModal() {
  return `
    <div class="modal-backdrop" data-modal="backdrop" hidden>
      <div class="modal" role="dialog" aria-modal="true">
        <h3 class="modal-title" data-modal="title">Modal</h3>

        <input class="modal-input" type="text" data-modal="input" placeholder="..." />
        <p class="modal-hint" data-modal="hint"></p>

        <div class="modal-actions">
          <button class="btn" data-modal="cancel" type="button">Cancelar</button>
          <button class="btn btn-primary" data-modal="save" type="button">Confirmar</button>
        </div>
      </div>
    </div>
  `;
}

// =========================
// Seguridad: escapado HTML
// =========================

/**
 * Como renderizamos con innerHTML, escapamos contenido de usuario
 * para evitar inyectar HTML sin querer.
 */
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return map[c];
  });
}
