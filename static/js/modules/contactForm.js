// contactForm.js — Validação local (RN02) e envio assíncrono do formulário de contato.

const MIN_NAME_LENGTH = 2;
const MIN_MESSAGE_LENGTH = 10;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PLACEHOLDER_ACCESS_KEY = "SUA_CHAVE_AQUI";

export function validateContactFields({
    name = "",
    email = "",
    message = "",
    accessKey = "",
    fallbackEmail = "",
}) {
    if (name.trim().length < MIN_NAME_LENGTH) {
        return {
            valid: false,
            field: "name",
            error: "Por favor, informe seu nome completo ou como devo te chamar.",
        };
    }

    if (!EMAIL_PATTERN.test(email.trim())) {
        return {
            valid: false,
            field: "email",
            error: "Informe um endereço de e-mail válido (ex.: nome@dominio.com).",
        };
    }

    if (message.trim().length < MIN_MESSAGE_LENGTH) {
        return {
            valid: false,
            field: "message",
            error: "A mensagem precisa ter pelo menos 10 caracteres.",
        };
    }

    const trimmedKey = accessKey.trim();
    if (!trimmedKey || trimmedKey === PLACEHOLDER_ACCESS_KEY) {
        const contactHint = fallbackEmail ? ` Use o e-mail direto: ${fallbackEmail}` : "";
        return {
            valid: false,
            field: "accessKey",
            error: `Envio automático ainda não ativado neste ambiente.${contactHint}`,
        };
    }

    return { valid: true };
}

export function initContactForm(portfolioData) {
    const form = document.getElementById("contact-form");
    const feedback = document.getElementById("form-feedback");
    if (!form || !feedback) return;

    const fieldElements = {
        name: document.getElementById("nome"),
        email: document.getElementById("email"),
        message: document.getElementById("mensagem"),
        accessKey: form.querySelector("input[name='access_key']"),
        submitButton: form.querySelector("button[type='submit']"),
    };

    const fallbackEmail = portfolioData.perfil?.email || "";

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const validation = validateContactFields({
            name: fieldElements.name?.value || "",
            email: fieldElements.email?.value || "",
            message: fieldElements.message?.value || "",
            accessKey: fieldElements.accessKey?.value || "",
            fallbackEmail,
        });

        if (!validation.valid) {
            setFeedback(feedback, validation.error, "error");
            fieldElements[validation.field]?.focus?.();
            return;
        }

        await submitContactForm(form, feedback, fieldElements.submitButton);
    });
}

function setFeedback(feedbackEl, message, status = "") {
    feedbackEl.classList.remove("is-error", "is-success");
    if (status === "error") feedbackEl.classList.add("is-error");
    if (status === "success") feedbackEl.classList.add("is-success");
    feedbackEl.textContent = message;
}

async function submitContactForm(form, feedbackEl, submitButton) {
    setFeedback(feedbackEl, "Enviando mensagem...");
    if (submitButton) submitButton.disabled = true;

    try {
        const response = await fetch(form.action, {
            method: "POST",
            body: new FormData(form),
            headers: { Accept: "application/json" },
        });
        const result = await response.json();

        if (response.ok && result.success) {
            setFeedback(feedbackEl, "Mensagem enviada com sucesso! Obrigado pelo contato.", "success");
            form.reset();
        } else {
            setFeedback(feedbackEl, "Não foi possível enviar agora. Tente pelo e-mail direto.", "error");
        }
    } catch (error) {
        setFeedback(feedbackEl, "Falha de conexão ao enviar. Utilize o e-mail direto ao lado.", "error");
    } finally {
        if (submitButton) submitButton.disabled = false;
    }
}
