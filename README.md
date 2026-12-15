# SUMO KIAI 相撲

Jogo de luta de sumô 2D em pixel art, feito com [Phaser 3](https://phaser.io), que roda direto no navegador.
Inspirado nos jogos de luta de arcade: barras de equilíbrio, barra de especial (KIAI), comandos de meia-lua e golpe especial com cut-in.

**Jogar:** https://welyngton.github.io/sumo/

## Modos
- **Basho (1 jogador):** escolha seu rikishi e vença 5 lutas, do maegashira ao yokozuna, para conquistar o yūshō.
- **Versus (2 jogadores):** no mesmo teclado.
- **Dojo (treino):** pratique os golpes contra um boneco.
- **Glossário:** técnicas, termos e rituais do sumô, com kanji e explicação.

## Controles
| Ação | Jogador 1 | Jogador 2 |
|---|---|---|
| Mover | A / D | ← / → |
| Henka (esquiva) | W | ↑ |
| Firmar os pés | S | ↓ |
| Tsuppari | J | , ou Numpad 1 |
| Oshi | K | . ou Numpad 2 |
| Agarrar o mawashi | L | / ou Numpad 3 |
| Kiai (especial) | U | ; ou Numpad 0 |

No modo 1 jogador também funcionam as setas + Z X C V. Em celular aparecem botões na tela.

**Especiais:** ↓↘→+J Tsukidashi · →↓↘+K Kachiage · ↓↙←+J Hatakikomi · →→ investida
**No agarrão:** segure → e aperte L = Yorikiri · ←+L Uwatenage · ↓+L Shitatenage · K solta

## O que tem de sumô de verdade
Tachiai com "Hakkeyoi!" e matta (largada falsa), shiko e shio antes da luta, gyōji com gunbai, tawara na borda,
kimarite anunciado no fim (oshidashi, yorikiri, tsukidashi, uwatenage, shitatenage, hatakikomi, okuridashi,
tsukiotoshi, yoritaoshi, isamiashi, fumidashi…), mono-ii e torinaoshi, kinboshi, zabuton voando quando o yokozuna cai
e o placar de shiroboshi (estrelas brancas). Os termos seguem o
[Glossário de sumô da Wikipédia](https://pt.wikipedia.org/wiki/Gloss%C3%A1rio_de_sum%C3%B4).

## Como funciona
Toda a arte é gerada por código em tempo de execução (`docs/src/art-*.js`): cada rikishi é desenhado num buffer de
pixels com sombreamento em 3 tons e contorno, e o som é sintetizado com WebAudio. Não há build: o site estático fica
em `docs/` e é publicado pelo GitHub Pages.

Para rodar localmente: `npx http-server docs` e abra http://localhost:8080.
