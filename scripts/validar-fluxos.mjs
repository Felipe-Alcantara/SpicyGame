#!/usr/bin/env node
/**
 * Percorre o build (`docs/`) num Chrome de verdade, com cliques por coordenada, e
 * confere o que a suíte não vê porque depende de layout, CSS e navegador: excluir
 * com confirmação, baixar, copiar com a permissão negada, importar (inválido,
 * arquivo escolhido, somar e substituir) e o modal de importar em tela baixa.
 *
 * Uso (rode `npm run build` antes):
 *   node scripts/validar-fluxos.mjs                      sai com código 1 na primeira falha
 *   node scripts/validar-fluxos.mjs --capturas <pasta>   também salva imagens das telas
 *
 * Variável CHROME_PATH aponta para outro Chrome/Chromium/Edge. Sem a flag, nada é
 * gravado fora de uma pasta temporária, apagada no fim.
 */

import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as pausar } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { acharChrome, servir } from "./medir-acessibilidade.mjs";

const ESPERA_MS = 10_000;
const CHAVE = "spicy-game-state-v2";

const carta = (id, text) => ({ id, mode: "truth", text, level: "cute", cats: ["cute"] });
const PARTIDA = {
  players: ["Ana", "Beto"],
  currentMode: "truth",
  levelIndex: 1,
  customCards: [carta("custom-1", "Carta de teste um"), carta("custom-2", "Carta de teste dois")],
  hiddenIds: [],
  scores: { Ana: 3 },
};

// ---------- Trechos que rodam dentro da página ----------

const DIALOGO = `document.querySelector('[role="dialog"]')`;
const CAMPO = `${DIALOGO}.querySelector("textarea")`;
const AVISOS = `[...document.querySelectorAll('.fixed[aria-live="polite"] > div')]`;
/** O painel de ajustes existe duas vezes no DOM (lateral escondida e gaveta): só vale o visível. */
const VISIVEL = "(el) => el.getClientRects().length > 0";
const BUSCA = `[...document.querySelectorAll('[aria-label="Buscar carta"]')].find(${VISIVEL})`;
const LINHAS = `[...document.querySelectorAll('[aria-label="Duplicar carta"]')].filter(${VISIVEL}).map((b) => b.parentElement.closest(".rounded-2xl"))`;
/** O botão visível com esse nome; com um diálogo aberto, só vale o que está dentro dele. */
const botao = (nome) =>
  `[...(${DIALOGO} ?? document).querySelectorAll("button")].filter(${VISIVEL}).find((b) => (b.getAttribute("aria-label") || b.textContent).trim() === ${JSON.stringify(nome)})`;

// ---------- Conferências ----------

function conferir(nome, certo, visto) {
  if (!certo) throw new Error(`FALHOU: ${nome}${visto === undefined ? "" : `\n  visto: ${JSON.stringify(visto)}`}`);
  console.log(`  ok  ${nome}`);
}

/** Repete o teste até ele devolver algo verdadeiro; o erro da última tentativa vai na mensagem. */
async function ate(oQue, teste) {
  const limite = Date.now() + ESPERA_MS;
  for (;;) {
    let erro;
    try {
      const resultado = await teste();
      if (resultado) return resultado;
    } catch (falha) {
      erro = falha;
    }
    if (Date.now() > limite) {
      throw new Error(`FALHOU: esperei ${ESPERA_MS / 1000} s por: ${oQue}${erro ? `\n  ${erro.message}` : ""}`);
    }
    await pausar(100);
  }
}

// ---------- Chrome pelo protocolo de depuração (CDP) ----------

async function abrirChrome(perfil) {
  const processo = spawn(
    acharChrome(),
    [
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      "--remote-debugging-port=0",
      `--user-data-dir=${perfil}`,
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] }
  );
  const saiu = new Promise((resolve) => processo.once("exit", resolve));
  const endereco = await new Promise((resolve, reject) => {
    let saida = "";
    processo.once("error", reject);
    saiu.then(() => reject(new Error(`O Chrome fechou antes de aceitar conexão.\n${saida}`)));
    processo.stderr.setEncoding("utf8").on("data", (pedaco) => {
      saida += pedaco;
      const achado = /DevTools listening on (ws:\S+)/.exec(saida);
      if (achado) resolve(achado[1]);
    });
  });

  const soquete = new WebSocket(endereco);
  await new Promise((resolve, reject) => {
    soquete.addEventListener("open", resolve);
    soquete.addEventListener("error", () => reject(new Error("Não consegui conectar ao Chrome.")));
  });

  const pendentes = new Map();
  const errosDaPagina = [];
  let ultimoId = 0;
  soquete.addEventListener("message", ({ data }) => {
    const { id, method, params, result, error } = JSON.parse(data);
    if (method === "Runtime.exceptionThrown") errosDaPagina.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    if (method === "Runtime.consoleAPICalled" && params.type === "error") errosDaPagina.push(params.args.map((a) => a.value ?? a.description).join(" "));
    const pendente = pendentes.get(id);
    if (!pendente) return;
    pendentes.delete(id);
    if (error) pendente.reject(new Error(`${pendente.metodo}: ${error.message}`));
    else pendente.resolve(result);
  });
  soquete.addEventListener("close", () => {
    for (const { reject } of pendentes.values()) reject(new Error("O Chrome fechou no meio da validação."));
  });

  const enviar = (metodo, parametros = {}, sessionId) =>
    new Promise((resolve, reject) => {
      ultimoId += 1;
      pendentes.set(ultimoId, { metodo, resolve, reject });
      soquete.send(JSON.stringify({ id: ultimoId, method: metodo, params: parametros, sessionId }));
    });
  const fechar = async () => {
    await enviar("Browser.close").catch(() => processo.kill());
    await saiu;
  };
  return { enviar, fechar, errosDaPagina };
}

/** Uma aba com a partida de teste já salva e os gestos que o percurso usa. */
async function abrirPagina(enviar, { origem, temporaria, capturas }) {
  const { targetId } = await enviar("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await enviar("Target.attachToTarget", { targetId, flatten: true });
  const cdp = (metodo, parametros) => enviar(metodo, parametros, sessionId);
  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
  await cdp("Page.addScriptToEvaluateOnNewDocument", {
    source: `localStorage.setItem(${JSON.stringify(CHAVE)}, ${JSON.stringify(JSON.stringify(PARTIDA))})`,
  });

  const avaliar = async (expressao) => {
    const { result, exceptionDetails } = await cdp("Runtime.evaluate", { expression: expressao, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };

  /** Cada abertura recomeça da partida de teste. */
  const abrir = async (largura, altura) => {
    console.log(`\n${largura}×${altura}`);
    await cdp("Emulation.setDeviceMetricsOverride", { width: largura, height: altura, deviceScaleFactor: 1, mobile: true });
    await cdp("Page.navigate", { url: origem });
    await ate("o jogo abrir (docs/ existe? rode `npm run build`)", () => avaliar(`!!${botao("Ajustes")}`));
  };

  /** Onde fica o centro do botão e o que receberia um toque ali. */
  const mirar = (nome) =>
    avaliar(`(() => {
      const alvo = ${botao(nome)};
      const { left, top, width, height } = alvo.getBoundingClientRect();
      const x = left + width / 2, y = top + height / 2;
      const recebe = document.elementFromPoint(x, y);
      return { x, y, alcanca: alvo.contains(recebe), recebe: recebe?.outerHTML.slice(0, 160) ?? "nada (fora da tela)" };
    })()`);

  const tocar = async ({ x, y }) => {
    for (const type of ["mousePressed", "mouseReleased"]) {
      await cdp("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
    }
  };

  /** Rola até o botão, espera a animação parar e toca nele; falha se algo estiver por cima. */
  const clicar = async (nome) => {
    await ate(`aparecer o botão "${nome}"`, () => avaliar(`!!${botao(nome)}`));
    await avaliar(`${botao(nome)}.scrollIntoView({ block: "center" })`);
    let ponto;
    await ate(`o toque alcançar o botão "${nome}"`, async () => {
      const antes = ponto;
      ponto = await mirar(nome);
      if (!ponto.alcanca) throw new Error(`quem recebe o toque: ${ponto.recebe}`);
      return ponto.x === antes?.x && ponto.y === antes.y;
    });
    await tocar(ponto);
  };

  /** A caixa do elemento depois que ele para de se mexer. */
  const caixa = (elemento) => {
    let antes;
    return ate(`parar de se mexer: ${elemento}`, async () => {
      const agora = await avaliar(`(() => { const { top, bottom } = (${elemento}).getBoundingClientRect(); return { top, bottom }; })()`);
      const parou = isDeepStrictEqual(agora, antes);
      antes = agora;
      return parou && agora;
    });
  };

  const digitar = async (campo, texto) => {
    await avaliar(`(() => { const campo = ${campo}; campo.focus(); campo.select(); })()`);
    await cdp("Input.insertText", { text: texto });
  };

  /** Faz a ação e devolve o arquivo que ela baixou. */
  const baixar = async (acao) => {
    const pasta = mkdtempSync(join(temporaria, "baixado-"));
    await enviar("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: pasta });
    await acao();
    const nome = await ate("o arquivo baixar", () => readdirSync(pasta).find((n) => n.endsWith(".json")));
    return { nome, texto: readFileSync(join(pasta, nome), "utf8") };
  };

  const escolherArquivo = async (texto) => {
    const arquivo = join(temporaria, "recebido.json");
    writeFileSync(arquivo, texto);
    const { result } = await cdp("Runtime.evaluate", { expression: `${DIALOGO}.querySelector('input[type="file"]')` });
    await cdp("DOM.setFileInputFiles", { files: [arquivo], objectId: result.objectId });
    await ate("o conteúdo do arquivo entrar no campo", async () => (await avaliar(`${CAMPO}.value`)) === texto);
  };

  const capturar = async (nome) => {
    if (!capturas) return;
    const { data } = await cdp("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(capturas, `${nome}.png`), data, "base64");
  };

  return {
    abrir,
    avaliar,
    mirar,
    tocar,
    clicar,
    caixa,
    digitar,
    baixar,
    escolherArquivo,
    capturar,
    partida: () => avaliar(`JSON.parse(localStorage.getItem(${JSON.stringify(CHAVE)}))`),
    semDialogo: () => ate("o diálogo fechar", () => avaliar(`!${DIALOGO}`)),
    aviso: (trecho) => ate(`o aviso "${trecho}"`, () => avaliar(`${AVISOS}.some((a) => a.textContent.includes(${JSON.stringify(trecho)}))`)),
  };
}

// ---------- Percursos ----------

async function biblioteca(pagina) {
  await pagina.clicar("Ajustes");
  await pagina.caixa(`${LINHAS}[0]`);
  const alturas = await pagina.avaliar(`${LINHAS}.map((linha) => linha.getBoundingClientRect().height)`);
  const media = alturas.reduce((soma, altura) => soma + altura, 0) / alturas.length;
  console.log(`  --  Biblioteca: ${alturas.length} linhas, altura média de ${media.toFixed(1)} px`);
  await pagina.avaliar(`${LINHAS}[0].scrollIntoView()`);
  await pagina.capturar("biblioteca");

  await pagina.digitar(BUSCA, "Carta de teste");
  await ate("a busca achar as duas cartas próprias", async () => (await pagina.avaliar(`${LINHAS}.length`)) === 2);
  await pagina.capturar("biblioteca-cartas-proprias");

  await pagina.clicar("Excluir carta");
  await ate("a pergunta mostrar qual carta sai", () => pagina.avaliar(`${DIALOGO}.textContent.includes("Carta de teste um")`));
  await pagina.clicar("Cancelar");
  await pagina.semDialogo();
  conferir("cancelar a exclusão não apaga nada", (await pagina.partida()).customCards.length === 2);

  await pagina.clicar("Excluir carta");
  await pagina.clicar("Excluir");
  await pagina.semDialogo();
  const restantes = (await pagina.partida()).customCards.map((c) => c.id);
  conferir("excluir apaga só a carta escolhida", isDeepStrictEqual(restantes, ["custom-2"]), restantes);
}

/** Baixa o backup e, com o aviso ainda por cima de "Copiar", toca nele. Devolve o arquivo baixado. */
async function exportar(pagina) {
  const arquivo = await pagina.baixar(() => pagina.clicar("Baixar"));
  conferir("o arquivo baixado leva a data no nome", /^spicy-game-\d{4}-\d{2}-\d{2}\.json$/.test(arquivo.nome), arquivo.nome);
  const { version, players, customCards, scores } = JSON.parse(arquivo.texto);
  const atual = await pagina.partida();
  conferir(
    "o arquivo baixado é a partida atual, na versão 1",
    isDeepStrictEqual({ version, players, customCards, scores }, { version: 1, players: atual.players, customCards: atual.customCards, scores: atual.scores })
  );

  const coberto = await pagina.avaliar(`(() => {
    const aviso = ${AVISOS}[0].getBoundingClientRect();
    const copiar = ${botao("Copiar")};
    const centro = () => { const c = copiar.getBoundingClientRect(); return { x: c.left + c.width / 2, y: c.top + c.height / 2 }; };
    copiar.closest(".spicy-scroll").scrollTop -= aviso.top + aviso.height / 2 - centro().y;
    const { x, y } = centro();
    return x > aviso.left && x < aviso.right && y > aviso.top && y < aviso.bottom;
  })()`);
  const copiar = await pagina.mirar("Copiar");
  await pagina.capturar("aviso-sobre-os-botoes");
  conferir("o aviso está por cima do botão Copiar", coberto);
  conferir("o toque atravessa o aviso e chega no botão Copiar", copiar.alcanca, copiar.recebe);
  await pagina.tocar(copiar);

  await ate("o campo de cópia manual abrir", () => pagina.avaliar(`!!${CAMPO}`));
  const campo = await pagina.avaliar(`(() => { const c = ${CAMPO}; return { texto: c.value, soLeitura: c.readOnly, selecionado: c.selectionEnd - c.selectionStart === c.value.length }; })()`);
  conferir("com a cópia negada, o campo mostra o mesmo JSON do arquivo, só leitura", campo.texto === arquivo.texto && campo.soLeitura);
  conferir("o texto do campo já vem selecionado", campo.selecionado);
  await pagina.caixa(DIALOGO);
  await pagina.capturar("copia-negada");
  await pagina.clicar("Fechar");
  await pagina.semDialogo();
  return arquivo.texto;
}

async function importar(pagina, exportado) {
  const antes = await pagina.partida();
  const base = JSON.parse(exportado);
  const recebido = JSON.stringify({ ...base, players: ["Caio"], scores: {}, customCards: [...base.customCards, carta("custom-9", "Carta de teste três")] });

  await pagina.clicar("Importar");
  await ate("o modal de importar abrir", () => pagina.avaliar(`!!${CAMPO}`));
  await pagina.digitar(CAMPO, "{ quebrado");
  await pagina.clicar("Só somar cartas");
  await pagina.aviso("JSON inválido");
  conferir("JSON inválido avisa e mantém o texto no campo", (await pagina.avaliar(`${CAMPO}.value`)) === "{ quebrado");

  await pagina.escolherArquivo(recebido);
  conferir("escolher arquivo coloca o conteúdo no campo", true);
  await pagina.caixa(DIALOGO);
  await pagina.capturar("importar");
  await pagina.clicar("Só somar cartas");
  await pagina.semDialogo();
  const somada = await pagina.partida();
  conferir("Só somar acrescenta a carta nova e ignora a repetida", isDeepStrictEqual(somada.customCards.map((c) => c.id), ["custom-2", "custom-9"]), somada.customCards);
  conferir("Só somar não mexe em mais nada", isDeepStrictEqual({ ...somada, customCards: [] }, { ...antes, customCards: [] }));

  await pagina.clicar("Importar");
  await ate("o modal de importar abrir", () => pagina.avaliar(`!!${CAMPO}`));
  await pagina.escolherArquivo(recebido);
  await pagina.clicar("Substituir tudo");
  await pagina.semDialogo();
  const trocada = await pagina.partida();
  conferir("Substituir tudo troca jogadores e placar pelos do arquivo", isDeepStrictEqual([trocada.players, trocada.scores], [["Caio"], {}]), trocada);
}

/** O modal de importar precisa caber, com todos os botões ao alcance, em celular baixo e deitado. */
async function telasBaixas(pagina) {
  const cabe = async (altura) => {
    const { top, bottom } = await pagina.caixa(DIALOGO);
    return top >= 0 && bottom <= altura;
  };
  for (const [largura, altura] of [[360, 560], [740, 360]]) {
    await pagina.abrir(largura, altura);
    await pagina.clicar("Ajustes");
    await pagina.clicar("Importar");
    await ate("o modal de importar abrir", () => pagina.avaliar(`!!${CAMPO}`));
    conferir("o modal de importar cabe na tela", await cabe(altura));
    await pagina.capturar(`importar-${largura}x${altura}`);
    await pagina.digitar(CAMPO, "{ quebrado");
    await pagina.clicar("Só somar cartas");
    await pagina.aviso("JSON inválido");
    conferir("dá para alcançar o botão Só somar cartas", true);
  }
  // tira do Modal as duas classes que o fazem caber: se a conferência acima não notar, ela não protege nada
  await pagina.avaliar(`${DIALOGO}.classList.remove("max-h-full", "overflow-y-auto")`);
  conferir("sem a rolagem do Modal, a conferência acusa", !(await cabe(360)));
}

async function principal(args) {
  const flag = args.indexOf("--capturas");
  const capturas = flag < 0 ? null : args[flag + 1];
  if (capturas === undefined) throw new Error("Diga a pasta das imagens: --capturas <pasta>.");
  if (capturas) mkdirSync(capturas, { recursive: true });

  const temporaria = mkdtempSync(join(tmpdir(), "validar-fluxos-"));
  const servidor = await servir();
  try {
    const { enviar, fechar, errosDaPagina } = await abrirChrome(join(temporaria, "perfil"));
    try {
      const origem = `http://127.0.0.1:${servidor.address().port}/`;
      const pagina = await abrirPagina(enviar, { origem, temporaria, capturas });
      // negar também protege a área de transferência de quem roda o comando
      await enviar("Browser.setPermission", { permission: { name: "clipboard-write" }, setting: "denied", origin: origem });

      await pagina.abrir(390, 844);
      await biblioteca(pagina);
      await importar(pagina, await exportar(pagina));
      await telasBaixas(pagina);
      conferir("nenhum erro no console", errosDaPagina.length === 0, errosDaPagina);
    } finally {
      await fechar();
    }
  } finally {
    servidor.close();
    try {
      rmSync(temporaria, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      /* o Chrome ainda segurava o perfil: a pasta temporária some sozinha depois */
    }
  }
}

principal(process.argv.slice(2)).catch((erro) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exitCode = 1;
});
