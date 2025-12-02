document.addEventListener("DOMContentLoaded", () => {
    const boxesList = document.getElementById("boxes-list");

    BOXES.forEach(box => {
        const div = document.createElement("div");
        div.classList.add("box-card");

        div.innerHTML = `
            <img src="${box.image}" alt="${box.name}">
            <h3>${box.name}</h3>
            <p>$${box.price.toFixed(2)}</p>
            <a href="open.html?box=${box.id}" class="btn">Abrir</a>
        `;

        boxesList.appendChild(div);
    });
});
