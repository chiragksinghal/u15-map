(function () {
  document.querySelectorAll(".gazette-embed").forEach(div => {
    if (div.querySelector("iframe")) return;     // don't build it twice

    // 1. Make the embed box a normal full-width block, whatever BLOX did to its style attribute
    Object.assign(div.style, {
      clear: "both",
      float: "none",
      display: "block",
      position: "static",
      left: "auto",
      transform: "none",
      width: "100%",
      maxWidth: "1000px",
      margin: "0.75em auto"
    });

    // 2. If BLOX wrapped it in a floated (left/right aligned) box, un-float up to 3 wrappers
    let parent = div.parentElement;
    for (let i = 0; i < 3 && parent && parent !== document.body; i++) {
      const cs = getComputedStyle(parent);
      if (cs.float !== "none") {
        parent.style.float = "none";
        parent.style.width = "auto";
        parent.style.maxWidth = "100%";
        parent.style.margin = "0.75em auto";
        parent.style.clear = "both";
      }
      parent = parent.parentElement;
    }

    // 3. Build the iframe (aspect ratio matches the cropped viewBox in index.html)
    const frame = document.createElement("iframe");
    frame.src = div.dataset.src;
    frame.title = div.dataset.title || "Interactive graphic";
    frame.setAttribute("scrolling", "no");
    frame.setAttribute("allowtransparency", "true");   // older browsers: let the page show through
    frame.style.cssText =
      "width:100%; border:0; display:block; background:transparent; aspect-ratio:913/383;";
    div.appendChild(frame);

    // 4. Listen for the graphic reporting its height, and resize to match
    window.addEventListener("message", e => {
      if (e.source === frame.contentWindow && e.data && e.data.gazetteHeight) {
        frame.style.aspectRatio = "auto";
        frame.style.height = e.data.gazetteHeight + "px";
      }
    });
  });
})();