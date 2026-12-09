# Servidor Gilla no Cloudflare (sempre ligado, grátis, sem PC)

Isto corre nos servidores do Cloudflare, no teu domínio `gilla.endlock.net`, 24/7.
Ninguém precisa de fazer host. O jogo já liga a este endereço por omissão.

## Pôr no ar (uma vez)

Na pasta `cf-worker`:

1. Entrar na tua conta Cloudflare:
   npx wrangler login

2. Publicar (cria o gilla.endlock.net sozinho):
   npx wrangler deploy

Pronto. Fica sempre ligado. Para atualizar, corre `npx wrangler deploy` outra vez.
