(function () {
    var root = document.documentElement, body = document.body;
    var $ = function (selector) { return document.querySelector(selector); };
    var all = function (selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); };

    /* Light and dark. Follows the system until someone chooses. */
    var changed = [];
    function setScheme(scheme) {
        if (root.dataset.scheme === scheme) return;
        root.dataset.scheme = scheme;
        changed.forEach(function (tell) { tell(scheme); });
    }
    $("#scheme-toggle").addEventListener("click", function () {
        var scheme = root.dataset.scheme === "dark" ? "light" : "dark";
        setScheme(scheme);
        try { localStorage.setItem("scheme", scheme); } catch (e) { /* storage is full or off: it lasts for this page */ }
    });
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) {
        if (!localStorage.getItem("scheme")) setScheme(e.matches ? "dark" : "light");
    });

    /* The gold in the wordmark follows the cursor: it drifts along from far away and sits exactly under it up close.
       Touch screens and reduced motion keep it still. */
    var mark = $(".wordmark");
    if (mark && matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
        var rest = 14, at = rest, mouse = null, frame = 0;
        var limit = function (v) { return Math.max(0, Math.min(1, v)); };
        var step = function () {
            var to = rest, near = 0;
            if (mouse) {
                var box = mark.getBoundingClientRect();
                var dx = Math.max(box.left - mouse.x, 0, mouse.x - box.right);
                var dy = Math.max(box.top - mouse.y, 0, mouse.y - box.bottom);
                near = 1 - limit((Math.hypot(dx, dy) - 24) / 260);
                near = near * near * (3 - 2 * near);
                to = (1 - near) * mouse.x / innerWidth * 100 + near * (mouse.x - box.left) / box.width * 100;
            }
            at += (to - at) * (.12 + near * .3);
            mark.style.setProperty("--glint", at.toFixed(2) + "%");
            frame = Math.abs(to - at) > .1 ? requestAnimationFrame(step) : 0;
        };
        var ask = function () { if (!frame) frame = requestAnimationFrame(step); };
        addEventListener("pointermove", function (e) { mouse = { x: e.clientX, y: e.clientY }; ask(); }, { passive: true });
        root.addEventListener("pointerleave", function () { mouse = null; ask(); });
    }

    /* Copy buttons on code */
    if (navigator.clipboard) all(".prose .highlight").forEach(function (block) {
        var code = block.querySelector("code[data-lang]"), button = document.createElement("button");
        if (!code) return;
        button.type = "button";
        button.className = "copy";
        button.textContent = body.dataset.copy;
        button.addEventListener("click", function () {
            navigator.clipboard.writeText(code.textContent).then(function () {
                button.textContent = body.dataset.copied;
                setTimeout(function () { button.textContent = body.dataset.copy; }, 1200);
            });
        });
        block.appendChild(button);
    });

    /* The contents mark the heading being read */
    var links = all("#TableOfContents a"), current;
    if (links.length) {
        var targets = links.map(function (link) { return document.getElementById(decodeURIComponent(link.hash.slice(1))); });
        var spy = function () {
            var last = -1;
            targets.forEach(function (target, i) { if (target && target.getBoundingClientRect().top < 120) last = i; });
            if (innerHeight + scrollY >= root.scrollHeight - 2) last = links.length - 1;
            if (last === current) return;
            current = last;
            links.forEach(function (link, i) { i === last ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current"); });
            if (last >= 0) {
                var list = $("#TableOfContents"), item = links[last];
                if (list.scrollHeight > list.clientHeight) list.scrollTop = item.offsetTop - list.clientHeight / 2;
            }
        };
        addEventListener("scroll", spy, { passive: true });
        spy();
    }

    /* Images open in full. Arrow keys go through the ones on the page, Escape or a click closes. */
    var images = all(".prose a.zoom");
    if (images.length && window.HTMLDialogElement) {
        var dialog = document.createElement("dialog"), big = document.createElement("img"), shown = 0;
        dialog.className = "lightbox";
        dialog.setAttribute("aria-label", body.dataset.close);
        dialog.appendChild(big);
        body.appendChild(dialog);
        var show = function (i) {
            shown = (i + images.length) % images.length;
            big.src = images[shown].href;
            big.alt = images[shown].querySelector("img").alt;
        };
        images.forEach(function (link, i) {
            link.addEventListener("click", function (e) {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                show(i);
                dialog.showModal();
            });
        });
        dialog.addEventListener("click", function () { dialog.close(); });
        dialog.addEventListener("close", function () { big.removeAttribute("src"); });
        dialog.addEventListener("keydown", function (e) {
            if (e.key === "ArrowRight") show(shown + 1);
            if (e.key === "ArrowLeft") show(shown - 1);
        });
    }

    /* Diagrams. The library is only loaded on pages that have one. */
    var diagrams = all(".mermaid");
    if (diagrams.length) {
        diagrams.forEach(function (box) { box.source = box.textContent.trim(); });
        var count = 0;
        var draw = function (scheme) {
            window.mermaid.initialize({ startOnLoad: false, theme: scheme === "dark" ? "dark" : "default" });
            diagrams.reduce(function (before, box) {
                return before.then(function () { return window.mermaid.render("diagram-" + count++, box.source); })
                    .then(function (result) { box.innerHTML = result.svg; })
                    .catch(function () { box.innerHTML = "<pre></pre>"; box.firstChild.textContent = box.source; });
            }, Promise.resolve());
        };
        var library = document.createElement("script");
        library.src = diagrams[0].dataset.src;
        library.onload = function () {
            draw(root.dataset.scheme);
            changed.push(draw);
        };
        body.appendChild(library);
    }

    /* Comments, by giscus */
    var comments = $(".comments");
    if (comments) {
        var theme = function (scheme) { return comments.dataset[scheme]; };
        var script = document.createElement("script");
        Object.keys(comments.dataset).forEach(function (key) {
            if (key !== "light" && key !== "dark") script.dataset[key] = comments.dataset[key];
        });
        script.dataset.theme = theme(root.dataset.scheme);
        script.src = "https://giscus.app/client.js";
        script.crossOrigin = "anonymous";
        script.async = true;
        comments.appendChild(script);
        /* Before the frame is there, the script still reads the theme from its attribute. */
        var paint = function () {
            var frame = $("iframe.giscus-frame");
            script.dataset.theme = theme(root.dataset.scheme);
            if (frame) frame.contentWindow.postMessage({ giscus: { setConfig: { theme: script.dataset.theme } } }, "https://giscus.app");
        };
        var early = false;
        changed.push(function () { early = true; paint(); });
        addEventListener("message", function (e) {
            if (e.origin === "https://giscus.app" && early) { early = false; paint(); }
        });
    }
})();
