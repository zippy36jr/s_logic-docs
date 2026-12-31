// The menu tree, search, filters, the theme and copy buttons.
const $ = (q, on = document) => on.querySelector(q), $$ = (q, on = document) => [...on.querySelectorAll(q)];
const root = document.documentElement, up = root.dataset.root, here = root.dataset.page;
const make = (tag, set = {}, ...kids) => { const x = Object.assign(document.createElement(tag), set); x.append(...kids); return x; };
const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { } } };

// theme
const theme = $("#theme"), light = () => root.dataset.theme === "light";
const name = () => { theme.textContent = light() ? "Dark" : "Light"; theme.setAttribute("aria-label", `Switch to ${light() ? "dark" : "light"} colours`); };
theme.onclick = () => { root.dataset.theme = light() ? "dark" : "light"; try { localStorage.setItem("theme", root.dataset.theme); } catch { } name(); };
name();

// the menu: a tree that opens where you are. A branch is only built once it's opened
const tree = $("#tree"), side = $("#side"), menu = $("#menu");
const count = xs => xs.reduce((n, x) => n + (x[3] ? count(x[3]) : 1), 0);
const holds = x => x[1] === here || !!x[3] && x[3].some(holds);
function branch(x, deep, found) {
	const [title, url, colour, kids] = x, link = make("a", { href: up + url, textContent: title });
	if (colour) { const d = make("span", { className: "dot" }); d.style.setProperty("--c", colour); link.prepend(d); }
	if (!kids) { const li = make("li", {}, link); if (url === here && !found.at) { found.at = link; link.setAttribute("aria-current", "page"); } return li; }
	const list = make("ul", { hidden: true }), knob = make("button", { type: "button", className: "knob" }), li = make("li", { className: "branch" }, make("div", {}, knob, link, make("i", { textContent: count(kids) })), list);
	const open = on => { if (on && !list.childElementCount) list.append(...kids.map(k => branch(k, deep + 1, found))); list.hidden = !on; li.classList.toggle("open", on); knob.setAttribute("aria-expanded", on); };
	knob.setAttribute("aria-label", "Show what's in " + title); knob.onclick = () => open(list.hidden);
	if (url === here && !kids.some(holds)) { found.at ||= link; link.setAttribute("aria-current", "page"); }
	open(!found.at && holds(x) || link === found.at); return li;
}
if (typeof MENU !== "undefined") {
	const found = {}; tree.replaceChildren(...MENU.flatMap(([title, xs]) => [make("p", { textContent: title }), make("ul", {}, ...xs.map(x => branch(x, 0, found)))]));
	const at = found.at; if (at) { const y = at.getBoundingClientRect().top - tree.getBoundingClientRect().top, was = +store.get("menu") || 0; tree.scrollTop = was; const now = y - was; if (now < 40 || now > tree.clientHeight - 60) tree.scrollTop = y - tree.clientHeight / 2; }
	addEventListener("pagehide", () => store.set("menu", tree.scrollTop));
}
const drawer = open => { side.classList.toggle("open", open); menu.setAttribute("aria-expanded", open); menu.textContent = open ? "Close" : "Menu"; };
menu.onclick = () => drawer(!side.classList.contains("open"));

// copy
$$(".copy").forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText($("code", b.parentNode).textContent); b.textContent = "Copied"; } catch { b.textContent = "Couldn't copy"; } setTimeout(() => b.textContent = "Copy", 1500); });

// filter boxes
const filter = $(".filter");
if (filter) {
	const all = $$("main [data-find]"), none = make("p", { textContent: "Nothing matches. Try another word.", hidden: true }); filter.after(none);
	filter.oninput = () => {
		const words = filter.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
		for (const x of all) { x.hidden = !words.every(w => x.dataset.find.includes(w)); if (!x.hidden) n++; }
		$$("main section").forEach(s => s.hidden = !$$("[data-find]", s).some(x => !x.hidden)); none.hidden = n > 0;
	};
}

// quick search: the results take the place of the menu
const find = $("#find"), box = $("#found"); let list, at = 0, asked;
const load = () => asked ??= fetch(up + "search.json").then(r => r.json()).then(x => list = x.map(e => ({ title: e[0], url: e[1], kind: e[2], about: e[3], low: e[0].toLowerCase(), last: e[0].toLowerCase().split(/[.:]/).pop(), text: e[3].toLowerCase(), old: (e[4] || "").toLowerCase().split(" ") }))).catch(() => { asked = null; });
function score(e, words, whole) {
	let n = 0;
	for (const w of words) { const i = e.low.indexOf(w); if (i === 0 || e.last.startsWith(w)) n += 40; else if (i > 0) n += /[\s.:&]/.test(e.low[i - 1]) ? 28 : 14; else if (e.old.some(o => o.startsWith(w))) n += 22; else if (e.text.includes(w)) n += 5; else return 0; }
	if (e.low === whole || e.last === whole) n += 60; else if (e.old.includes(whole)) n += 45; if (/^(Chip|Gadget|Build guide|Type)$/.test(e.kind)) n += 6; return n - e.title.length * .1;
}
async function search() {
	const whole = find.value.trim().toLowerCase(); if (!whole) return close();
	await load(); if (whole !== find.value.trim().toLowerCase()) return;
	const words = whole.split(/[\s.:()]+/).filter(Boolean), hits = (list || []).map(e => [score(e, words, whole), e]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 40);
	box.replaceChildren(...hits.map(([, e], i) => { const a = make("a", { href: up + e.url, id: "hit" + i }, make("em", { textContent: e.kind }), e.title, make("small", { textContent: e.old.includes(whole) && e.last !== whole ? `${find.value.trim()} in Expression 2. ${e.about}` : e.about })); a.setAttribute("role", "option"); a.onclick = () => { close(); drawer(false); }; return a; }));
	if (!hits.length) box.append(make("div", { className: "none", textContent: list ? `Nothing found for "${find.value}". Try another word.` : "Search couldn't load. Check your connection and try again." }));
	box.hidden = false; tree.hidden = true; find.setAttribute("aria-expanded", "true"); at = 0; mark(); box.scrollTop = 0;
}
function mark() { [...box.children].forEach((a, i) => a.setAttribute("aria-selected", i === at)); find.setAttribute("aria-activedescendant", "hit" + at); box.children[at]?.scrollIntoView({ block: "nearest" }); }
function close() { box.hidden = true; tree.hidden = false; find.setAttribute("aria-expanded", "false"); }
find.oninput = search; find.onfocus = () => { load(); if (find.value) search(); };
find.onkeydown = e => {
	if (e.key === "Escape") { find.value = ""; close(); find.blur(); }
	if (box.hidden) return;
	if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = box.children.length; at = (at + (e.key === "ArrowDown" ? 1 : n - 1)) % n; mark(); }
	if (e.key === "Enter") { e.preventDefault(); box.children[at]?.click(); }
};
document.addEventListener("keydown", e => { if (e.key === "/" && !e.ctrlKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); if (getComputedStyle(menu).display !== "none") drawer(true); find.focus(); find.select(); } });
