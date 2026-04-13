import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Termos de Uso - Pawsada",
  description: "Termos de uso da plataforma Pawsada para gestão de hotéis pet.",
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-surface">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-bold text-ink-900 mb-8">Termos de Uso</h1>
        
        <div className="prose prose-ink max-w-none">
          <p className="text-ink-600 mb-6">
            Última atualização: {new Date().toLocaleDateString('pt-BR')}
          </p>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">1. Aceitação dos Termos</h2>
            <p className="text-ink-600 mb-4">
              Ao acessar e usar a plataforma Pawsada, você concorda em cumprir estes Termos de Uso. 
              Se não concordar com qualquer parte destes termos, não deve usar nossos serviços.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">2. Descrição do Serviço</h2>
            <p className="text-ink-600 mb-4">
              A Pawsada é uma plataforma de software como serviço (SaaS) projetada para ajudar 
              hotéis pet e creches a gerenciar reservas, clientes, pets e operações diárias.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">3. Cadastro e Conta</h2>
            <p className="text-ink-600 mb-4">
              Para usar a plataforma, você deve criar uma conta fornecendo informações precisas 
              e completas. Você é responsável por manter a confidencialidade de suas credenciais 
              de login.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">4. Uso Aceitável</h2>
            <p className="text-ink-600 mb-4">
              Você concorda em usar a plataforma apenas para fins legais e de acordo com estes termos. 
              É proibido:
            </p>
            <ul className="list-disc pl-6 text-ink-600 space-y-2">
              <li>Usar a plataforma para atividades fraudulentas ou ilegais</li>
              <li>Tentar acessar áreas restritas sem autorização</li>
              <li>Interferir na operação normal da plataforma</li>
              <li>Compartilhar credenciais de acesso com terceiros</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">5. Propriedade Intelectual</h2>
            <p className="text-ink-600 mb-4">
              Todos os direitos de propriedade intelectual relacionados à plataforma Pawsada 
              pertencem à empresa. Você recebe uma licença limitada para usar a plataforma 
              de acordo com estes termos.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">6. Limitação de Responsabilidade</h2>
            <p className="text-ink-600 mb-4">
              A Pawsada é fornecida &quot;como está&quot; e não garantimos que estará livre de erros 
              ou interrupções. Não nos responsabilizamos por danos indiretos ou consequenciais 
              resultantes do uso da plataforma.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">7. Modificações</h2>
            <p className="text-ink-600 mb-4">
              Podemos modificar estes termos a qualquer momento. Alterações significativas 
              serão notificadas com antecedência. O uso continuado da plataforma após as 
              modificações constitui aceitação dos novos termos.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">8. Contato</h2>
            <p className="text-ink-600">
              Para dúvidas sobre estes termos, entre em contato através do e-mail:{' '}
              <a href="mailto:suporte@pawsada.com.br" className="text-brand-600 hover:underline">
                suporte@pawsada.com.br
              </a>
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-ink-200">
          <a 
            href="/auth/signup" 
            className="text-brand-600 hover:underline font-medium"
          >
            ← Voltar para cadastro
          </a>
        </div>
      </div>
    </main>
  );
}