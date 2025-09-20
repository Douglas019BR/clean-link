import { User, Link } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  onProfileClick: () => void;
  onPlansClick: () => void;
}

const Header = ({ onProfileClick, onPlansClick }: HeaderProps) => {
  return (
    <header className="border-b border-border bg-background">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
            <Link className="w-4 h-4 text-primary-foreground" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">LinkShort</h1>
        </div>

        {/* Navigation */}
        <nav className="flex items-center space-x-4">
          <Button
            variant="ghost"
            className="text-muted-foreground hover:text-foreground"
            onClick={onPlansClick}
          >
            Planos
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground"
            onClick={onProfileClick}
          >
            <User className="w-5 h-5" />
          </Button>
        </nav>
      </div>
    </header>
  );
};

export default Header;