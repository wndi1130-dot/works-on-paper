// For phones that are too old for the reader. It is a classic script in old words, so it runs there too.
// A phone that cannot read one of our modules throws, and app.js never leaves its mark. Then the page says so instead of staying white.
(function () {
  var threw = !("noModule" in document.createElement("script")); // a phone without modules throws nothing, it only skips them
  /** @type {Record<string, string>} */
  var SAY = {
    en: "This phone is too old to read the square. Please try another phone. The paper itself says everything, and the number to call is printed on it.",
    ko: "이 휴대폰은 오래되어 네모를 읽지 못합니다. 다른 휴대폰으로 해 보세요. 모든 내용과 전화할 번호는 종이에 인쇄되어 있습니다.",
    es: "Este teléfono es demasiado antiguo para leer el cuadro. Pruebe con otro teléfono. El papel lo dice todo, y el número al que debe llamar está impreso en él.",
    zh: "這支手機太舊，無法讀取方塊。請改用另一支手機。所有內容和要撥打的電話號碼都印在紙上。",
    vi: "Điện thoại này quá cũ nên không đọc được ô vuông. Hãy thử điện thoại khác. Mọi nội dung và số điện thoại cần gọi đều được in trên tờ giấy.",
    ru: "Этот телефон слишком старый и не может прочитать квадрат. Попробуйте другой телефон. На бумаге напечатано всё, в том числе номер, по которому звонить."
  };
  function tell() {
    var body = document.body, lang = String((navigator.languages && navigator.languages[0]) || navigator.language || "en").slice(0, 2).toLowerCase();
    if (body.hasAttribute("data-runs")) return; // the reader has begun, so the phone can do it
    if (!SAY[lang]) lang = "en";
    var note = document.createElement("p");
    note.className = "too-old";
    note.setAttribute("role", "alert");
    note.lang = lang;
    note.appendChild(document.createTextNode(SAY[lang]));
    body.setAttribute("data-view", "old");
    body.insertBefore(note, body.firstChild);
  }
  window.addEventListener("error", function () { threw = true; });
  // By now app.js has run, if it can.
  document.addEventListener("DOMContentLoaded", function () { if (threw) tell(); });
})();
