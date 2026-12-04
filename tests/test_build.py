"""
test_build.py - Testes unitários, de governança de dados e compilação do SSG.
Execute no terminal com: pytest
"""

from datetime import datetime
import json
from pathlib import Path
import pytest

from build import (
    CAMPOS_OBRIGATORIOS,
    ConfiguracaoBuild,
    DATA_FILE,
    STATIC_DIR,
    TEMPLATES_DIR,
    carregar_dados,
    coletar_metadados_build,
    compilar_site,
    montar_dados_terminal,
)


@pytest.fixture
def dados_portfolio():
    return carregar_dados(DATA_FILE)


def _compilar_em(dist_dir: Path, data_file: Path = DATA_FILE) -> Path:
    config = ConfiguracaoBuild(
        data_file=data_file,
        templates_dir=TEMPLATES_DIR,
        static_dir=STATIC_DIR,
        dist_dir=dist_dir,
    )
    return compilar_site(config)


# ---------------------------------------------------------------------------
# Testes de Governança e Integridade do portfolio.json
# ---------------------------------------------------------------------------


def test_estrutura_do_json_valida(dados_portfolio):
    """Verifica se todas as seções vitais existem no JSON principal."""
    assert CAMPOS_OBRIGATORIOS.issubset(dados_portfolio.keys())
    assert isinstance(dados_portfolio["projetos"], list)


def test_projetos_privados_respeitam_regra_de_negocio(dados_portfolio):
    """
    RN01: Projetos corporativos/públicos marcados como privados
    NÃO podem conter link de repositório de código aberto.
    """
    for projeto in dados_portfolio["projetos"]:
        if projeto.get("privado") is True:
            links = projeto.get("links") or {}
            assert links.get("repositorio") is None, (
                f"Falha de segurança na RN01: O projeto privado '{projeto['titulo']}' "
                f"não pode conter URL pública de repositório!"
            )
            assert projeto.get("aviso_privacidade") is not None, (
                f"O projeto privado '{projeto['titulo']}' precisa ter um aviso_privacidade preenchido."
            )


def test_todo_projeto_possui_tecnologias(dados_portfolio):
    """Garante que todo projeto cadastrado tenha pelo menos 1 tecnologia válida."""
    for projeto in dados_portfolio["projetos"]:
        tecnologias = projeto.get("tecnologias")
        assert isinstance(tecnologias, list) and len(tecnologias) >= 1, (
            f"O projeto '{projeto.get('titulo')}' precisa de pelo menos 1 tecnologia listada."
        )
        assert all(isinstance(tec, str) and tec.strip() for tec in tecnologias), (
            f"O projeto '{projeto.get('titulo')}' contém tecnologia vazia ou inválida."
        )


def test_jornada_possui_campos_obrigatorios(dados_portfolio):
    """Valida a estrutura de cada marco da linha do tempo."""
    jornada = dados_portfolio.get("jornada")
    assert isinstance(jornada, list) and len(jornada) >= 1

    campos = ("camada", "periodo", "titulo", "organizacao", "resumo", "profundidade_label")
    for marco in jornada:
        for campo in campos:
            assert marco.get(campo), f"Campo '{campo}' ausente na jornada: {marco}"


def test_estudo_de_caso_possui_estrutura_valida(dados_portfolio):
    """Valida o estudo de caso Antes x Depois, arquitetura em camadas e destaque Hero."""
    estudo = dados_portfolio.get("estudo_de_caso")
    assert isinstance(estudo, dict)
    assert isinstance(estudo.get("antes"), list) and len(estudo["antes"]) >= 1
    assert isinstance(estudo.get("depois"), list) and len(estudo["depois"]) >= 1
    assert isinstance(estudo.get("camadas_arquitetura"), list) and len(estudo["camadas_arquitetura"]) >= 1

    destaque = estudo.get("destaque_hero")
    assert isinstance(destaque, dict)
    assert destaque.get("titulo")
    assert isinstance(destaque.get("kpis"), list) and len(destaque["kpis"]) >= 1


def test_pilares_possuem_campos_obrigatorios(dados_portfolio):
    """Valida os cards de pilares de posicionamento."""
    pilares = dados_portfolio.get("pilares")
    assert isinstance(pilares, list) and len(pilares) >= 1

    campos = ("num", "titulo", "frente", "verso_titulo", "verso_texto", "verso_tags")
    for pilar in pilares:
        for campo in campos:
            assert pilar.get(campo), f"Campo '{campo}' ausente em pilar: {pilar}"


# ---------------------------------------------------------------------------
# Testes Unitários Isolados do Motor build.py
# ---------------------------------------------------------------------------


def test_carregar_dados_arquivo_inexistente(tmp_path):
    with pytest.raises(FileNotFoundError):
        carregar_dados(tmp_path / "inexistente.json")


def test_carregar_dados_json_invalido(tmp_path):
    arquivo = tmp_path / "invalido.json"
    arquivo.write_text("{chave_sem_aspas: 1", encoding="utf-8")

    with pytest.raises(ValueError, match="Arquivo JSON inválido"):
        carregar_dados(arquivo)


def test_carregar_dados_raiz_nao_dicionario(tmp_path):
    arquivo = tmp_path / "lista.json"
    arquivo.write_text('["item1", "item2"]', encoding="utf-8")

    with pytest.raises(ValueError, match="esperado objeto"):
        carregar_dados(arquivo)


def test_carregar_dados_chaves_faltantes_ordenadas(tmp_path):
    arquivo = tmp_path / "parcial.json"
    arquivo.write_text('{"perfil": {}}', encoding="utf-8")

    with pytest.raises(ValueError) as exc_info:
        carregar_dados(arquivo)

    esperadas = sorted(CAMPOS_OBRIGATORIOS - {"perfil"})
    assert str(esperadas) in str(exc_info.value)


def test_coletar_metadados_build_ordena_filtros_e_normaliza_identificadores():
    dados = {
        "perfil": {"nome_curto": "Ada Lovelace", "handle": "@AdaCode"},
        "projetos": [
            {"tecnologias": ["Rust", "Python", "Docker"]},
            {"tecnologias": ["Python", "PostgreSQL"]},
        ],
        "jornada": [{"camada": "01"}],
    }
    data_fixa = datetime(2026, 12, 4, 14, 30)

    meta = coletar_metadados_build(dados, agora=data_fixa)

    assert meta["data_build"] == "04/12/2026 14:30"
    assert meta["total_projetos"] == 2
    assert meta["total_marcos"] == 1
    assert meta["iniciais_avatar"] == "AL"
    assert meta["terminal_user"] == "adacode"
    assert meta["filtros_tecnologia"] == ["Python", "Docker", "Rust", "PostgreSQL"]


def test_montar_dados_terminal_protege_links_nulos_e_fallback_categoria():
    dados = {
        "perfil": {"nome": "Teste", "handle": "@teste"},
        "projetos": [
            {
                "id": "p1",
                "titulo": "Projeto Sem Links",
                "tipo": "academico",
                "tecnologias": ["Python"],
                "links": None,
            }
        ],
        "jornada": [],
        "estudo_de_caso": None,
    }
    meta = {
        "data_build": "04/12/2026 14:30",
        "python_version": "3.14",
        "total_projetos": 1,
        "total_marcos": 0,
    }

    terminal = montar_dados_terminal(dados, meta)

    assert terminal["projetos"][0]["categoria"] == "academico"
    assert terminal["projetos"][0]["repositorio"] is None
    assert terminal["projetos"][0]["demonstracao"] is None
    assert terminal["nexus"]["credenciais"] == []


# ---------------------------------------------------------------------------
# Testes de Compilação do Site Estático
# ---------------------------------------------------------------------------


def test_compilacao_gera_artefatos_e_modulos_js(tmp_path):
    dist_dir = tmp_path / "dist"
    _compilar_em(dist_dir)

    assert (dist_dir / "index.html").exists()
    assert (dist_dir / "static" / "css" / "style.css").exists()
    assert (dist_dir / "static" / "js" / "main.js").exists()
    assert (dist_dir / "static" / "js" / "modules" / "terminal.js").exists()
    assert (dist_dir / "static" / "favicon.svg").exists()


def test_compilacao_renderiza_conteudo_sem_placeholders_jinja(tmp_path):
    dist_dir = tmp_path / "dist"
    html_path = _compilar_em(dist_dir)
    html = html_path.read_text(encoding="utf-8")

    assert "Vittor Salvador" in html
    assert "Nexus Ops" in html
    assert "EcoTech Comunidade" in html
    assert "controle-gastos" not in html
    assert "SUA_CHAVE_AQUI" not in html
    assert "https://vyxoox.github.io/" in html
    assert "data-boot-first" in html
    assert "avatars.githubusercontent.com" in html
    assert 'data-motion="on"' in html
    assert "motion-toggle" in html
    assert "flip-card" in html
    assert "data-spotlight" in html
    assert "data-reveal" in html
    assert 'type="module"' in html
    assert "{{" not in html and "}}" not in html


def test_compilacao_preserva_tokens_essenciais_de_css(tmp_path):
    dist_dir = tmp_path / "dist"
    _compilar_em(dist_dir)

    css = (dist_dir / "static" / "css" / "style.css").read_text(encoding="utf-8")
    assert "#8200b1" in css
    assert "archFlowPulse" in css
    assert "rotateY(180deg)" in css
    assert '[data-motion="reduced"]' in css


def test_compilacao_suporta_jornada_vazia_e_projeto_sem_links(tmp_path):
    dados_minimos = {
        "perfil": {
            "nome": "Teste Silva",
            "nome_curto": "Teste",
            "handle": "@teste",
            "titulo": "Dev",
            "subtitulo": "Sub",
            "bio": "Bio",
            "localizacao": "BR",
            "disponibilidade": "Sim",
            "email": "teste@exemplo.com",
            "linkedin": "https://linkedin.com",
            "github": "https://github.com",
            "avatar": "",
        },
        "pilares": [],
        "experiencia_profissional": [],
        "formacao_academica": [],
        "habilidades": [],
        "jornada": [],
        "estudo_de_caso": {
            "titulo": "Case",
            "subtitulo": "Sub",
            "contexto": "Ctx",
            "antes": [],
            "depois": [],
            "camadas_arquitetura": [],
            "demo_url": "https://demo.exemplo.com",
            "repo_url": "https://repo.exemplo.com",
            "aviso_cold_start": "Aviso",
            "credenciais_demo": [],
        },
        "projetos": [
            {
                "id": "sem-links",
                "titulo": "Projeto Mínimo",
                "descricao": "Desc",
                "categoria": "Back-end",
                "status_badge": "Em revisão",
                "destaque": False,
                "privado": False,
                "tecnologias": ["Python"],
                "links": None,
            }
        ],
    }

    json_path = tmp_path / "portfolio.json"
    json_path.write_text(json.dumps(dados_minimos), encoding="utf-8")
    dist_dir = tmp_path / "dist"

    html_path = _compilar_em(dist_dir, data_file=json_path)
    html = html_path.read_text(encoding="utf-8")

    assert "Projeto Mínimo" in html
    assert "width: 0%;" in html
