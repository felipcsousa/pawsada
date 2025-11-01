import { useParams } from "react-router-dom";

const PublicHotelPage = () => {
  const { slug } = useParams<{ slug: string }>();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-12 px-4 py-16">
      <header className="space-y-2 text-center">
        <p className="text-sm uppercase tracking-wide text-brand-400">Hotel parceiro</p>
        <h1 className="text-3xl font-bold text-ink-900">{slug?.replace(/-/g, " ") ?? "Hotel"}</h1>
        <p className="text-base text-ink-500">
          Esta é a página pública do hotel. Aqui vamos exibir informações, disponibilidade, e link direto para pedidos.
        </p>
      </header>

      <section className="grid gap-6 rounded-3xl border border-ink-200 bg-surface px-6 py-8 shadow-e1 md:grid-cols-2">
        <div className="space-y-3 text-sm text-ink-600">
          <h2 className="text-lg font-semibold text-ink-900">Sobre o hotel</h2>
          <p>
            Utilize esta seção para contar a história do hotel, destacar diferenciais e compartilhar fotos de pets felizes.
          </p>
          <p>
            Quando conectarmos à base, carregaremos descrição, serviços oferecidos, requisitos de hospedagem e avaliações de tutores.
          </p>
        </div>
        <aside className="space-y-4 rounded-2xl border border-brand-100 bg-brand-50/60 px-5 py-6 text-sm text-ink-600">
          <h3 className="text-base font-semibold text-ink-900">Reserve uma hospedagem</h3>
          <p>Em breve disponibilizaremos um formulário simplificado para o tutor solicitar datas, serviços e enviar documentos.</p>
          <button className="rounded-full bg-brand-400 px-6 py-2 text-sm font-semibold text-white shadow-e2 transition hover:bg-brand-600">
            Criar pedido manual
          </button>
        </aside>
      </section>
    </main>
  );
};

export default PublicHotelPage;
