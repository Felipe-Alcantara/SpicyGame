import { useEffect, useRef, useState } from "react";
import { BackgroundFX } from "../layout/BackgroundFX";
import { Button } from "../ui/Button";
import { Card, CardContent } from "../ui/Card";

/**
 * Aviso de conteúdo adulto, no lugar do jogo: nenhuma carta é renderizada antes
 * da confirmação. É só um aviso, não controle de acesso: o texto das cartas
 * continua no bundle público.
 */
export function AgeGate({ onConfirm }: { onConfirm: () => void }) {
  const [left, setLeft] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);

  // o foco começa no título para o leitor de tela anunciar o aviso; o Tab segue para os botões
  useEffect(() => {
    title.current?.focus();
  }, [left]);

  return (
    <main className="flex min-h-screen items-center justify-center p-4 text-rose-50 selection:bg-rose-500/40">
      <BackgroundFX />
      <Card className="w-full max-w-md">
        <CardContent className="space-y-4">
          <h1 ref={title} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
            {left ? "Tudo bem" : "Só para maiores de 18 anos"}
          </h1>
          {left ? (
            <>
              <p className="text-sm text-rose-100/80">Pode fechar esta aba.</p>
              <Button variant="secondary" onClick={() => setLeft(false)}>
                Voltar ao aviso
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm text-rose-100/80">
                O Spicy Game é um jogo de cartas com conteúdo adulto, escrito para duas pessoas que
                já se conhecem e estão de acordo.
              </p>
              <p className="text-sm text-rose-100/80">
                Regra da casa: qualquer um pode passar a vez a qualquer momento.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="lg" onClick={onConfirm}>
                  Tenho 18 anos ou mais e estou de acordo
                </Button>
                <Button size="lg" variant="secondary" onClick={() => setLeft(true)}>
                  Sair
                </Button>
              </div>
              <p className="text-xs text-rose-100/80">A confirmação fica salva só neste navegador.</p>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
