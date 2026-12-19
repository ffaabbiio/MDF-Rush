// Rode "node empacotar.cjs" depois de editar a fase ou trocar o GLB.
const fs = require('node:fs');
process.chdir(__dirname);
const texto = (p) => fs.readFileSync(p, 'utf8');
const base64 = (p) => fs.readFileSync(p).toString('base64');
const css = texto('style.css').replace(
  /url\('\.\/(.*?)'\)/g,
  (_, p) => "url('data:font/woff2;base64," + base64(p) + "')",
);
const modelo = fs.existsSync('assets/personagem.glb') ? base64('assets/personagem.glb') : '';
const html = texto('index.html')
  .replace(/<script data-local>[\s\S]*?<\/script>/, '')
  .replace('<link rel="stylesheet" href="./style.css">', () => '<style>' + css + '</style>')
  .replace(/<script src="\.\/(.*?)"><\/script>/g, (_, p) => {
    const codigo = texto(p).replace(/<\/script/gi, '<\\/script');
    const dados =
      p === 'src/actor.js' && modelo ? '<script>window.GLB_PORTATIL="' + modelo + '";</script>' : '';
    return dados + '<script>\n' + codigo + '\n</script>';
  });
fs.writeFileSync('Jogar.html', html);
console.log('Jogar.html gerado com ' + (modelo ? 'modelo incorporado' : 'personagem alternativo'));
