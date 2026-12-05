window.NETSECURE_REGISTRY = [
  {
    id: "NSP-B2025-001",
    hash: "f3dc71f8a695c60c26f5bd26",
    holder: "Mohammed Ilyes Zoubirou",
    status: "CERTIFIÉ",
    program: "BUILD 2025 – Snowflake / NetSecurePro IA",
    issuer: "Équipe NetSecurePro IA (NETSECUREPRO.CA)",
    date: "2025-11-25",
    portal: "https://netsecurepro.com"
  }
];

window.verifyCertificate = function(query) {
  if (!query) return null;
  const q = query.trim().toLowerCase();
  return window.NETSECURE_REGISTRY.find(c =>
    c.holder.toLowerCase().includes(q) ||
    c.id.toLowerCase() === q ||
    c.hash.toLowerCase() === q
  ) || null;
};
