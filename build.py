"""
build.py - Motor de geração de site estático em Python.
Lê os dados de 'data/portfolio.json', extrai metadados de build e dados
para o terminal interativo, renderiza 'templates/index.html.j2' e empacota
os arquivos prontos na pasta 'dist/'.
"""

from dataclasses import dataclass
from datetime import datetime
import json
from pathlib import Path
import platform
import shutil
from typing import Any

from jinja2 import Environment, FileSystemLoader, select_autoescape


BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data" / "portfolio.json"
TEMPLATES_DIR = BASE_DIR / "templates"
STATIC_DIR = BASE_DIR / "static"
DIST_DIR = BASE_DIR / "dist"
TEMPLATE_PRINCIPAL = "index.html.j2"

CAMPOS_OBRIGATORIOS = frozenset(
    {
        "perfil",
        "experiencia_profissional",
        "formacao_academica",
        "projetos",
        "jornada",
        "estudo_de_caso",
        "pilares",
    }
)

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


@dataclass(frozen=True)
class ConfiguracaoBuild:
    """Caminhos e template utilizados na compilação do site estático."""

    data_file: Path
    templates_dir: Path
    static_dir: Path
    dist_dir: Path
    template_principal: str = TEMPLATE_PRINCIPAL


def compilar_site(config: ConfiguracaoBuild | None = None) -> Path:
    """Executa a compilação completa do site para o diretório de distribuição."""
    cfg = config or ConfiguracaoBuild(
        data_file=DATA_FILE,
        templates_dir=TEMPLATES_DIR,
        static_dir=STATIC_DIR,
        dist_dir=DIST_DIR,
    )

    print("🚀 [1/4] Carregando dados do portfólio...")
    dados = carregar_dados(cfg.data_file)
    build_meta = coletar_metadados_build(dados)
    terminal_data = montar_dados_terminal(dados, build_meta)

    print("🧹 [2/4] Preparando diretório de distribuição (dist/)...")
    preparar_diretorio_dist(cfg.dist_dir)

    print("🎨 [3/4] Renderizando templates com Jinja2...")
    html_renderizado = renderizar_template(
        cfg.templates_dir,
        cfg.template_principal,
        {**dados, "build_meta": build_meta, "terminal_data": terminal_data},
    )
    arquivo_saida = cfg.dist_dir / "index.html"
    arquivo_saida.write_text(html_renderizado, encoding="utf-8")

    print("📦 [4/4] Copiando arquivos estáticos (CSS/JS/SVG)...")
    copiar_arquivos_estaticos(cfg.static_dir, cfg.dist_dir)

    print(f"✅ Build concluído com sucesso em: {arquivo_saida}")
    return arquivo_saida


def carregar_dados(caminho: Path) -> dict[str, Any]:
    """Carrega e valida a estrutura básica do arquivo JSON de dados."""
    if not caminho.exists():
        raise FileNotFoundError(f"Arquivo de dados não encontrado: {caminho}")

    try:
        with caminho.open(encoding="utf-8") as arquivo:
            dados = json.load(arquivo)
    except json.JSONDecodeError as erro:
        raise ValueError(f"Arquivo JSON inválido em {caminho}: {erro}") from erro

    if not isinstance(dados, dict):
        raise ValueError(
            f"Estrutura raiz do JSON inválida em {caminho}: esperado objeto."
        )

    faltantes = sorted(CAMPOS_OBRIGATORIOS - dados.keys())
    if faltantes:
        raise ValueError(f"O JSON está incompleto. Faltam as chaves: {faltantes}")

    return dados


def coletar_metadados_build(
    dados: dict[str, Any], agora: datetime | None = None
) -> dict[str, Any]:
    """Extrai métricas de compilação, identificadores e filtros de tecnologia."""
    referencia = agora or datetime.now()
    projetos = dados.get("projetos") or []
    jornada = dados.get("jornada") or []
    perfil = dados.get("perfil") or {}
    nome_referencia = perfil.get("nome_curto") or perfil.get("nome") or ""

    return {
        "data_build": referencia.strftime("%d/%m/%Y %H:%M"),
        "python_version": platform.python_version(),
        "total_projetos": len(projetos),
        "total_marcos": len(jornada),
        "filtros_tecnologia": _ordenar_filtros_tecnologia(projetos),
        "iniciais_avatar": _extrair_iniciais(nome_referencia),
        "terminal_user": _normalizar_usuario_terminal(perfil.get("handle") or ""),
    }


def montar_dados_terminal(
    dados: dict[str, Any], build_meta: dict[str, Any]
) -> dict[str, Any]:
    """Prepara um payload compacto e seguro para o terminal e paleta no navegador."""
    perfil = dados.get("perfil") or {}
    estudo = dados.get("estudo_de_caso") or {}
    projetos = dados.get("projetos") or []
    jornada = dados.get("jornada") or []

    return {
        "perfil": _resumir_perfil(perfil),
        "habilidades": dados.get("habilidades") or [],
        "projetos": [_resumir_projeto(projeto) for projeto in projetos],
        "jornada": [_resumir_marco(marco) for marco in jornada],
        "nexus": _resumir_nexus(estudo),
        "build": _resumir_build(build_meta),
    }


def preparar_diretorio_dist(dist_dir: Path) -> None:
    """Recria o diretório de saída limpo para evitar artefatos obsoletos."""
    if dist_dir.exists():
        shutil.rmtree(dist_dir)
    dist_dir.mkdir(parents=True, exist_ok=True)


def renderizar_template(
    templates_dir: Path, template_name: str, contexto: dict[str, Any]
) -> str:
    """Renderiza o template Jinja2 especificado com autoescape habilitado."""
    env = Environment(
        loader=FileSystemLoader(templates_dir),
        autoescape=select_autoescape(["html", "xml"]),
    )
    template = env.get_template(template_name)
    return template.render(**contexto)


def copiar_arquivos_estaticos(static_dir: Path, dist_dir: Path) -> None:
    """Copia os recursos estáticos para a pasta de distribuição quando existirem."""
    if static_dir.exists():
        shutil.copytree(static_dir, dist_dir / "static")


def _ordenar_filtros_tecnologia(projetos: list[dict[str, Any]]) -> list[str]:
    """Coleta tecnologias únicas colocando as prioritárias na frente."""
    presentes: list[str] = []
    vistas: set[str] = set()

    for projeto in projetos:
        for tecnologia in projeto.get("tecnologias") or []:
            if tecnologia not in vistas:
                vistas.add(tecnologia)
                presentes.append(tecnologia)

    filtros_ordenados = [tec for tec in TECNOLOGIAS_PRIORITARIAS if tec in vistas]
    adicionadas = set(filtros_ordenados)
    for tecnologia in presentes:
        if tecnologia not in adicionadas:
            filtros_ordenados.append(tecnologia)

    return filtros_ordenados


def _extrair_iniciais(nome: str) -> str:
    """Extrai até duas iniciais maiúsculas a partir do nome informado."""
    partes = [parte for parte in nome.split() if parte]
    if not partes:
        return "VS"
    return "".join(parte[0].upper() for parte in partes[:2])


def _normalizar_usuario_terminal(handle: str) -> str:
    """Normaliza o handle para uso como identificador de usuário no terminal."""
    limpo = handle.strip().lstrip("@").lower()
    return limpo or "portfolio"


def _resumir_perfil(perfil: dict[str, Any]) -> dict[str, str]:
    campos = (
        "nome",
        "handle",
        "titulo",
        "localizacao",
        "disponibilidade",
        "email",
        "github",
        "linkedin",
    )
    return {campo: perfil.get(campo, "") for campo in campos}


def _resumir_projeto(projeto: dict[str, Any]) -> dict[str, Any]:
    links = projeto.get("links") or {}
    return {
        "id": projeto.get("id", ""),
        "titulo": projeto.get("titulo", ""),
        "categoria": projeto.get("categoria") or projeto.get("tipo") or "",
        "tecnologias": projeto.get("tecnologias") or [],
        "repositorio": links.get("repositorio"),
        "demonstracao": links.get("demonstracao"),
    }


def _resumir_marco(marco: dict[str, Any]) -> dict[str, Any]:
    return {
        "camada": marco.get("camada", ""),
        "periodo": marco.get("periodo", ""),
        "titulo": marco.get("titulo", ""),
        "organizacao": marco.get("organizacao", ""),
        "profundidade_label": marco.get("profundidade_label", ""),
    }


def _resumir_nexus(estudo: dict[str, Any]) -> dict[str, Any]:
    credenciais = estudo.get("credenciais_demo") or []
    return {
        "demo_url": estudo.get("demo_url", ""),
        "repo_url": estudo.get("repo_url", ""),
        "credenciais": [
            {
                "usuario": cred.get("usuario", ""),
                "perfil": cred.get("perfil", ""),
            }
            for cred in credenciais
        ],
    }


def _resumir_build(build_meta: dict[str, Any]) -> dict[str, Any]:
    return {
        "data_build": build_meta["data_build"],
        "python_version": build_meta["python_version"],
        "total_projetos": build_meta["total_projetos"],
        "total_marcos": build_meta["total_marcos"],
    }


if __name__ == "__main__":
    compilar_site()
