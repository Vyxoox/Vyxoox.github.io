"""
build.py - Motor de geração de site estático em Python.
Lê os dados de 'data/portfolio.json', extrai metadados de build e dados
para o terminal interativo, renderiza 'templates/index.html.j2' e empacota
os arquivos prontos na pasta 'dist/'.
"""

import json
import platform
import shutil
from datetime import datetime
from pathlib import Path
from jinja2 import Environment, FileSystemLoader, select_autoescape


BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data" / "portfolio.json"
TEMPLATES_DIR = BASE_DIR / "templates"
STATIC_DIR = BASE_DIR / "static"
DIST_DIR = BASE_DIR / "dist"

TECNOLOGIAS_PRIORITARIAS = (
    "Python",
    "Flask",
    "JavaScript",
    "PHP",
    "C++",
    "ESP32",
    "Pytest",
    "Docker",
)


def carregar_dados(caminho: Path) -> dict:
    """Carrega e valida o arquivo JSON de dados."""
    if not caminho.exists():
        raise FileNotFoundError(f"Arquivo de dados não encontrado: {caminho}")

    with caminho.open(encoding="utf-8") as f:
        dados = json.load(f)

    campos_obrigatorios = {
        "perfil",
        "experiencia_profissional",
        "formacao_academica",
        "projetos",
    }
    faltantes = campos_obrigatorios - dados.keys()
    if faltantes:
        raise ValueError(f"O JSON está incompleto. Faltam as chaves: {faltantes}")

    return dados


def coletar_metadados_build(dados: dict) -> dict:
    """Extrai métricas de compilação e a lista ordenada de filtros de tecnologia."""
    tecs_presentes: list[str] = []
    vistas: set[str] = set()

    for projeto in dados.get("projetos", []):
        for tec in projeto.get("tecnologias", []):
            if tec not in vistas:
                vistas.add(tec)
                tecs_presentes.append(tec)

    filtros_ordenados = [t for t in TECNOLOGIAS_PRIORITARIAS if t in vistas]
    for tec in tecs_presentes:
        if tec not in filtros_ordenados:
            filtros_ordenados.append(tec)

    return {
        "data_build": datetime.now().strftime("%d/%m/%Y %H:%M"),
        "python_version": platform.python_version(),
        "total_projetos": len(dados.get("projetos", [])),
        "total_marcos": len(dados.get("jornada", [])),
        "filtros_tecnologia": filtros_ordenados,
    }


def montar_dados_terminal(dados: dict, build_meta: dict) -> dict:
    """Prepara um payload compacto para o terminal interativo no navegador."""
    perfil = dados["perfil"]
    estudo = dados.get("estudo_de_caso", {})

    return {
        "perfil": {
            "nome": perfil.get("nome", ""),
            "handle": perfil.get("handle", ""),
            "titulo": perfil.get("titulo", ""),
            "localizacao": perfil.get("localizacao", ""),
            "disponibilidade": perfil.get("disponibilidade", ""),
            "email": perfil.get("email", ""),
            "github": perfil.get("github", ""),
            "linkedin": perfil.get("linkedin", ""),
        },
        "habilidades": dados.get("habilidades", []),
        "projetos": [
            {
                "id": p.get("id", ""),
                "titulo": p.get("titulo", ""),
                "categoria": p.get("categoria", p.get("tipo", "")),
                "tecnologias": p.get("tecnologias", []),
                "repositorio": p.get("links", {}).get("repositorio"),
                "demonstracao": p.get("links", {}).get("demonstracao"),
            }
            for p in dados.get("projetos", [])
        ],
        "jornada": [
            {
                "camada": j.get("camada", ""),
                "periodo": j.get("periodo", ""),
                "titulo": j.get("titulo", ""),
                "organizacao": j.get("organizacao", ""),
                "profundidade_label": j.get("profundidade_label", ""),
            }
            for j in dados.get("jornada", [])
        ],
        "nexus": {
            "demo_url": estudo.get("demo_url", ""),
            "repo_url": estudo.get("repo_url", ""),
            "credenciais": [
                {
                    "usuario": c.get("usuario", ""),
                    "perfil": c.get("perfil", ""),
                }
                for c in estudo.get("credenciais_demo", [])
            ],
        },
        "build": {
            "data_build": build_meta["data_build"],
            "python_version": build_meta["python_version"],
            "total_projetos": build_meta["total_projetos"],
            "total_marcos": build_meta["total_marcos"],
        },
    }


def compilar_site() -> None:
    """Executa a compilação do site para a pasta dist/."""
    print("🚀 [1/4] Carregando dados do portfólio...")
    dados = carregar_dados(DATA_FILE)
    build_meta = coletar_metadados_build(dados)
    terminal_data = montar_dados_terminal(dados, build_meta)

    print("🧹 [2/4] Preparando diretório de distribuição (dist/)...")
    if DIST_DIR.exists():
        shutil.rmtree(DIST_DIR)
    DIST_DIR.mkdir(parents=True, exist_ok=True)

    print("🎨 [3/4] Renderizando templates com Jinja2...")
    env = Environment(
        loader=FileSystemLoader(TEMPLATES_DIR),
        autoescape=select_autoescape(["html", "xml"]),
    )
    template = env.get_template("index.html.j2")
    html_renderizado = template.render(
        **dados,
        build_meta=build_meta,
        terminal_data=terminal_data,
    )

    arquivo_saida = DIST_DIR / "index.html"
    arquivo_saida.write_text(html_renderizado, encoding="utf-8")

    print("📦 [4/4] Copiando arquivos estáticos (CSS/JS/SVG)...")
    if STATIC_DIR.exists():
        shutil.copytree(STATIC_DIR, DIST_DIR / "static")

    print(f"✅ Build concluído com sucesso em: {arquivo_saida}")


if __name__ == "__main__":
    compilar_site()
