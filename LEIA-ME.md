# Gilla WebXR — versão otimizada para GitHub Pages

O que mudou (nada do jogo foi tirado):

1. **Mapa comprimido (.gz)**: as pastas `assets/cells`, `assets/col` e `assets/dyn` passaram de ~400 MB para ~108 MB.
   O jogo já tinha suporte para isto (`"gz": true` no `assets/map.json`); descomprime no browser.
2. **Cache (sw.js)**: os bocados do mapa ficam guardados no browser. Na 2ª visita, ou ao voltar a uma zona,
   não se descarregam outra vez. Quando mudares o jogo, altera `BUILD` no `index.html` e a cache antiga é apagada.
3. **Modo leve automático** para aparelhos com 4 GB de RAM ou menos, tablets e telemóveis: sem antialiasing,
   menos pixels e o mapa a carregar um pouco mais perto. Os óculos VR ficam iguais.
   Para forçar: `?low=1` (leve) ou `?low=0` (normal) no fim do endereço.
4. **Texturas mais leves na memória (só no modo leve)**: as imagens são reduzidas ao carregar (texturas até 512 px,
   lightmap até 2048 px em vez de 4096×6144). Os ficheiros ficam iguais; usa cerca de 4x menos memória gráfica,
   o que evita o crash nos tablets.
5. **Sem soluços**: os bocados do mapa são montados um de cada vez, em vez de vários no mesmo frame.
6. **Resolução dinâmica** (fora do VR): se o jogo fica lento, baixa um pouco a resolução; se tem folga, volta a subir.
7. Adicionados os ficheiros dos monstros (modelos, sons e texturas) que faltavam no download anterior.

## Publicar no GitHub Pages
São mais de 2000 ficheiros, e o site do GitHub só deixa enviar 100 de cada vez. Usa o GitHub Desktop ou o git:

    git init && git add . && git commit -m "site"
    git branch -M main
    git remote add origin https://github.com/TEU-USER/TEU-REPO.git
    git push -u origin main

Depois: Settings → Pages → Source: "Deploy from a branch" → main / (root).
