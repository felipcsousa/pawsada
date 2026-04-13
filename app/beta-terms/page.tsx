import { Button } from "@/components/ui/button";
import { ArrowLeft, FileText } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Termos de Uso - Programa Beta | Pawsada",
  description: "Termos e condições para participação no programa beta do Pawsada.",
};

export default function BetaTermsPage() {
  return (
    <div className="min-h-screen bg-surface font-sans">
      {/* Header */}
      <header className="py-6 px-4 border-b border-ink-100 bg-white">
        <div className="container mx-auto max-w-4xl">
          <Link href="/">
            <Button variant="ghost" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Voltar para página inicial
            </Button>
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="py-12 px-4">
        <div className="container mx-auto max-w-3xl">
          <div className="text-center mb-12">
            <div className="w-16 h-16 rounded-2xl bg-brand-100 flex items-center justify-center mx-auto mb-6">
              <FileText className="w-8 h-8 text-brand-600" />
            </div>
            <h1 className="text-4xl font-bold text-ink-900 font-display mb-4">
              Termos de Uso do Programa Beta
            </h1>
            <p className="text-ink-500">
              Última atualização: {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
            </p>
          </div>

          <div className="prose prose-lg max-w-none">
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-ink-100 space-y-8">
              <section>
                <h2 className="text-2xl font-bold text-ink-900 mb-4">1. O que é o Programa Beta</h2>
                <p className="text-ink-600 leading-relaxed">
                  O Programa Beta do Pawsada é uma oportunidade para hotéis pet selecionados 
                  testarem novas funcionalidades antes do lançamento oficial. Ao participar, 
                  você terá acesso antecipado a recursos em desenvolvimento e poderá contribuir 
                  com feedback para melhorar o produto.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-ink-900 mb-4">2. Elegibilidade</h2>
                <p className="text-ink-600 leading-relaxed mb-4">
                  Para participar do programa beta, você deve:
                </p>
                <ul className="list-disc list-inside space-y-2 text-ink-600 ml-4">
                  <li>Ser proprietário ou gestor de um hotel pet, creche ou pensionato em operação</li>
                  <li>Ter capacidade de testar as funcionalidades regularmente</li>
                  <li>Fornecer feedback construtivo sobre a experiência de uso</li>
                  <li>Aceitar os riscos inerentes ao uso de software em fase de testes</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-ink-900 mb-4">3. Natureza do Software Beta</h2>
                <p className="text-ink-600 leading-relaxed mb-4">
                  <strong className="text-ink-900">Importante:</strong> O software disponibilizado 
                  no programa beta está em fase de testes e pode apresentar:
                </p>
                <ul className="list-disc list-inside space-y-2 text-ink-600 ml-4">
                  <li>Bugs e falhas técnicas</li>
                  <li>Instabilidade temporária</li>
                  <li>Perda de dados (recomendamos manter backup externo)</li>
                  <li>Mudanças frequentes na interface e funcionalidades</li>
                </ul>
                <p className="text-ink-600 leading-relaxed mt-4">
                  O Pawsada não se responsabiliza por perdas de dados ou prejuízos financeiros 
                  decorrentes do uso do software em fase beta. Recomendamos manter seu sistema 
                  atual paralelamente durante o período de testes.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-ink-900 mb-4">4. Benefícios do Beta</h2>
                <p className="text-ink-600 leading-relaxed mb-4">
                  Os participantes aprovados no programa beta terão direito a:
                </p>
                <ul className="list-disc list-inside space-y-2 text-ink-600 ml-4">
                  <li>Acesso antecipado a novas funcionalidades</li>
                  <li>50% de desconto vitalício no plano Profissional após o lançamento oficial</li>
                  <li>Suporte prioritário via canal direto com a equipe</li>
                  <li>Reconhecimento como parceiro beta (opcional)</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-ink-900 mb-4">5. Obrigações do Participante</h2>
                <p className="text-ink-600 leading-relaxed mb-4">
                  Ao participar do programa beta, você concorda em:
                </p>
                <ul className="list-disc list-inside space-y-2 text-ink-600 ml-4">
                  <li>Testar as funcionalidades regularmente</li>
                  <li>Reportar bugs e problemas encontrados</li>
                  <li>Fornecer feedback sobre a experiência de uso</li>
                  <li>Participar de pesquisas e entrevistas (opcional)</li>
                  <li>Manter confidencialidade sobre funcionalidades não divulgadas (quando solicitado)</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-ink-900 mb-4">6. Duração e Término</h2>
                <p className="text-ink-600 leading-relaxed">
                  O programa beta tem duração estimada de 3 a 6 meses. O Pawsada reserva-se 
                  o direito de encerrar o programa ou remover participantes a qualquer momento, 
                  com ou sem aviso prévio. Após o término do programa, os participantes poderão 
                  migrar para o plano pago com o desconto de 50% vitalício ou voltar ao plano gratuito.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-ink-900 mb-4">7. Privacidade e Dados</h2>
                <p className="text-ink-600 leading-relaxed">
                  Os dados coletados durante o programa beta serão utilizados exclusivamente 
                  para melhorar o produto. Podemos coletar informações de uso, logs de erro 
                  e feedback fornecido. Todos os dados são tratados de acordo com nossa 
                  Política de Privacidade.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-ink-900 mb-4">8. Modificações nos Termos</h2>
                <p className="text-ink-600 leading-relaxed">
                  O Pawsada pode modificar estes termos a qualquer momento. Notificaremos 
                  os participantes sobre alterações significativas por email. O uso contínuo 
                  do programa beta após as modificações constitui aceitação dos novos termos.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-ink-900 mb-4">9. Contato</h2>
                <p className="text-ink-600 leading-relaxed">
                  Em caso de dúvidas sobre estes termos ou sobre o programa beta, entre em 
                  contato conosco pelo email: <a href="mailto:beta@pawsada.com" className="text-brand-600 hover:underline">beta@pawsada.com</a>
                </p>
              </section>
            </div>

            <div className="mt-8 text-center">
              <Link href="/#beta">
                <Button size="lg" className="rounded-full bg-brand-600 hover:bg-brand-700">
                  Voltar para inscrição no Beta
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 bg-white border-t border-ink-100">
        <div className="container mx-auto max-w-4xl px-4 text-center text-ink-400 text-sm">
          &copy; {new Date().getFullYear()} Pawsada Inc. Todos os direitos reservados.
        </div>
      </footer>
    </div>
  );
}
