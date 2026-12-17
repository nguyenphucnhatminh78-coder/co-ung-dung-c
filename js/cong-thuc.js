/* Hiển thị công thức kiểu LaTeX bằng KaTeX (vendor/katex, đặt sẵn trong repo).
   Phần tử có data-tex: .formula -> công thức hiển thị riêng một dòng, còn lại -> trong dòng chữ.
   Nếu KaTeX không tải được hoặc lỗi, giữ nguyên chữ gốc bên trong phần tử. */
(function () {
  "use strict";
  if (!window.katex || typeof window.katex.render !== "function") return;
  var nodes = document.querySelectorAll("[data-tex]");
  Array.prototype.forEach.call(nodes, function (el) {
    var tex = el.getAttribute("data-tex");
    if (!tex) return;
    var display = el.classList.contains("formula");
    var holder = document.createElement("span");
    try {
      window.katex.render(tex, holder, {
        displayMode: display,
        throwOnError: true,
        strict: "ignore",
        output: "htmlAndMathml"
      });
    } catch (e) {
      return;
    }
    el.textContent = "";
    el.appendChild(holder.firstChild || holder);
    el.classList.add("tex-ready");
  });
})();
