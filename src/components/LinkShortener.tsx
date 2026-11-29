import { useEffect, useRef, useState } from "react";
import { Copy, Link, QrCode, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import QRCode from "qrcode";
import { toast } from "@/hooks/use-toast";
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

async function makeQrCode(shortUrl: string): Promise<string> {
  return QRCode.toDataURL(shortUrl, { width: 200, margin: 1 });
}

const LinkShortener = () => {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<ShortenResult | null>(null);
  const [links, setLinks] = useState<RecentLink[]>(() => readRecentLinks());
  const [isProcessing, setIsProcessing] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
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

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copiado!", description: "Link copiado para a área de transferência." });
    } catch {
      toast({
        title: "Erro",
        description: "Não foi possível copiar o link.",
        variant: "destructive",
      });
    }
  }

  async function shorten(): Promise<ShortenResult | null> {
    const normalized = normalizeUrl(url);
    if (!normalized) {
      toast({
        title: "URL inválida",
        description: "Informe uma URL válida com http ou https.",
        variant: "destructive",
      });
      return null;
    }

    setIsProcessing(true);
    const generation = generationRef.current;

    try {
      const data = await shortenUrl({ url: normalized });
      const shortUrl = resolvedShortUrl(data);
      if (!shortUrl) throw new Error("Resposta inesperada do servidor.");

      const next: ShortenResult = { originalUrl: data.url || normalized, shortUrl };
      setResult(next);
      if (generation === generationRef.current) {
        setLinks(
          saveRecentLink({
            code: data.code || "",
            shortUrl,
          }),
        );
      }
      return next;
    } catch (error) {
      toast({
        title: "Não foi possível encurtar o link",
        description: error instanceof Error ? error.message : "Algo deu errado. Tente novamente.",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleQr() {
    let current = result;
    if (!current?.shortUrl) {
      current = await shorten();
      if (!current) return;
    }
    try {
      setResult({
        ...current,
        qrCode: current.qrCode || (await makeQrCode(current.shortUrl as string)),
      });
      setQrOpen(true);
    } catch {
      toast({
        title: "Não foi possível gerar o QR Code",
        description: "Tente novamente.",
        variant: "destructive",
      });
    }
  }

  function handleClear() {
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
  }

  function reset() {
    setUrl("");
    setResult(null);
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void shorten();
        }}
        className="space-y-4"
      >
        {result?.shortUrl ? (
          <div className="flex gap-2">
            <Input
              readOnly
              value={result.shortUrl}
              aria-label="Link encurtado"
              className="link-input text-lg"
            />
            <Button
              type="button"
              size="icon"
              aria-label="Copiar link encurtado"
              onClick={() => void copy(result.shortUrl as string)}
            >
              <Copy className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <Input
            type="text"
            inputMode="url"
            aria-label="URL longa"
            placeholder="Cole sua URL aqui..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="link-input text-lg"
          />
        )}

        <div className="flex flex-wrap justify-center gap-3">
          <Button
            type="button"
            onClick={() => void shorten()}
            disabled={isProcessing || Boolean(result?.shortUrl)}
          >
            <Link className="w-4 h-4 mr-2" />
            Encurtar Link
          </Button>
          <Button type="button" onClick={() => void handleQr()} disabled={isProcessing}>
            <QrCode className="w-4 h-4 mr-2" />
            Gerar QR Code
          </Button>
          {result?.shortUrl && (
            <Button type="button" variant="ghost" onClick={reset}>
              Novo link
            </Button>
          )}
        </div>
      </form>

      {result?.originalUrl && (
        <p className="text-sm text-muted-foreground break-all">Original: {result.originalUrl}</p>
      )}

      <RecentLinks links={links} onClear={handleClear} />

      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Link encurtado e QR Code</DialogTitle>
            <DialogDescription>Copie o link encurtado ou baixe o QR Code.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                readOnly
                value={result?.shortUrl || ""}
                aria-label="Link encurtado no QR Code"
                className="link-input"
              />
              <Button
                type="button"
                size="icon"
                aria-label="Copiar link do QR Code"
                onClick={() => void copy(result?.shortUrl || "")}
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>

            {result?.qrCode && (
              <div className="flex flex-col items-center space-y-3">
                <img src={result.qrCode} alt="QR Code" className="w-40 h-40" />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const link = document.createElement("a");
                    link.href = result.qrCode as string;
                    link.download = "qrcode.png";
                    link.click();
                  }}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Baixar QR Code
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LinkShortener;
