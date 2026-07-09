// ============================================================
// "No me olvides" — script.js
// ============================================================

const DEFAULT_OBJECTS = [
    { id: "llaves", nombre: "Llaves", imagen: "img/llaves.png", ubicacion: "Entrada - Cajón", categoria: "Accesorios", favorito: false, actualizado: Date.now() },
    { id: "gafas", nombre: "Gafas", imagen: "img/gafas.png", ubicacion: "Salón - Mesa auxiliar", categoria: "Accesorios", favorito: false, actualizado: Date.now() },
    { id: "movil", nombre: "Móvil", imagen: "img/movil.png", ubicacion: "Dormitorio - Mesilla", categoria: "Tecnología", favorito: false, actualizado: Date.now() },
    { id: "linterna", nombre: "Linterna", imagen: "img/linterna.png", ubicacion: "Garaje - Estantería", categoria: "Hogar", favorito: false, actualizado: Date.now() },
    { id: "pilas", nombre: "Pilas", imagen: "img/pilas.png", ubicacion: "Cocina - Cajón", categoria: "Hogar", favorito: false, actualizado: Date.now() }
];

const STORAGE_KEY = "no-me-olvides:objetos";

const gallery = document.querySelector(".gallery");
const detailView = document.querySelector(".detail");
const detailImg = document.querySelector("#detailImg");
const detailName = document.querySelector("#detailName");
const detailLocation = document.querySelector("#detailLocation");
const detailCategorySelect = document.querySelector("#detailCategory");
const detailImageInput = document.querySelector("#detailImage");
const backButton = document.querySelector("#backButton");
const saveButton = document.querySelector("#saveButton");
const deleteButton = document.querySelector("#deleteButton");
const savedMsg = document.querySelector("#savedMsg");
const itemCount = document.querySelector("#itemCount");
const contentHeaderTitle = document.querySelector(".content-header__title");
const addButton = document.querySelector("#addButton");
const addModal = document.querySelector("#addModal");
const closeAddModal = document.querySelector("#closeAddModal");
const cancelAddButton = document.querySelector("#cancelAddButton");
const addForm = document.querySelector("#addForm");
const addNameInput = document.querySelector("#addName");
const addLocationInput = document.querySelector("#addLocation");
const addCategorySelect = document.querySelector("#addCategory");
const addImageInput = document.querySelector("#addImage");
const addPreview = document.querySelector("#addPreview");
const searchInput = document.querySelector("#searchInput");
const favoritesList = document.querySelector("#favoritesList");
const favoritesCount = document.querySelector("#favoritesCount");
const viewLinks = document.querySelectorAll("[data-view]");

let objetos = cargarObjetos();
let objetoActual = null;
let detailPendingImage = null;
let addPendingImage = null;
let currentView = "all";
let searchQuery = "";

function cargarObjetos() {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_OBJECTS));
        return JSON.parse(JSON.stringify(DEFAULT_OBJECTS));
    }

    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            throw new Error("Formato inválido");
        }
        if (parsed.length === 0) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_OBJECTS));
            return JSON.parse(JSON.stringify(DEFAULT_OBJECTS));
        }
        return parsed.map(normalizeObjeto);
    } catch (error) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_OBJECTS));
        return JSON.parse(JSON.stringify(DEFAULT_OBJECTS));
    }
}

function guardarObjetos() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(objetos));
}

function normalizeObjeto(obj) {
    return {
        categoria: "Otros",
        favorito: false,
        actualizado: Date.now(),
        ...obj
    };
}

function updateHeader() {
    if (contentHeaderTitle) {
        const titles = {
            all: "Todos los objetos",
            favorites: "Favoritos",
            recent: "Recientes",
            categories: "Categorías"
        };
        contentHeaderTitle.textContent = titles[currentView] || "Todos los objetos";
    }

    if (itemCount) {
        itemCount.textContent = getVisibleObjects().length;
    }
}

function getVisibleObjects() {
    const objects = [...objetos];

    let filtered = objects;
    if (currentView === "favorites") {
        filtered = filtered.filter((item) => item.favorito);
    } else if (currentView === "recent") {
        filtered = filtered.sort((a, b) => b.actualizado - a.actualizado);
    } else if (currentView === "categories") {
        filtered = filtered.sort((a, b) => {
            const comparison = a.categoria.localeCompare(b.categoria);
            return comparison !== 0 ? comparison : a.nombre.localeCompare(b.nombre);
        });
    }

    if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        filtered = filtered.filter((item) => {
            return item.nombre.toLowerCase().includes(query)
                || (item.ubicacion || "").toLowerCase().includes(query)
                || (item.categoria || "").toLowerCase().includes(query);
        });
    }

    return filtered;
}

function toggleFavorite(id) {
    const objeto = objetos.find((item) => item.id === id);
    if (!objeto) {
        return;
    }

    objeto.favorito = !objeto.favorito;
    objeto.actualizado = Date.now();
    guardarObjetos();
    renderGallery();
}

function generarId(texto) {
    const base = texto
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    let id = base || `obj-${Date.now()}`;
    let sufijo = 1;

    while (objetos.some((item) => item.id === id)) {
        id = `${base || "obj"}-${sufijo++}`;
    }

    return id;
}

function leerImagenComoDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

function updateItemCount() {
    if (itemCount) {
        itemCount.textContent = objetos.length;
    }
}

function renderGallery() {
    gallery.innerHTML = "";
    renderFavoritesPanel();
    const visibleObjects = getVisibleObjects();
    updateHeader();

    if (visibleObjects.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = currentView === "favorites"
            ? "No tienes favoritos aún. Marca alguno como favorito para verlo aquí."
            : currentView === "recent"
                ? "No hay objetos recientes todavía. Guarda alguno para verlo aquí."
                : currentView === "categories"
                    ? "No hay objetos disponibles para mostrar por categoría. Añade alguno primero."
                    : "No hay objetos guardados todavía. Pulsa + para añadir uno y empezar a recordar dónde dejaste todo.";
        gallery.appendChild(empty);
        return;
    }

    for (const objeto of visibleObjects) {
        const card = document.createElement("article");
        card.className = "card";

        const image = document.createElement("img");
        image.src = objeto.imagen || "img/placeholder.png";
        image.alt = objeto.nombre;

        const body = document.createElement("div");
        body.className = "card__body";

        const headingRow = document.createElement("div");
        headingRow.className = "card__heading-row";

        const title = document.createElement("h2");
        title.textContent = objeto.nombre;

        const favoriteBtn = document.createElement("button");
        favoriteBtn.type = "button";
        favoriteBtn.className = "card__favorite-toggle";
        favoriteBtn.innerHTML = objeto.favorito
            ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 17.27L18.18 21 16.54 13.97 22 9.24 14.81 8.63 12 2 9.19 8.63 2 9.24 7.46 13.97 5.82 21z"></path></svg>`
            : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17.27L18.18 21 16.54 13.97 22 9.24 14.81 8.63 12 2 9.19 8.63 2 9.24 7.46 13.97 5.82 21z"></path></svg>`;
        favoriteBtn.setAttribute("aria-label", objeto.favorito ? "Quitar de favoritos" : "Agregar a favoritos");

        headingRow.append(title, favoriteBtn);

        const location = document.createElement("p");
        location.className = "card__location";
        location.textContent = objeto.ubicacion ? objeto.ubicacion : "Sin ubicación guardada";

        const meta = document.createElement("div");
        meta.className = "card__meta";
        const updated = document.createElement("p");
        updated.className = "card__meta-updated";
        updated.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"></circle><path d="M12 7v5l3 3"></path></svg> ${formatRelativeTime(objeto.actualizado)}`;
        const place = document.createElement("p");
        place.className = "card__meta-place";
        place.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-4.5-6-10a6 6 0 0 1 12 0c0 5.5-6 10-6 10z"></path><circle cx="12" cy="11" r="2"></circle></svg> ${objeto.ubicacion ? objeto.ubicacion : "Sin ubicación"}`;
        meta.append(updated, place);

        const action = document.createElement("button");
        action.type = "button";
        action.className = "card__detail-action";
        action.textContent = "Ver detalle";

        body.append(headingRow, location, meta, action);
        card.append(image, body);

        action.addEventListener("click", (event) => {
            event.stopPropagation();
            abrirDetalle(objeto.id);
        });

        favoriteBtn.addEventListener("click", (event) => {
            event.stopPropagation();
            toggleFavorite(objeto.id);
        });

        card.addEventListener("click", () => abrirDetalle(objeto.id));

        gallery.appendChild(card);
    }
}

function formatRelativeTime(timestamp) {
    const diff = Date.now() - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (days >= 2) {
        return `Hace ${days} días`;
    }
    if (days === 1) {
        return "Ayer";
    }
    if (hours >= 1) {
        return `Hace ${hours} hora${hours > 1 ? "s" : ""}`;
    }
    if (minutes >= 1) {
        return `Hace ${minutes} minuto${minutes > 1 ? "s" : ""}`;
    }
    return "Hace unos instantes";
}

function renderFavoritesPanel() {
    if (!favoritesList || !favoritesCount) {
        return;
    }

    const favorites = objetos.filter((item) => item.favorito).slice(0, 4);
    favoritesList.innerHTML = "";
    favoritesCount.textContent = favorites.length ? `(${favorites.length})` : "";

    if (favorites.length === 0) {
        const hint = document.createElement("p");
        hint.className = "favorites-placeholder";
        hint.textContent = "Marca como favorito los objetos más importantes para verlos aquí.";
        favoritesList.appendChild(hint);
        return;
    }

    for (const objeto of favorites) {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = "favorite-pill";
        pill.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 17.27L18.18 21 16.54 13.97 22 9.24 14.81 8.63 12 2 9.19 8.63 2 9.24 7.46 13.97 5.82 21z"></path></svg> ${objeto.nombre}`;
        pill.addEventListener("click", () => abrirDetalle(objeto.id));
        favoritesList.appendChild(pill);
    }
}

function abrirDetalle(id) {
    objetoActual = objetos.find((item) => item.id === id);
    if (!objetoActual) {
        return;
    }

    detailImg.src = objetoActual.imagen || "img/placeholder.png";
    detailImg.alt = objetoActual.nombre;
    detailName.value = objetoActual.nombre;
    detailLocation.value = objetoActual.ubicacion || "";
    if (detailCategorySelect) {
        detailCategorySelect.value = objetoActual.categoria || "Otros";
    }
    detailPendingImage = null;
    detailImageInput.value = "";
    savedMsg.hidden = true;

    gallery.hidden = true;
    detailView.hidden = false;
    document.body.classList.add("detail-open");
}

function cerrarDetalle() {
    detailView.hidden = true;
    gallery.hidden = false;
    objetoActual = null;
    savedMsg.hidden = true;
    document.body.classList.remove("detail-open");
}

function mostrarModal() {
    addModal.hidden = false;
    document.body.classList.add("modal-open");
    addForm.reset();
    addPreview.hidden = true;
    addPreview.src = "";
    addPendingImage = null;
    addNameInput.focus();
}

function cerrarModal() {
    addModal.hidden = true;
    document.body.classList.remove("modal-open");
}

async function actualizarVistaPrevia(file, preview, setPendingImage) {
    if (!file) {
        preview.hidden = true;
        preview.src = "";
        setPendingImage(null);
        return;
    }

    try {
        const dataUrl = await leerImagenComoDataUrl(file);
        preview.src = dataUrl;
        preview.hidden = false;
        setPendingImage(dataUrl);
    } catch {
        preview.hidden = true;
        preview.src = "";
        setPendingImage(null);
    }
}

function guardarDetalle() {
    if (!objetoActual) {
        return;
    }

    objetoActual.nombre = detailName.value.trim() || objetoActual.nombre;
    objetoActual.ubicacion = detailLocation.value.trim();
    objetoActual.categoria = detailCategorySelect?.value || objetoActual.categoria || "Otros";
    objetoActual.actualizado = Date.now();

    if (detailPendingImage) {
        objetoActual.imagen = detailPendingImage;
    }

    guardarObjetos();
    renderGallery();
    savedMsg.hidden = false;
}

function eliminarObjeto(id) {
    const objeto = objetos.find((item) => item.id === id);
    if (!objeto) {
        return;
    }

    const confirmed = confirm(`¿Eliminar "${objeto.nombre}"? Esta acción no se puede deshacer.`);
    if (!confirmed) {
        return;
    }

    objetos = objetos.filter((item) => item.id !== id);
    guardarObjetos();
    renderGallery();

    if (objetoActual && objetoActual.id === id) {
        cerrarDetalle();
    }
}

addButton.addEventListener("click", mostrarModal);
closeAddModal.addEventListener("click", cerrarModal);
cancelAddButton.addEventListener("click", cerrarModal);
backButton.addEventListener("click", cerrarDetalle);
saveButton.addEventListener("click", guardarDetalle);
deleteButton.addEventListener("click", () => {
    if (objetoActual) {
        eliminarObjeto(objetoActual.id);
    }
});

viewLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
        event.preventDefault();
        const selectedView = event.currentTarget.getAttribute("data-view");
        if (!selectedView) {
            return;
        }

        currentView = selectedView;
        viewLinks.forEach((item) => {
            item.classList.toggle("is-active", item === event.currentTarget);
        });
        renderGallery();
    });
});

addForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const nombre = addNameInput.value.trim();
    if (!nombre) {
        addNameInput.focus();
        return;
    }

    const nuevoObjeto = {
        id: generarId(nombre),
        nombre,
        ubicacion: addLocationInput.value.trim(),
        categoria: addCategorySelect?.value || "Otros",
        favorito: false,
        actualizado: Date.now(),
        imagen: addPendingImage || "img/placeholder.png"
    };

    objetos.unshift(nuevoObjeto);
    guardarObjetos();
    renderGallery();
    cerrarModal();
});

addImageInput.addEventListener("change", async () => {
    const file = addImageInput.files && addImageInput.files[0];
    await actualizarVistaPrevia(file, addPreview, (value) => {
        addPendingImage = value;
    });
});

if (searchInput) {
    searchInput.addEventListener("input", (event) => {
        searchQuery = event.target.value;
        renderGallery();
    });
}

detailImageInput.addEventListener("change", async () => {
    const file = detailImageInput.files && detailImageInput.files[0];
    if (!file) {
        detailPendingImage = null;
        return;
    }

    const dataUrl = await leerImagenComoDataUrl(file);
    detailPendingImage = dataUrl;
    detailImg.src = dataUrl;
});

renderGallery();