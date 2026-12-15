import { Globe } from "iconoir-react";
import { locale, setLocale, t } from "../lib/i18n";

export default function LanguageSelect() {
  return (
    <label className="inline-flex items-center gap-2 self-end text-sm text-stone-600">
      <Globe width={16} height={16} aria-hidden />
      <select
        aria-label={t("Language")}
        className="cursor-pointer rounded-lg bg-transparent py-1 outline-teal-500"
        value={locale}
        onChange={event => setLocale(event.target.value === "pt-BR" ? "pt-BR" : "en-US")}
      >
        <option lang="en" value="en-US">English</option>
        <option lang="pt-BR" value="pt-BR">Português (Brasil)</option>
      </select>
    </label>
  );
}
