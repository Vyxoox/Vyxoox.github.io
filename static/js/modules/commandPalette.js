// commandPalette.js — Paleta de comandos rápida acessível por botão ou atalho Ctrl+K / Cmd+K.

import { copyTextToClipboard } from "./storage.js";

const SEARCH_FOCUS_DELAY_MS = 10;

export function filterPaletteActions(actions, query = "") {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return actions;

    return actions.filter(
        (action) =>
            action.label.toLowerCase().includes(normalizedQuery) ||
            action.hint.toLowerCase().includes(normalizedQuery)
    );
}

export function initCommandPalette({ portfolioData, theme, motion, projects }) {
    const modal = document.getElementById("cmd-palette");
    const openBtn = document.getElementById("cmd-open-btn");
    const searchInput = document.getElementById("cmd-search");
    const listEl = document.getElementById("cmd-list");
    if (!modal || !searchInput || !listEl) return;

    const actions = buildPaletteActions({ portfolioData, theme, motion, projects });

    const closeModal = () => {
        modal.hidden = true;
    };

    const renderList = (query = "") => {
        const filtered = filterPaletteActions(actions, query);
        renderActionList(listEl, filtered, (action) => {
            closeModal();
            action.run();
        });
    };

    const openModal = () => {
        modal.hidden = false;
        searchInput.value = "";
        renderList("");
        window.setTimeout(() => searchInput.focus(), SEARCH_FOCUS_DELAY_MS);
    };

    if (openBtn) {
        openBtn.addEventListener("click", openModal);
    }

    modal.querySelectorAll("[data-cmd-close='true']").forEach((element) => {
        element.addEventListener("click", closeModal);
    });

    searchInput.addEventListener("input", () => renderList(searchInput.value));

    document.addEventListener("keydown", (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
            event.preventDefault();
            if (modal.hidden) openModal();
            else closeModal();
        } else if (event.key === "Escape" && !modal.hidden) {
            closeModal();
        }
    });
}

function buildPaletteActions({ portfolioData, theme, motion, projects }) {
    const profile = portfolioData.perfil || {};
    const nexus = portfolioData.nexus || {};
    const email = profile.email || "";
    const demoUrl = nexus.demo_url || "";
    const navigate = (selector) => scrollToSection(selector, motion);

    const actions = [
        {
            label: "Ir para Início (Bento Grid)",
            hint: "#inicio",
            run: () => navigate("#inicio"),
        },
        {
            label: "Ir para Estudo de Caso (Antes × Depois)",
            hint: "#estudo-de-caso",
            run: () => navigate("#estudo-de-caso"),
        },
        {
            label: "Ir para Linha do Tempo Interativa",
            hint: "#jornada",
            run: () => navigate("#jornada"),
        },
        {
            label: "Filtrar projetos Python",
            hint: "Filtro",
            run: () => {
                projects.applyFilter("Python");
                navigate("#projetos");
            },
        },
        {
            label: "Mostrar todos os projetos",
            hint: "Filtro",
            run: () => {
                projects.applyFilter("todos");
                navigate("#projetos");
            },
        },
        {
            label: "Alternar tema Dark / Light",
            hint: "Tema",
            run: () => theme.toggle(),
        },
        {
            label: "Alternar animações (On / Reduzido)",
            hint: "Motion",
            run: () => motion.toggle(),
        },
    ];

    if (demoUrl) {
        actions.push({
            label: "Abrir Nexus Ops ao vivo (Render)",
            hint: "Nova aba",
            run: () => window.open(demoUrl, "_blank", "noopener,noreferrer"),
        });
    }

    if (email) {
        actions.push({
            label: `Copiar e-mail (${email})`,
            hint: "Área de transf.",
            run: () => {
                copyTextToClipboard(email);
                navigate("#contato");
            },
        });
    }

    return actions;
}

function scrollToSection(selector, motion) {
    const target = document.querySelector(selector);
    if (!target) return;

    target.scrollIntoView({
        behavior: motion.isReduced() ? "auto" : "smooth",
    });
}

function renderActionList(listEl, actions, onSelect) {
    listEl.textContent = "";

    if (actions.length === 0) {
        const emptyItem = document.createElement("li");
        emptyItem.className = "term-line-muted";
        emptyItem.style.padding = "0.75rem";
        emptyItem.textContent = "Nenhum comando encontrado.";
        listEl.appendChild(emptyItem);
        return;
    }

    actions.forEach((action) => {
        const listItem = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cmd-item-btn";

        const labelSpan = document.createElement("span");
        labelSpan.textContent = action.label;
        const hintSpan = document.createElement("span");
        hintSpan.className = "cmd-item-hint";
        hintSpan.textContent = action.hint;

        button.appendChild(labelSpan);
        button.appendChild(hintSpan);
        button.addEventListener("click", () => onSelect(action));

        listItem.appendChild(button);
        listEl.appendChild(listItem);
    });
}
