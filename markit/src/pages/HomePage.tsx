import LanguageSelect from "../components/LanguageSelect";
import { locale, t } from "../lib/i18n";
import { useEffect, useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { startDemo } from "../services/demo";
import { emitNavigate } from "../lib/events";
import Button from "../components/Button";
import Input from "../components/Input";
import { usersService } from "../services/users";

type FormView = "login" | "signup";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateEmail(value: string): string {
  if (!value) return "";
  return EMAIL_RE.test(value) ? "" : t("Enter a valid email address");
}

export default function HomePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormView>("login");

  // Already signed in (valid session cookie) — go straight to dashboard
  useEffect(() => {
    let cancelled = false;
    usersService
      .me()
      .then(() => !cancelled && navigate("/dashboard", { replace: true }))
      .catch(() => {
        // Not signed in (or server unreachable): stay on the login form.
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function onSwitchToSignup() {
    setPassword("");
    setEmailError("");
    setError("");
    setForm("signup");
  }

  function onSwitchToLogin() {
    setPassword("");
    setEmailError("");
    setError("");
    setForm("login");
  }

  function handleEmailBlur(e: FocusEvent<HTMLInputElement>) {
    if (form === "signup") setEmailError(validateEmail(e.currentTarget.value));
  }

  function handleEmailChange(e: ChangeEvent<HTMLInputElement>) {
    setEmail(e.target.value);
    if (form === "signup" && emailError) setEmailError(validateEmail(e.target.value));
  }

  function handleDemo() {
    try {
      startDemo();
      emitNavigate({ type: "all" });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Could not start demo"));
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await usersService.login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Login failed"));
    } finally {
      setLoading(false);
    }
  }

  const [name, setName] = useState("");

  async function handleSignup(e: FormEvent) {
    e.preventDefault();
    const err = validateEmail(email);
    if (err) { setEmailError(err); return; }
    setError("");
    setLoading(true);
    try {
      await usersService.register({ email, password, name: name || undefined });
      await usersService.login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Sign up failed"));
    } finally {
      setLoading(false);
    }
  }

  const passwordHelperText =
    password.length === 0
      ? t("Use 8+ characters with letters and numbers")
      : password.length < 8
      ? password.length === 7
        ? t("1 more character needed")
        : t("{count} more characters needed", { count: 8 - password.length })
      : t("Looks good!");

  return (
    // On phones the card fills the whole screen: no outer padding, border, radius or shadow.
    <main className="flex flex-col items-center justify-center min-h-screen max-md:min-h-dvh gap-6 max-md:gap-0 bg-stone-100 max-md:bg-white p-2 max-md:p-0">
      <div className="overflow-hidden grid grid-cols-1 md:grid-cols-5 grid-rows-[auto_1fr] md:grid-rows-1 w-full max-w-4xl max-md:min-h-dvh md:border md:border-stone-200 md:rounded-4xl md:shadow-xl">
        <div className="relative row-span-1 col-span-1 md:col-span-2 bg-stone-50 md:border-r md:border-stone-200 py-14 px-6 items-end flex flex-col gap-4 overflow-hidden">
          <img src="/logo.svg" className="w-1/2" />
          <h4 className="text-right">
            {locale === "pt-BR" ? <>Salve seus <strong className="text-teal-700">links</strong> onde e quando quiser.</> : <>Book<span className="font-bold">mark <span className="text-teal-600">it</span></span> wherever, whenever.</>}
          </h4>
          <img src={form == "login" ? "/float.svg" : "/clumsy.svg"} className="welcome-character " />
        </div>
        <div className="flex flex-col row-span-1 col-span-1 md:col-span-3 px-8 md:px-14 py-6 md:py-10 bg-white">
          <LanguageSelect />
          <div className="flex flex-col gap-2 mt-3 mb-6">
            <h2 className="font-bold text-3xl font-brand">
              {form == "login" ? t("Welcome back!") : t("Create an account")}
            </h2>
            <h4 className="text-stone-600">
              {form == "login" ? t("Sign in to your account") : t("Start organizing your links today")}
              
            </h4>
          </div>
          {form == "login" ? 
            <>
              <form onSubmit={handleLogin} id="signInForm" className="flex flex-col gap-1 mb-4">
                <Input
                  label={t("Email")}
                  type="email"
                  value={email}
                  onChange={handleEmailChange}
                  required
                />
                <Input
                  label={t("Password")}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                {error && (
                  <p className="text-sm text-red-500 text-center -mt-1">{error}</p>
                )}
              </form>

              <Button type="submit" form="signInForm" loading={loading} className="w-full mt-2 justify-center" size="lg">
                {t("Sign in")}
              </Button>
              <div className="text-sm text-stone-600 grid grid-cols-[1fr_3fr_1fr] grid-rows-1 gap-2 py-4 justify-center items-center text-center">
                <div className="divisor" />
                <p className="">{t("Don't have an account?")}</p>
                <div className="divisor" />
              </div>
              <Button variant="secondary" className="justify-center" onClick={onSwitchToSignup} size="lg">{t("Create account")}</Button>
              <p className="mt-2 text-center text-sm text-stone-500">{t("or")}</p>
              <Button variant="secondary" size="lg" disabled={loading} onClick={handleDemo} className="mt-3 justify-center text-teal-800">
                {t("Try the demo")}
              </Button>
              <p className="mt-2 text-center text-sm text-stone-500">{t("No account needed. Changes stay in this tab.")}</p>
            </>
            :
            <>
              <form onSubmit={handleSignup} id="signUpForm" className="flex flex-col gap-1 mb-4">
                <Input
                  label={t("Name")}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <Input
                  label={t("Email")}
                  type="email"
                  value={email}
                  error={emailError}
                  onChange={handleEmailChange}
                  onBlur={handleEmailBlur}
                  required
                />
                <Input
                  label={t("Password")}
                  type="password"
                  value={password}
                  helperText={passwordHelperText}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                {error && (
                  <p className="text-sm text-red-500 text-center -mt-1">{error}</p>
                )}
              </form>
              
              <Button size="lg" type="submit" form="signUpForm" loading={loading} className="w-full mt-2 justify-center">
                {t("Sign up")}
              </Button>
        
              <div className="text-sm text-stone-600 flex gap-2 py-4 justify-center items-center text-center">
                <div className="divisor" />
                {t("Already have an account?")}
                <div className="divisor" />
              </div>
              <Button size="lg" variant="secondary" className="justify-center" onClick={onSwitchToLogin}>{t("Log in")}</Button>
            </>
          }
        </div>
      </div>
    </main>
  );
}
