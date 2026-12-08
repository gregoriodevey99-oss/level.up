// LEVEL UP - Interactividad del catálogo, tema, carrito y formulario.
"use strict";

// Almacenamiento local: si el navegador lo bloquea, la página sigue funcionando.
function leerLocal(clave, defecto) {
    try {
        const valor = localStorage.getItem(clave);
        return valor === null ? defecto : JSON.parse(valor);
    } catch {
        return defecto;
    }
}
function guardarLocal(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch { /* Sin almacenamiento. */ }
}

// Modo claro / oscuro.
const botonTema = document.getElementById("boton-tema");
function aplicarTema(tema) {
    const claro = tema === "claro";
    document.documentElement.dataset.tema = claro ? "claro" : "oscuro";
    document.getElementById("icono-tema").textContent = claro ? "☾" : "☀";
    document.getElementById("texto-tema").textContent = claro ? "Modo oscuro" : "Modo claro";
    botonTema.setAttribute("aria-label", claro ? "Activar modo oscuro" : "Activar modo claro");
    botonTema.title = botonTema.getAttribute("aria-label");
    document.querySelector('meta[name="theme-color"]').content = claro ? "#f7f5f2" : "#141414";
}
aplicarTema(leerLocal("levelup-tema", "oscuro"));
botonTema.addEventListener("click", () => {
    const tema = document.documentElement.dataset.tema === "claro" ? "oscuro" : "claro";
    aplicarTema(tema);
    guardarLocal("levelup-tema", tema);
});

// Portadas locales: mantener los nombres actuales y probar alternativas si falta un archivo.
function rutasPortada(id) {
    const extensiones = ["svg", "jpg", "webp", "png", "jpeg"];
    if (id === "minecraft" || id === "fortnite") {
        return [id + "-real.jpg", id + ".webp", id + ".jpg", id + ".png", id + ".svg"].map(a => "img/juegos/" + a);
    }
    return extensiones.map(ext => "img/juegos/" + id + "." + ext);
}
function prepararImagen(imagen, id) {
    const rutas = rutasPortada(id);
    let indice = 0;
    function probarSiguiente() {
        indice++;
        if (indice < rutas.length) {
            imagen.src = rutas[indice];
        } else {
            imagen.hidden = true;
            const suplente = document.createElement("span");
            suplente.className = "portada-suplente";
            suplente.textContent = imagen.alt.replace("Portada de ", "");
            imagen.parentElement.append(suplente);
        }
    }
    imagen.addEventListener("error", probarSiguiente);
    // El HTML ya indica la primera ruta. Si falló antes de cargar JS, reintentar.
    if (imagen.getAttribute("src") !== rutas[0]) {
        imagen.src = rutas[0];
    } else if (imagen.complete && imagen.naturalWidth === 0) {
        probarSiguiente();
    }
}

const tarjetas = [...document.querySelectorAll(".tarjeta")];
const juegos = new Map();
tarjetas.forEach(tarjeta => {
    const id = tarjeta.dataset.id;
    const nombre = tarjeta.querySelector("h3").textContent.trim();
    const imagen = tarjeta.querySelector("img");
    prepararImagen(imagen, id);
    juegos.set(id, { id, nombre, precio: Number(tarjeta.dataset.precio), imagen });
});

// Buscador y categorías.
const buscador = document.getElementById("buscar");
const filtros = [...document.querySelectorAll("[data-filtro]")];
const contador = document.getElementById("resultado-busqueda");
let categoriaActual = "todos";
function normalizar(texto) {
    return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}
function filtrarJuegos() {
    const texto = normalizar(buscador.value);
    let cantidad = 0;
    tarjetas.forEach(tarjeta => {
        const juego = juegos.get(tarjeta.dataset.id);
        const coincide = normalizar(juego.nombre).includes(texto) &&
            (categoriaActual === "todos" || tarjeta.dataset.categoria === categoriaActual);
        tarjeta.hidden = !coincide;
        if (coincide) cantidad++;
    });
    contador.textContent = cantidad + (cantidad === 1 ? " videojuego encontrado" : " videojuegos encontrados");
    document.getElementById("sin-resultados").hidden = cantidad !== 0;
}
buscador.addEventListener("input", filtrarJuegos);
filtros.forEach(boton => boton.addEventListener("click", () => {
    categoriaActual = boton.dataset.filtro;
    filtros.forEach(b => b.setAttribute("aria-pressed", String(b === boton)));
    filtrarJuegos();
}));
filtrarJuegos();

// Carrito de demostración. Los precios son ficticios y no se procesan pagos.
const LIMITE = 99;
const carrito = new Map();
const guardado = leerLocal("levelup-carrito", []);
if (Array.isArray(guardado)) {
    guardado.forEach(item => {
        if (!Array.isArray(item)) return;
        const [id, cantidad] = item;
        if (juegos.has(id) && Number.isInteger(cantidad) && cantidad > 0) {
            carrito.set(id, Math.min(cantidad, LIMITE));
        }
    });
}
const panel = document.getElementById("carrito");
const lista = document.getElementById("lista-carrito");
const abrir = document.getElementById("abrir-carrito");
const comprar = document.getElementById("comprar");
const confirmacionCompra = document.getElementById("compra-confirmacion");
const aviso = document.getElementById("aviso");
let temporizador;
const moneda = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
function dinero(valor) { return moneda.format(valor); }
function notificar(texto) {
    aviso.textContent = texto;
    aviso.classList.add("visible");
    clearTimeout(temporizador);
    temporizador = setTimeout(() => aviso.classList.remove("visible"), 2500);
}
function crearElemento(tipo, clase, texto) {
    const elemento = document.createElement(tipo);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}
function botonItem(texto, accion, id, etiqueta, clase) {
    const boton = crearElemento("button", clase, texto);
    boton.type = "button";
    boton.dataset.accion = accion;
    boton.dataset.id = id;
    boton.setAttribute("aria-label", etiqueta);
    return boton;
}
function dibujarCarrito() {
    let unidades = 0;
    let total = 0;
    const fragmento = document.createDocumentFragment();
    carrito.forEach((cantidad, id) => {
        const juego = juegos.get(id);
        unidades += cantidad;
        total += cantidad * juego.precio;
        const item = crearElemento("li", "item-carrito");
        const contenedorImagen = crearElemento("div", "item-imagen");
        const imagen = document.createElement("img");
        imagen.alt = "Portada de " + juego.nombre;
        prepararImagen(imagen, id);
        contenedorImagen.append(imagen);
        const datos = crearElemento("div");
        datos.append(crearElemento("h3", "", juego.nombre));
        datos.append(crearElemento("p", "", juego.precio === 0 ? "Gratis" : dinero(juego.precio) + " por unidad"));
        datos.append(crearElemento("p", "item-subtotal", "Subtotal: " + dinero(juego.precio * cantidad)));
        const controles = crearElemento("div", "item-controles");
        const cantidades = crearElemento("div", "cantidad-controles");
        const menos = botonItem("−", "restar", id, "Restar una unidad de " + juego.nombre);
        const numero = crearElemento("span", "item-cantidad", String(cantidad));
        numero.setAttribute("aria-label", "Cantidad: " + cantidad);
        const mas = botonItem("+", "sumar", id, "Agregar una unidad de " + juego.nombre);
        mas.disabled = cantidad >= LIMITE;
        cantidades.append(menos, numero, mas);
        controles.append(cantidades, botonItem("Eliminar", "eliminar", id, "Eliminar " + juego.nombre, "eliminar"));
        datos.append(controles);
        item.append(contenedorImagen, datos);
        fragmento.append(item);
    });
    lista.replaceChildren(fragmento);
    document.getElementById("cantidad-carrito").textContent = unidades;
    abrir.setAttribute("aria-label", "Abrir carrito, " + unidades + (unidades === 1 ? " juego" : " juegos"));
    document.getElementById("total-carrito").textContent = dinero(total);
    document.getElementById("carrito-vacio").hidden = unidades > 0 || !confirmacionCompra.hidden;
    comprar.disabled = unidades === 0;
    guardarLocal("levelup-carrito", [...carrito]);
}
function cambiarCantidad(id, diferencia) {
    if (!juegos.has(id)) return;
    const cantidad = Math.min(LIMITE, (carrito.get(id) || 0) + diferencia);
    if (cantidad <= 0) carrito.delete(id);
    else carrito.set(id, cantidad);
    confirmacionCompra.hidden = true;
    dibujarCarrito();
}
tarjetas.forEach(tarjeta => {
    tarjeta.querySelector(".agregar").addEventListener("click", () => {
        const id = tarjeta.dataset.id;
        if ((carrito.get(id) || 0) >= LIMITE) {
            notificar("Llegaste al límite de 99 unidades de este juego.");
            return;
        }
        cambiarCantidad(id, 1);
        notificar(juegos.get(id).nombre + " agregado al carrito.");
    });
});
lista.addEventListener("click", evento => {
    const boton = evento.target.closest("button[data-accion]");
    if (!boton) return;
    const { id, accion } = boton.dataset;
    if (accion === "eliminar") {
        carrito.delete(id);
        confirmacionCompra.hidden = true;
        dibujarCarrito();
    } else {
        cambiarCantidad(id, accion === "sumar" ? 1 : -1);
    }
    // Recuperar el foco cuando se vuelve a dibujar la lista.
    const nuevo = [...lista.querySelectorAll("button")].find(b => b.dataset.id === id && b.dataset.accion === accion && !b.disabled);
    const otro = lista.querySelector("button:not(:disabled)");
    (nuevo || otro || document.getElementById("seguir-comprando")).focus();
});
abrir.addEventListener("click", () => {
    if (!panel.open) {
        panel.showModal();
        document.body.classList.add("carrito-abierto");
    }
});
function cerrarCarrito() { if (panel.open) panel.close(); }
document.getElementById("cerrar-carrito").addEventListener("click", cerrarCarrito);
document.getElementById("seguir-comprando").addEventListener("click", cerrarCarrito);
panel.addEventListener("close", () => {
    document.body.classList.remove("carrito-abierto");
    abrir.focus();
});
panel.addEventListener("click", evento => {
    if (evento.target !== panel) return;
    const rect = panel.getBoundingClientRect();
    if (evento.clientX < rect.left || evento.clientX > rect.right || evento.clientY < rect.top || evento.clientY > rect.bottom) cerrarCarrito();
});
comprar.addEventListener("click", () => {
    if (carrito.size === 0) return;
    const total = [...carrito].reduce((suma, [id, cantidad]) => suma + juegos.get(id).precio * cantidad, 0);
    carrito.clear();
    confirmacionCompra.textContent = "¡Compra simulada completada! Total de ejemplo: " + dinero(total) + ". No se realizó ningún pago.";
    confirmacionCompra.hidden = false;
    dibujarCarrito();
    document.getElementById("seguir-comprando").focus();
});
dibujarCarrito();

// Formulario: validación nativa del navegador y confirmación visual sin servidor.
const formulario = document.getElementById("formulario-contacto");
const confirmacionMensaje = document.getElementById("mensaje-confirmacion");
const nombre = document.getElementById("nombre");
const mensaje = document.getElementById("mensaje");
[nombre, mensaje].forEach(campo => {
    campo.addEventListener("input", () => campo.setCustomValidity(""));
});
formulario.addEventListener("input", () => { confirmacionMensaje.hidden = true; });
formulario.addEventListener("submit", evento => {
    evento.preventDefault();
    if (!nombre.value.trim()) nombre.setCustomValidity("Ingresá tu nombre.");
    if (!mensaje.value.trim()) mensaje.setCustomValidity("Escribí un mensaje.");
    if (!formulario.reportValidity()) return;
    const persona = nombre.value.trim();
    formulario.reset();
    confirmacionMensaje.textContent = "¡Gracias, " + persona + "! Tu mensaje fue validado correctamente. Este formulario es una demostración y no envía correos reales.";
    confirmacionMensaje.hidden = false;
});
