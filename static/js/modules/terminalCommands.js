// terminalCommands.js — Parser e handlers puros dos comandos do terminal interativo.

const HELP_LINES = [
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
];

const COMMAND_HANDLERS = {
    clear: handleClearCommand,
    cls: handleClearCommand,
    help: handleHelpCommand,
    "?": handleHelpCommand,
    whoami: handleWhoamiCommand,
    stack: handleStackCommand,
    nexus: handleNexusCommand,
    projetos: handleProjectsCommand,
    jornada: handleJourneyCommand,
    contato: handleContactCommand,
    theme: handleThemeCommand,
    motion: handleMotionCommand,
};

export function parseTerminalCommand(rawCommand = "") {
    const trimmed = rawCommand.trim();
    if (!trimmed) {
        return { command: "", argument: "", trimmed: "" };
    }

    const parts = trimmed.split(/\s+/);
    return {
        command: parts[0].toLowerCase(),
        argument: parts.slice(1).join(" ").toLowerCase(),
        trimmed,
    };
}

export function executeTerminalCommand(rawCommand, context = {}) {
    const parsed = parseTerminalCommand(rawCommand);
    if (!parsed.trimmed) {
        return { action: "noop", lines: [] };
    }

    const handler = COMMAND_HANDLERS[parsed.command];
    if (!handler) {
        return {
            action: "output",
            lines: [
                {
                    text: `Comando não reconhecido: '${parsed.trimmed}'. Digite 'help'.`,
                    variant: "term-line-muted",
                },
            ],
        };
    }

    return handler(parsed.argument, context);
}

function handleClearCommand() {
    return {
        action: "clear",
        lines: [
            {
                text: "Terminal limpo. Digite 'help' para listar comandos.",
                variant: "term-line-muted",
            },
        ],
    };
}

function handleHelpCommand() {
    return { action: "output", lines: HELP_LINES };
}

function handleWhoamiCommand(_argument, { portfolioData = {} }) {
    const profile = portfolioData.perfil || {};
    return {
        action: "output",
        lines: [
            {
                text: `${profile.nome || "Não informado"} (${profile.handle || "@portfolio"})`,
                variant: "term-line-accent",
            },
            { text: profile.titulo || "Não informado" },
            { text: `Local: ${profile.localizacao || "Não informado"}` },
            { text: `Status: ${profile.disponibilidade || "Não informado"}` },
        ],
    };
}

function handleStackCommand(_argument, { portfolioData = {} }) {
    const groups = portfolioData.habilidades || [];
    if (groups.length === 0) {
        return {
            action: "output",
            lines: [{ text: "Stack não carregada.", variant: "term-line-muted" }],
        };
    }

    const lines = [];
    groups.forEach((group) => {
        lines.push({ text: `[${group.grupo}]`, variant: "term-line-accent" });
        lines.push({ text: `  ${(group.itens || []).join(" · ")}` });
    });

    return { action: "output", lines };
}

function handleNexusCommand(_argument, { portfolioData = {} }) {
    const nexus = portfolioData.nexus || {};
    const lines = [
        {
            text: "Nexus Ops — Plataforma Corporativa (Python/Flask/Whoosh)",
            variant: "term-line-accent",
        },
        { text: `Demo ao vivo: ${nexus.demo_url || "Não informado"}` },
        { text: `Repositório:  ${nexus.repo_url || "Não informado"}` },
    ];

    if (Array.isArray(nexus.credenciais) && nexus.credenciais.length > 0) {
        const summary = nexus.credenciais
            .map((cred) => `${cred.usuario} (${cred.perfil})`)
            .join(", ");
        lines.push({ text: `Perfis demo:  ${summary}` });
    }

    return { action: "output", lines };
}

function handleProjectsCommand(argument, { portfolioData = {} }) {
    const projects = portfolioData.projetos || [];
    const filtered = argument
        ? projects.filter((project) =>
              (project.tecnologias || []).some((tech) =>
                  tech.toLowerCase().includes(argument)
              )
          )
        : projects;

    if (filtered.length === 0) {
        return {
            action: "output",
            lines: [
                {
                    text: `Nenhum projeto encontrado para '${argument}'.`,
                    variant: "term-line-muted",
                },
            ],
        };
    }

    const lines = [{ text: `Projetos (${filtered.length}):`, variant: "term-line-accent" }];
    filtered.forEach((project, index) => {
        lines.push({
            text: `  ${index + 1}. ${project.titulo} [${(project.tecnologias || []).join(", ")}]`,
        });
    });

    return { action: "output", lines };
}

function handleJourneyCommand(_argument, { portfolioData = {} }) {
    const steps = portfolioData.jornada || [];
    const lines = [{ text: "Camadas da Jornada Técnica:", variant: "term-line-accent" }];

    steps.forEach((step) => {
        lines.push({
            text: `  [${step.camada}] ${step.periodo} — ${step.titulo} (${step.organizacao})`,
        });
    });

    return { action: "output", lines };
}

function handleContactCommand(_argument, { portfolioData = {} }) {
    const profile = portfolioData.perfil || {};
    return {
        action: "output",
        lines: [
            { text: "Canais de contato:", variant: "term-line-accent" },
            { text: `  E-mail:   ${profile.email || "Não informado"}` },
            { text: `  GitHub:   ${profile.github || "Não informado"}` },
            { text: `  LinkedIn: ${profile.linkedin || "Não informado"}` },
        ],
    };
}

function handleThemeCommand(_argument, { onToggleTheme }) {
    const nextTheme = typeof onToggleTheme === "function" ? onToggleTheme() : "dark";
    return {
        action: "output",
        lines: [{ text: `Tema alterado para: ${nextTheme.toUpperCase()}`, variant: "term-line-accent" }],
    };
}

function handleMotionCommand(_argument, { onToggleMotion }) {
    const nextMotion = typeof onToggleMotion === "function" ? onToggleMotion() : "on";
    const statusLabel = nextMotion === "reduced" ? "REDUZIDO" : "ATIVAS";
    return {
        action: "output",
        lines: [{ text: `Animações: ${statusLabel}`, variant: "term-line-accent" }],
    };
}
