// Search, filters, the menu, the theme and copy buttons.
const $ = (q, on = document) => on.querySelector(q), $$ = (q, on = document) => [...on.querySelectorAll(q)];

// theme
const root = document.documentElement, theme = $("#theme");
const light = () => root.dataset.theme === "light";
const name = () => { theme.textContent = light() ? "Dark" : "Light"; theme.setAttribute("aria-label", `Switch to ${light() ? "dark" : "light"} colours`); };
theme.onclick = () => { root.dataset.theme = light() ? "dark" : "light"; try { localStorage.setItem("theme", root.dataset.theme); } catch { } name(); };
name();

// menu on small screens
const menu = $("#menu"), side = $("#side");
menu.onclick = () => { const open = side.classList.toggle("open"); menu.setAttribute("aria-expanded", open); menu.textContent = open ? "Close" : "Menu"; };
const here = $("[aria-current]", side); if (here) side.scrollTop = here.offsetTop - side.clientHeight / 2;

// copy
$$(".copy").forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText($("code", b.parentNode).textContent); b.textContent = "Copied"; } catch { b.textContent = "Couldn't copy"; } setTimeout(() => b.textContent = "Copy", 1500); });

// filter boxes
const filter = $(".filter");
if (filter) {
	const all = $$("main [data-find]"), none = Object.assign(document.createElement("p"), { textContent: "Nothing matches. Try another word.", hidden: true }); filter.after(none);
	filter.oninput = () => {
		const words = filter.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
		for (const x of all) { x.hidden = !words.every(w => x.dataset.find.includes(w)); if (!x.hidden) n++; if (x.classList.contains("fam")) x.style.display = x.hidden ? "none" : ""; }
		$$("main section").forEach(s => s.hidden = !$$("[data-find]", s).some(x => !x.hidden)); none.hidden = n > 0;
	};
}

// search
const find = $("#find"), found = $("#found"); let list, at = 0, asked;
const load = () => asked ??= fetch("search.json").then(r => r.json()).then(x => list = x.map(e => [...e, e[0].toLowerCase(), e[3].toLowerCase()])).catch(() => { asked = null; });
function score(e, words, whole) {
	let n = 0;
	for (const w of words) { const i = e[4].indexOf(w); if (i === 0) n += 40; else if (i > 0) n += /[\s.&]/.test(e[4][i - 1]) ? 28 : 14; else if (e[5].includes(w)) n += 5; else return 0; }
	if (e[4] === whole || e[4].split(".").pop() === whole) n += 60; if (e[2] === "Chip" || e[2] === "Gadget" || e[2] === "Build guide") n += 6; return n - e[4].length * .1;
}
async function search() {
	const whole = find.value.trim().toLowerCase(); if (!whole) return close();
	await load(); if (whole !== find.value.trim().toLowerCase()) return;
	const words = whole.split(/\s+/), hits = (list || []).map(e => [score(e, words, whole), e]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 30);
	found.replaceChildren(...hits.map(([, e], i) => { const a = document.createElement("a"), k = document.createElement("em"), s = document.createElement("small"); a.href = e[1]; a.id = "hit" + i; a.setAttribute("role", "option"); k.textContent = e[2]; s.textContent = e[3]; a.append(k, e[0], s); a.onclick = () => close(); return a; }));
	if (!hits.length) { const p = document.createElement("div"); p.className = "none"; p.textContent = list ? `Nothing found for "${find.value}". Try another word.` : "Search couldn't load. Check your connection and try again."; found.append(p); }
	found.hidden = false; find.setAttribute("aria-expanded", "true"); at = 0; mark();
}
function mark() { [...found.children].forEach((a, i) => a.setAttribute("aria-selected", i === at)); find.setAttribute("aria-activedescendant", "hit" + at); found.children[at]?.scrollIntoView({ block: "nearest" }); }
function close() { found.hidden = true; find.setAttribute("aria-expanded", "false"); }
find.oninput = search; find.onfocus = () => { load(); if (find.value) search(); };
find.onkeydown = e => {
	if (e.key === "Escape") { close(); find.blur(); }
	if (found.hidden) return;
	if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = found.children.length; at = (at + (e.key === "ArrowDown" ? 1 : n - 1)) % n; mark(); }
	if (e.key === "Enter") { e.preventDefault(); found.children[at]?.click(); }
};
document.addEventListener("keydown", e => { if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); find.focus(); find.select(); } });
document.addEventListener("click", e => { if (!e.target.closest(".find")) close(); });
