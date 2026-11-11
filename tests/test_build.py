"""
test_build.py - Testes de integridade de dados, governança e compilação.
Execute no terminal com: pytest
"""

import pytest
import build
from build import carregar_dados, compilar_site, DATA_FILE


@pytest.fixture
def dados_portfolio():
    return carregar_dados(DATA_FILE)


def test_estrutura_do_json_valida(dados_portfolio):
    """Verifica se todas as seções vitais existem."""
    assert "perfil" in dados_portfolio
    assert "projetos" in dados_portfolio
    assert isinstance(dados_portfolio["projetos"], list)


def test_projetos_privados_respeitam_regra_de_negocio(dados_portfolio):
    """
    RN01: Projetos corporativos/públicos marcados como privados
    NÃO podem conter link de repositório de código aberto.
    """
    for projeto in dados_portfolio["projetos"]:
        if projeto.get("privado") is True:
            links = projeto.get("links", {})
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
        assert all(isinstance(t, str) and t.strip() for t in tecnologias), (
            f"O projeto '{projeto.get('titulo')}' contém tecnologia vazia ou inválida."
        )


def test_jornada_e_estudo_de_caso_validos(dados_portfolio):
    """Valida as 5 camadas da jornada interativa e o estudo de caso Antes x Depois."""
    jornada = dados_portfolio.get("jornada")
    assert isinstance(jornada, list) and len(jornada) == 5
    for marco in jornada:
        for campo in ("camada", "periodo", "titulo", "organizacao", "resumo", "profundidade_label"):
            assert marco.get(campo), f"Campo '{campo}' ausente na jornada: {marco}"

    estudo = dados_portfolio.get("estudo_de_caso")
    assert isinstance(estudo, dict)
    assert isinstance(estudo.get("antes"), list) and len(estudo["antes"]) >= 3
    assert isinstance(estudo.get("depois"), list) and len(estudo["depois"]) >= 3
    assert isinstance(estudo.get("camadas_arquitetura"), list) and len(estudo["camadas_arquitetura"]) == 6

    pilares = dados_portfolio.get("pilares")
    assert isinstance(pilares, list) and len(pilares) == 3
    for pilar in pilares:
        for campo in ("num", "titulo", "frente", "verso_titulo", "verso_texto", "verso_tags"):
            assert pilar.get(campo), f"Campo '{campo}' ausente em pilar: {pilar}"


def test_compilacao_gera_site_completo(monkeypatch, tmp_path):
    """Executa o SSG completo em diretório temporário e valida os artefatos gerados."""
    dist_temporaria = tmp_path / "dist"
    monkeypatch.setattr(build, "DIST_DIR", dist_temporaria)

    compilar_site()

    html_path = dist_temporaria / "index.html"
    css_path = dist_temporaria / "static" / "css" / "style.css"
    js_path = dist_temporaria / "static" / "js" / "main.js"
    favicon_path = dist_temporaria / "static" / "favicon.svg"

    assert html_path.exists()
    assert css_path.exists()
    assert js_path.exists()
    assert favicon_path.exists()

    html = html_path.read_text(encoding="utf-8")
    css = css_path.read_text(encoding="utf-8")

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
    assert "{{" not in html and "}}" not in html
    assert "#8200b1" in css
    assert "archFlowPulse" in css
    assert "rotateY(180deg)" in css
    assert '[data-motion="reduced"]' in css
