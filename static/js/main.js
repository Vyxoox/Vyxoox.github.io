// main.js — Interatividade do portfólio (tema, fundo de profundidade, terminal,
// comparador Antes x Depois, filtros de projetos, paleta Ctrl+K e validação de contato)

document.addEventListener("DOMContentLoaded", () => {
    const root = document.documentElement;
    root.classList.add("js-ready");
    const portfolioData = carregarDadosEmbutidos();

    function isMotionReduced() {
        return root.getAttribute("data-motion") === "reduced";
    }

    initThemeToggle();
    initMotionToggle();
    initAvatarFallback();
    initMobileNav();
    initScrollReveal();
    initSpotlightAndTilt();
    initFlipCards();
    initDepthAndTimeline();
    initTerminal();
    initCaseStudySwitcher();
    initCopyButtons();
    initProjectFilters();
    initCommandPalette();
    initContactForm();

    function carregarDadosEmbutidos() {
        const script = document.getElementById("portfolio-data");
        if (!script) return {};
        try {
            return JSON.parse(script.textContent || "{}");
        } catch (err) {
            return {};
        }
    }

    /* ======================================================================
       1. Alternância de Tema (RF04 + RN03)
       ====================================================================== */
    function initThemeToggle() {
        const themeBtn = document.getElementById("theme-toggle");
        const themeIcon = document.getElementById("theme-icon");
        if (!themeBtn || !themeIcon) return;

        const savedTheme = root.getAttribute("data-theme") || "dark";
        atualizarTemaUI(savedTheme);

        themeBtn.addEventListener("click", () => {
            const atual = root.getAttribute("data-theme") || "dark";
            const proximo = atual === "dark" ? "light" : "dark";
            aplicarTema(proximo);
        });

        function aplicarTema(tema) {
            root.setAttribute("data-theme", tema);
            try {
                localStorage.setItem("portfolio-theme", tema);
            } catch (e) {
                // Ignora indisponibilidade de storage
            }
            atualizarTemaUI(tema);
        }

        function atualizarTemaUI(tema) {
            themeIcon.textContent = tema === "dark" ? "☀️" : "🌙";
            themeBtn.setAttribute("aria-pressed", tema === "dark" ? "true" : "false");
        }

        window.__togglePortfolioTheme = () => {
            const atual = root.getAttribute("data-theme") || "dark";
            const proximo = atual === "dark" ? "light" : "dark";
            aplicarTema(proximo);
            return proximo;
        };
    }

    function initMotionToggle() {
        const motionBtn = document.getElementById("motion-toggle");
        const motionIcon = document.getElementById("motion-icon");

        const savedMotion = root.getAttribute("data-motion") || "on";
        atualizarMotionUI(savedMotion);

        if (motionBtn) {
            motionBtn.addEventListener("click", () => {
                const proximo = isMotionReduced() ? "on" : "reduced";
                aplicarMotion(proximo);
            });
        }

        function aplicarMotion(estado) {
            root.setAttribute("data-motion", estado);
            try {
                localStorage.setItem("portfolio-motion", estado);
            } catch (e) {
                // Ignora indisponibilidade de storage
            }
            if (estado === "reduced") {
                document.querySelectorAll("[data-reveal='true']").forEach((el) => {
                    el.classList.add("is-revealed");
                });
                document.querySelectorAll("[data-spotlight='true'], [data-tilt='true']").forEach((el) => {
                    el.classList.remove("has-spotlight", "is-tilting");
                    el.style.setProperty("--tilt-x", "0deg");
                    el.style.setProperty("--tilt-y", "0deg");
                });
            }
            atualizarMotionUI(estado);
        }

        function atualizarMotionUI(estado) {
            const ativo = estado !== "reduced";
            if (motionIcon) motionIcon.textContent = ativo ? "✨" : "⏸️";
            if (motionBtn) {
                motionBtn.setAttribute("aria-pressed", ativo ? "true" : "false");
                motionBtn.setAttribute(
                    "title",
                    ativo ? "Animações ativas (clique para reduzir)" : "Animações reduzidas (clique para ativar)"
                );
            }
        }

        window.__togglePortfolioMotion = () => {
            const proximo = isMotionReduced() ? "on" : "reduced";
            aplicarMotion(proximo);
            return proximo;
        };
    }

    /* ======================================================================
       2. Avatar Fallback, Scroll Reveal, Spotlight/Tilt 3D e Flip Cards
       ====================================================================== */
    function initAvatarFallback() {
        const wrap = document.querySelector(".hero-avatar-wrap");
        const img = document.querySelector(".hero-avatar");
        if (!wrap || !img) return;

        const ativarFallback = () => wrap.classList.add("is-fallback");
        if (img.complete && img.naturalWidth === 0) {
            ativarFallback();
        }
        img.addEventListener("error", ativarFallback);
    }

    function initScrollReveal() {
        const elements = Array.from(document.querySelectorAll("[data-reveal='true']"));
        if (elements.length === 0) return;

        if (isMotionReduced() || !("IntersectionObserver" in window)) {
            elements.forEach((el) => el.classList.add("is-revealed"));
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
                threshold: 0.08,
                rootMargin: "0px 0px -30px 0px",
            }
        );

        window.requestAnimationFrame(() => {
            elements.forEach((el) => observer.observe(el));
        });
    }

    function initSpotlightAndTilt() {
        const canHover = window.matchMedia("(hover: hover)").matches || window.matchMedia("(pointer: fine)").matches;
        if (!canHover) return;

        const targets = document.querySelectorAll("[data-spotlight='true'], [data-tilt='true']");
        targets.forEach((el) => {
            el.addEventListener("pointermove", (event) => {
                if (isMotionReduced()) return;
                const rect = el.getBoundingClientRect();
                if (!rect.width || !rect.height) return;

                const x = event.clientX - rect.left;
                const y = event.clientY - rect.top;

                if (el.dataset.spotlight === "true") {
                    el.style.setProperty("--mouse-x", `${x.toFixed(1)}px`);
                    el.style.setProperty("--mouse-y", `${y.toFixed(1)}px`);
                    el.classList.add("has-spotlight");
                }

                if (el.dataset.tilt === "true") {
                    const nx = (x / rect.width - 0.5) * 2;
                    const ny = (y / rect.height - 0.5) * 2;
                    const tiltX = Math.max(-4.5, Math.min(4.5, -ny * 4.5));
                    const tiltY = Math.max(-4.5, Math.min(4.5, nx * 4.5));
                    el.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`);
                    el.style.setProperty("--tilt-y", `${tiltY.toFixed(2)}deg`);
                    el.classList.add("is-tilting");
                }
            });

            el.addEventListener("pointerleave", () => {
                el.classList.remove("has-spotlight", "is-tilting");
                el.style.setProperty("--tilt-x", "0deg");
                el.style.setProperty("--tilt-y", "0deg");
            });
        });
    }

    function initFlipCards() {
        const cards = document.querySelectorAll(".flip-card");
        cards.forEach((card) => {
            const alternar = () => {
                const flipped = card.classList.toggle("is-flipped");
                card.setAttribute("aria-pressed", flipped ? "true" : "false");
            };

            card.addEventListener("click", (event) => {
                if (event.target.closest("a")) return;
                alternar();
            });

            card.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    alternar();
                }
            });
        });
    }

    /* ======================================================================
       3. Navegação Mobile
       ====================================================================== */
    function initMobileNav() {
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

    /* ======================================================================
       3. Background de Profundidade + Linha do Tempo Interativa
       ====================================================================== */
    function initDepthAndTimeline() {
        const steps = Array.from(document.querySelectorAll(".timeline-step"));
        const hudNum = document.getElementById("depth-layer-num");
        const hudTitle = document.getElementById("depth-layer-title");
        const hudFill = document.getElementById("depth-bar-fill");
        const railFill = document.getElementById("timeline-rail-fill");
        const totalSteps = steps.length || 1;
        let rafPending = false;

        function ativarCamada(step) {
            if (!step) return;
            const index = Number(step.dataset.depthIndex || 0);
            const layer = step.dataset.layer || String(index + 1).padStart(2, "0");
            const label = step.dataset.depthLabel || "";

            steps.forEach((s) => {
                const active = s === step;
                s.classList.toggle("is-active", active);
                s.setAttribute("aria-pressed", active ? "true" : "false");
            });

            root.style.setProperty("--depth-layer", String(index));
            const pct = Math.round(((index + 1) / totalSteps) * 100);

            if (hudNum) hudNum.textContent = layer;
            if (hudTitle) hudTitle.textContent = label;
            if (hudFill) hudFill.style.width = `${pct}%`;
            if (railFill) railFill.style.height = `${pct}%`;
        }

        steps.forEach((step) => {
            step.addEventListener("click", () => ativarCamada(step));
            step.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    ativarCamada(step);
                }
            });
        });

        if ("IntersectionObserver" in window && steps.length > 0) {
            const observer = new IntersectionObserver(
                (entries) => {
                    const visible = entries
                        .filter((entry) => entry.isIntersecting)
                        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
                    if (visible.length > 0) {
                        ativarCamada(visible[0].target);
                    }
                },
                {
                    rootMargin: "-25% 0px -45% 0px",
                    threshold: [0.25, 0.6],
                }
            );
            steps.forEach((step) => observer.observe(step));
        }

        function atualizarProgressoScroll() {
            rafPending = false;
            if (isMotionReduced()) return;
            const maxScroll = Math.max(
                document.documentElement.scrollHeight - window.innerHeight,
                1
            );
            const progresso = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
            root.style.setProperty("--depth-progress", progresso.toFixed(4));
        }

        window.addEventListener(
            "scroll",
            () => {
                if (isMotionReduced() || rafPending) return;
                rafPending = true;
                window.requestAnimationFrame(atualizarProgressoScroll);
            },
            { passive: true }
        );
        atualizarProgressoScroll();
    }

    /* ======================================================================
       4. Terminal Interativo (XSS-safe via textContent)
       ====================================================================== */
    function initTerminal() {
        const output = document.getElementById("terminal-output");
        const form = document.getElementById("terminal-form");
        const input = document.getElementById("terminal-input");
        const chips = document.querySelectorAll(".term-chip");
        if (!output || !form || !input) return;

        const historico = [];
        let cursorHistorico = -1;
        let bootCancelled = false;
        let bootTimer = null;
        let cmdTimer = null;
        let cursorIdleTimer = null;

        const bootLine1 = output.getAttribute("data-boot-first") || "";
        const bootLine2 = output.getAttribute("data-boot-second") || "";

        function limparTimersECursor() {
            if (cmdTimer) {
                window.clearTimeout(cmdTimer);
                cmdTimer = null;
            }
            if (cursorIdleTimer) {
                window.clearTimeout(cursorIdleTimer);
                cursorIdleTimer = null;
            }
            output.querySelectorAll(".term-cursor").forEach((el) => el.remove());
        }

        function iniciarTypewriterBoot() {
            if (isMotionReduced() || !bootLine1 || !bootLine2) return;

            output.textContent = "";
            const l1 = document.createElement("div");
            l1.className = "term-line term-line-muted";
            const t1 = document.createTextNode("");
            const cursor = document.createElement("span");
            cursor.className = "term-cursor";
            cursor.setAttribute("aria-hidden", "true");
            l1.appendChild(t1);
            l1.appendChild(cursor);
            output.appendChild(l1);

            const l2 = document.createElement("div");
            l2.className = "term-line term-line-accent";
            const t2 = document.createTextNode("");
            l2.appendChild(t2);
            output.appendChild(l2);

            let stage = 1;
            let idx = 0;

            const step = () => {
                if (bootCancelled) return;
                if (stage === 1) {
                    if (idx < bootLine1.length) {
                        t1.textContent += bootLine1.charAt(idx);
                        idx += 1;
                        bootTimer = window.setTimeout(step, 26);
                        return;
                    }
                    stage = 2;
                    idx = 0;
                    l2.appendChild(cursor);
                    bootTimer = window.setTimeout(step, 200);
                    return;
                }

                if (idx < bootLine2.length) {
                    t2.textContent += bootLine2.charAt(idx);
                    idx += 1;
                    bootTimer = window.setTimeout(step, 26);
                } else {
                    cursorIdleTimer = window.setTimeout(() => {
                        if (cursor.parentNode) cursor.remove();
                    }, 1400);
                }
            };

            bootTimer = window.setTimeout(step, 420);
        }

        function finalizarBootSeAtivo(cmd) {
            if (bootCancelled) return;
            bootCancelled = true;
            if (bootTimer) {
                window.clearTimeout(bootTimer);
                bootTimer = null;
            }
            limparTimersECursor();
            if (cmd !== "clear" && cmd !== "cls" && bootLine1 && bootLine2) {
                const lines = output.querySelectorAll(".term-line");
                if (lines[0]) lines[0].textContent = bootLine1;
                if (lines[1]) lines[1].textContent = bootLine2;
            }
        }

        iniciarTypewriterBoot();

        function appendLine(text, variant = "") {
            const line = document.createElement("div");
            line.className = variant ? `term-line ${variant}` : "term-line";
            line.textContent = text;
            output.appendChild(line);
            output.scrollTop = output.scrollHeight;
            return line;
        }

        function appendLinesAnimated(lines) {
            limparTimersECursor();
            if (!Array.isArray(lines) || lines.length === 0) return;

            if (isMotionReduced()) {
                lines.forEach((item) => appendLine(item.text, item.variant || ""));
                return;
            }

            if (lines.length === 1) {
                const item = lines[0];
                const lineEl = document.createElement("div");
                lineEl.className = item.variant ? `term-line ${item.variant}` : "term-line";
                const textNode = document.createTextNode("");
                const cursor = document.createElement("span");
                cursor.className = "term-cursor";
                cursor.setAttribute("aria-hidden", "true");
                lineEl.appendChild(textNode);
                lineEl.appendChild(cursor);
                output.appendChild(lineEl);

                let idx = 0;
                const fullText = item.text || "";
                const tickChar = () => {
                    if (idx < fullText.length) {
                        textNode.textContent += fullText.charAt(idx);
                        idx += 1;
                        output.scrollTop = output.scrollHeight;
                        cmdTimer = window.setTimeout(tickChar, 8);
                    } else {
                        cursorIdleTimer = window.setTimeout(() => {
                            if (cursor.parentNode) cursor.remove();
                        }, 700);
                    }
                };
                cmdTimer = window.setTimeout(tickChar, 20);
                return;
            }

            let lineIndex = 0;
            const streamLine = () => {
                if (lineIndex >= lines.length) {
                    cursorIdleTimer = window.setTimeout(() => {
                        output.querySelectorAll(".term-cursor").forEach((el) => el.remove());
                    }, 500);
                    return;
                }
                output.querySelectorAll(".term-cursor").forEach((el) => el.remove());
                const item = lines[lineIndex];
                const el = appendLine(item.text, item.variant || "");
                const cursor = document.createElement("span");
                cursor.className = "term-cursor";
                cursor.setAttribute("aria-hidden", "true");
                el.appendChild(cursor);
                output.scrollTop = output.scrollHeight;
                lineIndex += 1;
                cmdTimer = window.setTimeout(streamLine, 45);
            };
            streamLine();
        }

        function executarComando(rawCommand) {
            const trimmed = rawCommand.trim();
            if (!trimmed) return;

            const parts = trimmed.split(/\s+/);
            const cmd = parts[0].toLowerCase();
            const arg = parts.slice(1).join(" ").toLowerCase();

            finalizarBootSeAtivo(cmd);
            limparTimersECursor();

            historico.push(trimmed);
            cursorHistorico = historico.length;

            appendLine(`$ ${trimmed}`, "term-line-cmd");

            if (cmd === "clear" || cmd === "cls") {
                output.textContent = "";
                appendLinesAnimated([
                    { text: "Terminal limpo. Digite 'help' para listar comandos.", variant: "term-line-muted" },
                ]);
                return;
            }

            if (cmd === "help" || cmd === "?") {
                appendLinesAnimated([
                    { text: "Comandos disponíveis:", variant: "term-line-accent" },
                    { text: "  whoami          -> perfil e foco profissional" },
                    { text: "  stack           -> linguagens, frameworks e infra" },
                    { text: "  nexus           -> resumo e credenciais do Nexus Ops" },
                    { text: "  projetos [tec]  -> lista projetos (ex: projetos python)" },
                    { text: "  jornada         -> camadas da trajetória técnica" },
                    { text: "  contato         -> links e e-mail direto" },
                    { text: "  theme           -> alterna Dark / Light mode" },
                    { text: "  motion          -> alterna animações (On / Reduzido)" },
                    { text: "  clear           -> limpa o console" },
                ]);
                return;
            }

            if (cmd === "whoami") {
                const p = portfolioData.perfil || {};
                appendLinesAnimated([
                    { text: `${p.nome || "Vittor Salvador"} (${p.handle || "@Vyxoox"})`, variant: "term-line-accent" },
                    { text: `${p.titulo || "Desenvolvedor Back-end Python & Full-stack Júnior"}` },
                    { text: `Local: ${p.localizacao || "São José do Rio Preto, SP"}` },
                    { text: `Status: ${p.disponibilidade || "Disponível"}` },
                ]);
                return;
            }

            if (cmd === "stack") {
                const grupos = portfolioData.habilidades || [];
                if (grupos.length === 0) {
                    appendLinesAnimated([{ text: "Stack não carregada.", variant: "term-line-muted" }]);
                    return;
                }
                const out = [];
                grupos.forEach((g) => {
                    out.push({ text: `[${g.grupo}]`, variant: "term-line-accent" });
                    out.push({ text: `  ${(g.itens || []).join(" · ")}` });
                });
                appendLinesAnimated(out);
                return;
            }

            if (cmd === "nexus") {
                const n = portfolioData.nexus || {};
                const out = [
                    { text: "Nexus Ops — Plataforma Corporativa (Python/Flask/Whoosh)", variant: "term-line-accent" },
                    { text: `Demo ao vivo: ${n.demo_url || "https://nexus-ops-a8fr.onrender.com/"}` },
                    { text: `Repositório:  ${n.repo_url || "https://github.com/Vyxoox/nexus-ops"}` },
                ];
                if (Array.isArray(n.credenciais) && n.credenciais.length > 0) {
                    const lista = n.credenciais.map((c) => `${c.usuario} (${c.perfil})`).join(", ");
                    out.push({ text: `Perfis demo:  ${lista}` });
                }
                appendLinesAnimated(out);
                return;
            }

            if (cmd === "projetos") {
                const lista = portfolioData.projetos || [];
                const filtrados = arg
                    ? lista.filter((p) =>
                          (p.tecnologias || []).some((t) => t.toLowerCase().includes(arg))
                      )
                    : lista;

                if (filtrados.length === 0) {
                    appendLinesAnimated([{ text: `Nenhum projeto encontrado para '${arg}'.`, variant: "term-line-muted" }]);
                    return;
                }
                const out = [{ text: `Projetos (${filtrados.length}):`, variant: "term-line-accent" }];
                filtrados.forEach((p, idx) => {
                    out.push({ text: `  ${idx + 1}. ${p.titulo} [${(p.tecnologias || []).join(", ")}]` });
                });
                appendLinesAnimated(out);
                return;
            }

            if (cmd === "jornada") {
                const marcos = portfolioData.jornada || [];
                const out = [{ text: "Camadas da Jornada Técnica:", variant: "term-line-accent" }];
                marcos.forEach((m) => {
                    out.push({ text: `  [${m.camada}] ${m.periodo} — ${m.titulo} (${m.organizacao})` });
                });
                appendLinesAnimated(out);
                return;
            }

            if (cmd === "contato") {
                const p = portfolioData.perfil || {};
                appendLinesAnimated([
                    { text: "Canais de contato:", variant: "term-line-accent" },
                    { text: `  E-mail:   ${p.email || "salvadorvittor4@gmail.com"}` },
                    { text: `  GitHub:   ${p.github || "https://github.com/Vyxoox"}` },
                    { text: `  LinkedIn: ${p.linkedin || "https://www.linkedin.com/in/vittorsalvador"}` },
                ]);
                return;
            }

            if (cmd === "theme") {
                const novo = typeof window.__togglePortfolioTheme === "function"
                    ? window.__togglePortfolioTheme()
                    : "dark";
                appendLinesAnimated([{ text: `Tema alterado para: ${novo.toUpperCase()}`, variant: "term-line-accent" }]);
                return;
            }

            if (cmd === "motion") {
                const novo = typeof window.__togglePortfolioMotion === "function"
                    ? window.__togglePortfolioMotion()
                    : "on";
                appendLinesAnimated([{ text: `Animações: ${novo === "reduced" ? "REDUZIDO" : "ATIVAS"}`, variant: "term-line-accent" }]);
                return;
            }

            appendLinesAnimated([{ text: `Comando não reconhecido: '${trimmed}'. Digite 'help'.`, variant: "term-line-muted" }]);
        }

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            executarComando(input.value);
            input.value = "";
        });

        input.addEventListener("keydown", (event) => {
            if (event.key === "ArrowUp" && historico.length > 0) {
                event.preventDefault();
                cursorHistorico = Math.max(0, cursorHistorico - 1);
                input.value = historico[cursorHistorico] || "";
            } else if (event.key === "ArrowDown" && historico.length > 0) {
                event.preventDefault();
                cursorHistorico = Math.min(historico.length, cursorHistorico + 1);
                input.value = historico[cursorHistorico] || "";
            }
        });

        chips.forEach((chip) => {
            chip.addEventListener("click", () => {
                const cmd = chip.dataset.cmd || "";
                executarComando(cmd);
                input.focus();
            });
        });
    }

    /* ======================================================================
       5. Comparador Antes x Depois (#estudo-de-caso)
       ====================================================================== */
    function initCaseStudySwitcher() {
        const container = document.getElementById("case-comparison");
        const buttons = document.querySelectorAll(".switch-btn[data-case-view]");
        if (!container || buttons.length === 0) return;

        buttons.forEach((btn) => {
            btn.addEventListener("click", () => {
                const view = btn.dataset.caseView || "compare";
                container.setAttribute("data-view", view);

                buttons.forEach((b) => {
                    const isActive = b === btn;
                    b.classList.toggle("active", isActive);
                    b.setAttribute("aria-pressed", isActive ? "true" : "false");
                });
            });
        });
    }

    /* ======================================================================
       6. Botões de Copiar (Credenciais & E-mail)
       ====================================================================== */
    function initCopyButtons() {
        const copyButtons = document.querySelectorAll(".copy-btn[data-copy]");
        copyButtons.forEach((btn) => {
            btn.addEventListener("click", async () => {
                const value = btn.dataset.copy || "";
                if (!value) return;

                const originalText = btn.textContent;
                let ok = false;

                if (navigator.clipboard && navigator.clipboard.writeText) {
                    try {
                        await navigator.clipboard.writeText(value);
                        ok = true;
                    } catch (err) {
                        ok = false;
                    }
                }

                if (!ok) {
                    const helper = document.createElement("textarea");
                    helper.value = value;
                    helper.style.position = "fixed";
                    helper.style.opacity = "0";
                    document.body.appendChild(helper);
                    helper.select();
                    try {
                        ok = document.execCommand("copy");
                    } catch (err) {
                        ok = false;
                    }
                    document.body.removeChild(helper);
                }

                btn.textContent = ok ? "Copiado!" : "Erro";
                btn.classList.toggle("copied", ok);
                window.setTimeout(() => {
                    btn.textContent = originalText;
                    btn.classList.remove("copied");
                }, 1600);
            });
        });
    }

    /* ======================================================================
       7. Filtros de Projetos por Tecnologia
       ====================================================================== */
    function initProjectFilters() {
        const filterButtons = Array.from(document.querySelectorAll(".filter-btn[data-filter]"));
        const tagButtons = Array.from(document.querySelectorAll(".tag-filter[data-filter-tag]"));
        const cards = Array.from(document.querySelectorAll(".project-card"));
        const counter = document.getElementById("projects-count");
        if (filterButtons.length === 0 || cards.length === 0) return;

        function aplicarFiltro(filtro) {
            const target = (filtro || "todos").toLowerCase();
            let visiveis = 0;

            cards.forEach((card) => {
                const techs = (card.dataset.techs || "")
                    .split(",")
                    .map((t) => t.trim().toLowerCase())
                    .filter(Boolean);

                const matches = target === "todos" || techs.includes(target);
                card.classList.toggle("is-hidden", !matches);
                if (matches) visiveis += 1;
            });

            filterButtons.forEach((btn) => {
                const isActive = (btn.dataset.filter || "").toLowerCase() === target;
                btn.classList.toggle("active", isActive);
                btn.setAttribute("aria-pressed", isActive ? "true" : "false");
            });

            if (counter) {
                counter.textContent = `Exibindo ${visiveis} de ${cards.length} projetos`;
            }
        }

        filterButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                aplicarFiltro(btn.dataset.filter || "todos");
            });
        });

        tagButtons.forEach((tagBtn) => {
            tagBtn.addEventListener("click", () => {
                const tag = tagBtn.dataset.filterTag || "todos";
                const matchingBtn = filterButtons.find(
                    (b) => (b.dataset.filter || "").toLowerCase() === tag.toLowerCase()
                );
                aplicarFiltro(matchingBtn ? matchingBtn.dataset.filter : tag);
            });
        });

        window.__filterPortfolioProjects = aplicarFiltro;
    }

    /* ======================================================================
       8. Paleta de Comandos (Ctrl+K / Cmd+K)
       ====================================================================== */
    function initCommandPalette() {
        const modal = document.getElementById("cmd-palette");
        const openBtn = document.getElementById("cmd-open-btn");
        const searchInput = document.getElementById("cmd-search");
        const listEl = document.getElementById("cmd-list");
        if (!modal || !searchInput || !listEl) return;

        const email = (portfolioData.perfil && portfolioData.perfil.email) || "salvadorvittor4@gmail.com";
        const demoUrl = (portfolioData.nexus && portfolioData.nexus.demo_url) || "https://nexus-ops-a8fr.onrender.com/";

        const actions = [
            {
                label: "Ir para Início (Bento Grid)",
                hint: "#inicio",
                run: () => navegarPara("#inicio"),
            },
            {
                label: "Ir para Estudo de Caso (Antes × Depois)",
                hint: "#estudo-de-caso",
                run: () => navegarPara("#estudo-de-caso"),
            },
            {
                label: "Ir para Linha do Tempo Interativa",
                hint: "#jornada",
                run: () => navegarPara("#jornada"),
            },
            {
                label: "Filtrar projetos Python",
                hint: "Filtro",
                run: () => {
                    if (typeof window.__filterPortfolioProjects === "function") {
                        window.__filterPortfolioProjects("Python");
                    }
                    navegarPara("#projetos");
                },
            },
            {
                label: "Mostrar todos os projetos",
                hint: "Filtro",
                run: () => {
                    if (typeof window.__filterPortfolioProjects === "function") {
                        window.__filterPortfolioProjects("todos");
                    }
                    navegarPara("#projetos");
                },
            },
            {
                label: "Alternar tema Dark / Light",
                hint: "Tema",
                run: () => {
                    if (typeof window.__togglePortfolioTheme === "function") {
                        window.__togglePortfolioTheme();
                    }
                },
            },
            {
                label: "Alternar animações (On / Reduzido)",
                hint: "Motion",
                run: () => {
                    if (typeof window.__togglePortfolioMotion === "function") {
                        window.__togglePortfolioMotion();
                    }
                },
            },
            {
                label: "Abrir Nexus Ops ao vivo (Render)",
                hint: "Nova aba",
                run: () => window.open(demoUrl, "_blank", "noopener,noreferrer"),
            },
            {
                label: `Copiar e-mail (${email})`,
                hint: "Área de transf.",
                run: () => {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(email).catch(() => {});
                    }
                    navegarPara("#contato");
                },
            },
        ];

        function navegarPara(seletor) {
            const target = document.querySelector(seletor);
            if (target) target.scrollIntoView({ behavior: isMotionReduced() ? "auto" : "smooth" });
        }

        function renderLista(query = "") {
            const termo = query.trim().toLowerCase();
            listEl.textContent = "";

            const filtradas = actions.filter(
                (a) =>
                    a.label.toLowerCase().includes(termo) ||
                    a.hint.toLowerCase().includes(termo)
            );

            if (filtradas.length === 0) {
                const empty = document.createElement("li");
                empty.className = "term-line-muted";
                empty.style.padding = "0.75rem";
                empty.textContent = "Nenhum comando encontrado.";
                listEl.appendChild(empty);
                return;
            }

            filtradas.forEach((item) => {
                const li = document.createElement("li");
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "cmd-item-btn";

                const spanLabel = document.createElement("span");
                spanLabel.textContent = item.label;
                const spanHint = document.createElement("span");
                spanHint.className = "cmd-item-hint";
                spanHint.textContent = item.hint;

                btn.appendChild(spanLabel);
                btn.appendChild(spanHint);
                btn.addEventListener("click", () => {
                    fecharModal();
                    item.run();
                });

                li.appendChild(btn);
                listEl.appendChild(li);
            });
        }

        function abrirModal() {
            modal.hidden = false;
            searchInput.value = "";
            renderLista("");
            window.setTimeout(() => searchInput.focus(), 10);
        }

        function fecharModal() {
            modal.hidden = true;
        }

        if (openBtn) {
            openBtn.addEventListener("click", abrirModal);
        }

        modal.querySelectorAll("[data-cmd-close='true']").forEach((el) => {
            el.addEventListener("click", fecharModal);
        });

        searchInput.addEventListener("input", () => renderLista(searchInput.value));

        document.addEventListener("keydown", (event) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
                event.preventDefault();
                if (modal.hidden) abrirModal();
                else fecharModal();
            } else if (event.key === "Escape" && !modal.hidden) {
                fecharModal();
            }
        });
    }

    /* ======================================================================
       9. Validação de Formulário de Contato (RN02)
       ====================================================================== */
    function initContactForm() {
        const form = document.getElementById("contact-form");
        const feedback = document.getElementById("form-feedback");
        if (!form || !feedback) return;

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        form.addEventListener("submit", async (event) => {
            const nomeInput = document.getElementById("nome");
            const emailInput = document.getElementById("email");
            const msgInput = document.getElementById("mensagem");
            const keyInput = form.querySelector("input[name='access_key']");

            const nome = (nomeInput ? nomeInput.value : "").trim();
            const email = (emailInput ? emailInput.value : "").trim();
            const mensagem = (msgInput ? msgInput.value : "").trim();
            const accessKey = (keyInput ? keyInput.value : "").trim();

            feedback.classList.remove("is-error", "is-success");

            if (nome.length < 2) {
                event.preventDefault();
                feedback.classList.add("is-error");
                feedback.textContent = "Por favor, informe seu nome completo ou como devo te chamar.";
                if (nomeInput) nomeInput.focus();
                return;
            }

            if (!emailRegex.test(email)) {
                event.preventDefault();
                feedback.classList.add("is-error");
                feedback.textContent = "Informe um endereço de e-mail válido (ex.: nome@dominio.com).";
                if (emailInput) emailInput.focus();
                return;
            }

            if (mensagem.length < 10) {
                event.preventDefault();
                feedback.classList.add("is-error");
                feedback.textContent = "A mensagem precisa ter pelo menos 10 caracteres.";
                if (msgInput) msgInput.focus();
                return;
            }

            event.preventDefault();

            if (!accessKey || accessKey === "SUA_CHAVE_AQUI") {
                const emailDestino =
                    (portfolioData.perfil && portfolioData.perfil.email) || "salvadorvittor4@gmail.com";
                feedback.classList.add("is-error");
                feedback.textContent = `Envio automático ainda não ativado neste ambiente. Use o e-mail direto: ${emailDestino}`;
                return;
            }

            feedback.textContent = "Enviando mensagem...";
            try {
                const response = await fetch(form.action, {
                    method: "POST",
                    body: new FormData(form),
                    headers: { Accept: "application/json" },
                });
                const result = await response.json();
                if (response.ok && result.success) {
                    feedback.classList.add("is-success");
                    feedback.textContent = "Mensagem enviada com sucesso! Obrigado pelo contato.";
                    form.reset();
                } else {
                    feedback.classList.add("is-error");
                    feedback.textContent = "Não foi possível enviar agora. Tente pelo e-mail direto.";
                }
            } catch (err) {
                feedback.classList.add("is-error");
                feedback.textContent = "Falha de conexão ao enviar. Utilize o e-mail direto ao lado.";
            }
        });
    }
});
