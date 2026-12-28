# Manutenção do README

O `README.md` é gerado. Edite as fontes e rode o build:

| Para mudar | Edite |
| --- | --- |
| Ordem dos blocos, texto corrido, links, textos alternativos | `readme.source.md` |
| Nome, título, apresentação, tecnologias, projetos, formação | `profile.json` |
| Cores, layout e animações | `aura/components.mjs` |
| Os gatos (uma letra por pixel) | `aura/cats/*.json` |

```sh
npm ci
npm run build
npm test
npm run preview   # abre em http://localhost:4173
```

Uma tecnologia nova em `profile.json` precisa do ícone correspondente em `aura/icons.json` (path de 24 × 24, origem: [Simple Icons](https://simpleicons.org)).

## Como funciona

Cada bloco `aura` do `readme.source.md` vira um SVG em `.github/assets`, renderizado pelo [readme-aura](https://github.com/collectioneur/readme-aura). O `aura/build.mjs` acrescenta o que a ferramenta não faz: texto alternativo obrigatório, versão para celular (`mobile=LARGURAxALTURA`), componentes próprios e dados reais. Use `npm run build`, não `npx readme-aura build`, porque os blocos dependem desses componentes.

Blocos seguidos, sem texto entre eles, ficam no mesmo parágrafo. É assim que os cards aparecem em duas colunas. Blocos com `mobile=` acompanham a largura da página: `width=820` ocupa a coluna inteira e `width=410`, metade.

As animações são CSS dentro dos SVGs e ficam paradas com `prefers-reduced-motion`.

## Estatísticas

O workflow `Update profile README` roda todo dia às 09:23 UTC e a cada push nas fontes. Ele consulta a API oficial do GitHub com o `GITHUB_TOKEN` automático e salva o resultado em `aura/github-data.json`. Se a API falhar, o workflow para e o último README válido continua no ar.

- **Contribuições:** calendário dos últimos 12 meses devolvido pelo GitHub.
- **Linguagens:** proporção de bytes nos repositórios públicos, sem forks e arquivados. Não mede proficiência.
