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
    // Rà soát độc lập 24/12 (C4): giữ chữ gốc đọc được (tiếng Việt, ký hiệu thường) để chữ cho trình đọc màn hình không thành mã LaTeX
    if (!el.hasAttribute("data-doc")) el.setAttribute("data-doc", el.textContent.replace(/\s+/g, " ").trim());
    el.textContent = "";
    el.appendChild(holder.firstChild || holder);
    el.classList.add("tex-ready");
  });
})();
