document.documentElement.classList.remove('no-js');

/* ---------- Cabeçalho ao fazer scroll ---------- */
const header = document.querySelector('.site-header');
const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 24);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

/* ---------- Menu em ecrã inteiro ---------- */
const menu = document.querySelector('#menu-principal');
const openButton = document.querySelector('.menu-toggle');
const closeButton = document.querySelector('.menu-close');

function setMenu(open, moveFocus = true) {
	if (!menu || !openButton) return;
	menu.classList.toggle('is-open', open);
	menu.setAttribute('aria-hidden', String(!open));
	openButton.setAttribute('aria-expanded', String(open));
	document.body.classList.toggle('menu-open', open);
	menu.querySelectorAll('a, button').forEach((el) => {
		el.tabIndex = open ? 0 : -1;
	});
	if (!moveFocus) return;
	if (open) closeButton?.focus();
	else openButton.focus({ preventScroll: true });
}

setMenu(false, false);
openButton?.addEventListener('click', () => setMenu(true));
closeButton?.addEventListener('click', () => setMenu(false));
menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (event) => {
	if (event.key === 'Escape' && menu?.classList.contains('is-open')) setMenu(false);
});

/* ---------- Revelar ao entrar no ecrã ---------- */
const revealItems = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window) {
	const observer = new IntersectionObserver((entries) => {
		entries.forEach((entry) => {
			if (entry.isIntersecting) {
				entry.target.classList.add('is-visible');
				observer.unobserve(entry.target);
			}
		});
	}, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
	revealItems.forEach((item) => observer.observe(item));
} else {
	revealItems.forEach((item) => item.classList.add('is-visible'));
}

/* ---------- Ano atual ---------- */
const year = document.querySelector('#current-year');
if (year) year.textContent = String(new Date().getFullYear());

/* ---------- Esfera ondulada de tecnologias ---------- */
const sphere = document.querySelector('#tech-sphere');
if (sphere) {
	const golden = Math.PI * (3 - Math.sqrt(5));
	// Pontos distribuídos uniformemente numa esfera (espiral de Fibonacci)
	const fibonacci = (n, offset = 0) => Array.from({ length: n }, (_, i) => {
		const y = 1 - ((i + 0.5) / n) * 2;
		const r = Math.sqrt(1 - y * y);
		const theta = golden * i + offset;
		return { x: Math.cos(theta) * r, y, z: Math.sin(theta) * r, phase: i * 0.9 };
	});

	// Pontos pequenos que desenham a superfície da esfera
	const DOTS = 90;
	const fragment = document.createDocumentFragment();
	for (let i = 0; i < DOTS; i++) {
		const dot = document.createElement('span');
		dot.className = 'sphere-dot';
		fragment.appendChild(dot);
	}
	sphere.prepend(fragment);

	const orbs = [...sphere.querySelectorAll('.orb, .sphere-dot')];
	const points = [
		...fibonacci(DOTS, 0.7).map((p) => ({ ...p, dot: true })),
		...fibonacci(orbs.length - DOTS),
	];

	const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	let angleY = 0;
	let angleX = 0.35;
	let targetTiltX = 0;
	let targetTiltY = 0;
	let tiltX = 0;
	let tiltY = 0;
	let running = false;
	let last = 0;

	function render(time) {
		const radius = sphere.clientWidth * 0.36;
		const t = time / 1000;
		const cosY = Math.cos(angleY), sinY = Math.sin(angleY);
		const ax = angleX + tiltX;
		const cosX = Math.cos(ax), sinX = Math.sin(ax);

		points.forEach((p, i) => {
			// Ondulação: cada símbolo "respira" para dentro e para fora em tempos diferentes
			const wave = 1 + 0.12 * Math.sin(t * 1.6 + p.phase) + 0.05 * Math.sin(t * 2.7 + p.y * 4);
			let x = p.x * wave, y = p.y * wave, z = p.z * wave;
			// Rotação em Y
			let x1 = x * cosY - z * sinY;
			let z1 = x * sinY + z * cosY;
			// Rotação em X
			let y1 = y * cosX - z1 * sinX;
			let z2 = y * sinX + z1 * cosX;

			const depth = (z2 + 1.2) / 2.4; // 0 (atrás) a 1 (frente)
			const scale = 0.55 + depth * 0.65;
			const el = orbs[i];
			if (p.dot) {
				el.style.transform = `translate(-50%, -50%) translate3d(${(x1 * radius).toFixed(1)}px, ${(y1 * radius).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
				el.style.opacity = (0.08 + depth * 0.6).toFixed(3);
				return;
			}
			el.style.transform = `translate(-50%, -50%) translate3d(${(x1 * radius).toFixed(1)}px, ${(y1 * radius).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
			el.style.opacity = (0.25 + depth * 0.75).toFixed(3);
			el.style.zIndex = String(Math.round(depth * 100));
			el.style.filter = depth < 0.4 ? `blur(${((0.4 - depth) * 4).toFixed(1)}px)` : 'none';
		});
	}

	function loop(time) {
		if (!running) return;
		const dt = Math.min((time - last) / 1000, 0.05);
		last = time;
		angleY += dt * (0.35 + targetTiltY * 0.8);
		tiltX += (targetTiltX - tiltX) * 0.05;
		tiltY += (targetTiltY - tiltY) * 0.05;
		render(time);
		requestAnimationFrame(loop);
	}

	const wrap = sphere.parentElement;
	wrap.addEventListener('pointermove', (event) => {
		const rect = wrap.getBoundingClientRect();
		targetTiltY = ((event.clientX - rect.left) / rect.width - 0.5);
		targetTiltX = -((event.clientY - rect.top) / rect.height - 0.5) * 0.8;
	});
	wrap.addEventListener('pointerleave', () => { targetTiltX = 0; targetTiltY = 0; });

	render(0);
	if (!reduceMotion) {
		// Só anima quando a esfera está visível no ecrã
		new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting && !running) {
				running = true;
				last = performance.now();
				requestAnimationFrame(loop);
			} else if (!entry.isIntersecting) {
				running = false;
			}
		}).observe(sphere);
	}
	window.addEventListener('resize', () => render(performance.now()));
}
