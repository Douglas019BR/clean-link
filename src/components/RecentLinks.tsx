import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { safeHref } from "@/lib/url";
import type { RecentLink } from "@/lib/history";

interface RecentLinksProps {
  links: RecentLink[];
  onClear: () => void;
}

const RecentLinks = ({ links, onClear }: RecentLinksProps) => {
  if (links.length === 0) return null;

  return (
    <section className="result-card space-y-3 text-left" aria-label="Links recentes">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-lg font-semibold text-foreground">Links recentes</h3>
        <Button variant="ghost" size="sm" onClick={onClear}>
          Limpar histórico
        </Button>
      </div>
      <ul className="space-y-2">
        {links.map((item) => {
          const href = safeHref(item.shortUrl);
          return (
            <li key={item.code || item.shortUrl} className="flex items-center gap-2">
              <span className="flex-1 truncate text-sm text-foreground">{item.shortUrl}</span>
              {href && (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Abrir ${item.shortUrl}`}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default RecentLinks;
