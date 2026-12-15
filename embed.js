(function () {
  const NARROW = 700;        // below this screen width, always show full width between paragraphs
  const SIDE_WIDTH = 420;    // default width (px) when aligned left or right
  const SIDE_GAP = "1.25em"; // space between the map and the wrapping text

  // Look up to 6 levels for a BLOX wrapper that is floated left/right
  function findFloatedWrapper(div) {
    let p = div.parentElement;
    for (let i = 0; i < 6 && p && p !== document.body; i++) {
      const f = getComputedStyle(p).float;
      if (f === "left" || f === "right") return { el: p, side: f };
      p = p.parentElement;
    }
    return null;
  }

  document.querySelectorAll(".gazette-embed").forEach(div => {
    if (div.querySelector("iframe")) return;     // don't build it twice

    // data-align="right" / "left" in the BLOX code decides the side.
    // If it's missing, fall back to whatever BLOX's own alignment is.
    const wanted = (div.dataset.align || "").toLowerCase();
    const wrapper = findFloatedWrapper(div);
    const side = (wanted === "left" || wanted === "right") ? wanted
               : wrapper ? wrapper.side
               : null;
    const sideWidth = parseInt(div.dataset.sideWidth, 10) || SIDE_WIDTH;

    function layout() {
      const narrow = window.innerWidth < NARROW;

      // Common resets so nothing from older embed code shifts the map
      Object.assign(div.style, {
        display: "block",
        position: "static",
        left: "auto",
        transform: "none"
      });

      if (side && !narrow) {
        const margin = side === "right"
          ? `0.3em 0 0.75em ${SIDE_GAP}`
          : `0.3em ${SIDE_GAP} 0.75em 0`;

        if (wrapper && wrapper.side === side) {
          // BLOX already floats a wrapper to this side: size it, don't double-float
          const w = wrapper.el.style;
          w.float = "";
          w.width = "auto";
          w.maxWidth = "100%";
          w.clear = "";
          w.margin = margin;
          Object.assign(div.style, {
            float: "none",
            clear: "none",
            width: sideWidth + "px",
            maxWidth: "100%",
            margin: "0"
          });
        } else {
          // Float the embed itself so the text wraps around it
          if (wrapper) {            // BLOX floated it the other way: neutralise that
            const w = wrapper.el.style;
            w.float = "none";
            w.width = "auto";
            w.margin = "0";
          }
          Object.assign(div.style, {
            float: side,
            clear: side,          // don't stack beside another floated item
            width: sideWidth + "px",
            maxWidth: "50%",
            margin: margin
          });
        }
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
          float: "none",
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