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

## Busca de profissionais reais

1. Em um projeto próprio do Google Cloud, habilite faturamento e **Places API (New)**.
2. Crie uma chave de servidor, restrinja-a à API e, quando a infraestrutura permitir, aos IPs de saída do servidor. Em `.env.local`, configure `GOOGLE_PLACES_API_KEY` conforme `.env.example`. Não use `NEXT_PUBLIC_` nem publique a chave. Reinicie o servidor após configurar.
3. Na seção **Engenheiros**, informe cidade, região ou CEP e marque a autorização. A busca automática começa depois de uma pausa na digitação. Se a chave estiver ausente ou for recusada, uma mensagem explica o problema.

A rota `POST /api/engineers/search` aceita `{ "location": "São Paulo, SP", "specialties": ["civil", "structural"] }` e consulta o Text Search da Places API (New) no servidor. As categorias vêm do escopo: civil para qualquer projeto, estrutural e elétrica para módulos internos, e hidráulica/sanitária quando há cozinha ou banheiro. A localização e essas categorias são enviadas ao Google; a planta completa e os demais detalhes ficam no navegador. Nenhuma consulta ocorre sem a autorização na interface. As respostas não são persistidas nem armazenadas em cache pela aplicação.

Cada busca pode fazer até quatro consultas cobradas. Telefone e site usam campos do SKU Enterprise; confira preços, cotas e os [termos e atribuições do Google Maps Platform](https://developers.google.com/maps/documentation/places/web-service/policies). Antes de publicar a rota, configure limites de uso e proteção contra abuso no gateway/provedor, pois o debounce do navegador não protege a API pública.

Resultados são lugares retornados por uma busca textual, não profissionais nem especialidades verificadas. Confirme localização, habilitação e registro no CREA antes de contratar. Para um número internacional brasileiro disponível, o botão abre uma mensagem preenchida no WhatsApp; o usuário deve revisar e enviá-la, e a disponibilidade do WhatsApp não é garantida. Se não houver número adequado, copie o resumo e use o canal informado pelo estabelecimento. Ao abrir o WhatsApp, o resumo e o número são compartilhados com esse serviço; não há envio automático pelo AtelierSpatial.

## Construtor

- Selecione uma célula da grade e adicione ou altere o tipo de cômodo. Cada célula representa 3 × 3 m; a área estimada inclui áreas externas e não substitui medições profissionais.
- Edite o móvel e os quatro lados do módulo selecionado. Os lados entre módulos são compartilhados. Novos módulos preservam a parede já existente do vizinho; use **Aberto** ou **Porta** para conectá-los. Ao trocar o tipo, o móvel volta ao padrão desse tipo.
- Escolha o piso e a iluminação. A cena usa materiais PBR, textura normal procedural, sombras e um mapa de ambiente HDR procedural local.
- Na planta 3D ou órbita, arraste para orbitar, role para aproximar e use o botão direito para mover a câmera. Na caminhada, arraste para olhar e use WASD, setas ou os controles na tela. A caminhada não possui colisão com paredes ou móveis.
- **Salvar projeto** grava uma cópia neste navegador; **Abrir salvo** restaura essa cópia. **Restaurar** volta ao projeto inicial sem alterar a cópia salva. Dados locais podem ser apagados pelo navegador e não são sincronizados.

O estúdio autoral anterior continua disponível em `/estudio`.
