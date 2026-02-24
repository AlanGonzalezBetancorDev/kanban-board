export class Task {
  constructor({ id, title, columnId }) {
    const cleanTitle = String(title ?? "").trim();
    if (!cleanTitle) throw new Error("El título no puede estar vacío");

    this.id = id ?? crypto.randomUUID();
    this.title = cleanTitle;
    this.columnId = columnId; // "todo" | "doing" | "done"
  }
}
