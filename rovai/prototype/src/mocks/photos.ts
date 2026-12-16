// Unsplash placeholders (BRAND §9: "Unsplash placeholders, credited in code comments").
// Launch photos need licensing or Paz's own photos. Every id below was checked to load.
export const unsplash = (id: string, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

export const PHOTOS = {
  // Santorini, Oia rooftops — Unsplash photo-1570077188670-e3a8d69ac5ff
  santorini: unsplash("1570077188670-e3a8d69ac5ff"),
  // Santorini, blue domes — Unsplash photo-1613395877344-13d4a8e0d49e
  santoriniDomes: unsplash("1613395877344-13d4a8e0d49e"),
  // Santorini at dusk — Unsplash photo-1580502304784-8985b7eb7260
  santoriniDusk: unsplash("1580502304784-8985b7eb7260"),
  // London, Westminster at sunset — Unsplash photo-1529655683826-aba9b3e77383
  london: unsplash("1529655683826-aba9b3e77383"),
  // London, Thames from above — Unsplash photo-1513635269975-59663e0ac1ad
  londonThames: unsplash("1513635269975-59663e0ac1ad"),
  // London, Tower Bridge — Unsplash photo-1533929736458-ca588d08c8be
  londonBridge: unsplash("1533929736458-ca588d08c8be"),
  // London, Big Ben and bridge — Unsplash photo-1505761671935-60b3a7427bad
  londonBigBen: unsplash("1505761671935-60b3a7427bad"),
  // Lisbon, tram on a street — Unsplash photo-1585208798174-6cedd86e019a
  lisbon: unsplash("1585208798174-6cedd86e019a"),
  // Kyoto, Yasaka street — Unsplash photo-1493976040374-85c8e12f0c0e
  kyoto: unsplash("1493976040374-85c8e12f0c0e"),
  // Kyoto, pagoda at dusk — Unsplash photo-1545569341-9eb8b30979d9
  kyotoDusk: unsplash("1545569341-9eb8b30979d9"),
  // Mexico City, Zócalo cathedral — Unsplash photo-1585464231875-d9ef1f5ad396
  mexicoCity: unsplash("1585464231875-d9ef1f5ad396"),
  // Cartagena, colorful street — Unsplash photo-1583531352515-8884af319dc1
  cartagena: unsplash("1583531352515-8884af319dc1"),
  // Cartagena, balconies and flowers — Unsplash photo-1536308037887-165852797016
  cartagenaBalconies: unsplash("1536308037887-165852797016"),
} as const;
