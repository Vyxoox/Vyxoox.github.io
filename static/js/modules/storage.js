// storage.js — Persistência segura em localStorage, leitura da ilha JSON e cópia para área de transferência.

export const STORAGE_KEYS = Object.freeze({
    theme: "portfolio-theme",
    motion: "portfolio-motion",
});

export function saveStorageItem(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (error) {
        // Ignora indisponibilidade de storage (ex.: modo privado restrito)
    }
}

export function loadEmbeddedPortfolioData(elementId = "portfolio-data") {
    const script = document.getElementById(elementId);
    if (!script) return {};

    try {
        return JSON.parse(script.textContent || "{}");
    } catch (error) {
        console.warn("Falha ao interpretar dados embutidos do portfólio:", error);
        return {};
    }
}

export async function copyTextToClipboard(text) {
    if (!text) return false;

    if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (error) {
            // Prossegue para o fallback com textarea
        }
    }

    return copyViaFallbackTextarea(text);
}

function copyViaFallbackTextarea(text) {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();

    try {
        return document.execCommand("copy");
    } catch (error) {
        return false;
    } finally {
        document.body.removeChild(helper);
    }
}
