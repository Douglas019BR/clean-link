import { useTheme } from "next-themes";
import { Link as RouterLink } from "react-router-dom";
import { BookOpen, Home, Moon, Sun, User, Link } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  onProfileClick?: () => void;
  onPlansClick?: () => void;
}

const Header = ({ onProfileClick, onPlansClick }: HeaderProps) => {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <header className="border-b border-border bg-background">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
            <Link className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="text-xl font-semibold text-foreground">encurtalink</span>
        </div>

        <nav className="flex items-center space-x-2" aria-label="Navegação">
          <Button variant="ghost" size="icon" aria-label="Início" asChild>
            <RouterLink to="/">
              <Home className="w-5 h-5" />
            </RouterLink>
          </Button>
          <Button variant="ghost" className="text-muted-foreground hover:text-foreground" asChild>
            <RouterLink to="/api-docs" aria-label="Documentação da API">
              <BookOpen className="w-4 h-4 mr-2" />
              API docs
            </RouterLink>
          </Button>
          {onPlansClick && (
            <Button
              variant="ghost"
              className="text-muted-foreground hover:text-foreground"
              onClick={onPlansClick}
            >
              Planos
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Alternar tema"
            onClick={() => setTheme(isDark ? "light" : "dark")}
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </Button>
          {onProfileClick && (
            <Button variant="ghost" size="icon" aria-label="Perfil" onClick={onProfileClick}>
              <User className="w-5 h-5" />
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
