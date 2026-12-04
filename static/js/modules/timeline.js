// timeline.js — Fundo reativo de profundidade, linha do tempo, comparador Antes x Depois e botões de cópia.

import { copyTextToClipboard } from "./storage.js";

const COPY_FEEDBACK_DURATION_MS = 1600;
const TIMELINE_ROOT_MARGIN = "-25% 0px -45% 0px";
const TIMELINE_THRESHOLDS = [0.25, 0.6];

export function initDepthAndTimeline(root = document.documentElement, motion) {
    const steps = Array.from(document.querySelectorAll(".timeline-step"));
    const hudElements = {
        layerNum: document.getElementById("depth-layer-num"),
        layerTitle: document.getElementById("depth-layer-title"),
        barFill: document.getElementById("depth-bar-fill"),
        railFill: document.getElementById("timeline-rail-fill"),
    };

    const onActivate = (step) => activateTimelineStep(step, steps, hudElements, root);

    bindTimelineStepInteractions(steps, onActivate);
    observeActiveTimelineStep(steps, onActivate);
    bindDepthScrollProgress(root, motion);
}

export function initCaseStudySwitcher() {
    const container = document.getElementById("case-comparison");
    const buttons = document.querySelectorAll(".switch-btn[data-case-view]");
    if (!container || buttons.length === 0) return;

    buttons.forEach((button) => {
        button.addEventListener("click", () => {
            const view = button.dataset.caseView || "compare";
            container.setAttribute("data-view", view);

            buttons.forEach((candidate) => {
                const isActive = candidate === button;
                candidate.classList.toggle("active", isActive);
                candidate.setAttribute("aria-pressed", String(isActive));
            });
        });
    });
}

export function initCopyButtons() {
    document.querySelectorAll(".copy-btn[data-copy]").forEach((button) => {
        button.addEventListener("click", async () => {
            const value = button.dataset.copy || "";
            if (!value) return;

            const originalText = button.textContent;
            const copied = await copyTextToClipboard(value);

            button.textContent = copied ? "Copiado!" : "Erro";
            button.classList.toggle("copied", copied);

            window.setTimeout(() => {
                button.textContent = originalText;
                button.classList.remove("copied");
            }, COPY_FEEDBACK_DURATION_MS);
        });
    });
}

function activateTimelineStep(targetStep, allSteps, hudElements, root) {
    if (!targetStep) return;

    const totalSteps = allSteps.length || 1;
    const index = Number(targetStep.dataset.depthIndex || 0);
    const layer = targetStep.dataset.layer || String(index + 1).padStart(2, "0");
    const label = targetStep.dataset.depthLabel || "";
    const percentage = Math.round(((index + 1) / totalSteps) * 100);

    allSteps.forEach((step) => {
        const isActive = step === targetStep;
        step.classList.toggle("is-active", isActive);
        step.setAttribute("aria-pressed", String(isActive));
    });

    root.style.setProperty("--depth-layer", String(index));
    if (hudElements.layerNum) hudElements.layerNum.textContent = layer;
    if (hudElements.layerTitle) hudElements.layerTitle.textContent = label;
    if (hudElements.barFill) hudElements.barFill.style.width = `${percentage}%`;
    if (hudElements.railFill) hudElements.railFill.style.height = `${percentage}%`;
}

function bindTimelineStepInteractions(steps, onActivate) {
    steps.forEach((step) => {
        step.addEventListener("click", () => onActivate(step));
        step.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onActivate(step);
            }
        });
    });
}

function observeActiveTimelineStep(steps, onActivate) {
    if (!("IntersectionObserver" in window) || steps.length === 0) return;

    const observer = new IntersectionObserver(
        (entries) => {
            const mostVisible = entries
                .filter((entry) => entry.isIntersecting)
                .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

            if (mostVisible) {
                onActivate(mostVisible.target);
            }
        },
        {
            rootMargin: TIMELINE_ROOT_MARGIN,
            threshold: TIMELINE_THRESHOLDS,
        }
    );

    steps.forEach((step) => observer.observe(step));
}

function bindDepthScrollProgress(root, motion) {
    let rafPending = false;

    const updateScrollProgress = () => {
        rafPending = false;
        if (motion.isReduced()) return;

        const maxScroll = Math.max(
            document.documentElement.scrollHeight - window.innerHeight,
            1
        );
        const progress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
        root.style.setProperty("--depth-progress", progress.toFixed(4));
    };

    window.addEventListener(
        "scroll",
        () => {
            if (motion.isReduced() || rafPending) return;
            rafPending = true;
            window.requestAnimationFrame(updateScrollProgress);
        },
        { passive: true }
    );

    updateScrollProgress();
}
