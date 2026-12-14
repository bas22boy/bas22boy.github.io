const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/esm-ztb35bCE.js","assets/index-BEY7TIKW.js","assets/index-Bw1ULvGp.css"])))=>i.map(i=>d[i]);
import{sa as e}from"./index-BEY7TIKW.js";var t=`/* De pagina /mandje/ (#294): laadt je boodschappenlijst, zet hem in het #-deel van de URL van je
 * winkel, en geeft de bladwijzer (vuller.js) die hem daar in het mandje zet. Losse pagina, buiten
 * de app om, zodat hij zonder bouwstap werkt; de knop in de app linkt hierheen (?list=<id>). */
(function (root) {
  "use strict";

  /** Winkels die de bladwijzer kan vullen: waar de lijst heen gaat. */
  var STORES = {
    jumbo: { name: "Jumbo", url: "https://www.jumbo.com/mandje" },
    plus: {
      name: "PLUS",
      url: "https://www.plus.nl/winkelwagen",
      tip: "Kies bij PLUS eerst je winkel. Zegt de bladwijzer 'kies eerst je PLUS-winkel', kies hem dan en klik nog een keer.",
    },
    spar: {
      name: "SPAR",
      url: "https://www.spar.nl/bestellen/cartpage/",
      tip: "Kies bij SPAR eerst je winkel; daarna kan de bladwijzer je mandje vullen.",
    },
    hoogvliet: {
      name: "Hoogvliet",
      url: "https://hoogvliet.nl/checkout",
      tip: "Bij Hoogvliet vindt de bladwijzer niet elk product. Wat niet lukte, zie je daarna in een lijstje.",
    },
    dekamarkt: {
      name: "DekaMarkt",
      url: "https://www.dekamarkt.nl/mijn-winkelmand",
      tip: "DekaMarkt heeft geen mandje voor een bladwijzer: de bladwijzer zet je producten op je boodschappenlijstje bij DekaMarkt.",
    },
  };

  /** A phone or tablet: a bookmarklet is fiddly there (#315). */
  function onPhone() {
    return typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  }

  /** De code van een product bij de winkel, uit ons product_id (de link van de winkel). */
  function skuOf(store, productId) {
    var id = String(productId || "")
      .split("?")[0]
      .replace(/\\/+$/, "");
    if (store === "jumbo") {
      var m = /([0-9]+[A-Z]+)$/.exec(id); // "jumbo-komkommer-302238STK" -> "302238STK"
      return m ? m[1] : null;
    }
    if (store === "plus") {
      var n = /-([0-9]+)$/.exec(id); // "plus-halfvolle-melk-pak-1500-ml-203722" -> "203722"
      return n ? n[1] : null;
    }
    if (store === "dekamarkt") return /^[0-9]+$/.test(id) ? id : null; // found via the photo
    if (store === "hoogvliet") return id || null; // the name in the old link; the bookmarklet finds the sku
    if (store === "spar") {
      var s = /-([0-9]+)$/.exec(id); // "melkan-melk-halfvol-9239243/" -> "9239243"
      return s ? s[1] : null;
    }
    return null;
  }

  /** De regels voor het mandje: per product de code en het aantal; overgeslagen niet. */
  function linesOf(list) {
    var lines = [];
    var missing = [];
    (list.items || []).forEach(function (item) {
      if (item.skipped || !item.product || !(item.packages > 0)) return;
      var p = item.product;
      var sku = skuOf(p.store, p.product_id);
      if (sku) lines.push({ sku: sku, qty: item.packages, name: p.title, url: p.url });
      else missing.push(p.title);
    });
    return { lines: lines, missing: missing };
  }

  /** base64url van UTF-8 JSON: veilig in het #-deel van een URL. */
  function encode(data) {
    var json = JSON.stringify(data);
    return btoa(unescape(encodeURIComponent(json)))
      .replace(/\\+/g, "-")
      .replace(/\\//g, "_")
      .replace(/=+$/, "");
  }

  async function getJson(path) {
    var response = await fetch(path, { credentials: "include" });
    if (response.status === 401) throw new Error("login");
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.json();
  }

  async function currentListId() {
    var asked = new URLSearchParams(location.search).get("list");
    if (asked) return asked;
    var plans = await getJson("/api/meal-plans");
    var withList = (plans || []).filter(function (p) {
      return p.latest_shopping_list_id;
    });
    withList.sort(function (a, b) {
      return String(b.week_start).localeCompare(String(a.week_start));
    });
    return withList.length ? withList[0].latest_shopping_list_id : null;
  }

  async function run() {
    var status = document.getElementById("status");
    function say(text, error) {
      status.textContent = text;
      if (error) status.setAttribute("data-error", "");
    }
    try {
      var id = await currentListId();
      if (!id) return say("Je hebt nog geen boodschappenlijst. Plan eerst een week in Homemeal.");
      var list = await getJson("/api/shopping-lists/" + encodeURIComponent(id));
      var store =
        list.items && list.items[0] && list.items[0].product && list.items[0].product.store;
      var where = STORES[store];
      if (!where)
        return say(
          "Je lijst is voor een winkel die Homemeal nog niet in het mandje kan zetten. Dat kan nu bij: " +
            Object.keys(STORES)
              .map(function (k) {
                return STORES[k].name;
              })
              .join(", ") +
            " (en Albert Heijn, vanuit de lijst zelf).",
        );
      Array.prototype.forEach.call(document.querySelectorAll(".winkelnaam"), function (el) {
        el.textContent = where.name;
      });
      // A store that does not deliver keeps a list for in the store, not a basket (DekaMarkt, #318)
      if (where.kind === "lijstje")
        Array.prototype.forEach.call(document.querySelectorAll(".soort"), function (el) {
          el.textContent = "lijstje";
        });
      if (where.tip) {
        var tip = document.getElementById("winkel-tip");
        tip.textContent = where.tip;
        tip.hidden = false;
      }
      if (onPhone()) document.getElementById("telefoon").hidden = false;
      var got = linesOf(list);
      var code = await (await fetch("./vuller.js")).text();
      var bookmarklet = "javascript:" + encodeURIComponent(code);
      document.getElementById("bladwijzer").href = bookmarklet;
      document.getElementById("code").value = bookmarklet;
      document.getElementById("open").href =
        where.url + "#homemeal=" + encode({ lines: got.lines });
      document.getElementById("open").textContent = "Open " + where.name + " met je lijst";
      var n = got.lines.length;
      var text = n + (n === 1 ? " product" : " producten") + " klaar voor " + where.name + ".";
      if (got.missing.length)
        text += " Zonder code bij de winkel (zet je zelf): " + got.missing.join(", ") + ".";
      say(text);
      document.getElementById("stappen").hidden = false;
    } catch (e) {
      if (e && e.message === "login") say("Log eerst in bij Homemeal en kom dan terug.", true);
      else
        say("Je lijst laden lukte niet (" + (e && e.message) + "). Probeer het zo opnieuw.", true);
    }
  }

  root.HomemealMandje = { skuOf: skuOf, linesOf: linesOf, encode: encode, STORES: STORES };
  if (typeof document !== "undefined" && document.getElementById("status")) run();
})(typeof window !== "undefined" ? window : globalThis);
`,n=`/* Homemeal → mandje (#294). Draait als bladwijzer op de site van de winkel, in de browser van
 * de gebruiker en met zijn eigen sessie: onze server logt nergens in. De lijst komt uit het
 * #-deel van de URL (#homemeal=...), dat niet naar de server van de winkel gaat.
 *
 * Elke winkel heeft een adapter: add(lines) zet {sku, qty} in het mandje via de eigen
 * webshop-aanroep van de winkel. Een winkel kan dit op elk moment ongemerkt breken; dan zegt
 * de bladwijzer eerlijk welke producten niet lukten, met een link naar elk product.
 *
 * In de app (#345) draait de app dit zelf na elke geladen pagina, in een venster binnen de app
 * (window.__homemealApp). Zolang de lijst er nog niet in staat, probeert het op elke pagina
 * opnieuw: na het inloggen bij de winkel gaat het dus vanzelf verder. Is er niets te doen (de
 * lijst staat er al in, of een inlogpagina op een ander adres), dan zegt het niets.
 */
(function () {
  "use strict";
  var KEY = "homemeal=";
  var inApp = !!window.__homemealApp;
  if (inApp && window.__homemealBusy) return; // in the app: one run per page
  window.__homemealBusy = true;

  function readList() {
    var hash = location.hash || "";
    var at = hash.indexOf(KEY);
    var raw = at >= 0 ? hash.slice(at + KEY.length) : sessionStorage.getItem("homemeal.mandje");
    if (!raw) return null;
    try {
      sessionStorage.setItem("homemeal.mandje", raw); // a store may redirect and drop the hash
      var json = decodeURIComponent(escape(atob(raw.replace(/-/g, "+").replace(/_/g, "/"))));
      var data = JSON.parse(json);
      return Array.isArray(data.lines) ? data : null;
    } catch (e) {
      return null;
    }
  }

  async function jumbo(lines) {
    // Jumbo's own "in mandje" (jumbo.com, 10 December 2026): Apollo GraphQL, client JUMBO_WEB,
    // mutation AddBasketItems -> addBasketLines(input: AddBasketLinesInput!). The answer is a
    // Basket, or an Error with reason and friendlyMessage.
    var response = await fetch("/api/graphql", {
      method: "POST",
      credentials: "include",
      headers: {
        "content-type": "application/json",
        "apollographql-client-name": "JUMBO_WEB",
        "apollographql-client-version": "homemeal-mandje",
      },
      body: JSON.stringify({
        operationName: "AddBasketItems",
        query:
          "mutation AddBasketItems($input: AddBasketLinesInput!) {" +
          " addBasketLines(input: $input) {" +
          " ... on Basket { id lines { sku quantity } }" +
          " ... on Error { reason errorMessage friendlyMessage } } }",
        variables: {
          input: {
            type: "ECOMMERCE",
            lines: lines.map(function (l) {
              return { sku: l.sku, quantity: l.qty };
            }),
          },
        },
      }),
    });
    var body = await response.json().catch(function () {
      return {};
    });
    var answer = body.data && body.data.addBasketLines;
    if (!response.ok || (body.errors && body.errors.length) || !answer) {
      var why = body.errors && body.errors[0] ? body.errors[0].message : "HTTP " + response.status;
      throw new Error(why);
    }
    if (!answer.lines)
      throw new Error(answer.friendlyMessage || answer.errorMessage || answer.reason);
    var inBasket = {};
    answer.lines.forEach(function (l) {
      inBasket[l.sku] = true;
    });
    return {
      failed: lines.filter(function (l) {
        return !inBasket[l.sku];
      }),
      basket: "/mandje",
    };
  }

  async function plus(lines) {
    // PLUS's own "+" button (plus.nl, OutSystems, 10 December 2026): one ActionCheckoutItem_Add
    // per product. The cart, its version and the chosen store sit in the page's client variables;
    // the CSRF token in the nr2Users cookie; the two version tokens we read from PLUS itself, so a
    // new PLUS release does not break us.
    function clientVar(module, name) {
      return localStorage.getItem("$OS_Users$" + module + "$ClientVars$" + name) || "";
    }
    var checkoutId = clientVar("ECOP_FE_Core", "CartId_Web");
    var channelId = clientVar("ECOP_FE_Core", "UserStoreChannelId");
    if (!checkoutId || !channelId)
      throw new Error(
        "kies eerst je PLUS-winkel (rechtsboven) en klik dan opnieuw op de bladwijzer",
      );
    var version = Number(clientVar("ECOP_FE_Core", "CartVersion_Web")) || 0;
    var csrf = (/(?:^|; )nr2Users=([^;]*)/.exec(document.cookie) || [])[1] || "";
    csrf = (/crf=([^;]*)/.exec(decodeURIComponent(csrf)) || [])[1] || "";
    var moduleVersion = (await (await fetch("/moduleservices/moduleversioninfo")).json())
      .versionToken;
    var controller = await (await fetch("/scripts/ECP_Cart_CW.controller.js")).text();
    var api = /"screenservices\\/ECP_Cart_CW\\/ActionCheckoutItem_Add", "([^"]+)"/.exec(controller);
    if (!api) throw new Error("PLUS heeft zijn site veranderd");
    var failed = [];
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      var response = await fetch("/screenservices/ECP_Cart_CW/ActionCheckoutItem_Add", {
        method: "POST",
        credentials: "include",
        headers: {
          "content-type": "application/json; charset=UTF-8",
          accept: "application/json",
          "x-csrftoken": csrf,
          "outsystems-locale": "nl-NL",
        },
        body: JSON.stringify({
          versionInfo: { moduleVersion: moduleVersion, apiVersion: api[1] },
          viewName: "MainFlow.SearchPage",
          inputParameters: {
            IsOrderEditMode: false,
            CheckoutId: checkoutId,
            CheckoutVersion: version,
            OrderEditId: "",
            SKU: l.sku,
            QuantityToAdd: l.qty,
            ChannelId: channelId,
            OneWelcomeUserId: "",
          },
        }),
      });
      var body = await response.json().catch(function () {
        return {};
      });
      var checkout = body.data && body.data.Checkout;
      var found =
        checkout &&
        (checkout.LineItemList.List || []).some(function (item) {
          return item.SKU === l.sku;
        });
      if (checkout && checkout.Version) version = checkout.Version;
      if (!response.ok || !found) failed.push(l);
    }
    // Keep the page's own idea of the cart version in step, or PLUS's next click conflicts.
    localStorage.setItem("$OS_Users$ECOP_FE_Core$ClientVars$CartVersion_Web", String(version));
    return { failed: failed, basket: "/winkelwagen" };
  }

  async function spar(lines) {
    // SPAR's own "+" (spar.nl, 10 December 2026): GET /cart/alter/product/<twid>/?quantity=n sets
    // the amount. Our code is SPAR's product number; the cart wants its internal "twid", which
    // the product page gives next to it. Without a chosen SPAR the page has no cart action; a
    // product the chosen SPAR does not sell answers 410.
    var failed = [];
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      var twid = null;
      try {
        var page = await fetch(new URL(l.url, location.origin).pathname, {
          credentials: "include",
        });
        var html = (await page.text()).replace(/&quot;/g, '"');
        if (page.ok && !/\\/cart\\/alter\\/product\\//.test(html) && /kies een winkel/i.test(html))
          throw new Error("kies eerst je SPAR (bovenaan) en klik dan opnieuw op de bladwijzer");
        var m = new RegExp('"id": ?"' + l.sku + '"[^}]*?"twid": ?"(\\\\d+)"').exec(html);
        twid = page.ok && m ? m[1] : null;
      } catch (e) {
        if (/kies eerst/.test(e.message)) throw e;
      }
      if (!twid) {
        failed.push(l);
        continue;
      }
      var response = await fetch(
        "/cart/alter/product/" + twid + "/?location=list&quantity=" + encodeURIComponent(l.qty),
        { credentials: "include", headers: { "X-Requested-With": "XMLHttpRequest" } },
      );
      var body = await response.json().catch(function () {
        return {};
      });
      if (!response.ok || !body.success) failed.push(l);
    }
    return { failed: failed, basket: "/bestellen/cartpage/" };
  }

  async function hoogvliet(lines) {
    // Hoogvliet's own "Voeg toe aan winkelmand" (hoogvliet.nl, 10 December 2026): POST /api/cart
    // with [{sku, quantity}] adds. Our code is the product's old name in the link (from the
    // open dataset); Hoogvliet forwards /product/<name> to /product/<name>-<9-digit sku>. One
    // at a time: with several, Hoogvliet adds those before an unknown sku and then answers 400.
    var failed = [];
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      var sku = /^\\d{9}$/.test(l.sku) ? l.sku : null;
      if (!sku) {
        var page = await fetch("/product/" + encodeURIComponent(l.sku), { method: "HEAD" }).catch(
          function () {
            return null;
          },
        );
        var m = page && /-(\\d{9})\\/?$/.exec(new URL(page.url).pathname);
        sku = m ? m[1] : null;
      }
      var response =
        sku &&
        (await fetch("/api/cart", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify([{ sku: sku, quantity: l.qty }]),
        }));
      if (!response || !response.ok) failed.push(l);
    }
    return { failed: failed, basket: "/checkout" };
  }

  async function dekamarkt(lines) {
    // DekaMarkt does not deliver: its "Mijn lijstje" (dekamarkt.nl, 10 December 2026) is a list
    // for in the shop, kept per visitor in the cookie deka-basket-id. DekaMarkt's own "+" calls
    // addShoppingListItem on its gateway. Our code (from the open dataset) is not DekaMarkt's
    // product id; it is in the photo's file name ("1732_1_101109_….png"), so we search for the
    // name and take the product whose photo has it. The gateway accepts any id, also a wrong one.
    var gateway = "https://web-deka-gateway.dekamarkt.nl/graphql";
    async function ask(query, variables) {
      var response = await fetch(gateway, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: query, variables: variables || {} }),
      });
      var body = await response.json().catch(function () {
        return {};
      });
      if (!response.ok || body.errors) throw new Error("DekaMarkt antwoordde " + response.status);
      return body.data;
    }
    var cookie = /(?:^|; )deka-basket-id=([^;]+)/.exec(document.cookie);
    var listId = cookie ? decodeURIComponent(cookie[1]) : null;
    if (!listId) {
      listId = (await ask("query { basketId { id } }")).basketId.id;
      document.cookie = "deka-basket-id=" + listId + "; path=/; max-age=31536000";
    }
    function products(node, out) {
      if (Array.isArray(node))
        node.forEach(function (n) {
          products(n, out);
        });
      else if (node && typeof node === "object") {
        if (node["@type"] === "Product") out.push(node);
        for (var k in node) products(node[k], out);
      }
      return out;
    }
    // DekaMarkt's search wants every word to match: "Fristi Drinkyoghurt rood fruit" finds nothing,
    // "Fristi" does. So the whole name first, then its longest words (at most four searches).
    function queries(name) {
      var clean = name
        .replace(/[^\\p{L}\\p{N} ]+/gu, " ")
        .replace(/\\s+/g, " ")
        .trim();
      var words = clean
        .split(" ")
        .filter(function (w) {
          return w.length >= 4 && !/^[0-9]/.test(w);
        })
        .sort(function (a, b) {
          return b.length - a.length;
        });
      return [clean]
        .concat(words)
        .filter(function (q, i, all) {
          return q && all.indexOf(q) === i;
        })
        .slice(0, 4);
    }
    // The photo's file name has our code: "1732_1_101109_….png" or "441610_2026-12-04_….png".
    async function find(query, sku) {
      try {
        var page = await fetch("/zoeken/" + encodeURIComponent(query));
        var html = page.ok ? await page.text() : "";
        var found = [];
        var re = /<script type="application\\/ld\\+json">([\\s\\S]*?)<\\/script>/g;
        for (var m = re.exec(html); m; m = re.exec(html)) {
          try {
            products(JSON.parse(m[1]), found);
          } catch (e) {
            // not ours
          }
        }
        var ours = new RegExp("(^|_)" + sku + "_");
        var hit = found.filter(function (p) {
          return [].concat(p.image || []).some(function (u) {
            return ours.test(decodeURIComponent(u).split("/").pop());
          });
        })[0];
        return hit ? Number(hit.sku) : null;
      } catch (e) {
        return null;
      }
    }
    var failed = [];
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i];
      var id = null;
      var tries = queries(l.name);
      for (var q = 0; q < tries.length && !id; q++) id = await find(tries[q], l.sku);
      if (!id) {
        failed.push(l);
        continue;
      }
      var done = await ask(
        "mutation ($c: AddShoppingListItem_CommandInput!) { addShoppingListItem(command: $c) { isSuccess } }",
        { c: { shoppingListId: listId, item: { productId: id, quantity: l.qty, strike: false } } },
      ).catch(function () {
        return null;
      });
      if (!done || !done.addShoppingListItem.isSuccess) failed.push(l);
    }
    return { failed: failed, basket: "/mijn-winkelmand", word: "lijstje" };
  }

  var STORES = {
    "www.dekamarkt.nl": { name: "DekaMarkt", add: dekamarkt },
    "hoogvliet.nl": { name: "Hoogvliet", add: hoogvliet },
    "www.hoogvliet.nl": { name: "Hoogvliet", add: hoogvliet },
    "www.jumbo.com": { name: "Jumbo", add: jumbo },
    "www.plus.nl": { name: "PLUS", add: plus },
    "www.spar.nl": { name: "SPAR", add: spar },
  };

  function overlay() {
    var box = document.createElement("div");
    box.setAttribute("role", "status");
    box.style.cssText =
      "position:fixed;z-index:2147483647;left:12px;right:12px;bottom:12px;max-width:420px;" +
      "margin:0 auto;padding:16px;border-radius:16px;background:#1f7a4f;color:#fff;" +
      "font:15px/1.4 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.3)";
    document.body.appendChild(box);
    return function (html) {
      box.innerHTML = html;
    };
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  async function main() {
    var store = STORES[location.hostname];
    var list = readList();
    if (inApp && (!store || !list || !list.lines.length)) return; // nothing to do on this page
    var show = overlay();
    if (!store) {
      show("Homemeal: deze winkel kan ik nog niet vullen (" + esc(location.hostname) + ").");
      return;
    }
    if (!list || !list.lines.length) {
      show("Homemeal: geen lijst gevonden. Open de winkel via de knop in Homemeal.");
      return;
    }
    show("Homemeal: " + list.lines.length + " producten naar je " + store.name + "-mandje…");
    try {
      var result = await store.add(list.lines);
      sessionStorage.removeItem("homemeal.mandje");
      var ok = list.lines.length - result.failed.length;
      var word = result.word || "mandje"; // DekaMarkt: a list for in the shop
      var html =
        "Homemeal: " + ok + " van " + list.lines.length + " producten staan in je " + word + ".";
      if (result.failed.length)
        html +=
          "<br>Niet gelukt:<ul style='margin:6px 0 0 18px'>" +
          result.failed
            .map(function (l) {
              return (
                "<li><a style='color:#fff' href='" +
                esc(l.url || "#") +
                "'>" +
                esc(l.name) +
                "</a></li>"
              );
            })
            .join("") +
          "</ul>";
      html +=
        "<br><a style='color:#fff;font-weight:700' href='" +
        result.basket +
        "'>Naar je " +
        word +
        "</a>";
      if (inApp && window.mobileApp)
        html +=
          " · <a style='color:#fff;font-weight:700' href='#' onclick='window.mobileApp.close();return false'>Terug naar Homemeal</a>";
      show(html);
    } catch (e) {
      show(
        "Homemeal: het mandje vullen lukte niet (" +
          esc(e && e.message ? e.message : e) +
          ")." +
          (inApp
            ? " Log in bij " +
              esc(store.name) +
              " als dat nog niet zo is: daarna gaat het vanzelf verder."
            : " Probeer het opnieuw, of zet de producten er via de lijst in Homemeal zelf in."),
      );
    }
  }

  main();
})();
`;function r(){let e={};return Function(`window`,t)(e),e.HomemealMandje}function i(e,t){let n=r(),i=n.STORES[e];return i?`${i.url}#homemeal=${n.encode({lines:n.linesOf({items:t}).lines})}`:null}var a=`window.__homemealApp=true;\n${n}`;async function o(t,n){let o=i(t,n);if(!o)return!1;let{InAppBrowser:s,ToolBarType:c}=await e(async()=>{let{InAppBrowser:e,ToolBarType:t}=await import(`./esm-ztb35bCE.js`);return{InAppBrowser:e,ToolBarType:t}},__vite__mapDeps([0,1,2])),l=[await s.addListener(`browserPageLoaded`,()=>{s.executeScript({code:a}).catch(()=>{})}),await s.addListener(`closeEvent`,()=>void u())],u=()=>Promise.all(l.map(e=>e.remove())).catch(()=>{});try{await s.openWebView({url:o,title:r().STORES[t]?.name??``,toolbarType:c.NAVIGATION,preventDeeplink:!0,activeNativeNavigationForWebview:!0})}catch(e){throw await u(),e}return!0}export{o as fillBasketInApp};