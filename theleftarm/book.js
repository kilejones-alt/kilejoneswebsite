(() => {
  const page = document.querySelector(".page");
  const spine = document.querySelector(".spine");
  const book = document.querySelector(".book");
  const place = settle => {
    if (!page || !spine || innerWidth < 1100) return;
    if (settle && book) book.style.animation = "none";
    const x = spine.getBoundingClientRect().left - page.getBoundingClientRect().left;
    if (settle && book) { void book.offsetWidth; book.style.animation = ""; }
    page.style.setProperty("--spine-x", Math.max(0, x).toFixed(1) + "px");
  };
  place(true);
  let rz;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => place(false), 150); });
})();

(() => {
  const tilt = document.getElementById("tilt");
  const sheen = document.querySelector(".sheen");
  if (!tilt || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let tx = 0, ty = 0, x = 0, y = 0, pointer = false, last = 0;
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    pointer = true; last = performance.now();
    tx = (e.clientX / innerWidth - .5) * 2;
    ty = (e.clientY / innerHeight - .5) * 2;
  }, { passive: true });
  const frame = t => {
    if (!pointer || t - last > 4000) { tx = Math.sin(t / 2600) * .35; ty = Math.cos(t / 3400) * .2; }
    x += (tx - x) * .06; y += (ty - y) * .06;
    tilt.style.transform = `rotateY(${(x * 9).toFixed(2)}deg) rotateX(${(-y * 6).toFixed(2)}deg)`;
    if (sheen) sheen.style.setProperty("--sx", `${(30 + x * 22).toFixed(1)}%`);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
