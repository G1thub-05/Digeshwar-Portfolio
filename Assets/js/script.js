const githubUsername = "G1thub-05";
const repoGrid = document.getElementById("github-repositories");

const heroImage = document.querySelector(".hero-photo[data-fallback]");
heroImage?.addEventListener("error", () => {
	const fallback = heroImage.dataset.fallback;
	if (fallback && heroImage.src !== fallback) {
		heroImage.src = fallback;
		heroImage.dataset.fallback = "";
	}
});

function renderRepositories(repositories) {
	if (!repoGrid) return;
	if (!repositories?.length) {
		repoGrid.innerHTML =
			'<p class="repository-loading">No public projects to show yet. <a href="https://github.com/G1thub-05?tab=repositories" target="_blank" rel="noopener noreferrer">Browse GitHub ↗</a></p>';
		return;
	}
	const makeCard = (repo) => {
		const card = document.createElement("a");
		card.className = "repository-card";
		card.href = repo.html_url;
		card.target = "_blank";
		card.rel = "noopener noreferrer";
		card.setAttribute("aria-label", `Open ${repo.name} on GitHub`);
		const top = document.createElement("div");
		top.className = "repository-card-top";
		const icon = document.createElement("i");
		icon.className = "fa-regular fa-folder-open";
		icon.setAttribute("aria-hidden", "true");
		const title = document.createElement("span");
		title.className = "repository-title";
		title.textContent = repo.name;
		const openIcon = document.createElement("span");
		openIcon.className = "repository-open-link";
		openIcon.setAttribute("aria-hidden", "true");
		openIcon.innerHTML =
			'<i class="fa-solid fa-arrow-up-right-from-square"></i>';
		top.append(icon, title, openIcon);
		const description = document.createElement("p");
		description.textContent =
			repo.description || "A public project from my GitHub profile.";
		const meta = document.createElement("div");
		meta.className = "repository-meta";
		if (repo.language) {
			const language = document.createElement("span");
			language.className = "repository-language";
			language.textContent = repo.language;
			meta.append(language);
		}
		const stars = document.createElement("span");
		stars.innerHTML = '<i class="fa-regular fa-star" aria-hidden="true"></i> ';
		stars.append(document.createTextNode(String(repo.stargazers_count || 0)));
		meta.append(stars);
		const updated = document.createElement("span");
		updated.textContent = `Updated ${new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric" }).format(new Date(repo.pushed_at || repo.updated_at))}`;
		meta.append(updated);
		card.append(top, description, meta);
		return card;
	};
	const lanes = [
		repositories.filter((_, index) => index % 2 === 0),
		repositories.filter((_, index) => index % 2 === 1),
	];
	repoGrid.classList.add("repository-marquee");
	repoGrid.replaceChildren();
	lanes.forEach((laneRepos, laneIndex) => {
		if (!laneRepos.length) return;
		const row = document.createElement("div");
		row.className = `repository-row ${laneIndex === 0 ? "repository-row-left" : "repository-row-right"}`;
		const track = document.createElement("div");
		track.className = "repository-track";
		track.style.setProperty(
			"--repository-scroll-duration",
			`${Math.max(18, laneRepos.length * 4)}s`,
		);
		const originalSet = document.createElement("div");
		originalSet.className = "repository-set";
		laneRepos.forEach((repo) => originalSet.append(makeCard(repo)));
		const duplicateSet = originalSet.cloneNode(true);
		duplicateSet.classList.add("repository-set-duplicate");
		track.append(originalSet, duplicateSet);
		row.append(track);
		repoGrid.append(row);
	});
}

async function loadGithubContributions() {
	const grid = document.getElementById("github-contribution-grid");
	const months = document.getElementById("github-contribution-months");
	if (!grid || !months) return;
	const year = new Date().getFullYear();
	const dailyCounts = new Map();
	try {
		const response = await fetch(
			`https://github-contributions-api.jogruber.de/v4/${githubUsername}?y=${year}`,
		);
		if (!response.ok) throw new Error("Contribution data unavailable");
		const data = await response.json();
		(data.contributions || []).forEach((day) => dailyCounts.set(day.date, day));
	} catch {
		grid.setAttribute(
			"aria-label",
			`GitHub contribution activity for ${year}; live data unavailable`,
		);
	}
	const monthNames = Array.from({ length: 12 }, (_, month) =>
		new Intl.DateTimeFormat("en", { month: "short" }).format(
			new Date(year, month, 1),
		),
	);
	months.replaceChildren(
		...monthNames.map((name) => {
			const label = document.createElement("span");
			label.textContent = name;
			return label;
		}),
	);
	const firstDay = new Date(year, 0, 1);
	const startOffset = firstDay.getDay();
	const daysInYear = Math.round(
		(new Date(year + 1, 0, 1) - firstDay) / 86400000,
	);
	const weekCount = Math.ceil((startOffset + daysInYear) / 7);
	grid.style.gridTemplateColumns = `repeat(${weekCount}, minmax(0, 1fr))`;
	const weeks = [];
	for (let weekIndex = 0; weekIndex < weekCount; weekIndex += 1) {
		const week = document.createElement("span");
		week.className = "contribution-week";
		for (let weekday = 0; weekday < 7; weekday += 1) {
			const dayNumber = weekIndex * 7 + weekday - startOffset + 1;
			const cell = document.createElement("span");
			cell.className = "contribution-cell";
			if (dayNumber < 1 || dayNumber > daysInYear) {
				cell.classList.add("outside-year");
			} else {
				const date = new Date(year, 0, dayNumber);
				const key = `${year}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
				const entry = dailyCounts.get(key);
				const count = Number(entry?.count || 0);
				const level = Math.max(
					0,
					Math.min(4, Number(entry?.level ?? (count ? 1 : 0))),
				);
				cell.dataset.level = String(level);
				cell.title = `${count} contributions on ${new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date)}`;
			}
			week.append(cell);
		}
		weeks.push(week);
	}
	grid.replaceChildren(...weeks);
	grid.setAttribute("aria-label", `GitHub contribution activity for ${year}`);
}

loadGithubContributions();

async function getGithubData() {
	const statsFallback = fetch("./Assets/data/github-stats.json")
		.then((response) => (response.ok ? response.json() : null))
		.catch(() => null);
	try {
		const headers = { Accept: "application/vnd.github+json" };
		const [profileResponse, reposResponse] = await Promise.all([
			fetch(`https://api.github.com/users/${githubUsername}`, { headers }),
			fetch(
				`https://api.github.com/users/${githubUsername}/repos?per_page=100&sort=updated`,
				{ headers },
			),
		]);
		if (!profileResponse.ok || !reposResponse.ok)
			throw new Error("GitHub API is temporarily unavailable");
		const [profile, repos] = await Promise.all([
			profileResponse.json(),
			reposResponse.json(),
		]);
		const publicRepos = repos.filter((repo) => !repo.fork && !repo.archived);
		const totalStars = repos.reduce(
			(total, repo) => total + repo.stargazers_count,
			0,
		);
		document.getElementById("github-repos").textContent = profile.public_repos;
		document.getElementById("github-stars").textContent = totalStars;
		document.getElementById("github-followers").textContent = profile.followers;
		document.getElementById("github-following").textContent = profile.following;
		document.getElementById("github-name").textContent =
			profile.name || "Mr. Digeshwar";
		document.getElementById("github-bio").textContent =
			profile.bio ||
			"Java Full Stack Developer | Spring Boot | REST APIs | React | MySQL | Building scalable and reliable web applications";
		if (profile.avatar_url)
			document.getElementById("github-avatar").src = profile.avatar_url;
		const fallback = await statsFallback;
		publicRepos.sort(
			(a, b) =>
				new Date(b.pushed_at || b.updated_at) -
				new Date(a.pushed_at || a.updated_at),
		);
		renderRepositories(publicRepos);
		try {
			localStorage.setItem(
				"github-repositories",
				JSON.stringify({ savedAt: Date.now(), repos: publicRepos }),
			);
		} catch {}
	} catch (error) {
		const fallback = await statsFallback;
		if (fallback) {
			const fallbackText = {
				"github-repos": fallback.repositories,
				"github-stars": fallback.stars,
				"github-followers": fallback.followers,
				"github-following": fallback.following,
				"github-name": fallback.name,
				"github-bio": fallback.bio,
			};
			Object.entries(fallbackText).forEach(([id, value]) => {
				const element = document.getElementById(id);
				if (element && value != null) element.textContent = String(value);
			});
			const avatar = document.getElementById("github-avatar");
			if (avatar && fallback.avatar) avatar.src = fallback.avatar;
		}
		try {
			const cached = JSON.parse(
				localStorage.getItem("github-repositories") || "null",
			);
			if (cached?.repos) renderRepositories(cached.repos);
		} catch {}
		if (
			repoGrid?.querySelector(".repository-loading") &&
			!repoGrid.querySelector(".repository-card")
		) {
			repoGrid.innerHTML =
				'<p class="repository-loading">Could not load projects right now. <a href="https://github.com/G1thub-05?tab=repositories" target="_blank" rel="noopener noreferrer">Browse all repositories on GitHub ↗</a></p>';
		}
	}
}

getGithubData();

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".nav-links");
menuButton.addEventListener("click", () => {
	const open = menuButton.getAttribute("aria-expanded") === "true";
	menuButton.setAttribute("aria-expanded", String(!open));
	navigation.classList.toggle("open", !open);
});
navigation.querySelectorAll("a").forEach((link) =>
	link.addEventListener("click", () => {
		navigation.classList.remove("open");
		menuButton.setAttribute("aria-expanded", "false");
	}),
);
const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

const skillIcons = {
	REACT: "react",
	JAVASCRIPT: "js",
	TYPESCRIPT: "ts",
	HTML: "html",
	CSS: "css",
	BOOTSTRAP: "bootstrap",
	TAILWIND: "tailwind",
	JAVA: "java",
	"SPRING BOOT": "spring",
	"SPRING SECURITY": "spring",
	JPA: "hibernate",
	MYSQL: "mysql",
	MONGODB: "mongodb",
	GIT: "git",
	DOCKER: "docker",
	"AWS BASICS": "aws",
	"GITHUB ACTIONS": "github",
	POSTMAN: "postman",
};
const skillGlyphs = {
	"REST APIS":
		'<svg viewBox="0 0 20 20"><path d="M7 4 2.5 10 7 16M13 4l4.5 6-4.5 6M11.5 3l-3 14"/></svg>',
	MICROSERVICES:
		'<svg viewBox="0 0 20 20"><rect x="1.5" y="2" width="7" height="6" rx="1.2"/><rect x="11.5" y="2" width="7" height="6" rx="1.2"/><rect x="6.5" y="12" width="7" height="6" rx="1.2"/><path d="M5 8v1.5h10V8M10 9.5V12"/><path d="M3.5 4.5h.01M13.5 4.5h.01M8.5 14.5h.01"/></svg>',
};
const skillIconUrls = {
	SWAGGER: "https://cdn.simpleicons.org/swagger/88A3C8",
	ORACLE:
		"https://cdn.jsdelivr.net/gh/devicons/devicon/icons/oracle/oracle-original.svg",
	"OAUTH 2.0": "https://api.iconify.design/logos/oauth.svg",
};

document.querySelectorAll(".skill-chips span").forEach((chip) => {
	const label = chip.textContent.trim();
	const icon = skillIcons[label];
	const iconUrl = skillIconUrls[label];
	if (icon || iconUrl) {
		const image = document.createElement("img");
		image.src = iconUrl || `https://skillicons.dev/icons?i=${icon}&theme=light`;
		image.alt = "";
		image.loading = "lazy";
		image.setAttribute("aria-hidden", "true");
		chip.prepend(image);
	} else if (skillGlyphs[label]) {
		const glyph = document.createElement("span");
		glyph.className = "skill-glyph";
		glyph.innerHTML = skillGlyphs[label];
		glyph.setAttribute("aria-hidden", "true");
		chip.prepend(glyph);
	}
});

const themeToggle = document.querySelector(".theme-toggle");
const themeIcon = themeToggle.querySelector("i");
const themeToggleLabel = themeToggle.querySelector(".theme-toggle-label");
const themeChoices = document.querySelectorAll("[data-theme-choice]");
const setTheme = (theme) => {
	document.documentElement.dataset.theme = theme;
	const darkMode = theme === "dark";
	themeIcon.className = `fa-solid ${darkMode ? "fa-sun" : "fa-moon"}`;
	themeToggleLabel.textContent = darkMode ? "Light mode" : "Dark mode";
	themeToggle.setAttribute(
		"aria-label",
		`Switch to ${darkMode ? "light" : "dark"} mode`,
	);
	themeToggle.title = `Switch to ${darkMode ? "light" : "dark"} mode`;
	document.querySelector('meta[name="theme-color"]').content = darkMode
		? "#0b1220"
		: "#f7f8fa";
	themeChoices.forEach((choice) => {
		choice.setAttribute(
			"aria-pressed",
			String(choice.dataset.themeChoice === theme),
		);
	});
};

let savedTheme = "light";
try {
	savedTheme = localStorage.getItem("portfolio-theme") || "light";
} catch {}
setTheme(savedTheme === "dark" ? "dark" : "light");

themeToggle.addEventListener("click", () => {
	const nextTheme =
		document.documentElement.dataset.theme === "dark" ? "light" : "dark";
	setTheme(nextTheme);
	try {
		localStorage.setItem("portfolio-theme", nextTheme);
	} catch {}
});

themeChoices.forEach((choice) => {
	choice.addEventListener("click", () => {
		const theme = choice.dataset.themeChoice;
		setTheme(theme);
		try {
			localStorage.setItem("portfolio-theme", theme);
		} catch {}
	});
});

const contactForm = document.getElementById("contact-form");
contactForm?.addEventListener("submit", (event) => {
	event.preventDefault();
	const formData = new FormData(contactForm);
	const name = String(formData.get("name") || "").trim();
	const email = String(formData.get("email") || "").trim();
	const message = String(formData.get("message") || "").trim();
	const subject = encodeURIComponent(`Portfolio message from ${name}`);
	const body = encodeURIComponent(
		`${message}\n\nFrom: ${name}\nEmail: ${email}`,
	);
	window.location.href = `mailto:Mr.Digeshwar05@gmail.com?subject=${subject}&body=${body}`;
});
