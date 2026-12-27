# Offset

The Hugo theme of [fariszr.com](https://fariszr.com), drawn from the FarisZR V4.5 "Offset" identity: black and white, with one glint of gold that lives in the wordmark.

It has no dependencies. No Hugo modules, no Sass and no Node build; plain Hugo 0.132.2 or newer is enough, and it does not need the extended edition.

## Layout

| Path | What it holds |
|------|---------------|
| `layouts/index.html` | Home: the black panel, the posts and the rail |
| `layouts/_default/` | Everything else: posts, pages, lists, search, archives, RSS |
| `layouts/partials/func/` | Partials that return a value (title, description, cover, pager) |
| `assets/css/main.css` | All styles. The colours are variables at the top |
| `assets/js/main.js` | Scheme switch, wordmark glint, copy buttons, contents, lightbox, mermaid, comments |
| `assets/js/search.js` | Search page |
| `i18n/` | English and Arabic. Arabic pages are laid out right to left |
| `static/fonts/` | Schibsted Grotesk, IBM Plex Mono and IBM Plex Sans Arabic (SIL OFL, see `OFL.txt`) |

## Settings

Site `params`:

| Name | Meaning |
|------|---------|
| `mainSections` | Sections whose pages count as posts |
| `wordmark` | An SVG in `static/`. It is used as a mask, so its own colour does not matter |
| `avatar`, `shareImage` | Images in `assets/`: the photo on the home page, and the picture shared for pages without a cover |
| `favicon` | Path in `static/` |
| `twitter` | Handle for share cards |
| `since` | First year in the footer |
| `rssFullContent` | Whole posts in RSS instead of summaries |
| `wordsOnly` | Categories whose posts are listed without a cover |
| `comments.giscus` | `repo`, `repoID`, `category`, `categoryID`, `mapping` |

Language `params`: `label` (name in the language switch), `dateFormat`, `description`.

Menus: `main` for navigation, `social` for the icons. A social entry names its icon in `params.icon`, a file in `assets/icons/`.

The introduction on the home page is the text of `content/_index.<lang>.md`.

Two settings outside `params` are needed:

```yaml
markup:
  goldmark:
    parser:
      wrapStandAloneImageWithinParagraph: false # images on their own line become figures
  highlight:
    noClasses: false # code colours come from the theme
```

## Pages

- `layout: search` with `outputs: [html, json]` makes the search page.
- `layout: archives` makes the archives.
- `profile: true` tells search engines that a page is about the author.
- `canonicalurl` names the original of a post published elsewhere first. Search engines are sent there, and the post is left out of the sitemap.
- `hidden: true` keeps a post out of the lists and RSS. Its address still works.
- `comments: false` and `toc: false` turn the comments and the table of contents off for a page.
- `links` (a list of `title`, `description`, `website`, `image`) adds a list of links under a page, as on the projects page.

## Adding to the `<head>`

Create `layouts/partials/hooks/head-end.html` in the site. This site keeps its analytics there.

## Search engines

Every page has a canonical address, share cards, links to its other languages and a description. A page without a `description` uses the first 160 characters of its text, so writing one is better. Posts carry `BlogPosting` and breadcrumb data, and the home page names the author with the profiles of the `social` menu.

## Images

A markdown image on its own line becomes a figure, captioned with its alt text. An image from the post's folder opens in full when clicked.

To limit the height, for example of a phone screenshot, use the `img` shortcode:

```markdown
{{< img src="screenshot.webp" alt="App screenshot" height="50vh" >}}
```

| Parameter | Meaning |
|-----------|---------|
| `src` | File in the post's folder (required) |
| `alt` | Alt text and caption |
| `height` | Largest height, in any CSS unit |
| `class` | Extra class for the figure |

A `mermaid` code block is drawn as a diagram. Mermaid is only loaded on pages that have one.
