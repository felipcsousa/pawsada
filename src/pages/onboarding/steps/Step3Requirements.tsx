import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { ArrowLeft, Loader2, Rocket, Upload, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { OnboardingSummary } from "@/components/onboarding/OnboardingSummary";
import { useOnboardingStore } from "@/hooks/useOnboardingStore";
import { step3Schema, type Step3Data } from "@/lib/schemas/onboardingSchemas";
import { toast } from "sonner";

export function Step3Requirements() {
  const navigate = useNavigate();
  const { step1Data, step2Data, step3Data, updateStep3Data, setCurrentStep, markStepComplete, resetOnboarding } = useOnboardingStore();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  const { control, handleSubmit, formState: { errors, isSubmitting }, watch, setValue } = useForm<Step3Data>({
    resolver: zodResolver(step3Schema),
    defaultValues: step3Data || {
      requiresVaccination: true,
      description: '',
      coverImage: undefined
    }
  });

  const requiresVaccination = watch('requiresVaccination');
  const description = watch('description');
  const coverImage = watch('coverImage');

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setValue('coverImage', file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setValue('coverImage', undefined);
    setImagePreview(null);
  };

  const handleBack = () => {
    setCurrentStep(2);
  };

  const handleSaveDraft = async () => {
    toast.info('Rascunho salvo! Você pode continuar depois.');
    navigate('/');
  };

  const onSubmitPublish = async (data: Step3Data) => {
    if (!step1Data || !step2Data) {
      toast.error('Dados incompletos. Por favor, complete os passos anteriores.');
      return;
    }

    updateStep3Data(data);
    markStepComplete(3);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));

    const slug = step1Data.hotelName.toLowerCase().replace(/\s+/g, '-');
    
    toast.success('🎉 Hotel publicado com sucesso!', {
      description: 'Sua página pública já está disponível.'
    });

    resetOnboarding();
    navigate('/?onboarding=completed');
  };

  if (!step1Data || !step2Data) {
    return (
      <div className="text-center py-12">
        <p className="text-ink-500">Por favor, complete os passos anteriores primeiro.</p>
        <Button onClick={() => setCurrentStep(1)} className="mt-4">
          Voltar ao início
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl md:text-3xl font-display font-bold text-ink-900 mb-2">
          Falta pouco! Defina seus requisitos.
        </h2>
        <p className="text-base text-ink-500 font-light">
          Revise e publique sua página pública. Ela poderá ser editada depois.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmitPublish)} className="space-y-6">
        {/* Vaccination Requirement */}
        <div className="space-y-4 p-6 bg-surface rounded-xl border border-ink-200">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <Label htmlFor="requiresVaccination" className="text-sm font-medium text-ink-900 cursor-pointer">
                Exigir carteirinha de vacinação em dia
              </Label>
              <p className="text-xs text-ink-500 mt-1">
                Na página pública, o tutor apenas confirma se as vacinas estão em dia (não precisa enviar foto)
              </p>
            </div>
            <Controller
              name="requiresVaccination"
              control={control}
              render={({ field }) => (
                <Switch
                  id="requiresVaccination"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="description" className="text-sm font-medium text-ink-900">
            Descreva seu hotel em até 240 caracteres <span className="text-destructive">*</span>
          </Label>
          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <Textarea
                id="description"
                placeholder="Ex: Hotel boutique para cães de pequeno porte, com suítes individuais climatizadas e área de lazer exclusiva. Atendimento personalizado 24h."
                className="min-h-[120px] resize-none"
                maxLength={240}
                {...field}
              />
            )}
          />
          <div className="flex justify-between items-center">
            <p className="text-xs text-ink-500">
              {description?.length || 0 < 40 ? 'Mínimo 40 caracteres' : 'Ótimo!'}
            </p>
            <p className="text-xs text-ink-400">
              {description?.length || 0}/240
            </p>
          </div>
          {errors.description && (
            <p className="text-sm text-destructive" role="alert">{errors.description.message}</p>
          )}
        </div>

        {/* Cover Image */}
        <div className="space-y-2">
          <Label className="text-sm font-medium text-ink-900">
            Foto de capa (opcional)
          </Label>
          
          {imagePreview ? (
            <div className="relative rounded-xl overflow-hidden border-2 border-ink-200">
              <img 
                src={imagePreview} 
                alt="Preview da capa" 
                className="w-full h-48 object-cover"
              />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={removeImage}
                className="absolute top-2 right-2"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <label 
              htmlFor="coverImage"
              className="flex flex-col items-center justify-center gap-2 p-8 border-2 border-dashed border-ink-200 rounded-xl cursor-pointer hover:border-brand-400 hover:bg-brand-50 transition-colors"
            >
              <Upload className="w-8 h-8 text-ink-400" />
              <p className="text-sm font-medium text-ink-700">Clique para escolher uma imagem</p>
              <p className="text-xs text-ink-500">JPG, PNG ou WebP • Máximo 5MB</p>
              <input
                id="coverImage"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="hidden"
              />
            </label>
          )}
          
          {errors.coverImage && (
            <p className="text-sm text-destructive" role="alert">{errors.coverImage.message}</p>
          )}
        </div>

        {/* Summary */}
        <div className="pt-6">
          <OnboardingSummary 
            step1Data={step1Data}
            step2Data={step2Data}
            step3Data={{
              requiresVaccination,
              description: description || '',
              coverImage
            }}
          />
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-ink-200">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={handleSaveDraft}
          >
            Salvar como rascunho
          </Button>
          
          <Button
            type="submit"
            disabled={isSubmitting}
            className="sm:ml-auto"
            size="lg"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Publicando...
              </>
            ) : (
              <>
                <Rocket className="mr-2 h-5 w-5" />
                Publicar agora
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
