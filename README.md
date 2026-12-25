# AtelierSpatial

Construtor de casas 3D e busca de profissionais, com Next.js App Router, TypeScript, Tailwind CSS e React Three Fiber.

## Estrutura

```text
src/
  app/api/engineers/search/   Rota de busca no servidor
  app/                        Páginas e estilos globais
  components/                 Construtor, cena 3D e painel de profissionais
  hooks/                      Estado do projeto e busca automática
  lib/                        Modelo da casa e análise de escopo
  lib/server/                 Provedor Google Places e validação da busca
tests/                        Testes do escopo e do provedor
```

## Executar

Instale o Node.js 20.9 ou superior:

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`. Para validar: `npm test`, `npm run typecheck` e `npm run build`.

## Publicar na Vercel

1. Abra o painel da Vercel, importe `vytorhugosilvasantos7-netizen/AtelierSpatial` e mantenha o diretório raiz como `.`. A Vercel detecta Next.js automaticamente; use Node.js 22.
2. Crie uma base Redis REST no Upstash e obtenha a URL HTTPS e o token de escrita. Configure `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` em **Settings → Environment Variables** da Vercel; mantenha ambos somente no servidor. A rota aplica um limite distribuído de 10 buscas por IP a cada minuto e falha de forma fechada se a proteção não estiver configurada ou indisponível.
3. Para guardar os dados dos clientes, defina `ADMIN_PASSWORD` (senha longa e aleatória, somente no servidor). Os clientes são salvos no mesmo Redis Upstash (hash `atelier:clients`) quando enviam a solicitação de consultoria com consentimento. A lista e a exclusão ficam em `/admin/clientes`, protegidas pela senha e por limite de tentativas. Use um banco Upstash com persistência e backups, e exclua dados quando o cliente pedir (LGPD).
4. Configure `GOOGLE_PLACES_API_KEY` nas mesmas variáveis de ambiente depois de ativar Places API (New) e faturamento no Google Cloud. Restrinja a chave à Places API, nunca a exponha no navegador e configure cotas/alertas de orçamento no Cloud Console.
5. Aplique as variáveis primeiro ao ambiente **Preview** e valide a busca, a autorização, erros de configuração e o limite. Depois aplique-as a **Production** e faça um novo deploy de `main`. Habilite proteção de abuso na Vercel, além do limite Redis.
6. Se tiver um domínio, adicione-o em **Settings → Domains** da Vercel e configure os registros DNS que o painel indicar. O domínio e o DNS ainda precisam ser fornecidos/configurados pela pessoa proprietária; nenhum domínio foi comprado.

**Atenção a custos:** cada busca pode fazer até quatro consultas Text Search do Google, incluindo campos de telefone/site. Configure faturamento, cotas e alertas antes de habilitar a chave. O limite Upstash reduz abuso por endereço IP, mas não garante um limite global de gastos; use também as cotas do Google e as proteções da hospedagem. O endereço IP é convertido em HMAC antes de ser usado como identificador da janela de rate limit.

O workflow do GitHub Actions executa testes, verificação TypeScript e build em cada push para `main` e pull request. Ele não publica o site; a importação e a conexão de deploy da Vercel são configuradas no painel da conta.

## Busca de profissionais reais

Para desenvolvimento local, copie `.env.example` para `.env.local`, preencha as três variáveis do servidor e reinicie `npm run dev`. Nunca publique `.env.local`, coloque essas chaves em `NEXT_PUBLIC_` ou as envie por chat.

Na seção **Engenheiros**, informe cidade, região ou CEP e marque a autorização. A busca automática começa depois de uma pausa na digitação. Se uma variável estiver ausente ou recusada, uma mensagem explica o problema.

A rota `POST /api/engineers/search` aceita `{ "location": "São Paulo, SP", "specialties": ["civil", "structural"] }` e consulta o Text Search da Places API (New) no servidor. As categorias vêm do escopo: civil para qualquer projeto, estrutural e elétrica para módulos internos, e hidráulica/sanitária quando há cozinha ou banheiro. A localização e essas categorias são enviadas ao Google; a planta completa e os demais detalhes ficam no navegador. Nenhuma consulta ocorre sem a autorização na interface. As respostas não são persistidas nem armazenadas em cache pela aplicação.

Cada busca pode fazer até quatro consultas cobradas. Telefone e site usam campos do SKU Enterprise; confira preços, cotas e os [termos e atribuições do Google Maps Platform](https://developers.google.com/maps/documentation/places/web-service/policies).

Resultados são lugares retornados por uma busca textual, não profissionais nem especialidades verificadas. Confirme localização, habilitação e registro no CREA antes de contratar. Para um número internacional brasileiro disponível, o botão abre uma mensagem preenchida no WhatsApp; o usuário deve revisar e enviá-la, e a disponibilidade do WhatsApp não é garantida. Se não houver número adequado, copie o resumo e use o canal informado pelo estabelecimento. Ao abrir o WhatsApp, o resumo e o número são compartilhados com esse serviço; não há envio automático pelo AtelierSpatial.

## Construtor

- Selecione uma célula da grade e adicione ou altere o tipo de cômodo. Cada célula representa 3 × 3 m; a área estimada inclui áreas externas e não substitui medições profissionais.
- Edite o móvel e os quatro lados do módulo selecionado. Os lados entre módulos são compartilhados. Novos módulos preservam a parede já existente do vizinho; use **Aberto** ou **Porta** para conectá-los. Ao trocar o tipo, o móvel volta ao padrão desse tipo.
- Escolha o piso e a iluminação. A cena usa materiais PBR, textura normal procedural, sombras e um mapa de ambiente HDR procedural local.
- Na planta 3D ou órbita, arraste para orbitar, role para aproximar e use o botão direito para mover a câmera. Na caminhada, arraste para olhar e use WASD, setas ou os controles na tela. A caminhada não possui colisão com paredes ou móveis.
- **Salvar projeto** grava uma cópia neste navegador; **Abrir salvo** restaura essa cópia. **Restaurar** volta ao projeto inicial sem alterar a cópia salva. Dados locais podem ser apagados pelo navegador e não são sincronizados.

O estúdio autoral anterior continua disponível em `/estudio`.
