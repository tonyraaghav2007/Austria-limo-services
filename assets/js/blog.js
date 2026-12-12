/**
 * Austria Limo Service - Travel Blog & Interactive Reader
 */
(function () {
  const ARTICLES = [
    {
      id: "vie-winter-arrival",
      category: "arrival",
      categoryLabel: "Airport & Arrival",
      readTime: "5 min read",
      date: "December 2026",
      title: "Vienna Airport (VIE) Winter Arrival Guide: Skip Terminal Queues",
      excerpt: "How live flight tracking, 60-minute complimentary wait time, and inside-terminal meet & greet keep winter landings effortless.",
      image: "assets/images/hero-vienna.jpg",
      ctaHref: "contact.html?route=vie-to-hotel#booking",
      ctaLabel: "Book VIE Airport Transfer (€64) →",
      paragraphs: [
        "Arriving at Vienna International Airport (VIE) during the December winter season often means de-icing delays or longer passport queues for non-Schengen flights. Relying on curb taxis in freezing weather adds unnecessary stress—especially with family luggage.",
        "With Austria Limo Service, your chauffeur tracks your flight number in real time and adjusts arrival automatically. Every VIE pickup includes 60 minutes of complimentary waiting time after landing, plus inside-hall meet & greet with a personal name board.",
        "Best of all, your fixed Euro rate (€64 VIE → Hotel, €59 Hotel → VIE) stays identical whether you pick the Mercedes E-Class, spacious 6-seat V-Class, or flagship S-Class."
      ]
    },
    {
      id: "hallstatt-winter-tips",
      category: "winter",
      categoryLabel: "Winter & Alpine",
      readTime: "6 min read",
      date: "December 2026",
      title: "Hallstatt in Winter: Best Viewpoints, Timing & Private Chauffeur Tips",
      excerpt: "Avoid crowded regional buses and frozen train transfers—experience UNESCO-listed Hallstatt's snow-dusted lakefront at golden hour.",
      image: "assets/images/tour-hallstatt.jpg",
      ctaHref: "contact.html?route=vienna-hallstatt#booking",
      ctaLabel: "Reserve Hallstatt Route (€599) →",
      paragraphs: [
        "Hallstatt transforms into a quiet Alpine postcard in winter, with mist drifting across Hallstätter See and snow covering the 16th-century lakeside roofs. Public rail journeys require multiple platform changes at Attnang-Puchheim plus a ferry crossing in sub-zero air.",
        "Leaving Vienna at 07:30 in a heated Mercedes-Benz V-Class or S-Class brings you directly to the village entrance around 11:00—ideal for the Classic Postcard Viewpoint (Aussichtspunkt) and the Skywalk before afternoon shadows settle.",
        "Because your chauffeur remains on standby, you can warm up inside the cabin anytime or detour via St. Wolfgang and Gmunden on your return drive."
      ]
    },
    {
      id: "salzburg-sound-of-music",
      category: "tours",
      categoryLabel: "Day Tours",
      readTime: "5 min read",
      date: "November 2026",
      title: "Salzburg Old Town & Mirabell Gardens: One-Day Private Itinerary",
      excerpt: "From Mozart's Birthplace and Getreidegasse to Hohensalzburg Fortress—how to cover Salzburg comfortably in a single Vienna day trip.",
      image: "assets/images/tour-salzburg.jpg",
      ctaHref: "contact.html?route=vienna-salzburg#booking",
      ctaLabel: "Reserve Salzburg Trip (€599) →",
      paragraphs: [
        "Salzburg's baroque Old Town is compact and endlessly walkable, making it a highlight for first-time Austria visitors. Start at Mirabell Palace gardens for classic fortress views, cross the Makartsteg bridge, and wander the wrought-iron guild signs of Getreidegasse.",
        "In December, Salzburg's Christkindlmarkt around the Cathedral Square pairs festive roasted almonds and hot punch with live choir music beneath Hohensalzburg Fortress.",
        "A private door-to-door transfer (€599 fixed across all Mercedes classes) lets your group carry winter coats, shopping, and luggage directly in the vehicle without locker queues."
      ]
    },
    {
      id: "wachau-danube-route",
      category: "tours",
      categoryLabel: "Day Tours",
      readTime: "4 min read",
      date: "November 2026",
      title: "Wachau Valley, Melk Abbey & Dürnstein in 7 Relaxed Hours",
      excerpt: "Explore the UNESCO Danube valley just one hour west of Vienna with custom stops at Melk's baroque library and riverside Dürnstein.",
      image: "assets/images/tour-wachau.jpg",
      ctaHref: "contact.html?route=wachau-valley-tour#booking",
      ctaLabel: "Reserve Wachau Day Tour (€449) →",
      paragraphs: [
        "Only 85 km west of Vienna, the Wachau Valley curves dramatically along the Danube between Krems and Melk. Even outside summer river-cruise season, winter mornings reveal quiet terraced vineyards and frosted medieval watchtowers.",
        "Your 7-hour private excursion (€449 fixed) starts right from your Vienna hotel lobby—visiting the golden Marble Hall and library of Melk Abbey before strolling Dürnstein's cobblestone lanes.",
        "Prefer custom stops at Krems, Göttweig Abbey, or a scenic restaurant overlooking the river? Your chauffeur adapts the route on the spot."
      ]
    },
    {
      id: "choosing-mercedes-class",
      category: "fleet",
      categoryLabel: "Fleet & Tips",
      readTime: "4 min read",
      date: "December 2026",
      title: "E-Class, V-Class or S-Class? Choosing Your Car at One Fixed Price",
      excerpt: "Why Austria Limo Service keeps tour pricing identical across all three Mercedes-Benz classes—and which cabin fits your luggage best.",
      image: "assets/images/fleet-vclass.jpg",
      ctaHref: "fleet.html",
      ctaLabel: "Compare All 3 Vehicles →",
      paragraphs: [
        "Unlike traditional chauffeur operators that add steep surcharges for larger vans or flagship sedans, our tour and transfer tariffs remain 100% route-based—you pay the exact same price whether you select the E-Class, V-Class, or S-Class.",
        "For 1–3 guests wanting flagship legroom and whisper-quiet air suspension, the Mercedes-Benz S-Class is unmatched. For 4–6 passengers or families travelling with winter coats and 5–6 large suitcases, the V-Class MPV provides generous upright cabin space.",
        "Every vehicle includes high-speed Wi-Fi, USB-C charging, chilled Austrian mineral water, and all Austrian highway tolls and VAT."
      ]
    },
    {
      id: "cross-border-europe",
      category: "winter",
      categoryLabel: "Winter & Alpine",
      readTime: "6 min read",
      date: "December 2026",
      title: "Cross-Border Rides: Vienna to Prague, Budapest, Bratislava & Munich",
      excerpt: "Seamless hotel-to-hotel transfers across four Central European borders with all international road vignettes included.",
      image: "assets/images/fleet-sclass.jpg",
      ctaHref: "contact.html?route=vienna-prague#booking",
      ctaLabel: "Book Cross-Border Transfer →",
      paragraphs: [
        "Vienna sits at the crossroads of Central Europe—just 70 minutes from Bratislava (€159), under 3 hours from Budapest (€549), and under 4 hours from Prague (€599). Travelling by private chauffeur removes train transfers, station stairs, and winter platform delays.",
        "All cross-border highway vignettes (Austria, Slovakia, Hungary, Czech Republic, Germany) and tunnel charges are built directly into your quoted Euro fare.",
        "Heading to a ski resort or custom alpine village not on our standard list? Use our interactive Custom Location Map for an instant €2/km driving quote."
      ]
    }
  ];

  let activeCategory = "all";

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function openArticleModal(article) {
    const modal = document.getElementById("blogModal");
    const metaEl = document.getElementById("blogModalMeta");
    const titleEl = document.getElementById("blogModalTitle");
    const imgEl = document.getElementById("blogModalImg");
    const bodyEl = document.getElementById("blogModalBody");
    const ctaEl = document.getElementById("blogModalCta");
    if (!modal || !article) return;

    if (metaEl) metaEl.innerHTML = `<span>${escapeHtml(article.categoryLabel)}</span><span>${escapeHtml(article.date)} · ${escapeHtml(article.readTime)}</span>`;
    if (titleEl) titleEl.textContent = article.title;
    if (imgEl) {
      imgEl.src = article.image;
      imgEl.alt = article.title;
    }
    if (bodyEl) {
      bodyEl.innerHTML = article.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    }
    if (ctaEl) {
      ctaEl.href = article.ctaHref;
      ctaEl.textContent = article.ctaLabel;
    }
    modal.classList.add("open");
  }

  function renderBlogGrid() {
    const grid = document.getElementById("blogGrid");
    if (!grid) return;

    const visible =
      activeCategory === "all" ? ARTICLES : ARTICLES.filter((a) => a.category === activeCategory);

    grid.innerHTML = visible
      .map(
        (article) => `
          <article class="tour-card blog-card">
            <div class="tour-img">
              <img src="${escapeHtml(article.image)}" alt="${escapeHtml(article.title)}" />
              <span class="tour-tag">${escapeHtml(article.categoryLabel)}</span>
            </div>
            <div class="tour-body">
              <div class="blog-meta-row">
                <span>${escapeHtml(article.date)}</span>
                <span>${escapeHtml(article.readTime)}</span>
              </div>
              <h3>${escapeHtml(article.title)}</h3>
              <p>${escapeHtml(article.excerpt)}</p>
              <div class="blog-card-footer">
                <button type="button" class="btn-row-book" data-read-article="${escapeHtml(article.id)}">Read Guide →</button>
                <a href="${escapeHtml(article.ctaHref)}" style="font-size:12.5px;color:var(--text-muted);font-weight:600;">Book Route</a>
              </div>
            </div>
          </article>
        `
      )
      .join("");

    grid.querySelectorAll("[data-read-article]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = ARTICLES.find((a) => a.id === btn.dataset.readArticle);
        if (found) openArticleModal(found);
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const tabs = document.querySelectorAll("#blogCategoryTabs .rate-tab");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        tabs.forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        activeCategory = tab.dataset.category || "all";
        renderBlogGrid();
      });
    });

    const modal = document.getElementById("blogModal");
    const closeBtn = document.getElementById("closeBlogModal");
    if (closeBtn && modal) {
      closeBtn.addEventListener("click", () => modal.classList.remove("open"));
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.remove("open");
      });
    }

    renderBlogGrid();
  });
})();
