#!/usr/bin/env python3
"""
Menu de entrada do Spicy Game: iniciar, instalar, gerar o build e ver o status, sem
decorar comando. Uso: python start_app.py

O menu só chama os scripts do package.json e nunca faz commit nem push. O questionary, que
o desenha, vai para uma .venv/ do projeto: o Python do sistema não é alterado.

Contrato: GUIA-START-APP-SCRIPT.md do Felixo System Design.
"""

from __future__ import annotations

import importlib.util
import json
import os
import re
import shutil
import signal
import socket
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
VENV = RAIZ / ".venv"
WINDOWS = os.name == "nt"
PORTA = 5173

NODE = shutil.which("node")
NPM = shutil.which("npm.cmd" if WINDOWS else "npm")


# ---------- Mensagens ----------


def dizer(texto: str, cor: str = "") -> None:
    import questionary

    questionary.print(texto, style=f"fg:{cor}" if cor else None)


def certo(texto: str) -> None:
    dizer(f"ok     {texto}", "ansigreen")


def atencao(texto: str) -> None:
    dizer(f"falta  {texto}", "ansiyellow")


def erro(texto: str) -> None:
    dizer(f"erro   {texto}", "ansired")


# ---------- Ambiente ----------


def versao(comando: str | None) -> str | None:
    if not comando:
        return None
    resultado = subprocess.run([comando, "--version"], capture_output=True, text=True)
    return resultado.stdout.strip().lstrip("v") or None


def problemas_de_versao() -> list[str]:
    """Compara o Node e o npm instalados com `engines` do package.json."""
    exigidas = json.loads((RAIZ / "package.json").read_text(encoding="utf-8"))["engines"]
    problemas = []
    for nome, chave, comando in (("Node.js", "node", NODE), ("npm", "npm", NPM)):
        principal = re.search(r"\d+", exigidas[chave]).group()
        atual = versao(comando)
        if atual is None:
            problemas.append(f"{nome} não encontrado: instale o Node.js 24 (https://nodejs.org) e abra o menu de novo.")
        elif atual.split(".")[0] != principal:
            problemas.append(f"{nome} {atual} instalado; o projeto pede a versão {principal}.")
    return problemas


def dependencias_instaladas() -> bool:
    return (RAIZ / "node_modules").is_dir()


def porta_em_uso() -> bool:
    try:
        # "localhost" e não 127.0.0.1: o Vite pode escutar só em IPv6
        socket.create_connection(("localhost", PORTA), timeout=0.5).close()
        return True
    except OSError:
        return False


def pode_rodar() -> bool:
    if not NPM:
        erro("npm não encontrado: instale o Node.js 24 (https://nodejs.org) e abra o menu de novo.")
    elif not dependencias_instaladas():
        atencao("As dependências ainda não foram instaladas: escolha Instalar no menu.")
    else:
        return True
    return False


# ---------- Processo do jogo ----------


def abrir(comando: list[str]) -> subprocess.Popen:
    """Abre o comando num grupo próprio, para `parar` encerrar também os filhos do npm."""
    grupo = {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP} if WINDOWS else {"start_new_session": True}
    # stdin aberto e separado: o Enter que para o jogo é só do menu
    return subprocess.Popen(comando, cwd=RAIZ, stdin=subprocess.PIPE, **grupo)


def parar(processo: subprocess.Popen) -> None:
    if processo.poll() is None:
        if WINDOWS:
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(processo.pid)], capture_output=True)
        else:
            os.killpg(processo.pid, signal.SIGTERM)
    processo.wait()
    processo.stdin.close()


# ---------- Ações do menu ----------


def iniciar() -> None:
    import questionary

    if not pode_rodar():
        return
    navegador = questionary.confirm("Abrir o jogo no navegador?").ask()
    if navegador is None:
        return
    dizer("Subindo o jogo. Aperte Enter para parar e voltar ao menu.", "ansigreen")
    processo = abrir([NPM, "run", "dev", "--", "--clearScreen", "false", *(["--open"] if navegador else [])])
    try:
        input()
    except (KeyboardInterrupt, EOFError):
        pass
    if processo.poll() is None:
        parar(processo)
        certo("Jogo parado.")
    else:
        erro("O jogo já tinha parado sozinho: veja a mensagem acima.")


def instalar() -> None:
    import questionary

    problemas = problemas_de_versao()
    for problema in problemas:
        erro(problema)
    if not NPM:
        return
    if problemas and not questionary.confirm("Instalar mesmo assim?", default=False).ask():
        return
    if subprocess.run([NPM, "ci"], cwd=RAIZ).returncode == 0:
        certo("Dependências instaladas. Agora dá para escolher Iniciar.")
    else:
        erro("A instalação falhou: veja a mensagem acima.")


def construir() -> None:
    if not pode_rodar():
        return
    if subprocess.run([NPM, "run", "build"], cwd=RAIZ).returncode != 0:
        erro("O build falhou: veja a mensagem acima.")
        return
    certo("Build pronto em docs/.")
    dizer("Para publicar, commite docs/ junto com a mudança e dê push na main. O menu não faz isso por você.")


def status() -> None:
    problemas = problemas_de_versao()
    for problema in problemas:
        erro(problema)
    if not problemas:
        certo("Node.js e npm nas versões do projeto")
    if dependencias_instaladas():
        certo("Dependências instaladas")
    else:
        atencao("Dependências: escolha Instalar no menu")
    if porta_em_uso():
        certo(f"Há algo rodando em http://localhost:{PORTA}/")
    else:
        dizer(f"       Nada rodando na porta {PORTA}")
    if git := shutil.which("git"):
        docs = subprocess.run([git, "status", "--porcelain", "--", "docs"], cwd=RAIZ, capture_output=True, text=True)
        if docs.stdout.strip():
            atencao("Commitar docs/: há um build que ainda não foi para o git")


# ---------- Menu ----------


def menu() -> int:
    import questionary

    opcoes = [
        questionary.Choice("Iniciar           abre o jogo neste computador", value=iniciar),
        questionary.Choice("Instalar          baixa o que o jogo precisa para rodar (npm ci)", value=instalar),
        questionary.Choice("Build / Publicar  gera o site em docs/ e lembra o que falta para publicar", value=construir),
        questionary.Choice("Status            mostra o que está pronto e o que falta", value=status),
        questionary.Choice("Sair", value="sair"),
    ]
    estilo = questionary.Style([("highlighted", "fg:ansired bold"), ("pointer", "fg:ansired bold")])
    while True:
        dizer("\nSpicy Game", "ansired bold")
        acao = questionary.select("O que você quer fazer?", choices=opcoes, style=estilo, instruction="(setas e Enter)").ask()
        if acao in (None, "sair"):
            return 0
        try:
            acao()
        except KeyboardInterrupt:
            dizer("Interrompido.")


def python_do_menu() -> str | None:
    """O Python que tem o questionary; na falta dele, cria a .venv/ do projeto e instala lá."""
    if importlib.util.find_spec("questionary"):
        return sys.executable
    python = str(VENV / ("Scripts/python.exe" if WINDOWS else "bin/python"))

    def roda(*comando: str) -> bool:
        return subprocess.run(comando, stderr=subprocess.DEVNULL if "-c" in comando else None).returncode == 0

    if Path(python).exists() and roda(python, "-c", "import questionary"):
        return python
    print("Preparando o menu (só na primeira vez)...")
    if roda(sys.executable, "-m", "venv", str(VENV)) and roda(
        python, "-m", "pip", "install", "--quiet", "--disable-pip-version-check", "questionary>=2,<3"
    ):
        return python
    print(
        "Não consegui preparar o menu: veja a mensagem acima. É preciso internet na primeira vez e, no\n"
        "Debian/Ubuntu, do pacote python3-venv. Sem o menu, o jogo roda com: npm ci e depois npm run dev"
    )
    return None


def main() -> int:
    if not (sys.stdin.isatty() and sys.stdout.isatty()):
        print("O menu precisa de um terminal de verdade: no Windows, use o PowerShell ou o Prompt de Comando.")
        return 1
    python = python_do_menu()
    if python is None:
        return 1
    if python == sys.executable:
        return menu()
    # quem responde ao Ctrl+C é o menu, no Python da .venv; aqui só se espera ele terminar
    signal.signal(signal.SIGINT, lambda *_: None)
    return subprocess.call([python, __file__])


if __name__ == "__main__":
    raise SystemExit(main())
