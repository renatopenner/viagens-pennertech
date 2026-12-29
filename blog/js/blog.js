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
})();
