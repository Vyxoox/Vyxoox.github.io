// main.js — Ponto de entrada dos módulos interativos do portfólio.

import { loadEmbeddedPortfolioData } from "./modules/storage.js";
import { initMotionToggle, initThemeToggle } from "./modules/preferences.js";
import {
    initAvatarFallback,
    initFlipCards,
    initMobileNav,
    initScrollReveal,
    initSpotlightAndTilt,
} from "./modules/effects.js";
import {
    initCaseStudySwitcher,
    initCopyButtons,
    initDepthAndTimeline,
} from "./modules/timeline.js";
import { initProjectFilters } from "./modules/projectFilters.js";
import { initTerminal } from "./modules/terminal.js";
import { initCommandPalette } from "./modules/commandPalette.js";
import { initContactForm } from "./modules/contactForm.js";

document.addEventListener("DOMContentLoaded", () => {
    const root = document.documentElement;
    root.classList.add("js-ready");

    const portfolioData = loadEmbeddedPortfolioData();
    const theme = initThemeToggle(root);
    const motion = initMotionToggle(root);

    initAvatarFallback();
    initMobileNav();
    initScrollReveal(motion);
    initSpotlightAndTilt(motion);
    initFlipCards();

    initDepthAndTimeline(root, motion);
    initCaseStudySwitcher();
    initCopyButtons();

    const projects = initProjectFilters();
    initTerminal({ portfolioData, theme, motion });
    initCommandPalette({ portfolioData, theme, motion, projects });
    initContactForm(portfolioData);
});
