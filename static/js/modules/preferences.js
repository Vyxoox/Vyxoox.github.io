// preferences.js — Controle explícito de tema (dark/light) e preferência de animações (RN03).

import { STORAGE_KEYS, saveStorageItem } from "./storage.js";

export function isMotionReduced(root = document.documentElement) {
    return root.getAttribute("data-motion") === "reduced";
}

export function resetInteractiveEffects(elements) {
    elements.forEach((element) => {
        element.classList.remove("has-spotlight", "is-tilting");
        element.style.setProperty("--tilt-x", "0deg");
        element.style.setProperty("--tilt-y", "0deg");
    });
}

export function initThemeToggle(root = document.documentElement) {
    const themeBtn = document.getElementById("theme-toggle");
    const themeIcon = document.getElementById("theme-icon");

    const getTheme = () => root.getAttribute("data-theme") || "dark";

    const updateThemeUi = (theme) => {
        if (themeIcon) {
            themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
        }
        if (themeBtn) {
            themeBtn.setAttribute("aria-pressed", String(theme === "dark"));
        }
    };

    const applyTheme = (theme) => {
        root.setAttribute("data-theme", theme);
        saveStorageItem(STORAGE_KEYS.theme, theme);
        updateThemeUi(theme);
    };

    const toggle = () => {
        const nextTheme = getTheme() === "dark" ? "light" : "dark";
        applyTheme(nextTheme);
        return nextTheme;
    };

    updateThemeUi(getTheme());
    if (themeBtn) {
        themeBtn.addEventListener("click", toggle);
    }

    return { getTheme, toggle };
}

export function initMotionToggle(root = document.documentElement) {
    const motionBtn = document.getElementById("motion-toggle");
    const motionIcon = document.getElementById("motion-icon");

    const isReduced = () => isMotionReduced(root);

    const updateMotionUi = (state) => {
        const isActive = state !== "reduced";
        if (motionIcon) {
            motionIcon.textContent = isActive ? "✨" : "⏸️";
        }
        if (motionBtn) {
            motionBtn.setAttribute("aria-pressed", String(isActive));
            motionBtn.setAttribute(
                "title",
                isActive
                    ? "Animações ativas (clique para reduzir)"
                    : "Animações reduzidas (clique para ativar)"
            );
        }
    };

    const applyMotion = (state) => {
        root.setAttribute("data-motion", state);
        saveStorageItem(STORAGE_KEYS.motion, state);

        if (state === "reduced") {
            revealAllPendingElements();
            resetInteractiveEffects(
                document.querySelectorAll("[data-spotlight='true'], [data-tilt='true']")
            );
        }

        updateMotionUi(state);
    };

    const toggle = () => {
        const nextState = isReduced() ? "on" : "reduced";
        applyMotion(nextState);
        return nextState;
    };

    updateMotionUi(root.getAttribute("data-motion") || "on");
    if (motionBtn) {
        motionBtn.addEventListener("click", toggle);
    }

    return { isReduced, toggle };
}

function revealAllPendingElements() {
    document.querySelectorAll("[data-reveal='true']").forEach((element) => {
        element.classList.add("is-revealed");
    });
}
