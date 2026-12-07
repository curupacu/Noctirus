import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BotaoGoogle } from "../../components/BotaoGoogle/BotaoGoogle";
import { Button } from "../../components/Button/Button";
import { CampoLocalizacao } from "../../components/CampoLocalizacao/CampoLocalizacao";
import { ChoiceCard } from "../../components/ChoiceCard/ChoiceCard";
import { Input } from "../../components/Input/Input";
import { api } from "../../lib/api";
import { ativarAvisos, suportaAvisos } from "../../lib/avisosCelular";
import { auth } from "../../lib/firebase";
import { UFS } from "../../lib/localizacao";
import { useT } from "../../lib/idioma";
import { useTitulo } from "../../lib/useTitulo";
import { useAuth } from "./AuthContext";
import { CampoSenha, EntradaLayout, LogoEntrada } from "./EntradaLayout";
import { rotaInicial } from "./rotaInicial";
import { LABEL_AREA, OPCOES_AREA } from "../../lib/areas";

const AREAS = OPCOES_AREA;

// Etapas do cadastro (uma por tela, como na referência). O advogado tem uma a mais, pra
// escolher áreas e especialidades.
const ETAPAS = {
  cliente: ["papel", "dados", "local"],
  advogado: ["papel", "dados", "local", "atuacao"],
};

const MENSAGENS_ERRO_FIREBASE = {
  "auth/email-already-in-use": "Esse e-mail já tem conta na Nocturis. Entre ou recupere a senha.",
  "auth/invalid-email": "Esse e-mail não parece válido.",
  "auth/weak-password": "Escolha uma senha com pelo menos 6 caracteres.",
};

function IconeUsuario() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

export function CadastroPage() {
  useTitulo("Criar conta");
  const t = useT();
  const { cadastrar, loginComGoogle, atualizarRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [etapa, setEtapa] = useState(0);
  // "Sou advogado" (rodapé da Home) chega com ?perfil=advogado e já abre marcado.
  const [role, setRole] = useState(() =>
    new URLSearchParams(location.search).get("perfil") === "advogado" ? "advogado" : "cliente",
  );
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");
  const [telefone, setTelefone] = useState("");
  const [oabNumero, setOabNumero] = useState("");
  const [oabUf, setOabUf] = useState("");
  const [cidade, setCidade] = useState("");
  const [uf, setUf] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [areasAtuacao, setAreasAtuacao] = useState([]);
  const [categoriasPorArea, setCategoriasPorArea] = useState(null);
  const [erroCategorias, setErroCategorias] = useState(false);
  const [especialidades, setEspecialidades] = useState([]);
  const [aceitouPoliticaPrivacidade, setAceitouPoliticaPrivacidade] = useState(false);
  // Preenchido quando o cadastro vem via Google — pula e-mail/senha, porque o Firebase já
  // autenticou a pessoa (ver loginComGoogle/BotaoGoogle abaixo).
  const [contaGoogle, setContaGoogle] = useState(null);
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [concluido, setConcluido] = useState(null);

  const etapas = ETAPAS[role];
  const nomeEtapa = etapas[etapa];
  const ultima = etapa === etapas.length - 1;

  // Lista de especialidades (a mesma taxonomia da triagem). Se a API não responder (ex.:
  // Render acordando), a etapa de atuação avisa e deixa tentar de novo ou seguir só com a área.
  function carregarCategorias() {
    setErroCategorias(false);
    api
      .get("/triagem/perguntas")
      .then((dados) => setCategoriasPorArea(dados.categorias))
      .catch(() => setErroCategorias(true));
  }

  useEffect(carregarCategorias, []);

  // Chegou aqui vindo do botão "Entrar com Google" da LoginPage (conta sem role ainda) —
  // já está autenticado, não precisa abrir o popup de novo.
  useEffect(() => {
    if (location.state?.viaGoogle && auth.currentUser) {
      setContaGoogle(auth.currentUser);
      setNome(auth.currentUser.displayName || "");
    }
  }, [location.state]);

  // Logo depois de criar a conta é a melhor hora de perguntar dos avisos no celular (pedido
  // do usuário, 25/10/2026): a pessoa acabou de pedir ajuda e quer saber da resposta. Onde o
  // navegador não suporta (iPhone fora do app instalado), o painel explica como instalar.
  const perguntarAvisos = Boolean(concluido) && suportaAvisos() && Notification.permission === "default";
  const [ativandoAvisos, setAtivandoAvisos] = useState(false);

  // Depois do "Conta criada!", entra no app (sozinho, se não tiver a pergunta dos avisos).
  useEffect(() => {
    if (!concluido || perguntarAvisos) return;
    const timer = setTimeout(() => navigate(rotaInicial(concluido)), 1800);
    return () => clearTimeout(timer);
  }, [concluido, perguntarAvisos, navigate]);

  async function responderAvisos(ativar) {
    if (ativar) {
      setAtivandoAvisos(true);
      await ativarAvisos().catch(() => {});
    }
    navigate(rotaInicial(concluido));
  }

  async function cadastrarComGoogle() {
    setErro(null);
    try {
      const { user, role: roleExistente } = await loginComGoogle();
      if (roleExistente) {
        navigate(rotaInicial(roleExistente));
        return;
      }
      setContaGoogle(user);
      setNome(user.displayName || "");
      setEtapa(1);
    } catch {
      setErro(t("Não foi possível conectar com o Google"));
    }
  }

  function alternar(lista, setLista, valor) {
    setLista(lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor]);
  }

  function alternarArea(area) {
    const novas = areasAtuacao.includes(area) ? areasAtuacao.filter((a) => a !== area) : [...areasAtuacao, area];
    setAreasAtuacao(novas);
    // Especialidade de uma área desmarcada sai junto.
    const validas = novas.flatMap((a) => (categoriasPorArea?.[a] || []).map((c) => c.valor));
    setEspecialidades((atual) => atual.filter((e) => validas.includes(e)));
  }

  // Confere a etapa atual antes de avançar — o erro aparece na própria etapa, em vez de só
  // no fim do cadastro.
  function erroDaEtapa() {
    if (nomeEtapa === "dados") {
      if (nome.trim().length < 2) return "Informe seu nome.";
      if (!contaGoogle) {
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) return "Informe um e-mail válido.";
        if (senha.length < 6) return "A senha precisa ter pelo menos 6 caracteres.";
        if (senha !== senha2) return "As duas senhas não são iguais.";
      }
    }
    if (nomeEtapa === "local") {
      if (cidade.trim().length < 2 || !uf) return "Informe sua cidade e o estado.";
      if (role === "advogado") {
        if (!/^\d{4,7}$/.test(oabNumero.trim())) return "O número da OAB tem de 4 a 7 dígitos.";
        if (!oabUf) return "Escolha a UF da sua OAB.";
      }
    }
    if (nomeEtapa === "atuacao" && areasAtuacao.length === 0) {
      return "Escolha pelo menos uma área de atuação.";
    }
    return null;
  }

  function voltar() {
    setErro(null);
    if (etapa === 0) navigate("/");
    else setEtapa((e) => e - 1);
  }

  async function avancar(e) {
    e.preventDefault();
    const problema = erroDaEtapa();
    if (problema) {
      setErro(t(problema));
      return;
    }
    setErro(null);
    if (!ultima) {
      setEtapa((n) => n + 1);
      window.scrollTo({ top: 0 });
      return;
    }
    await criarConta();
  }

  async function criarConta() {
    setEnviando(true);
    // Só cria (e só desfaz em caso de erro) uma conta nova por e-mail/senha. A conta do
    // Google já existia antes desse formulário — se completar-cadastro falhar, não faz
    // sentido apagar o login Google da pessoa, só o cadastro na Nocturis não terminou.
    let usuarioCriado = null;
    try {
      if (!contaGoogle) {
        usuarioCriado = await cadastrar(email.trim(), senha);
      }

      await api.post("/auth/completar-cadastro", {
        role,
        nome: nome.trim(),
        telefone,
        aceitouPoliticaPrivacidade,
        localizacao: { cidade, uf },
        ...(role === "advogado"
          ? { oab: { numero: oabNumero.trim(), uf: oabUf }, areasAtuacao, especialidades, whatsapp }
          : {}),
      });

      const roleLogado = await atualizarRole();
      setConcluido(roleLogado || role);
    } catch (err) {
      if (usuarioCriado) {
        await usuarioCriado.delete().catch(() => {});
      }
      setErro(t(MENSAGENS_ERRO_FIREBASE[err.code] || err.message));
    } finally {
      setEnviando(false);
    }
  }

  const textoBotao = t(enviando ? "Criando conta..." : ultima ? "Criar conta" : "Continuar");

  return (
    <EntradaLayout
      voltar={voltar}
      rotuloVoltar={t(etapa === 0 ? "Voltar para o início" : "Etapa anterior")}
      progresso={(etapa + 1) / etapas.length}
    >
      <form className="entrada__form entrada__passo" key={nomeEtapa} onSubmit={avancar} noValidate>
        {nomeEtapa === "papel" && (
          <>
            <div>
              <LogoEntrada />
              <h1 className="entrada__titulo">{t("Vamos criar sua conta")}</h1>
              <p className="entrada__sub" style={{ margin: 0 }}>
                {t("É grátis. Primeiro, conte para nós quem é você.")}
              </p>
            </div>
            <div className="choice-grid">
              <ChoiceCard
                type="radio"
                name="role"
                label={t("Preciso de um advogado")}
                description={t("Conto meu caso e encontro quem atende perto de mim")}
                checked={role === "cliente"}
                onChange={() => setRole("cliente")}
              />
              <ChoiceCard
                type="radio"
                name="role"
                label={t("Sou advogado")}
                description={t("Quero receber casos da minha área")}
                checked={role === "advogado"}
                onChange={() => setRole("advogado")}
              />
            </div>
            {contaGoogle ? (
              <p className="entrada__sub" style={{ margin: 0 }}>
                {t("Conectado como")} <strong>{contaGoogle.email}</strong> {t("via Google.")}
              </p>
            ) : (
              <>
                <BotaoGoogle onClick={cadastrarComGoogle}>{t("Continuar com Google")}</BotaoGoogle>
                <p className="entrada__ou" style={{ margin: "4px 0 -20px" }}>
                  {t("ou")}
                </p>
              </>
            )}
          </>
        )}

        {nomeEtapa === "dados" && (
          <>
            <div>
              <h1 className="entrada__titulo">{t("Seus dados")}</h1>
              <p className="entrada__sub" style={{ margin: 0 }}>
                {t(role === "advogado"
                  ? "Seu nome aparece no seu perfil profissional. O e-mail é para você entrar."
                  : "Só você vê seus dados. O advogado só vê seu nome se aceitar seu pedido de contato.")}
              </p>
            </div>
            <Input
              label={t("Nome completo")}
              id="nome"
              autoComplete="name"
              placeholder={t("Como você se chama")}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
            {!contaGoogle && (
              <>
                <Input
                  label={t("E-mail")}
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={t("seu@email.com")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <CampoSenha
                  label={t("Senha")}
                  id="senha"
                  autoComplete="new-password"
                  placeholder={t("Pelo menos 6 caracteres")}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
                <CampoSenha
                  label={t("Confirme a senha")}
                  id="senha2"
                  autoComplete="new-password"
                  placeholder={t("Digite a senha de novo")}
                  value={senha2}
                  onChange={(e) => setSenha2(e.target.value)}
                />
              </>
            )}
            <Input
              label={t("Telefone (opcional)")}
              id="telefone"
              type="tel"
              autoComplete="tel"
              placeholder="(11) 90000-0000"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
            />
          </>
        )}

        {nomeEtapa === "local" && (
          <>
            <div>
              <h1 className="entrada__titulo">{t(role === "advogado" ? "Onde você atende?" : "Onde você mora?")}</h1>
              <p className="entrada__sub" style={{ margin: 0 }}>
                {t(role === "advogado"
                  ? "Os clientes da sua região veem você primeiro. Sua OAB fica em análise até a gente conferir no Cadastro Nacional dos Advogados."
                  : "Usamos sua cidade para mostrar primeiro os advogados perto de você.")}
              </p>
            </div>
            <CampoLocalizacao cidade={cidade} uf={uf} onCidade={setCidade} onUf={setUf} />
            {role === "advogado" && (
              <>
                <div className="row">
                  <Input
                    label={t("Número da OAB")}
                    id="oabNumero"
                    inputMode="numeric"
                    placeholder="123456"
                    value={oabNumero}
                    onChange={(e) => setOabNumero(e.target.value.replace(/\D/g, ""))}
                  />
                  <div className="input-group">
                    <label className="input-label" htmlFor="oabUf">
                      {t("UF da OAB")}
                    </label>
                    <select id="oabUf" className="input" value={oabUf} onChange={(e) => setOabUf(e.target.value)}>
                      <option value="">UF</option>
                      {UFS.map((sigla) => (
                        <option key={sigla} value={sigla}>
                          {sigla}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <Input
                  label={t("WhatsApp (opcional)")}
                  id="whatsapp"
                  type="tel"
                  placeholder="(11) 90000-0000"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                />
                <p className="entrada__sub" style={{ margin: 0, fontSize: 13 }}>
                  {t("O WhatsApp e o e-mail só são mostrados para o cliente quando você aceita o pedido dele.")}
                </p>
              </>
            )}
          </>
        )}

        {nomeEtapa === "atuacao" && (
          <>
            <div>
              <h1 className="entrada__titulo">{t("Em que você atua?")}</h1>
              <p className="entrada__sub" style={{ margin: 0 }}>
                {t("Escolha a área e, se quiser, as especialidades. É assim que os casos certos chegam até você.")}
              </p>
            </div>
            <div>
              <p className="chips__grupo" style={{ marginTop: 0 }}>
                {t("Áreas")}
              </p>
              <ul className="chips">
                {AREAS.map((area) => (
                  <li key={area.valor}>
                    <button
                      type="button"
                      className="chip-opcao"
                      aria-pressed={areasAtuacao.includes(area.valor)}
                      onClick={() => alternarArea(area.valor)}
                    >
                      {t(area.label)}
                    </button>
                  </li>
                ))}
              </ul>
              {areasAtuacao.length > 0 && !categoriasPorArea && (
                <p className="entrada__sub" style={{ margin: "16px 0 0" }}>
                  {erroCategorias ? (
                    <>
                      {t("Não deu para carregar as especialidades agora.")}{" "}
                      <button type="button" className="link-button" onClick={carregarCategorias}>
                        {t("Tentar de novo")}
                      </button>{" "}
                      {t("Ou siga só com a área e escolha depois, no seu perfil.")}
                    </>
                  ) : (
                    t("Carregando especialidades...")
                  )}
                </p>
              )}
              {categoriasPorArea &&
                areasAtuacao.map((area) => (
                <div key={area}>
                  <p className="chips__grupo">{t("Especialidades")} · {t(LABEL_AREA[area])}</p>
                  <ul className="chips">
                    {(categoriasPorArea?.[area] || []).map((c) => (
                      <li key={c.valor}>
                        <button
                          type="button"
                          className="chip-opcao"
                          aria-pressed={especialidades.includes(c.valor)}
                          onClick={() => alternar(especialidades, setEspecialidades, c.valor)}
                        >
                          {t(c.label)}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        )}

        {ultima && (
          <label className="entrada__consentimento">
            <input
              type="checkbox"
              checked={aceitouPoliticaPrivacidade}
              onChange={(e) => setAceitouPoliticaPrivacidade(e.target.checked)}
            />
            <span>
              {t("Li e aceito os")}{" "}
              <Link to="/termos" target="_blank" rel="noreferrer" className="entrada__link">
                {t("termos de uso")}
              </Link>{" "}
              {t("e a")}{" "}
              <Link to="/privacidade" target="_blank" rel="noreferrer" className="entrada__link">
                {t("política de privacidade")}
              </Link>
              .
            </span>
          </label>
        )}

        {erro && <p role="alert">{erro}</p>}

        {/* Na primeira etapa o botão fica logo depois do "ou" (Google ou e-mail); nas outras,
            preso no pé da tela no celular, como na referência. */}
        <div className={`entrada__acoes${nomeEtapa === "papel" ? "" : " entrada__acoes--fixas"}`}>
          <Button type="submit" disabled={enviando || (ultima && !aceitouPoliticaPrivacidade)}>
            {nomeEtapa === "papel" && !contaGoogle ? t("Continuar com e-mail") : textoBotao}
          </Button>
        </div>
      </form>

      {etapa === 0 && (
        <p className="entrada__rodape">
          {t("Já tem conta?")}{" "}
          <Link to="/login" className="entrada__link">
            {t("Entrar")}
          </Link>
        </p>
      )}

      {concluido && (
        <div className="entrada-sucesso" role="alertdialog" aria-labelledby="sucesso-titulo">
          <div className="entrada-sucesso__cartao">
            <div className="entrada-sucesso__icone">
              <IconeUsuario />
            </div>
            <h2 id="sucesso-titulo" className="entrada-sucesso__titulo">
              {t("Conta criada!")}
            </h2>
            <p className="entrada-sucesso__texto">
              {t(concluido === "advogado"
                ? "Sua OAB foi para análise. Enquanto isso, já dá para completar seu perfil."
                : "Estamos preparando seu painel...")}
            </p>
            {perguntarAvisos ? (
              <div className="entrada-sucesso__avisos">
                <p className="entrada-sucesso__texto">
                  <strong>{t("Quer receber avisos no celular?")}</strong>{" "}
                  {t(concluido === "advogado"
                    ? "A gente te avisa na hora quando um cliente pedir contato."
                    : "A gente te avisa na hora quando o advogado responder.")}
                </p>
                <Button variant="primary" onClick={() => responderAvisos(true)} disabled={ativandoAvisos}>
                  {t(ativandoAvisos ? "Ativando..." : "Ativar avisos")}
                </Button>
                <button type="button" className="link-button" onClick={() => responderAvisos(false)}>
                  {t("Agora não")}
                </button>
              </div>
            ) : (
              <div className="entrada-sucesso__girando" aria-hidden="true" />
            )}
          </div>
        </div>
      )}
    </EntradaLayout>
  );
}
