// effects.js — Avatar fallback, navegação mobile, scroll reveal, spotlight/tilt 3D e flip cards.

import { resetInteractiveEffects } from "./preferences.js";

const REVEAL_THRESHOLD = 0.08;
const REVEAL_ROOT_MARGIN = "0px 0px -30px 0px";
const MAX_TILT_DEGREES = 4.5;

export function initAvatarFallback() {
    const wrap = document.querySelector(".hero-avatar-wrap");
    const img = document.querySelector(".hero-avatar");
    if (!wrap || !img) return;

    const activateFallback = () => wrap.classList.add("is-fallback");
    if (img.complete && img.naturalWidth === 0) {
        activateFallback();
    }
    img.addEventListener("error", activateFallback);
}

export function initMobileNav() {
    const navToggle = document.getElementById("nav-toggle");
    const nav = document.getElementById("primary-nav");
    if (!navToggle || !nav) return;

    navToggle.addEventListener("click", () => {
        const isOpen = nav.classList.toggle("is-open");
        navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    nav.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            nav.classList.remove("is-open");
            navToggle.setAttribute("aria-expanded", "false");
        });
    });
}

export function initScrollReveal(motion) {
    const elements = Array.from(document.querySelectorAll("[data-reveal='true']"));
    if (elements.length === 0) return;

    if (motion.isReduced() || !("IntersectionObserver" in window)) {
        elements.forEach((element) => element.classList.add("is-revealed"));
        return;
    }

    const observer = new IntersectionObserver(
        (entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-revealed");
                obs.unobserve(entry.target);
            });
        },
        {
            threshold: REVEAL_THRESHOLD,
            rootMargin: REVEAL_ROOT_MARGIN,
        }
    );

    window.requestAnimationFrame(() => {
        elements.forEach((element) => observer.observe(element));
    });
}

export function initSpotlightAndTilt(motion) {
    const canHover =
        window.matchMedia("(hover: hover)").matches ||
        window.matchMedia("(pointer: fine)").matches;
    if (!canHover) return;

    const targets = document.querySelectorAll("[data-spotlight='true'], [data-tilt='true']");
    targets.forEach((element) => {
        element.addEventListener("pointermove", (event) => {
            if (!motion.isReduced()) {
                updatePointerEffects(element, event);
            }
        });

        element.addEventListener("pointerleave", () => {
            resetInteractiveEffects([element]);
        });
    });
}

export function initFlipCards() {
    document.querySelectorAll(".flip-card").forEach((card) => {
        const flipCard = () => {
            const isFlipped = card.classList.toggle("is-flipped");
            card.setAttribute("aria-pressed", String(isFlipped));
        };

        card.addEventListener("click", (event) => {
            if (event.target.closest("a")) return;
            flipCard();
        });

        card.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                flipCard();
            }
        });
    });
}

function updatePointerEffects(element, event) {
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const pointerX = event.clientX - rect.left;
    const pointerY = event.clientY - rect.top;

    if (element.dataset.spotlight === "true") {
        element.style.setProperty("--mouse-x", `${pointerX.toFixed(1)}px`);
        element.style.setProperty("--mouse-y", `${pointerY.toFixed(1)}px`);
        element.classList.add("has-spotlight");
    }

    if (element.dataset.tilt === "true") {
        const normalizedX = (pointerX / rect.width - 0.5) * 2;
        const normalizedY = (pointerY / rect.height - 0.5) * 2;
        const tiltX = clamp(-normalizedY * MAX_TILT_DEGREES, -MAX_TILT_DEGREES, MAX_TILT_DEGREES);
        const tiltY = clamp(normalizedX * MAX_TILT_DEGREES, -MAX_TILT_DEGREES, MAX_TILT_DEGREES);

        element.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`);
        element.style.setProperty("--tilt-y", `${tiltY.toFixed(2)}deg`);
        element.classList.add("is-tilting");
    }
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
