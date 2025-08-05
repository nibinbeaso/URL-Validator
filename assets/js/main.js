/**
* Template Name: Techie - v4.8.1
* Template URL: https://bootstrapmade.com/techie-free-skin-bootstrap-3/
* Author: BootstrapMade.com
* License: https://bootstrapmade.com/license/
*/
(function() {
  "use strict";

  document.getElementById("url-form").addEventListener("submit", async function(event) {
    event.preventDefault();
    const url = document.getElementById("url-input").value;
    const resultsDiv = document.getElementById("results");
    const resultsSection = document.getElementById("results-section");
    const loader = document.getElementById("loader");

    loader.style.display = "flex";
    resultsDiv.innerHTML = "";

    try {
        const response = await fetch("http://localhost:8000/url-info", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ url: url })
        });

        if (response.ok) {
          const data = await response.json();
          displayResults(data);
          resultsSection.style.display = "block";
          resultsSection.scrollIntoView({ behavior: "smooth" });
        } else {
          resultsDiv.innerHTML = "Error fetching data.";
        }
    } catch (error) {
      console.error("Error:", error);
      resultsDiv.innerHTML = "Error fetching data.";
    } finally {
      loader.style.display = "none";
    }
  });

  function displayResults(data) {
    const resultsDiv = document.getElementById("results");
    resultsDiv.innerHTML = `
        <div class="info-box">
            <h2>URL Identifier</h2>
            <p><strong>Redirected URL:</strong> ${data.URL_Identifier["Redirected URL"]}</p>
            <p><strong>URL In Query Status:</strong> ${data.URL_Identifier["URL_In_Query_Status"]}</p>
        </div>
        <div class="info-box">
            <h2>Domain Lookup</h2>
            <p><strong>Base Domain:</strong> ${data.Domain_Lookup["Base Domain"]}</p>
            <p><strong>Domain Creation Date:</strong> ${data.Domain_Lookup["Domain Creation Date"]}</p>
            <p><strong>URL IP Resolve:</strong> ${data.Domain_Lookup["URL IP Resolve"]}</p>
            <p><strong>Hosting Country:</strong> ${data.Domain_Lookup["Hosting Country"]}</p>
            <p><strong>Hosting City:</strong> ${data.Domain_Lookup["Hosting City"]}</p>
            <p><strong>Latitude:</strong> ${data.Domain_Lookup["Latitude"]}</p>
            <p><strong>Longitude:</strong> ${data.Domain_Lookup["Longitude"]}</p>
            <p><strong>Hosting Provider:</strong> ${data.Domain_Lookup["Hosting Provider"]}</p>
            <p><strong>SSL Certificate Expiry Date:</strong> ${data.Domain_Lookup["SSL Certificate Expiry Date"]}</p>
        </div>
        <div class="info-box">
            <h2>Site Server</h2>
            <p><strong>URL:</strong> ${data.Site_Server["URL"]}</p>
            <p><strong>Web Server:</strong> ${data.Site_Server["Web Server"]}</p>
            <p><strong>Site Title:</strong> ${data.Site_Server["Site Title"]}</p>
        </div>
        <div class="info-box">
            <h2>Virus Scan</h2>
            <p><strong>Reputation:</strong> ${data.Virus_Scan["reputation"]}</p>
            <p><strong>Categories:</strong> ${JSON.stringify(data.Virus_Scan["categories"])}</p>
            <p><strong>Last Analysis Stats:</strong> ${JSON.stringify(data.Virus_Scan["last_analysis_stats"])}</p>
        </div>
        <div class="info-box">
            <h2>Screenshot</h2>
            <img src="${data.Screenshot["public_view"]}" alt="Screenshot" class="screenshot">
        </div>
    `;
    const latitude = data.Domain_Lookup["Latitude"];
    const longitude = data.Domain_Lookup["Longitude"];

    const map = L.map('map').setView([latitude, longitude], 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    L.marker([latitude, longitude]).addTo(map)
      .bindPopup('Hosting Location')
      .openPopup();

    setTimeout(function() {
      map.invalidateSize();
    }, 400);
  }

  /**
   * Easy selector helper function
   */
  const select = (el, all = false) => {
    el = el.trim()
    if (all) {
      return [...document.querySelectorAll(el)]
    } else {
      return document.querySelector(el)
    }
  }

  /**
   * Easy event listener function
   */
  const on = (type, el, listener, all = false) => {
    let selectEl = select(el, all)
    if (selectEl) {
      if (all) {
        selectEl.forEach(e => e.addEventListener(type, listener))
      } else {
        selectEl.addEventListener(type, listener)
      }
    }
  }

  /**
   * Easy on scroll event listener 
   */
  const onscroll = (el, listener) => {
    el.addEventListener('scroll', listener)
  }

  /**
   * Navbar links active state on scroll
   */
  let navbarlinks = select('#navbar .scrollto', true)
  const navbarlinksActive = () => {
    let position = window.scrollY + 200
    navbarlinks.forEach(navbarlink => {
      if (!navbarlink.hash) return
      let section = select(navbarlink.hash)
      if (!section) return
      if (position >= section.offsetTop && position <= (section.offsetTop + section.offsetHeight)) {
        navbarlink.classList.add('active')
      } else {
        navbarlink.classList.remove('active')
      }
    })
  }
  window.addEventListener('load', navbarlinksActive)
  onscroll(document, navbarlinksActive)

  /**
   * Scrolls to an element with header offset
   */
  const scrollto = (el) => {
    let header = select('#header')
    let offset = header.offsetHeight

    if (!header.classList.contains('header-scrolled')) {
      offset -= 16
    }

    let elementPos = select(el).offsetTop
    window.scrollTo({
      top: elementPos - offset,
      behavior: 'smooth'
    })
  }

  /**
   * Toggle .header-scrolled class to #header when page is scrolled
   */
  let selectHeader = select('#header')
  if (selectHeader) {
    const headerScrolled = () => {
      if (window.scrollY > 100) {
        selectHeader.classList.add('header-scrolled')
      } else {
        selectHeader.classList.remove('header-scrolled')
      }
    }
    window.addEventListener('load', headerScrolled)
    onscroll(document, headerScrolled)
  }

  /**
   * Back to top button
   */
  let backtotop = select('.back-to-top')
  if (backtotop) {
    const toggleBacktotop = () => {
      if (window.scrollY > 100) {
        backtotop.classList.add('active')
      } else {
        backtotop.classList.remove('active')
      }
    }
    window.addEventListener('load', toggleBacktotop)
    onscroll(document, toggleBacktotop)
  }

  /**
   * Mobile nav toggle
   */
  on('click', '.mobile-nav-toggle', function(e) {
    select('#navbar').classList.toggle('navbar-mobile')
    this.classList.toggle('bi-list')
    this.classList.toggle('bi-x')
  })

  /**
   * Mobile nav dropdowns activate
   */
  on('click', '.navbar .dropdown > a', function(e) {
    if (select('#navbar').classList.contains('navbar-mobile')) {
      e.preventDefault()
      this.nextElementSibling.classList.toggle('dropdown-active')
    }
  }, true)

  /**
   * Scrool with ofset on links with a class name .scrollto
   */
  on('click', '.scrollto', function(e) {
    if (select(this.hash)) {
      e.preventDefault()

      let navbar = select('#navbar')
      if (navbar.classList.contains('navbar-mobile')) {
        navbar.classList.remove('navbar-mobile')
        let navbarToggle = select('.mobile-nav-toggle')
        navbarToggle.classList.toggle('bi-list')
        navbarToggle.classList.toggle('bi-x')
      }
      scrollto(this.hash)
    }
  }, true)

  /**
   * Scroll with ofset on page load with hash links in the url
   */
  window.addEventListener('load', () => {
    if (window.location.hash) {
      if (select(window.location.hash)) {
        scrollto(window.location.hash)
      }
    }
  });

  /**
   * Preloader
   */
  let preloader = select('#preloader');
  if (preloader) {
    window.addEventListener('load', () => {
      preloader.remove()
    });
  }

  /**
   * Testimonials slider
   */
  new Swiper('.testimonials-slider', {
    speed: 600,
    loop: true,
    autoplay: {
      delay: 5000,
      disableOnInteraction: false
    },
    slidesPerView: 'auto',
    pagination: {
      el: '.swiper-pagination',
      type: 'bullets',
      clickable: true
    },
    breakpoints: {
      320: {
        slidesPerView: 1,
        spaceBetween: 40
      },

      1200: {
        slidesPerView: 3,
        spaceBetween: 40
      }
    }
  });

  /**
   * Porfolio isotope and filter
   */
  window.addEventListener('load', () => {
    let portfolioContainer = select('.portfolio-container');
    if (portfolioContainer) {
      let portfolioIsotope = new Isotope(portfolioContainer, {
        itemSelector: '.portfolio-item'
      });

      let portfolioFilters = select('#portfolio-flters li', true);

      on('click', '#portfolio-flters li', function(e) {
        e.preventDefault();
        portfolioFilters.forEach(function(el) {
          el.classList.remove('filter-active');
        });
        this.classList.add('filter-active');

        portfolioIsotope.arrange({
          filter: this.getAttribute('data-filter')
        });
        portfolioIsotope.on('arrangeComplete', function() {
          AOS.refresh()
        });
      }, true);
    }

  });

  /**
   * Initiate portfolio lightbox 
   */
  const portfolioLightbox = GLightbox({
    selector: '.portfolio-lightbox'
  });

  /**
   * Portfolio details slider
   */
  new Swiper('.portfolio-details-slider', {
    speed: 400,
    loop: true,
    autoplay: {
      delay: 5000,
      disableOnInteraction: false
    },
    pagination: {
      el: '.swiper-pagination',
      type: 'bullets',
      clickable: true
    }
  });

  /**
   * Animation on scroll
   */
  window.addEventListener('load', () => {
    AOS.init({
      duration: 1000,
      easing: 'ease-in-out',
      once: true,
      mirror: false
    })
  });

  /**
   * Initiate Pure Counter 
   */
  new PureCounter();

})()