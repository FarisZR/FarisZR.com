/* Search over the JSON next to the search page. Every word has to appear in the title or the text.
   Matches in the title count most. The words are kept in the address, so a search can be shared. */
(function () {
    var form = document.querySelector(".search"), input = form.elements.keyword;
    var count = document.querySelector(".results-count"), list = document.querySelector(".results");
    var index, turn = 0;

    function load() {
        index = index || fetch(form.dataset.index).then(function (answer) {
            if (!answer.ok) throw new Error(answer.status);
            return answer.json();
        });
        /* The next search tries again */
        index.catch(function () { index = null; });
        return index;
    }

    /* Text with the words marked, as nodes, so nothing from a post is read as HTML. */
    function marked(text, pattern) {
        var out = document.createDocumentFragment(), from = 0;
        text.replace(pattern, function (match) {
            var at = arguments[arguments.length - 2], mark = document.createElement("mark");
            out.append(text.slice(from, at));
            mark.textContent = match;
            out.append(mark);
            from = at + match.length;
        });
        out.append(text.slice(from));
        return out;
    }

    function excerpt(text, pattern) {
        var at = text.search(pattern);
        if (at < 90) return text.slice(0, 220) + (text.length > 220 ? "…" : "");
        var start = text.indexOf(" ", at - 70) + 1;
        return "…" + text.slice(start, start + 220) + (text.length > start + 220 ? "…" : "");
    }

    function result(post, pattern) {
        var link = document.createElement("a"), words = document.createElement("span"), title = document.createElement("h2"), text = document.createElement("p");
        link.href = new URL(post.permalink, location.href).pathname;
        title.append(marked(post.title, pattern));
        text.append(marked(excerpt(post.content, pattern), pattern));
        words.append(title, text);
        link.append(words);
        if (post.image) {
            var image = document.createElement("img");
            image.src = post.image;
            image.alt = "";
            image.loading = "lazy";
            link.append(image);
        }
        return link;
    }

    function search() {
        var words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        var address = new URL(location.href);
        if (!form.hasAttribute("data-from-path")) {
            words.length ? address.searchParams.set("keyword", input.value.trim()) : address.searchParams.delete("keyword");
            history.replaceState(null, "", address);
        }
        var mine = ++turn;
        if (!words.length) {
            list.replaceChildren();
            count.textContent = "";
            return;
        }
        load().then(function (posts) {
            if (mine !== turn) return;
            var pattern = new RegExp(words.map(function (word) { return word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"), "gi");
            var found = posts.map(function (post) {
                var title = post.title.toLowerCase(), text = post.content.toLowerCase(), score = 0;
                var every = words.every(function (word) {
                    var inTitle = title.includes(word), inText = text.split(word).length - 1;
                    score += (inTitle ? 100 : 0) + Math.min(inText, 20);
                    return inTitle || inText;
                });
                return { post: post, score: every ? score : 0 };
            }).filter(function (hit) { return hit.score; }).sort(function (a, b) { return b.score - a.score; });
            list.replaceChildren.apply(list, found.map(function (hit) { return result(hit.post, pattern); }));
            count.textContent = !found.length ? count.dataset.none : found.length === 1 ? count.dataset.one : count.dataset.many.replace("1234", found.length);
        });
    }

    var wait;
    input.addEventListener("input", function () { clearTimeout(wait); wait = setTimeout(search, 120); });
    form.addEventListener("submit", function (e) { e.preventDefault(); search(); });

    /* A missing page looks for the words of its address. */
    input.value = form.hasAttribute("data-from-path")
        ? decodeURIComponent(location.pathname).replace(/\.html$/, "").split(/[\/_-]+/).join(" ").trim()
        : new URLSearchParams(location.search).get("keyword") || "";
    if (input.value) search();
    if (!form.hasAttribute("data-from-path")) input.focus({ preventScroll: true });
})();
