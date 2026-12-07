import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BotaoGoogle } from "../../components/BotaoGoogle/BotaoGoogle";
import { Button } from "../../components/Button/Button";
import { Input } from "../../components/Input/Input";
import { useT } from "../../lib/idioma";
import { useTitulo } from "../../lib/useTitulo";
import { useAuth } from "./AuthContext";
import { CampoSenha, EntradaLayout, LogoEntrada } from "./EntradaLayout";
import { rotaInicial } from "./rotaInicial";

export function LoginPage() {
  useTitulo("Entrar");
  const t = useT();
  const { login, loginComGoogle } = useAuth();
  const navigate = useNavigate();
  // Veio de uma tela que exige conta (ex.: /triagem): explica e volta pra lá depois.
  const voltarPara = useLocation().state?.voltarPara;

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const roleLogado = await login(email, senha);
      navigate(voltarPara || rotaInicial(roleLogado));
    } catch {
      setErro(t("E-mail ou senha inválidos"));
    } finally {
      setEnviando(false);
    }
  }

  // Conta Google sem role (primeira vez por aqui) — manda completar o cadastro em vez de
  // travar num erro; o Firebase já criou a conta sozinho, não tem "não encontrado" com
  // provider federado. viaGoogle no state evita pedir pra logar de novo lá na CadastroPage.
  async function entrarComGoogle() {
    setErro(null);
    setEnviando(true);
    try {
      const { role: roleLogado } = await loginComGoogle();
      if (roleLogado) {
        navigate(voltarPara || rotaInicial(roleLogado));
      } else {
        navigate("/cadastro", { state: { viaGoogle: true } });
      }
    } catch {
      setErro(t("Não foi possível entrar com o Google"));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <EntradaLayout voltar="/" rotuloVoltar={t("Voltar para o início")}>
      <LogoEntrada />
      <h1 className="entrada__titulo">{t(voltarPara ? "Entre para continuar" : "Que bom te ver de novo")}</h1>
      <p className="entrada__sub">
        {voltarPara ? (
          <>
            {t("Essa parte precisa de uma conta. Entre, ou")} <Link to="/cadastro">{t("crie uma conta grátis")}</Link>.
          </>
        ) : (
          t("Entre para acompanhar sua triagem e seus pedidos de contato.")
        )}
      </p>

      <BotaoGoogle onClick={entrarComGoogle} disabled={enviando}>
        {t("Continuar com Google")}
      </BotaoGoogle>

      <p className="entrada__ou">{t("ou entre com e-mail")}</p>

      <form className="entrada__form" onSubmit={entrar}>
        <Input
          label={t("E-mail")}
          id="email"
          type="email"
          autoComplete="email"
          placeholder={t("seu@email.com")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <CampoSenha
          label={t("Senha")}
          id="senha"
          autoComplete="current-password"
          placeholder={t("Sua senha")}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          required
        />
        <Link to="/recuperar-senha" state={{ email }} className="entrada__esqueci">
          {t("Esqueci minha senha")}
        </Link>

        {erro && <p role="alert">{erro}</p>}

        <Button type="submit" disabled={enviando}>
          {t(enviando ? "Entrando..." : "Entrar")}
        </Button>
      </form>

      <p className="entrada__rodape">
        {t("Ainda não tem conta?")}{" "}
        <Link to="/cadastro" className="entrada__link">
          {t("Criar conta grátis")}
        </Link>
      </p>
    </EntradaLayout>
  );
}
