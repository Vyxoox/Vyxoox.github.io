// projectFilters.js — Filtros interativos de projetos por tecnologia.

export function parseCardTechnologies(rawTechs = "") {
    return rawTechs
        .split(",")
        .map((tech) => tech.trim().toLowerCase())
        .filter(Boolean);
}

export function matchesTechnologyFilter(technologies, targetFilter) {
    const normalizedTarget = (targetFilter || "todos").toLowerCase();
    return normalizedTarget === "todos" || technologies.includes(normalizedTarget);
}

export function initProjectFilters() {
    const filterButtons = Array.from(document.querySelectorAll(".filter-btn[data-filter]"));
    const tagButtons = Array.from(document.querySelectorAll(".tag-filter[data-filter-tag]"));
    const cards = Array.from(document.querySelectorAll(".project-card"));
    const counter = document.getElementById("projects-count");

    if (filterButtons.length === 0 || cards.length === 0) {
        return { applyFilter: () => {} };
    }

    const applyFilter = (filter) => {
        const target = (filter || "todos").toLowerCase();
        let visibleCount = 0;

        cards.forEach((card) => {
            const technologies = parseCardTechnologies(card.dataset.techs || "");
            const matches = matchesTechnologyFilter(technologies, target);
            card.classList.toggle("is-hidden", !matches);
            if (matches) visibleCount += 1;
        });

        filterButtons.forEach((button) => {
            const isActive = (button.dataset.filter || "").toLowerCase() === target;
            button.classList.toggle("active", isActive);
            button.setAttribute("aria-pressed", String(isActive));
        });

        if (counter) {
            counter.textContent = `Exibindo ${visibleCount} de ${cards.length} projetos`;
        }
    };

    filterButtons.forEach((button) => {
        button.addEventListener("click", () => {
            applyFilter(button.dataset.filter || "todos");
        });
    });

    tagButtons.forEach((tagButton) => {
        tagButton.addEventListener("click", () => {
            const tag = tagButton.dataset.filterTag || "todos";
            const matchingButton = filterButtons.find(
                (button) => (button.dataset.filter || "").toLowerCase() === tag.toLowerCase()
            );
            applyFilter(matchingButton ? matchingButton.dataset.filter : tag);
        });
    });

    return { applyFilter };
}
