/* open.js
   Animación completa tipo SkinClub (preload, track, animación con easing)
   Guarda resultado en localStorage (inventario)
*/

(function () {
    // Config
    const TRACK_ITEMS = 220;         
    const ITEM_WIDTH = 152;          
    const ANIM_DURATION = 6200;      
    const MIN_SPIN_OFFSET = 60;      
    const MAX_SPIN_OFFSET = 160;     

    const trackEl = document.getElementById("track");
    const trackContainer = document.getElementById("track-container");
    const startBtn = document.getElementById("start-open");
    const cancelBtn = document.getElementById("cancel-open");
    const resultModal = document.getElementById("result-modal");
    const resultContent = document.getElementById("result-content");
    const closeResult = document.getElementById("close-result");

    let currentAnimating = false;

    // Audio largo de apertura (solo 1 vez)
    const longOpenSound = new Audio("audio/case-opening-sound.mp3");
    longOpenSound.volume = 1.0;

    // UTIL: selección ponderada
    function pickWeighted(skins) {
        const total = skins.reduce((s, it) => s + (it.chance || 0), 0);
        if (total <= 0) return skins[Math.floor(Math.random() * skins.length)];
        let rnd = Math.random() * total;
        for (const s of skins) {
            rnd -= s.chance || 0;
            if (rnd <= 0) return s;
        }
        return skins[skins.length - 1];
    }

    // UTIL: preload imágenes
    function preloadImages(urls = []) {
        const unique = Array.from(new Set(urls));
        const promises = unique.map(u => new Promise((res) => {
            const img = new Image();
            img.onload = () => res({ url: u, ok: true });
            img.onerror = () => res({ url: u, ok: false });
            img.src = u;
        }));
        return Promise.all(promises);
    }

    // Crear item
    function createTrackItem(skin) {
        const div = document.createElement("div");
        div.className = `track-item rarity-${skin.rarity || 'common'}`;
        div.innerHTML = `
            <img src="${skin.image}" alt="${escapeHtml(skin.name)}" onerror="this.style.opacity=0.6;this.src='';">
            <div class="t-name">${escapeHtml(skin.name)}</div>
        `;
        return div;
    }

    function escapeHtml(str) {
        return String(str || '').replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function saveToInventory(skin) {
        try {
            const key = "cs2_inventory_v1";
            const raw = localStorage.getItem(key);
            const inv = raw ? JSON.parse(raw) : [];
            inv.push({
                name: skin.name,
                image: skin.image,
                rarity: skin.rarity,
                timestamp: Date.now()
            });
            localStorage.setItem(key, JSON.stringify(inv));
        } catch (e) {
            console.warn("No se pudo guardar inventario:", e);
        }
    }

    function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    function calcTranslateForIndex(index) {
        const containerWidth = trackContainer.clientWidth;
        const itemFull = ITEM_WIDTH;
        const centerOffset = containerWidth / 2 - itemFull / 2;
        return - (index * itemFull) + centerOffset;
    }

    function renderTrack(trackArr) {
        trackEl.innerHTML = "";
        const fragment = document.createDocumentFragment();
        trackArr.forEach(skin => {
            fragment.appendChild(createTrackItem(skin));
        });
        trackEl.appendChild(fragment);
    }

    function buildTrackForBox(box) {
        const arr = [];
        for (let i = 0; i < TRACK_ITEMS; i++) {
            arr.push(pickWeighted(box.skins));
        }
        return arr;
    }

    function gatherSkinUrls(box) {
        return box.skins.map(s => s.image).filter(Boolean);
    }

    /* =======================================================
       ANIMACIÓN PRINCIPAL
       ======================================================= */
    function animateTo(targetTranslate, onComplete) {
        const start = performance.now();
        const style = window.getComputedStyle(trackEl);
        const matrix = new WebKitCSSMatrix(style.transform || "none");
        const currentX = isNaN(matrix.m41) ? 0 : matrix.m41;
        const delta = targetTranslate - currentX;

        const speedFactor = 1; // >1 más rápido, <1 más lento
        
        function frame(ts) {
            const elapsed = ts - start;
            const t = Math.min(1, (elapsed * speedFactor) / ANIM_DURATION);
            const eased = easeOutCubic(t);
            const x = currentX + delta * eased;
            trackEl.style.transform = `translateX(${x}px)`;

            // ⬅️ eliminamos el sonido por cada skin

            if (t < 1) {
                requestAnimationFrame(frame);
            } else {
                // Bounce final
                requestAnimationFrame(() => {
                    trackEl.style.transition = "transform 260ms cubic-bezier(.2,.8,.2,1)";
                    trackEl.style.transform = `translateX(${targetTranslate + 6}px)`;
                    setTimeout(() => {
                        trackEl.style.transform = `translateX(${targetTranslate}px)`;
                        setTimeout(() => {
                            trackEl.style.transition = "";
                            onComplete && onComplete();
                        }, 220);
                    }, 60);
                });
            }
        }
        requestAnimationFrame(frame);
    }

    /* =======================================================
       MAIN OPEN FUNCTION
       ======================================================= */
    async function startOpen(box) {
        if (currentAnimating) return;
        currentAnimating = true;
        startBtn.disabled = true;
        resultContent.innerHTML = `<em>Preparando...</em>`;
        resultModal.hidden = true;

        // ⬅️ Reproducir sonido largo SOLO una vez al iniciar la apertura
        longOpenSound.currentTime = 0;
        longOpenSound.play();

        const trackArr = buildTrackForBox(box);
        const finalSkin = pickWeighted(box.skins);

        const targetIndex = Math.floor(MIN_SPIN_OFFSET + Math.random() * (MAX_SPIN_OFFSET - MIN_SPIN_OFFSET));
        trackArr[targetIndex] = finalSkin;

        renderTrack(trackArr);

        const urls = Array.from(new Set(trackArr.map(s => s.image).filter(Boolean)));
        await preloadImages(urls);

        trackEl.style.transform = "translateX(0px)";
        const targetTranslate = calcTranslateForIndex(targetIndex);

        await new Promise(r => setTimeout(r, 120));

        animateTo(targetTranslate, () => {
            showResult(finalSkin);
            saveToInventory(finalSkin);
            currentAnimating = false;
            startBtn.disabled = false;
        });
    }

    function showResult(skin) {
        resultContent.innerHTML = `
            <div style="font-weight:700; margin-bottom:8px;">¡Obtuviste!</div>
            <img src="${skin.image}" alt="${escapeHtml(skin.name)}">
            <div style="margin-top:8px; font-weight:700">${escapeHtml(skin.name)}</div>
            <div style="color:var(--gold); margin-top:6px;">Rango: ${skin.rarity || 'common'}</div>
        `;
        resultModal.hidden = false;
    }

    document.addEventListener("DOMContentLoaded", () => {
        const params = new URLSearchParams(window.location.search);
        const boxId = params.get("box");
        const box = BOXES.find(b => b.id === boxId);

        if (!box) {
            const wrapper = document.getElementById("box-info");
            if (wrapper) wrapper.innerHTML = `<p style="color:#ff6b6b">Caja no encontrada. <a href="index.html">Volver</a></p>`;
            startBtn && (startBtn.disabled = true);
            return;
        }

        const boxInfoEl = document.getElementById("box-info");
        boxInfoEl.innerHTML = `
            <div style="display:flex; gap:12px; align-items:center;">
                <img src="${box.image}" alt="${box.name}" style="width:92px; height:92px; object-fit:contain;">
                <div>
                    <h2 style="margin-bottom:6px">${box.name}</h2>
                    <div>Precio: <strong>$${box.price.toFixed(2)}</strong></div>
                </div>
            </div>
        `;

        startBtn.addEventListener("click", () => startOpen(box));
        cancelBtn && cancelBtn.addEventListener("click", () => window.location.href = "index.html");
        closeResult && closeResult.addEventListener("click", () => resultModal.hidden = true);
    });

})();
