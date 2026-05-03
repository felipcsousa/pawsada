import { Building2, MapPin, Phone, Mail, Clock, PawPrint, Shield, FileText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Step1Data, Step2Data, Step3Data } from "@/lib/schemas/onboardingSchemas";

function formatPhone(digits: string): string {
  const d = digits.replace(/\D/g, "");
  // Landline: (XX) XXXX-XXXX (10 digits)
  if (d.length === 10) {
    return d.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  }
  // Mobile: (XX) XXXXX-XXXX (11 digits)
  if (d.length === 11) {
    return d.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  }
  // Fallback: return as-is
  return digits;
}

interface OnboardingSummaryProps {
  step1Data: Step1Data;
  step2Data: Step2Data;
  step3Data: Step3Data;
}

export function OnboardingSummary({ step1Data, step2Data, step3Data }: OnboardingSummaryProps) {
  const dogSizeLabels = {
    small: 'Pequeno',
    medium: 'Médio',
    large: 'Grande'
  };

  return (
    <Card className="p-6 bg-brand-50 border-brand-200">
      <h3 className="text-lg font-semibold text-ink-900 mb-4 flex items-center gap-2">
        <FileText className="w-5 h-5 text-brand-400" />
        Revise suas informações
      </h3>
      
      <div className="space-y-4">
        {/* Hotel Info */}
        <div className="flex items-start gap-3">
          <Building2 className="w-5 h-5 text-brand-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-ink-900">{step1Data.hotelName}</p>
          </div>
        </div>

        {/* Address */}
        <div className="flex items-start gap-3">
          <MapPin className="w-5 h-5 text-brand-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm text-ink-700">
              {step1Data.address.street}, {step1Data.address.number}
              {step1Data.address.complement && ` - ${step1Data.address.complement}`}
            </p>
            <p className="text-sm text-ink-500">
              {step1Data.address.neighborhood}, {step1Data.address.city} - {step1Data.address.state}
            </p>
          </div>
        </div>

        {/* Contact */}
        <div className="flex items-start gap-3">
          <Phone className="w-5 h-5 text-brand-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm text-ink-700">
              {formatPhone(step1Data.whatsapp)}
              <Badge variant="secondary" className="ml-2 text-xs">
                {step1Data.showWhatsappPublic ? "Visível" : "Oculto"}
              </Badge>
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Mail className="w-5 h-5 text-brand-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm text-ink-700">
              {step1Data.email}
              <Badge variant="secondary" className="ml-2 text-xs">
                {step1Data.showEmailPublic ? "Visível" : "Oculto"}
              </Badge>
            </p>
          </div>
        </div>

        {/* Hours */}
        <div className="flex items-start gap-3">
          <Clock className="w-5 h-5 text-brand-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm text-ink-700">
              Check-in: {step1Data.checkInTime?.slice(0, 5)} • Check-out: {step1Data.checkOutTime?.slice(0, 5)}
            </p>
            {!step1Data.showHoursPublic && (
              <p className="text-xs text-ink-400">Horários não serão exibidos publicamente</p>
            )}
          </div>
        </div>

        {/* Species */}
        <div className="flex items-start gap-3">
          <PawPrint className="w-5 h-5 text-brand-400 mt-0.5 flex-shrink-0" />
          <div>
            <div className="flex flex-wrap gap-2">
              {step2Data.acceptsDogs && (
                <Badge variant="outline" className="border-brand-400 text-brand-400">
                  Cães{step2Data.dogSizes && step2Data.dogSizes.length > 0 ? `: ${step2Data.dogSizes.map(size => dogSizeLabels[size]).join(', ')}` : ''}
                </Badge>
              )}
              {step2Data.acceptsCats && (
                <Badge variant="outline" className="border-brand-400 text-brand-400">
                  Gatos
                </Badge>
              )}
            </div>
            {step2Data.notes && (
              <p className="text-sm text-ink-500 mt-2">{step2Data.notes}</p>
            )}
          </div>
        </div>

        {/* Vaccination */}
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-brand-400 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm text-ink-700">
              {step3Data.requiresVaccination 
                ? 'Exige vacinação em dia' 
                : 'Não exige comprovação de vacinação'}
            </p>
          </div>
        </div>

        {/* Description */}
        {step3Data.description && (
          <div className="pt-3 border-t border-brand-200">
            <p className="text-sm text-ink-700 italic">"{step3Data.description}"</p>
            {!step3Data.showDescriptionPublic && (
              <p className="text-xs text-ink-400 mt-1">Descrição marcada como interna</p>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
