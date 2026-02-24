export class Board {
  /**
   * Estado del tablero:
   * - tasksById: diccionario { [taskId]: { id, title } }
   * - columns: diccionario { [columnId]: taskId[] } (orden de tareas)
   * - columnsOrder: columnId[] (orden de columnas)
   * - columnMeta: diccionario { [columnId]: { id, title } }
   */
  constructor({ tasksById, columns, columnsOrder, columnMeta } = {}) {
    // --- Tasks ---
    this.tasksById = tasksById ?? {};

    // --- Columnas (IDs estables) ---
    this.columnsOrder = columnsOrder ?? ["todo", "doing", "done"];
    this.columnMeta = columnMeta ?? {
      todo: { id: "todo", title: "To Do" },
      doing: { id: "doing", title: "Doing" },
      done: { id: "done", title: "Done" },
    };

    // --- Relación columna -> tareas (por ID) ---
    this.columns = columns ?? {
      todo: [],
      doing: [],
      done: [],
    };

    // Si cargamos desde storage y falta alguna key, reparamos para evitar crashes.
    this._ensureConsistency();
  }

  // =========================
  // Columnas (listas)
  // =========================

  addColumn(title) {
    const clean = this._cleanText(title);
    if (!clean) throw new Error("El nombre de la lista no puede estar vacío");

    const id = this._newColumnId(clean);

    this.columnMeta[id] = { id, title: clean };
    this.columns[id] = [];
    this.columnsOrder.push(id);

    return id;
  }

  renameColumn(columnId, newTitle) {
    const clean = this._cleanText(newTitle);
    if (!clean) throw new Error("El nombre no puede estar vacío");
    if (!this.columnMeta[columnId]) throw new Error("Columna no existe");

    // Importante: el ID NO cambia, solo el título visible.
    this.columnMeta[columnId].title = clean;
  }

  deleteColumn(columnId) {
    if (this.columnsOrder.length <= 1) {
      throw new Error("Debe existir al menos una lista");
    }
    if (!this.columnMeta[columnId]) {
      throw new Error("Columna no existe");
    }

    // 1) Borramos las tareas que estaban solo en esa columna
    const taskIds = this.columns[columnId] ?? [];
    for (const taskId of taskIds) {
      delete this.tasksById[taskId];
    }

    // 2) Eliminamos la columna
    delete this.columns[columnId];
    delete this.columnMeta[columnId];
    this.columnsOrder = this.columnsOrder.filter((id) => id !== columnId);
  }

  // =========================
  // Tareas
  // =========================

  addTask({ title, columnId }) {
    const cleanTitle = this._cleanText(title);
    if (!cleanTitle) throw new Error("El título no puede estar vacío");
    if (!this.columnsOrder.includes(columnId))
      throw new Error("Columna inválida");

    const id = crypto.randomUUID();
    this.tasksById[id] = { id, title: cleanTitle };
    this.columns[columnId].push(id);

    return this.tasksById[id];
  }

  updateTaskTitle(taskId, newTitle) {
    const clean = this._cleanText(newTitle);
    if (!clean) throw new Error("El título no puede estar vacío");

    const task = this.tasksById[taskId];
    if (!task) throw new Error("Task no existe");

    task.title = clean;
  }

  deleteTask(taskId) {
    if (!this.tasksById[taskId]) return false;

    delete this.tasksById[taskId];

    // La tarea puede estar en una sola columna, pero por seguridad la quitamos de todas.
    for (const colId of this.columnsOrder) {
      this.columns[colId] = (this.columns[colId] ?? []).filter(
        (id) => id !== taskId,
      );
    }

    return true;
  }

  // =========================
  // Movimiento + Query
  // =========================

  getTasksByColumn(columnId) {
    return (this.columns[columnId] ?? [])
      .map((id) => this.tasksById[id])
      .filter(Boolean);
  }

  moveTask({ taskId, toColumnId, toIndex }) {
    if (!this.tasksById[taskId]) throw new Error("Task no existe");
    if (!this.columnsOrder.includes(toColumnId))
      throw new Error("Columna inválida");

    // 1) Quitamos el taskId de su columna actual
    for (const colId of this.columnsOrder) {
      const idx = (this.columns[colId] ?? []).indexOf(taskId);
      if (idx !== -1) {
        this.columns[colId].splice(idx, 1);
        break;
      }
    }

    // 2) Insertamos en la nueva posición (clamp del índice)
    const arr = this.columns[toColumnId] ?? (this.columns[toColumnId] = []);
    const safeIndex = this._clampIndex(toIndex, arr.length);

    arr.splice(safeIndex, 0, taskId);
  }

  reset() {
    // Mantiene columnas y nombres, solo vacía tareas
    this.tasksById = {};
    for (const colId of this.columnsOrder) {
      this.columns[colId] = [];
    }
  }

  // =========================
  // Persistencia
  // =========================

  toJSON() {
    return {
      tasksById: this.tasksById,
      columns: this.columns,
      columnsOrder: this.columnsOrder,
      columnMeta: this.columnMeta,
    };
  }

  static fromJSON(data) {
    const ok =
      data &&
      typeof data === "object" &&
      data.tasksById &&
      data.columns &&
      Array.isArray(data.columnsOrder) &&
      data.columnMeta;

    return ok
      ? new Board({
          tasksById: data.tasksById,
          columns: data.columns,
          columnsOrder: data.columnsOrder,
          columnMeta: data.columnMeta,
        })
      : new Board();
  }

  // =========================
  // Helpers privados
  // =========================

  _ensureConsistency() {
    for (const colId of this.columnsOrder) {
      if (!this.columnMeta[colId]) {
        this.columnMeta[colId] = { id: colId, title: colId };
      }
      if (!this.columns[colId]) {
        this.columns[colId] = [];
      }
    }
  }

  _newColumnId(title) {
    const slug = String(title)
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9\-]/g, "");

    // id único y estable (no cambia al renombrar)
    return `${slug || "list"}-${crypto.randomUUID().slice(0, 6)}`;
  }

  _cleanText(value) {
    return String(value ?? "").trim();
  }

  _clampIndex(index, length) {
    const n = Number(index ?? length);
    if (Number.isNaN(n)) return length;
    return Math.max(0, Math.min(n, length));
  }
}
