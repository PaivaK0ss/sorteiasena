(function(){
  var MAX_PESSOAS = 30, MAX_CARTOES = 5000, MIN_TAM = 6, MAX_TAM = 20, POR_PAGINA = 12;
  var pessoas = [], ultimos = [], pagina = 1, ultimoMin = 0, modalRetorno = null, dl = { save: nativeSave }, editIdx = -1;           // {nome, dezenas:[a,b]}
  var $ = function(id){ return document.getElementById(id); };
  var pad = function(n){ return (n < 10 ? "0" : "") + n; };

  function msg(el, texto, tipo){ el.className = "msg" + (texto ? " " + tipo : ""); el.textContent = texto || ""; }
  function usadas(ig){ var m = {}; pessoas.forEach(function(p, i){ if (i === ig) return; p.dezenas.forEach(function(d){ m[d] = p.nome; }); }); return m; }

  function nomeUnico(base){
    var existentes = pessoas.filter(function(p, i){ return i !== editIdx; }).map(function(p){ return p.nome.toLowerCase(); });
    if (existentes.indexOf(base.toLowerCase()) === -1) return base;
    var n = 2;
    while (existentes.indexOf((base + " " + n).toLowerCase()) !== -1) n++;
    return base + " " + n;
  }

  function lerDezena(v, rotulo){
    v = String(v).trim();
    if (v === "") return { erro: "Informe a " + rotulo + "." };
    if (!/^\d+$/.test(v)) return { erro: "A " + rotulo + " deve ser um número inteiro entre 1 e 60." };
    var n = parseInt(v, 10);
    if (n < 1 || n > 60) return { erro: "A " + rotulo + " (" + n + ") está fora do intervalo. Use um número de 1 a 60." };
    return { n: n };
  }

  function adicionar(){
    var m = $("msgAdd");
    if (editIdx < 0 && pessoas.length >= MAX_PESSOAS) return msg(m, "Limite de 30 participantes atingido. Não é possível cadastrar mais pessoas.", "err");
    var base = $("nome").value.trim().replace(/\s+/g, " ");
    if (!base) return msg(m, "Informe o nome do participante.", "err");
    var a = lerDezena($("d1").value, "dezena 1"); if (a.erro) return msg(m, a.erro, "err");
    var b = lerDezena($("d2").value, "dezena 2"); if (b.erro) return msg(m, b.erro, "err");
    if (a.n === b.n) return msg(m, "As duas dezenas são iguais (" + pad(a.n) + "). Escolha dois números diferentes.", "err");
    var u = usadas(editIdx);
    var rep = [a.n, b.n].filter(function(n){ return u[n] !== undefined; });
    if (rep.length) {
      var txt = rep.map(function(n){ return pad(n) + " (de " + u[n] + ")"; }).join(" e ");
      return msg(m, (rep.length > 1 ? "Os números " : "O número ") + txt + (rep.length > 1 ? " já estão cadastrados" : " já está cadastrado") + ". Substitua " + (rep.length > 1 ? "-os" : "-o") + " por outro.", "err");
    }
    var nome = nomeUnico(base);
    var reg = { nome: nome, dezenas: [a.n, b.n].sort(function(x, y){ return x - y; }) };
    var editando = editIdx >= 0, tinha = ultimos.length > 0;
    if (editando) pessoas[editIdx] = reg; else pessoas.push(reg);
    editIdx = -1;
    var renomeado = nome !== base;
    $("nome").value = ""; $("d1").value = ""; $("d2").value = ""; $("nome").focus();
    limparCartoes();
    render();
    msg(m, (editando ? "Participante atualizado" : "Participante adicionado") + (renomeado ? " como “" + nome + "”, pois já existia um cadastro com esse nome" : ": " + nome) + "." + (editando && tinha ? " Os cartões gerados foram descartados, pois dependem das dezenas cadastradas." : ""), "ok");
  }

  function remover(i){
    var p = pessoas.splice(i, 1)[0];
    if (editIdx === i) { editIdx = -1; limparForm(); } else if (editIdx > i) editIdx--;
    limparCartoes(); render();
    msg($("msgAdd"), p.nome + " foi removido(a). Os cartões anteriores foram descartados.", "ok");
  }

  function limparCartoes(){ ultimos = []; $("exportar").disabled = true; $("out").innerHTML = '<p class="empty">Os cartões aparecerão aqui.</p>'; msg($("msgGen"), ""); }

  function render(){
    var n = pessoas.length, ul = $("lista");
    ul.innerHTML = "";
    pessoas.forEach(function(p, i){
      var li = document.createElement("li");
      var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = p.nome;
      li.appendChild(nm);
      p.dezenas.forEach(function(d){ var s = document.createElement("span"); s.className = "ball"; s.textContent = pad(d); li.appendChild(s); });
      var ed = document.createElement("button"); ed.type = "button"; ed.className = "ghost"; ed.textContent = "Editar";
      ed.setAttribute("aria-label", "Editar " + p.nome);
      ed.onclick = function(){ editar(i); };
      li.appendChild(ed);
      if (i === editIdx) li.className = "editing";
      var bt = document.createElement("button"); bt.type = "button"; bt.className = "ghost"; bt.textContent = "Remover";
      bt.setAttribute("aria-label", "Remover " + p.nome);
      bt.onclick = function(){ remover(i); };
      li.appendChild(bt); ul.appendChild(li);
    });
    $("vazio").style.display = n ? "none" : "";
    $("cnt").textContent = n + " de " + MAX_PESSOAS + " cadastrados";
    var v = MAX_PESSOAS - n;
    $("vagas").textContent = v === 0 ? "Sem vagas disponíveis" : v + (v === 1 ? " vaga disponível" : " vagas disponíveis");
    $("bar").style.width = (n / MAX_PESSOAS * 100) + "%";
    $("expPart").disabled = !n;
    atualizarMax();
    var cheio = n >= MAX_PESSOAS && editIdx < 0;
    $("add").textContent = editIdx >= 0 ? "Salvar alterações" : "Adicionar";
    $("cancel").hidden = editIdx < 0;
    $("t1").textContent = editIdx >= 0 ? "Editar participante" : "Cadastrar participante";
    $("add").disabled = cheio;
    ["nome", "d1", "d2"].forEach(function(id){ $(id).disabled = cheio; });
    var u = usadas(editIdx), mp = $("map"); mp.innerHTML = ""; var sel = formSel();
    for (var k = 1; k <= 60; k++) {
      var s = document.createElement("button"); s.type = "button"; s.textContent = pad(k);
      (function(num){ s.onclick = function(){ escolherDezena(num); }; })(k);
      if (u[k] !== undefined) { s.className = "u"; s.disabled = true; s.title = "Escolhido por " + u[k]; }
      else if (sel.indexOf(k) !== -1) { s.className = "sel"; s.title = "Selecionada no formulário"; }
      else { s.title = "Clique para usar no próximo cadastro"; if (cheio) s.disabled = true; }
      mp.appendChild(s);
    }
  }

  // Dezenas por cartão escolhidas pela pessoa (0 se o valor for inválido)
  function tamAtual(){
    var v = $("tam").value.trim();
    if (!/^\d+$/.test(v)) return 0;
    var n = parseInt(v, 10);
    return n >= MIN_TAM && n <= MAX_TAM ? n : 0;
  }

  // Número de combinações C(n,k), calculado com BigInt para ser exato
  function combinacoes(n, k){
    k = k || MIN_TAM;
    if (n < k) return 0;
    var r = 1n;
    for (var i = 1; i <= k; i++) r = r * BigInt(n - k + i) / BigInt(i);
    return Number(r);
  }

  function chave(c){ return c.join("-"); }

  function embaralhar(v){
    for (var i = v.length - 1; i > 0; i--) {
      var r = Math.floor(Math.random() * (i + 1)), t = v[i]; v[i] = v[r]; v[r] = t;
    }
    return v;
  }

  // Sorteia qtd cartões distintos de k dezenas, garantindo que TODAS as dezenas do pool
  // apareçam em pelo menos um cartão (exige qtd >= ceil(pool.length / k)).
  function sortear(pool, qtd, k){
    var n = pool.length, total = combinacoes(n, k), vistos = new Set(), cobertura = [];
    var asc = function(x, y){ return x - y; };
    // 1) Cartões de cobertura: divide as dezenas embaralhadas em blocos de k.
    var emb = embaralhar(pool.slice()), m = Math.ceil(n / k);
    for (var b = 0; b < Math.min(m, qtd); b++) {
      var card = emb.slice(b * k, b * k + k);
      if (card.length < k) {
        // Último bloco incompleto: completa com dezenas sorteadas de outros blocos.
        var resto = embaralhar(pool.filter(function(x){ return card.indexOf(x) === -1; }));
        card = card.concat(resto.slice(0, k - card.length));
      }
      card.sort(asc); cobertura.push(card); vistos.add(chave(card));
    }
    // 2) Cartões restantes, todos diferentes entre si e dos de cobertura.
    var extras = [], falta = qtd - cobertura.length;
    if (falta > 0) {
      if (qtd * 2 > total) {
        // Poucas combinações no total (< 2x a quantidade): enumera todas e embaralha.
        var todas = [], idx = [];
        for (var z = 0; z < k; z++) idx.push(z);
        while (true) {
          todas.push(idx.map(function(i){ return pool[i]; }));
          var p = k - 1;
          while (p >= 0 && idx[p] === n - k + p) p--;
          if (p < 0) break;
          idx[p]++;
          for (var j = p + 1; j < k; j++) idx[j] = idx[j - 1] + 1;
        }
        extras = embaralhar(todas.filter(function(c){ return !vistos.has(chave(c)); })).slice(0, falta);
      } else {
        // Caso comum: sorteia e rejeita repetidas (qtd <= total/2, então a rejeição é rara).
        while (extras.length < falta) {
          var c = pool.slice(), pick = [];
          for (var q = 0; q < k; q++) pick.push(c.splice(Math.floor(Math.random() * c.length), 1)[0]);
          pick.sort(asc);
          var ch = chave(pick);
          if (!vistos.has(ch)) { vistos.add(ch); extras.push(pick); }
        }
      }
    }
    return embaralhar(cobertura.concat(extras));
  }

  function gerar(forcar){
    var m = $("msgGen");
    if (!pessoas.length) return msg(m, "Cadastre ao menos um participante antes de gerar cartões.", "err");
    var pool = []; pessoas.forEach(function(p){ p.dezenas.forEach(function(d){ pool.push(d); }); });
    pool.sort(function(a, b){ return a - b; });
    var tam = tamAtual();
    if (!tam) return msg(m, "Informe de " + MIN_TAM + " a " + MAX_TAM + " dezenas por cartão.", "err");
    if (pool.length < tam) return msg(m, "Há apenas " + pool.length + " dezenas cadastradas, mas cada cartão terá " + tam + ". Cadastre mais participantes ou reduza as dezenas por cartão.", "err");
    var raw = $("qtd").value.trim();
    if (!/^\d+$/.test(raw) || parseInt(raw, 10) < 1) return msg(m, "Informe uma quantidade de cartões inteira e maior que zero.", "err");
    var qtd = parseInt(raw, 10);
    if (qtd > MAX_CARTOES) return msg(m, "A quantidade máxima por geração é " + MAX_CARTOES + " cartões.", "err");
    var minimo = Math.ceil(pool.length / tam);
    if (qtd < minimo && !forcar) return abrirAviso(pool.length, tam, qtd, minimo);
    var total = combinacoes(pool.length, tam);
    if (qtd > total) return msg(m, "Com " + pool.length + " dezenas e cartões de " + tam + " dezenas só existem " + total.toLocaleString("pt-BR") + " combinações possíveis, mas você pediu " + qtd.toLocaleString("pt-BR") + ". Reduza a quantidade, ajuste as dezenas por cartão ou cadastre mais participantes. Nenhum cartão foi gerado.", "err");

    var cartoes = sortear(pool, qtd, tam);
    var presentes = new Set();
    cartoes.forEach(function(c){ c.forEach(function(d){ presentes.add(d); }); });
    if (qtd >= minimo && presentes.size !== pool.length) return msg(m, "Não foi possível cobrir todas as dezenas cadastradas. Tente gerar novamente.", "err");
    ultimos = cartoes; $("exportar").disabled = false;
    pagina = 1; mostrarCartoes();
    msg(m, qtd + (qtd === 1 ? " cartão gerado" : " cartões gerados") + " (" + tam + " dezenas cada) com sucesso, todos diferentes entre si" + (qtd >= minimo ? ", e cada uma das " + pool.length + " dezenas cadastradas aparece em pelo menos um cartão." : ". Atenção: apenas " + presentes.size + " das " + pool.length + " dezenas cadastradas aparecem nos cartões.") + " Passe o mouse sobre uma dezena para ver quem a escolheu.", "ok");
  }

  // Exibe os cartões da página atual (POR_PAGINA por página) e os controles de paginação
  function mostrarCartoes(foco){
    var out = $("out"), dono = usadas(), total = ultimos.length, paginas = Math.ceil(total / POR_PAGINA);
    if (!total) return;
    if (pagina > paginas) pagina = paginas;
    if (pagina < 1) pagina = 1;
    var ini = (pagina - 1) * POR_PAGINA, fim = Math.min(ini + POR_PAGINA, total);
    out.innerHTML = "";
    var g = document.createElement("div"); g.className = "cards";
    for (var i = ini; i < fim; i++) {
      var c = ultimos[i];
      var el = document.createElement("div"); el.className = "card";
      var sm = document.createElement("small"); sm.textContent = "Cartão " + (i + 1);
      var box = document.createElement("div");
      c.forEach(function(d){ var s = document.createElement("span"); s.className = "ball"; s.textContent = pad(d); s.title = dono[d]; box.appendChild(s); });
      el.appendChild(sm); el.appendChild(box); g.appendChild(el);
    }
    out.appendChild(g);
    if (paginas > 1) {
      var nav = document.createElement("nav"); nav.className = "pager"; nav.setAttribute("aria-label", "Paginação dos cartões");
      var mk = function(txt, alvo, off){
        var b = document.createElement("button"); b.type = "button"; b.className = "sec"; b.textContent = txt; b.disabled = off;
        b.onclick = function(){ pagina = alvo; mostrarCartoes(true); };
        return b;
      };
      var info = document.createElement("span"); info.setAttribute("aria-live", "polite");
      info.textContent = "Página " + pagina + " de " + paginas + " · cartões " + (ini + 1) + " a " + fim + " de " + total.toLocaleString("pt-BR");
      nav.appendChild(mk("« Primeira", 1, pagina === 1));
      nav.appendChild(mk("‹ Anterior", pagina - 1, pagina === 1));
      nav.appendChild(info);
      nav.appendChild(mk("Próxima ›", pagina + 1, pagina === paginas));
      nav.appendChild(mk("Última »", paginas, pagina === paginas));
      out.appendChild(nav);
    }
    if (foco) $("t3").scrollIntoView({ block: "start" });
  }

  function nativeSave(o){
    var tipo = /\.pdf$/i.test(o.filename) ? "application/pdf" : "text/csv;charset=utf-8";
    function baixar(){
      return new Promise(function(res, rej){
        try {
          var url = URL.createObjectURL(new Blob([o.data], { type: tipo }));
          var a = document.createElement("a");
          a.href = url; a.download = o.filename; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function(){ URL.revokeObjectURL(url); }, 5000);
          res({ status: "saved" });
        } catch (e) { rej(e); }
      });
    }
    // No celular, usa a folha de compartilhamento (WhatsApp, e-mail, Arquivos...) quando disponível.
    var celular = /android|iphone|ipad|ipod/i.test(navigator.userAgent);
    try {
      if (celular && window.File && navigator.canShare && navigator.share) {
        var arq = new File([o.data], o.filename, { type: tipo });
        if (navigator.canShare({ files: [arq] })) {
          return navigator.share({ files: [arq], title: o.filename }).then(function(){ return { status: "saved" }; }, function(e){
            if (e && e.name === "AbortError") { var x = new Error("cancelado"); x.code = "declined"; throw x; }
            return baixar();
          });
        }
      }
    } catch (e) {}
    return baixar();
  }

  function atualizarMax(){
    var d = pessoas.length * 2, tam = tamAtual(), el = $("maxinfo"), u = $("usarMax"), um = $("usarMin");
    u.hidden = true; um.hidden = true;
    if (!pessoas.length) { el.textContent = "Cadastre participantes para ver o número máximo e mínimo de cartões."; ultimoMin = 0; return; }
    if (!tam) { el.textContent = "Informe de " + MIN_TAM + " a " + MAX_TAM + " dezenas por cartão para ver o número máximo e mínimo de cartões."; ultimoMin = 0; return; }
    var t = combinacoes(d, tam);
    if (!t) { el.textContent = "Com " + d + " dezenas ainda não é possível formar cartões de " + tam + " dezenas. Cadastre mais participantes ou reduza as dezenas por cartão."; ultimoMin = 0; return; }
    var min = Math.ceil(d / tam);
    el.textContent = "Máximo de cartões possíveis com " + tam + " dezenas cada: " + t.toLocaleString("pt-BR") + " (" + pessoas.length + " pessoas, " + d + " dezenas). Mínimo de cartões para que todas as " + d + " dezenas apareçam: " + min + ". Cada geração aceita até " + MAX_CARTOES.toLocaleString("pt-BR") + " cartões.";
    u.hidden = false; um.hidden = false;
    // Preenche automaticamente a quantidade com o mínimo sempre que o mínimo muda.
    if (min !== ultimoMin) { ultimoMin = min; $("qtd").value = min; }
  }

  // Modal de aviso: menos cartões do que o mínimo para contemplar todas as dezenas
  function abrirAviso(nPool, tam, qtd, minimo){
    var contempladas = Math.min(nPool, qtd * tam);
    $("modalTexto").textContent = "Você pediu " + qtd + (qtd === 1 ? " cartão" : " cartões") + " de " + tam + " dezenas, mas há " + nPool + " dezenas cadastradas. Para que todas apareçam, são necessários pelo menos " + minimo + " cartões. Com a quantidade atual, no máximo " + contempladas + " das " + nPool + " dezenas serão contempladas.";
    $("mdMin").textContent = "Usar o mínimo (" + minimo + ") e gerar";
    modalRetorno = document.activeElement;
    $("modal").hidden = false;
    $("mdMin").focus();
    $("mdMin").onclick = function(){ fecharAviso(); $("qtd").value = minimo; gerar(false); };
    $("mdForcar").onclick = function(){ fecharAviso(); gerar(true); };
    $("mdCancelar").onclick = fecharAviso;
  }

  function fecharAviso(){
    $("modal").hidden = true;
    if (modalRetorno && modalRetorno.focus) modalRetorno.focus();
  }

  function esc(s){
    s = String(s);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function exportarPart(){
    var m = $("msgTab");
    if (!pessoas.length) return msg(m, "Cadastre participantes antes de exportar.", "err");
    if (!dl) return msg(m, "A exportação de arquivos não está disponível nesta visualização.", "err");
    var linhas = ["nome;dezena1;dezena2"];
    pessoas.forEach(function(p){ linhas.push([esc(p.nome), p.dezenas[0], p.dezenas[1]].join(";")); });
    dl.save({ filename: "sorteia-sena-participantes.csv", data: "\uFEFF" + linhas.join("\r\n") + "\r\n" }).then(function(){
      msg(m, "Tabela de participantes exportada com sucesso.", "ok");
    }).catch(function(e){
      msg(m, e && e.code === "declined" ? "Exportação cancelada." : "Não foi possível exportar a tabela. Tente novamente.", "err");
    });
  }

  function parseLinha(l, delim){
    var campos = [], cur = "", q = false;
    for (var i = 0; i < l.length; i++) {
      var c = l.charAt(i);
      if (q) { if (c === '"') { if (l.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === delim) { campos.push(cur); cur = ""; }
      else cur += c;
    }
    campos.push(cur);
    return campos;
  }

  function importar(texto){
    var m = $("msgTab");
    var linhas = texto.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
    var primeira = linhas.filter(function(l){ return l.trim() !== ""; })[0];
    if (!primeira) return msg(m, "O arquivo está vazio.", "err");
    var delim = primeira.indexOf(";") !== -1 ? ";" : ",";
    var novos = [], nomes = [], dono = {}, vistaCab = false;
    for (var i = 0; i < linhas.length; i++) {
      if (linhas[i].trim() === "") continue;
      var nl = i + 1, c = parseLinha(linhas[i], delim);
      if (!vistaCab && /^\s*(nome|name)\s*$/i.test(c[0])) { vistaCab = true; continue; }
      vistaCab = true;
      if (c.length < 3) return msg(m, "Linha " + nl + ": esperado nome e duas dezenas (nome;dezena1;dezena2). Nada foi importado.", "err");
      var nome = c[0].trim().replace(/\s+/g, " ");
      if (/^'[=+\-@]/.test(nome)) nome = nome.slice(1);
      if (!nome) return msg(m, "Linha " + nl + ": o nome está vazio. Nada foi importado.", "err");
      var a = lerDezena(c[1], "dezena 1"); if (a.erro) return msg(m, "Linha " + nl + ": " + a.erro + " Nada foi importado.", "err");
      var b = lerDezena(c[2], "dezena 2"); if (b.erro) return msg(m, "Linha " + nl + ": " + b.erro + " Nada foi importado.", "err");
      if (a.n === b.n) return msg(m, "Linha " + nl + ": as duas dezenas são iguais (" + pad(a.n) + "). Nada foi importado.", "err");
      var rep = [a.n, b.n].filter(function(n){ return dono[n] !== undefined; });
      if (rep.length) return msg(m, "Linha " + nl + ": a dezena " + pad(rep[0]) + " já foi usada por " + dono[rep[0]] + ". Nada foi importado.", "err");
      if (novos.length >= MAX_PESSOAS) return msg(m, "O arquivo tem mais de " + MAX_PESSOAS + " participantes. Nada foi importado.", "err");
      var nm = nome, k = 2;
      while (nomes.indexOf(nm.toLowerCase()) !== -1) { nm = nome + " " + k; k++; }
      nomes.push(nm.toLowerCase()); dono[a.n] = nm; dono[b.n] = nm;
      novos.push({ nome: nm, dezenas: [a.n, b.n].sort(function(x, y){ return x - y; }) });
    }
    if (!novos.length) return msg(m, "Nenhum participante encontrado no arquivo.", "err");
    pessoas = novos; editIdx = -1; limparForm(); limparCartoes(); render();
    msg(m, novos.length + (novos.length === 1 ? " participante importado" : " participantes importados") + ". A lista anterior foi substituída.", "ok");
  }

  function formSel(){
    return [$("d1").value, $("d2").value].map(function(v){ return /^\d+$/.test(v.trim()) ? parseInt(v, 10) : 0; }).filter(function(n){ return n >= 1 && n <= 60; });
  }

  function limparForm(){ $("nome").value = ""; $("d1").value = ""; $("d2").value = ""; }

  function escolherDezena(n){
    var m = $("msgAdd");
    if (usadas(editIdx)[n] !== undefined) return;
    if (editIdx < 0 && pessoas.length >= MAX_PESSOAS) return msg(m, "Limite de 30 participantes atingido. Não é possível cadastrar mais pessoas.", "err");
    var a = $("d1").value.trim(), b = $("d2").value.trim();
    if (parseInt(a, 10) === n || parseInt(b, 10) === n) return msg(m, "A dezena " + pad(n) + " já está selecionada no formulário.", "err");
    if (a === "") $("d1").value = n;
    else if (b === "") $("d2").value = n;
    else { $("d1").value = b; $("d2").value = n; }
    msg(m, "");
    render();
  }

  function editar(i){
    var p = pessoas[i];
    editIdx = i;
    $("nome").value = p.nome; $("d1").value = p.dezenas[0]; $("d2").value = p.dezenas[1];
    msg($("msgAdd"), "Editando " + p.nome + ". Altere os campos e clique em “Salvar alterações”.", "ok");
    render();
    $("t1").scrollIntoView({ block: "start" });
    $("nome").focus();
  }

  function cancelar(){
    editIdx = -1; limparForm();
    msg($("msgAdd"), "Edição cancelada. Nenhuma alteração foi salva.", "ok");
    render();
  }

  function exportar(){
    var m = $("msgGen");
    if (!ultimos.length) return msg(m, "Gere os cartões antes de exportar.", "err");
    if (!dl) return msg(m, "A exportação de arquivos não está disponível nesta visualização.", "err");
    var J = window.jspdf && window.jspdf.jsPDF;
    if (!J) return msg(m, "Não foi possível carregar o gerador de PDF. Verifique a conexão e tente de novo.", "err");
    var doc = new J({ unit: "mm", format: "a4" }), W = 210, H = 297, M = 15, G = 6, colW = (W - 2 * M - G) / 2, R = 4.2, K = ultimos[0].length, linhasBola = Math.ceil(K / 6), rowH = 13.5 + 10.5 * linhasBola, y;
    doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.setTextColor(19, 128, 90);
    doc.text("Sorteia Sena", M, 20);
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(80, 80, 80);
    doc.text(ultimos.length + (ultimos.length === 1 ? " cartão" : " cartões") + " de " + K + " dezenas - gerado em " + new Date().toLocaleString("pt-BR"), M, 27);
    y = 34;
    ultimos.forEach(function(c, i){
      var col = i % 2;
      if (col === 0 && y + rowH > H - M) { doc.addPage(); y = M; }
      var x = M + col * (colW + G);
      doc.setDrawColor(150, 170, 160); doc.setLineWidth(0.4); doc.setLineDashPattern([1.5, 1.5], 0);
      doc.roundedRect(x, y, colW, rowH - 3, 2, 2, "S"); doc.setLineDashPattern([], 0);
      doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(90, 100, 95);
      doc.text("Cartão " + (i + 1), x + 4, y + 6);
      var step = (colW - 8 - 2 * R) / 5;
      c.forEach(function(d, k){
        var cx = x + 4 + R + (k % 6) * step, cy = y + 14 + Math.floor(k / 6) * 10.5;
        doc.setFillColor(19, 128, 90); doc.circle(cx, cy, R, "F");
        doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(255, 255, 255);
        doc.text(pad(d), cx, cy + 1.3, { align: "center" });
      });
      if (col === 1 || i === ultimos.length - 1) y += rowH;
    });
    if (y + 20 > H - M) { doc.addPage(); y = M; }
    y += 4;
    doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.setTextColor(19, 128, 90);
    doc.text("Participantes e dezenas", M, y); y += 7;
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(40, 40, 40);
    pessoas.forEach(function(p){
      if (y > H - M) { doc.addPage(); y = M; }
      doc.text(p.nome + ": " + p.dezenas.map(pad).join(", "), M, y); y += 6;
    });
    var data;
    try { data = doc.output("arraybuffer"); } catch (e) { return msg(m, "Não foi possível montar o PDF.", "err"); }
    dl.save({ filename: "sorteia-sena-cartoes.pdf", data: data }).then(function(){
      msg(m, "PDF exportado com sucesso.", "ok");
    }).catch(function(e){
      msg(m, e && e.code === "declined" ? "Exportação cancelada." : "Não foi possível exportar o PDF. Tente novamente.", "err");
    });
  }

  $("exportar").hidden = false;
  if (window.claude && window.claude.use) {
    window.claude.use("downloads").then(function(d){ if (d) dl = d; }).catch(function(){});
  }
  $("exportar").onclick = exportar;
  $("cancel").onclick = cancelar;
  $("tam").addEventListener("input", atualizarMax);
  $("expPart").onclick = exportarPart;
  $("impPart").onclick = function(){ $("arq").click(); };
  $("usarMax").onclick = function(){ var t = combinacoes(pessoas.length * 2, tamAtual() || MIN_TAM); if (t > 0) $("qtd").value = Math.min(t, MAX_CARTOES); };
  $("arq").onchange = function(){
    var f = this.files && this.files[0], inp = this;
    if (!f) return;
    if (f.size > 1000000) { inp.value = ""; return msg($("msgTab"), "O arquivo é grande demais. Use a tabela exportada por este aplicativo.", "err"); }
    var r = new FileReader();
    r.onload = function(){ importar(String(r.result)); inp.value = ""; };
    r.onerror = function(){ inp.value = ""; msg($("msgTab"), "Não foi possível ler o arquivo.", "err"); };
    r.readAsText(f, "utf-8");
  };
  ["d1", "d2"].forEach(function(id){ $(id).addEventListener("input", function(){ render(); }); });
  $("add").onclick = adicionar;
  $("gerar").onclick = function(){ gerar(false); };
  $("usarMin").onclick = function(){ var tam = tamAtual(); if (tam && pessoas.length * 2 >= tam) $("qtd").value = Math.ceil(pessoas.length * 2 / tam); };
  $("modal").addEventListener("click", function(e){ if (e.target === $("modal")) fecharAviso(); });
  document.addEventListener("keydown", function(e){
    if ($("modal").hidden) return;
    if (e.key === "Escape") return fecharAviso();
    if (e.key === "Tab") {
      var bs = [$("mdMin"), $("mdForcar"), $("mdCancelar")], i = bs.indexOf(document.activeElement);
      e.preventDefault();
      bs[(i + (e.shiftKey ? bs.length - 1 : 1)) % bs.length].focus();
    }
  });
  ["nome", "d1", "d2"].forEach(function(id){ $(id).addEventListener("keydown", function(e){ if (e.key === "Enter") adicionar(); }); });
  // ---- PWA: instalação e modo offline ----
  var evInstalar = null;
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
  window.addEventListener("beforeinstallprompt", function(e){
    e.preventDefault(); evInstalar = e;
    if (!standalone) $("instalar").hidden = false;
  });
  $("instalar").onclick = function(){
    if (!evInstalar) return;
    evInstalar.prompt();
    evInstalar.userChoice.then(function(){ evInstalar = null; $("instalar").hidden = true; });
  };
  window.addEventListener("appinstalled", function(){ $("instalar").hidden = true; });
  if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone) $("iosdica").hidden = false;
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").catch(function(){}); });
  }

  render();
})();
