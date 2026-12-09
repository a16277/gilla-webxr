# App de PC do Gilla WebXR (Windows, Mac, Linux)

App feita com Electron. **O jogo vem todo dentro da app**, por isso funciona **sem internet** (entras no lobby e jogas sozinho; servidores públicos precisam de internet). Junta:
- **Menu de definições** (barra no topo): Gráficos (Automático / Normal / Leve / Muito leve), Ecrã inteiro (F11), Recarregar.
- **"A jogar Gilla WebXR" no Discord** (ver abaixo).

## Como obter os instaladores (feitos pelo GitHub, para os 3 sistemas)
Não precisas de um Mac nem de um PC Windows: o GitHub compila os três por ti.
1. No GitHub, abre a aba **Actions** → workflow **"Construir apps de PC"** → **Run workflow**.
2. Espera uns minutos. No fim, abre essa execução e descarrega, em **Artifacts**:
   - `Gilla-Windows` → `.exe`
   - `Gilla-macOS` → `.dmg`
   - `Gilla-Linux` → `.AppImage`
3. Para fazer uma **Release** pública com os ficheiros: cria uma tag, por exemplo `v1.0.0`
   (`git tag v1.0.0 && git push origin v1.0.0`). O workflow publica os instaladores na Release.

## "A jogar Gilla WebXR" no Discord
1. Vai a https://discord.com/developers/applications → **New Application**, chama-lhe **Gilla WebXR**.
2. Copia o **Application ID**.
3. Em **Rich Presence → Art Assets**, carrega o ícone com o nome `icon` (o `desktop/icon.png`).
4. Mete o Application ID numa das formas:
   - no ficheiro `desktop/main.js`, na linha `const DISCORD_ID = ...`, ou
   - na variável de ambiente `GILLA_DISCORD_ID` quando constróis.
Sem isto, a app funciona na mesma, só não mostra o "A jogar".

## Aviso sobre o Mac (e Windows)
Os instaladores saem **sem assinatura digital** (assinar custa dinheiro: ~99 USD/ano no Mac).
Por isso, ao abrir pela 1.ª vez:
- **Mac:** clica com o botão direito no `.app` → **Abrir** → **Abrir** (só é preciso uma vez).
- **Windows:** no aviso "SmartScreen", clica em **Mais informações** → **Executar mesmo assim**.
Não é vírus, é só por não estar assinado.

## Correr localmente (para testar)
```
cd desktop
npm install
npm start
```
