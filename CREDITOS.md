# Créditos e licenças de terceiros

## Incluído no repositório
| Item | Uso | Licença |
|---|---|---|
| Jersey 10 e Jersey 15, The Soft Type Project Authors | texto do Pixel explicativo | SIL Open Font License 1.1 (`skills/ai-slop-video/motor/fontes/OFL-jersey10.txt`, `OFL-jersey15.txt`) |
| Lilita One, Juan Montoreano | texto do Low-poly retrô, do Ranking em faixas e da Comparação de escala | SIL Open Font License 1.1 (`skills/ai-slop-video/motor/fontes/OFL-lilitaone.txt`) |
| Poppins, The Poppins Project Authors | texto da tela 2D e do 3D liso | SIL Open Font License 1.1 (`skills/ai-slop-video/motor/fontes/OFL-poppins.txt`) |
| [Natural Earth](https://www.naturalearthdata.com) 5.2.0-pre, escalas 1:110 milhões e 1:50 milhões | contornos de países e estados (`skills/ai-slop-video/motor/dados/`, simplificados por `gerar.js`) | domínio público ([termos](https://www.naturalearthdata.com/about/terms-of-use/)); "Made with Natural Earth" |
| [Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/collections/blue-marble/), julho de 2004 (Reto Stöckli, NASA Earth Observatory) | Terra do Mapa que muda (`skills/ai-slop-video/formatos/mapa-que-muda/dados/terra.jpg`) | imagem da NASA, em geral sem proteção autoral nos EUA; cite a NASA e não sugira apoio dela ([regras](https://www.nasa.gov/nasa-brand-center/images-and-media/)) |

## Dados consultados
| Item | Uso |
|---|---|
| IBGE, [Evolução da divisão territorial do Brasil 1872-2010](https://geoftp.ibge.gov.br/organizacao_do_territorio/estrutura_territorial/evolucao_da_divisao_territorial_do_brasil/evolucao_da_divisao_territorial_do_brasil_1872_2010/evolucao_da_divisao_territorial_mapas.pdf) | conferência dos limites antigos no exemplo do Mapa que muda. Nenhum arquivo do IBGE acompanha a skill: os contornos são do Natural Earth |

Quem publicar um vídeo com o Mapa que muda deve citar NASA e Natural Earth na descrição, além da fonte das datas.

## Instalado por quem usa (não incluído)
| Item | Uso | Licença |
|---|---|---|
| [@napi-rs/canvas](https://github.com/Brooooooklyn/canvas) | fontes, PNG e tela 2D | MIT (embute Skia, BSD de 3 cláusulas) |
| [Three.js](https://threejs.org) 0.188 | 3D do motor livre | MIT |
| [cannon-es](https://github.com/pmndrs/cannon-es) 0.20 | física | MIT |
| [opentype.js](https://github.com/opentypejs/opentype.js) 1.3 | letras em 3D | MIT |
| Famílias de letra do [Fontsource](https://fontsource.org) (lista em `skills/ai-slop-video/package.json`) | textos do motor livre | SIL Open Font License 1.1 ou Apache 2.0, conforme a família |
| Chrome, Edge ou Chromium, o que a pessoa já tiver | desenha os quadros | licença do próprio navegador |
| [FFmpeg](https://ffmpeg.org/legal.html) com x264 | vídeo e áudio | LGPL/GPL, conforme a compilação |
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) e modelos Whisper | transcrição local | MIT |
| [Node.js](https://nodejs.org) | execução | MIT |

Céu, materiais, bonecos, multidões, iluminação final e som do motor livre, rasterizadores de pixels e de 3D (retrô e liso), simulação, cenas, trilhas e efeitos sonoros são código original deste projeto. Fora a imagem da NASA, nenhuma imagem, vídeo, música ou gravação de terceiros acompanha a skill.

## Fatos dos exemplos
Os exemplos mostram a técnica. Antes de reaproveitar um número deles, confira a fonte.

Temperatura de estouro da pipoca (cerca de 180 °C), vapor de água sob a casca e expansão do amido: Virot e Ponomarenko, *Popcorn: critical temperature, jump and sound*, Journal of the Royal Society Interface, 2015. https://doi.org/10.1098/rsif.2014.1247
