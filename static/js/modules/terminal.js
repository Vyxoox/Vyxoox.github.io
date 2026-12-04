// terminal.js — Renderização e animações do terminal interativo (XSS-safe via textContent).

import { executeTerminalCommand, parseTerminalCommand } from "./terminalCommands.js";

const BOOT_START_DELAY_MS = 420;
const BOOT_CHAR_DELAY_MS = 26;
const BOOT_LINE_PAUSE_MS = 200;
const BOOT_CURSOR_IDLE_MS = 1400;
const SINGLE_LINE_START_DELAY_MS = 20;
const SINGLE_LINE_CHAR_DELAY_MS = 8;
const SINGLE_LINE_CURSOR_IDLE_MS = 700;
const STREAM_LINE_DELAY_MS = 45;
const STREAM_CURSOR_IDLE_MS = 500;

export function initTerminal({ portfolioData, theme, motion }) {
    const output = document.getElementById("terminal-output");
    const form = document.getElementById("terminal-form");
    const input = document.getElementById("terminal-input");
    const chips = document.querySelectorAll(".term-chip");
    if (!output || !form || !input) return;

    const history = [];
    let historyCursor = -1;
    let bootCancelled = false;
    let bootTimer = null;
    let cmdTimer = null;
    let cursorIdleTimer = null;

    const bootLine1 = output.getAttribute("data-boot-first") || "";
    const bootLine2 = output.getAttribute("data-boot-second") || "";

    const clearPendingTimers = () => {
        if (cmdTimer) {
            window.clearTimeout(cmdTimer);
            cmdTimer = null;
        }
        if (cursorIdleTimer) {
            window.clearTimeout(cursorIdleTimer);
            cursorIdleTimer = null;
        }
        removeCursors(output);
    };

    const scheduleIdleCursorRemoval = (cursor, delayMs) => {
        cursorIdleTimer = window.setTimeout(() => {
            if (cursor.parentNode) cursor.remove();
        }, delayMs);
    };

    const startBootTypewriter = () => {
        if (motion.isReduced() || !bootLine1 || !bootLine2) return;

        output.textContent = "";
        const cursor = createCursorElement();
        const firstLine = createAnimatedLine(output, "term-line-muted", cursor);
        const secondLine = createAnimatedLine(output, "term-line-accent");

        let stage = 1;
        let charIndex = 0;

        const tickBoot = () => {
            if (bootCancelled) return;

            if (stage === 1) {
                if (charIndex < bootLine1.length) {
                    firstLine.textNode.textContent += bootLine1.charAt(charIndex);
                    charIndex += 1;
                    bootTimer = window.setTimeout(tickBoot, BOOT_CHAR_DELAY_MS);
                    return;
                }
                stage = 2;
                charIndex = 0;
                secondLine.element.appendChild(cursor);
                bootTimer = window.setTimeout(tickBoot, BOOT_LINE_PAUSE_MS);
                return;
            }

            if (charIndex < bootLine2.length) {
                secondLine.textNode.textContent += bootLine2.charAt(charIndex);
                charIndex += 1;
                bootTimer = window.setTimeout(tickBoot, BOOT_CHAR_DELAY_MS);
            } else {
                scheduleIdleCursorRemoval(cursor, BOOT_CURSOR_IDLE_MS);
            }
        };

        bootTimer = window.setTimeout(tickBoot, BOOT_START_DELAY_MS);
    };

    const finishBootIfActive = (command) => {
        if (bootCancelled) return;
        bootCancelled = true;
        if (bootTimer) {
            window.clearTimeout(bootTimer);
            bootTimer = null;
        }
        clearPendingTimers();

        if (command !== "clear" && command !== "cls" && bootLine1 && bootLine2) {
            const lines = output.querySelectorAll(".term-line");
            if (lines[0]) lines[0].textContent = bootLine1;
            if (lines[1]) lines[1].textContent = bootLine2;
        }
    };

    const renderSingleAnimatedLine = (item) => {
        const cursor = createCursorElement();
        const { textNode } = createAnimatedLine(output, item.variant || "", cursor);
        const fullText = item.text || "";
        let charIndex = 0;

        const tickCharacter = () => {
            if (charIndex < fullText.length) {
                textNode.textContent += fullText.charAt(charIndex);
                charIndex += 1;
                output.scrollTop = output.scrollHeight;
                cmdTimer = window.setTimeout(tickCharacter, SINGLE_LINE_CHAR_DELAY_MS);
            } else {
                scheduleIdleCursorRemoval(cursor, SINGLE_LINE_CURSOR_IDLE_MS);
            }
        };

        cmdTimer = window.setTimeout(tickCharacter, SINGLE_LINE_START_DELAY_MS);
    };

    const renderStreamedLines = (lines) => {
        let lineIndex = 0;

        const streamNextLine = () => {
            if (lineIndex >= lines.length) {
                cursorIdleTimer = window.setTimeout(
                    () => removeCursors(output),
                    STREAM_CURSOR_IDLE_MS
                );
                return;
            }

            removeCursors(output);
            const item = lines[lineIndex];
            const lineElement = appendTerminalLine(output, item.text, item.variant || "");
            lineElement.appendChild(createCursorElement());
            output.scrollTop = output.scrollHeight;
            lineIndex += 1;
            cmdTimer = window.setTimeout(streamNextLine, STREAM_LINE_DELAY_MS);
        };

        streamNextLine();
    };

    const appendLinesAnimated = (lines) => {
        clearPendingTimers();
        if (!Array.isArray(lines) || lines.length === 0) return;

        if (motion.isReduced()) {
            lines.forEach((item) => appendTerminalLine(output, item.text, item.variant || ""));
            return;
        }

        if (lines.length === 1) {
            renderSingleAnimatedLine(lines[0]);
            return;
        }

        renderStreamedLines(lines);
    };

    const runCommand = (rawCommand) => {
        const parsed = parseTerminalCommand(rawCommand);
        if (!parsed.trimmed) return;

        finishBootIfActive(parsed.command);
        clearPendingTimers();

        history.push(parsed.trimmed);
        historyCursor = history.length;

        appendTerminalLine(output, `$ ${parsed.trimmed}`, "term-line-cmd");

        const result = executeTerminalCommand(rawCommand, {
            portfolioData,
            onToggleTheme: theme.toggle,
            onToggleMotion: motion.toggle,
        });

        if (result.action === "clear") {
            output.textContent = "";
        }
        appendLinesAnimated(result.lines);
    };

    startBootTypewriter();

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        runCommand(input.value);
        input.value = "";
    });

    input.addEventListener("keydown", (event) => {
        if (history.length === 0) return;

        if (event.key === "ArrowUp") {
            event.preventDefault();
            historyCursor = Math.max(0, historyCursor - 1);
            input.value = history[historyCursor] || "";
        } else if (event.key === "ArrowDown") {
            event.preventDefault();
            historyCursor = Math.min(history.length, historyCursor + 1);
            input.value = history[historyCursor] || "";
        }
    });

    chips.forEach((chip) => {
        chip.addEventListener("click", () => {
            runCommand(chip.dataset.cmd || "");
            input.focus();
        });
    });
}

function createCursorElement() {
    const cursor = document.createElement("span");
    cursor.className = "term-cursor";
    cursor.setAttribute("aria-hidden", "true");
    return cursor;
}

function removeCursors(output) {
    output.querySelectorAll(".term-cursor").forEach((element) => element.remove());
}

function createAnimatedLine(output, variant, cursor = null) {
    const element = document.createElement("div");
    element.className = variant ? `term-line ${variant}` : "term-line";
    const textNode = document.createTextNode("");
    element.appendChild(textNode);
    if (cursor) {
        element.appendChild(cursor);
    }
    output.appendChild(element);
    return { element, textNode };
}

function appendTerminalLine(output, text, variant = "") {
    const line = document.createElement("div");
    line.className = variant ? `term-line ${variant}` : "term-line";
    line.textContent = text;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
    return line;
}
