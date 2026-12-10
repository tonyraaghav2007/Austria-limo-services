/**
 * Austria Limo Service - Official Rate Card & Fleet Data
 * Matches exact tariff schedule for Mercedes-Benz E-Class, V-Class, and S-Class.
 */

window.ALS_DATA = {
  // Approximate display rate for optional INR reference badge when IN mode is active
  eurToInrApprox: 92,

  vehicles: {
    "e-class": {
      id: "e-class",
      name: "Mercedes-Benz E-Class",
      category: "Business Executive Sedan",
      passengers: "1 – 3 Passengers",
      maxPassengers: 3,
      luggage: "3 Suitcases + 2 Carry-ons",
      image: "assets/images/fleet-eclass.jpg",
      tagline: "Refined executive comfort for solo travellers, couples, and business arrivals.",
      features: [
        "Nappa leather climate-controlled seating",
        "Complimentary Wi-Fi & bottled Austrian mineral water",
        "60 min free airport waiting & live flight tracking",
        "All Austrian tolls, vignette & VAT included"
      ],
      highlights: {
        airportArrival: 64,
        airportDeparture: 59,
        hourlyCity: 52,
        wachauTour: 449
      }
    },
    "v-class": {
      id: "v-class",
      name: "Mercedes-Benz V-Class",
      category: "Luxury Executive Van",
      passengers: "1 – 6 Passengers",
      maxPassengers: 6,
      luggage: "6 Large Suitcases + Carry-ons",
      image: "assets/images/fleet-vclass.jpg",
      tagline: "Spacious conference-seating cabin ideal for families, Indian travel groups & ski luggage.",
      features: [
        "Face-to-face or forward captain leather seats",
        "Extra-deep luggage bay for family & multi-city trips",
        "Dual-zone rear climate, USB-C & high-speed Wi-Fi",
        "60 min free airport waiting & English/Hindi support"
      ],
      highlights: {
        airportArrival: 79,
        airportDeparture: 69,
        hourlyCity: 59,
        wachauTour: 499
      }
    },
    "s-class": {
      id: "s-class",
      name: "Mercedes-Benz S-Class",
      category: "First-Class Flagship Limousine",
      passengers: "1 – 3 Passengers",
      maxPassengers: 3,
      luggage: "3 Suitcases + 2 Carry-ons",
      image: "assets/images/fleet-sclass.jpg",
      tagline: "Unmatched flagship prestige, whisper-quiet cabin, and VIP diplomatic chauffeur protocol.",
      features: [
        "Executive reclining rear lounge seats & ambient lighting",
        "Burmester surround sound & privacy rear glass",
        "Dedicated VIP meet-and-greet inside Vienna Airport",
        "Priority concierge coordination & bespoke refreshments"
      ],
      highlights: {
        airportArrival: 95,
        airportDeparture: 89,
        hourlyCity: 99,
        wachauTour: null
      }
    }
  },

  routes: [
    {
      id: "vie-to-hotel",
      label: "Vienna Airport (VIE) → Vienna Hotel",
      shortLabel: "VIE Airport → Vienna Hotel",
      pickupDefault: "Vienna International Airport (VIE)",
      dropoffDefault: "Vienna City Hotel",
      category: "airport",
      distance: "20 km",
      duration: "~30 min",
      unit: "fixed",
      prices: { "e-class": 64, "v-class": 79, "s-class": 95 }
    },
    {
      id: "hotel-to-vie",
      label: "Vienna Hotel → Vienna Airport (VIE)",
      shortLabel: "Vienna Hotel → VIE Airport",
      pickupDefault: "Vienna City Hotel",
      dropoffDefault: "Vienna International Airport (VIE)",
      category: "airport",
      distance: "20 km",
      duration: "~30 min",
      unit: "fixed",
      prices: { "e-class": 59, "v-class": 69, "s-class": 89 }
    },
    {
      id: "vienna-city-tour",
      label: "Vienna City Tour (Hourly Chauffeur)",
      shortLabel: "Vienna City Tour",
      pickupDefault: "Vienna Hotel / Custom Address",
      dropoffDefault: "Vienna Landmarks (Hourly)",
      category: "tour",
      distance: "Citywide",
      duration: "Per Hour (Min. 2 hrs recommended)",
      unit: "hourly",
      prices: { "e-class": 52, "v-class": 59, "s-class": 99 }
    },
    {
      id: "wachau-valley-tour",
      label: "Vienna to Wachau Valley Day Tour (7 hrs)",
      shortLabel: "Wachau Valley Day Tour (7 hrs)",
      pickupDefault: "Vienna Hotel",
      dropoffDefault: "Wachau Valley, Melk & Dürnstein (Round Trip)",
      category: "tour",
      distance: "Day Excursion",
      duration: "7 Hours",
      unit: "fixed",
      prices: { "e-class": 449, "v-class": 499, "s-class": null }
    },
    {
      id: "vienna-bratislava",
      label: "Vienna ↔ Bratislava (82 km)",
      shortLabel: "Vienna ↔ Bratislava",
      pickupDefault: "Vienna",
      dropoffDefault: "Bratislava, Slovakia",
      category: "intercity",
      distance: "82 km",
      duration: "~1 hr 10 min",
      unit: "fixed",
      prices: { "e-class": 159, "v-class": 179, "s-class": 249 }
    },
    {
      id: "vienna-budapest",
      label: "Vienna ↔ Budapest (240 km)",
      shortLabel: "Vienna ↔ Budapest",
      pickupDefault: "Vienna",
      dropoffDefault: "Budapest, Hungary",
      category: "intercity",
      distance: "240 km",
      duration: "~2 hrs 40 min",
      unit: "fixed",
      prices: { "e-class": 549, "v-class": 599, "s-class": 749 }
    },
    {
      id: "vienna-salzburg",
      label: "Vienna ↔ Salzburg (300 km)",
      shortLabel: "Vienna ↔ Salzburg",
      pickupDefault: "Vienna",
      dropoffDefault: "Salzburg, Austria",
      category: "intercity",
      distance: "300 km",
      duration: "~3 hrs 15 min",
      unit: "fixed",
      prices: { "e-class": 599, "v-class": 649, "s-class": 899 }
    },
    {
      id: "vienna-hallstatt",
      label: "Vienna ↔ Hallstatt (310 km)",
      shortLabel: "Vienna ↔ Hallstatt",
      pickupDefault: "Vienna",
      dropoffDefault: "Hallstatt, Austria",
      category: "intercity",
      distance: "310 km",
      duration: "~3 hrs 30 min",
      unit: "fixed",
      prices: { "e-class": 599, "v-class": 649, "s-class": 899 }
    },
    {
      id: "vienna-prague",
      label: "Vienna ↔ Prague (340 km)",
      shortLabel: "Vienna ↔ Prague",
      pickupDefault: "Vienna",
      dropoffDefault: "Prague, Czech Republic",
      category: "intercity",
      distance: "340 km",
      duration: "~3 hrs 45 min",
      unit: "fixed",
      prices: { "e-class": 599, "v-class": 799, "s-class": 999 }
    },
    {
      id: "vienna-munich",
      label: "Vienna ↔ Munich (430 km)",
      shortLabel: "Vienna ↔ Munich",
      pickupDefault: "Vienna",
      dropoffDefault: "Munich, Germany",
      category: "intercity",
      distance: "430 km",
      duration: "~4 hrs 20 min",
      unit: "fixed",
      prices: { "e-class": 799, "v-class": 799, "s-class": 1049 }
    },
    {
      id: "vienna-innsbruck",
      label: "Vienna ↔ Innsbruck (500 km)",
      shortLabel: "Vienna ↔ Innsbruck",
      pickupDefault: "Vienna",
      dropoffDefault: "Innsbruck, Austria",
      category: "intercity",
      distance: "500 km",
      duration: "~5 hrs",
      unit: "fixed",
      prices: { "e-class": 849, "v-class": 999, "s-class": 1149 }
    }
  ]
};
