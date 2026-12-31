/* ==========================================================================
   Penner Viajando — Motor Escalável do Blog (/blog/js/blog.js)
   Lê /blog/data/posts.json para renderizar a Home e Artigos Relacionados
   ========================================================================== */
(function () {
  function initTema() {
    var btn = document.getElementById("btn-tema-blog");
    if (!btn) return;
    function sync() {
      var escuro = document.documentElement.getAttribute("data-tema") === "escuro";
      btn.textContent = escuro ? "☀️" : "🌙";
    }
    sync();
    btn.addEventListener("click", function () {
      var atual = document.documentElement.getAttribute("data-tema") === "escuro" ? "claro" : "escuro";
      document.documentElement.setAttribute("data-tema", atual);
      document.cookie = "pt_tema=" + atual + ";path=/;max-age=31536000;SameSite=Lax";
      sync();
    });
  }

  function renderPostsFeed(posts, filtroCat, busca) {
    var container = document.getElementById("blogPostsFeed");
    if (!container) return;
    var q = (busca || "").trim().toLowerCase();

    var filtrados = posts.filter(function (p) {
      var okCat = filtroCat === "todos" || p.categoria === filtroCat || (p.tags && p.tags.indexOf(filtroCat) !== -1);
      var texto = (p.titulo + " " + p.resumo + " " + p.categoria + " " + (p.tags || []).join(" ")).toLowerCase();
      var okBusca = !q || texto.indexOf(q) !== -1;
      return okCat && okBusca;
    });

    if (filtrados.length === 0) {
      container.innerHTML = '<p style="padding:28px 0;color:var(--texto-sub)">Nenhum roteiro encontrado para essa busca.</p>';
      return;
    }

    container.innerHTML = filtrados.map(function (p) {
      return (
        '<article class="post-row">' +
          '<div class="post-meta">' +
            '<span class="post-cat-tag">' + p.categoria + '</span>' +
            '<span>' + p.tempoLeitura + ' de leitura</span>' +
            '<span>Por Renato Penner</span>' +
          '</div>' +
          '<h2><a href="' + p.slug + '">' + p.titulo + '</a></h2>' +
          '<p>' + p.resumo + '</p>' +
          (p.imagem ? '<a href="' + p.slug + '" class="post-thumb"><img src="' + p.imagem + '" alt="' + p.titulo.replace(/"/g, "") + '" loading="lazy"></a>' : '') +
          '<a href="' + p.slug + '" class="post-ler-btn">Ler guia completo →</a>' +
        '</article>'
      );
    }).join("");
  }

  function renderRelacionados(posts, currentSlug) {
    var container = document.getElementById("blogRelacionados");
    if (!container) return;
    var outros = posts.filter(function (p) { return p.slug !== currentSlug; }).slice(0, 3);
    container.innerHTML = outros.map(function (p) {
      return (
        '<article class="post-row" style="padding:18px 0">' +
          '<div class="post-meta"><span class="post-cat-tag">' + p.categoria + '</span><span>' + p.tempoLeitura + '</span></div>' +
          '<h2 style="font-size:20px"><a href="' + p.slug + '">' + p.titulo + '</a></h2>' +
          '<p style="font-size:14.5px">' + p.resumo + '</p>' +
        '</article>'
      );
    }).join("");
  }

  function initBlog() {
    var feedEl = document.getElementById("blogPostsFeed");
    var relEl = document.getElementById("blogRelacionados");
    if (!feedEl && !relEl) return;

    fetch("data/posts.json?v=20261228")
      .then(function (r) { return r.json(); })
      .then(function (posts) {
        if (feedEl) {
          var catAtiva = "todos";
          var buscaEl = document.getElementById("blogBusca");
          renderPostsFeed(posts, catAtiva, "");

          document.querySelectorAll(".cat-pill").forEach(function (btn) {
            btn.addEventListener("click", function () {
              document.querySelectorAll(".cat-pill").forEach(function (b) { b.classList.remove("ativo"); });
              btn.classList.add("ativo");
              catAtiva = btn.getAttribute("data-cat") || "todos";
              renderPostsFeed(posts, catAtiva, buscaEl ? buscaEl.value : "");
            });
          });

          if (buscaEl) {
            buscaEl.addEventListener("input", function () {
              renderPostsFeed(posts, catAtiva, buscaEl.value);
            });
          }
        }

        if (relEl) {
          var current = relEl.getAttribute("data-current") || "";
          renderRelacionados(posts, current);
        }
      })
      .catch(function (err) {
        console.error("Erro ao carregar posts.json:", err);
      });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTema();
    initBlog();
  });

  // TELEMETRIA OFICIAL PENNERSERVER2 (BLOG PENNER VIAJANDO)
  (function () {
    var EPS = [
      "https://baixa.duckdns.org:8095/monitor/api/web-analytics/hit",
      "https://pennerflix.duckdns.org:8095/monitor/api/web-analytics/hit",
      "https://pennerserver2.tail69feb4.ts.net/monitor/api/web-analytics/hit"
    ];

    function sendHit(tipo, extra) {
      var payload = {
        site: "viagens",
        type: tipo || "pageview",
        path: location.pathname || "/blog/",
        ref: document.referrer || "",
        target: (extra && extra.target) || "",
        label: (extra && extra.label) || ""
      };
      var body = JSON.stringify(payload);
      for (var i = 0; i < EPS.length; i++) {
        try {
          if (navigator.sendBeacon) {
            navigator.sendBeacon(EPS[i], body);
            return;
          } else {
            fetch(EPS[i], {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=UTF-8" },
              body: body,
              keepalive: true
            });
            return;
          }
        } catch (e) {}
      }
    }

    if (document.readyState === "complete") sendHit("pageview");
    else window.addEventListener("load", function () { sendHit("pageview"); });

    document.addEventListener("click", function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest("a") : null;
      if (!a) return;
      var h = a.href || "", tgt = "";
      if (h.indexOf("booking.com") !== -1 || h.indexOf("p=4115") !== -1) tgt = "booking";
      else if (h.indexOf("aviasales") !== -1) tgt = "aviasales";
      else if (h.indexOf("viator") !== -1 || h.indexOf("awinmid=10476") !== -1 || h.indexOf("p=3249") !== -1) tgt = "viator";
      else if (h.indexOf("decolar") !== -1) tgt = "decolar";
      else if (h.indexOf("rentcars") !== -1) tgt = "rentcars";
      else if (h.indexOf("trip.com") !== -1) tgt = "trip";
      else if (h.indexOf("melhorseguro") !== -1) tgt = "seguro";
      else if (h.indexOf("esimprime") !== -1) tgt = "esim";
      else if (h.indexOf("thefork") !== -1 || h.indexOf("primeiramesa") !== -1 || h.indexOf("duogourmet") !== -1) tgt = "gastronomia";
      if (tgt) sendHit("click", { target: tgt, label: (a.innerText || "").trim().slice(0, 50) });
    });
  })();
})();
