/*
 * Hero "Wireframe to Live": a copy of the hero, restyled as a wireframe, shows through a
 * lens that follows the pointer. It opens as a full wireframe and then "goes live".
 * Without this script the hero is simply the live page.
 */
const hero = document.getElementById("hero");
if (hero) init();

function init() {
	const live = hero.querySelector(".hero-live");
	const ring = hero.querySelector(".ring");
	const hint = hero.querySelector(".hint");
	const nav = document.querySelector(".nav");
	const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const touch = matchMedia("(hover: none)").matches;
	const toggle = live.querySelector(".toggle");
	toggle.hidden = false;
	hint.hidden = false;
	if (touch) hint.textContent = "drag to see the wireframe";

	// the wireframe is the same markup, so the two layers always line up
	const wire = live.cloneNode(true);
	wire.classList.replace("hero-live", "hero-wire");
	wire.setAttribute("aria-hidden", "true");
	wire.inert = true;
	const photo = wire.querySelector(".me");
	photo.src = "/assets/images/hero/sam-wire.webp";
	photo.alt = "";
	photo.removeAttribute("fetchpriority");
	// only one real <h1> on the page
	const title = wire.querySelector(".hero-title");
	const stand = document.createElement("div");
	stand.className = title.className;
	stand.append(...title.childNodes);
	title.replaceWith(stand);
	hero.insertBefore(wire, ring);
	const toggles = [toggle, wire.querySelector(".toggle")];

	const now = { x: hero.clientWidth * 0.5, y: hero.clientHeight * 0.4, r: 0, px: 0, py: 0 };
	const goal = { ...now };
	const full = () => Math.hypot(hero.clientWidth, hero.clientHeight) * 1.1;
	const lens = () => Math.min(190, hero.clientWidth * 0.28);
	let pinned = false;
	let intro = 0;
	let lastMove = 0;
	let visible = true;
	let frameId = 0;

	function point(e) {
		const b = hero.getBoundingClientRect();
		goal.x = e.clientX - b.left;
		goal.y = e.clientY - b.top;
		goal.px = (goal.x / b.width) * 2 - 1;
		goal.py = (goal.y / b.height) * 2 - 1;
		// step aside over links and buttons so the lens never covers what is being clicked
		goal.r = e.target.closest("a, button") ? 0 : lens();
		lastMove = performance.now();
	}
	hero.addEventListener("pointermove", point);
	hero.addEventListener("pointerdown", point);
	hero.addEventListener("pointerleave", () => { goal.r = 0; goal.px = goal.py = 0; });

	toggle.addEventListener("click", () => {
		pinned = !pinned;
		toggles.forEach((t) => t.setAttribute("aria-pressed", String(pinned)));
	});

	function frame(t) {
		const age = intro ? t - intro : Infinity;
		if (age < 2000) {
			const k = Math.min(Math.max((age - 600) / 1400, 0), 1);
			now.r = full() * Math.pow(1 - k, 3);
			now.x = hero.clientWidth * 0.5;
			now.y = hero.clientHeight * 0.4;
		} else {
			// on touch screens the lens drifts by itself until it is dragged
			if (touch && !still && t - lastMove > 2500) {
				goal.x = hero.clientWidth * (0.5 + Math.sin(t / 1900) * 0.2);
				goal.y = hero.clientHeight * (0.36 + Math.sin(t / 1300) * 0.1);
				goal.r = lens() * 0.8;
			}
			const ease = still ? 1 : 0.16;
			for (const key of ["x", "y", "px", "py"]) now[key] += (goal[key] - now[key]) * ease;
			now.r += ((pinned ? full() : goal.r) - now.r) * (still ? 1 : 0.12);
		}
		const r = Math.max(now.r, 0);
		hero.style.setProperty("--x", now.x + "px");
		hero.style.setProperty("--y", now.y + "px");
		hero.style.setProperty("--r", r + "px");
		if (!still) {
			hero.style.setProperty("--px", now.px.toFixed(3));
			hero.style.setProperty("--py", now.py.toFixed(3));
		}
		ring.style.display = r > 2 && r < full() * 0.8 ? "block" : "none";
		// the fixed nav turns light while the wireframe covers it
		if (nav) nav.classList.toggle("over-wire", r > full() * 0.6 && window.scrollY < 60);
		frameId = visible ? requestAnimationFrame(frame) : 0;
	}

	// stop animating once the hero has scrolled away
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		if (!visible && nav) nav.classList.remove("over-wire");
		if (visible && !frameId) frameId = requestAnimationFrame(frame);
	}).observe(hero);

	document.fonts.ready.then(() => {
		// the intro only plays when the page opens at the top
		if (!still && window.scrollY < 60) intro = performance.now();
		if (!frameId) frameId = requestAnimationFrame(frame);
	});
}
