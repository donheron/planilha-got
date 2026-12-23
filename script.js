/* ───────── Configuração ───────── */
const SECOES = ["Comando GOT", "Sub-comando", "Coordenador", "Supervisor", "Supervisor Adm.", "Instrutor", "Operador Especial", "Operador", "Probatório", "Estagiário"];
const PATENTES = ["Comando Geral", "Coronel", "Ten-Coronel", "Major", "Capitão", "1º Tenente", "2º Tenente", "Subtenente", "1º Sargento", "2º Sargento", "3º Sargento", "Cabo", "Soldado", "Recruta"];
const STATUS = ["Ativo", "Inativo", "Suspenso", "Exonerado"];
const ESP = { "I.C": "Instrutor de Curso", "NEG": "Negociador", "GRA": "Helicóptero" };
const TABS = ["Registro", "Badges", "Legenda"];
const BADGE_MIN = 700, BADGE_MAX = 799;

/* ───────── Estado e utilitários ───────── */
let db = { mem: [] }, me = null, tab = "Registro", q = "";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const emUso = m => m.badge && m.status !== "Exonerado";
const hoje = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const dataBR = d => d ? String(d).split("-").reverse().join("/") : "—";

function toast(msg, erro) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "show" + (erro ? " erro" : "");
  clearTimeout(toast.id);
  toast.id = setTimeout(() => t.className = "", 3000);
}

/* ───────── GitHub (no lugar do servidor) ───────── */
// Preencha só se usar domínio próprio; em *.github.io é detectado sozinho.
const CONFIG = { dono: "", repo: "" };
const DONO = CONFIG.dono || location.hostname.split(".")[0];
const REPO = CONFIG.repo || location.pathname.split("/").filter((p, i, a) => p && !(i === a.length - 1 && p.includes(".")))[0] || location.hostname;
const API = `https://api.github.com/repos/${DONO}/${REPO}`;

// o token fica só nesta aba do navegador, nunca no repositório
let token = sessionStorage.getItem("got-token") || "";
let sha, fila = Promise.resolve(), versao = 0;

const gh = (url, opt = {}) => fetch(url, {
  cache: "no-store", ...opt,
  headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}` }
});
const paraBase64 = t => btoa(Array.from(new TextEncoder().encode(t), b => String.fromCharCode(b)).join(""));
const deBase64 = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, "")), c => c.charCodeAt(0)));

async function entrar(novoToken) {
  token = novoToken;
  const r = await gh(API);
  if (!r.ok) throw new Error(r.status === 401 ? "Token inválido ou expirado." : "Repositório não encontrado para esse token.");
  if (!(await r.json()).permissions?.push) throw new Error("Essa conta não pode editar o repositório.");
  const u = await gh("https://api.github.com/user");
  me = u.ok ? (await u.json()).login : "admin";
  sessionStorage.setItem("got-token", token);
}

function sair() {
  token = ""; me = null; sha = undefined;
  sessionStorage.removeItem("got-token");
}

async function lerDados() {
  if (me) {
    // admin lê direto do repositório, sempre a versão mais nova
    const r = await gh(`${API}/contents/data.json`);
    if (r.status === 404) { sha = undefined; return { mem: [] }; }
    if (!r.ok) throw 0;
    const j = await r.json();
    sha = j.sha;
    return JSON.parse(deBase64(j.content));
  }
  const r = await fetch(`data.json?t=${Date.now()}`);
  if (!r.ok) throw 0;
  return r.json();
}

async function load() {
  if (token && !me) {
    try { await entrar(token); } catch { sair(); }
  }
  try {
    db = await lerDados();
    // categorias removidas somem também dos cadastros antigos
    db.mem.forEach(m => m.esp = (m.esp || []).filter(e => e !== "DRO"));
  }
  catch { toast("Não foi possível carregar os dados.", true); }
  render();
}

// os salvamentos entram em fila: cada um precisa do "sha" gerado pelo anterior
function save(msg = "Alterações salvas.") {
  render();
  const conteudo = JSON.stringify(db, null, 1), v = versao;
  fila = fila.then(async () => {
    if (v !== versao) return;
    try {
      const r = await gh(`${API}/contents/data.json`, {
        method: "PUT",
        body: JSON.stringify({ message: `Atualiza efetivo (${me})`, content: paraBase64(conteudo), sha })
      });
      if (!r.ok) throw r.status;
      sha = (await r.json()).content.sha;
      toast(msg);
    } catch (status) {
      versao++;
      await load();
      toast(status === 409 ? "Outra pessoa salvou antes. Refaça sua alteração."
        : status === 403 || status === 404 ? "O token não tem permissão de escrita."
        : "Não foi possível salvar.", true);
    }
  });
}

/* ───────── Telas ───────── */
function render() {
  $("#nav").innerHTML = TABS.map(t => `<button class="${t === tab ? "on" : ""}" data-tab="${t}">${t}</button>`).join("");
  $("#auth").innerHTML = me
    ? `<span class="user">${esc(me)}</span><button class="btn ghost" data-act="logout">Sair</button>`
    : `<button class="btn pri" data-act="login">Entrar</button>`;
  document.querySelectorAll(".adm").forEach(e => e.classList.toggle("hide", !me));
  renderStats();
  $("#m").innerHTML = { Registro: telaRegistro, Badges: telaBadges, Legenda: telaLegenda }[tab]();
}

function renderStats() {
  const usados = new Set(db.mem.filter(emUso).map(m => m.badge)).size;
  const dados = [
    ["Membros", db.mem.filter(m => m.status !== "Exonerado").length],
    ["Ativos", db.mem.filter(m => m.status === "Ativo").length],
    ["Badges livres", BADGE_MAX - BADGE_MIN + 1 - usados]
  ];
  $("#stats").innerHTML = dados.map(([l, n]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join("");
}

function telaRegistro() {
  return `<div class="bar">
    <input id="busca" type="search" placeholder="Buscar nome, ID ou badge…" value="${esc(q)}" aria-label="Buscar">
    ${me ? '<button class="btn pri" data-act="novo">+ Novo membro</button>' : ""}
  </div>
  <div id="lista">${listaMembros()}</div>`;
}

function listaMembros() {
  const ql = q.trim().toLowerCase();
  const blocos = SECOES.map(secao => {
    const linhas = db.mem.map((m, i) => [m, i]).filter(([m]) =>
      m.secao === secao && (!ql || [m.nome, m.id, m.badge].join(" ").toLowerCase().includes(ql)));
    if (!linhas.length) return "";
    return `<section class="card">
      <h2>${secao}<span>${linhas.length}</span></h2>
      <div class="scroll"><table>
        <thead><tr><th>Badge</th><th>Nome</th><th>Patente</th><th>ID</th><th>Especialidades</th><th>Adv.</th><th>Status</th><th>Data</th>${me ? "<th></th>" : ""}</tr></thead>
        <tbody>${linhas.map(([m, i]) => linhaMembro(m, i)).join("")}</tbody>
      </table></div>
    </section>`;
  }).join("");
  if (blocos) return blocos;
  return `<div class="card vazio"><img src="logo.png" alt=""><p>${ql ? "Ninguém encontrado para essa busca." : "Nenhum membro cadastrado ainda."}</p></div>`;
}

function linhaMembro(m, i) {
  const adv = Math.min(3, Math.max(0, +m.adv || 0));
  return `<tr>
    <td><span class="badge">${esc(m.badge) || "—"}</span></td>
    <td class="nome">${esc(m.nome)}</td>
    <td>${esc(m.patente)}</td>
    <td class="mut">${esc(m.id) || "—"}</td>
    <td>${(m.esp || []).map(e => `<span class="chip" title="${esc(ESP[e] || e)}">${esc(e)}</span>`).join("")}</td>
    <td><span class="adv" title="${adv} de 3 advertências">${[0, 1, 2].map(n => `<i class="${n < adv ? "on" : ""}"></i>`).join("")}</span></td>
    <td><span class="tag ${esc(m.status)}">${esc(m.status)}</span></td>
    <td class="mut">${esc(dataBR(m.data))}</td>
    ${me ? `<td><button class="btn ghost sm" data-act="editar" data-i="${i}">Editar</button></td>` : ""}
  </tr>`;
}

function telaBadges() {
  const occ = {};
  db.mem.filter(emUso).forEach(m => occ[m.badge] = m.nome);
  let n = 0, h = "";
  for (let b = BADGE_MIN; b <= BADGE_MAX; b++) {
    const nome = occ[b], ocupado = nome !== undefined;
    if (ocupado) n++;
    const tag = me ? "button" : "div";
    const attrs = me ? `data-act="${ocupado ? "desvincular" : "vincular"}" data-b="${b}"` : "";
    h += `<${tag} class="b ${ocupado ? "occ" : "free"}" ${attrs} title="${ocupado ? esc(nome) : "Disponível"}"><b>${b}</b><span>${ocupado ? esc(nome) : "Disponível"}</span></${tag}>`;
  }
  return `<p class="resumo">${n} ocupados · ${BADGE_MAX - BADGE_MIN + 1 - n} disponíveis${me ? " · clique em um badge para vincular ou desvincular" : ""}</p><div class="grid">${h}</div>`;
}

function telaLegenda() {
  const bloco = (titulo, corpo) => `<section class="card pad"><h3>${titulo}</h3>${corpo}</section>`;
  const chips = l => `<div class="chips">${l.map(x => `<span class="chip">${x}</span>`).join("")}</div>`;
  return `<div class="legenda">
    ${bloco("Patentes", `<ol>${PATENTES.map(p => `<li>${p}</li>`).join("")}</ol>`)}
    ${bloco("Seções", `<ol>${SECOES.map(s => `<li>${s}</li>`).join("")}</ol>`)}
    ${bloco("Especialidades", `<ul>${Object.entries(ESP).map(([k, v]) => `<li><span class="chip">${k}</span> ${v}</li>`).join("")}</ul>`)}
    ${bloco("Status", `<div class="chips">${STATUS.map(s => `<span class="tag ${s}">${s}</span>`).join("")}</div><h3>Advertências</h3>${chips(["ADV 1", "ADV 2", "ADV 3"])}`)}
  </div>`;
}

/* ───────── Diálogos ───────── */
function modal(titulo, corpo, botoes, aoFechar) {
  $("#f").innerHTML = `<div class="dlg-head"><img src="logo.png" alt=""><h3>${titulo}</h3></div>${corpo}<div class="bar acoes">${botoes}</div>`;
  const d = $("#dlg");
  d.returnValue = "";
  d.onclose = () => { const r = d.returnValue; if (r && r !== "x") aoFechar(r, new FormData($("#f"))); };
  d.showModal();
}
// "Cancelar" pula a validação dos campos obrigatórios
const botoesOk = texto => `<button class="btn pri" value="ok">${texto}</button><button class="btn ghost" value="x" formnovalidate>Cancelar</button>`;
const opt = (lista, v) => lista.map(x => `<option ${x == v ? "selected" : ""}>${x}</option>`).join("");

function login() {
  modal("Entrar",
    `<label>Token do GitHub<input name="t" type="password" required autofocus autocomplete="current-password"></label>
     <p class="ajuda">Só para quem edita. <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Criar token</a></p>`,
    botoesOk("Entrar"),
    async (r, fd) => {
      try {
        await entrar(fd.get("t").trim());
        await load();
        toast("Bem-vindo, " + me + ".");
      } catch (e) {
        sair(); render();
        toast(e.message || "Falha ao entrar.", true);
      }
    });
}

async function logout() {
  sair();
  await load();
}

function vincular(b) {
  const livres = db.mem.map((m, i) => [m, i]).filter(([m]) => !m.badge && m.status !== "Exonerado");
  if (!livres.length) return toast("Ninguém sem badge. Cadastre alguém no Registro.", true);
  modal(`Vincular badge ${b}`,
    `<label>Pessoa<select name="p">${livres.map(([m, i]) => `<option value="${i}">${esc(m.nome)}${m.id ? " (" + esc(m.id) + ")" : ""}</option>`).join("")}</select></label>`,
    botoesOk("Vincular"),
    (r, fd) => { db.mem[+fd.get("p")].badge = b; save(); });
}

function desvincular(b) {
  const m = db.mem.find(m => m.badge === b && emUso(m));
  if (m && confirm(`Desvincular badge ${b} de ${m.nome}?`)) { m.badge = ""; save(); }
}

function editar(i) {
  const novo = i == null;
  const m = novo ? { id: "", badge: "", patente: "Recruta", nome: "", secao: "Probatório", status: "Ativo", data: hoje(), adv: 0, esp: [] } : db.mem[i];
  const usados = new Set(db.mem.filter((x, k) => k !== i && emUso(x)).map(x => x.badge));
  const badges = [];
  for (let b = BADGE_MIN; b <= BADGE_MAX; b++) if (!usados.has(b)) badges.push(b);

  modal(novo ? "Novo membro" : "Editar membro",
    `<div class="form">
      <label class="full">Nome<input name="nome" required value="${esc(m.nome)}"></label>
      <label>ID (Passaporte)<input name="id" value="${esc(m.id)}"></label>
      <label>Badge<select name="badge"><option value="">Sem badge</option>${opt(badges, m.badge)}</select></label>
      <label>Patente<select name="patente">${opt(PATENTES, m.patente)}</select></label>
      <label>Seção<select name="secao">${opt(SECOES, m.secao)}</select></label>
      <label>Status<select name="status">${opt(STATUS, m.status)}</select></label>
      <label>Advertências<select name="adv">${opt([0, 1, 2, 3], m.adv)}</select></label>
      <label class="full">Data<input type="date" name="data" value="${esc(m.data)}"></label>
      <fieldset class="full"><legend>Especialidades</legend>${Object.entries(ESP).map(([k, v]) =>
        `<label class="check"><input type="checkbox" name="esp" value="${k}" ${(m.esp || []).includes(k) ? "checked" : ""}><span title="${v}">${k}</span></label>`).join("")}</fieldset>
    </div>`,
    botoesOk("Salvar") + (novo ? "" : '<button class="btn red" value="del" formnovalidate>Excluir</button>'),
    (r, fd) => {
      if (r === "del") {
        if (confirm(`Excluir ${m.nome}?`)) { db.mem.splice(i, 1); save("Membro excluído."); }
        return;
      }
      // especialidades antigas fora da lista são preservadas
      const extras = (m.esp || []).filter(e => !(e in ESP));
      const o = {
        ...m,
        id: fd.get("id").trim(), nome: fd.get("nome").trim(),
        badge: fd.get("badge") ? +fd.get("badge") : "",
        patente: fd.get("patente"), secao: fd.get("secao"), status: fd.get("status"),
        adv: +fd.get("adv"), data: fd.get("data"),
        esp: [...fd.getAll("esp"), ...extras]
      };
      novo ? db.mem.push(o) : db.mem[i] = o;
      save();
    });
}

/* ───────── Exportar / importar ───────── */
function baixar(nome, tipo, conteudo) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.download = nome;
  a.click();
  URL.revokeObjectURL(a.href);
}

function exportarCSV() {
  // aspas protegem ";" e o apóstrofo impede que o Excel execute fórmulas
  const cel = v => { let s = String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const linhas = [["ID", "Badge", "Patente", "Nome", "Seção", "Status", "Adv", "Data", "Especialidades"],
    ...db.mem.map(m => [m.id, m.badge, m.patente, m.nome, m.secao, m.status, m.adv, m.data, (m.esp || []).join(", ")])];
  baixar("got.csv", "text/csv", "\ufeff" + linhas.map(l => l.map(cel).join(";")).join("\n"));
}

async function importar(input) {
  const arquivo = input.files[0];
  input.value = "";
  if (!me || !arquivo) return;
  try {
    const novo = JSON.parse(await arquivo.text());
    if (!Array.isArray(novo.mem)) throw 0;
    if (!confirm(`Substituir os ${db.mem.length} registros atuais pelos ${novo.mem.length} do arquivo?`)) return;
    db = { mem: novo.mem };
    save("Backup importado.");
  } catch {
    toast("Arquivo inválido.", true);
  }
}

/* ───────── Eventos ───────── */
const ACOES = {
  login, logout,
  novo: () => editar(),
  editar: el => editar(+el.dataset.i),
  vincular: el => vincular(+el.dataset.b),
  desvincular: el => desvincular(+el.dataset.b)
};
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act],[data-tab]");
  if (!el) return;
  if (el.dataset.tab) { tab = el.dataset.tab; render(); }
  else ACOES[el.dataset.act](el);
});
// só a lista é redesenhada, para a busca não perder o foco
document.addEventListener("input", e => {
  if (e.target.id === "busca") { q = e.target.value; $("#lista").innerHTML = listaMembros(); }
});
$("#expJson").onclick = () => baixar("got-backup.json", "application/json", JSON.stringify(db, null, 1));
$("#expCsv").onclick = exportarCSV;
$("#impFile").onchange = e => importar(e.target);

load();
