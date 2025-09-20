import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LinkShortener from "@/components/LinkShortener";
import PlansModal from "@/components/PlansModal";
import LoginModal from "@/components/LoginModal";

const Index = () => {
  const [showPlans, setShowPlans] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header 
        onProfileClick={() => setShowLogin(true)}
        onPlansClick={() => setShowPlans(true)}
      />
      
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-4xl mx-auto text-center space-y-8">
          {/* Hero Section */}
          <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl font-bold text-foreground">
              Encurte seus links
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Transforme URLs longas em links curtos e elegantes. 
              Gere QR Codes instantaneamente.
            </p>
          </div>
          
          {/* Link Shortener Component */}
          <LinkShortener />
        </div>
      </main>
      
      <Footer />
      
      {/* Modals */}
      <PlansModal 
        open={showPlans} 
        onOpenChange={setShowPlans} 
      />
      
      <LoginModal 
        open={showLogin} 
        onOpenChange={setShowLogin} 
      />
    </div>
  );
};

export default Index;
