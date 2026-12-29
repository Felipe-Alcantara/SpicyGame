"""Testes do start_app.py, só com a biblioteca padrão. Uso: python -m unittest"""

import socket
import subprocess
import sys
import time
import unittest
from unittest import mock

import start_app

# um processo que abre outro, como o npm faz com o Vite; o neto é quem escuta na porta
NETO = "import socket, time; s = socket.create_server(('127.0.0.1', {porta})); time.sleep(60)"
FILHO = "import subprocess, sys; subprocess.run([sys.executable, '-c', {neto!r}])"


def escutando(porta: int) -> bool:
    try:
        socket.create_connection(("127.0.0.1", porta), timeout=0.5).close()
        return True
    except OSError:
        return False


def esperar(condicao) -> bool:
    limite = time.monotonic() + 15
    while time.monotonic() < limite:
        if condicao():
            return True
        time.sleep(0.1)
    return False


class StartApp(unittest.TestCase):
    def setUp(self):
        self.questionary = mock.MagicMock()
        self.trocar(mock.patch.dict(sys.modules, questionary=self.questionary))
        self.trocar(mock.patch.object(start_app, "NPM", "npm"))
        self.trocar(mock.patch.object(start_app, "dependencias_instaladas", return_value=True))

    def trocar(self, troca):
        self.addCleanup(troca.stop)
        return troca.start()

    def comandos(self, codigo=0):
        """Troca o subprocess.run por um que só anota o comando."""
        return self.trocar(
            mock.patch.object(start_app.subprocess, "run", return_value=mock.Mock(returncode=codigo, stdout=""))
        )

    def dito(self) -> str:
        return "\n".join(str(chamada.args[0]) for chamada in self.questionary.print.call_args_list)

    def test_versoes_conferem_com_o_package_json(self):
        for versoes, esperado in (
            (["24.14.1", "11.11.0"], []),
            (["22.1.0", "11.0.0"], ["Node.js 22.1.0 instalado; o projeto pede a versão 24."]),
        ):
            with mock.patch.object(start_app, "versao", side_effect=versoes):
                self.assertEqual(start_app.problemas_de_versao(), esperado)
        with mock.patch.object(start_app, "versao", return_value=None):
            self.assertIn("não encontrado", start_app.problemas_de_versao()[0])

    def test_instalar_com_versao_errada_so_segue_se_a_pessoa_confirmar(self):
        run = self.comandos()
        self.trocar(mock.patch.object(start_app, "problemas_de_versao", return_value=["Node.js 22"]))

        self.questionary.confirm.return_value.ask.return_value = False
        start_app.instalar()
        run.assert_not_called()

        self.questionary.confirm.return_value.ask.return_value = True
        start_app.instalar()
        self.assertEqual([c.args[0] for c in run.call_args_list], [["npm", "ci"]])

    def test_build_so_gera_docs_e_lembra_de_commitar(self):
        run = self.comandos()
        start_app.construir()
        self.assertEqual([c.args[0] for c in run.call_args_list], [["npm", "run", "build"]])
        self.assertIn("commite docs/", self.dito())

    def test_build_que_falha_nao_manda_publicar(self):
        self.comandos(codigo=1)
        start_app.construir()
        self.assertNotIn("commite docs/", self.dito())

    def test_parar_encerra_tambem_os_filhos_do_processo(self):
        with socket.create_server(("127.0.0.1", 0)) as livre:
            porta = livre.getsockname()[1]
        processo = start_app.abrir([sys.executable, "-c", FILHO.format(neto=NETO.format(porta=porta))])
        self.addCleanup(lambda: processo.poll() is None and processo.kill())
        self.assertTrue(esperar(lambda: escutando(porta)), "o processo de teste não subiu")

        start_app.parar(processo)

        self.assertTrue(esperar(lambda: not escutando(porta)), "o neto continuou rodando")


if __name__ == "__main__":
    unittest.main()
