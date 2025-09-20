import { X, Check, X as XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface PlansModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PlansModal = ({ open, onOpenChange }: PlansModalProps) => {
  const plans = [
    {
      name: "Free",
      price: "Grátis",
      features: [
        { text: "Links encurtados ilimitados", included: true },
        { text: "Geração de QR Codes", included: true },
        { text: "ID aleatório (sem customização)", included: false, note: true },
        { text: "Contém anúncios", included: false, note: true },
        { text: "Sem contador de cliques", included: false },
        { text: "Customização de links", included: false },
      ]
    },
    {
      name: "Pro",
      price: "R$ 9,90/mês",
      popular: true,
      features: [
        { text: "Links encurtados ilimitados", included: true },
        { text: "Geração de QR Codes", included: true },
        { text: "Customização de links", included: true },
        { text: "Contador de cliques detalhado", included: true },
        { text: "Sem anúncios", included: true },
        { text: "Suporte prioritário", included: true },
      ]
    }
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center text-foreground">
            Escolha seu plano
          </DialogTitle>
        </DialogHeader>
        
        <div className="grid md:grid-cols-2 gap-6 mt-6">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative p-6 rounded-lg border ${
                plan.popular 
                  ? 'border-primary bg-primary/5' 
                  : 'border-border bg-card'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <span className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs font-medium">
                    Mais Popular
                  </span>
                </div>
              )}
              
              <div className="text-center mb-6">
                <h3 className="text-xl font-bold text-foreground mb-2">{plan.name}</h3>
                <div className="text-3xl font-bold text-foreground">{plan.price}</div>
              </div>
              
              <ul className="space-y-3 mb-6">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-center space-x-3">
                    {feature.included ? (
                      <Check className="w-5 h-5 text-green-600 shrink-0" />
                    ) : feature.note ? (
                      <div className="w-5 h-5 bg-orange-100 rounded-full flex items-center justify-center shrink-0">
                        <div className="w-2 h-2 bg-orange-500 rounded-full" />
                      </div>
                    ) : (
                      <XIcon className="w-5 h-5 text-muted-foreground shrink-0" />
                    )}
                    <span className={`text-sm ${
                      feature.included 
                        ? 'text-foreground' 
                        : feature.note 
                          ? 'text-orange-600' 
                          : 'text-muted-foreground'
                    }`}>
                      {feature.text}
                    </span>
                  </li>
                ))}
              </ul>
              
              <Button 
                className="w-full"
                variant={plan.popular ? "default" : "outline"}
              >
                {plan.name === "Free" ? "Começar Grátis" : "Assinar Pro"}
              </Button>
            </div>
          ))}
        </div>
        
        <div className="mt-8 text-center text-sm text-muted-foreground">
          <p>Todos os planos incluem suporte básico e atualizações gratuitas.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PlansModal;