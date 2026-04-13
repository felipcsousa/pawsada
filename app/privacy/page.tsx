import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Política de Privacidade - Pawsada",
  description: "Política de privacidade da plataforma Pawsada para gestão de hotéis pet.",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-surface">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-bold text-ink-900 mb-8">Política de Privacidade</h1>
        
        <div className="prose prose-ink max-w-none">
          <p className="text-ink-600 mb-6">
            Última atualização: {new Date().toLocaleDateString('pt-BR')}
          </p>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">1. Introdução</h2>
            <p className="text-ink-600 mb-4">
              A Pawsada valoriza sua privacidade. Esta política explica como coletamos, 
              usamos, armazenamos e protegemos suas informações pessoais ao usar nossa 
              plataforma.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">2. Dados Coletados</h2>
            <p className="text-ink-600 mb-4">Coletamos as seguintes informações:</p>
            <ul className="list-disc pl-6 text-ink-600 space-y-2">
              <li>Informações de cadastro (nome, e-mail, telefone)</li>
              <li>Dados do seu hotel pet (nome, endereço, capacidade)</li>
              <li>Informações de clientes e pets (conforme inserido por você)</li>
              <li>Dados de uso da plataforma (logs de acesso, interações)</li>
              <li>Informações técnicas (IP, navegador, dispositivo)</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">3. Uso dos Dados</h2>
            <p className="text-ink-600 mb-4">Utilizamos seus dados para:</p>
            <ul className="list-disc pl-6 text-ink-600 space-y-2">
              <li>Fornecer e manter os serviços da plataforma</li>
              <li>Processar e gerenciar reservas e check-ins</li>
              <li>Enviar comunicações sobre a conta e serviços</li>
              <li>Melhorar a experiência do usuário</li>
              <li>Garantir segurança e prevenir fraudes</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">4. Armazenamento e Segurança</h2>
            <p className="text-ink-600 mb-4">
              Seus dados são armazenados em servidores seguros com criptografia. 
              Implementamos medidas técnicas e organizacionais para proteger suas 
              informações contra acesso não autorizado, alteração ou destruição.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">5. Compartilhamento</h2>
            <p className="text-ink-600 mb-4">
              Não vendemos suas informações pessoais. Podemos compartilhar dados apenas:
            </p>
            <ul className="list-disc pl-6 text-ink-600 space-y-2">
              <li>Com prestadores de serviços essenciais (hospedagem, e-mail)</li>
              <li>Quando exigido por lei ou ordem judicial</li>
              <li>Para proteger nossos direitos ou segurança</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">6. Seus Direitos</h2>
            <p className="text-ink-600 mb-4">Você tem direito a:</p>
            <ul className="list-disc pl-6 text-ink-600 space-y-2">
              <li>Acessar seus dados pessoais</li>
              <li>Corrigir informações incorretas</li>
              <li>Solicitar exclusão de dados</li>
              <li>Exportar seus dados</li>
              <li>Revogar consentimentos</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">7. Cookies e Tecnologias</h2>
            <p className="text-ink-600 mb-4">
              Utilizamos cookies e tecnologias similares para melhorar a experiência, 
              analisar uso da plataforma e personalizar conteúdo. Você pode gerenciar 
              as preferências de cookies nas configurações do navegador.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">8. Retenção</h2>
            <p className="text-ink-600 mb-4">
              Mantemos seus dados pelo tempo necessário para fornecer os serviços 
              ou conforme exigido por lei. Após o encerramento da conta, alguns 
              dados podem ser retidos por períodos legais ou de compliance.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">9. Alterações</h2>
            <p className="text-ink-600 mb-4">
              Podemos atualizar esta política periodicamente. Notificaremos sobre 
              mudanças significativas através da plataforma ou e-mail.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-ink-900 mb-4">10. Contato</h2>
            <p className="text-ink-600">
              Para exercer seus direitos ou tirar dúvidas sobre privacidade:{' '}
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