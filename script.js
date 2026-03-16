const navItems = document.querySelectorAll("[data-nav]");
const sections = [...navItems].map((item) => {
  const targetId = item.getAttribute("href");
  return document.querySelector(targetId);
});

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const activeId = `#${entry.target.id}`;

      navItems.forEach((item) => {
        item.classList.toggle("is-active", item.getAttribute("href") === activeId);
      });
    });
  },
  {
    threshold: 0.45,
  }
);

sections.forEach((section) => {
  if (section) observer.observe(section);
});
