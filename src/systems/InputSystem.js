export class InputSystem {
  constructor(canvas, playing, pause) {
    const stick = document.querySelector("#stick"),
      keys = new Set();
    let id = null,
      x = 0,
      z = 0,
      u = 0,
      v = 0;
    this.clear = () => {
      id = null;
      stick.hidden = true;
      keys.clear();
      x = z = 0;
    };
    addEventListener("keydown", (e) => {
      if (e.code === "Escape" || e.code === "KeyP") {
        if (!e.repeat) pause();
        return;
      }
      if (
        !playing() ||
        ![
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "KeyW",
          "KeyS",
          "KeyA",
          "KeyD",
        ].includes(e.code)
      )
        return;
      e.preventDefault();
      keys.add(e.code);
    });
    addEventListener("keyup", (e) => keys.delete(e.code));
    canvas.onpointerdown = (e) => {
      if (!playing() || id !== null || e.button !== 0) return;
      id = e.pointerId;
      canvas.setPointerCapture(id);
      u = e.clientX;
      v = e.clientY;
      stick.hidden = false;
      stick.style.left = u + "px";
      stick.style.top = v + "px";
      stick.firstElementChild.style.transform = "";
    };
    canvas.onpointermove = (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - u,
        dy = e.clientY - v,
        n = Math.hypot(dx, dy);
      x = n < 5 ? 0 : dx / Math.max(32, n);
      z = n < 5 ? 0 : dy / Math.max(32, n);
      stick.firstElementChild.style.transform =
        "translate(" + x * 28 + "px," + z * 28 + "px)";
    };
    canvas.onlostpointercapture =
      canvas.onpointerup =
      canvas.onpointercancel =
        (e) => {
          if (e.pointerId === id) this.clear();
        };
    const has = (a, b) => Number(keys.has(a) || keys.has(b));
    this.axes = () =>
      id !== null
        ? [x, z]
        : [
            has("ArrowRight", "KeyD") - has("ArrowLeft", "KeyA"),
            has("ArrowDown", "KeyS") - has("ArrowUp", "KeyW"),
          ];
  }
}
