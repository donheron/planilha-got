// Brasão em 3D: camadas empilhadas dão espessura de medalha.
// Balança sozinho, inclina na direção do mouse e gira ao clicar.
(() => {
  const moeda = document.getElementById("moeda"), disco = moeda.querySelector(".disco");
  const ESPESSURA = 18; // px

  const camada = (z, classe, verso) => {
    const img = document.createElement("img");
    img.src = "logo.png";
    img.alt = "";
    img.className = classe;
    img.style.transform = `translateZ(${z}px)` + (verso ? " rotateY(180deg)" : "");
    disco.appendChild(img);
  };
  camada(-ESPESSURA / 2 - .5, "face", true);
  for (let z = -ESPESSURA / 2; z < ESPESSURA / 2; z++) camada(z, "borda");
  camada(ESPESSURA / 2, "face");

  const parado = matchMedia("(prefers-reduced-motion: reduce)");
  const alvo = { x: 0, y: 0 }, atual = { x: 0, y: 0 };
  let giro = 0, giroAlvo = 0, ultimoMouse = -1e9;

  addEventListener("pointermove", e => {
    const r = moeda.getBoundingClientRect();
    const limite = v => Math.max(-1, Math.min(1, v));
    alvo.y = limite((e.clientX - r.left - r.width / 2) / 500) * 35;
    alvo.x = limite((e.clientY - r.top - r.height / 2) / 400) * -25;
    ultimoMouse = performance.now();
  });
  moeda.addEventListener("click", () => giroAlvo += 360);

  function quadro(t) {
    if (!parado.matches) {
      // sem mouse por alguns segundos, volta a balançar sozinho
      const livre = t - ultimoMouse > 3000;
      const y = livre ? Math.sin(t / 1400) * 28 : alvo.y;
      const x = livre ? Math.sin(t / 2100) * 7 : alvo.x;
      atual.x += (x - atual.x) * .06;
      atual.y += (y - atual.y) * .06;
      giro += (giroAlvo - giro) * .05;
      disco.style.transform = `translateY(${Math.sin(t / 900) * 6}px) rotateX(${atual.x}deg) rotateY(${atual.y + giro}deg)`;
    } else {
      disco.style.transform = "rotateY(-18deg)";
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
})();
