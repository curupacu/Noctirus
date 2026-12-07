import { useEffect, useState } from "react";
import { EsqueletoPagina } from "../../components/Esqueleto/Esqueleto";
import { Link, useLocation, useParams } from "react-router-dom";
import { AdvogadoCard, AdvogadoDestaque } from "../../components/AdvogadoCard/AdvogadoCard";
import { BotaoOuvir } from "../../components/BotaoOuvir/BotaoOuvir";
import { Loading } from "../../components/Loading/Loading";
import { api } from "../../lib/api";
import { useT } from "../../lib/idioma";
import { movimentoReduzido, usePreferencias } from "../../lib/preferencias";
import { useTitulo } from "../../lib/useTitulo";
import "../painel/PainelPage.css";
import { LABEL_AREA_CURTO as LABEL_AREA } from "../../lib/areas";

// Mesma foto do destaque do painel do cliente (Unsplash).
const FOTO_DESTAQUE =
  "https://images.unsplash.com/photo-1631217875019-8cb2649c3478?auto=format&fit=crop&w=720&h=560&q=75";


export function ResultadoPage() {
  useTitulo("Resultado da triagem");
  const t = useT();
  const { idioma } = usePreferencias();
  const { id } = useParams();
  const location = useLocation();
  const [resultado, setResultado] = useState(location.state?.resultado || null);
  const [erro, setErro] = useState(null);
  const [catalogoCategorias, setCatalogoCategorias] = useState(null);
  const [categorias, setCategorias] = useState(resultado?.categorias || []);
  const [advogados, setAdvogados] = useState(resultado?.advogados || null);
  // Cidade/UF do cliente usada no filtro (RF008); null = cadastro antigo sem cidade.
  const [regiao, setRegiao] = useState(resultado?.regiao ?? null);

  // Pequena pausa (com a coruja de loading) antes de revelar a lista de advogados —
  // mesmo com a resposta pronta na hora, um instante de "procurando" faz o resultado
  // parecer conquistado, não só carregado (referência: reveal de match do Tinder).
  // Só acontece uma vez por triagem — marcar/desmarcar categoria não deve re-revelar.
  const [revelando, setRevelando] = useState(true);
  const [verTodos, setVerTodos] = useState(false);

  const temResultado = Boolean(resultado);

  useEffect(() => {
    // Depende do booleano `temResultado`, não da referência de `resultado` — o efeito de
    // busca abaixo pode chamar `setResultado` mais de uma vez com objetos diferentes (em
    // StrictMode/dev, o efeito de fetch roda em dobro), o que trocaria a referência de
    // novo. Um booleano não oscila de volta pra `false` depois de virar `true`, então
    // esse efeito só dispara de verdade uma vez — sem precisar de guarda por ref (uma
    // guarda por ref aqui quebrava o caso de vir com `location.state.resultado` já
    // preenchido: `temResultado` já nasce `true`, o efeito roda dentro da simulação de
    // remount do StrictMode, o timer da primeira invocação é cancelado no cleanup e a
    // guarda impedia a segunda invocação de armar um novo, travando "Revelando..." pra
    // sempre — achado ao vivo, 18/08).
    if (!temResultado) return;

    if (movimentoReduzido()) {
      setRevelando(false);
      return;
    }
    const timer = setTimeout(() => setRevelando(false), 900);
    return () => clearTimeout(timer);
  }, [temResultado]);

  useEffect(() => {
    if (resultado) return;
    api
      .get(`/triagem/${id}`)
      .then((dados) => {
        setResultado(dados);
        setCategorias(dados.categorias || []);
        setAdvogados(dados.advogados || []);
        setRegiao(dados.regiao ?? null);
      })
      .catch((err) => setErro(err.message));
  }, [id, resultado]);

  useEffect(() => {
    api.get("/triagem/perguntas").then((dados) => setCatalogoCategorias(dados.categorias));
  }, []);

  // Marcar/desmarcar categorias reordena a lista de advogados abaixo, priorizando quem
  // tem `especialidades` compatíveis com o que o cliente ajustou — senão os pills ficavam
  // clicáveis sem nenhum efeito visível. Recalcula pela própria triagem (não pela lista
  // pública), que é quem sabe a cidade do cliente.
  useEffect(() => {
    if (!resultado || resultado.areaClassificada === "indefinido") return;
    const params = new URLSearchParams({ categorias: categorias.join(",") });
    api.get(`/triagem/${id}?${params.toString()}`).then((dados) => {
      setAdvogados(dados.advogados || []);
      setRegiao(dados.regiao ?? null);
    });
  }, [categorias, resultado, id]);

  if (erro) return <p role="alert">{erro}</p>;
  if (!resultado) return <EsqueletoPagina />;

  const opcoesDaArea = catalogoCategorias?.[resultado.areaClassificada] || [];
  const catalogoEspecialidades = Object.fromEntries(
    Object.values(catalogoCategorias || {})
      .flat()
      .map((c) => [c.valor, c.label]),
  );

  function alternarCategoria(valor) {
    setCategorias((atual) => (atual.includes(valor) ? atual.filter((c) => c !== valor) : [...atual, valor]));
  }

  const area = t(LABEL_AREA[resultado.areaClassificada] || resultado.areaClassificada);
  const especialidadeBruta = catalogoEspecialidades[resultado.especialidade || resultado.categorias?.[0]];
  const especialidade = especialidadeBruta && t(especialidadeBruta);
  const qtd = advogados?.length ?? 0;
  const indefinido = resultado.areaClassificada === "indefinido";
  const procurando = !indefinido && (advogados === null || revelando);
  const tituloDestaque = indefinido
    ? t("Não deu para identificar a área")
    : especialidade || { en: `${area} case`, es: `Caso ${area.toLowerCase()}` }[idioma] || `Caso ${area.toLowerCase()}`;
  // Frase com plural, montada por idioma (o dicionário só cobre textos fixos).
  const emRegiao = regiao ? { en: ` in ${regiao.uf}`, es: ` en ${regiao.uf}` }[idioma] || ` em ${regiao.uf}` : "";
  const frasesQtd = {
    en: `${qtd} lawyer${qtd === 1 ? "" : "s"} handle${qtd === 1 ? "s" : ""} this matter${emRegiao}. Pick one and request contact.`,
    es: `${qtd} abogado${qtd === 1 ? "" : "s"} atiende${qtd === 1 ? "" : "n"} este asunto${emRegiao}. Elige uno y pide contacto.`,
  };
  const textoDestaque = indefinido
    ? t("Tente uma nova triagem contando um pouco mais sobre o que aconteceu.")
    : procurando
      ? t("Procurando advogados que atendem esse assunto...")
      : qtd > 0
        ? frasesQtd[idioma] || `${qtd} advogado${qtd === 1 ? "" : "s"} atende${qtd === 1 ? "" : "m"} esse assunto${emRegiao}. Escolha um e peça contato.`
        : t("Ainda não temos advogado aprovado para esse assunto na sua região.");

  return (
    <main className="painel resultado">
      <p className="painel__ola">{t("Triagem concluída")}</p>
      <h1 className="painel__titulo">{t("O que encontramos no seu caso")}</h1>

      {/* Cartão de destaque: o assunto identificado em letra grande e quantos advogados
          atendem — o resto (categorias, justificativa) fica em segundo plano. */}
      <section className="destaque hero-reveal">
        <img className="destaque__foto" src={FOTO_DESTAQUE} alt="" loading="lazy" />
        <div className="destaque__corpo">
          <span className="destaque__etiqueta">
            {area} · {t(resultado.origem === "ia" ? "identificado por IA" : resultado.origem === "cliente" ? "escolhido por você" : "identificado por regras")}
          </span>
          <h2 className="destaque__titulo">{tituloDestaque}</h2>
          <p className="destaque__texto">{textoDestaque}</p>
          <div className="destaque__acoes">
            {!indefinido && qtd > 0 && (
              <a href="#advogados" className="button button--primary">
                {t("Ver advogados")} <span className="button__arrow">↓</span>
              </a>
            )}
            <Link to="/triagem" className={indefinido ? "button button--primary" : "destaque__link"}>
              {t(indefinido ? "Fazer nova triagem" : "Contar outro caso")}
            </Link>
            <BotaoOuvir
              className="destaque__link"
              texto={procurando ? "" : `${tituloDestaque}. ${textoDestaque}`}
            />
          </div>
        </div>
      </section>

      {/* Ajuste fino fica recolhido — antes eram ~20 chips logo no topo da tela. */}
      {opcoesDaArea.length > 0 && (
        <details className="card resultado__ajuste">
          <summary>{t("Não é bem isso? Ajustar o assunto")}</summary>
          <p className="text-muted">{t("Marque o que mais combina com o seu caso. A lista de advogados se reorganiza.")}</p>
          <div className="pill-toggle">
            {opcoesDaArea.map((c) => {
              const selecionada = categorias.includes(c.valor);
              return (
                <button
                  key={c.valor}
                  type="button"
                  className={`pill-toggle__item${selecionada ? " pill-toggle__item--active" : ""}`}
                  aria-pressed={selecionada}
                  onClick={() => alternarCategoria(c.valor)}
                >
                  {t(c.label)}
                </button>
              );
            })}
          </div>
        </details>
      )}

      <div className="section-heading" id="advogados">
        <h2>{t("Os mais compatíveis com o seu caso")}</h2>
      </div>
      {regiao && resultado.areaClassificada !== "indefinido" && (
        <p className="text-muted resultado__criterio">
          {t("Escolhidos pelo assunto que você contou e por atenderem em")} {regiao.uf}
          {regiao.cidade ? `, ${t("começando por")} ${regiao.cidade}` : ""}.
        </p>
      )}
      {!regiao && resultado.areaClassificada !== "indefinido" && (
        <div className="card stack">
          <strong>{t("Informe sua cidade para ver advogados perto de você")}</strong>
          <p className="text-muted" style={{ margin: 0 }}>
            {t("Por enquanto mostramos advogados de todos os estados.")}
          </p>
          <Link to="/perfil" className="button button--secondary">
            {t("Informar minha cidade")}
          </Link>
        </div>
      )}
      {advogados && revelando && <Loading>{t("Revelando advogados compatíveis...")}</Loading>}
      {advogados && !revelando && advogados.length === 0 && (
        <div className="card stack">
          <strong>
            {resultado.areaClassificada === "indefinido"
              ? t("Não deu para identificar a área do seu caso.")
              : `${t("Ainda não temos advogado aprovado para esse assunto")}${emRegiao}.`}
          </strong>
          <p className="text-muted" style={{ margin: 0 }}>
            {resultado.areaClassificada === "indefinido"
              ? t("Tente uma nova triagem contando um pouco mais sobre o que aconteceu.")
              : t("A Nocturis ainda está crescendo na sua região. Quando um advogado desse assunto se cadastrar perto de você, ele aparece aqui.")}
          </p>
        </div>
      )}
      {advogados && !revelando && advogados.length > 0 && (
        <>
          <ul className="resultado__destaques">
            {advogados.slice(0, 3).map((adv, i) => (
              <li key={adv.uid} className="step-enter" style={{ animationDelay: `${i * 80}ms` }}>
                <AdvogadoDestaque advogado={adv} catalogoEspecialidades={catalogoEspecialidades} triagemId={id} />
              </li>
            ))}
          </ul>

          {advogados.length > 3 && !verTodos && (
            <button type="button" className="button button--secondary resultado__ver-mais" onClick={() => setVerTodos(true)}>
              {{
                en: `See ${advogados.length - 3} more matching lawyer${advogados.length - 3 === 1 ? "" : "s"}`,
                es: `Ver ${advogados.length - 3} abogado${advogados.length - 3 === 1 ? "" : "s"} compatible${advogados.length - 3 === 1 ? "" : "s"} más`,
              }[idioma] ||
                `Ver outros ${advogados.length - 3} advogado${advogados.length - 3 === 1 ? "" : "s"} compatíve${advogados.length - 3 === 1 ? "l" : "is"}`}
            </button>
          )}

          {verTodos && (
            <>
              <div className="section-heading">
                <h2>{t("Outros advogados compatíveis")}</h2>
              </div>
              <ul className="advogados-lista">
                {advogados.slice(3).map((adv) => (
                  <li key={adv.uid}>
                    <AdvogadoCard advogado={adv} catalogoEspecialidades={catalogoEspecialidades} triagemId={id} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

    </main>
  );
}
