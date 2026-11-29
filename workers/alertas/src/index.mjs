var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/worker.js
var MESES = 3;
var MIN_DIAS = 5;
var QUEDA_MINIMA = 0.08;
var MAX_ALERTAS_POR_IP = 6;
var TTL_RL = 3600;
var json = /* @__PURE__ */ __name((obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", ...extra }
}), "json");
function cors(env, req) {
  const permitidos = [env.SITE, "http://localhost:8099", "http://127.0.0.1:8099"];
  const origem = req.headers.get("origin") || "";
  const permitido = permitidos.includes(origem) ? origem : env.SITE;
  return {
    "access-control-allow-origin": permitido,
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
    vary: "origin"
  };
}
__name(cors, "cors");
var html = /* @__PURE__ */ __name((corpo, status = 200, extra = {}) => new Response(corpo, {
  status,
  headers: { "content-type": "text/html; charset=utf-8", ...extra }
}), "html");
var emailValido = /* @__PURE__ */ __name((e) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e || ""), "emailValido");
var iataValido = /* @__PURE__ */ __name((c) => /^[A-Z]{3}$/.test(c || ""), "iataValido");
var hoje = /* @__PURE__ */ __name(() => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), "hoje");
function dataValida(d) {
  return /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !Number.isNaN(Date.parse(d));
}
__name(dataValida, "dataValida");
function somarDias(iso, dias) {
  const d = /* @__PURE__ */ new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
__name(somarDias, "somarDias");
function brl(v) {
  return "R$ " + Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}
__name(brl, "brl");
function dataBR(iso) {
  if (!iso || iso.length < 10) return "";
  return iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4);
}
__name(dataBR, "dataBR");
function token() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(token, "token");
var esc = /* @__PURE__ */ __name((s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), "esc");
function linkTarifa(env, oferta) {
  let alvo = oferta.link || "";
  if (alvo && !/^https?:\/\//.test(alvo)) alvo = "https://www.aviasales.com" + alvo;
  return "https://tp.media/r?marker=" + env.TP_MARKER + "&p=" + env.P_AVIASALES + "&u=" + encodeURIComponent(alvo);
}
__name(linkTarifa, "linkTarifa");
async function consultarTP(env, orig, dest, meses) {
  const ofertas = [];
  for (const mes of meses) {
    const qs = new URLSearchParams({
      origin: orig,
      destination: dest,
      departure_at: mes,
      one_way: "false",
      direct: "false",
      currency: "brl",
      limit: "30",
      page: "1",
      sorting: "price",
      unique: "false",
      token: env.TP_TOKEN
    });
    try {
      const r = await fetch("https://api.travelpayouts.com/aviasales/v3/prices_for_dates?" + qs, {
        headers: { accept: "application/json" },
        cf: { cacheTtl: 3600 }
      });
      if (!r.ok) continue;
      const j = await r.json();
      (j.data || []).forEach((o) => {
        const ida = (o.departure_at || "").slice(0, 10);
        if (!ida || !o.price || !o.link) return;
        if (ida < somarDias(hoje(), MIN_DIAS)) return;
        ofertas.push({
          ida,
          volta: (o.return_at || "").slice(0, 10) || null,
          preco: Math.round(o.price),
          cia: (o.airline || "").toUpperCase(),
          escalas: o.transfers || 0,
          duracao: o.duration || 0,
          link: o.link
        });
      });
    } catch (e) {
    }
  }
  ofertas.sort((a, b) => a.preco - b.preco);
  return ofertas;
}
__name(consultarTP, "consultarTP");
function proximosMeses(n) {
  const lista = [];
  const d = /* @__PURE__ */ new Date();
  let ano = d.getUTCFullYear();
  let mes = d.getUTCMonth() + 1;
  for (let i = 0; i < n; i++) {
    lista.push(ano + "-" + String(mes).padStart(2, "0"));
    mes++;
    if (mes > 12) {
      mes = 1;
      ano++;
    }
  }
  return lista;
}
__name(proximosMeses, "proximosMeses");
async function enviarEmail(env, { para, assunto, corpo, descadastro }) {
  if (!env.RESEND_API_KEY) {
    console.log("RESEND_API_KEY ausente: e-mail nao enviado para", para);
    return { ok: false, erro: "sem chave de envio" };
  }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: "Bearer " + env.RESEND_API_KEY,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      from: env.REMETENTE,
      to: [para],
      reply_to: env.RESPONDER_PARA,
      subject: assunto,
      html: corpo,
      text: corpo.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
      headers: descadastro ? { "List-Unsubscribe": "<" + descadastro + ">", "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : void 0
    })
  });
  const txt = await r.text();
  if (!r.ok) console.log("Resend erro", r.status, txt.slice(0, 300));
  return { ok: r.ok, status: r.status, detalhe: txt.slice(0, 200) };
}
__name(enviarEmail, "enviarEmail");
function molduraEmail(titulo, conteudo) {
  const cor = "#0369a1";
  return `<div style="margin:0;padding:0;background:#eef3f8;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f8;padding:24px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5ebf2">
        <tr><td style="background:${cor};padding:20px 24px">
          <div style="color:#ffffff;font-size:18px;font-weight:800;letter-spacing:-.02em">PennerTech Viagens</div>
          <div style="color:#cfe9fb;font-size:12px;margin-top:2px">alertas de tarifas a\xE9reas</div>
        </td></tr>
        <tr><td style="padding:26px 24px">
          <h1 style="margin:0 0 14px;font-size:20px;line-height:1.3;color:#0f172a;letter-spacing:-.02em">${titulo}</h1>
          ${conteudo}
        </td></tr>
        <tr><td style="padding:16px 24px;background:#f7fafc;border-top:1px solid #e5ebf2;color:#5b7286;font-size:11px;line-height:1.6">
          Voc\xEA recebe este e-mail porque cadastrou um alerta em viagens.pennertech.com.br.
          Quando voc\xEA compra por um link nosso, podemos receber comiss\xE3o do parceiro \u2014 sem custo extra para voc\xEA.
          O pre\xE7o \xE9 confirmado no site do parceiro no momento da compra.
        </td></tr>
      </table>
    </td></tr>
  </table>
</div>`;
}
__name(molduraEmail, "molduraEmail");
function botao(url, texto, cor = "#0369a1") {
  return `<div style="margin:20px 0"><a href="${url}" style="display:inline-block;background:${cor};color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 22px;border-radius:10px">${texto}</a></div>`;
}
__name(botao, "botao");
function emailConfirmacao(env, alerta) {
  const r = alerta.rotas[0];
  const link = env.SITE.replace(/\/$/, "") + "/alertas/confirmar?t=" + alerta.token;
  return molduraEmail(
    "Confirme seu alerta de pre\xE7o",
    `<p style="margin:0 0 12px;color:#475569;font-size:14px;line-height:1.6">
       Falta um clique para ativar o alerta da rota <strong>${esc(r.o)} \u2192 ${esc(r.d)}</strong>${r.ida ? ", com ida em " + dataBR(r.ida) : ""}${r.alvo ? ", avisando quando o pre\xE7o ficar abaixo de <strong>" + brl(r.alvo) + "</strong>" : ""}.
     </p>
     ${botao(link, "Ativar meu alerta")}
     <p style="margin:0;color:#5b7286;font-size:12px;line-height:1.6">
       Se voc\xEA n\xE3o fez este cadastro, ignore este e-mail \u2014 nada ser\xE1 enviado.
     </p>`
  );
}
__name(emailConfirmacao, "emailConfirmacao");
function emailAlerta(env, alerta, oferta, nota) {
  const r = alerta.rotas[0];
  const pausar = env.SITE.replace(/\/$/, "") + "/alertas/pausar?t=" + alerta.token;
  const cancelar = env.SITE.replace(/\/$/, "") + "/alertas/cancelar?t=" + alerta.token;
  const escalas = oferta.escalas === 0 ? "voo direto" : oferta.escalas + " escala(s)";
  const dur = oferta.duracao ? Math.floor(oferta.duracao / 60) + "h" + String(oferta.duracao % 60).padStart(2, "0") : "";
  return molduraEmail(
    "O pre\xE7o caiu: " + brl(oferta.preco),
    `<p style="margin:0 0 16px;color:#475569;font-size:14px;line-height:1.6">${nota}</p>
     <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5ebf2;border-radius:12px;padding:0">
       <tr><td style="padding:16px 18px">
         <div style="font-size:12px;color:#5b7286;text-transform:uppercase;letter-spacing:.06em;font-weight:700">${esc(r.o)} \u2192 ${esc(r.d)}</div>
         <div style="font-size:30px;font-weight:800;color:#15803d;letter-spacing:-.03em;margin:4px 0">${brl(oferta.preco)}</div>
         <div style="color:#475569;font-size:13px">${dataBR(oferta.ida)}${oferta.volta ? " \u2192 " + dataBR(oferta.volta) : " (s\xF3 ida)"} \xB7 ${esc(oferta.cia)} \xB7 ${escalas}${dur ? " \xB7 " + dur : ""}</div>
       </td></tr>
     </table>
     ${botao(linkTarifa(env, oferta), "Ver esta tarifa no Aviasales")}
     <p style="margin:0 0 18px;color:#5b7286;font-size:12px;line-height:1.6">
       Tarifa registrada nesta verifica\xE7\xE3o. Pode mudar at\xE9 a compra \u2014 confira o valor final no parceiro.
       ${r.alvo ? "Seu alvo era " + brl(r.alvo) + "." : ""}
     </p>
     <p style="margin:0;color:#5b7286;font-size:11px;line-height:1.7">
       <a href="${pausar}" style="color:#5b7286">Pausar por 30 dias</a> \xB7
       <a href="${cancelar}" style="color:#5b7286">Cancelar alerta</a>
     </p>`
  );
}
__name(emailAlerta, "emailAlerta");
function pagina(titulo, mensagem, extra = "") {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(titulo)} | PennerTech Viagens</title>
<style>
body{margin:0;background:#eef3f8;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a}
.card{max-width:520px;margin:8vh auto;background:#fff;border:1px solid #e5ebf2;border-radius:16px;padding:28px;box-shadow:0 12px 32px rgba(15,23,42,.08)}
h1{font-size:20px;margin:0 0 10px;letter-spacing:-.02em}
p{color:#475569;font-size:14px;line-height:1.65;margin:0 0 12px}
a.btn{display:inline-block;margin-top:8px;background:#0369a1;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 20px;border-radius:10px}
small{color:#5b7286}
</style></head><body><div class="card">
<h1>${esc(titulo)}</h1>
<p>${mensagem}</p>
${extra}
<p style="margin-top:18px"><a class="btn" href="https://viagens.pennertech.com.br/">Voltar ao site</a></p>
<small>PennerTech Viagens \xB7 alertas de tarifas</small>
</div></body></html>`;
}
__name(pagina, "pagina");
async function lerAlerta(env, t) {
  if (!t || !/^[a-f0-9]{32}$/.test(t)) return null;
  const bruto = await env.ALERTAS.get("a:" + t);
  if (!bruto) return null;
  try {
    return JSON.parse(bruto);
  } catch (e) {
    return null;
  }
}
__name(lerAlerta, "lerAlerta");
async function gravarAlerta(env, alerta) {
  await env.ALERTAS.put("a:" + alerta.token, JSON.stringify(alerta));
}
__name(gravarAlerta, "gravarAlerta");
async function limitarPorIP(env, req) {
  const ip = req.headers.get("cf-connecting-ip") || "sem-ip";
  const chave = "rl:" + ip;
  const atual = Number(await env.ALERTAS.get(chave) || 0);
  if (atual >= MAX_ALERTAS_POR_IP) return false;
  await env.ALERTAS.put(chave, String(atual + 1), { expirationTtl: TTL_RL });
  return true;
}
__name(limitarPorIP, "limitarPorIP");
async function criarAlerta(req, env) {
  let corpo;
  try {
    corpo = await req.json();
  } catch (e) {
    return json({ ok: false, erro: "JSON inv\xE1lido" }, 400);
  }
  const email = String(corpo.email || "").trim().toLowerCase();
  const orig = String(corpo.origem || "").toUpperCase().trim();
  const dest = String(corpo.destino || "").toUpperCase().trim();
  let ida = String(corpo.ida || "").trim();
  let volta = String(corpo.volta || "").trim();
  const alvo = corpo.alvo ? Math.round(Number(corpo.alvo)) : null;
  if (!emailValido(email)) return json({ ok: false, erro: "Informe um e-mail v\xE1lido." }, 400);
  if (!iataValido(orig) || !iataValido(dest) || orig === dest)
    return json({ ok: false, erro: "Rota inv\xE1lida." }, 400);
  if (!dataValida(ida) || ida < somarDias(hoje(), 3))
    return json({ ok: false, erro: "Escolha uma data de ida a partir de 3 dias." }, 400);
  if (volta && (!dataValida(volta) || volta <= ida)) volta = "";
  if (alvo !== null && (Number.isNaN(alvo) || alvo < 50 || alvo > 5e4))
    return json({ ok: false, erro: "Valor alvo inv\xE1lido." }, 400);
  if (!await limitarPorIP(env, req))
    return json({ ok: false, erro: "Muitos cadastros deste computador. Tente novamente em 1 hora." }, 429);
  const alerta = {
    token: token(),
    email,
    rotas: [{ o: orig, d: dest, nome: String(corpo.destino_nome || "").slice(0, 60), ida, volta: volta || null, alvo }],
    status: "pendente",
    criado: (/* @__PURE__ */ new Date()).toISOString(),
    confirmado: null,
    ultimo_check: null,
    ultimo_menor: null,
    historico: [],
    ip: (req.headers.get("cf-connecting-ip") || "").slice(0, 45)
  };
  await gravarAlerta(env, alerta);
  const envio = await enviarEmail(env, {
    para: email,
    assunto: "Confirme seu alerta: " + orig + " \u2192 " + dest,
    corpo: emailConfirmacao(env, alerta),
    descadastro: env.SITE.replace(/\/$/, "") + "/alertas/cancelar?t=" + alerta.token
  });
  if (!envio.ok) {
    await env.ALERTAS.delete("a:" + alerta.token);
    if (envio.erro === "sem chave de envio") {
      return json({ ok: false, erro: "Envio de e-mail indispon\xEDvel no momento. Tente mais tarde." }, 503);
    }
    return json({ ok: false, erro: "N\xE3o conseguimos enviar o e-mail de confirma\xE7\xE3o. Tente novamente." }, 502);
  }
  return json({
    ok: true,
    mensagem: "Enviamos um e-mail de confirma\xE7\xE3o para " + email + ". Clique no link para ativar o alerta."
  });
}
__name(criarAlerta, "criarAlerta");
async function verificarAlertas(env) {
  const inicio = Date.now();
  let cursor;
  let total = 0;
  let enviados = 0;
  const cacheRotas = /* @__PURE__ */ new Map();
  const meses = proximosMeses(MESES);
  do {
    const pagina2 = await env.ALERTAS.list({ prefix: "a:", cursor, limit: 200 });
    for (const chave of pagina2.keys) {
      const alerta = await lerAlerta(env, chave.name.slice(2));
      if (!alerta || alerta.status !== "ativo") continue;
      total++;
      const r = alerta.rotas[0];
      const idRota = r.o + "-" + r.d;
      let ofertas = cacheRotas.get(idRota);
      if (!ofertas) {
        ofertas = await consultarTP(env, r.o, r.d, meses);
        cacheRotas.set(idRota, ofertas);
      }
      if (!ofertas.length) {
        alerta.ultimo_check = (/* @__PURE__ */ new Date()).toISOString();
        await gravarAlerta(env, alerta);
        continue;
      }
      const alvoIda = r.ida ? Date.parse(r.ida) : null;
      const candidatas = alvoIda ? ofertas.filter((o) => Math.abs(Date.parse(o.ida) - alvoIda) <= 10 * 864e5) : ofertas;
      const escolhida = (candidatas.length ? candidatas : ofertas)[0];
      const anterior = alerta.ultimo_menor;
      let nota = "";
      if (anterior && escolhida.preco < anterior * (1 - QUEDA_MINIMA)) {
        const pct = Math.round((1 - escolhida.preco / anterior) * 100);
        nota = "O pre\xE7o desta rota caiu " + pct + "% desde a \xFAltima verifica\xE7\xE3o (" + brl(anterior) + ").";
      }
      if (r.alvo && escolhida.preco <= r.alvo && (!anterior || anterior > r.alvo)) {
        nota = "A tarifa atingiu o valor que voc\xEA pediu (" + brl(r.alvo) + ").";
      }
      if (nota) {
        const envio = await enviarEmail(env, {
          para: alerta.email,
          assunto: "Caiu: " + r.o + " \u2192 " + r.d + " por " + brl(escolhida.preco),
          corpo: emailAlerta(env, alerta, escolhida, nota),
          descadastro: env.SITE.replace(/\/$/, "") + "/alertas/cancelar?t=" + alerta.token
        });
        if (envio.ok) enviados++;
      }
      alerta.ultimo_menor = escolhida.preco;
      alerta.ultimo_check = (/* @__PURE__ */ new Date()).toISOString();
      alerta.historico = (alerta.historico || []).slice(-9).concat([{ d: escolhida.ida.slice(0, 10), p: escolhida.preco }]);
      await gravarAlerta(env, alerta);
    }
    cursor = pagina2.list_complete ? null : pagina2.cursor;
  } while (cursor && Date.now() - inicio < 2e4);
  console.log(JSON.stringify({ evento: "cron_alertas", total, enviados, ms: Date.now() - inicio }));
  return { total, enviados };
}
__name(verificarAlertas, "verificarAlertas");
var worker_default = {
  async fetch(request, env) {
    const cab = cors(env, request);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cab });
    const url = new URL(request.url);
    const rota = url.pathname.replace(/\/+$/, "") || "/";
    if (rota === "/" || rota === "/status") {
      return json({ ok: true, servico: "pennertech-alertas", kv: !!env.ALERTAS, envio: !!env.RESEND_API_KEY }, 200, cab);
    }
    if (rota === "/alertas" && request.method === "POST") {
      const r = await criarAlerta(request, env);
      Object.entries(cab).forEach(([k, v]) => r.headers.set(k, v));
      return r;
    }
    const t = url.searchParams.get("t");
    if (rota === "/confirmar" || rota === "/alertas/confirmar") {
      const a = await lerAlerta(env, t);
      if (!a) return html(pagina("Link inv\xE1lido", "Este link expirou ou o alerta foi cancelado."), 404);
      a.status = "ativo";
      a.confirmado = a.confirmado || (/* @__PURE__ */ new Date()).toISOString();
      await gravarAlerta(env, a);
      const r = a.rotas[0];
      const cancelar = env.SITE.replace(/\/$/, "") + "/alertas/cancelar?t=" + a.token;
      const pausar = env.SITE.replace(/\/$/, "") + "/alertas/pausar?t=" + a.token;
      return html(pagina(
        "Alerta ativado",
        "Pronto. Vamos verificar a rota <strong>" + esc(r.o) + " \u2192 " + esc(r.d) + "</strong> uma vez por dia e avisar quando o pre\xE7o cair" + (r.alvo ? " ou ficar abaixo de " + brl(r.alvo) : "") + ". Nada de spam: s\xF3 aviso quando houver oportunidade.",
        `<p><a href="${pausar}">Pausar</a> \xB7 <a href="${cancelar}">Cancelar alerta</a></p>`
      ));
    }
    if (rota === "/pausar" || rota === "/alertas/pausar") {
      const a = await lerAlerta(env, t);
      if (!a) return html(pagina("Link inv\xE1lido", "Este link expirou ou o alerta foi cancelado."), 404);
      a.status = "pausado";
      a.pausado_em = (/* @__PURE__ */ new Date()).toISOString();
      await gravarAlerta(env, a);
      const reativar = env.SITE.replace(/\/$/, "") + "/alertas/reativar?t=" + a.token;
      return html(pagina(
        "Alerta pausado",
        "N\xE3o vamos mais te enviar e-mails sobre esta rota. Voc\xEA pode reativar quando quiser.",
        `<p><a href="${reativar}">Reativar alerta</a></p>`
      ));
    }
    if (rota === "/reativar" || rota === "/alertas/reativar") {
      const a = await lerAlerta(env, t);
      if (!a) return html(pagina("Link inv\xE1lido", "Este link expirou ou o alerta foi cancelado."), 404);
      a.status = "ativo";
      await gravarAlerta(env, a);
      return html(pagina("Alerta reativado", "Voltamos a acompanhar o pre\xE7o desta rota todos os dias."));
    }
    if (rota === "/cancelar" || rota === "/alertas/cancelar") {
      const a = await lerAlerta(env, t);
      if (!a) return html(pagina("Alerta j\xE1 removido", "Este cadastro n\xE3o existe mais \u2014 nada ser\xE1 enviado."), 404);
      await env.ALERTAS.delete("a:" + a.token);
      return html(pagina("Alerta cancelado", "Seu cadastro foi apagado. Nenhum e-mail ser\xE1 enviado por este alerta."));
    }
    if (rota === "/alertas/status") {
      const a = await lerAlerta(env, t);
      if (!a) return json({ ok: false }, 404, cab);
      return json({ ok: true, status: a.status, rota: a.rotas[0], ultimo_menor: a.ultimo_menor, ultimo_check: a.ultimo_check }, 200, cab);
    }
    if (rota === "/admin/verificar" && request.method === "POST") {
      const h = request.headers.get("authorization") || "";
      if (!env.ADMIN_TOKEN || h !== "Bearer " + env.ADMIN_TOKEN) {
        return json({ ok: false, erro: "n\xE3o autorizado" }, 401, cab);
      }
      const r = await verificarAlertas(env);
      return json({ ok: true, ...r }, 200, cab);
    }
    return json({ ok: false, erro: "rota n\xE3o encontrada" }, 404, cab);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(verificarAlertas(env));
  }
};
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map