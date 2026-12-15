(function () {
  const NARROW = 700;        // below this screen width, always show full width between paragraphs
  const SIDE_WIDTH = 420;    // default width (px) when BLOX aligns it left or right
  const SIDE_GAP = "1.25em"; // space between the map and the wrapping text

  // Find the BLOX wrapper (up to 3 levels up) that is floated left/right, if any
  function findFloatedWrapper(div) {
    let p = div.parentElement;
    for (let i = 0; i < 3 && p && p !== document.body; i++) {
      const f = getComputedStyle(p).float;
      if (f === "left" || f === "right") return { el: p, side: f };
      p = p.parentElement;
    }
    return null;
  }

  document.querySelectorAll(".gazette-embed").forEach(div => {
    if (div.querySelector("iframe")) return;     // don't build it twice

    // Read BLOX's alignment once, before we change anything
    const wrapper = findFloatedWrapper(div);
    const sideWidth = parseInt(div.dataset.sideWidth, 10) || SIDE_WIDTH;

    function layout() {
      const narrow = window.innerWidth < NARROW;

      // Common resets so nothing from older embed code shifts the map
      Object.assign(div.style, {
        display: "block",
        position: "static",
        left: "auto",
        transform: "none",
        float: "none"
      });

      if (wrapper && !narrow) {
        // ---- Side-aligned: keep BLOX's float, give it a sensible fixed width ----
        const w = wrapper.el.style;
        w.float = "";                 // use BLOX's own left/right float
        w.width = "auto";
        w.maxWidth = "100%";
        w.clear = "";
        w.margin = wrapper.side === "right"
          ? `0.3em 0 0.75em ${SIDE_GAP}`
          : `0.3em ${SIDE_GAP} 0.75em 0`;

        Object.assign(div.style, {
          clear: "none",
          width: sideWidth + "px",
          maxWidth: "100%",
          margin: "0"
        });
      } else {
        // ---- Centred / phone: full column width between paragraphs ----
        if (wrapper) {
          const w = wrapper.el.style;
          w.float = "none";
          w.width = "auto";
          w.maxWidth = "100%";
          w.clear = "both";
          w.margin = "0.75em 0";
        }
        Object.assign(div.style, {
          clear: "both",
          width: "100%",
          maxWidth: "1000px",
          margin: "0.75em auto"
        });
      }
    }

    layout();
    window.addEventListener("resize", layout);

    // Build the iframe (aspect ratio matches the cropped viewBox in index.html;
    // the graphic then reports its exact height, legend included)
    const frame = document.createElement("iframe");
    frame.src = div.dataset.src;
    frame.title = div.dataset.title || "Interactive graphic";
    frame.setAttribute("scrolling", "no");
    frame.setAttribute("allowtransparency", "true");   // older browsers: let the page show through
    frame.style.cssText =
      "width:100%; border:0; display:block; background:transparent; aspect-ratio:913/383;";
    div.appendChild(frame);

    // Listen for the graphic reporting its height, and resize to match
    window.addEventListener("message", e => {
      if (e.source === frame.contentWindow && e.data && e.data.gazetteHeight) {
        frame.style.aspectRatio = "auto";
        frame.style.height = e.data.gazetteHeight + "px";
      }
    });
  });
})();