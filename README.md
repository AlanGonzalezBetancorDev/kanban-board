# Kanban Board

Aplicación tipo Kanban inspirada en Trello, desarrollada con HTML, CSS y JavaScript (ES Modules).

Permite crear y gestionar listas y tareas, mover elementos mediante drag and drop, renombrar columnas en línea, realizar búsquedas en tiempo real y mantener el estado persistido en el navegador.

## Demo

https://alangonzalezbetancordev.github.io/kanban-board/

## Repositorio

https://github.com/AlanGonzalezBetancorDev/kanban-board

---

## Funcionalidades

- Creación, edición y eliminación de tareas
- Movimiento de tareas entre columnas mediante drag and drop (incluye columnas vacías)
- Creación, renombrado y eliminación de listas
- Edición inline del título de las columnas
- Búsqueda de tareas en tiempo real
- Persistencia de datos mediante localStorage
- Sistema de modal unificado (sin uso de prompt/confirm nativos)

---

## Tecnologías

- HTML
- CSS
- JavaScript (ES Modules)
- localStorage

---

## Arquitectura

El proyecto está estructurado por responsabilidades:

/src
/domain Lógica de negocio (Board: tareas, columnas, movimiento, validaciones)
/ui Renderizado y gestión de eventos del DOM
/storage Persistencia de datos en localStorage

La lógica de dominio está desacoplada del DOM.
La interfaz interactúa con el dominio y posteriormente vuelve a renderizar el estado.

---

## Ejecución en local

### Opción 1: VS Code + Live Server

1. Abrir la carpeta del proyecto en VS Code
2. Click derecho en `index.html`
3. Seleccionar "Open with Live Server"

---

## Posibles mejoras

- Exportación e importación del estado en formato JSON
- Sistema de etiquetas o prioridades
- Tests unitarios para el dominio (Board.js)
- Soporte para múltiples tableros

---

## Autor

Alan Gonzalez Betancor
GitHub: https://github.com/AlanGonzalezBetancorDev
