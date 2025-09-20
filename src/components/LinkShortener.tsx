import { useState } from "react";
import { Send, Link, QrCode, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import ResultCard from "./ResultCard";

const LinkShortener = () => {
  const [url, setUrl] = useState("");
  const [shortenLink, setShortenLink] = useState(true);
  const [generateQR, setGenerateQR] = useState(false);
  const [result, setResult] = useState<{
    originalUrl: string;
    shortUrl?: string;
    qrCode?: string;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!url.trim()) {
      toast({
        title: "URL obrigatória",
        description: "Por favor, insira uma URL para encurtar.",
        variant: "destructive"
      });
      return;
    }

    if (!shortenLink && !generateQR) {
      toast({
        title: "Selecione uma opção",
        description: "Escolha ao menos uma opção: encurtar link ou gerar QR Code.",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    // Simulate API call
    setTimeout(() => {
      const newResult: any = { originalUrl: url };
      
      if (shortenLink) {
        // Generate random short URL
        const randomId = Math.random().toString(36).substring(2, 8);
        newResult.shortUrl = `https://lnk.sh/${randomId}`;
      }
      
      if (generateQR) {
        // Generate QR code data URL (placeholder)
        newResult.qrCode = `data:image/svg+xml,${encodeURIComponent(`
          <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
            <rect width="200" height="200" fill="white"/>
            <rect x="20" y="20" width="160" height="160" fill="black"/>
            <rect x="40" y="40" width="120" height="120" fill="white"/>
            <text x="100" y="110" text-anchor="middle" fill="black" font-size="14">QR Code</text>
          </svg>
        `)}`;
      }
      
      setResult(newResult);
      setIsProcessing(false);
      
      toast({
        title: "Sucesso!",
        description: "Link processado com sucesso.",
      });
    }, 1500);
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* URL Input */}
        <div>
          <Input
            type="url"
            placeholder="Cole sua URL aqui..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="link-input text-lg"
          />
        </div>

        {/* Selector Buttons */}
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

        {/* Submit Button */}
        <div className="flex justify-center">
          <Button
            type="submit"
            className="send-button"
            disabled={isProcessing}
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </form>

      {/* Results */}
      {result && <ResultCard result={result} />}
    </div>
  );
};

export default LinkShortener;