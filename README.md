# FastConteúdo

Serviço pessoal para centralizar textos e imagens do PontoK e da BiddingHand.
O Codex envia um rascunho pelo MCP. Após publicação, os sites podem consultar
o artigo completo na API, mantendo seus próprios layouts.

[Configurar GitHub e Dokploy](docs/dokploy.md) · [Análise dos dois blogs](docs/editorial/analise.md) · [Publicação editorial](docs/editorial/contrato.md)

Backend NestJS/TypeScript estrito, painel React/Vite e lowdb 7 (JSON embarcado).
Imagens em filesystem persistente. Sem servidor de banco, SeaweedFS ou Redis.
Uma única instância escreve no volume. Não há medição de RAM em produção ainda.

## Rodar localmente

Use Node 24 e npm. Execute na raiz do projeto.

```sh
npm --prefix backend ci
npm --prefix frontend ci
npm --prefix mcp ci
npm run setup
```

O setup cria arquivos .env ignorados pelo Git sem substituir os existentes.
Abra backend/.env localmente e use ADMIN_TOKEN para entrar no painel.
Nunca cole a chave em código ou em conversas.

Em um terminal rode `npm --prefix backend run start:dev` (API localhost:3410).
Em outro rode `npm --prefix frontend run dev` (painel http://localhost:3411).
O token do painel fica somente em memória e é esquecido ao sair/recarregar.

Rode `npm run build`, `npm run lint` e `npm test` na raiz.
Testes usam portas aleatórias e diretórios temporários, sem mexer nos dados reais.
O teste do painel é `npm --prefix frontend run test:ui` e usa Google Chrome instalado
em modo headless, abrindo a API e o Vite em portas temporárias.
`npm --prefix frontend run test:production` repete a jornada com os arquivos
compilados servidos pelo próprio backend em uma única porta.

## API HTTP v1

A leitura pública dispensa chave.

| Método | Caminho | Resultado |
|---|---|---|
| GET | /health | Somente estado do serviço |
| GET | /api/v1/posts?site=pontok&format=pontok-v1&page=1&pageSize=20 | Resumos de artigos publicados e meta |
| GET | /api/v1/posts/pontok/meu-artigo | Post completo publicado |
| GET | /media/arquivo-hash.png | Imagem pública |

As operações administrativas exigem `Authorization: Bearer <ADMIN_TOKEN>`.

| Método | Caminho | Ação |
|---|---|---|
| GET | /admin/posts?site=pontok | Inclui rascunhos |
| GET | /admin/posts/pontok/meu-artigo | Conteúdo completo |
| PUT | /admin/posts/pontok/meu-artigo/editorial | Grava o documento nativo completo |
| PUT | /admin/posts/pontok/meu-artigo | Grava um rascunho Markdown simples |
| POST | /admin/posts/pontok/meu-artigo/publish | Publica |
| POST | /admin/posts/pontok/meu-artigo/unpublish | Retira da leitura pública |
| POST | /admin/media | Recebe {base64} e retorna {url,width,height} |

Use `pontok` ou `biddinghand`. A chave é o par site+slug. Para os blogs, use
o [contrato editorial](docs/editorial/contrato.md). O PUT simples aceita o seguinte corpo.

```json
{
  "title": "Meu artigo",
  "excerpt": "Resumo para a listagem",
  "content": "## Conteúdo em Markdown\n\nTexto do artigo.",
  "tags": ["gestão"],
  "coverImage": "/media/<sha256>.png"
}
```

`coverImage` é opcional no Markdown. Use a URL retornada pelo upload de até 5 MB em PNG, JPEG ou
WebP verificado por assinatura. Imagens são públicas, mesmo em rascunhos.
Listas retornam `{data: PostSummary[], meta: {page,pageSize,total}}` e o
detalhe retorna Post. Trocas de formato na mesma chave retornam HTTP 409.
Conteúdo Markdown não é renderizado como HTML pelo painel. Cada consumidor deve
desabilitar HTML cru ou sanitizar o HTML resultante antes de renderizar.

**Salvar uma edição de um post publicado o retira da API até republicar.**
PUT é substituição completa. No Markdown, omitir capa remove sua associação. Sem exclusão ou
histórico nesta versão. Slugs não mudam durante a edição no painel.

## MCP no Codex

O adaptador stdio usa o SDK oficial e oferece sete ferramentas. São elas
`list_posts`, `get_post`, `upload_image`, `save_editorial_post`, `save_post`,
`publish_post` e `unpublish_post`. O adaptador roda na máquina do Codex e
acessa o servidor por HTTPS.

No cliente, use a configuração TOML abaixo com os caminhos absolutos locais.

```toml
[mcp_servers.fastconteudo]
command = "node"
args = ["--env-file=C:/caminho/fastconteudo/mcp/.env", "C:/caminho/fastconteudo/mcp/src/server.mjs"]
```

Configure em mcp/.env FASTCONTEUDO_URL (URL base HTTPS em produção) e
FASTCONTEUDO_TOKEN (mesma ADMIN_TOKEN do backend). HTTP só é aceito no loopback.
Para separar produção e desenvolvimento, use `mcp/.env.production` no argumento
`--env-file` do cliente de produção. O arquivo fica fora do Git.
O serviço atende na raiz e em `/fastconteudo/`. Inclua esse caminho na URL base
quando a aplicação dividir o domínio com um site. O MCP não segue redirecionamentos.

Nas tarefas dos blogs, confira pauta e fontes, envie a capa com `upload_image`,
grave com `save_editorial_post`, confira com `get_post` e só execute `publish_post`
quando a tarefa autorizar. A ferramenta `save_post` atende textos simples em Markdown.
Use o mesmo site+slug nas tentativas para evitar duplicatas. Não há publicação agendada
no servidor; as tarefas do Codex continuam responsáveis pelo horário e autorização.

## Conectar os blogs sem deploy diário

É necessária uma adaptação inicial em cada blog. Os posts devem ser consultados
na requisição (SSR ou camada de servidor com cache), não apenas no build estático.
Para preservar SEO, meta tags, sitemap e URLs individuais também precisam refletir
a API em tempo de execução. A configuração desses consumidores ainda está pendente.

```js
const base = 'https://biddinghand.com.br/fastconteudo/';
const response = await fetch(new URL('api/v1/posts?site=pontok&format=pontok-v1', base));
if (!response.ok) throw new Error('Conteúdo indisponível');
const { data, meta } = await response.json();
// Percorra meta.total usando page/pageSize para listar todos os posts.
// A mídia vem como /media/... e precisa manter o prefixo do serviço.
const capas = data.map(p => p.coverImage && new URL(p.coverImage.slice(1), base).href);
// No detalhe, passe post.editorial.document ao template do blog.
```

As respostas pedem revalidação imediata; um cache do consumidor pode atrasar publicação
ou retirada do ar. CORS_ORIGINS deve listar os domínios dos blogs se houver fetch no
navegador, separados por vírgula. Consulta de servidor não depende de CORS.

## Implantação

Para o servidor, siga [GitHub → Dokploy](docs/dokploy.md). O Dockerfile na raiz
compila o painel e a API para um container, com saúde em `/health`.

Para ensaio local com Compose, copie .env.example para .env na raiz e gere ADMIN_TOKEN aleatória de pelo menos
32 caracteres. `docker compose up -d --build` prepara um container com API + painel
em http://localhost:3410, com volume `content` em /data. O .env do frontend deve ficar
fora do build. VITE_API_URL vazio usa a mesma origem. Configure proxy HTTPS e domínio
no destino antes de expor o serviço. Compose vincula a porta ao loopback por padrão.

Use um processo escritor por volume. O rate limit é
120 requisições/minuto/IP nas rotas admin e não limita leitores ou imagens públicas.
Atrás de proxy, os acessos administrativos podem compartilhar a cota do proxy.
Não habilitar trust proxy irrestrito. Rotacione chave no servidor e cliente juntos.

Faça backup consistente de /data inteiro (posts.json + media), preferencialmente com
o serviço parado, e teste restauração em outro volume antes de depender do backup.
`docker compose down` preserva o volume. `down -v` apaga os conteúdos.
Cada blog ainda precisa de integração para consumir os posts durante a requisição.

## Fundação e evidências

VISION.md, GOVERNANCE.md, docs/fundacao.md, docs/decisions/001-persistencia.md
e docs/tarefa.md registram escopo, regras, exceções e verificações.
Consulte também [NestJS](https://docs.nestjs.com/first-steps),
[Vite](https://vite.dev/guide/), [lowdb](https://github.com/typicode/lowdb/tree/v7.0.1),
[MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk).
