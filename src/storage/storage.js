/**
 * Clave única utilizada para persistir el estado del board
 * en localStorage.
 *
 * Si en el futuro cambias la estructura,
 * puedes versionar aquí (v2, v3, etc.).
 */
const STORAGE_KEY = "trello_clone_board_v1";

/**
 * Guarda el estado actual del board en localStorage.
 *
 * @param {Board} board - Instancia del dominio Board
 */
export function saveBoard(board) {
  try {
    const data = board.toJSON();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("Error guardando el board en localStorage:", err);
  }
}

/**
 * Recupera el board desde localStorage.
 *
 * @returns {Object|null} Datos serializados del board o null si no existe.
 */
export function loadBoard() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    return JSON.parse(raw);
  } catch (err) {
    console.error("Error cargando el board desde localStorage:", err);
    return null;
  }
}

/**
 * Elimina completamente el board almacenado.
 */
export function clearBoard() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.error("Error limpiando el storage:", err);
  }
}
