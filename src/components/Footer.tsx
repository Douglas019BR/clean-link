const Footer = () => {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Ad space placeholder */}
        <div className="w-full h-24 bg-muted rounded-md flex items-center justify-center border border-border">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Espaço reservado para</p>
            <p className="text-sm font-medium text-foreground">Google Ads</p>
          </div>
        </div>
        
        {/* Footer content */}
        <div className="mt-6 text-center">
          <p className="text-sm text-muted-foreground">
            © 2024 LinkShort. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;