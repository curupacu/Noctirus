import { useEffect, useRef } from "react";
import { useT } from "../../lib/idioma";
import { redefinirAcessibilidade, salvarPreferencia, usePreferencias } from "../../lib/preferencias";
import { Button } from "../Button/Button";
import "./Acessibilidade.css";

// Nome de cada idioma escrito nele mesmo, para quem não lê português achar o seu.
const IDIOMAS = [
  { valor: "pt", label: "Português" },
  { valor: "en", label: "English" },
  { valor: "es", label: "Español" },
];

const TAMANHOS = [
  { valor: "normal", label: "Normal" },
  { valor: "grande", label: "Grande" },
  { valor: "maior", label: "Maior" },
];

export function IconeAcessibilidade() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM4 8l8 2 8-2M12 10v5m0 0-3 7m3-7 3 7" />
    </svg>
  );
}

export function Chave({ id, ligada, onMudar, titulo, texto }) {
  const t = useT();
  return (
    <div className="config__linha">
      <div className="config__linha-texto">
        <label htmlFor={id}>{t(titulo)}</label>
        <p>{t(texto)}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={ligada}
        className={`config__chave${ligada ? " config__chave--ligada" : ""}`}
        onClick={() => onMudar(!ligada)}
      >
        <span className="config__chave-bolinha" />
      </button>
    </div>
  );
}

// As opções de acessibilidade. Usadas nas Configurações e no painel que abre pelo botão
// da home, do login e do cadastro (06/12/2026), para quem ainda não entrou na conta.
// `prefixo` separa os ids quando as duas versões existem na mesma página.
export function OpcoesAcessibilidade({ prefixo = "config" }) {
  const prefs = usePreferencias();
  const t = useT();
  const temVoz = typeof window !== "undefined" && "speechSynthesis" in window;

  return (
    <>
      <div className="config__linha config__linha--coluna">
        <div className="config__linha-texto">
          <strong id={`${prefixo}-idioma`}>{t("Idioma")}</strong>
          <p>{t("Troca o idioma da página inicial, da entrada, dos menus e da triagem.")}</p>
        </div>
        <div className="config__tamanhos" role="radiogroup" aria-labelledby={`${prefixo}-idioma`}>
          {IDIOMAS.map(({ valor, label }) => (
            <button
              key={valor}
              type="button"
              role="radio"
              lang={valor === "pt" ? "pt-BR" : valor}
              aria-checked={prefs.idioma === valor}
              className={`config__tamanho config__idioma${prefs.idioma === valor ? " config__tamanho--ativo" : ""}`}
              onClick={() => salvarPreferencia("idioma", valor)}
            >
              <span aria-hidden="true">{valor.toUpperCase()}</span>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="config__linha config__linha--coluna">
        <div className="config__linha-texto">
          <strong id={`${prefixo}-texto`}>{t("Tamanho do texto")}</strong>
          <p>{t("Deixa as letras e os botões do site inteiro maiores.")}</p>
        </div>
        <div className="config__tamanhos" role="radiogroup" aria-labelledby={`${prefixo}-texto`}>
          {TAMANHOS.map(({ valor, label }) => (
            <button
              key={valor}
              type="button"
              role="radio"
              aria-checked={prefs.texto === valor}
              className={`config__tamanho config__tamanho--${valor}${prefs.texto === valor ? " config__tamanho--ativo" : ""}`}
              onClick={() => salvarPreferencia("texto", valor)}
            >
              <span aria-hidden="true">Aa</span>
              {t(label)}
            </button>
          ))}
        </div>
      </div>

      <Chave
        id={`${prefixo}-movimento`}
        ligada={prefs.movimento === "reduzido"}
        onMudar={(ligada) => salvarPreferencia("movimento", ligada ? "reduzido" : "normal")}
        titulo="Reduzir animações"
        texto="Tira as transições, os efeitos de entrada e a coruja animada."
      />

      <Chave
        id={`${prefixo}-negrito`}
        ligada={prefs.negrito}
        onMudar={(ligada) => salvarPreferencia("negrito", ligada)}
        titulo="Texto em negrito"
        texto="Deixa os textos mais grossos, mais fáceis de ler."
      />

      <Chave
        id={`${prefixo}-contraste`}
        ligada={prefs.contraste}
        onMudar={(ligada) => salvarPreferencia("contraste", ligada)}
        titulo="Contraste reforçado"
        texto="Escurece os textos mais claros e as bordas."
      />

      {temVoz && (
        <Chave
          id={`${prefixo}-ouvir`}
          ligada={prefs.ouvir}
          onMudar={(ligada) => salvarPreferencia("ouvir", ligada)}
          titulo="Ouvir os textos"
          texto="Mostra um botão para ouvir em voz alta o resultado da triagem e o perfil dos advogados."
        />
      )}

      <div className="config__linha">
        <div className="config__linha-texto">
          <strong>{t("Voltar ao padrão")}</strong>
          <p>{t("Desfaz todos os ajustes de acessibilidade.")}</p>
        </div>
        <Button variant="secondary" onClick={redefinirAcessibilidade}>
          {t("Redefinir")}
        </Button>
      </div>
    </>
  );
}

// Botão "Acessibilidade" das telas de antes do login. Abre um <dialog> nativo, que já
// prende o foco dentro dele e fecha com Esc. `tom` = "escuro" (sobre o marrom da home)
// ou "claro" (sobre o creme do login e do cadastro).
export function BotaoAcessibilidade({ tom = "claro", className = "" }) {
  const dialogo = useRef(null);
  const t = useT();

  useEffect(() => {
    const el = dialogo.current;
    if (!el) return undefined;
    // Clique no fundo escuro (fora do cartão) fecha.
    function cliqueFora(evento) {
      if (evento.target === el) el.close();
    }
    el.addEventListener("click", cliqueFora);
    return () => el.removeEventListener("click", cliqueFora);
  }, []);

  return (
    <>
      <button
        type="button"
        className={`botao-a11y botao-a11y--${tom} ${className}`.trim()}
        onClick={() => dialogo.current?.showModal()}
        aria-haspopup="dialog"
      >
        <IconeAcessibilidade />
        <span className="botao-a11y__texto">{t("Acessibilidade")}</span>
      </button>

      <dialog ref={dialogo} className="painel-a11y" aria-labelledby="painel-a11y-titulo">
        <div className="painel-a11y__cartao">
          <div className="painel-a11y__topo">
            <h2 id="painel-a11y-titulo" className="painel-a11y__titulo">
              <span className="painel-a11y__icone">
                <IconeAcessibilidade />
              </span>
              {t("Acessibilidade")}
            </h2>
            <button
              type="button"
              className="painel-a11y__fechar"
              onClick={() => dialogo.current?.close()}
              aria-label={t("Fechar")}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <p className="painel-a11y__nota">{t("Os ajustes valem para o site inteiro e ficam salvos neste aparelho.")}</p>
          <OpcoesAcessibilidade prefixo="painel-a11y" />
        </div>
      </dialog>
    </>
  );
}
