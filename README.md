# Portfólio & Dashboard de Projetos — Vittor Salvador (`@Vyxoox`)

[![Deploy Portfolio no GitHub Pages](https://github.com/Vyxoox/Vyxoox.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/Vyxoox/Vyxoox.github.io/actions/workflows/deploy.yml)

**Acesse online:** **[https://vyxoox.github.io/](https://vyxoox.github.io/)**

Gerador de site estático (SSG) customizado em **Python + Jinja2**, com camada de dados desacoplada em JSON, validação automatizada com **Pytest**, esteira de **CI/CD no GitHub Actions** para **GitHub Pages** e suporte nativo para deploy na **Vercel**.

---

## Destaques do Projeto

- **Motor SSG em Python (`build.py`)**: lê `data/portfolio.json`, extrai telemetria real do build e gera o bundle estático pronto em `dist/`.
- **Bento Grid & Identidade Visual Autoral**: tema escuro (`#100b00`, `#240434`, `#8200b1`, `#d80032`, `#f2f4f3`) e tema claro com persistência sem *flash* (RN03) e alternador de animações (`data-motion`).
- **Terminal Interativo & Paleta de Comandos (`Ctrl+K`)**: comandos executáveis no navegador (`help`, `whoami`, `stack`, `nexus`, `projetos`, `jornada`, `theme`, `motion`, `clear`).
- **Estudo de Caso Antes × Depois (Nexus Ops)**: comparação interativa da evolução do sistema departamental no setor público para a plataforma open source sanitizada em nuvem.
- **Linha do Tempo com Profundidade**: fundo reativo que acompanha os 5 marcos da jornada técnica.
- **Testes de Governança (`pytest`)**: validam schema, integridade de projetos privados (RN01), tecnologias obrigatórias e compilação completa em diretório temporário.

---

## Estrutura de Diretórios

```text
.
├── .github/workflows/deploy.yml   # Pipeline CI/CD (Pytest + Build + GitHub Pages)
├── data/portfolio.json            # Fonte única da verdade (dados do portfólio)
├── static/                        # CSS, JS Vanilla e favicon SVG
├── templates/index.html.j2        # Template principal em Jinja2
├── tests/test_build.py            # Testes automatizados de dados, regras e build
├── build.py                       # Motor SSG em Python
├── pytest.ini                     # Configuração do Pytest
├── requirements.txt               # Dependências (jinja2, pytest)
└── vercel.json                    # Configuração de build estático para Vercel
```

---

## Execução Local

```powershell
# 1. Crie e ative o ambiente virtual
python -m venv venv
.\venv\Scripts\Activate.ps1

# 2. Instale as dependências
pip install -r requirements.txt

# 3. Execute os testes automatizados
pytest -v

# 4. Gere o site estático na pasta dist/
python build.py

# 5. Visualize localmente
python -m http.server --directory dist 8000
```
