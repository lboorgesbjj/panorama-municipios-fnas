
(function(){
  const DADOS = window.DADOS_MUNICIPIOS || [];
  const PAGE_SIZE = 25;

  const $ = id => document.getElementById(id);

  const busca = $("pmBusca");
  const uf = $("pmUf");
  const municipio = $("pmMunicipio");

  const filtroCpf = $("pmFiltroCpf");
  const filtroLei = $("pmFiltroLei");
  const filtroFundo = $("pmFiltroFundo");

  const tbody = $("pmTbody");
  const count = $("pmCount");
  const detail = $("pmDetail");

  let filtrados = [...DADOS];
  let pagina = 1;

  const norm = s =>
    (s || "")
      .toString()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"")
      .toUpperCase()
      .trim();

  const fmt = v => {
    const n = Number(String(v || "").replace(/[^\d]/g,""));
    return Number.isFinite(n) ? n.toLocaleString("pt-BR") : (v || "—");
  };

  const boolCpf = v => String(v).trim() === "1";
  const boolSim = v => norm(v) === "SIM";

  function correspondeStatus(valorBool, filtro){
    if(!filtro) return true;
    return filtro === "sim" ? valorBool : !valorBool;
  }

  function badge(ok){
    return `<span class="pm-mini ${ok ? "ok" : "no"}">${ok ? "Sim" : "Não"}</span>`;
  }

  function setStatus(el, ok){
    el.textContent = ok ? "Sim" : "Não";
    el.className = "pm-status " + (ok ? "ok" : "no");
  }

  function montarUFs(){
    const lista = [...new Set(DADOS.map(d => d.UF).filter(Boolean))].sort();

    lista.forEach(sigla => {
      const option = document.createElement("option");
      option.value = sigla;
      option.textContent = sigla;
      uf.appendChild(option);
    });
  }

  function montarMunicipios(){
    const valorAtual = municipio.value;

    const lista = DADOS
      .filter(d => !uf.value || d.UF === uf.value)
      .sort((a,b) => a["Município"].localeCompare(b["Município"],"pt-BR"));

    municipio.innerHTML = '<option value="">Todos</option>';

    lista.forEach(d => {
      const option = document.createElement("option");
      option.value = d.IBGE;
      option.textContent = d["Município"];
      municipio.appendChild(option);
    });

    if(lista.some(d => d.IBGE === valorAtual)){
      municipio.value = valorAtual;
    }
  }

  function atualizarResumo(){
    const total = filtrados.length;

    function pct(qtd){
      if(!total) return "0%";
      return (qtd / total * 100).toFixed(1).replace(".",",") + "%";
    }

    $("pmTotal").textContent = total.toLocaleString("pt-BR");

    $("pmCpf").textContent = pct(
      filtrados.filter(d => boolCpf(d["CUMPRE CPF"])).length
    );

    $("pmLei").textContent = pct(
      filtrados.filter(d => boolSim(d["CUMPRE LEI_PARIDADE_E_PLANO EM 25"])).length
    );

    $("pmFundo").textContent = pct(
      filtrados.filter(d => boolSim(d["Fundo (APENAS UO e Recursos próprios no QDD)"])).length
    );
  }

  function mostrarDetalhe(reg){
    if(!reg){
      detail.classList.remove("is-visible");
      return;
    }

    $("pmDetailNome").textContent = reg["Município"];
    $("pmDetailUf").textContent = "Unidade da Federação: " + reg.UF;
    $("pmDetailIbge").textContent = "IBGE " + reg.IBGE;

    $("pmPop2010").textContent = fmt(reg.Pop_Total2010);
    $("pmPorte2010").textContent = reg.Porte_pop2010 || "—";

    $("pmPop2022").textContent = fmt(reg["População_2022"]);
    $("pmPorte2022").textContent = reg.Porte_2022 || "—";

    setStatus($("pmStatusCpf"), boolCpf(reg["CUMPRE CPF"]));
    setStatus($("pmStatusLei"), boolSim(reg["CUMPRE LEI_PARIDADE_E_PLANO EM 25"]));
    setStatus($("pmStatusFundo"), boolSim(reg["Fundo (APENAS UO e Recursos próprios no QDD)"]));

    detail.classList.add("is-visible");
  }

  function aplicarFiltros(){
    const termo = norm(busca.value);

    filtrados = DADOS.filter(d => {
      const okUf = !uf.value || d.UF === uf.value;
      const okMunicipio = !municipio.value || d.IBGE === municipio.value;

      // Busca SOMENTE pelo nome do município.
      const okBusca = !termo || norm(d["Município"]).includes(termo);

      const cpfOk = boolCpf(d["CUMPRE CPF"]);
      const leiOk = boolSim(d["CUMPRE LEI_PARIDADE_E_PLANO EM 25"]);
      const fundoOk = boolSim(d["Fundo (APENAS UO e Recursos próprios no QDD)"]);

      const okCpf = correspondeStatus(cpfOk, filtroCpf.value);
      const okLei = correspondeStatus(leiOk, filtroLei.value);
      const okFundo = correspondeStatus(fundoOk, filtroFundo.value);

      return (
        okUf &&
        okMunicipio &&
        okBusca &&
        okCpf &&
        okLei &&
        okFundo
      );
    });

    pagina = 1;

    atualizarResumo();
    renderTabela();

    if(municipio.value){
      const selecionado = DADOS.find(d => d.IBGE === municipio.value);
      mostrarDetalhe(selecionado || null);
    }else if(filtrados.length === 1){
      mostrarDetalhe(filtrados[0]);
    }else{
      mostrarDetalhe(null);
    }
  }

  function renderTabela(){
    const totalPaginas = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE));

    if(pagina > totalPaginas){
      pagina = totalPaginas;
    }

    const inicio = (pagina - 1) * PAGE_SIZE;
    const itens = filtrados.slice(inicio, inicio + PAGE_SIZE);

    count.textContent =
      `${filtrados.length.toLocaleString("pt-BR")} registros encontrados`;

    tbody.innerHTML = itens.length
      ? itens.map(d => `
        <tr>
          <td>${d.IBGE}</td>
          <td><strong>${d.UF}</strong></td>
          <td>${d["Município"]}</td>
          <td>${fmt(d.Pop_Total2010)}</td>
          <td>${d.Porte_pop2010}</td>
          <td>${fmt(d["População_2022"])}</td>
          <td>${d.Porte_2022}</td>
          <td>${badge(boolCpf(d["CUMPRE CPF"]))}</td>
          <td>${badge(boolSim(d["CUMPRE LEI_PARIDADE_E_PLANO EM 25"]))}</td>
          <td>${badge(boolSim(d["Fundo (APENAS UO e Recursos próprios no QDD)"]))}</td>
        </tr>
      `).join("")
      : `
        <tr>
          <td colspan="10">
            <div class="pm-empty">
              Nenhum município encontrado com os filtros selecionados.
            </div>
          </td>
        </tr>
      `;

    $("pmPageInfo").textContent = `Página ${pagina} de ${totalPaginas}`;
    $("pmPrev").disabled = pagina <= 1;
    $("pmNext").disabled = pagina >= totalPaginas;
  }

  uf.addEventListener("change", () => {
    montarMunicipios();
    municipio.value = "";
    aplicarFiltros();
  });

  municipio.addEventListener("change", aplicarFiltros);
  busca.addEventListener("input", aplicarFiltros);

  filtroCpf.addEventListener("change", aplicarFiltros);
  filtroLei.addEventListener("change", aplicarFiltros);
  filtroFundo.addEventListener("change", aplicarFiltros);

  $("pmLimpar").addEventListener("click", () => {
    busca.value = "";
    uf.value = "";
    filtroCpf.value = "";
    filtroLei.value = "";
    filtroFundo.value = "";

    montarMunicipios();
    municipio.value = "";

    aplicarFiltros();
  });

  $("pmPrev").addEventListener("click", () => {
    if(pagina > 1){
      pagina--;
      renderTabela();
    }
  });

  $("pmNext").addEventListener("click", () => {
    const max = Math.ceil(filtrados.length / PAGE_SIZE);

    if(pagina < max){
      pagina++;
      renderTabela();
    }
  });

  montarUFs();
  montarMunicipios();
  atualizarResumo();
  renderTabela();
})();
