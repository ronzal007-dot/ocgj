/* ===========================================================
   GENERADOR DINÁMICO DE CAJAS EN LA PÁGINA PRINCIPAL
   Versión mejorada: delegación de eventos, validaciones, accesibilidad
   =========================================================== */

document.addEventListener("DOMContentLoaded", () => {
    const grid = document.getElementById("boxesGrid");

    if (!grid) {
        console.error("boxes.js: no se encontró el elemento #boxesGrid");
        return;
    }

    // Renderiza cada caja como un nodo DOM (no innerHTML acumulado)
    BOXES.forEach(box => {
        const boxCard = document.createElement("div");
        boxCard.classList.add("box-card");
        boxCard.setAttribute("data-box-id", box.id);

        boxCard.innerHTML = `
            <img src="${box.image}" alt="${escapeHtml(box.name)}" class="box-image">
            <div class="box-name">${escapeHtml(box.name)}</div>
            <div class="box-price">$${box.price.toFixed(2)}</div>
            <button class="open-box-btn" aria-label="Abrir ${escapeHtml(box.name)}">Abrir Caja</button>
        `;

        grid.appendChild(boxCard);
    });

    // Delegación de eventos: un listener para el grid
    grid.addEventListener("click", (evt) => {
        const btn = evt.target.closest(".open-box-btn");
        if (!btn) return;

        const card = btn.closest(".box-card");
        if (!card) return;

        const boxId = card.getAttribute("data-box-id");
        if (!boxId) {
            console.error("boxes.js: caja sin data-box-id");
            return;
        }

        openBox(boxId);
    });
});

/* ===========================================================
   Función para manejar abrir caja (navegar a la página de apertura)
   =========================================================== */
function openBox(boxId) {
    console.log("Abrir caja:", boxId);

    // Navega a la página de apertura. Asegúrate de que open.html exista dentro de la misma carpeta (public/open.html)
    window.location.href = `open.html?box=${encodeURIComponent(boxId)}`;
}

/* ===========================================================
   Helper: escape simple para evitar inyección en texto (para nombres)
   =========================================================== */
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
