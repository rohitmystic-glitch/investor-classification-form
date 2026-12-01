/* Optional classification-path search. Remove its script and stylesheet from index.html to disable it. */
(function () {
  const panel = document.querySelector(".help");
  if (!panel || typeof T === "undefined" || typeof l1Catalog === "undefined") return;

  const widget = document.createElement("div");
  widget.className = "help-search-widget";
  widget.innerHTML = '<label class="help-search-label" for="helpSearch">Find a classification path</label><div class="help-searchbox"><input id="helpSearch" type="search" autocomplete="off" placeholder="e.g., Section 8, HDFC Bank, Nidhi" aria-describedby="helpSearchHint"><button id="clearHelpSearch" type="button" aria-label="Clear search">×</button></div><small id="helpSearchHint">Suggestions use the L1–L5 choices in this form.</small><div id="helpResults" class="help-results hidden" role="status" aria-live="polite"></div>';
  panel.append(widget);

  const items = [];
  const add = (title, steps, terms = [], hint = "") => items.push({
    title,
    steps,
    terms: [title, ...steps, ...terms].join(" ").toLowerCase(),
    hint
  });
  const l1 = type => l1Catalog.find(row => row[1] === type)?.[0] || type;
  const path = (type, ...rest) => [`L1 · ${l1(type)}`, ...rest];
  const l1Aliases = {
    Individuals: ["individual", "person", "natural person", "foreign citizen", "oci", "nri"],
    HUF: ["hindu undivided family", "huf"],
    Firms: ["partnership firm", "firm", "partner"],
    "Body Corporates": ["body corporate", "company", "corporate", "incorporated entity"],
    Trusts: ["trust", "trustee"],
    AOPsBOIs: ["aop", "boi", "association of persons", "body of individuals"],
    Government: ["government", "govt", "central government", "state government"],
    "Local Authority": ["municipality", "municipal corporation", "panchayat", "local body"],
    AJP: ["artificial juridical person", "juristic person"],
    "Foreign Investor": ["foreign investor", "offshore investor", "non resident investor", "foreign entity"],
    "Co Operative Society": ["cooperative", "co-operative", "co operative society"]
  };

  l1Catalog.forEach(([label, type]) => add(label, [`L1 · ${label}`], l1Aliases[type] || []));

  const simpleL2 = {
    Individuals: T.Individuals.L2,
    Government: T.Government.L2,
    "Local Authority": T["Local Authority"].L2,
    "Foreign Investor": T["Foreign Investor"].L2
  };
  Object.entries(simpleL2).forEach(([type, options]) => options.forEach(value => add(
    value,
    path(type, `L2 · ${value}`),
    type === "Foreign Investor" && value.includes("Foreign Citizen") ? ["foreign citizen", "non oci", "non-oci"] : []
  )));
  add("Hindu Undivided Family", path("HUF"), ["huf", "joint hindu family"]);
  add("Partnership Firm", path("Firms"), ["partnership", "firm"]);

  const bc = "Body Corporates";
  T[bc].L2.forEach(value => add(value, path(bc, `L2 · ${value}`),
    value === "Foreign-incorporated body corporate" ? ["foreign company", "overseas company", "foreign incorporated company"] : []));
  const companyL4 = {
    "One Person Company (OPC)": ["Not Applicable", "Others"],
    "Private Company, excluding OPC and deemed-public": ["Section 8 Company", "Producer Company", "Not Applicable", "Others"],
    "Public company": ["Section 8 Company", "Nidhi", "Not Applicable", "Others"],
    "Deemed Public Company – subsidiary (Section 2(71), retaining private-company constitution)": ["Section 8 Company", "Not Applicable", "Others"]
  };
  T[bc].L3.forEach(sub => {
    const p = path(bc, "L2 · Company", `L3 · ${sub}`);
    const alias = sub.includes("Deemed Public") ? "deemed public company" : sub.includes("Private") ? "private limited company" : sub.includes("Public") ? "public limited company" : "opc";
    add(sub, p, [alias, "company type"]);
    (companyL4[sub] || []).forEach(regime => add(regime, p.concat(`L4 · ${regime}`),
      regime === "Section 8 Company" ? ["section 8", "section 8 company", "not for profit company"] :
        regime === "Nidhi" ? ["nidhi company", "section 406"] :
          regime === "Producer Company" ? ["producer company", "farmer producer company"] : []));
  });
  T[bc].L5.Company.forEach(role => add(role,
    path(bc, "L2 · Company", "L3 · Company subtype as stated in incorporation records", "L4 · Applicable special regime, if any", `L5 · ${role}`),
    role === "NBFC" ? ["non banking financial company", "non-banking financial company"] :
      role === "AMC / Portfolio Manager" ? ["asset management company", "portfolio manager"] :
        role === "Merchant Banker / Investment Banker" ? ["merchant banker", "investment banker"] :
          role === "Registrar and Transfer Agent" ? ["rta", "registrar transfer agent"] : []));
  ["Statutory Corporation", "Foreign-incorporated body corporate"].forEach(route => T[bc].L5[route].forEach(role => add(role,
    path(bc, `L2 · ${route}`, `L5 · ${role}`), route === "Foreign-incorporated body corporate" ? ["offshore company", "overseas body corporate"] : [])));
  add("HDFC Bank Limited", path(bc, "L2 · Company", "L3 · Public company", "L4 · Not Applicable", "L5 · Commercial Bank"),
    ["hdfc bank", "hdfc"], "Illustrative name match. Confirm the investor's own legal records.");
  add("State Bank of India", path(bc, "L2 · Statutory Corporation", "L5 · Banking & development finance"),
    ["sbi", "state bank", "public sector bank"], "Illustrative name match. Confirm the investor's own legal records.");
  add("Life Insurance Corporation of India", path(bc, "L2 · Statutory Corporation", "L5 · Insurance"),
    ["lic", "life insurance corporation"], "Illustrative name match. Confirm the investor's own legal records.");
  add("HSBC Holdings plc", path(bc, "L2 · Foreign-incorporated body corporate", "L5 · Banking & development finance"),
    ["hsbc", "foreign company", "offshore company"], "Illustrative name match. If classifying the investor's foreign status, see Foreign Investor routes too.");

  const trusts = "Trusts";
  const trustFunctions = {
    "Private trust (other than a special-regime trust)": ["Family / estate management", "Specified-beneficiary administration", "Asset holding / investment", "Other"],
    "Public charitable or religious trust / endowment": ["Charitable activity", "Religious / endowment administration", "Mixed charitable / religious activity", "Other"],
    "Statutory or court-scheme trust": ["Statutory administration", "Court-scheme administration", "Asset holding / investment", "Other"],
    "SEBI-regulated fund trust": ["Collective investment", "Real estate investment", "Infrastructure investment", "Securities investment", "Other"],
    "Employee-benefit or pension trust": ["Provident benefit administration", "Pension / superannuation", "Gratuity benefit administration", "NPS", "Other"],
    "Employee benefit or regulated pension trust": ["Provident benefit administration", "Pension / superannuation (employer-sponsored)", "Gratuity benefit administration", "NPS trust", "Other"],
    "Foreign-law trust": ["Family / estate management", "Charitable / public activity", "Asset holding / investment", "Other"],
    "Other trust": ["Asset holding / investment", "Charitable activity", "Other"]
  };
  T[trusts].L2.forEach(route => {
    const p = path(trusts, `L2 · ${route}`);
    add(route, p);
    const subtypes = T[trusts].L3[route] || [];
    if (!subtypes.length) (trustFunctions[route] || []).forEach(fn => add(fn, p.concat(`L5 · ${fn}`)));
    subtypes.forEach(sub => {
      const q = p.concat(`L3 · ${sub}`);
      add(sub, q);
      if (route === "SEBI-regulated fund trust" && /alternative investment fund/i.test(sub)) {
        if (/category\s*i\b/i.test(sub)) {
          ["Venture Capital Fund (VCF)", "SME Fund", "Social Impact Fund", "Infrastructure Fund", "Special Situation Fund", "Other Category I subtype"].forEach(fn => add(fn,
            q.concat(`L5 · ${fn}`), ["vcf", "venture capital", "aif"]));
        } else if (/category\s*(ii|iii)\b/i.test(sub)) {
          ["Pool/Securities Investment", "Real estate investment", "Infrastructure investment", "Other"].forEach(fn => add(fn, q.concat(`L5 · ${fn}`), ["aif", "fund strategy"]));
        } else {
          ["Category I", "Category II", "Category III"].forEach(cat => add(cat, q.concat(`L4 · ${cat}`), ["aif category", "sebi category"]));
          ["Venture Capital Fund (VCF)", "SME Fund", "Social Impact Fund", "Infrastructure Fund", "Special Situation Fund", "Other Category I subtype"].forEach(fn => add(fn,
            q.concat("L4 · Category I", `L5 · ${fn}`), ["vcf", "venture capital", "aif"]));
          ["Category II", "Category III"].forEach(cat => trustFunctions[route].forEach(fn => add(fn,
            q.concat(`L4 · ${cat}`, `L5 · ${fn}`), ["aif", "fund strategy"])));
        }
      } else if (route === "SEBI-regulated fund trust") {
        const functions = /mutual fund/i.test(sub) ? ["Pool/Securities Investment", "Other"] :
          /real estate investment trust|reit/i.test(sub) ? ["Real estate investment", "Other"] :
            /infrastructure investment trust|invit/i.test(sub) ? ["Infrastructure investment", "Other"] : trustFunctions[route];
        (functions || []).forEach(fn => add(fn, q.concat(`L5 · ${fn}`)));
      } else (trustFunctions[route] || []).forEach(fn => add(fn, q.concat(`L5 · ${fn}`)));
    });
  });

  const aop = "AOPsBOIs";
  ["AOP", "BOI"].forEach(route => {
    const p = path(aop, `L2 · ${route}`);
    add(route, p, [route === "AOP" ? "association of persons" : "body of individuals"]);
    (T[aop].L3[route] || []).forEach(sub => {
      const q = p.concat(`L3 · ${sub}`);
      add(sub, q);
      T[aop].L4.forEach(regime => {
        const r = q.concat(`L4 · ${regime}`);
        add(regime, r);
        let options = T[aop].L5;
        if (route === "AOP" && sub === "Unregistered association: contractual") options = ["Joint Business or Project", "Investment & Asset Holding"];
        if (route === "AOP" && sub === "Unregistered association: informal") options = ["Trade or Professional Association", "Educational or Charitable Activities", "Member Welfare", "Housing or Residents' Welfare", "Others"];
        options.forEach(fn => add(fn, r.concat(`L5 · ${fn}`)));
      });
    });
  });

  ["Central Government", "State Government", "Municipal Corporation", "Panchayats"].forEach(value => add(value,
    [`L1 · ${value.includes("Government") ? l1("Government") : l1("Local Authority")}`, `L2 · ${value}`]));
  ["Juristic person recognised by personal law or courts", "Juristic person recognised by statute without incorporation", "Other Verified Source of Juridical Recognition"].forEach(value => {
    const p = path("AJP", `L2 · ${value}`);
    add(value, p, ["juristic person", "court recognized person"]);
    T.AJP.L4.forEach(regime => {
      const q = p.concat(`L4 · ${regime}`);
      add(regime, q);
      T.AJP.L5.forEach(fn => add(fn, q.concat(`L5 · ${fn}`)));
    });
  });
  T["Co Operative Society"].L2.forEach(route => {
    const p = path("Co Operative Society", `L2 · ${route}`);
    add(route, p);
    T["Co Operative Society"].L3.forEach(sub => {
      const q = p.concat(`L3 · ${sub}`);
      add(sub, q);
      T["Co Operative Society"].L5.forEach(fn => add(fn, q.concat(`L5 · ${fn}`)));
    });
  });

  const aliases = {"HDFC Bank Limited": ["HDFC Bank", "HDFC"], "State Bank of India": ["SBI"],
    "Life Insurance Corporation of India": ["LIC"], "HSBC Holdings plc": ["HSBC"]};
  items.forEach(item => { item.terms += ` ${(aliases[item.title] || []).join(" ").toLowerCase()}`; });

  const input = widget.querySelector("#helpSearch");
  const results = widget.querySelector("#helpResults");
  function search(query) {
    const q = query.trim().toLowerCase().replace(/\s+/g, " ");
    results.replaceChildren();
    if (!q) { results.classList.add("hidden"); return; }
    const tokens = q.split(/\s+/);
    const matches = items.map((item, index) => ({item, index,
      score: item.terms.includes(q) ? 3 : tokens.every(token => item.terms.includes(token)) ? 1 : 0}))
      .filter(match => match.score)
      .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));
    const unique = [];
    const seen = new Set();
    for (const match of matches) {
      const key = `${match.item.steps.join(" > ")}|${match.item.title}`;
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(match.item);
      if (unique.length === 6) break;
    }
    results.classList.remove("hidden");
    if (!unique.length) {
      results.innerHTML = '<div class="help-empty">No matching term was found in the current classification choices. Try a shorter legal-form or function name.</div>';
      return;
    }
    unique.forEach(item => {
      const card = document.createElement("div");
      card.className = "help-result";
      const title = document.createElement("strong");
      title.textContent = item.title;
      card.append(title);
      item.steps.forEach(step => {
        const line = document.createElement("div");
        line.textContent = step;
        card.append(line);
      });
      if (item.hint) {
        const hint = document.createElement("p");
        hint.textContent = item.hint;
        card.append(hint);
      }
      results.append(card);
    });
  }
  input.addEventListener("input", () => search(input.value));
  widget.querySelector("#clearHelpSearch").addEventListener("click", () => {
    input.value = "";
    search("");
    input.focus();
  });
})();

