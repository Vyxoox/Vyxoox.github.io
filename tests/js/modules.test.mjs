import assert from "node:assert/strict";
import test from "node:test";

import { filterPaletteActions } from "../../static/js/modules/commandPalette.js";
import { validateContactFields } from "../../static/js/modules/contactForm.js";
import {
    matchesTechnologyFilter,
    parseCardTechnologies,
} from "../../static/js/modules/projectFilters.js";
import {
    executeTerminalCommand,
    parseTerminalCommand,
} from "../../static/js/modules/terminalCommands.js";

const SAMPLE_PORTFOLIO = {
    perfil: {
        nome: "Ada Lovelace",
        handle: "@ada",
        titulo: "Engenheira de Software",
        localizacao: "Londres",
        disponibilidade: "Disponível",
        email: "ada@exemplo.com",
        github: "https://github.com/ada",
        linkedin: "https://linkedin.com/in/ada",
    },
    habilidades: [{ grupo: "Back-end", itens: ["Python", "Flask"] }],
    projetos: [
        { titulo: "Engine Analítica", tecnologias: ["Python", "Pytest"] },
        { titulo: "Painel Web", tecnologias: ["JavaScript", "CSS3"] },
    ],
    jornada: [
        {
            camada: "01",
            periodo: "2025",
            titulo: "Fundação",
            organizacao: "Lab",
        },
    ],
    nexus: {
        demo_url: "https://demo.exemplo.com",
        repo_url: "https://github.com/ada/nexus",
        credenciais: [{ usuario: "admin", perfil: "DIRETORIA" }],
    },
};

test("parseTerminalCommand separa comando e argumentos em minúsculas", () => {
    assert.deepEqual(parseTerminalCommand("  PROJETOS   Python  Flask "), {
        command: "projetos",
        argument: "python flask",
        trimmed: "PROJETOS   Python  Flask",
    });

    assert.deepEqual(parseTerminalCommand("   "), {
        command: "",
        argument: "",
        trimmed: "",
    });
});

test("executeTerminalCommand executa todos os comandos suportados e aliases", () => {
    let toggledTheme = false;
    let toggledMotion = false;
    const context = {
        portfolioData: SAMPLE_PORTFOLIO,
        onToggleTheme: () => {
            toggledTheme = true;
            return "light";
        },
        onToggleMotion: () => {
            toggledMotion = true;
            return "reduced";
        },
    };

    assert.equal(executeTerminalCommand("   ", context).action, "noop");
    assert.equal(executeTerminalCommand("cls", context).action, "clear");
    assert.ok(executeTerminalCommand("?", context).lines.length > 5);
    assert.match(executeTerminalCommand("whoami", context).lines[0].text, /Ada Lovelace/);
    assert.match(executeTerminalCommand("stack", context).lines[0].text, /\[Back-end\]/);
    assert.match(executeTerminalCommand("nexus", context).lines[3].text, /admin \(DIRETORIA\)/);
    assert.match(executeTerminalCommand("jornada", context).lines[1].text, /Fundação/);
    assert.match(executeTerminalCommand("contato", context).lines[1].text, /ada@exemplo\.com/);

    const themeResult = executeTerminalCommand("theme", context);
    assert.equal(toggledTheme, true);
    assert.match(themeResult.lines[0].text, /LIGHT/);

    const motionResult = executeTerminalCommand("motion", context);
    assert.equal(toggledMotion, true);
    assert.match(motionResult.lines[0].text, /REDUZIDO/);

    const unknownResult = executeTerminalCommand("inexistente", context);
    assert.match(unknownResult.lines[0].text, /Comando não reconhecido/);
});

test("executeTerminalCommand filtra projetos por tecnologia", () => {
    const context = { portfolioData: SAMPLE_PORTFOLIO };

    const pythonProjects = executeTerminalCommand("projetos python", context);
    assert.equal(pythonProjects.lines.length, 2);
    assert.match(pythonProjects.lines[1].text, /Engine Analítica/);

    const missingProjects = executeTerminalCommand("projetos rust", context);
    assert.match(missingProjects.lines[0].text, /Nenhum projeto encontrado para 'rust'/);
});

test("parseCardTechnologies e matchesTechnologyFilter normalizam tags e filtro", () => {
    const techs = parseCardTechnologies(" Python , Flask, , SQLAlchemy ");
    assert.deepEqual(techs, ["python", "flask", "sqlalchemy"]);

    assert.equal(matchesTechnologyFilter(techs, "todos"), true);
    assert.equal(matchesTechnologyFilter(techs, "PYTHON"), true);
    assert.equal(matchesTechnologyFilter(techs, "Docker"), false);
});

test("filterPaletteActions busca por label e hint sem diferenciar maiúsculas", () => {
    const actions = [
        { label: "Ir para Início", hint: "#inicio" },
        { label: "Filtrar projetos Python", hint: "Filtro" },
        { label: "Alternar tema Dark / Light", hint: "Tema" },
    ];

    assert.equal(filterPaletteActions(actions, "").length, 3);
    assert.equal(filterPaletteActions(actions, "filtro").length, 1);
    assert.equal(filterPaletteActions(actions, "DARK").length, 1);
    assert.equal(filterPaletteActions(actions, "inexistente").length, 0);
});

test("validateContactFields valida nome, e-mail, mensagem e chave de acesso", () => {
    assert.deepEqual(
        validateContactFields({
            name: "A",
            email: "ada@exemplo.com",
            message: "Mensagem suficientemente longa",
            accessKey: "chave-real",
        }).field,
        "name"
    );

    assert.equal(
        validateContactFields({
            name: "Ada",
            email: "email-invalido",
            message: "Mensagem suficientemente longa",
            accessKey: "chave-real",
        }).field,
        "email"
    );

    assert.equal(
        validateContactFields({
            name: "Ada",
            email: "ada@exemplo.com",
            message: "Curta",
            accessKey: "chave-real",
        }).field,
        "message"
    );

    const placeholderKeyResult = validateContactFields({
        name: "Ada",
        email: "ada@exemplo.com",
        message: "Mensagem suficientemente longa",
        accessKey: "SUA_CHAVE_AQUI",
        fallbackEmail: "ada@exemplo.com",
    });
    assert.equal(placeholderKeyResult.valid, false);
    assert.equal(placeholderKeyResult.field, "accessKey");
    assert.match(placeholderKeyResult.error, /ada@exemplo\.com/);

    assert.deepEqual(
        validateContactFields({
            name: "Ada Lovelace",
            email: "ada@exemplo.com",
            message: "Gostaria de conversar sobre uma vaga.",
            accessKey: "chave-valida-123",
        }),
        { valid: true }
    );
});
