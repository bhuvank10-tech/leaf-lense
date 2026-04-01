import { useLanguage } from "@/contexts/LanguageContext";
import { Language, languageNames } from "@/lib/translations";
import { Globe } from "lucide-react";

const languages: Language[] = ["en", "ta", "te", "hi"];

const LanguageBar = () => {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center gap-1 bg-card/80 backdrop-blur-md border-b border-border px-4 py-2">
      <Globe className="h-4 w-4 text-primary mr-2" />
      {languages.map((lang) => (
        <button
          key={lang}
          onClick={() => setLanguage(lang)}
          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
            language === lang
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          {languageNames[lang]}
        </button>
      ))}
    </div>
  );
};

export default LanguageBar;
