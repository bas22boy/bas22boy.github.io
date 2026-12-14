/* De pagina /mandje/ (#294): laadt je boodschappenlijst, zet hem in het #-deel van de URL van je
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
      .replace(/\/+$/, "");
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
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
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
