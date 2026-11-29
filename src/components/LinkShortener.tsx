import { useEffect, useRef, useState } from "react";
import { Send, Link, QrCode, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import ResultCard from "./ResultCard";
import RecentLinks from "./RecentLinks";
import { shortenUrl, resolvedShortUrl } from "@/lib/api";
import { normalizeUrl } from "@/lib/url";
import {
  clearRecentLinks,
  readRecentLinks,
  RECENT_LINKS_KEY,
  saveRecentLink,
  type RecentLink,
} from "@/lib/history";

interface ShortenResult {
  originalUrl: string;
  shortUrl?: string;
  qrCode?: string;
}

const LinkShortener = () => {
  const [url, setUrl] = useState("");
  const [shortenLink, setShortenLink] = useState(true);
  const [generateQR, setGenerateQR] = useState(false);
  const [result, setResult] = useState<ShortenResult | null>(null);
  const [links, setLinks] = useState<RecentLink[]>(() => readRecentLinks());
  const [isProcessing, setIsProcessing] = useState(false);
  const generationRef = useRef(0);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === null || event.key === RECENT_LINKS_KEY) {
        generationRef.current += 1;
        setLinks(readRecentLinks());
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const normalized = normalizeUrl(url);
    if (!normalized) {
      toast({
        title: "URL inválida",
        description: "Informe uma URL válida com http ou https.",
        variant: "destructive",
      });
      return;
    }

    if (!shortenLink && !generateQR) {
      toast({
        title: "Selecione uma opção",
        description: "Escolha ao menos uma opção: encurtar link ou gerar QR Code.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    const generation = generationRef.current;

    try {
      const next: ShortenResult = { originalUrl: normalized };

      if (shortenLink) {
        const data = await shortenUrl({ url: normalized });
        const shortUrl = resolvedShortUrl(data);
        if (!shortUrl) throw new Error("Resposta inesperada do servidor.");
        next.shortUrl = shortUrl;
        if (generation === generationRef.current) {
          setLinks(
            saveRecentLink({
              code: data.code || "",
              shortUrl,
            }),
          );
        }
      }

      if (generateQR) {
        next.qrCode = `data:image/svg+xml,${encodeURIComponent(`
          <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
            <rect width="200" height="200" fill="white"/>
            <rect x="20" y="20" width="160" height="160" fill="black"/>
            <rect x="40" y="40" width="120" height="120" fill="white"/>
            <text x="100" y="110" text-anchor="middle" fill="black" font-size="14">QR Code</text>
          </svg>
        `)}`;
      }

      setResult(next);
      toast({
        title: "Sucesso!",
        description: "Link processado com sucesso.",
      });
    } catch (error) {
      toast({
        title: "Não foi possível encurtar o link",
        description: error instanceof Error ? error.message : "Algo deu errado. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClear = () => {
    generationRef.current += 1;
    const removed = clearRecentLinks();
    setLinks(readRecentLinks());
    if (!removed) {
      toast({
        title: "Não foi possível limpar o histórico",
        description: "Os links salvos podem permanecer neste navegador.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Input
            type="text"
            inputMode="url"
            aria-label="URL longa"
            placeholder="Cole sua URL aqui..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="link-input text-lg"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="selector-button"
            data-selected={shortenLink}
            onClick={() => setShortenLink(!shortenLink)}
          >
            <Link className="w-4 h-4 mr-2" />
            Encurtar Link
            {shortenLink && <Check className="w-4 h-4 ml-2" />}
          </button>

          <button
            type="button"
            className="selector-button"
            data-selected={generateQR}
            onClick={() => setGenerateQR(!generateQR)}
          >
            <QrCode className="w-4 h-4 mr-2" />
            Gerar QR Code
            {generateQR && <Check className="w-4 h-4 ml-2" />}
          </button>
        </div>

        <div className="flex justify-center">
          <Button type="submit" className="send-button" disabled={isProcessing}>
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </form>

      {result && <ResultCard result={result} />}
      <RecentLinks links={links} onClear={handleClear} />
    </div>
  );
};

export default LinkShortener;
