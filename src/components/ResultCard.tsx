import { useState } from "react";
import { Copy, Check, ExternalLink, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { safeHref } from "@/lib/url";

interface ResultCardProps {
  result: {
    originalUrl: string;
    shortUrl?: string;
    qrCode?: string;
  };
}

const ResultCard = ({ result }: ResultCardProps) => {
  const [copiedShort, setCopiedShort] = useState(false);
  const [copiedOriginal, setCopiedOriginal] = useState(false);

  const copyToClipboard = async (text: string, type: "short" | "original") => {
    try {
      await navigator.clipboard.writeText(text);

      if (type === "short") {
        setCopiedShort(true);
        setTimeout(() => setCopiedShort(false), 2000);
      } else {
        setCopiedOriginal(true);
        setTimeout(() => setCopiedOriginal(false), 2000);
      }

      toast({
        title: "Copiado!",
        description: "Link copiado para a área de transferência.",
      });
    } catch (err) {
      toast({
        title: "Erro",
        description: "Não foi possível copiar o link.",
        variant: "destructive",
      });
    }
  };

  const downloadQR = () => {
    if (!result.qrCode) return;

    // Create download link
    const link = document.createElement("a");
    link.href = result.qrCode;
    link.download = "qrcode.svg";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: "Download iniciado",
      description: "QR Code baixado com sucesso.",
    });
  };

  return (
    <div className="result-card space-y-4">
      <h3 className="text-lg font-semibold text-foreground">Resultado</h3>

      {/* Original URL */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-muted-foreground">URL Original</label>
        <div className="flex items-center space-x-2">
          <div className="flex-1 p-3 bg-muted rounded-md text-sm text-foreground break-all">
            {result.originalUrl}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => copyToClipboard(result.originalUrl, "original")}
            className="shrink-0"
          >
            {copiedOriginal ? (
              <Check className="w-4 h-4 text-green-600" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      {/* Short URL */}
      {result.shortUrl && (
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted-foreground">Link Encurtado</label>
          <div className="flex items-center space-x-2">
            <div className="flex-1 p-3 bg-accent rounded-md text-sm font-medium text-foreground">
              {result.shortUrl}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => copyToClipboard(result.shortUrl!, "short")}
              className="shrink-0"
            >
              {copiedShort ? (
                <Check className="w-4 h-4 text-green-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
            {safeHref(result.shortUrl) && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() =>
                  window.open(safeHref(result.shortUrl) as string, "_blank", "noopener,noreferrer")
                }
                className="shrink-0"
              >
                <ExternalLink className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      )}

      {/* QR Code */}
      {result.qrCode && (
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted-foreground">QR Code</label>
          <div className="flex flex-col items-center space-y-3">
            <div className="p-4 bg-white rounded-md border border-border">
              <img src={result.qrCode} alt="QR Code" className="w-32 h-32" />
            </div>
            <Button variant="outline" onClick={downloadQR} className="text-sm">
              <Download className="w-4 h-4 mr-2" />
              Baixar QR Code
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultCard;
