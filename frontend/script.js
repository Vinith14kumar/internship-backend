/**
 * InternHub – Internship Finder
 * Vanilla JavaScript for filtering, searching, sorting, modals, and mobile menu.
 * Note: All internship listings below are sample demo opportunities.
 */

let DEMO_INTERNSHIPS = [];

function mapApiInternship(item) {
  const words = (item.domain || item.title || "IN").split(/\s+/);
  const logo = words.slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "IN";
  const durationMonths = item.duration_weeks ? Math.max(1, Math.round(item.duration_weeks / 4)) : 1;
  const durationLabel = item.duration_weeks ? `${item.duration_weeks} Weeks` : "Flexible";
  return {
    id: item.id,
    title: item.title,
    company: item.location ? `${item.domain} • ${item.location}` : item.domain,
    logo,
    category: item.domain,
    skills: Array.isArray(item.skills) ? item.skills : [],
    durationMonths,
    durationLabel,
    location: item.mode === "On-site" ? "Onsite" : item.mode,
    stipend: item.applications_open ? "Open" : "Closed",
    applications_open: Boolean(item.applications_open),
    featured: ["INT-001", "INT-101", "INT-102"].includes(item.id),
    description: `${item.domain} internship (${item.mode})${item.openings ? ` with ${item.openings} opening(s)` : ""}.`,
  };
}

async function loadInternshipsFromApi() {
  try {
    const res = await fetch("/api/internships?limit=50");
    const payload = await res.json();
    if (!res.ok || payload.status !== "success") {
      throw new Error(payload.errors?.[0]?.message || "Failed to load internships.");
    }
    DEMO_INTERNSHIPS = (payload.data || []).map(mapApiInternship);
    renderFeatured();
    renderInternships();
  } catch (err) {
    showToast(err.message || "Unable to load internships from API.");
  }
}

const _UNUSED_SAMPLE = [
  {
    id: 1,
    title: "Frontend Development Intern",
    company: "PixelCraft Studio (Demo)",
    logo: "PC",
    category: "Frontend Development",
    skills: ["HTML5", "CSS3", "JavaScript", "Responsive UI"],
    durationMonths: 3,
    durationLabel: "3 Months",
    location: "Remote",
    stipend: "Paid",
    featured: true,
    description: "Build accessible, responsive web interfaces and reusable UI components in a collaborative demo engineering environment."
  },
  {
    id: 2,
    title: "Backend Node.js Intern",
    company: "CloudScale Labs (Demo)",
    logo: "CS",
    category: "Backend Development",
    skills: ["Node.js", "Express", "REST APIs", "PostgreSQL"],
    durationMonths: 4,
    durationLabel: "4 Months",
    location: "Hybrid",
    stipend: "Paid",
    featured: true,
    description: "Design and test RESTful APIs, manage database schemas, and optimize server-side performance for demo web applications."
  },
  {
    id: 3,
    title: "Full Stack Web Intern",
    company: "NexaTech Solutions (Demo)",
    logo: "NT",
    category: "Full Stack Development",
    skills: ["JavaScript", "React", "Node.js", "MongoDB"],
    durationMonths: 6,
    durationLabel: "6 Months",
    location: "Remote",
    stipend: "Paid",
    featured: true,
    description: "Work across both frontend and backend layers to ship end-to-end features, write unit tests, and participate in code reviews."
  },
  {
    id: 4,
    title: "Python Automation Intern",
    company: "DataFlow Systems (Demo)",
    logo: "DF",
    category: "Python Development",
    skills: ["Python", "Django", "SQL", "Scripting"],
    durationMonths: 3,
    durationLabel: "3 Months",
    location: "Onsite",
    stipend: "Paid",
    featured: false,
    description: "Develop Python scripts and Django backend modules to automate data processing workflows and internal reporting."
  },
  {
    id: 5,
    title: "Java Spring Boot Intern",
    company: "CoreBridge Tech (Demo)",
    logo: "CB",
    category: "Java Development",
    skills: ["Java", "Spring Boot", "OOP", "MySQL"],
    durationMonths: 5,
    durationLabel: "5 Months",
    location: "Hybrid",
    stipend: "Paid",
    featured: false,
    description: "Assist in building microservices using Java and Spring Boot while learning enterprise-grade software architecture."
  },
  {
    id: 6,
    title: "UI/UX Design Intern",
    company: "StudioVibe Digital (Demo)",
    logo: "SV",
    category: "UI/UX Design",
    skills: ["Figma", "Wireframing", "Prototyping", "User Research"],
    durationMonths: 2,
    durationLabel: "2 Months",
    location: "Remote",
    stipend: "Unpaid",
    featured: false,
    description: "Create user flows, interactive Figma prototypes, and clean design systems for mobile and web products."
  },
  {
    id: 7,
    title: "Data Science & Analytics Intern",
    company: "InsightGrid AI (Demo)",
    logo: "IG",
    category: "Data Science",
    skills: ["Python", "Pandas", "SQL", "Data Visualization"],
    durationMonths: 4,
    durationLabel: "4 Months",
    location: "Remote",
    stipend: "Paid",
    featured: false,
    description: "Clean datasets, perform exploratory data analysis, and build visual dashboards to uncover actionable trends."
  },
  {
    id: 8,
    title: "Artificial Intelligence Intern",
    company: "NeuralSpark Labs (Demo)",
    logo: "NS",
    category: "Artificial Intelligence",
    skills: ["Python", "Machine Learning", "NLP", "PyTorch"],
    durationMonths: 6,
    durationLabel: "6 Months",
    location: "Hybrid",
    stipend: "Paid",
    featured: false,
    description: "Experiment with machine learning models, natural language processing pipelines, and model evaluation metrics."
  },
  {
    id: 9,
    title: "Junior Frontend & CSS Intern",
    company: "WebWave Agency (Demo)",
    logo: "WW",
    category: "Frontend Development",
    skills: ["HTML5", "CSS3", "Flexbox", "Grid"],
    durationMonths: 2,
    durationLabel: "2 Months",
    location: "Remote",
    stipend: "Unpaid",
    featured: false,
    description: "Convert modern design mockups into pixel-accurate, mobile-friendly landing pages using semantic HTML and CSS."
  },
  {
    id: 10,
    title: "Python & Flask API Intern",
    company: "PyCloud Innovations (Demo)",
    logo: "PC",
    category: "Python Development",
    skills: ["Python", "Flask", "REST APIs", "Git"],
    durationMonths: 3,
    durationLabel: "3 Months",
    location: "Onsite",
    stipend: "Paid",
    featured: false,
    description: "Build lightweight Flask microservices, integrate third-party APIs, and maintain clean API documentation."
  },
  {
    id: 11,
    title: "Java Backend & Testing Intern",
    company: "FinEdge Systems (Demo)",
    logo: "FE",
    category: "Java Development",
    skills: ["Java", "JUnit", "Maven", "REST"],
    durationMonths: 4,
    durationLabel: "4 Months",
    location: "Onsite",
    stipend: "Unpaid",
    featured: false,
    description: "Write automated JUnit test suites and assist senior engineers with backend bug fixes and performance tuning."
  },
  {
    id: 12,
    title: "Full Stack JavaScript Intern",
    company: "LaunchPad Hub (Demo)",
    logo: "LP",
    category: "Full Stack Development",
    skills: ["JavaScript", "HTML5", "CSS3", "Express"],
    durationMonths: 3,
    durationLabel: "3 Months",
    location: "Remote",
    stipend: "Paid",
    featured: false,
    description: "Collaborate on a fast-paced demo web platform, building interactive frontend views and RESTful backend routes."
  }
];

// DOM Elements
const featuredGrid = document.getElementById("featuredGrid");
const internshipsGrid = document.getElementById("internshipsGrid");
const resultsCount = document.getElementById("resultsCount");
const noResultsMessage = document.getElementById("noResultsMessage");

const heroSearchForm = document.getElementById("heroSearchForm");
const heroSearchInput = document.getElementById("heroSearchInput");
const filterSearchInput = document.getElementById("filterSearchInput");
const categoryFilter = document.getElementById("categoryFilter");
const locationFilter = document.getElementById("locationFilter");
const stipendFilter = document.getElementById("stipendFilter");
const sortDuration = document.getElementById("sortDuration");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const noResultsResetBtn = document.getElementById("noResultsResetBtn");
const categoryCards = document.querySelectorAll(".category-card");

// Modal & Toast Elements
const detailsModal = document.getElementById("detailsModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const modalCancelBtn = document.getElementById("modalCancelBtn");
const modalApplyBtn = document.getElementById("modalApplyBtn");
const demoToast = document.getElementById("demoToast");

// Mobile Menu Elements
const hamburgerBtn = document.getElementById("hamburgerBtn");
const navLinks = document.getElementById("navLinks");

// Contact Form Elements
const contactForm = document.getElementById("contactForm");
const contactStatus = document.getElementById("contactStatus");

let activeModalInternship = null;
let toastTimeout = null;

/**
 * Create HTML markup for a single internship card.
 */
function createInternshipCard(item) {
  const card = document.createElement("article");
  card.className = "internship-card";

  const stipendClass = item.stipend === "Paid" ? "badge-paid" : "badge-unpaid";
  const skillsHtml = item.skills
    .map((skill) => `<span class="skill-tag">${skill}</span>`)
    .join("");

  card.innerHTML = `
    <div>
      <div class="card-top">
        <div class="company-info">
          <div class="company-logo" aria-hidden="true">${item.logo}</div>
          <div>
            <h3 class="card-title">${item.title}</h3>
            <p class="company-name">${item.company}</p>
          </div>
        </div>
        <span class="demo-pill">Demo</span>
      </div>

      <div class="card-meta" style="margin-top: 1rem;">
        <span class="meta-badge">${item.durationLabel}</span>
        <span class="meta-badge">${item.location}</span>
        <span class="meta-badge ${stipendClass}">${item.stipend}</span>
      </div>

      <div class="skills-list" style="margin-top: 0.9rem;">
        ${skillsHtml}
      </div>
    </div>

    <div class="card-actions">
      <button type="button" class="btn btn-secondary btn-details" data-id="${item.id}">Details</button>
      <button type="button" class="btn btn-primary btn-apply" data-id="${item.id}">Apply Now</button>
    </div>
  `;

  return card;
}

/**
 * Render Featured Internships (top 3 featured items).
 */
function renderFeatured() {
  const featured = DEMO_INTERNSHIPS.filter((item) => item.featured);
  const fragment = document.createDocumentFragment();
  featured.forEach((item) => {
    fragment.appendChild(createInternshipCard(item));
  });
  featuredGrid.replaceChildren(fragment);
}

/**
 * Filter, sort, and render the main internship listings.
 */
function renderInternships() {
  const searchTerm = filterSearchInput.value.trim().toLowerCase();
  const selectedCategory = categoryFilter.value;
  const selectedLocation = locationFilter.value;
  const selectedStipend = stipendFilter.value;
  const sortOrder = sortDuration.value;

  let filtered = DEMO_INTERNSHIPS.filter((item) => {
    const matchesSearch =
      !searchTerm ||
      item.title.toLowerCase().includes(searchTerm) ||
      item.company.toLowerCase().includes(searchTerm) ||
      item.skills.some((skill) => skill.toLowerCase().includes(searchTerm));

    const matchesCategory =
      selectedCategory === "all" || item.category === selectedCategory;

    const matchesLocation =
      selectedLocation === "all" || item.location === selectedLocation;

    const matchesStipend =
      selectedStipend === "all" || item.stipend === selectedStipend;

    return matchesSearch && matchesCategory && matchesLocation && matchesStipend;
  });

  // Sort by duration
  if (sortOrder === "asc") {
    filtered.sort((a, b) => a.durationMonths - b.durationMonths);
  } else if (sortOrder === "desc") {
    filtered.sort((a, b) => b.durationMonths - a.durationMonths);
  }

  if (filtered.length === 0) {
    internshipsGrid.replaceChildren();
    noResultsMessage.classList.remove("hidden");
    resultsCount.textContent = "Showing 0 demo internships";
  } else {
    noResultsMessage.classList.add("hidden");
    resultsCount.textContent = `Showing ${filtered.length} demo internship${filtered.length === 1 ? "" : "s"}`;
    const fragment = document.createDocumentFragment();
    filtered.forEach((item) => {
      fragment.appendChild(createInternshipCard(item));
    });
    internshipsGrid.replaceChildren(fragment);
  }
}

/**
 * Show a temporary toast notification for demo actions.
 */
function showToast(message) {
  demoToast.textContent = message;
  demoToast.classList.remove("hidden");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    demoToast.classList.add("hidden");
  }, 3500);
}

/**
 * Open the Internship Details Modal.
 */
function openDetailsModal(id) {
  const item = DEMO_INTERNSHIPS.find((entry) => String(entry.id) === String(id));
  if (!item) return;

  activeModalInternship = item;
  document.getElementById("modalLogo").textContent = item.logo;
  document.getElementById("modalTitle").textContent = item.title;
  document.getElementById("modalCompany").textContent = item.company;
  document.getElementById("modalDescription").textContent = item.description;

  const stipendClass = item.applications_open ? "badge-paid" : "badge-unpaid";
  document.getElementById("modalMeta").innerHTML = `
    <span class="meta-badge">${item.id}</span>
    <span class="meta-badge">${item.category}</span>
    <span class="meta-badge">${item.durationLabel}</span>
    <span class="meta-badge">${item.location}</span>
    <span class="meta-badge ${stipendClass}">${item.applications_open ? "Open" : "Closed"}</span>
  `;

  document.getElementById("modalSkills").innerHTML = item.skills.length
    ? item.skills.map((skill) => `<span class="skill-tag">${skill}</span>`).join("")
    : `<span class="skill-tag">General</span>`;

  const form = document.getElementById("modalApplyForm");
  const feedback = document.getElementById("modalApplyFeedback");
  const submitBtn = document.getElementById("modalApplyBtn");
  if (form && feedback && submitBtn) {
    form.reset();
    feedback.textContent = item.applications_open ? "" : "Applications are currently closed for this internship.";
    feedback.style.color = item.applications_open ? "#166534" : "#b91c1c";
    form.style.display = item.applications_open ? "grid" : "none";
    submitBtn.disabled = !item.applications_open;
  }

  detailsModal.classList.remove("hidden");
}

function closeDetailsModal() {
  detailsModal.classList.add("hidden");
  activeModalInternship = null;
}

/**
 * Reset all filters to default state.
 */
function resetAllFilters() {
  heroSearchInput.value = "";
  filterSearchInput.value = "";
  categoryFilter.value = "all";
  locationFilter.value = "all";
  stipendFilter.value = "all";
  sortDuration.value = "default";
  categoryCards.forEach((card) => card.classList.remove("active"));
  renderInternships();
}

// =========================================================
// EVENT LISTENERS
// =========================================================

// Hero Search Form
heroSearchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  filterSearchInput.value = heroSearchInput.value;
  renderInternships();
  document.getElementById("internships").scrollIntoView({ behavior: "smooth" });
});

// Live Filter Inputs
filterSearchInput.addEventListener("input", renderInternships);
categoryFilter.addEventListener("change", () => {
  categoryCards.forEach((card) => {
    card.classList.toggle("active", card.dataset.category === categoryFilter.value);
  });
  renderInternships();
});
locationFilter.addEventListener("change", renderInternships);
stipendFilter.addEventListener("change", renderInternships);
sortDuration.addEventListener("change", renderInternships);

// Reset Buttons
resetFiltersBtn.addEventListener("click", resetAllFilters);
noResultsResetBtn.addEventListener("click", resetAllFilters);

// Category Cards Click
categoryCards.forEach((card) => {
  card.addEventListener("click", () => {
    const selected = card.dataset.category;
    categoryFilter.value = selected;
    categoryCards.forEach((c) => c.classList.remove("active"));
    card.classList.add("active");
    renderInternships();
    document.getElementById("internships").scrollIntoView({ behavior: "smooth" });
  });
});

// Event Delegation for Details & Apply Buttons
document.addEventListener("click", (e) => {
  const detailsBtn = e.target.closest(".btn-details");
  if (detailsBtn) {
    openDetailsModal(detailsBtn.dataset.id);
    return;
  }

  const applyBtn = e.target.closest(".btn-apply");
  if (applyBtn) {
    openDetailsModal(applyBtn.dataset.id);
  }
});

// Modal Controls
closeModalBtn.addEventListener("click", closeDetailsModal);
modalCancelBtn.addEventListener("click", closeDetailsModal);
detailsModal.addEventListener("click", (e) => {
  if (e.target === detailsModal) closeDetailsModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !detailsModal.classList.contains("hidden")) {
    closeDetailsModal();
  }
});
const modalApplyForm = document.getElementById("modalApplyForm");
if (modalApplyForm) {
  modalApplyForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!activeModalInternship) return;

    const name = document.getElementById("applyNameInput").value.trim();
    const email = document.getElementById("applyEmailInput").value.trim();
    const feedback = document.getElementById("modalApplyFeedback");
    const submitBtn = document.getElementById("modalApplyBtn");

    submitBtn.disabled = true;
    feedback.textContent = "Submitting application...";
    feedback.style.color = "#1e40af";

    try {
      const res = await fetch(`/api/internships/${encodeURIComponent(activeModalInternship.id)}/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicant_name: name, applicant_email: email }),
      });
      const payload = await res.json();
      if (!res.ok || payload.status !== "success") {
        const msg = payload.errors?.map((err) => err.message).join(" ") || "Application failed.";
        feedback.textContent = msg;
        feedback.style.color = "#b91c1c";
        return;
      }
      feedback.textContent = `Application submitted for ${activeModalInternship.title}!`;
      feedback.style.color = "#166534";
      modalApplyForm.reset();
      showToast(`Application submitted for "${activeModalInternship.title}".`);
    } catch {
      feedback.textContent = "Network error while submitting application.";
      feedback.style.color = "#b91c1c";
    } finally {
      submitBtn.disabled = !activeModalInternship.applications_open;
    }
  });
}

// Mobile Hamburger Menu
hamburgerBtn.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
});

// Close mobile menu when a nav link is clicked
navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    hamburgerBtn.setAttribute("aria-expanded", "false");
  });
});

// Contact Form Demo Submission
contactForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("contactName").value.trim();
  contactStatus.textContent = `Thank you, ${name || "Student"}! Your demo message has been received.`;
  contactForm.reset();
});

// Initialize Page
loadInternshipsFromApi();
